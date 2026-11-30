/*
 * Heidi in-page workflow writer. Paste into Claude in Chrome's javascript_tool on the customer's
 * logged-in GoHighLevel tab (top frame, a /v2/location/<id>/... page that is NOT a workflow
 * builder). It defines two functions and returns "heidi ready":
 *
 *   await heidiSaveWorkflow({ locationId, workflowId, name, graph })
 *     graph = the output of heidi_workflow_compile ({ templates, triggers, meta, emailTemplateLinks }).
 *     workflowId omitted = create a new Draft. Writes Drafts only, validates before and after,
 *     returns the server's own read-back.
 *   await heidiReadWorkflow({ locationId, workflowId })   read-back only
 *   Both return a summary plus `readback`: the full graph, triggers and validation as one JSON string
 *   (pass it to heidi_workflow_readback_diff unchanged).
 *
 * Auth is the page's own session (window.getAuthToken(), else the access-token-v2 cookie).
 * Nothing is stored and no token is returned or logged.
 */
(() => {
  const B = 'https://backend.leadconnectorhq.com';
  const cookie = (n) => { const m = document.cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(n + '=')); return m ? decodeURIComponent(m.slice(n.length + 1)) : null; };
  const claims = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };
  async function token() {
    if (typeof window.getAuthToken === 'function') return window.getAuthToken();
    const c = cookie('access-token-v2');
    if (c) return c;
    throw new Error('Not a logged-in GoHighLevel tab: open app.<your-domain>/v2/location/<id>/... and run this in the top frame.');
  }
  // opts.once: a create. Make exactly one attempt: a dropped connection may still have created the object (AGENTS.md rule 4).
  async function api(method, path, body, opts = {}) {
    const wait = (i) => new Promise((s) => setTimeout(s, 1500 * (i + 1)));
    for (let i = 0; ; i++) {
      let r;
      try {
        r = await fetch(B + path, { method, headers: { Authorization: 'Bearer ' + (await token()), channel: 'APP', source: 'WEB_USER', version: '2021-07-28', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      } catch {
        // A dropped connection ("Failed to fetch") never reached an HTTP status; reads and idempotent writes are safe to retry.
        if (opts.once || i >= 3) throw new Error(`${method} ${path.split('?')[0]} -> network error.${opts.once ? ' Check the object before retrying; the create may have succeeded.' : ''}`);
        await wait(i); continue;
      }
      let text;
      try { text = await r.text(); }
      catch { throw new Error(`${method} ${path.split('?')[0]} -> ${r.status} response read failed.${method.toUpperCase() === 'GET' ? '' : ' Check the object before retrying; the write may have succeeded.'}`); }
      let json; try { json = JSON.parse(text); } catch { json = text; }
      if (r.ok) return json;
      // 401 is also GHL's rate-limit answer; getAuthToken() refreshes an expired session.
      if ((r.status === 401 || r.status === 429 || r.status >= 500) && !opts.once && i < 3) { await wait(i); continue; }
      // The builder may echo an Authorization header in an error body. Keep only safe diagnostics.
      const e = new Error(`${method} ${path.split('?')[0]} -> ${r.status}${opts.once ? '. Check the object before retrying; the create may have succeeded.' : ''}`); e.status = r.status; throw e;
    }
  }
  function guard(locationId) {
    // Use the core's page checks when loaded; retain the same checks here for standalone pastes.
    if (window.__heidi && typeof window.__heidi.guard === 'function') window.__heidi.guard(locationId);
    const url = new URL(location.href);
    const path = location.pathname;
    const host = url.hostname.toLowerCase();
    if (window.top !== window) throw new Error('Run in the top frame of the GoHighLevel tab, not inside an iframe.');
    if (url.protocol !== 'https:') throw new Error('Not an https GoHighLevel page.');
    const hasAuthGlobal = typeof window.getAuthToken === 'function';
    const hasTokenGlobal = typeof window.getToken === 'function';
    const hasAuthCookie = !!cookie('access-token-v2');
    const knownHost = ['app.gohighlevel.com', 'app.leadconnectorhq.com', 'app.msgsndr.com'].includes(host);
    const whiteLabel = !knownHost && /^\/v2\//.test(path) && hasAuthGlobal && (hasAuthCookie || hasTokenGlobal);
    if (!knownHost && !whiteLabel) throw new Error(`This tab (${host}) does not look like your GoHighLevel app.`);
    if (!hasAuthGlobal && !hasAuthCookie && !hasTokenGlobal) throw new Error('Not logged in: no GoHighLevel session on this tab.');
    const urlLoc = (path.match(/\/location\/([A-Za-z0-9]{20})(?:\/|$)/) || [])[1];
    if (!locationId || locationId !== urlLoc) throw new Error(`locationId ${locationId} does not match this tab's sub-account ${urlLoc}`);
    if (/\/automation\/workflow\//.test(path)) throw new Error('This tab is a workflow builder. Open the workflows list (or any other page of the sub-account) and run again: an open builder overwrites in-page saves.');
  }
  async function who(L) {
    const t = typeof window.getToken === 'function' ? claims(await window.getToken()) : {};
    const a = claims(await token());
    let company = t.company_id;
    if (!company) { const loc = await api('GET', `/locations/${L}`); company = loc.companyId || (loc.location && loc.location.companyId); }
    return { userId: t.user_id || a.authClassId, companyId: company };
  }
  const fill = (v, map) => JSON.parse(JSON.stringify(v).replace(/\{\{(WORKFLOW_ID|LOCATION_ID|COMPANY_ID)\}\}/g, (_, k) => map[k]));
  function checkGraph(templates) {
    const ids = new Set();
    for (const node of templates) {
      if (!node || typeof node !== 'object' || typeof node.id !== 'string' || !node.id.trim() || ids.has(node.id))
        throw new Error('lint failed, nothing saved: template ids must be distinct nonblank strings');
      ids.add(node.id);
    }
    const bad = templates.flatMap((node) => [].concat(node.next || [], node.parentKey || [], node.parent || [])
      .filter((id) => !ids.has(id)).map((id) => `${node.type} ${node.id}: dangling ${id}`));
    if (bad.length) throw new Error('lint failed, nothing saved: ' + bad.join('; '));
  }
  function checkWorkflow(wf, id) {
    if (!wf || (wf.id || wf._id) !== id) throw new Error('Workflow read-back id did not match the requested workflow.');
    return wf;
  }
  // Compare every field we sent, including action attributes and graph links. The server may add
  // bookkeeping fields, so extra read-back fields are ignored; missing or changed sent fields fail.
  // Match only the node list by id. Array order inside nodes remains meaningful.
  function matchesGraph(expected, actual) {
    if (!Array.isArray(expected) || !Array.isArray(actual) || expected.length !== actual.length) return false;
    const ids = actual.map((t) => t && t.id);
    const sentIds = expected.map((t) => t && t.id);
    if (new Set(ids).size !== ids.length || new Set(sentIds).size !== sentIds.length) return false;
    const byId = new Map(actual.map((t) => [t.id, t]));
    const includes = (sent, got) => {
      if (Array.isArray(sent)) return Array.isArray(got) && sent.length === got.length && sent.every((v, i) => includes(v, got[i]));
      if (sent && typeof sent === 'object') return got && typeof got === 'object' && !Array.isArray(got)
        && Object.keys(sent).every((k) => Object.hasOwn(got, k) && includes(sent[k], got[k]));
      return sent === got;
    };
    return expected.every((t) => t && t.id && byId.has(t.id) && includes(t, byId.get(t.id)));
  }
  // Trigger ids, names and status come from the builder. Match each requested type and
  // condition payload against a distinct fresh trigger; repeated requests are saved once.
  function matchesTriggers(expected, actual) {
    if (!Array.isArray(expected) || !Array.isArray(actual)) return false;
    const requested = expected.filter((t, i) => expected.findIndex((o) => o.type === t.type && JSON.stringify(o.conditions) === JSON.stringify(t.conditions)) === i);
    const available = actual.slice();
    const includes = (sent, got) => {
      if (Array.isArray(sent)) return Array.isArray(got) && sent.length === got.length && sent.every((v, i) => includes(v, got[i]));
      if (sent && typeof sent === 'object') return got && typeof got === 'object' && !Array.isArray(got)
        && Object.keys(sent).every((k) => Object.hasOwn(got, k) && includes(sent[k], got[k]));
      return sent === got;
    };
    return requested.every((t) => {
      const i = available.findIndex((o) => o && o.type === t.type && includes(t.conditions, o.conditions));
      if (i < 0) return false;
      available.splice(i, 1);
      return true;
    });
  }
  async function readBack(L, W, companyId) {
    const wf = checkWorkflow(await api('GET', `/workflow/${L}/${W}`), W);
    const triggers = await api('GET', `/workflow/${L}/trigger?workflowId=${W}`);
    const templates = (wf.workflowData && wf.workflowData.templates) || [];
    const ids = new Set(templates.map((t) => t.id));
    const dangling = templates.flatMap((t) => [].concat(t.next || [], t.parentKey || []).filter((x) => !ids.has(x)));
    const validate = {
      assets: await api('POST', `/workflow/${L}/validate-assets`, { templates, triggers, companyId }).catch((e) => ({ error: e.message })),
      workflow: await api('POST', `/workflow/${L}/${W}/validate-workflows`, { ...wf, newTriggers: triggers }).catch((e) => ({ valid: false, error: e.body || e.message })),
    };
    return {
      workflowId: W, name: wf.name, status: wf.status, version: wf.version, nodeCount: templates.length, dangling, validate,
      builderUrl: `${location.origin}/v2/location/${L}/automation/workflow/${W}`,
      hookUrls: triggers.filter((t) => t.type === 'inbound_webhook').map((t) => `https://services.leadconnectorhq.com/hooks/${L}/webhook-trigger/${t.id}`),
      triggers: triggers.map((t) => ({ id: t.id, type: t.type, name: t.name, conditions: t.conditions, status: t.status })),
      templates, meta: wf.meta || null,
    };
  }
  async function heidiReadWorkflow({ locationId, workflowId }) {
    guard(locationId);
    return readBack(locationId, workflowId, (await who(locationId)).companyId);
  }
  async function heidiSaveWorkflow({ locationId, workflowId = null, name, graph }) {
    guard(locationId);
    if (!graph || !Array.isArray(graph.templates)) throw new Error('graph.templates missing: pass the output of heidi_workflow_compile');
    checkGraph(graph.templates);
    const requestedName = name == null ? graph.name : name;
    if (requestedName != null && (typeof requestedName !== 'string' || !requestedName.trim()))
      throw new Error('workflow name must be nonblank');
    const saveName = requestedName == null ? null : requestedName.trim();
    if (graph.status === 'published' || graph.templates.some((t) => t.status === 'published') ||
        (graph.triggers || []).some((t) => t.status === 'published'))
      throw new Error('refusing: the payload status is published; Heidi only writes Drafts');
    const L = locationId; const me = await who(L);
    let W = workflowId; let created = false;
    try { return await save(); } catch (e) {
      if (created) e.message += ` (an empty Draft ${W} was created first; pass workflowId: "${W}" to retry into it)`;
      throw e;
    }
    async function save() {
    if (!W) {
      const c = await api('POST', `/workflow/${L}`, { name: saveName || 'Heidi workflow', status: 'draft', parentId: null, updatedBy: me.userId, workflowData: { templates: [] }, modifiedSteps: [], createdSteps: [], deletedSteps: [], senderAddress: {}, stopOnResponse: false, allowMultiple: true, allowMultipleOpportunity: true, autoMarkAsRead: false, eventStartDate: '', timezone: '', triggersChanged: false, location_id: L, company_id: me.companyId }, { once: true });
      W = [c && c.id, c && c._id, c && c.workflow && c.workflow.id, c && c.workflow && c.workflow._id]
        .find((id) => typeof id === 'string' && id.trim());
      if (!W) throw new Error('create returned no usable id. Check the workflow list before retrying; the create may have succeeded.');
      created = true;
    }
    let wf = checkWorkflow(await api('GET', `/workflow/${L}/${W}`), W);
    if (wf.status !== 'draft') throw new Error(`workflow is ${wf.status}; Heidi only writes Drafts`);
    const map = { WORKFLOW_ID: W, LOCATION_ID: L, COMPANY_ID: me.companyId };
    let tpl = fill(graph.templates, map);
    const ids = new Set(tpl.map((t) => t.id));
    const bad = tpl.flatMap((t) => [].concat(t.next || [], t.parentKey || [], t.parent || []).filter((x) => !ids.has(x)).map((x) => `${t.type} ${t.id}: dangling ${x}`));
    if (bad.length) throw new Error('lint failed, nothing saved: ' + bad.join('; '));
    // Email actions that use a library template need their own copy of it first.
    const links = graph.emailTemplateLinks || [];
    if (links.length) {
      const lib = await api('GET', `/emails/builder?locationId=${L}&limit=100`).catch(() => ({ builders: [] }));
      for (const k of links) {
        const n = tpl.find((t) => t.id === k.actionId); if (!n) continue;
        const r = await api('POST', `/emails/campaigns/${L}/template`, { locationId: L, workflowId: W, actionId: k.actionId, templateId: k.libraryTemplateId }, { once: true })
          .catch((e) => { e.message += ` Inspect workflow ${W} before retrying the template copy.`; throw e; });
        const cid = r.campaign && r.campaign.documentId; // the action points at the copy's document, not the campaign record
        if (!cid) throw new Error('template link returned no id for ' + k.libraryTemplateId);
        const pv = ((lib.builders || []).find((b) => (b.id || b._id) === k.libraryTemplateId) || {}).previewUrl || '';
        n.attributes = JSON.parse(JSON.stringify(n.attributes).split(`{{LINK:${k.libraryTemplateId}}}`).join(cid).split(`{{PREVIEW:${k.libraryTemplateId}}}`).join(pv));
      }
    }
    const left = JSON.stringify(tpl).match(/\{\{[A-Z_]+(:[^}]*)?\}\}/);
    if (left) throw new Error('unfilled placeholder ' + left[0]);
    // auto-save stores broken graphs; the builder's own validator on the unsaved payload is the gate.
    const pre = await api('POST', `/workflow/${L}/${W}/validate-workflows`, { ...wf, workflowData: { templates: tpl }, newTriggers: [] }).catch((e) => ({ valid: false, error: e.body || e.message }));
    if (!pre || pre.valid !== true) throw new Error('pre-validation failed, nothing saved: ' + JSON.stringify(pre).slice(0, 1500));
    const oldTriggers = await api('GET', `/workflow/${L}/trigger?workflowId=${W}`);
    let newTriggers = oldTriggers.slice();
    for (const t of fill(graph.triggers || [], map)) {
      const dup = newTriggers.some((o) => o.type === t.type && JSON.stringify(o.conditions) === JSON.stringify(t.conditions));
      if (dup) continue; // a retry must not stack duplicate triggers
      const r = await api('POST', `/workflow/${L}/trigger`, t, { once: true });
      const tid = r.id || r._id || (r.trigger && (r.trigger.id || r.trigger._id)) || t.predeterminedId;
      const kept = { ...t, id: tid }; delete kept.triggersChanged; delete kept.company_id;
      newTriggers.push(kept);
    }
    wf = checkWorkflow(await api('GET', `/workflow/${L}/${W}`), W); // fresh version right before the PUT (stale -> 422)
    const oldIds = new Set(((wf.workflowData && wf.workflowData.templates) || []).map((t) => t.id));
    const put = { ...wf, name: saveName || wf.name, workflowData: { templates: tpl },
      createdSteps: tpl.filter((t) => !oldIds.has(t.id)).map((t) => t.id), modifiedSteps: tpl.filter((t) => oldIds.has(t.id)).map((t) => t.id),
      deletedSteps: [...oldIds].filter((i) => !ids.has(i)), senderAddress: wf.senderAddress || {}, eventStartDate: wf.eventStartDate || '',
      triggersChanged: newTriggers.length !== oldTriggers.length, oldTriggers, newTriggers, isAutoSave: true };
    if (graph.meta) put.meta = { ...(wf.meta || {}), ...graph.meta };
    try { await api('PUT', `/workflow/${L}/${W}/auto-save`, put); } catch (e) {
      if (e.status === 422) e.message += ' (if it says the previous changes were not committed: close the builder for this workflow, wait 90 s, run again)';
      throw e;
    }
    const back = await readBack(L, W, me.companyId);
    back.matchesPayload = matchesGraph(tpl, back.templates) && matchesTriggers(fill(graph.triggers || [], map), back.triggers);
    return back;
    }
  }
  // javascript_tool blanks any returned key that looks sensitive, and a graph is full of `parentKey`. So the
  // graph travels as one JSON string (`readback`, which heidi_workflow_readback_diff accepts as is) next to a
  // small summary with plain keys.
  const pack = (r) => ({
    workflowId: r.workflowId, name: r.name, status: r.status, version: r.version, nodeCount: r.nodeCount, dangling: r.dangling,
    matchesPayload: r.matchesPayload, builderUrl: r.builderUrl, hookUrls: r.hookUrls,
    checks: { workflowValid: r.validate && r.validate.workflow ? r.validate.workflow.valid : null, assetErrors: r.validate && r.validate.assets && r.validate.assets.errors ? r.validate.assets.errors.length : null },
    readback: JSON.stringify(r),
  });
  const saveOut = async (a) => pack(await heidiSaveWorkflow(a)); const readOut = async (a) => pack(await heidiReadWorkflow(a));
  saveOut.pure = { guard, fill, claims, pack, api, matchesGraph, matchesTriggers, checkGraph, checkWorkflow };
  window.heidiSaveWorkflow = saveOut; window.heidiReadWorkflow = readOut;
  return 'heidi ready';
})();
