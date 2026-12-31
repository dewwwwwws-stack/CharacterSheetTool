// ═══════════════════════════════════════════════════════════════════════
// SPEED (26 Dec 2026)
// 1. Opening a sheet drew its big lists many times over (the spell list seven times) before anything showed.
//    While a sheet opens, those lists are only noted down, then each is drawn once, just after the first screen
//    appears. Anything that needs one straight away (another tab, a window) draws it first.
// 2. A change is sent straight to the other open copies of the same sheet and to the DM's party view, instead of
//    before and stays the real record.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const LATE = ['renderKnownSpells', 'renderSpellBrowser', 'renderSpellbookVisibility', 'renderFeatsList', 'renderFeatSlotsPanel',
    'renderWildShapeList', 'renderUnifiedInventory', 'renderMagicItemsPanel', 'populateFeaturesTab'];
  const queue = new Map(); let holding = 0, settling = false, settleEnd = 0, timer = null, draining = false;
  const real = {};
  const runOne = n => { const a = queue.get(n); if (!a) return; queue.delete(n); if (typeof currentChar === 'undefined' || !currentChar) return; try { real[n].apply(window, a); } catch (e) { console.error('late draw failed:', n, e); } };
  // everything still waiting, now
  function flush() { if (!queue.size) return; if (timer) { clearTimeout(timer); timer = null; } const h = holding, s = settling; holding = 0; settling = false; try { for (const n of [...queue.keys()]) runOne(n); } finally { holding = h; settling = s; } }
  // one list per task, so taps get in between
  function drain() {
    timer = null; if (holding || !queue.size) return;
    const h = settling; settling = false; try { runOne(queue.keys().next().value); } finally { settling = h; }
    if (queue.size) timer = setTimeout(drain, 0);
  }
  function later(ms) { if (timer) clearTimeout(timer); timer = setTimeout(drain, ms); }
  LATE.forEach(n => {
    if (typeof window[n] !== 'function') return;
    real[n] = window[n];
    window[n] = function () {
      if (holding || (settling && Date.now() < settleEnd)) { queue.delete(n); queue.set(n, arguments); if (!holding) later(120); return undefined; }
      queue.delete(n);
      return real[n].apply(this, arguments);
    };
  });
  // A list on a tab that isn't showing waits until that tab is opened: a change made on the Main sheet used to redraw the whole
  // spell list behind it every time. (Only lists that change nothing on the character or on other tabs.) The spell browser is only drawn while it is unfolded.
  const HOME = { renderKnownSpells: 'sp-known-body', renderFeatsList: 'feats-list', renderSpellBrowser: 'sp-browser-body' }, parked = new Set(); let waking = false;
  const away = n => { const e = document.getElementById(HOME[n]); if (!e) return false; if (n === 'renderSpellBrowser' && e.style.display === 'none') return true; const p = e.closest('.page'); return !!p && !p.classList.contains('active'); };
  function wake(all) { if (!parked.size || waking) return; waking = true; try { for (const n of [...parked]) if (all || !away(n)) { parked.delete(n); try { window[n](); } catch (e) { console.error('late draw failed:', n, e); } } } finally { waking = false; } }
  window._parkable = function () { for (const n of Object.keys(HOME)) { const f = window[n]; if (typeof f !== 'function' || f._parks) continue; const w = function () { if (!waking && !holding && away(n)) { parked.add(n); return undefined; } parked.delete(n); return f.apply(this, arguments); }; w._parks = true; window[n] = w; } };
  window._lateFlush = () => { flush(); wake(true); }; window._wakeTab = () => wake(false);

  const _enter = window.enterApp;
  window.enterApp = enterApp = function () {
    window._opens = (window._opens || 0) + 1;
    queue.clear(); holding++;
    let open; const gate = window._openGate = new Promise(r => { open = () => { if (window._openGate === gate) window._openGate = null; r(); }; });
    let r; try { r = _enter.apply(this, arguments); } finally { holding--; }
    settling = true; settleEnd = Date.now() + 6000;       // book data and campaign settings arrive in this time and redraw the same lists
    // after the first screen has been painted
    if (timer) { clearTimeout(timer); timer = null; }
    const go = () => { if (!open) return; const o = open; open = null; o(); later(60); };
    requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, document.hidden ? 0 : 1500);
    liveReset(); setTimeout(() => { if (settling || Date.now() >= settleEnd) liveReset(); }, 6100);
    return r;
  };
  // the person started using the sheet: from here everything draws when asked, as normal
  ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, e => { if (e.isTrusted) settling = false; }, true));
  // these need the lists in place
  const first = (n, when) => { const f = window[n]; if (typeof f !== 'function') return; const w = function () { if (queue.size && (!when || when.apply(null, arguments))) flush(); return f.apply(this, arguments); }; window[n] = w; return w; };
  { const w = first('switchPage', p => !/^(main|m-play|quickplay)$/.test(p)); if (w) switchPage = w; }
  { const w = first('openModal'); if (w) openModal = w; }
  { const w = first('mView', (p, v) => p !== 'm-play' || v === 'turn'); if (w) mView = w; }

  // ── live changes ──────────────────────────────────────────────────────
  // Never sent this way: the PIN, the DM's note, and anything the player writes about their character.
  const PRIVATE = /pin|note|secret|story|^(appearance|history|traits|ideals|bonds|flaws|goals|enemies|relationships|allies|features|holdings|faith|futurePlan|_textareaSizes|prefs|id)$/i;
  const MAX = 60000;       // bigger than this waits for the file
  const J = v => v === undefined ? null : JSON.stringify(v);
  let last = null, lTimer = null, lAt = 0;
  function snap() { const o = {}; for (const k in currentChar) if (!PRIVATE.test(k)) o[k] = J(currentChar[k]); return o; }
  function liveReset() { try { last = typeof currentChar !== 'undefined' && currentChar?.id ? { id: currentChar.id, s: snap() } : null; } catch (e) { last = null; } }
  function post(id, event, payload) {
    if (!SUPABASE_URL) return Promise.resolve();
    return fetch(`${SUPABASE_URL}/realtime/v1/api/broadcast`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SUPABASE_ANON_KEY}`, apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ messages: [{ topic: 'char-' + id, event, payload: Object.assign({ from: _REALTIME_SESSION_ID, at: Date.now() }, payload) }] }) }).catch(() => {});
  }
  function liveSend() {
    lTimer = null;
    if (typeof LP !== 'undefined' && LP.sb) return;        // the planner's copy of the character is never sent out
    if (!currentChar?.id || window._previewMode || !last || last.id !== currentChar.id) return;
    const now = snap(), d = {}; let size = 0;
    for (const k of new Set([...Object.keys(now), ...Object.keys(last.s)])) if ((now[k] ?? null) !== (last.s[k] ?? null)) {
      const a = last.s[k] ?? null, b = now[k] ?? null; size += (a || '').length + (b || '').length; d[k] = [a, b];
    }
    last.s = now;
    if (!Object.keys(d).length || size > MAX) return;
    lAt = Date.now(); post(currentChar.id, 'char_live', { d, dm: !!isDM });
  }
  function liveSoon() { if (!currentChar?.id || window._previewMode) return; if (lTimer) return; lTimer = setTimeout(liveSend, Math.max(120, 300 - (Date.now() - lAt))); }
  { const _d = window.debouncedSave; window.debouncedSave = debouncedSave = function () { liveSoon(); return _d.apply(this, arguments); }; }
  { const _s = window.saveChar; window.saveChar = saveChar = function () { if (typeof _isUnsaved === 'function' && _isUnsaved()) liveSoon(); return _s.apply(this, arguments); }; }
  const parse = t => t === null ? undefined : JSON.parse(t);

  // this sheet, open here as well as where the change was made
  const heard = { at: 0, from: null };
  window._liveHeard = heard;
  window._liveApply = function (p) {
    if (!p || !p.d || !currentChar?.id || window._previewMode) return;
    heard.at = Date.now(); heard.from = p.from;
    try { gatherSheetData(); } catch (e) {}
    const clean = !_isUnsaved(), mine = typeof _debounceSaveTimer !== 'undefined' && !!_debounceSaveTimer, changed = [];
    for (const [k, v] of Object.entries(p.d)) {
      if (PRIVATE.test(k)) continue;
      const before = currentChar[k], merged = _m3(parse(v[0]), before, parse(v[1]), k, mine && !DM_OWNED_FIELDS.includes(k));
      if (_m3eq(merged, before)) continue;
      if (merged === undefined) delete currentChar[k]; else currentChar[k] = merged;
      changed.push(k); if (last && last.id === currentChar.id) last.s[k] = J(merged);
    }
    if (!changed.length) return;
    // the other copy is saving this; nothing here needs saving unless something already did
    if (clean && _lastSaved && _lastSaved.id === currentChar.id) _lastSaved.json = _charJson();
    drawn(changed, null, !p.dm);
  };
  // a remote change redraws most of the sheet: the lists once each, and in pieces
  function drawn(changed, notify, quiet) {
    holding++; try { applyRemoteAdoptedUI(changed, notify, quiet); } finally { holding--; }
    if (queue.size) later(0);
  }
  window._liveDrawn = drawn;
  // a merge from the file is not news to send on
  { const _a = window.applyRemoteAdoptedUI; window.applyRemoteAdoptedUI = applyRemoteAdoptedUI = function () { const r = _a.apply(this, arguments); if (!lTimer) liveReset(); return r; }; }

  // the DM's party cards
  window._liveCard = function (id, p) {
    const c = _partyCharCache && _partyCharCache[id]; if (!c || !p || !p.d) return false;
    if (!document.getElementById('dm-char-card-' + id)) return false;
    for (const [k, v] of Object.entries(p.d)) { if (PRIVATE.test(k)) continue; const x = parse(v[1]); if (x === undefined) delete c[k]; else c[k] = x; }
    refreshSingleCharacterCard(id, c); return true;
  };

  // What a finished save changed, for the announcement that follows it: a copy that was up to date can take it as it
  // is, without downloading the file. `part` says something private changed too, so the file has to be read after all.
  window._liveOfWrite = function (id) {
    const w = Store._wrote && Store._wrote.get(id + '.json'); if (!w || !w.before || Date.now() - w.at > 15000) return null;
    try {
      const a = JSON.parse(w.before), b = JSON.parse(w.after), d = {}; let size = 0, part = false;
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = J(a[k]), y = J(b[k]); if (x === y) continue; if (PRIVATE.test(k)) { part = true; continue; } size += (y || '').length; d[k] = y; }
      return size > MAX ? null : { d, part, sha: w.sha, prev: w.prevSha };
    } catch (e) { return null; }
  };
  // the file as it now is, worked out from the copy this window last read plus what the save changed
  window._liveFile = function (w) {
    if (!w || w.part || !w.sha || !w.prev || !_syncBase || _syncBase.id !== currentChar?.id || _syncBase.sha !== w.prev || currentCharSHA !== w.prev) return null;
    const o = JSON.parse(JSON.stringify(_syncBase.obj)); for (const [k, v] of Object.entries(w.d)) { if (v === null) delete o[k]; else o[k] = JSON.parse(v); }
    return { content: o, sha: w.sha };
  };

  // the live connection's script now loads alongside the page: join as soon as it is there
  window._sbReady = () => { if (currentChar?.id && !_sbCharChannel) { subscribeToCharUpdates(currentChar.id); subscribeToCatalogUpdates(); } };
  if (window.supabase) window._sbReady();
})();
