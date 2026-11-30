/* heidi-asset:begin conversation-ai */
/*
 * Heidi in-page Conversation AI (prompt-based bots). Needs heidi-core.js loaded first. Run on the
 * sub-account's tab (top frame, /v2/location/<id>/..., NOT the bot editor: its Save overwrites ours).
 *
 *   await heidiConvAI.list(locationId)
 *   await heidiConvAI.get(locationId, botId)                    summary; { raw: true } for the full object
 *   await heidiConvAI.create({ locationId, name, businessName, prompt })    always created OFF
 *   await heidiConvAI.update({ locationId, botId, patch: { waitTime: 5, fullPrompt: '...' }, confirmed })
 *
 * Heidi never switches a bot on (mode other than 'off'): a live bot answers real leads, so that stays
 * the customer's own click in the UI. Changing a bot that is already live needs confirmed: true.
 */
(() => {
  const H = window.__heidi;
  if (!H || H.version !== 1) throw new Error('Load heidi-core.js first (its own javascript_tool call), then this asset.');
  const { api, guard, SV, pollUntil, receipt, needConfirm } = H;
  const E = `${SV}/ai-employees/employees`;
  // The PUT validator answers 422 naming each of these; strip them and send the name as employeeName.
  const READONLY = ['id', '_id', 'name', 'employeeType', 'errors', 'workingHours', 'traceId', 'steps', 'botSubType'];
  const EDITABLE = ['employeeName', 'businessName', 'fullPrompt', 'personality', 'goal', 'instructions', 'waitTime', 'waitTimeUnit',
    'sleepEnabled', 'sleepTime', 'sleepTimeUnit', 'sleepOnManualMessage', 'sleepOnWorkflowMessage', 'autoPilotMaxMessages',
    'respondToImages', 'respondToAudio', 'responseLength', 'aiResponseLengthEnabled', 'llm', 'knowledgeBaseIds', 'summary', 'mode'];

  /** Pure: refuse anything that switches a bot on, and unknown keys. */
  function checkPatch(patch) {
    if (!patch || typeof patch !== 'object' || !Object.keys(patch).length) throw new Error('patch required');
    if ('mode' in patch && patch.mode !== 'off') throw new Error('Heidi does not switch a bot on. Ask the customer to turn it on in the Conversation AI settings.');
    const bad = Object.keys(patch).filter((k) => k !== 'name' && !EDITABLE.includes(k));
    if (bad.length) throw new Error('not an editable bot setting: ' + bad.join(', '));
    for (const key of ['name', 'employeeName', 'fullPrompt']) {
      if (key in patch && (typeof patch[key] !== 'string' || !patch[key].trim()))
        throw new Error(key + ' must contain text');
    }
    if ('name' in patch && 'employeeName' in patch && patch.name !== patch.employeeName)
      throw new Error('name and employeeName must match when both are supplied');
  }
  /** Pure: full PUT body from the current bot plus a patch. */
  function toPutBody(L, cur, patch) {
    const b = Object.assign({}, cur, patch, { locationId: L, employeeName: (patch && (patch.name || patch.employeeName)) || cur.employeeName || cur.name });
    for (const k of READONLY) delete b[k];
    return b;
  }
  /** Pure: create body (prompt bot, mode off). */
  function createBody({ locationId: L, name, businessName = '', prompt, model = 'gpt-4.1' }) {
    if (typeof name !== 'string' || !name.trim() || typeof prompt !== 'string' || !prompt.trim()) throw new Error('name and prompt required');
    return { locationId: L, employeeName: name, businessName, mode: 'off', isPrimary: false, waitTime: 2, waitTimeUnit: 'seconds',
      sleepEnabled: false, sleepOnManualMessage: false, sleepOnWorkflowMessage: false, sleepTime: 2, sleepTimeUnit: 'hours', autoPilotMaxMessages: 75,
      actions: [], personality: '', goal: '', instructions: '', fullPrompt: prompt, botType: 'PROMPT_BASED_BOT', knowledgeBaseIds: [], knowledgeBaseTriggers: [],
      summary: { enabled: false, inactivity: { value: 15, unit: 'minutes' }, minimumMessages: 3, workflowIds: [], emailNotifications: { admins: false, allUsers: false, contactAssignedUser: false, specificUsers: [], customEmail: '' } },
      respondToImages: false, respondToAudio: false, objectiveBuilderWorkflowId: '', isObjectiveBuilderEnabled: false, llm: { primary: model },
      emailWaitTime: 1, emailWaitTimeUnit: 'minutes',
      emailSettings: { senderDetails: { fromName: '', fromEmail: '', ccEnabled: true, bccEnabled: true, ccRecipients: [], bccRecipients: [] }, replyBehavior: { greetingPersonalization: '', waitTimeType: 'same', customWaitTime: 1, customWaitTimeUnit: 'minutes' }, emailFormat: 'plain_text', signature: '', templateId: '' },
      aiResponseLengthEnabled: false, responseLength: 'balanced',
      richElementSettings: { enabled: true, customRulesOnly: false, elements: { richText: { enabled: true }, quickReplies: { enabled: true }, linkButtons: { enabled: true }, list: { enabled: true }, image: { enabled: true }, file: { enabled: true } }, customInstructions: [] } };
  }
  /** Pure: which patched keys the read-back does not show yet. */
  function unapplied(patch, after) {
    return Object.keys(patch).filter((k) => {
      const key = k === 'name' ? 'name' : k;
      const want = patch[k]; const got = k === 'name' ? after.employeeName : after[key];
      return JSON.stringify(want) !== JSON.stringify(got);
    });
  }
  const summary = (e) => ({ botId: e.id || e._id, name: e.name || e.employeeName, mode: e.mode, botType: e.botType, waitTime: e.waitTime, waitTimeUnit: e.waitTimeUnit, businessName: e.businessName, model: e.llm && e.llm.primary, promptChars: (e.fullPrompt || '').length, knowledgeBases: (e.knowledgeBaseIds || []).length, actions: (e.actions || []).length });

  function hasMore(d, count) {
    return [d, d?.pagination].some((page) => page && typeof page === 'object' && !Array.isArray(page)
      && (page.next || page.nextPage || page.hasMore === true
        || (page.total !== undefined && (!Number.isSafeInteger(page.total) || page.total > count))));
  }

  async function list(L) {
    guard(L);
    const data = (await api('GET', `${E}/dashboard/search?locationId=${L}&limit=50`)).data;
    const employees = data?.employees;
    if (!Array.isArray(employees)) throw new Error('Bot search returned no usable employee list.');
    if (employees.some((e) => !e || typeof e !== 'object' || typeof (e.id || e._id) !== 'string' || !(e.id || e._id).trim() || typeof (e.name || e.employeeName) !== 'string' || !(e.name || e.employeeName).trim()))
      throw new Error('Bot search contains a malformed row; inventory is unknown.');
    const complete = employees.length < 50 && !hasMore(data, employees.length);
    return {
      bots: employees.map(summary),
      complete,
      warnings: complete ? [] : ['Bot search may have more rows. Treat this inventory as incomplete.'],
    };
  }
  async function raw(L, id) { return (await api('GET', `${E}/${id}?locationId=${L}`, undefined, { retry404: true, tries: 5 })).data; }
  async function get(L, id, opt) {
    guard(L);
    const e = await raw(L, id);
    if (!e || (e.id || e._id) !== id) throw new Error('Bot read-back id did not match the requested bot.');
    return opt && opt.raw ? e : summary(e);
  }
  async function create(args) {
    guard(args.locationId);
    if (args.mode && args.mode !== 'off') throw new Error('Bots are created OFF. Turning one on is the customer\'s click.');
    const body = createBody(args);
    const inventory = await list(args.locationId);
    if (!inventory.complete) throw new Error('Bot inventory is incomplete; check existing bots before creating another.');
    const wanted = body.employeeName.trim().replace(/\s+/g, ' ').toLowerCase();
    if (inventory.bots.some((bot) => bot.name.trim().replace(/\s+/g, ' ').toLowerCase() === wanted))
      throw new Error('A bot with this name already exists; check it before creating another.');
    const r = await api('POST', E, body);
    const id = [r.data && r.data.id, r.data && r.data._id].find((value) => typeof value === 'string' && value.trim());
    if (!id) return receipt('bot.create', { botId: null, verified: false,
      warnings: ['Create returned no usable id. Check the bot list before retrying; a bot may already exist.'] });
    let back;
    try { back = await raw(args.locationId, id); } // new ids can 404 for a moment; raw() retries 404
    catch { return receipt('bot.create', { botId: id, verified: false,
      warnings: ['Read-back failed. Check this bot by id before retrying; the create may have succeeded.'] }); }
    if (!back || typeof back !== 'object' || Array.isArray(back))
      return receipt('bot.create', { botId: id, verified: false,
        warnings: ['Read-back was malformed. Check this bot by id before retrying; the create may have succeeded.'] });
    return receipt('bot.create', Object.assign(summary(back), { botId: id, verified: (back.id || back._id) === id && back.locationId === args.locationId && back.mode === 'off' && back.isPrimary === false && back.employeeName === body.employeeName
      && back.fullPrompt === body.fullPrompt && back.businessName === body.businessName && back.llm?.primary === body.llm.primary
      && ['actions', 'knowledgeBaseIds', 'knowledgeBaseTriggers'].every((key) => Array.isArray(back[key]) && back[key].length === 0) }));
  }
  async function update({ locationId: L, botId, patch, confirmed }) {
    guard(L); checkPatch(patch);
    const cur = await raw(L, botId);
    if (!cur || (cur.id || cur._id) !== botId) throw new Error('Bot read-back id did not match the requested bot; update refused.');
    if (cur.locationId !== L) throw new Error('Bot owner sub-account is missing or does not match the requested sub-account; update refused.');
    if (typeof cur.mode !== 'string' || !cur.mode.trim()) throw new Error('Bot mode is unknown; update refused.');
    if (cur.mode !== 'off') needConfirm({ confirmed }, `Changing a bot that is live (mode ${cur.mode})`);
    await api('PUT', `${E}/${botId}`, toPutBody(L, cur, patch));
    let r;
    try { r = await pollUntil(() => raw(L, botId), (a) => a && (a.id || a._id) === botId && a.locationId === L && a.mode === cur.mode && !unapplied(patch, a).length, { tries: 6, every: 1000 }); }
    catch { return receipt('bot.update', { botId, changed: Object.keys(patch), verified: false, before: summary(cur),
      warnings: ['Read-back failed. Check this bot by id before retrying; the update may have succeeded.'] }); }
    if (!r.value || typeof r.value !== 'object' || Array.isArray(r.value))
      return receipt('bot.update', { botId, changed: Object.keys(patch), verified: false, before: summary(cur),
        warnings: ['Read-back was malformed. Check this bot by id before retrying; the update may have succeeded.'] });
    const out = receipt('bot.update', Object.assign(summary(r.value), { botId, changed: Object.keys(patch), verified: r.ok, before: summary(cur) }));
    if (!r.ok) out.warnings.push((r.value?.id || r.value?._id) !== botId ? 'Read-back id did not match the updated bot.'
      : r.value.locationId !== L ? 'Read-back owner sub-account is missing or does not match; check this bot before continuing.'
        : r.value.mode !== cur.mode ? 'Read-back mode changed unexpectedly; check this bot before continuing.'
        : 'Read-back does not show: ' + unapplied(patch, r.value).join(', '));
    return out;
  }

  window.heidiConvAI = Object.assign(H.expose({ list, get, create, update }), { pure: { checkPatch, toPutBody, createBody, unapplied } });
  return 'heidiConvAI ready';
})();
/* heidi-asset:end */
