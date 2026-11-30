/* heidi-asset:begin core */
/*
 * Heidi in-page core. Load this FIRST, as its own javascript_tool call, on the customer's logged-in
 * GoHighLevel tab (top frame of a /v2/location/<id>/... page that is not a builder). It defines
 * window.__heidi, used by every other inpage-*.js asset, and returns "heidi core ready".
 *
 * It reuses the page's own session: window.getAuthToken() (Bearer, same value as the access-token-v2
 * cookie), falling back to that cookie, plus window.getToken() (the token-id header) when present.
 * Nothing is stored, logged or returned. A reload or navigation clears it: load it again.
 */
(() => {
  const B = 'https://backend.leadconnectorhq.com';
  const SV = 'https://services.leadconnectorhq.com';
  const ID = /^[A-Za-z0-9]{20}$/;
  const KNOWN_HOSTS = ['app.gohighlevel.com', 'app.leadconnectorhq.com', 'app.msgsndr.com'];
  // Pages where an open builder holds its own copy and would save it over ours.
  const BUILDER_PATHS = [
    /\/automation\/workflow\//, /\/workflow-builder\//, /\/form-builder/, /\/survey-builder/,
    /\/page-builder\//, /\/funnels-websites\/[^/]+\/[^/]+\/(?:editor|builder)/, /\/emails\/(?:create|builder|edit)/,
    /\/ai-agents\/[^?]*(?:edit|builder|configure)/, /\/conversation-ai\/[^?]*(?:edit|builder)/,
  ];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Pure: is this page a place Heidi may run? Returns { ok, reason, locationId, host }. */
  function checkPage(env) {
    const u = new URL(env.href);
    const host = u.hostname.toLowerCase();
    const locationId = (u.pathname.match(/\/location\/([A-Za-z0-9]{20})(?:\/|$)/) || [])[1] || null;
    const fail = (reason) => ({ ok: false, reason, locationId, host });
    if (!env.isTop) return fail('Run in the top frame of the GoHighLevel tab, not inside an iframe.');
    if (u.protocol !== 'https:') return fail('Not an https GoHighLevel page.');
    const known = KNOWN_HOSTS.includes(host);
    // White-label app domains: accept only pages that carry the GoHighLevel app itself
    // (its /v2/ routes, its getAuthToken global, and its session cookie or token-id global).
    const whiteLabel = !known && /^\/v2\//.test(u.pathname) && env.hasAuthGlobal && (env.hasAuthCookie || env.hasTokenGlobal);
    if (!known && !whiteLabel) return fail(`This tab (${host}) does not look like your GoHighLevel app. Open your GoHighLevel (or white-label) app and log in.`);
    if (!env.hasAuthGlobal && !env.hasAuthCookie && !env.hasTokenGlobal) return fail('Not logged in: no GoHighLevel session on this tab.');
    if (BUILDER_PATHS.some((re) => re.test(u.pathname))) return fail('This tab is a builder. An open builder saves its own copy over Heidi\'s. Open a list page of the sub-account (for example Contacts) and run again.');
    return { ok: true, reason: null, locationId, host };
  }

  /** Pure: does the locationId given match the tab? */
  function checkLocation(locationId, tabLocationId) {
    if (!ID.test(locationId || '')) return 'locationId required (20 characters)';
    if (!tabLocationId) return 'Open the requested sub-account page before running a location-scoped action.';
    if (tabLocationId && tabLocationId !== locationId) return `locationId ${locationId} does not match this tab's sub-account (${tabLocationId}). Open that sub-account first.`;
    return null;
  }

  /** Pure: should this response be retried? GoHighLevel answers rate limits with 401 too. */
  function retryable(status, opt) { return [401, 429, 500, 502, 503, 504].includes(status) || (!!(opt && opt.retry404) && status === 404); }

  const claims = (t) => { try { return JSON.parse(atob(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };
  const cookie = (n) => { const m = document.cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(n + '=')); return m ? decodeURIComponent(m.slice(n.length + 1)) : null; };

  function pageEnv() {
    return { href: location.href, isTop: window.top === window, hasAuthGlobal: typeof window.getAuthToken === 'function', hasTokenGlobal: typeof window.getToken === 'function', hasAuthCookie: !!cookie('access-token-v2') };
  }
  function guard(locationId) {
    const p = checkPage(pageEnv());
    if (!p.ok) throw new Error(p.reason);
    if (locationId !== undefined) { const e = checkLocation(locationId, p.locationId); if (e) throw new Error(e); }
    return p;
  }

  // Auth: getAuthToken() -> access-token-v2 cookie -> token-id. Every endpoint Heidi uses accepts either header alone.
  async function headers(json) {
    const h = { channel: 'APP', source: 'WEB_USER', version: '2021-07-28', Accept: 'application/json' };
    if (json) h['Content-Type'] = 'application/json';
    if (typeof window.getAuthToken === 'function') { try { h.Authorization = 'Bearer ' + (await window.getAuthToken()); } catch { /* fall through */ } }
    if (!h.Authorization && cookie('access-token-v2')) h.Authorization = 'Bearer ' + cookie('access-token-v2');
    if (typeof window.getToken === 'function') { try { h['token-id'] = await window.getToken(); } catch { /* optional */ } }
    if (!h.Authorization && !h['token-id']) throw new Error('No GoHighLevel session on this tab. Log in and run again.');
    return h;
  }

  async function api(method, url, body, opt = {}) {
    const target = new URL(/^https?:\/\//i.test(url) ? url : B + url);
    if (target.protocol !== 'https:' || ![B, SV].includes(target.origin) || target.username || target.password)
      throw new Error('API URL must use an approved GoHighLevel HTTPS origin.');
    url = target.toString();
    const endpoint = url.replace(/\?.*/, '');
    const read = method.toUpperCase() === 'GET';
    const retries = opt.tries || 4;
    const backoff = (i) => sleep(800 * 2 ** i + Math.random() * 300);
    for (let i = 0; ; i++) {
      let r;
      try { r = await fetch(url, { method, headers: await headers(body !== undefined), body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' }); }
      catch {
        if (read && i < retries) { await backoff(i); continue; }
        throw new Error(`${method} ${endpoint} -> network error.${read ? '' : ' Check the object before retrying; the write may have succeeded.'}`);
      }
      if (r.status >= 300 && r.status < 400)
        throw new Error(`${method} ${endpoint} -> ${r.status} redirect refused; destination was not contacted.${read ? '' : ' Check the object before retrying; the write may have succeeded.'}`);
      let tx;
      try { tx = await r.text(); }
      catch {
        if (read && i < retries) { await backoff(i); continue; }
        throw new Error(`${method} ${endpoint} -> ${r.status} response read failed.${read ? '' : ' Check the object before retrying; the write may have succeeded.'}`);
      }
      let j = tx;
      if (tx) {
        try { j = JSON.parse(tx); }
        catch {
          if (r.ok) throw new Error(`${method} ${endpoint} -> ${r.status} malformed JSON response.${read ? '' : ' Check the object before retrying; the write may have succeeded.'}`);
        }
      }
      if (r.ok || !read || !retryable(r.status, opt) || i >= retries) {
        if (!r.ok && !opt.soft) { const e = new Error(`${method} ${endpoint} -> ${r.status}.${read ? '' : ' Check the object before retrying; the write may have succeeded.'}`); e.status = r.status; throw e; }
        return { status: r.status, data: j };
      }
      await backoff(i);
    }
  }

  /** Poll fn() until test(value) is true. Returns { value, ok, tries }. */
  async function pollUntil(fn, test, { tries = 10, every = 1000 } = {}) {
    let value;
    for (let i = 1; i <= tries; i++) { value = await fn(); if (test(value)) return { value, ok: true, tries: i }; await sleep(every); }
    return { value, ok: false, tries };
  }

  async function me() {
    const t = typeof window.getToken === 'function' ? claims(await Promise.resolve().then(() => window.getToken()).catch(() => '')) : {};
    const a = claims(cookie('access-token-v2') || '');
    return { userId: t.user_id || a.authClassId || null, companyId: t.company_id || a.companyId || null };
  }

  // Returned values under credential-looking keys must be removed, including nested server data.
  const SENSITIVE = /token|auth|secret|key|bearer|cookie|password/i;
  const SWAP = { token: 'tkn', auth: 'ath', secret: 'scrt', key: 'ky', bearer: 'brr', cookie: 'cke', password: 'pwd' };
  function safe(v, depth = 0) {
    if (v === null || typeof v !== 'object') return v;
    if (depth > 40) return '[REDACTED]';
    if (Array.isArray(v)) return v.map((x) => safe(x, depth + 1));
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      const sensitive = SENSITIVE.test(k);
      o[sensitive ? k.replace(new RegExp(SENSITIVE.source, 'gi'), (m) => SWAP[m.toLowerCase()]) : k] = sensitive ? '[REDACTED]' : safe(x, depth + 1);
    }
    return o;
  }
  /** Wrap an asset's public functions so every result passes through safe(). */
  function expose(api) {
    const out = {};
    for (const [k, fn] of Object.entries(api)) out[k] = typeof fn === 'function' ? async (...a) => safe(await fn(...a)) : fn;
    return out;
  }
  const receipt = (op, fields) => Object.assign({ ok: true, op, verified: false, warnings: [] }, fields);
  const needConfirm = (opt, what) => { if (!opt || opt.confirmed !== true) throw new Error(`${what} needs the customer's explicit OK in chat first; then call again with confirmed: true.`); };

  window.__heidi = { version: 1, B, SV, ID, sleep, api, guard, me, pollUntil, receipt, needConfirm, safe, expose, pure: { checkPage, checkLocation, retryable, claims, safe } };
  const p = checkPage(pageEnv());
  return p.ok ? 'heidi core ready' : 'heidi core loaded, but this page is not usable: ' + p.reason;
})();
/* heidi-asset:end */
