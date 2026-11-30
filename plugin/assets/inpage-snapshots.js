/* heidi-asset:begin snapshots */
/*
 * Heidi in-page snapshots. Needs heidi-core.js loaded first. Agency-admin users only: snapshots are
 * agency-level. Run on any page of the agency's app (top frame, not a builder).
 *
 *   await heidiSnapshot.categories(sourceLocationId)            asset categories in a sub-account
 *   await heidiSnapshot.assets(sourceLocationId, 'workflow')    pickable assets of one category
 *   await heidiSnapshot.create({ name, sourceLocationId, select: { workflow: [ids], tags: [ids] } })
 *   await heidiSnapshot.refresh({ snapshotId, sourceLocationId, select, keepExisting: true })
 *   await heidiSnapshot.contents(snapshotId)                     assets + version history
 *   await heidiSnapshot.list()
 *   await heidiSnapshot.locations(snapshotId, query)            candidate sub-accounts for a push
 *   await heidiSnapshot.conflicts({ snapshotId, locationIds, select })
 *   await heidiSnapshot.push({ snapshotId, locationIds, select, overwrite: [], confirmed: true })
 *   await heidiSnapshot.remove(snapshotId, { confirmed: true })   no undo
 *
 * Push: overwrite [] (default) skips every conflict, so nothing existing changes. overwrite ['workflow']
 * or 'all' replaces those categories in the destination. Only on the customer's explicit choice.
 * Every call returns a JSON receipt { ok, op, verified, warnings, ... }.
 */
(() => {
  const H = window.__heidi;
  if (!H || H.version !== 1) throw new Error('Load heidi-core.js first (its own javascript_tool call), then this asset.');
  const { api, guard, ID, sleep, pollUntil, receipt, needConfirm } = H;
  // Asset ids are not all 20-char location-style ids: workflows, for one, use UUIDs.
  const ASSET_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

  function validSelection(select) {
    if (!select || typeof select !== 'object' || Array.isArray(select)) throw new Error('select must contain asset ids by category');
    for (const [k, ids] of Object.entries(select)) {
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string' && ASSET_ID.test(id)))
        throw new Error('select.' + k + ' must be an array of usable asset ids');
    }
  }

  /** Pure: selection payload. exemptClone must list ONLY categories with nothing selected: listing a
   *  selected category there silently produces an empty snapshot (201, "added: 0"). */
  function buildSelection(cats, select) {
    if (!Array.isArray(cats) || cats.some((k) => typeof k !== 'string' || !k.trim()) || new Set(cats).size !== cats.length)
      throw new Error('Snapshot category list is unavailable or malformed');
    validSelection(select || {});
    const sel = {}; cats.forEach((k) => (sel[k] = []));
    for (const [k, v] of Object.entries(select || {})) {
      if (!(k in sel)) throw new Error('unknown asset category ' + k + ' (see categories())');
      sel[k] = [...new Set(v)];
    }
    if (!Object.values(sel).some((v) => v.length)) throw new Error('select is empty: a snapshot with nothing selected comes out empty');
    return { exemptClone: cats.filter((k) => !sel[k].length), selectedAssets: sel };
  }

  /** Pure: did the snapshot capture every selected id? Extra dependent assets are allowed. */
  function checkContents(select, contents) {
    const short = {};
    for (const [k, ids] of Object.entries(select || {})) {
      if (!ids.length) continue;
      const got = (contents && contents[k]) || [];
      const captured = new Set(got.map((a) => a.id));
      const selected = new Set(ids);
      const found = [...selected].filter((id) => captured.has(id)).length;
      if (found < selected.size) short[k] = { selected: selected.size, captured: found };
    }
    const empty = !contents || !Object.values(contents).some((v) => v && v.length);
    return { verified: !empty && !Object.keys(short).length, empty, short };
  }

  /** Pure: push body. conflicts = [{ id: locationId, conflicts: { cat: [ids] } }].
   *  skipData lists conflict ids to SKIP; an empty list for a category means overwrite it. */
  function buildPushBody({ locationIds, select, conflicts, overwrite = [] }) {
    if (overwrite !== 'all' && !Array.isArray(overwrite)) throw new Error("overwrite must be [] , a list of categories, or 'all'");
    if (Array.isArray(overwrite) && (overwrite.some((k) => typeof k !== 'string' || !Array.isArray(select[k]) || !select[k].length) ||
        new Set(overwrite).size !== overwrite.length))
      throw new Error('overwrite must name each selected asset category at most once');
    if (!Array.isArray(conflicts)) throw new Error('conflict details must be an array');
    const over = (k) => overwrite === 'all' || overwrite.includes(k);
    const skipData = {};
    const seen = new Set();
    for (const row of conflicts) {
      if (!row || typeof row !== 'object' || typeof row.id !== 'string' || !ID.test(row.id) || !locationIds.includes(row.id) || seen.has(row.id) ||
          !row.conflicts || typeof row.conflicts !== 'object' || Array.isArray(row.conflicts))
        throw new Error('conflict details contain a malformed, repeated or unrequested destination');
      seen.add(row.id);
      const assets = {};
      for (const [k, ids] of Object.entries(row.conflicts)) {
        if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string' && ASSET_ID.test(id)))
          throw new Error('conflict details contain invalid asset ids for ' + k);
        if (!Array.isArray(select[k]) || !select[k].length || ids.some((id) => !select[k].includes(id)))
          throw new Error('conflict details contain a category or asset outside the selected assets');
        assets[k] = over(k) ? [] : ids;
      }
      skipData[row.id] = { assets, skipAllConflicts: false };
    }
    const ld = { selectedLocationIds: locationIds, excludedLocationIds: [], isGlobalSelectChecked: false };
    return {
      selectedSnapshotAssets: select, snapshotType: 'own', autoIncludeDependentAssets: true,
      selectedLocationsData: {
        all: Object.assign({}, ld, { selectedLocationsCount: 0 }),
        available: Object.assign({}, ld, { selectedLocationsCount: locationIds.length }),
        linked: { selectedLocationIds: [], excludedLocationIds: [], isGlobalSelectChecked: false, selectedLocationsCount: 0 },
      },
      selectedLocationIds: locationIds, globalLocationConflictSelect: false, shouldOverwriteAllConflicts: overwrite === 'all', skipData,
    };
  }

  /** Pure: what the push will do per location, for the confirmation message. */
  function summarizeConflicts(conflicts, overwrite = []) {
    return (conflicts || []).map((row) => {
      const out = { locationId: row.id, overwrite: {}, skip: {} };
      for (const [k, ids] of Object.entries(row.conflicts || {})) {
        if (!ids.length) continue;
        (overwrite === 'all' || (Array.isArray(overwrite) && overwrite.includes(k)) ? out.overwrite : out.skip)[k] = ids.length;
      }
      return out;
    });
  }

  let companyCache = null;
  async function company() {
    if (companyCache) return companyCache;
    const p = guard();
    let c = (await H.me()).companyId;
    if (!c && p.locationId) { const l = (await api('GET', `/locations/${p.locationId}`, undefined, { soft: true })).data || {}; c = l.companyId || (l.location && l.location.companyId); }
    if (!c) throw new Error('Could not tell the agency (companyId) from this tab. Open a sub-account page and load again.');
    return (companyCache = c);
  }
  const needId = (v, what) => { if (!ID.test(v || '')) throw new Error(what + ' required'); };
  const hasMore = (data, count) => [data, data?.pagination].some((page) => page && typeof page === 'object' && !Array.isArray(page)
    && (page.next || page.nextPage || page.hasMore === true || page.hasNext === true || page.hasNextPage === true
      || (page.total !== undefined && (!Number.isSafeInteger(page.total) || page.total > count))));

  async function categories(L) {
    needId(L, 'sourceLocationId'); const C = await company();
    const data = (await api('GET', `/snapshots/assets/asset-names?locationId=${L}&companyId=${C}`)).data;
    const cats = data && data.data;
    if (!Array.isArray(cats) || cats.some((k) => typeof k !== 'string' || !k.trim()) || new Set(cats).size !== cats.length)
      throw new Error('Snapshot category list is unavailable or malformed');
    return cats;
  }
  async function assets(L, type) {
    needId(L, 'sourceLocationId'); const C = await company();
    const data = (await api('GET', `/snapshots/v2/preFetchAssets/${L}?companyId=${C}&assetType=${encodeURIComponent(type)}`)).data;
    const rows = data && data.data;
    if (!Array.isArray(rows) || rows.some((a) => !a || typeof a !== 'object' || typeof a.id !== 'string' || !ASSET_ID.test(a.id) ||
        typeof a.name !== 'string' || !a.name.trim())) throw new Error('Snapshot asset picker is unavailable or malformed');
    if (hasMore(data, rows.length)) throw new Error('Snapshot asset picker is incomplete; fetch the full source inventory before writing.');
    return rows.map((a) => ({ id: a.id, name: a.name, type: a.type, parentId: a.parentId || null }));
  }
  async function contentsRaw(id) {
    const C = await company(); const r = await api('GET', `/snapshots/${id}/assets?type=own&companyId=${C}`, undefined, { soft: true });
    if (r.status === 400) return {};
    const data = r.data;
    if (!data || typeof data !== 'object' || Array.isArray(data) || Object.values(data).some((rows) =>
      !Array.isArray(rows) || rows.some((a) => !a || typeof a !== 'object' || typeof a.id !== 'string' || !ASSET_ID.test(a.id))))
      throw new Error('Snapshot contents are unavailable or malformed');
    return data;
  }
  async function contents(id) {
    needId(id, 'snapshotId'); const C = await company(); const a = await contentsRaw(id);
    const v = (await api('GET', `/snapshots/snapshot-versions/${id}?companyId=${C}`, undefined, { soft: true })).data;
    if (!v || !Array.isArray(v.items) || v.items.some((i) => !i || typeof i !== 'object' || Array.isArray(i) ||
      !((typeof i.version === 'number' && Number.isFinite(i.version)) || (typeof i.version === 'string' && i.version.trim())) ||
      typeof i.createdAt !== 'string' || !i.createdAt.trim()) ||
      new Set(v.items.map((i) => String(i.version))).size !== v.items.length)
      throw new Error('Snapshot versions are unavailable or malformed');
    return {
      snapshotId: id,
      assets: Object.fromEntries(Object.entries(a).map(([k, x]) => [k, x.map((i) => ({ id: i.id, name: i.name }))])),
      versions: v.items.map((i) => Object.assign({ version: i.version, at: i.createdAt }, i.updateSummary)),
    };
  }
  async function waitReady(id) {
    const C = await company();
    const r = await pollUntil(async () => (await api('GET', `/snapshots/snapshotDetails/${id}?companyId=${C}`)).data, (d) => d && d.dehydrationStatus && d.dehydrationStatus.state === 'completed', { tries: 60, every: 2000 });
    if (!r.ok) throw new Error('snapshot still processing after 2 minutes: ' + id + '. Check contents() later.');
    await sleep(1500);
  }
  async function verifyCut(op, id, select, extra, previousVersions = null) {
    await waitReady(id);
    // contents lag the "completed" state by a moment: poll until they show the selection
    const r = await pollUntil(() => contents(id), (c) => checkContents(select, c.assets).verified &&
      (previousVersions === null || c.versions.some((v) => !previousVersions.has(String(v.version)))), { tries: 5, every: 2000 });
    const chk = checkContents(select, r.value.assets);
    const counts = Object.fromEntries(Object.entries(r.value.assets).map(([k, v]) => [k, v.length]));
    const versions = r.value.versions.map((v) => ({ version: v.version, at: v.at }));
    const newVersion = previousVersions === null || versions.some((v) => !previousVersions.has(String(v.version)));
    const out = receipt(op, Object.assign({ snapshotId: id, verified: chk.verified && newVersion, contents: counts, versions }, extra));
    if (chk.empty) { out.ok = false; out.warnings.push('The snapshot came out EMPTY. Do not push it. Re-run with the selection from assets(), or delete it.'); }
    else if (!chk.verified) out.warnings.push('Missing selected assets: ' + JSON.stringify(chk.short));
    if (!newVersion) out.warnings.push('No new version listed yet; check contents() again in a minute.');
    return out;
  }

  async function create({ name, sourceLocationId: L, select }) {
    if (typeof name !== 'string' || !name.trim()) throw new Error('name required'); needId(L, 'sourceLocationId');
    const inventory = await list();
    if (!inventory.complete) throw new Error('Snapshot list is incomplete; create refused. Check the full inventory before retrying.');
    if (inventory.snapshots.some((s) => s.name.trim().replace(/\s+/g, ' ').toLowerCase() === name.trim().replace(/\s+/g, ' ').toLowerCase()))
      throw new Error('A snapshot with this name already exists; create refused.');
    const C = await company(); const sel = buildSelection(await categories(L), select);
    for (const [category, ids] of Object.entries(sel.selectedAssets)) {
      if (!ids.length) continue;
      const available = new Set((await assets(L, category)).map((asset) => asset.id));
      const missing = ids.filter((id) => !available.has(id));
      if (missing.length) throw new Error('Selected snapshot assets are absent from the source picker for ' + category + ': ' + missing.join(', ') + '. Refresh assets() before creating.');
    }
    const r = await api('POST', `/snapshots/create?companyId=${C}`, Object.assign({ name, location_id: L, company_id: C }, sel));
    const id = r.data && (r.data.id || r.data._id);
    if (!ID.test(id || '')) return receipt('snapshot.create', { name,
      warnings: ['Create returned no usable id. Check the snapshot list before retrying; a snapshot may already exist.'] });
    try { return await verifyCut('snapshot.create', id, select, { name }); }
    catch { return receipt('snapshot.create', { snapshotId: id, name,
      warnings: ['Post-create verification failed. Check this snapshot by id before retrying; the create may have succeeded.'] }); }
  }
  async function refresh({ snapshotId: id, sourceLocationId: L, select, keepExisting = true, confirmed }) {
    needId(id, 'snapshotId'); needId(L, 'sourceLocationId');
    validSelection(select || {});
    if (!keepExisting) needConfirm({ confirmed }, 'Replacing a snapshot\'s whole selection');
    const inventory = await list();
    if (!inventory.complete) throw new Error('Snapshot list is incomplete; refresh source cannot be established.');
    const source = inventory.snapshots.find((snapshot) => snapshot.id === id);
    if (!source || !source.sourceLocationId) throw new Error('Snapshot source sub-account is unknown; refresh refused.');
    if (source.sourceLocationId !== L) throw new Error('Snapshot source sub-account does not match the requested source; refresh refused.');
    const C = await company(); let merged = Object.assign({}, select);
    const captured = {};
    if (keepExisting) {
      const cur = await contentsRaw(id); merged = {};
      for (const [k, v] of Object.entries(cur)) {
        merged[k] = v.map((a) => a.id);
        captured[k] = new Set(merged[k]);
      }
      for (const [k, v] of Object.entries(select || {})) merged[k] = [...new Set([...(merged[k] || []), ...v])];
    }
    const selection = buildSelection(await categories(L), merged);
    for (const [category, ids] of Object.entries(select || {})) {
      const added = ids.filter((assetId) => !captured[category]?.has(assetId));
      if (!added.length) continue;
      const available = new Set((await assets(L, category)).map((asset) => asset.id));
      const missing = added.filter((assetId) => !available.has(assetId));
      if (missing.length) throw new Error('Selected snapshot assets are absent from the source picker for ' + category + ': ' + missing.join(', ') + '. Refresh assets() before refreshing.');
    }
    const before = new Set((await contents(id)).versions.map((v) => String(v.version)));
    await api('POST', `/snapshots/${id}/refresh?companyId=${C}`, { extras: selection });
    try { return await verifyCut('snapshot.refresh', id, merged, {}, before); }
    catch { return receipt('snapshot.refresh', { snapshotId: id,
      warnings: ['Post-refresh verification failed. Check this snapshot by id before retrying; the refresh may have succeeded.'] }); }
  }
  async function listPage() {
    const C = await company();
    const data = (await api('GET', `/snapshots/v2/${C}?companyId=${C}&skip=0&limit=100&type=own`)).data;
    if (!data || !Array.isArray(data.snapshots) || data.snapshots.some((s) => !s || typeof s._id !== 'string' || !ID.test(s._id)))
      throw new Error('Snapshot list is unavailable or malformed');
    return data;
  }
  async function list() {
    const data = await listPage();
    const page = data.snapshots;
    if (page.some((s) => typeof s.name !== 'string' || !s.name.trim())) throw new Error('Snapshot list contains malformed names');
    const complete = page.length < 100 && !hasMore(data, page.length);
    return { snapshots: page.map((s) => ({ id: s._id, name: s.name, sourceLocationId: s.locationId, state: s.dehydrationStatus && s.dehydrationStatus.state })),
      complete, warnings: complete ? [] : ['Snapshot list may have more rows.'] };
  }
  async function locations(id, q = '') {
    needId(id, 'snapshotId');
    const C = await company();
    const d = (await api('GET', `/snapshots/locations/${C}?snapshotId=${id}&companyId=${C}&q=${encodeURIComponent(q)}&limit=100`)).data;
    const rows = Array.isArray(d) ? d : d && (d.locations ?? d.data);
    if (!Array.isArray(rows)) throw new Error('Snapshot destination list returned no usable locations array; inventory is unknown');
    // Destination rows carry `locationName` (no `name`).
    const locName = (l) => (typeof l.name === 'string' && l.name.trim() ? l.name : l.locationName);
    if (rows.some((l) => !l || typeof l !== 'object' || typeof (l._id || l.id) !== 'string' || !ID.test(l._id || l.id) ||
        typeof locName(l) !== 'string' || !locName(l).trim()))
      throw new Error('Snapshot destination list contains a malformed row; inventory is unknown');
    const complete = rows.length < 100 && !hasMore(d, rows.length);
    return { locations: rows.map((l) => ({ id: l._id || l.id, name: locName(l), isLinked: !!l.isLinked })),
      complete, warnings: complete ? [] : ['Destination list may have more sub-accounts.'] };
  }
  async function conflicts({ snapshotId: id, locationIds, select }) { const C = await company(); return (await api('POST', `/snapshots/${id}/conflicts?companyId=${C}`, { selectedLocationIds: locationIds, selectedSnapshotAssets: select })).data; }

  async function push({ snapshotId: id, locationIds, select, overwrite = [], confirmed }) {
    needId(id, 'snapshotId');
    if (!Array.isArray(locationIds) || !locationIds.length || !locationIds.every((x) => ID.test(x))) throw new Error('locationIds required');
    if (new Set(locationIds).size !== locationIds.length) throw new Error('locationIds must be unique');
    validSelection(select);
    if (!Object.values(select).some((ids) => ids.length)) throw new Error('select required: snapshot asset ids by category, from contents()');
    needConfirm({ confirmed }, 'Pushing a snapshot into sub-accounts');
    const available = await contentsRaw(id);
    for (const [category, ids] of Object.entries(select)) {
      if (!ids.length) continue;
      if (!Object.hasOwn(available, category)) throw new Error('Snapshot does not contain selected category ' + category);
      const present = new Set(available[category].map((asset) => asset.id));
      if (ids.some((assetId) => !present.has(assetId))) throw new Error('Snapshot does not contain every selected asset in ' + category);
    }
    const candidates = await locations(id);
    if (!candidates.complete) throw new Error('Snapshot destination list is incomplete; fetch the full candidate inventory before pushing.');
    const candidateIds = new Set(candidates.locations.map((location) => location.id));
    if (locationIds.some((destination) => !candidateIds.has(destination)))
      throw new Error('Snapshot destination list does not contain every requested sub-account; refresh locations() before pushing.');
    const C = await company();
    if ((await api('GET', `/snapshots/snapshot-push/${id}/push-in-progress?companyId=${C}`)).data.inProgress) throw new Error('A push of this snapshot is already running. Wait for it to finish.');
    const conf = await conflicts({ snapshotId: id, locationIds, select });
    const body = buildPushBody({ locationIds, select, conflicts: conf, overwrite });
    const batchKey = (b) => b && [b.batchId, b.id, b._id].find((value) => typeof value === 'string' && value.length > 0);
    const batchPage = async () => {
      const data = (await api('GET', `/snapshots/push-batch/v2/${id}/batches?companyId=${C}&skip=0&limit=100`)).data;
      return data && Array.isArray(data.batches) ? data.batches : null;
    };
    const t0 = Date.now();
    const pushed = await api('POST', `/snapshots/snapshot-push/v2/${id}/set_assets_to_locations?companyId=${C}`, body);
    let batchId = [pushed.data && pushed.data.batchId, pushed.data && pushed.data.id, pushed.data && pushed.data._id]
      .find((value) => typeof value === 'string' && value.length > 0);
    // set_assets_to_locations often returns no id: adopt the one batch that appeared since the push, if exactly one did.
    if (!batchId) {
      const fresh = await pollUntil(async () => ((await batchPage().catch(() => null)) || [])
        .filter((b) => batchKey(b) && Date.parse(b.createdAt) > t0 - 3000),
        (rows) => rows.length > 0, { tries: 15, every: 2000 });
      if (fresh.ok && fresh.value.length === 1) batchId = batchKey(fresh.value[0]);
    }
    if (!batchId) return receipt('snapshot.push', { snapshotId: id, locationIds,
      plan: summarizeConflicts(conf, overwrite),
      warnings: ['Push returned no batch id. Check the push history for these destinations before retrying; a recent batch cannot verify this push.'] });
    const matchesBatch = (b) => b && [b.batchId, b.id, b._id].includes(batchId);
    let r;
    try { r = await pollUntil(async () => {
      const data = (await api('GET', `/snapshots/push-batch/v2/${id}/batches?companyId=${C}&skip=0&limit=100`)).data;
      if (!data || !Array.isArray(data.batches) || data.batches.some((b) => !b || typeof b !== 'object' || Array.isArray(b) ||
        typeof b.status !== 'string' || !b.status.trim() ||
        !([b.batchId, b.id, b._id].some((value) => typeof value === 'string' && value.trim()) || Number.isFinite(Date.parse(b.createdAt)))))
        throw new Error('Push batch inventory is unavailable or malformed');
      if (!data.batches.some(matchesBatch) && hasMore(data, data.batches.length))
        throw new Error('Push batch inventory has more pages');
      return data.batches.find(matchesBatch);
    },
      (b) => matchesBatch(b) && b.status !== 'processing', { tries: 90, every: 2000 }); }
    catch { return receipt('snapshot.push', { snapshotId: id, locationIds, plan: summarizeConflicts(conf, overwrite),
      warnings: ['Push batch check failed or the returned batch was not located on the first page. Check the push history for these destinations before retrying; the push may be running.'] }); }
    const b = r.value;
    const out = receipt('snapshot.push', { snapshotId: id, plan: summarizeConflicts(conf, overwrite), batch: b && { status: b.status, completed: b.completedLocations, failed: b.failedLocations }, ms: Date.now() - t0 });
    // Live GHL batches report completedLocations / failedLocations as counts; id arrays are accepted too.
    const counts = !!b && Number.isSafeInteger(b.completedLocations) && Number.isSafeInteger(b.failedLocations);
    const completed = Array.isArray(b && b.completedLocations) ? new Set(b.completedLocations) : new Set();
    const failuresReadable = counts || Array.isArray(b && b.failedLocations);
    const allDone = counts ? b.failedLocations === 0 && b.completedLocations === locationIds.length
      : failuresReadable && b.failedLocations.length === 0 && locationIds.every((destination) => completed.has(destination));
    out.verified = !!(r.ok && matchesBatch(b) && b.status === 'completed' && allDone);
    if (!r.ok && !matchesBatch(b)) out.warnings.push('No batch can be tied to this push. Check the push history before retrying.');
    else if (!r.ok) out.warnings.push('Push still processing after 3 minutes; check the push history in the UI.');
    else if (b && b.status === 'completed' && !failuresReadable) out.warnings.push('The completed batch has no readable failure list. Check the push history before trusting it.');
    else if (b && b.status === 'completed' && !allDone) out.warnings.push('The completed batch does not list every requested destination. Check the push history before trusting it.');
    out.warnings.push('Run the post-load fixes in every destination: users, calendars, assignees, custom values (see the snapshots skill).');
    return out;
  }

  async function remove(id, opt) {
    needId(id, 'snapshotId'); needConfirm(opt, 'Deleting a snapshot (no undo)');
    const C = await company();
    const r = await api('DELETE', `/snapshots/${id}?companyId=${C}`, undefined, { soft: true });
    // Verified only when a complete list read no longer carries the id.
    let gone = { ok: false };
    try { gone = await pollUntil(list, (l) => l.complete && !l.snapshots.some((s) => s.id === id), { tries: 5, every: 1500 }); } catch { /* unverified */ }
    if (gone.ok) return receipt('snapshot.remove', { snapshotId: id, status: r.status, verified: true });
    return receipt('snapshot.remove', { snapshotId: id, status: r.status, verified: false,
      warnings: ['Deletion could not be confirmed from a complete snapshot list. Check this snapshot by id before retrying; the delete may have succeeded.'] });
  }

  window.heidiSnapshot = Object.assign(H.expose({ categories, assets, create, refresh, contents, list, locations, conflicts, push, remove }), { pure: { buildSelection, checkContents, buildPushBody, summarizeConflicts } });
  return 'heidiSnapshot ready';
})();
/* heidi-asset:end */
