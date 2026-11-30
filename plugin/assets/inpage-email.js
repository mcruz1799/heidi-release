/* heidi-asset:begin email */
/*
 * Heidi in-page email templates (plain-text editor). Needs heidi-core.js loaded first. Run on the sub-account's tab
 * (top frame, /v2/location/<id>/..., NOT the email template editor: an open editor saves over us).
 *
 *   await heidiEmail.list(locationId)                                        templates (id, name, plain text or not)
 *   await heidiEmail.create({ locationId, name, html, previewText })          new plain-text template with content
 *   await heidiEmail.update({ locationId, templateId, html, previewText, confirmed: true })   replace the content
 *
 * The public API needs an emails/builder.write scope the token picker does not offer a location token, so this uses
 * the page's own session: POST /emails/builder makes the template (isPlainText: true), POST /emails/builder/data
 * saves the content, and the list row (id, name, version) is the only read-back. The saved body is not readable
 * from the page, so `verified` means the row exists with that id and name, and for an update that its version moved.
 */
(() => {
  const H = window.__heidi;
  if (!H || H.version !== 1) throw new Error('Load heidi-core.js first (its own javascript_tool call), then this asset.');
  const { api, guard, receipt, needConfirm, me, pollUntil } = H;
  const PAGE = 50;
  const flat = (s) => String(s).trim().replace(/\s+/g, ' ').toLowerCase();

  /** Pure: a template save body. The user id is the signed-in user. */
  function buildSave({ locationId, templateId, userId, html, previewText }) {
    if (typeof html !== 'string' || !html.trim()) throw new Error('html must be a non-empty string');
    if (previewText !== undefined && typeof previewText !== 'string') throw new Error('previewText must be a string');
    return { locationId, templateId, updatedBy: userId, html, editorType: 'html', isPlainText: true, previewText: previewText || '' };
  }
  const row = (r) => ({ id: r.id, name: r.name, plainText: r.isPlainText === true, version: r.version, lastUpdated: r.lastUpdated });

  async function list(L) {
    guard(L);
    const rows = [];
    let total = 0;
    for (let offset = 0; offset < 1000; offset += PAGE) {
      const d = (await api('GET', `${H.B}/emails/builder?locationId=${L}&limit=${PAGE}&offset=${offset}`)).data;
      const page = d && Array.isArray(d.builders) ? d.builders : null;
      if (!page) throw new Error('Template list had no builders array; refusing to guess.');
      rows.push(...page);
      total = Number(d.total) || 0;
      if (page.length < PAGE || rows.length >= total) break;
    }
    return { templates: rows.filter((r) => typeof r.id === 'string' && r.id).map(row), complete: rows.length >= total };
  }
  const find = async (L, id) => (await list(L)).templates.find((t) => t.id === id);

  async function create({ locationId: L, name, html, previewText }) {
    guard(L);
    if (typeof name !== 'string' || !name.trim()) throw new Error('name required');
    const userId = (await me()).userId;
    if (!userId) throw new Error('Could not read the signed-in user id; create refused.');
    const body = buildSave({ locationId: L, templateId: 'x', userId, html, previewText });
    const inv = await list(L);
    if (!inv.complete) throw new Error('Template list is incomplete; create refused. Check the full inventory before retrying.');
    if (inv.templates.some((t) => flat(t.name) === flat(name))) throw new Error('A template with this name already exists; create refused.');
    const c = await api('POST', `${H.B}/emails/builder`, { locationId: L, type: 'html', title: name.trim(), isPlainText: true, updatedBy: userId, language: 'en-US' });
    const id = c.data && typeof c.data.id === 'string' ? c.data.id : '';
    if (!id) return receipt('email.create', { name, warnings: ['Create returned no usable id. Check the template list before retrying; the template may already exist.'] });
    try { await api('POST', `${H.B}/emails/builder/data`, Object.assign(body, { templateId: id }), { tries: 0 }); }
    catch { return receipt('email.create', { templateId: id, name, verified: false, warnings: ['Content save failed. The template exists empty; check it by id before retrying, do not create again.'] }); }
    const seen = await pollUntil(() => find(L, id), (t) => !!t && t.version >= 2, { tries: 8, every: 1500 });
    const t = seen.value;
    const ok = !!t && t.name === name.trim() && t.plainText === true;
    const out = receipt('email.create', { templateId: id, name, verified: ok, version: t && t.version });
    if (!t) out.warnings.push('Created, but the template is not in the list yet. Run list(locationId) before trusting it.');
    return out;
  }

  async function update({ locationId: L, templateId, html, previewText, confirmed }) {
    guard(L); needConfirm({ confirmed }, 'Changing an existing email template');
    if (typeof templateId !== 'string' || !templateId.trim()) throw new Error('templateId required');
    const userId = (await me()).userId;
    if (!userId) throw new Error('Could not read the signed-in user id; update refused.');
    const body = buildSave({ locationId: L, templateId, userId, html, previewText });
    const before = await find(L, templateId);
    if (!before) throw new Error('Template not found in this sub-account; update refused.');
    if (!before.plainText) throw new Error('Template is not a plain-text template; update refused (Heidi only writes plain-text templates).');
    try { await api('POST', `${H.B}/emails/builder/data`, body, { tries: 0 }); }
    catch { return receipt('email.update', { templateId, verified: false, before, warnings: ['Save failed or could not be confirmed. Check the template by id before retrying.'] }); }
    const seen = await pollUntil(() => find(L, templateId), (t) => !!t && (Number(t.version) > Number(before.version) || t.lastUpdated !== before.lastUpdated), { tries: 8, every: 1500 });
    const out = receipt('email.update', { templateId, verified: seen.ok, before, after: seen.value });
    if (!seen.ok) out.warnings.push('Saved, but the template version and update time did not move yet. Run list(locationId) before trusting it.');
    return out;
  }

  window.heidiEmail = Object.assign(H.expose({ list, create, update }), { pure: { buildSave } });
  return 'heidiEmail ready';
})();
/* heidi-asset:end */
