/* heidi-asset:begin audit */
/*
 * Heidi in-page audit reads. READ-ONLY: nothing here writes. Needs heidi-core.js loaded first.
 * Run on the sub-account's tab (top frame, /v2/location/<id>/..., not a builder).
 *
 *   await heidiAudit.workflows(locationId, { max: 60 })   graph summary per workflow + findings
 *   await heidiAudit.forms(locationId)                    forms and surveys + findings
 *   await heidiAudit.funnels(locationId)                  funnels, steps, pages + findings
 *   await heidiAudit.bots(locationId)                     Conversation AI bots + findings
 *   await heidiAudit.all(locationId)                      all four, plus one prioritized list
 *
 * Findings: { severity: 'high'|'medium'|'low', surface, object, issue, fix }.
 */
(() => {
  const H = window.__heidi;
  if (!H || H.version !== 1) throw new Error('Load heidi-core.js first (its own javascript_tool call), then this asset.');
  const { api, guard, SV, sleep } = H;
  const RANK = { high: 0, medium: 1, low: 2 };
  const f = (severity, surface, object, issue, fix) => ({ severity, surface, object, issue, fix });

  /** Pure: one workflow's graph summary. wf = GET /workflow/<loc>/<id>, triggers = its trigger list. */
  function summarizeWorkflow(wf, triggers) {
    const t = (wf.workflowData && wf.workflowData.templates) || [];
    const ids = new Set(t.map((n) => n.id));
    const types = {}; t.forEach((n) => (types[n.type] = (types[n.type] || 0) + 1));
    const dangling = t.flatMap((n) => [].concat(n.next || [], n.parentKey || []).filter((x) => x && !ids.has(x)));
    const blankUsers = t.filter((n) => {
      const a = n.attributes || {};
      if (n.type === 'task-notification') return !a.assignedTo;
      if (n.type === 'internal_notification') { const x = a.notification || a; return x.userType === 'user' && !(x.userIds || x.users || []).length; }
      if (n.type === 'assign_user') return !(a.user_list || a.userIds || []).length;
      return false;
    }).map((n) => n.name || n.type);
    const trig = (triggers || []).map((x) => ({ type: x.type, name: x.name, active: x.active !== false }));
    return { id: wf._id || wf.id, name: wf.name, status: wf.status, version: wf.version, nodeCount: t.length, types, triggers: trig, dangling, blankUsers,
      emails: types.email || 0, sms: types.sms || 0, waits: types.wait || 0 };
  }
  /** Pure: findings for one workflow summary. */
  function workflowFindings(s) {
    const out = []; const o = s.name;
    if (s.status === 'published' && !s.triggers.length) out.push(f('high', 'workflow', o, 'Published with no trigger: it never runs', 'Add the trigger or unpublish it'));
    if (s.dangling.length) out.push(f('high', 'workflow', o, `${s.dangling.length} step link(s) point at missing steps`, 'Open it in the builder and reconnect or rebuild those steps'));
    if (s.blankUsers.length) out.push(f(s.status === 'published' ? 'high' : 'medium', 'workflow', o, `User left blank in: ${s.blankUsers.join(', ')}`, 'Pick a user (common after a snapshot load)'));
    if (!s.nodeCount) out.push(f('low', 'workflow', o, 'No actions', 'Build it out or delete it'));
    if (s.status !== 'published' && s.nodeCount && s.triggers.length) out.push(f('low', 'workflow', o, 'Built and triggered but still Draft', 'Publish if it should be live (customer\'s call)'));
    if ((s.emails + s.sms) >= 3 && !s.waits) out.push(f('medium', 'workflow', o, `${s.emails + s.sms} messages with no wait between them`, 'Add waits so contacts are not sent everything at once'));
    return out;
  }
  /** Pure: findings for a form summary { name, fields: [{tag,type}], onSubmit }. */
  function formFindings(x) {
    const out = []; const tags = (x.fields || []).map((q) => q.tag);
    if (!tags.includes('email') && !tags.includes('phone')) out.push(f('high', 'form', x.name, 'No email or phone field: submissions cannot create a contact', 'Add an email or phone field'));
    if (!(x.fields || []).some((q) => q.type === 'submit')) out.push(f('high', 'form', x.name, 'No submit button', 'Add one in the form builder'));
    if (x.onSubmit && x.onSubmit.actionType === '1' && /^http:\/\//.test(x.onSubmit.redirectUrl || '')) out.push(f('medium', 'form', x.name, 'Redirects to an http:// page', 'Use https'));
    return out;
  }
  /** Pure: findings for a funnel { name, steps, pages: [{name, hasContent}] }. */
  function funnelFindings(x) {
    const out = [];
    if (!x.steps) out.push(f('low', 'funnel', x.name, 'Funnel has no steps', 'Add a step or delete the funnel'));
    (x.pages || []).filter((p) => !p.hasContent).forEach((p) => out.push(f('medium', 'funnel', `${x.name} / ${p.name}`, 'Page has never been saved (blank)', 'Build the page or remove the step')));
    return out;
  }
  /** Pure: findings for a bot summary. */
  function botFindings(b) {
    const out = []; const live = b.mode && b.mode !== 'off';
    if (live && !b.promptChars) out.push(f('high', 'bot', b.name, 'Bot is live with an empty prompt', 'Write the prompt or switch it off'));
    if (live && !b.knowledgeBases) out.push(f('medium', 'bot', b.name, 'Bot is live with no knowledge base', 'Attach the business FAQ so answers are grounded'));
    if (!live && b.promptChars) out.push(f('low', 'bot', b.name, 'Configured but off', 'Turn on when ready (customer\'s click)'));
    return out;
  }
  /** Pure: one list, high first, then by surface. */
  function prioritize(findings) { return [...findings].sort((a, b) => RANK[a.severity] - RANK[b.severity] || a.surface.localeCompare(b.surface) || String(a.object).localeCompare(String(b.object))); }

  async function listWorkflowRows(L, parentId = 'root', depth = 0, state = { skippedFolders: 0 }) {
    const out = [];
    const seen = new Set();
    let offset = 0;
    let rows;
    do {
      rows = (await api('GET', `/workflow/${L}/list?parentId=${parentId}&limit=100&offset=${offset}&sortBy=name&sortOrder=asc`)).data.rows;
      if (!Array.isArray(rows)) throw new Error(`Workflow folder ${parentId} returned no rows`);
      for (const r of rows) {
        const id = r && (r._id || r.id);
        if (!id || seen.has(id)) throw new Error(`Workflow folder ${parentId} returned missing or repeated row ids`);
        seen.add(id);
        if (r.type !== 'directory' && !r.isFolder && (typeof r.name !== 'string' || !r.name.trim()))
          throw new Error(`Workflow folder ${parentId} returned a nameless workflow`);
        if ((r.type === 'directory' || r.isFolder) && depth < 3) out.push(...await listWorkflowRows(L, r._id || r.id, depth + 1, state));
        else if (r.type === 'directory' || r.isFolder) state.skippedFolders++;
        else if (r.type !== 'directory' && !r.isFolder) out.push(r);
      }
      offset += rows.length;
    } while (rows.length === 100);
    return out;
  }
  async function workflows(L, { max = 60 } = {}) {
    guard(L);
    const state = { skippedFolders: 0 };
    const rows = await listWorkflowRows(L, 'root', 0, state);
    const items = []; const findings = []; const errors = [];
    for (const r of rows.slice(0, max)) {
      const id = r._id || r.id;
      try {
        const wf = (await api('GET', `/workflow/${L}/${id}`)).data;
        if (!wf || typeof wf !== 'object' || Array.isArray(wf) || (wf._id || wf.id) !== id
          || typeof wf.name !== 'string' || !wf.name.trim()
          || !wf.workflowData || !Array.isArray(wf.workflowData.templates)
          || wf.workflowData.templates.some((node) => !node || typeof node !== 'object' || Array.isArray(node)
            || typeof node.id !== 'string' || !node.id.trim() || typeof node.type !== 'string' || !node.type.trim()))
          throw new Error('workflow detail unavailable');
        const triggerResponse = await api('GET', `/workflow/${L}/trigger?workflowId=${id}`, undefined, { soft: true });
        if (triggerResponse.status >= 400 || !Array.isArray(triggerResponse.data)
          || triggerResponse.data.some((trigger) => !trigger || typeof trigger !== 'object' || Array.isArray(trigger)
            || typeof trigger.type !== 'string' || !trigger.type.trim())) throw new Error('workflow triggers unavailable');
        const s = summarizeWorkflow(wf, triggerResponse.data); items.push(s); findings.push(...workflowFindings(s));
      } catch { const error = { id, name: r.name, error: 'workflow detail or triggers unavailable' }; items.push(error); errors.push(error); }
      await sleep(150);
    }
    return { count: rows.length, read: items.length, truncated: rows.length > max, skippedFolders: state.skippedFolders,
      incomplete: rows.length > max || state.skippedFolders > 0 || errors.length > 0, errors, items, findings };
  }
  function auditRows(data, key, surface) {
    const rows = Array.isArray(data) ? data : data && (data[key] || data.data);
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== 'object' || typeof (row._id || row.id) !== 'string' || !(row._id || row.id).trim())) {
      throw new Error(`${surface} inventory malformed`);
    }
    return rows;
  }
  const hasMore = (data, count) => [data, data?.pagination].some((page) => page && typeof page === 'object' && !Array.isArray(page)
    && (page.next || page.nextPage || page.hasMore === true
      || (page.total !== undefined && (!Number.isSafeInteger(page.total) || page.total > count))));
  async function forms(L) {
    guard(L);
    const formResponse = await api('GET', `${SV}/forms/?locationId=${L}&type=form&productType=form&skip=0&limit=100`, undefined, { soft: true });
    if (formResponse.status >= 400) throw new Error(`form inventory unavailable (${formResponse.status})`);
    const rows = auditRows(formResponse.data, 'forms', 'form');
    const items = []; const findings = []; const errors = [];
    for (const row of rows.slice(0, 60)) {
      const id = row._id || row.id;
      let o;
      try {
        const detail = await api('GET', `${SV}/forms/${id}`, undefined, { soft: true });
        if (detail.status >= 400 || !detail.data || !detail.data.form
          || (detail.data.form._id || detail.data.form.id) !== id
          || typeof detail.data.form.name !== 'string' || !detail.data.form.name.trim()
          || !detail.data.form.formData || !detail.data.form.formData.form
          || !Array.isArray(detail.data.form.formData.form.fields)
          || detail.data.form.formData.form.fields.some((field) => !field || typeof field !== 'object' || Array.isArray(field)
            || typeof field.type !== 'string' || !field.type.trim()
            || ![field.tag, field.hiddenFieldQueryKey].some((key) => typeof key === 'string' && key.trim())))
          throw new Error('detail unavailable');
        o = detail.data.form;
      } catch {
        errors.push({ id, error: 'form detail unavailable' });
        continue;
      }
      const fm = (o.formData && o.formData.form) || {};
      const x = { id, name: o.name, fields: (fm.fields || []).map((q) => ({ tag: typeof q.tag === 'string' && q.tag.trim() ? q.tag : q.hiddenFieldQueryKey, type: q.type })), onSubmit: fm.formAction && { actionType: fm.formAction.actionType, redirectUrl: fm.formAction.redirectUrl } };
      items.push(x); findings.push(...formFindings(x));
    }
    const surveyResponse = await api('GET', `${SV}/surveys/?locationId=${L}&skip=0&limit=50`, undefined, { soft: true });
    if (surveyResponse.status >= 400) throw new Error(`survey inventory unavailable (${surveyResponse.status})`);
    const surveyRows = auditRows(surveyResponse.data, 'surveys', 'survey');
    if (surveyRows.some((row) => typeof row.name !== 'string' || !row.name.trim())) throw new Error('survey inventory malformed');
    const surveys = surveyRows.map((x) => ({ id: x._id || x.id, name: x.name }));
    const unread = Math.max(0, rows.length - 60);
    return { forms: items, surveys, findings, incomplete: errors.length > 0 || unread > 0 || rows.length >= 100 || surveys.length >= 50
      || hasMore(formResponse.data, rows.length) || hasMore(surveyResponse.data, surveyRows.length),
      unread, errors };
  }
  async function funnels(L) {
    guard(L);
    const r = await api('GET', `/funnels/funnel/list?locationId=${L}&limit=100&offset=0`, undefined, { soft: true });
    if (r.status >= 400) return { unavailable: `funnel list returned ${r.status}`, incomplete: true, items: [], findings: [] };
    const rows = auditRows(r.data, 'funnels', 'funnel');
    if (rows.some((row) => typeof row.name !== 'string' || !row.name.trim())) throw new Error('funnel inventory malformed');
    const items = []; const findings = []; const errors = [];
    let pagesIncomplete = false;
    for (const row of rows.slice(0, 40)) {
      const id = row._id || row.id;
      let p;
      try {
        if (Object.hasOwn(row, 'steps') && (!Array.isArray(row.steps) || row.steps.some((step) => !step || typeof step !== 'object' || Array.isArray(step)
          || ![step.id, step._id, step.name].some((value) => typeof value === 'string' && value.trim())))) throw new Error('steps unavailable');
        const detail = await api('GET', `/funnels/page/list?funnelId=${id}&locationId=${L}`, undefined, { soft: true });
        if (detail.status >= 400 || !detail.data || !(Array.isArray(detail.data) || Array.isArray(detail.data.pages))) throw new Error('detail unavailable');
        p = Array.isArray(detail.data) ? detail.data : detail.data.pages;
        if (p.some((page) => !page || typeof page !== 'object' || Array.isArray(page)
          || ![page.name, page._id, page.id].some((value) => typeof value === 'string' && value.trim()))) throw new Error('page row unavailable');
        if (hasMore(detail.data, p.length)) pagesIncomplete = true;
      } catch {
        errors.push({ id, error: 'funnel pages unavailable' });
        continue;
      }
      const pages = p.map((x) => ({ name: typeof x.name === 'string' && x.name.trim() ? x.name : x._id || x.id, hasContent: !!x.pageDataUrl }));
      const x = { id, name: row.name, steps: (row.steps || []).length || pages.length, pages };
      items.push(x); findings.push(...funnelFindings(x));
    }
    const unread = Math.max(0, rows.length - 40);
    return { items, findings, incomplete: pagesIncomplete || errors.length > 0 || unread > 0 || rows.length >= 100 || hasMore(r.data, rows.length), unread, errors };
  }
  async function bots(L) {
    guard(L);
    const r = await api('GET', `${SV}/ai-employees/employees/dashboard/search?locationId=${L}&limit=50`, undefined, { soft: true });
    if (r.status >= 400) return { unavailable: `bot list returned ${r.status}`, incomplete: true, items: [], findings: [] };
    const items = []; const findings = []; const errors = [];
    const rows = auditRows(r.data, 'employees', 'bot');
    for (const e of rows) {
      const id = e.id || e._id;
      let full;
      try {
        const detail = await api('GET', `${SV}/ai-employees/employees/${id}?locationId=${L}`, undefined, { soft: true });
        if (detail.status >= 400 || !detail.data || typeof detail.data !== 'object' || Array.isArray(detail.data)
          || (detail.data.id || detail.data._id) !== id || typeof detail.data.mode !== 'string' || !detail.data.mode.trim()
          || typeof detail.data.fullPrompt !== 'string' || !Array.isArray(detail.data.knowledgeBaseIds)) throw new Error('detail unavailable');
        full = detail.data;
      } catch {
        errors.push({ id, error: 'bot detail unavailable' });
        continue;
      }
      const b = { id, name: full.name || e.name, mode: full.mode, botType: full.botType, promptChars: (full.fullPrompt || '').length, knowledgeBases: (full.knowledgeBaseIds || []).length };
      items.push(b); findings.push(...botFindings(b));
    }
    return { items, findings, incomplete: errors.length > 0 || rows.length >= 50 || hasMore(r.data, rows.length), unread: 0, errors };
  }
  async function all(L, opt) {
    const out = {};
    for (const [k, fn] of [['workflows', () => workflows(L, opt)], ['forms', () => forms(L)], ['funnels', () => funnels(L)], ['bots', () => bots(L)]]) {
      try { out[k] = await fn(); } catch { out[k] = { error: `${k} audit unavailable`, incomplete: true, findings: [] }; }
    }
    out.prioritized = prioritize(Object.values(out).flatMap((x) => x.findings || []));
    return out;
  }

  window.heidiAudit = Object.assign(H.expose({ workflows, forms, funnels, bots, all }), { pure: { summarizeWorkflow, workflowFindings, formFindings, funnelFindings, botFindings, prioritize } });
  return 'heidiAudit ready';
})();
/* heidi-asset:end */
