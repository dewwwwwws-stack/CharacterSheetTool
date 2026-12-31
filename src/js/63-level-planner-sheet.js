// ═══════════════════════════════════════════════════════════
// LEVEL PLANNER, WIRED INTO THE SHEET (step 81, 30 Nov 2026)
// Planning a future level now uses the sheet's OWN tools instead of planner copies of them:
//  - the Class Choices panel and the Feats & ASI panel are borrowed into the planner, so every choice
//    type (weapon mastery, Magical Secrets, invocations with their cantrip, expertise, runes...), every
//    feat's configuration window (Magic Initiate spells, Skilled, Resilient...) and every 📚 library
//    button works exactly as on the sheet;
//  - classes, subclasses and spells are chosen in the library (📚), like everywhere else.
// How: while a future level is open, the sheet works on a temporary copy of the character at that level
// (its planned classes and every earlier level's plan). Saving is paused. Leaving the level records what
// changed on the copy as that level's plan (futurePlan.patches[level]). Reaching the level applies it to
// the real character: lists gain what was added, and a setting is filled in unless the player has
// since set it differently themselves.
// ═══════════════════════════════════════════════════════════
LP.sb = null;
const _lpReal = () => (LP.sb ? LP.sb.real : currentChar);
function _lpPlan() {
  const c = _lpReal(); if (!c.futurePlan) c.futurePlan = { v: 2, classes: {}, subs: {}, picks: {}, patches: {}, meta: {}, appliedTo: 0 };
  const p = c.futurePlan; ['classes', 'subs', 'picks', 'patches', 'meta', 'done'].forEach(k => { p[k] = p[k] || {}; });
  return p;
}
// run fn with the real character in place (planner maths), then put the sandbox copy back
function _lpWithReal(fn) { if (!LP.sb) return fn(); const was = currentChar; currentChar = LP.sb.real; try { return fn(); } finally { currentChar = was; } }

// ── recording a level's changes ───────────────────────────────────────
// fields the sheet works out for itself, or that are play state rather than build choices
const LP_SKIP = new Set(['abilities', 'abilityLayers', 'classes', 'levelPlan', 'level', 'class', 'subclass', 'futurePlan', 'id', 'pinHash', 'createdAt', 'name', 'charName', 'playerName',
  'hp_max', 'hp_current', 'hp_temp', 'hpRolls', 'hpMaxAdjust', 'hp_method', 'ac', 'ac_armor_base', 'ac_armor_key', 'ac_bonus', 'ac_method', 'ac_method_locked', 'resources', 'customResources', 'spell_slots_used', 'spell_slot_overrides',
  'hd_used', 'hd_used_by_class', 'deathSaves', 'death_saves', 'conditions', 'conditionStates', 'customConditions', 'exhaustion', 'currency', 'equipment', 'weapons', 'armorOwned', 'magicItems', 'magic_items', 'valuables', 'mountsVehicles', 'ammo', 'attacks',
  '_activeEffects', '_spellFx', '_storedRolls', '_glance', 'quickPlay', '_quickStart', '_textareaSizes', 'prefs', 'inspiration', 'heroicInspiration', 'xp', '_campaign', 'deceased', 'hideFromPartyView', 'hideFromSelector',
  'notes', 'notes_bg', 'backstory', 'backstoryPrivate', 'calendarNotes', 'spell_notes', 'saves_notes', '_itemUse', 'tokenUrl', 'tokenEdit', 'themePreference', 'customThemeSeeds', 'spellGlyphPrefs', '_summonHP', '_companionHP', '_companionTempHP',
  '_activeSummons', '_activeSummonForm', '_activeSummonSpell', '_summonForm', '_summonSlotLv', '_wsUsesUsed', '_shape', '_shapeOthers', '_concentrating', '_antimagicActive', 'drunkenness', 'contamination', '_qsBgEquipAdded', '_waAmmoMoved', '_waGearMoved', '_dmHiddenResources', 'speed', 'speedOverrides']);
const _lpSkipKey = k => LP_SKIP.has(k) || /^_auto/.test(k) || (typeof SRD_SPELL_LIST !== 'undefined' && /^[a-z0-9_]+$/.test(k) && SRD_SPELL_LIST.some(s => s.key === k));   // per-spell play state
const _lpK = x => (x && typeof x === 'object') ? (x.key ? 'k:' + x.key : JSON.stringify(x)) : JSON.stringify(x);
const _lpCl = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
function _lpDiff(a, b, path, out) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (Array.isArray(a) || Array.isArray(b)) { const A = Array.isArray(a) ? a : [], B = Array.isArray(b) ? b : [], ka = A.map(_lpK), kb = B.map(_lpK);
    out.push({ p: path, arr: 1, add: B.filter((x, i) => !ka.includes(kb[i])).map(_lpCl), rem: ka.filter(k => !kb.includes(k)) }); return; }
  if (a && b && typeof a === 'object' && typeof b === 'object') { new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { if (path.length || !_lpSkipKey(k)) _lpDiff(a[k], b[k], path.concat(k), out); }); return; }
  if (!path.length) return;
  out.push(b === undefined ? { p: path, del: 1, was: _lpCl(a) } : { p: path, set: _lpCl(b), was: _lpCl(a) });
}
function _lpDiffChar(base, now) { const out = []; new Set([...Object.keys(base), ...Object.keys(now)]).forEach(k => { if (!_lpSkipKey(k)) _lpDiff(base[k], now[k], [k], out); }); return out; }
// mode 'plan': onto a planning copy; 'real': onto the character, keeping anything the player has set differently since
function _lpPatch(obj, patch, mode) {
  (patch || []).forEach(e => {
    let o = obj; for (let i = 0; i < e.p.length - 1; i++) { const k = e.p[i]; if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; }
    const k = e.p[e.p.length - 1];
    if (e.arr) { let cur = Array.isArray(o[k]) ? o[k] : (o[k] = []); const ks = cur.map(_lpK); e.add.forEach(x => { if (!ks.includes(_lpK(x))) { cur.push(_lpCl(x)); ks.push(_lpK(x)); } });
      if (e.rem.length) o[k] = cur.filter(x => !e.rem.includes(_lpK(x))); return; }
    const has = o[k] !== undefined && o[k] !== null && o[k] !== '' && !(typeof o[k] === 'object' && !Object.keys(o[k]).length);
    if (mode === 'real' && has && JSON.stringify(o[k]) !== JSON.stringify(e.was)) return;   // the player set it differently: theirs stays
    if (e.del) delete o[k]; else o[k] = _lpCl(e.set);
  });
}
// a planning copy of the character at level L (planned classes + every earlier level's plan [+ this level's])
function _lpBuild(L, withOwn) {
  return _lpWithReal(() => {
    const real = currentChar, p = _lpPlan(), cur = getLevel();
    const c = JSON.parse(JSON.stringify(real));
    c.classes = _lpClassesAt(L); c.levelPlan = {}; for (let l = 1; l <= L; l++) c.levelPlan[l] = (c.classes.find(e => String(e.class).toLowerCase() === _lpClassAt(l)) || {}).class || _lpClassAt(l);
    c.class = c.classes[0]?.class || ''; c.subclass = c.classes[0]?.subclass || '';
    for (let l = cur + 1; l <= L; l++) { if (l === L && !withOwn) break; _lpPatch(c, p.patches[l], 'plan'); }
    return c;
  });
}
// planner maths at level L now read the planned changes too (spells, choices, feat slots)
function _lpSim(L, fn, skip) {
  const real = _lpReal(), was = currentChar;
  const cur = (() => { const k = currentChar; currentChar = real; try { return getLevel(); } finally { currentChar = k; } })();
  let c;
  if (L <= cur) { c = JSON.parse(JSON.stringify(real)); currentChar = real; try { c.classes = _lpClassesAt(L); } finally { currentChar = was; } }
  else { c = _lpBuild(L, skip !== L); }
  // legacy (first planner) picks still count until that level is opened again
  try { currentChar = c; const p = real.futurePlan || {}; Object.keys(p.picks || {}).forEach(l => { l = +l; if (l <= L && l > cur && l !== skip) { const pk = p.picks[l]; Object.entries(pk.choices || {}).forEach(([id, v]) => { if (Array.isArray(v)) c.class_choices[id] = (Array.isArray(c.class_choices[id]) ? c.class_choices[id] : []).concat(v); else if (v) c.class_choices[id] = v; }); Object.entries(pk.feats || {}).forEach(([id, d]) => { if (d && d.choice) (c.featSlots = c.featSlots || {})[id] = c.featSlots[id] || d; }); } });
    return fn(); } finally { currentChar = was; }
}
// what's new at a level, and what is still open there
{ const _n = lpNewAt; lpNewAt = function (L) {
    const r = _lpWithReal(() => _n.call(this, L)); if (!r) return r;
    try { _lpSim(L, () => {
        const fs = currentChar.featSlots || {};
        r.openSlots = r.slots.filter(s => !(fs[s.id] && fs[s.id].choice && (fs[s.id].choice !== 'feat' || fs[s.id].feat) && (fs[s.id].choice !== 'asi' || (fs[s.id].asi && fs[s.id].asi.ab1)))).length;
        const ch = currentChar.class_choices || {};
        r.openChoices = r.choices.reduce((s, { def, n: k }) => { const v = def.type === 'invocation-select' ? (typeof parseInvocations === 'function' ? parseInvocations().filter(x => !x.fromFeat) : []) : def.type === 'magical-secrets' && !Array.isArray(ch[def.id]) ? ((currentChar.spells || {}).featSpells || {})[def.id] || [] : ch[def.id];
          if (def.id === 'magical_secrets') return s;   // Magical Secrets widens the lists you can prepare from: offered, never owed
          const have = Array.isArray(v) ? v.length : v ? 1 : 0; const max = _lpMax(def, r.lv); return s + Math.min(k, Math.max(0, max - have)); }, 0);   // only what this level adds
        if (r.casting) { try { r.cantHave = _getKnownSpellsForClass(r.cls, true).length; r.cantMax = getClassCantripsMax(r.cls, r.lv, r.sub) || 0; r.spHave = _getKnownSpellsForClass(r.cls, false).length; r.spMax = _clsIs(r.cls, 'wizard') ? 0 : (getClassPreparedMax(r.cls, r.lv) || 0); } catch (e) {} }
      }, -1); } catch (e) { console.warn('[level plan] open', e); }
    return r; }; window.lpNewAt = lpNewAt; }
function _lpOpen(N) {
  if (!N) return 0; const p = _lpPlan();
  return (N.needSub && !p.subs[N.cls] ? 1 : 0) + (N.openSlots || 0) + (N.openChoices || 0)
    + Math.min(N.cantrips || 0, Math.max(0, (N.cantMax || 0) - (N.cantHave || 0))) + Math.min(N.spells || 0, Math.max(0, (N.spMax || 0) - (N.spHave || 0)));
}
function _lpPickLine(L) {
  const p = _lpPlan(), out = [];
  (p.patches[L] || []).forEach(e => { const top = e.p[0];
    if (top === 'featSlots' && e.p.length === 2 && e.set) { const d = e.set; if (d.choice === 'feat' && d.feat) out.push(d.feat); else if (d.choice === 'asi' && d.asi && d.asi.ab1) out.push(d.asi.method === 'split' ? `+1 ${d.asi.ab1.toUpperCase()} +1 ${String(d.asi.ab2 || '?').toUpperCase()}` : `+2 ${d.asi.ab1.toUpperCase()}`); }
    else if (top === 'featSlots' && e.p[2] === 'feat' && e.set) out.push(e.set);
    else if (top === 'class_choices' && e.arr) e.add.forEach(x => out.push(typeof x === 'string' ? x : x.name || ''));
    else if (top === 'class_choices' && e.p.length === 2 && typeof e.set === 'string') out.push(e.set);
    else if (top === 'spells' && e.p[1] === 'featSpells' && e.p.length === 3 && e.arr && typeof _msDefRegistry !== 'undefined' && Object.values(SRD_CLASS_CHOICES).some(a => a.some(d => d.id === e.p[2]))) e.add.forEach(k => out.push((SRD_SPELL_LIST.find(s => s.key === k) || {}).name || k));
    else if (top === 'spells' && (e.p[1] === 'known' || e.p[1] === 'spellbook') && e.arr) e.add.forEach(x => out.push(x.name || x.key)); });
  const pk = p.picks[L]; if (pk) { Object.values(pk.choices || {}).forEach(v => (Array.isArray(v) ? v : [v]).forEach(x => x && out.push(x))); Object.values(pk.feats || {}).forEach(d => d.feat && out.push(d.feat)); }
  return [...new Set(out.filter(Boolean))].join(' · ');
}

// ── the sandbox ────────────────────────────────────────────────────────
const LP_BORROW = ['feat-slots-summary', 'feat-slots-list', 'class-choices-body'];
function _lpBorrow() {
  LP_BORROW.forEach(id => { const el = document.getElementById(id), slot = document.getElementById('lp-b-' + id); if (!el || !slot || el.parentElement === slot) return;
    if (!el._lpHome) { const ph = document.createComment('lp-home-' + id); el.parentElement.insertBefore(ph, el); el._lpHome = ph; } slot.appendChild(el); });
}
function _lpReturn() {
  LP_BORROW.forEach(id => { const el = document.getElementById(id); if (el && el._lpHome && el._lpHome.parentNode) { el._lpHome.parentNode.insertBefore(el, el._lpHome); el._lpHome.remove(); el._lpHome = null; } });
}
function _lpCaptureNow() { const sb = LP.sb; if (!sb) return; try { const p = sb.real.futurePlan, patch = _lpDiffChar(sb.base, currentChar); if (patch.length) p.patches[sb.L] = patch; else delete p.patches[sb.L]; } catch (e) {} }
function lpSandboxEnter(L) {
  if (LP.sb && LP.sb.L === L) return;
  lpSandboxExit(true);
  const real = currentChar, p = _lpPlan();
  const n = lpNewAt(L); if (n) p.meta[L] = { cls: n.cls, clsLv: n.lv };
  const base = _lpBuild(L, false), clone = JSON.parse(JSON.stringify(base));
  _lpPatch(clone, p.patches[L], 'plan');
  LP.sb = { L, real, base, clone };
  currentChar = clone;
  if (p.picks[L]) { try { lpApplyLevel(L); } catch (e) { console.warn('[level plan] old picks', e); } }   // the first planner's picks become part of this level's plan
  _lpRecalc();
}
function lpSandboxExit(quick) {
  const sb = LP.sb; if (!sb) return;
  const p = sb.real.futurePlan;
  try { const patch = _lpDiffChar(sb.base, currentChar); if (patch.length) p.patches[sb.L] = patch; else delete p.patches[sb.L]; if (p.picks) delete p.picks[sb.L]; delete (p.done || {})[sb.L]; }
  catch (e) { console.warn('[level plan] record', e); }
  _lpReturn();
  currentChar = sb.real; LP.sb = null;
  if (quick) return;   // straight into another level: the sheet is refreshed and saved when the planner closes
  _lpRecalc(true);
  try { debouncedSave(); } catch (e) {}
}
function _lpRecalc(full) {
  ['applyFeatSlotASIs', 'rebuildFeatDetailAbilityLayer', 'applyChoiceEffects'].forEach(f => { try { window[f] && window[f](); } catch (e) {} });
  if (full) { try { populateAllTabs(); } catch (e) { console.warn('[level plan] refresh', e); } try { onMulticlassChange(); } catch (e) {} }
  ['renderFeatSlotsPanel', 'renderClassChoices', 'renderKnownSpells', 'renderSpellStats'].forEach(f => { try { window[f] && window[f](); } catch (e) {} });
}
// no saving (or drafts) of the planning copy
{ const _s = saveChar; saveChar = function () { if (LP.sb) return Promise.resolve(); return _s.apply(this, arguments); }; window.saveChar = saveChar; }
if (typeof _writeDraft === 'function') { const _w = _writeDraft; _writeDraft = function () { if (LP.sb) return; return _w.apply(this, arguments); }; }
// the planning copy never "levels up" or plays out a plan
{ const _c = lpCheckLevelUp; lpCheckLevelUp = function () { if (LP.sb) return; return _c.apply(this, arguments); }; }
// level-up: older plans (picks) and the new recorded ones (patches), matched by class level
{ const _a = lpApplyLevel; lpApplyLevel = function (L) {
    const done = _a.apply(this, arguments); if (LP.sb) return done;
    const p = _lpPlan(), patch = p.patches[L]; if (!patch || !patch.length) return done;
    const line = _lpPickLine(L); _lpPatch(currentChar, patch, 'real'); if (line) done.push(line);
    return done; }; }
{ const _c = lpCheckLevelUp; lpCheckLevelUp = function () {
    const c = currentChar; if (!c || !c.futurePlan || LP.sb) return;
    const p = _lpPlan();
    Object.keys(p.patches).forEach(l => { const m = p.meta[l]; if (m && !p.picks[l]) p.picks[l] = { feats: {}, choices: {}, cantrips: [], spells: [], book: [], cls: m.cls, clsLv: m.clsLv, _shell: 1 }; });   // so the class-level matching sees them
    try { return _c.apply(this, arguments); } finally { Object.keys(p.picks).forEach(l => { if (p.picks[l] && p.picks[l]._shell) delete p.picks[l]; }); } }; }
// while planning, the planner follows the borrowed panels
{ const _r = renderFeatSlotsPanel; renderFeatSlotsPanel = function () { const x = _r.apply(this, arguments); if (LP.sb) { try { _lpMarkSlots(); _lpRefreshSide(); } catch (e) {} } return x; }; window.renderFeatSlotsPanel = renderFeatSlotsPanel; }
{ const _r = renderClassChoices; renderClassChoices = function () { const x = _r.apply(this, arguments); if (LP.sb) { try { _lpRefreshSide(); } catch (e) {} } return x; }; window.renderClassChoices = renderClassChoices; }
function _lpMarkSlots() {
  const L = LP.sb && LP.sb.L; document.querySelectorAll('#lp-root #feat-slots-list .feat-slot-row').forEach(r => { const b = r.querySelector('.feat-slot-badge'); const lv = b ? parseInt(b.textContent.replace(/\D+/g, ''), 10) : 0; r.classList.toggle('lp-other', lv !== L); });
}
let _lpSideT = null;
function _lpRefreshSide() { clearTimeout(_lpSideT); _lpSideT = setTimeout(() => { const s = document.getElementById('lp-spells-box'); if (s && LP.sb) s.innerHTML = _lpSpellBox(); const o = document.getElementById('lp-open-note'); if (o && LP.sb) o.innerHTML = _lpOpenNote(); }, 60); }
// the library sits under the planner: the planner steps aside while you browse
{ const _p = vaultPick; vaultPick = function () { const r = document.getElementById('lp-root'); if (r && r.style.display !== 'none') { r.style.display = 'none'; LP.hidden = true; } return _p.apply(this, arguments); }; window.vaultPick = vaultPick; }
{ const _c = vaultClose; vaultClose = function () { const x = _c.apply(this, arguments); if (LP.hidden) { LP.hidden = false; const r = document.getElementById('lp-root'); if (r) { r.style.display = 'flex'; _lpRefreshSide(); if (LP.redraw) { LP.redraw = false; lpRender(); } } } return x; }; window.vaultClose = vaultClose; }

// ── the planner window ─────────────────────────────────────────────────
function openLevelPlanner(level) {
  if (!currentChar || LP.sb) return; _lpPlan();
  if (!currentChar.classes?.[0]?.class) { toast('Choose a class first.', 'warn'); return; }
  let root = document.getElementById('lp-root'); if (!root) { root = document.createElement('div'); root.id = 'lp-root'; document.body.appendChild(root); }
  root.style.display = 'flex';
  LP.sel = Math.max(1, Math.min(LP_MAX, level || LP.sel || getLevel() + 1));
  lpRender();
}
function lpClose() { lpSandboxExit(); const r = document.getElementById('lp-root'); if (r) r.remove(); }
function lpSelect(L) { if (L === LP.sel && LP.sb && LP.sb.L === L) return; LP.sel = L; lpRender(); const d = document.getElementById('lp-detail'); if (d) d.scrollTop = 0; }
function lpRender() {
  const root = document.getElementById('lp-root'); if (!root) return;
  _lpReturn();   // the borrowed panels go home while the window is rebuilt
  const L = LP.sel;
  if (LP.sb && LP.sb.L !== L) lpSandboxExit(true); else if (LP.sb) _lpCaptureNow();
  // everything worked out with the real character (the sandbox, if any, stays as it is)
  const html = _lpWithReal(() => {
    const cur = getLevel(), p = _lpPlan(), N = {};
    for (let l = cur + 1; l <= LP_MAX; l++) { try { N[l] = lpNewAt(l); if (N[l]) p.meta[l] = { cls: N[l].cls, clsLv: N[l].lv }; } catch (e) { console.warn('[level plan]', l, e); N[l] = null; } }
    LP.cache = N;
    const list = Array.from({ length: LP_MAX }, (_, i) => i + 1).map(l => {
      const reached = l <= cur, cls = _lpClassAt(l), n = N[l], open = reached ? 0 : _lpOpen(n), line = reached ? '' : _lpPickLine(l);
      const clsLv = reached ? _lpClassesAt(l).find(e => String(e.class).toLowerCase() === cls)?.levels.length : n?.lv;
      return `<div class="lp-lv${l === L ? ' on' : ''}${reached ? ' done' : ''}" onclick="lpSelect(${l})"><span class="lp-n">${l}</span><span class="lp-c"><b>${_lpE(_lpClsName(cls))} ${clsLv || ''}</b>${line ? `<span class="lp-line">${_lpE(line)}</span>` : ''}</span>${reached ? '<span class="lp-ok">✓</span>' : open ? `<span class="lp-warn" title="${open} still to choose">${open}</span>` : '<span class="lp-ok" title="Everything planned">●</span>'}</div>`; }).join('');
    return { cur, list, head: L > cur ? _lpHead(L, N[L]) : _lpReached(L) };
  });
  root.innerHTML = `<div class="lp-box"><div class="lp-top"><b>🗺 Level Plan · ${_lpE(_lpReal().charName || '')}</b><span class="lp-dim">Level ${html.cur} now. Plan each level with the sheet's own choices: when you reach it, they're added for you.</span><span style="flex:1"></span>
      ${html.cur < LP_MAX ? `<button class="vt-give" style="flex:none;padding:6px 14px" onclick="lpLevelUp()">⬆ Level up to ${html.cur + 1}</button>` : ''}<button class="tbtn" onclick="lpClose()">Close</button></div>
    <div class="lp-body"><div class="lp-list">${html.list}</div><div class="lp-detail" id="lp-detail">${html.head}</div></div></div>`;
  if (L > html.cur) {
    lpSandboxEnter(L);
    _lpBorrow();
    ['renderFeatSlotsPanel', 'renderClassChoices'].forEach(f => { try { window[f](); } catch (e) { console.warn('[level plan]', f, e); } });
    _lpMarkSlots(); _lpRefreshSide();
  } else if (LP.sb) lpSandboxExit();
}
function _lpReached(L) {
  const cls = _lpClassAt(L), e = _lpClassesAt(L).find(x => String(x.class).toLowerCase() === cls), lv = e ? e.levels.length : 0;
  const f = ((SRD_CLASSES[cls] || {}).features || []).filter(x => x.level === lv).map(x => x.name);
  return `<h3>Level ${L} · ${_lpE(_lpClsName(cls))} ${lv}</h3><p class="lp-dim">Reached. What you chose at this level is changed on the sheet itself.</p>${f.length ? _lpSec('Features gained', `<div class="lp-feats">${f.map(n => `<span>${_lpE(n)}</span>`).join('')}</div>`) : ''}`;
}
function _lpHead(L, n) {
  if (!n) return `<p class="lp-dim">Choose a class for level ${L}.</p>`;
  const p = _lpPlan(), keys = (typeof vaultClassKeys === 'function' ? vaultClassKeys(n.cls) : Object.keys(SRD_CLASSES)).sort((a, b) => _lpClsName(a).localeCompare(_lpClsName(b)));
  let h = `<h3>Level ${L} · ${_lpE(_lpClsName(n.cls))} ${n.lv}${n.sub ? ` <span class="lp-dim">(${_lpE(n.sub)})</span>` : ''}</h3>
    <div class="lp-dim" style="margin:-4px 0 12px">Everything below is the sheet's own panels, showing this character as it will be at level ${L}. What you change here is planned for level ${L}; your sheet itself is not touched until you get there.</div>`;
  h += _lpSec('Class', `<div style="display:flex;gap:6px;align-items:center"><select class="info-input lp-sel" onchange="lpSetClass(${L},this.value)">${keys.map(k => `<option value="${_lpE(k)}"${k === n.cls ? ' selected' : ''}>${_lpE(_lpClsName(k))}</option>`).join('')}</select><button class="tbtn" title="Browse classes in the library" onclick="lpPickClass(${L})">📚</button></div>
    <div class="lp-dim" style="margin-top:4px">Later levels follow this class until you change one. <a onclick="lpFillClass(${L})">Use ${_lpE(_lpClsName(n.cls))} for every later level</a></div>`);
  if (n.needSub || (n.lv >= _subLv(n.cls) && !n.sub && p.subs[n.cls])) {
    const subs = ((SRD_CLASSES[n.cls] || {}).subclasses || []).filter(s => typeof vaultOkSubclass !== 'function' || vaultOkSubclass(n.cls, s));
    h += _lpSec('Subclass', `<div style="display:flex;gap:6px;align-items:center"><select class="info-input lp-sel" onchange="lpSetSub('${_lpE(n.cls)}',this.value)"><option value="">- Choose -</option>${subs.map(s => `<option${p.subs[n.cls] === s ? ' selected' : ''}>${_lpE(s)}</option>`).join('')}</select><button class="tbtn" title="Browse subclasses in the library" onclick="lpPickSub('${_lpE(n.cls)}')">📚</button></div>`, `${_lpE(_lpClsName(n.cls))} ${_subLv(n.cls)}`);
  }
  const feats = [...(n.features || []), ...(n.subFeatures || [])];
  if (feats.length) h += _lpSec('You gain', `<div class="lp-feats">${feats.map(x => `<span>${_lpE(x)}</span>`).join('')}</div>`);
  h += `<div id="lp-open-note"></div>`;
  if (n.casting || n.cantrips || n.spells || n.book) h += _lpSec('Spells', `<div id="lp-spells-box"></div>`);
  h += _lpSec('Feats &amp; ASI', `<div class="lp-dim" style="margin-bottom:6px">Slots from other levels are dimmed.</div><div id="lp-b-feat-slots-summary"></div><div id="lp-b-feat-slots-list"></div>`);
  h += _lpSec('Class Choices', `<div id="lp-b-class-choices-body"></div>`);
  return h;
}
function _lpOpenNote() {
  const n = LP.cache && LP.cache[LP.sel]; if (!n) return '';
  const fresh = _lpWithReal(() => lpNewAt(LP.sel)); if (fresh) LP.cache[LP.sel] = fresh;
  const x = fresh || n, bits = [];
  if (x.needSub && !_lpPlan().subs[x.cls]) bits.push('a subclass');
  if (x.openSlots) bits.push(`${x.openSlots} feat / ASI`);
  if (x.openChoices) bits.push(`${x.openChoices} class choice${x.openChoices === 1 ? '' : 's'} (${x.choices.map(c => String(c.def.label || c.def.id).replace(/\s*\(.*$/, '')).join(', ')})`);
  const nc = Math.min(x.cantrips || 0, Math.max(0, x.cantMax - x.cantHave)), ns = Math.min(x.spells || 0, Math.max(0, x.spMax - x.spHave));
  if (nc) bits.push(`${nc} cantrip${nc === 1 ? '' : 's'}`);
  if (ns) bits.push(`${ns} spell${ns === 1 ? '' : 's'}`);
  const earlier = Math.max(0, (x.cantMax - x.cantHave) - nc) + Math.max(0, (x.spMax - x.spHave) - ns);
  if (earlier) bits.push(`(plus ${earlier} spell${earlier === 1 ? '' : 's'} / cantrip${earlier === 1 ? '' : 's'} not chosen at earlier levels)`);
  if (earlier && bits.length === 1) return `<div class="lp-todo">From earlier levels, still to choose: ${earlier} spell${earlier === 1 ? '' : 's'} / cantrip${earlier === 1 ? '' : 's'}</div>`;
  return bits.length ? `<div class="lp-todo">Still to choose at this level: ${_lpE(bits.join(' · '))}</div>` : `<div class="lp-todo lp-good">Everything new at this level is planned.</div>`;
}
// spells for this level: chosen in the spell library (the level's class list, up to the spell level it will have)
function _lpSpellBox() {
  const sb = LP.sb, n = LP.cache && LP.cache[LP.sel]; if (!sb || !n) return '';
  const base = new Set([...(sb.base.spells?.known || []), ...(sb.base.spells?.spellbook || [])].map(s => s.key));
  const sp = currentChar.spells || {}, added = [...(sp.known || []), ...(sp.spellbook || [])].filter(s => !base.has(s.key));
  const tot = typeof _vSpellTotalsHtml === 'function' ? _vSpellTotalsHtml() : '';
  return `${tot}<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px"><button class="vt-give" style="flex:none;padding:6px 14px" onclick="lpPickSpells()">📚 Choose ${_clsIs(n.cls, 'wizard') ? 'spellbook spells' : 'spells'} in the library</button>
    <span class="lp-dim">${_lpE(_lpClsName(n.cls))} list${n.spellLv ? `, up to level ${n.spellLv}` : ''}${n.cantrips ? ` · ${n.cantrips} new cantrip${n.cantrips === 1 ? '' : 's'}` : ''}${n.spells ? ` · ${n.spells} more spell${n.spells === 1 ? '' : 's'}` : ''}${n.book ? ` · ${n.book} spellbook spells` : ''}</span></div>
    ${added.length ? `<div class="lp-feats" style="margin-top:8px">${added.map(s => `<span>${_lpE(s.name || s.key)}${s.level === 0 ? ' (cantrip)' : ''} <a title="Remove" data-k="${_lpE(s.key)}" onclick="lpUnplanSpell(this.dataset.k)">✕</a></span>`).join('')}</div>` : ''}`;
}
function lpPickSpells() {
  const sb = LP.sb, n = LP.cache && LP.cache[LP.sel]; if (!sb || !n) return;
  const cls = n.cls, wiz = _clsIs(cls, 'wizard'), lists = (() => { try { return [spellListOf(cls), cls]; } catch (e) { return [cls]; } })();
  const base = new Set([...(sb.base.spells?.known || []), ...(sb.base.spells?.spellbook || [])].map(s => s.key));
  const mine = k => [...(currentChar.spells?.known || []), ...(currentChar.spells?.spellbook || [])].some(s => s.key === k) && !base.has(k);
  vaultPick({ tab: 'spells', title: `Level ${sb.L}: ${_lpClsName(cls)} spells`, stay: true, panel: () => (typeof _vSpellTotalsHtml === 'function' ? _vSpellTotalsHtml() : ''),
    keep(r) { const s = r.d; return (s.classes || []).some(c => lists.includes(c)) && (s.level === 0 ? (n.cantrips > 0 || (n.cantMax || 0) > 0) : s.level <= (n.spellLv || 0)); },
    state(r) { return base.has(r.d.key) ? 'Known already' : mine(r.d.key) ? 'Planned' : null; },
    label(r) { return base.has(r.d.key) ? 'Known already' : mine(r.d.key) ? 'Remove from the plan' : wiz && r.d.level > 0 ? '+ Plan for the spellbook' : '+ Plan this spell'; },
    act(r) { const s = r.d; if (base.has(s.key)) return; if (mine(s.key)) { lpUnplanSpell(s.key, true); return; }
      try { ensureSpellData(); } catch (e) {} const S = currentChar.spells;
      if (wiz && s.level > 0) S.spellbook.push({ key: s.key, name: s.name, level: s.level, source: 'levelup' });
      else { S.known.push({ key: s.key, name: s.name, level: s.level, source: 'manual', cls }); if (!S.prepared.includes(s.key)) S.prepared.push(s.key); }
      LP.redraw = true; } });
}
function lpUnplanSpell(k, quiet) { const S = currentChar.spells || {}; S.known = (S.known || []).filter(s => s.key !== k); S.spellbook = (S.spellbook || []).filter(s => s.key !== k); S.prepared = (S.prepared || []).filter(x => x !== k); if (!quiet) _lpRefreshSide(); else LP.redraw = true; }
function lpPickClass(L) { vaultPick({ tab: 'classes', title: `Class for level ${L}`, keep(r) { return r.cls; }, state(r) { return r.key === _lpWithReal(() => _lpClassAt(L)) ? 'Planned' : null; }, label() { return 'Take this class at level ' + L; }, act(r) { LP.redraw = false; lpSetClass(L, r.key); } }); }
function lpPickSub(cls) { vaultPick({ tab: 'classes', cls, title: `${_lpClsName(cls)} subclass`, keep(r) { return !r.cls && r.ck === cls; }, state(r) { return _lpPlan().subs[cls] === r.d.name ? 'Planned' : null; }, label() { return 'Plan this subclass'; }, act(r) { lpSetSub(cls, r.d.name); } }); }
// changing the shape of the plan: record the open level first, then redo
function lpSetClass(L, cls) {
  lpSandboxExit(); const p = _lpPlan(), had = _lpPickLine(L);
  if (cls === _lpClassAt(L) && p.classes[L] === cls) { lpRender(); return; }
  if (had && !confirm(`Level ${L} already has plans (${had}). Changing its class clears them. Go on?`)) { lpRender(); return; }
  p.classes[L] = cls; delete p.picks[L]; delete p.patches[L]; try { debouncedSave(); } catch (e) {} if (document.getElementById('lp-root')?.style.display === 'none') LP.redraw = true; else lpRender();
}
function lpFillClass(L) { lpSandboxExit(); const p = _lpPlan(), cls = _lpClassAt(L); for (let l = L + 1; l <= LP_MAX; l++) { if ((p.classes[l] || _lpClassAt(l)) !== cls) { delete p.picks[l]; delete p.patches[l]; } p.classes[l] = cls; } try { debouncedSave(); } catch (e) {} lpRender(); }
function lpSetSub(cls, sub) { lpSandboxExit(); const p = _lpPlan(); if (sub) p.subs[cls] = sub; else delete p.subs[cls]; try { debouncedSave(); } catch (e) {} if (document.getElementById('lp-root')?.style.display === 'none') LP.redraw = true; else lpRender(); }
{ const _u = lpLevelUp; lpLevelUp = function () { lpSandboxExit(); const r = _u.apply(this, arguments); if (document.getElementById('lp-root')) { LP.sel = Math.min(LP_MAX, getLevel() + 1); lpRender(); } return r; }; }
// leaving the page with a level open: record it first (the plan is saved; the copy never is)
window.addEventListener('beforeunload', () => { try { if (LP.sb) { lpSandboxExit(true); _lpReturn(); if (typeof _writeDraft === 'function') _writeDraft(); } } catch (e) {} });
Object.assign(window, { openLevelPlanner, lpClose, lpSelect, lpRender, lpSetClass, lpFillClass, lpSetSub, lpLevelUp, lpPickSpells, lpUnplanSpell, lpPickClass, lpPickSub, lpSandboxEnter, lpSandboxExit, lpCheckLevelUp, lpApplyLevel, _lpPatch, _lpDiffChar, _lpSpellBox, _lpOpenNote });
{ const st = document.createElement('style'); st.textContent = `#lp-root .feat-slot-row.lp-other{opacity:.45}#lp-root .lp-todo{margin:0 0 14px;padding:8px 12px;border-radius:8px;border:1px solid var(--amber,#e0b341);color:var(--amber,#e0b341);font-size:max(12px,var(--fmin,0px))}#lp-root .lp-todo.lp-good{border-color:var(--accent);color:var(--accent)}
#lp-root #class-choices-body,#lp-root #feat-slots-list{max-width:900px}#lp-root .lp-feats a{color:var(--red,#e06c75);text-decoration:none;margin-left:4px}`; document.head.appendChild(st); }
