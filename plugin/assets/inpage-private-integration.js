/* heidi-asset:begin private-integration */
/*
 * Heidi in-page Private Integration token for a sub-account, created from the customer's own tab.
 * Needs heidi-core.js loaded first. Run on that sub-account's tab (top frame, /v2/location/<id>/...).
 * Run ONLY after the customer agreed in chat to Heidi creating the token with the scopes listed.
 * Proven for an agency-admin user; other users may not be allowed to manage integrations.
 *
 *   await heidiPIT.list(locationId)
 *   await heidiPIT.mint({ locationId, scopes: [...], name: 'Heidi', confirmed: true })
 *   await heidiPIT.revoke(locationId, integrationId, { confirmed: true })
 *
 * THE TOKEN NEVER LEAVES THE PAGE THROUGH THIS SCRIPT. GoHighLevel returns it once. mint() keeps it in
 * a closure and shows the customer a small panel on their own screen with a "Copy
 * token" button (their click puts it on their clipboard). The token is never written into the page's
 * DOM text, never logged and never returned: the receipt holds only the integration id and scopes.
 * The customer pastes it into `heidi-mcp setup` in their own terminal. Closing the panel, or ten
 * minutes passing, wipes it.
 */
(() => {
  const H = window.__heidi;
  if (!H || H.version !== 1) throw new Error('Load heidi-core.js first (its own javascript_tool call), then this asset.');
  const { api, guard, SV, receipt, needConfirm } = H;
  const P = (L) => `/marketplace/private-integration/location/${L}`;
  const SCOPE = /^[a-zA-Z]+(?:\/[a-zA-Z]+)?(?:\.[a-zA-Z]+)*\.(?:readonly|write|create|delete|publish)$/;
  const normalizedName = (value) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toLowerCase() : '';

  /** Pure: least-privilege scope list, no wildcards, no duplicates. */
  function checkScopes(scopes) {
    if (!Array.isArray(scopes) || !scopes.length) throw new Error('scopes required: list only what Heidi needs (see onboarding-pit-scopes)');
    const bad = scopes.flatMap((s, index) => typeof s !== 'string' || !SCOPE.test(s) ? [index + 1] : []);
    if (bad.length) throw new Error(`not a scope name at position${bad.length === 1 ? '' : 's'} ${bad.join(', ')}`);
    if (new Set(scopes).size !== scopes.length) throw new Error('duplicate scopes');
    return [...scopes].sort();
  }
  /** Pure: what the receipt may carry. Never the token. */
  function safeReceipt(created, verifyStatus) {
    return { integrationId: created._id || created.id, name: created.name, scopes: created.scopes, worksOnApi: verifyStatus === 200, verifyStatus };
  }

  function showPanel(tok, name) {
    let token = tok;
    const host = document.createElement('div');
    host.setAttribute('data-heidi-panel', '1');
    host.style.cssText = 'position:fixed;z-index:2147483647;right:24px;bottom:24px;';
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = '<style>div{font:14px/1.4 system-ui,sans-serif;background:#fff;color:#111;border:1px solid #ccc;border-radius:10px;padding:16px;width:320px;box-shadow:0 8px 24px rgba(0,0,0,.18)}button{font:inherit;margin:8px 8px 0 0;padding:6px 12px;border-radius:6px;border:1px solid #888;background:#f4f4f4;cursor:pointer}b{display:block;margin-bottom:6px}</style>'
      + '<div><b>Heidi: your new token is ready</b><span id="m"></span><br><button id="c">Copy token</button><button id="d">Done (wipe it)</button></div>';
    root.getElementById('m').textContent = `"${name}" was created. Click Copy, then paste it into heidi-mcp setup in your terminal. It is not shown here or in the chat.`;
    const wipe = () => { token = null; host.remove(); };
    root.getElementById('c').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(token); root.getElementById('m').textContent = 'Copied. Paste it into heidi-mcp setup, then click Done.'; }
      catch { root.getElementById('m').textContent = 'Copy was blocked by the browser. Click Done and ask Heidi to revoke and recreate it, or create it yourself in Settings > Private Integrations.'; }
    });
    root.getElementById('d').addEventListener('click', wipe);
    setTimeout(wipe, 10 * 60 * 1000);
    document.body.appendChild(host);
  }

  async function inventory(L, requireComplete = false) {
    guard(L);
    const d = (await api('GET', P(L))).data;
    const rows = Array.isArray(d) ? d : d && typeof d === 'object' && !Array.isArray(d)
      ? (Array.isArray(d.data) ? d.data : d.integrations) : undefined;
    if (!Array.isArray(rows) || rows.some((x) => !x || typeof x !== 'object' || Array.isArray(x)
      || typeof (x._id || x.id) !== 'string' || !(x._id || x.id).trim()
      || typeof x.name !== 'string' || !x.name.trim()
      || !Array.isArray(x.scopes) || x.scopes.some((scope) => typeof scope !== 'string' || !scope.trim()))) {
      throw new Error('Private integration list is malformed. Check the inventory before creating or confirming revocation.');
    }
    if (requireComplete && d && !Array.isArray(d)) {
      const pages = [d, d.pagination].filter((part) => part && typeof part === 'object' && !Array.isArray(part));
      if (pages.some((part) => part.next || part.nextPage || part.hasMore === true || part.hasNext === true || part.hasNextPage === true
        || (part.total !== undefined && (!Number.isSafeInteger(part.total) || part.total > rows.length)))) {
        throw new Error('Private integration inventory is incomplete. Check all pages before creating an integration.');
      }
    }
    return rows.map((x) => ({ id: x._id || x.id, name: x.name, scopes: x.scopes, createdAt: x.createdAt }));
  }

  async function list(L) { return inventory(L); }

  async function mint({ locationId: L, scopes, name = 'Heidi', description = 'Created by Heidi with the account owner\'s consent', confirmed }) {
    guard(L); const sc = checkScopes(scopes); needConfirm({ confirmed }, 'Creating an access token');
    if (typeof name !== 'string' || !name.trim()) throw new Error('Integration name must be a nonblank string.');
    name = name.trim().replace(/\s+/g, ' ');
    if ((await inventory(L, true)).some((x) => normalizedName(x.name) === normalizedName(name))) throw new Error('An integration with that name already exists. Revoke it first (customer\'s OK) or pick another name.');
    const r = await api('POST', P(L), { name, description, scopes: sc, locationId: L });
    const created = r.data && typeof r.data === 'object' && !Array.isArray(r.data) ? r.data : {};
    const rawId = created._id || created.id;
    const integrationId = typeof rawId === 'string' && rawId.trim() ? rawId : undefined;
    const tok = created.activeToken;
    if (typeof tok !== 'string' || !tok.trim()) return receipt('pit.mint', {
      integrationId,
      warnings: ['Integration creation returned no usable token. Check the integration list before retrying a create; revoke it in Settings > Private Integrations if it exists.'],
    });
    showPanel(tok, name);
    // Keep the one-time token available to the customer even when either verification read fails.
    let status;
    let probeFailed = false;
    try {
      status = (await fetch(`${SV}/locations/${L}`, { headers: { Authorization: 'Bearer ' + tok, Version: '2021-07-28', Accept: 'application/json' } })).status;
    } catch { probeFailed = true; }
    // No by-id integration read is established here. The token probe and list cannot verify the created object.
    const out = receipt('pit.mint', Object.assign(safeReceipt(r.data, status), { verified: false, delivery: 'copy panel on the customer\'s screen' }));
    if (probeFailed) out.warnings.push('API token probe failed. Check the integration by id and run heidi_check_scopes after setup before retrying a create.');
    out.warnings.push('Integration creation needs a manual by-id check in Settings > Private Integrations before retrying a create.');
    if (status !== undefined && status !== 200) out.warnings.push(`API token probe returned ${status}; check scopes after setup.`);
    if (!sc.includes('locations.readonly')) out.warnings.push('Without locations.readonly the token could not be test-called; heidi_check_scopes will prove it after setup.');
    return out;
  }

  async function revoke(L, id, opt) {
    guard(L); needConfirm(opt, 'Revoking an access token');
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('Integration id must be a nonblank id without path characters.');
    if (!(await inventory(L, true)).some((integration) => integration.id === id))
      throw new Error('Integration id is absent from this sub-account inventory; revocation refused.');
    await api('DELETE', `${P(L)}/integration/${id}`);
    return receipt('pit.revoke', { integrationId: id, verified: false,
      warnings: ['Revocation needs a manual by-id check in Settings > Private Integrations before retrying; the revoke may have succeeded.'] });
  }

  window.heidiPIT = Object.assign(H.expose({ list, mint, revoke }), { pure: { checkScopes, safeReceipt } });
  return 'heidiPIT ready';
})();
/* heidi-asset:end */
