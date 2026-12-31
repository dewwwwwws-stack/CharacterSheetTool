// ═══════════════════════════════════════════════════════════
// LEVEL PLANNER (step 80, 30 Nov 2026) - plan every future level ahead, like Pathbuilder.
// For each level up to 20: the class taken (multiclass freely), the subclass when it arrives, the feat or ASI for
// every new feat slot, every new class choice (metamagic, maneuvers, invocations, disciplines, fighting styles,
// aspects, expertise...), and the new cantrips / spells / spellbook spells. Levels already reached are shown
// but changed on the sheet as before.
// When the character reaches a planned level (the planner's "Level up" button, or a class level raised on the
// sheet), that level's plan is applied automatically: subclass, feat slots, class choices and spells, each
// only where nothing has been chosen yet. Stored on the character: futurePlan = { classes: {level: classKey},
// subs: {classKey: subclass}, picks: {level: {feats, choices, cantrips, spells, book}}, appliedTo }.
// What can be chosen at a future level is worked out by briefly giving the sheet's own rules that future
// character (classes, levels and earlier planned picks), so the planner always offers what the sheet would.
// ═══════════════════════════════════════════════════════════
const LP = { sel: null, q: {}, applying: false, cache: null };
const _lpE = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _lpCap = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
const _lpClsName = k => (SRD_CLASSES[k] || {}).name || _lpCap(k);
const LP_MAX = 20;
function _lpPlan() {
  const c = currentChar; if (!c.futurePlan) c.futurePlan = { v: 1, classes: {}, subs: {}, picks: {}, appliedTo: getLevel() };
  const p = c.futurePlan; p.classes = p.classes || {}; p.subs = p.subs || {}; p.picks = p.picks || {}; if (p.appliedTo == null) p.appliedTo = getLevel();
  return p;
}
const _lpPk = L => { const p = _lpPlan(); if (!p.picks[L]) { p.picks[L] = { feats: {}, choices: {}, cantrips: [], spells: [], book: [] }; const n = LP.cache && LP.cache[L]; if (n) { p.picks[L].cls = n.cls; p.picks[L].clsLv = n.lv; } } return p.picks[L]; };
function _lpSave() { LP.cache = null; try { debouncedSave(); } catch (e) {} }
// the class taken at character level L: as played for reached levels, as planned beyond
function _lpClassAt(L) {
  const c = currentChar, cur = getLevel();
  if (L < 1) return '';
  if (L <= cur) {
    const lp = c.levelPlan || {}; if (lp[L]) return String(lp[L]).toLowerCase();
    let n = 0; for (const e of c.classes || []) { n += e.levels?.length || 0; if (L <= n) return String(e.class || '').toLowerCase(); }
    return '';
  }
  const p = _lpPlan(); if (p.classes[L]) return p.classes[L];
  for (let l = L - 1; l >= 1; l--) { const x = l <= cur ? _lpClassAt(l) : p.classes[l]; if (x) return x; }
  return String(c.classes?.[0]?.class || '').toLowerCase();
}
function _lpClassesAt(L) {
  const real = currentChar.classes || [], out = [], idx = {}, p = _lpPlan();
  for (let l = 1; l <= L; l++) { const cls = _lpClassAt(l); if (!cls) continue;
    if (!(cls in idx)) { const r = real.find(e => String(e.class || '').toLowerCase() === cls); idx[cls] = out.push({ class: r ? r.class : cls, subclass: (r && r.subclass) || '', levels: [] }) - 1; }
    out[idx[cls]].levels.push(l); }
  out.forEach(e => { const k = String(e.class).toLowerCase(); if (!e.subclass && p.subs[k] && e.levels.length >= _subLv(k)) e.subclass = p.subs[k]; });
  return out;
}
// the character's choices with every planned pick up to level L added (and, optionally, without level `skip`'s own)
function _lpMerged(L, skip) {
  const c = currentChar, p = _lpPlan(), cur = getLevel();
  const ch = JSON.parse(JSON.stringify(c.class_choices || {})), fs = JSON.parse(JSON.stringify(c.featSlots || {}));
  for (let l = cur + 1; l <= L; l++) { if (l === skip) continue; const pk = p.picks[l]; if (!pk) continue;
    Object.entries(pk.choices || {}).forEach(([id, v]) => { if (Array.isArray(v)) ch[id] = (Array.isArray(ch[id]) ? ch[id] : []).concat(v); else if (v != null && v !== '') ch[id] = v; });
    Object.entries(pk.feats || {}).forEach(([id, d]) => { if (d && d.choice && !(fs[id] && fs[id].choice)) fs[id] = d; }); }
  return { ch, fs };
}
// run fn as if the character were level L (sheet functions read currentChar); everything is put back after
function _lpSim(L, fn, skip) {
  const c = currentChar, keep = { classes: c.classes, levelPlan: c.levelPlan, class_choices: c.class_choices, featSlots: c.featSlots, subclass: c.subclass, class: c.class };
  try {
    const m = _lpMerged(L, skip);
    c.classes = _lpClassesAt(L); c.levelPlan = {}; for (let l = 1; l <= L; l++) c.levelPlan[l] = _lpClassAt(l);
    c.class_choices = m.ch; c.featSlots = m.fs; c.subclass = c.classes[0]?.subclass || ''; c.class = c.classes[0]?.class || '';
    return fn();
  } finally { Object.assign(c, keep); }
}
function _lpDefsNow(cls) {
  const e = getAllClasses().find(x => String(x.class || '').toLowerCase() === cls); if (!e) return [];
  const lv = e.levels?.length || 0, sub = e.subclass || '';
  const defs = (SRD_CLASS_CHOICES[cls] || []).filter(d => !(d.minLevel > lv) && d.type !== 'subclass-select' && !(d.id?.includes('specialist') || d.id?.includes('subclass')) && !(d.requireSubclass && !sub.toLowerCase().includes(d.requireSubclass.toLowerCase())));
  let subDefs = []; try { subDefs = getSubclassChoiceDefs(cls, sub, lv) || []; } catch (x) {}
  const ch = currentChar.class_choices || {};
  return [...defs, ...subDefs].filter(def => {
    if (def.showIf) { const v = ch[def.showIf.id]; if (def.showIf.includesAny) { const a = Array.isArray(v) ? v : []; if (!def.showIf.includesAny.some(s => a.some(x => (typeof x === 'string' ? x : x.name || '').includes(s)))) return false; } else if (v !== def.showIf.value) return false; }
    if (def.showIfSubclass && !getAllClasses().some(x => String(x.subclass || '').toLowerCase().includes(def.showIfSubclass.toLowerCase()))) return false;
    return true; });
}
// how many picks a choice gives at this point (0 = set up on the sheet itself, not planned)
function _lpMax(def, clsLv) {
  const T = def.type, cbl = def.countByLevel ? (def.countByLevel[String(clsLv)] ?? def.countByLevel[clsLv] ?? 0) : null;
  if (T === 'multi-select' || T === 'multi-select-named') return def.maxCount || (cbl != null ? cbl : (def.count || 2));
  if (T === 'invocation-select') return cbl != null ? cbl : (def.count || 2);
  if (T === 'skill-select' || T === 'skill-select-expert') return def.count || def.maxCount || 1;
  if (T === 'dropdown' || T === 'radio') return 1;
  // weapon masteries, and spells picked for a feature (Mystic Arcanum, Magical Secrets, Spell Mastery, Signature Spells...)
  if (T === 'weapon-mastery') return cbl != null ? cbl : (def.count || 1);
  if (T === 'magical-secrets') return def.minCount != null ? def.minCount : cbl != null ? cbl : (def.count || 2);
  return 0;
}
function _lpMaxSpellLv(cls, lv, sub) {
  if (cls === 'warlock') return typeof getWarlockSlotLevel === 'function' ? getWarlockSlotLevel(lv) : Math.min(5, Math.ceil(lv / 2));
  if (getSubclassCasting(cls, sub)) return lv >= 19 ? 4 : lv >= 13 ? 3 : lv >= 7 ? 2 : 1;
  const t = getClassData(cls)?.spellcasting?.type;
  return t === 'half' ? Math.min(5, Math.ceil(lv / 4)) : Math.min(9, Math.ceil(lv / 2));
}
function _lpSnap(L, cls, skip) {
  return _lpSim(L, () => {
    const e = getAllClasses().find(x => String(x.class || '').toLowerCase() === cls), lv = e ? e.levels.length : 0, sub = e ? e.subclass || '' : '';
    const defs = lv ? _lpDefsNow(cls) : [];
    const casting = lv ? getAllSpellcastingClasses().some(s => s.cls === cls) : false;
    let list = []; try { if (casting) { const sl = spellListOf(cls); list = SRD_SPELL_LIST.filter(s => (s.classes || []).includes(sl) || (s.classes || []).includes(cls)); } } catch (x) {}
    return { lv, sub, slots: getFeatSlots(), defs, max: Object.fromEntries(defs.map(d => [d.id, _lpMax(d, lv)])), casting,
      cant: casting ? (getClassCantripsMax(cls, lv, sub) || 0) : 0, prep: casting ? (getClassPreparedMax(cls, lv) || 0) : 0,
      spellLv: casting ? _lpMaxSpellLv(cls, lv, sub) : 0, list, ch: currentChar.class_choices, fs: currentChar.featSlots };
  }, skip);
}
// everything new at level L
function lpNewAt(L) {
  const cls = _lpClassAt(L); if (!cls) return null;
  const A = _lpSnap(L, cls, L), B = L > 1 ? _lpSnap(L - 1, cls, L) : { lv: 0, slots: [], max: {}, cant: 0, prep: 0 };
  const bIds = new Set(B.slots.map(s => s.id));
  const slots = A.slots.filter(s => !bIds.has(s.id) && !s.locked && (s.type === 'general' || s.type === 'epic' || s.type === 'origin' || s.type === 'featonly'));
  const choices = A.defs.map(def => ({ def, n: Math.max(0, (A.max[def.id] || 0) - (B.max[def.id] || 0)) })).filter(x => x.n > 0);
  const wiz = _clsIs(cls, 'wizard');
  const r = { L, cls, lv: A.lv, sub: A.sub, slots, choices, casting: A.casting, spellLv: A.spellLv, list: A.list, chBefore: A.ch, fsBefore: A.fs,
    cantrips: Math.max(0, A.cant - B.cant), spells: wiz ? 0 : Math.max(0, A.prep - B.prep), book: wiz ? (A.lv === 1 ? 6 : 2) : 0,
    needSub: A.lv >= _subLv(cls) && B.lv < _subLv(cls) && !((currentChar.classes || []).find(e => String(e.class || '').toLowerCase() === cls)?.subclass) };
  const cd = SRD_CLASSES[cls] || {};
  r.features = (cd.features || []).filter(f => f.level === A.lv).map(f => f.name);
  const subName = A.sub || (r.needSub ? _lpPlan().subs[cls] : '');
  if (subName) { try { const sk = getSubclassKey(cls, subName); const sd = sk && SRD_SUBCLASSES[sk]; if (sd) r.subFeatures = (sd.features || []).filter(f => f.level === A.lv).map(f => f.name); } catch (e) {} }
  return r;
}
// what is still open at level L (for the list's ⚠)
function _lpOpen(N) {
  if (!N) return 0; const pk = _lpPlan().picks[N.L] || {}; let n = 0;
  if (N.needSub && !_lpPlan().subs[N.cls]) n++;
  N.slots.forEach(s => { const d = (pk.feats || {})[s.id]; if (!d || !(d.choice === 'feat' ? d.feat : d.asi && d.asi.ab1 && (d.asi.method !== 'split' || d.asi.ab2))) n++; });
  N.choices.forEach(({ def, n: k }) => { const v = (pk.choices || {})[def.id]; n += Math.max(0, k - (Array.isArray(v) ? v.length : v ? 1 : 0)); });
  n += Math.max(0, N.cantrips - (pk.cantrips || []).length) + Math.max(0, N.spells - (pk.spells || []).length) + Math.max(0, N.book - (pk.book || []).length);
  return n;
}
const _lpABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
function _lpPickLine(L) {
  const pk = _lpPlan().picks[L]; if (!pk) return '';
  const out = [];
  Object.values(pk.feats || {}).forEach(d => { if (d.choice === 'feat' && d.feat) out.push(d.feat); else if (d.choice === 'asi' && d.asi && d.asi.ab1) out.push(d.asi.method === 'split' ? `+1 ${d.asi.ab1.toUpperCase()} +1 ${String(d.asi.ab2 || '?').toUpperCase()}` : `+2 ${d.asi.ab1.toUpperCase()}`); });
  Object.values(pk.choices || {}).forEach(v => (Array.isArray(v) ? v : [v]).forEach(x => { if (x) out.push(typeof x === 'string' ? x : x.name || ''); }));
  const sn = k => (SRD_SPELL_LIST.find(s => s.key === k) || {}).name || k;
  [...(pk.cantrips || []), ...(pk.spells || []), ...(pk.book || [])].forEach(k => out.push(sn(k)));
  return out.filter(Boolean).join(' · ');
}

// ── applying a level's plan when it's reached ──────────────────────────
// levels in class order when a class level is changed on the class rows, so character levels can shift
function _lpRealClsLv(cls) { const e = (currentChar.classes || []).find(x => String(x.class || '').toLowerCase() === cls); return e ? (e.levels || []).length : 0; }
function _lpSubsNow() {
  const c = currentChar, p = _lpPlan(), done = [];
  (c.classes || []).forEach(e => { const k = String(e.class || '').toLowerCase(); if (!e.subclass && p.subs[k] && (e.levels || []).length >= _subLv(k)) { e.subclass = p.subs[k]; if (c.classes[0] === e) c.subclass = e.subclass; done.push(`${_lpClsName(k)} subclass: ${e.subclass}`); } });
  return done;
}
function lpApplyLevel(L) {
  const c = currentChar, p = _lpPlan(), pk = p.picks[L], done = [];
  const cls = (pk && pk.cls) || _lpClassAt(L);
  if (!pk) return done;
  const slots = new Set(getFeatSlots().map(s => s.id));
  c.featSlots = c.featSlots || {};
  Object.entries(pk.feats || {}).forEach(([id, d]) => { if (!slots.has(id) || (c.featSlots[id] && c.featSlots[id].choice)) return;
    if (d.choice === 'feat' && d.feat) { c.featSlots[id] = { choice: 'feat', feat: d.feat }; done.push('Feat: ' + d.feat); }
    else if (d.choice === 'asi' && d.asi && d.asi.ab1) { c.featSlots[id] = { choice: 'asi', asi: Object.assign({}, d.asi) }; done.push('Ability scores: ' + (d.asi.method === 'split' ? `+1 ${_lpABN[d.asi.ab1]}, +1 ${_lpABN[d.asi.ab2] || '?'}` : `+2 ${_lpABN[d.asi.ab1]}`)); } });
  c.class_choices = c.class_choices || {};
  Object.entries(pk.choices || {}).forEach(([id, v]) => {
    if (Array.isArray(v)) { const cur = Array.isArray(c.class_choices[id]) ? c.class_choices[id] : []; const names = cur.map(x => typeof x === 'string' ? x : x.name);
      const add = v.filter(x => !names.includes(typeof x === 'string' ? x : x.name)); if (add.length) { c.class_choices[id] = cur.concat(add); done.push(add.map(x => typeof x === 'string' ? x : x.name).join(', ')); } }
    else if (v && (c.class_choices[id] == null || c.class_choices[id] === '')) { c.class_choices[id] = v; done.push(String(v)); } });
  try { ensureSpellData(); } catch (x) {}
  const sp = c.spells, find = k => SRD_SPELL_LIST.find(s => s.key === k);
  [...(pk.cantrips || []), ...(pk.spells || [])].forEach(k => { const s = find(k); if (!s || sp.known.some(x => x.key === k)) return;
    sp.known.push({ key: k, name: s.name, level: s.level, source: 'manual', cls }); if (!sp.prepared.includes(k)) sp.prepared.push(k); done.push(s.name); });
  (pk.book || []).forEach(k => { const s = find(k); if (!s || sp.spellbook.some(x => x.key === k)) return; sp.spellbook.push({ key: k, name: s.name, level: s.level, source: 'levelup' }); done.push(s.name + ' (spellbook)'); });
  return done;
}
function lpCheckLevelUp() {
  const c = currentChar; if (!c || !c.futurePlan || LP.applying || window._previewMode) return;
  const p = c.futurePlan; p.done = p.done || {};
  // what is due: planned levels whose class has now reached that class level (and not applied yet);
  // a class level lost again (levels lowered) un-marks it, so it applies again when it comes back
  const due = [];
  Object.keys(p.picks).map(Number).sort((a, b) => a - b).forEach(l => { const pk = p.picks[l]; if (!pk || !pk.cls || !pk.clsLv) return;
    const reached = _lpRealClsLv(pk.cls) >= pk.clsLv; if (reached && !p.done[l]) due.push(l); else if (!reached && p.done[l]) delete p.done[l]; });
  const subsDue = (c.classes || []).some(e => !e.subclass && p.subs[String(e.class || '').toLowerCase()] && (e.levels || []).length >= _subLv(e.class));
  p.appliedTo = getLevel();
  if (!due.length && !subsDue) return;
  LP.applying = true;
  try {
    const lines = [], subs = _lpSubsNow(); if (subs.length) lines.push(subs.join(', '));
    due.forEach(l => { const pk = p.picks[l], d = lpApplyLevel(l); p.done[l] = true; if (d.length) lines.push(`${_lpClsName(pk.cls)} ${pk.clsLv} (level ${l}): ${d.join(', ')}`); });
    if (lines.length) {
      try { applyFeatSlotASIs(); rebuildFeatDetailAbilityLayer(); applyChoiceEffects(); } catch (e) {}
      onMulticlassChange();
      try { renderKnownSpells(); renderSpellStats(); renderFeatSlotsPanel(); } catch (e) {}
      _lpBanner(lines);
    }
    _lpSave();
  } finally { LP.applying = false; }
  if (document.getElementById('lp-root')) lpRender();
}
function _lpBanner(lines) {
  document.getElementById('lp-done')?.remove();
  const b = document.createElement('div'); b.id = 'lp-done';
  b.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9500;max-width:min(640px,92vw);background:var(--bg2);border:1px solid var(--accent);border-radius:10px;padding:10px 14px;box-shadow:0 8px 30px rgba(0,0,0,.45);font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));color:var(--text)';
  b.innerHTML = `<div style="display:flex;gap:10px;align-items:center;margin-bottom:4px"><b style="color:var(--accent)">🗺 Level plan applied</b><span style="flex:1"></span><button class="tbtn" onclick="this.closest('#lp-done').remove()">OK</button></div>${lines.map(l => `<div style="line-height:1.5">${_lpE(l)}</div>`).join('')}<div style="color:var(--text3);margin-top:4px">Feats that need their own options (spells etc.) show ⚠ on the Feats tab as usual.</div>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 20000);
}
{ const _o = onMulticlassChange; onMulticlassChange = function () { const r = _o.apply(this, arguments); try { lpCheckLevelUp(); } catch (e) { console.warn('[level plan]', e); } return r; }; window.onMulticlassChange = onMulticlassChange; }
function lpLevelUp() {
  const c = currentChar, L = getLevel() + 1; if (L > LP_MAX) return;
  const cls = _lpClassAt(L); if (!cls) { toast('Choose the class for level ' + L + ' first.', 'warn'); return; }
  let e = (c.classes || []).find(x => String(x.class || '').toLowerCase() === cls);
  if (!e) { const req = typeof meetsMulticlassReq === 'function' ? meetsMulticlassReq(cls) : { ok: true }; if (!req.ok && !confirm(`${_lpClsName(cls)}: ${req.reason}. Take the level anyway?`)) return;
    e = { class: cls, subclass: '', levels: [] }; (c.classes = c.classes || []).push(e); }
  const nameOf = k => ((c.classes || []).find(x => String(x.class || '').toLowerCase() === k) || {}).class || k;
  const lp = {}; for (let l = 1; l < L; l++) lp[l] = nameOf(_lpClassAt(l)); lp[L] = e.class;
  c.levelPlan = lp; syncClassRowsFromLevelPlan();
  _lpPlan().classes[L] = cls;
  onMulticlassChange();
  toast(`Level ${L}: ${_lpClsName(cls)} ${e.levels.length}`, 'ok');
}

// ── the planner window ─────────────────────────────────────────────────
function openLevelPlanner(level) {
  if (!currentChar) return; _lpPlan();
  if (!currentChar.classes?.[0]?.class) { toast('Choose a class first.', 'warn'); return; }
  let root = document.getElementById('lp-root');
  if (!root) { root = document.createElement('div'); root.id = 'lp-root'; document.body.appendChild(root); }
  LP.sel = level || LP.sel || Math.min(LP_MAX, getLevel() + 1); LP.cache = null;
  root.style.display = 'flex'; lpRender();
}
function lpClose() { const r = document.getElementById('lp-root'); if (r) r.remove(); }
function lpRender() {
  const root = document.getElementById('lp-root'); if (!root || !currentChar) return;
  const cur = getLevel(), p = _lpPlan(), N = {};
  for (let L = cur + 1; L <= LP_MAX; L++) { try { N[L] = lpNewAt(L); } catch (e) { console.warn('[level plan]', L, e); N[L] = null; }
    if (N[L] && p.picks[L]) { p.picks[L].cls = N[L].cls; p.picks[L].clsLv = N[L].lv; } }
  LP.cache = N;
  const lvList = Array.from({ length: LP_MAX }, (_, i) => i + 1).map(L => {
    const reached = L <= cur, cls = _lpClassAt(L), n = N[L], open = reached ? 0 : _lpOpen(n), line = reached ? '' : _lpPickLine(L);
    const clsLv = reached ? _lpClassesAt(L).find(e => String(e.class).toLowerCase() === cls)?.levels.length : n?.lv;
    return `<div class="lp-lv${L === LP.sel ? ' on' : ''}${reached ? ' done' : ''}" onclick="lpSelect(${L})"><span class="lp-n">${L}</span><span class="lp-c"><b>${_lpE(_lpClsName(cls))} ${clsLv || ''}</b>${line ? `<span class="lp-line">${_lpE(line)}</span>` : ''}</span>${reached ? '<span class="lp-ok">✓</span>' : open ? `<span class="lp-warn" title="${open} still to choose">${open}</span>` : '<span class="lp-ok" title="Everything planned">●</span>'}</div>`;
  }).join('');
  root.innerHTML = `<div class="lp-box"><div class="lp-top"><b>🗺 Level Plan · ${_lpE(currentChar.charName || '')}</b><span class="lp-dim">Level ${cur} now. Plan each level ahead: when you reach it, its picks are added for you.</span><span style="flex:1"></span>
      ${cur < LP_MAX ? `<button class="vt-give" style="flex:none;padding:6px 14px" onclick="lpLevelUp()" title="Adds level ${cur + 1} (${_lpE(_lpClsName(_lpClassAt(cur + 1)))}) and applies its plan">⬆ Level up to ${cur + 1}</button>` : ''}<button class="tbtn" onclick="lpClose()">Close</button></div>
    <div class="lp-body"><div class="lp-list">${lvList}</div><div class="lp-detail" id="lp-detail">${_lpDetail(LP.sel, N)}</div></div></div>`;
}
function lpSelect(L) { LP.sel = L; lpRender(); const d = document.getElementById('lp-detail'); if (d) d.scrollTop = 0; }
function _lpSec(title, inner, sub) { return `<div class="lp-sec"><div class="lp-sh">${title}${sub ? `<span>${sub}</span>` : ''}</div>${inner}</div>`; }
function _lpDetail(L, N) {
  const cur = getLevel(), p = _lpPlan();
  if (L <= cur) {
    const cls = _lpClassAt(L), e = _lpClassesAt(L).find(x => String(x.class).toLowerCase() === cls), lv = e ? e.levels.length : 0;
    const f = ((SRD_CLASSES[cls] || {}).features || []).filter(x => x.level === lv).map(x => x.name);
    return `<h3>Level ${L} · ${_lpE(_lpClsName(cls))} ${lv}</h3><p class="lp-dim">Reached. What you chose at this level is changed on the sheet itself (class rows, Feats tab, Class Choices, Spells).</p>${f.length ? _lpSec('Features gained', `<div class="lp-feats">${f.map(n => `<span>${_lpE(n)}</span>`).join('')}</div>`) : ''}`;
  }
  const n = N[L] || lpNewAt(L), pk = _lpPk(L);
  if (!n) return `<p class="lp-dim">Choose a class for level ${L}.</p>`;
  let h = `<h3>Level ${L} · ${_lpE(_lpClsName(n.cls))} ${n.lv}${n.sub ? ` <span class="lp-dim">(${_lpE(n.sub)})</span>` : ''}</h3>`;
  // class (multiclass from here on)
  const keys = (typeof vaultClassKeys === 'function' ? vaultClassKeys(n.cls) : Object.keys(SRD_CLASSES)).sort((a, b) => _lpClsName(a).localeCompare(_lpClsName(b)));
  h += _lpSec('Class', `<select class="info-input lp-sel" onchange="lpSetClass(${L},this.value)">${keys.map(k => `<option value="${_lpE(k)}"${k === n.cls ? ' selected' : ''}>${_lpE(_lpClsName(k))}</option>`).join('')}</select>
    <div class="lp-dim" style="margin-top:4px">Later levels follow this class until you change one. <a onclick="lpFillClass(${L})">Use ${_lpE(_lpClsName(n.cls))} for every later level</a></div>`);
  if (n.needSub || (n.lv >= _subLv(n.cls) && !n.sub && p.subs[n.cls])) {
    const subs = (SRD_CLASSES[n.cls] || {}).subclasses || [];
    h += _lpSec('Subclass', `<select class="info-input lp-sel" onchange="lpSetSub('${_lpE(n.cls)}',this.value)"><option value="">- Choose -</option>${subs.filter(s => typeof vaultOkSubclass !== 'function' || vaultOkSubclass(n.cls, s)).map(s => `<option${p.subs[n.cls] === s ? ' selected' : ''}>${_lpE(s)}</option>`).join('')}</select>`, `${_lpE(_lpClsName(n.cls))} ${_subLv(n.cls)}`);
  }
  const feats = [...(n.features || []), ...(n.subFeatures || [])];
  if (feats.length) h += _lpSec('You gain', `<div class="lp-feats">${feats.map(x => `<span>${_lpE(x)}</span>`).join('')}</div>`);
  n.slots.forEach(s => { h += _lpSec(_lpE(s.label || 'Feat or ASI'), _lpSlotHtml(L, s, pk.feats[s.id] || {})); });
  n.choices.forEach(({ def, n: k }) => { h += _lpSec(_lpE(String(def.label || def.id).replace(/\s*\(\d+ known\)$/, '')), _lpChoiceHtml(L, def, k, n), `choose ${k}`); });
  if (n.cantrips) h += _lpSec('New cantrips', _lpSpellHtml(L, 'cantrips', n, n.cantrips, 0), `choose ${n.cantrips}`);
  if (n.spells) h += _lpSec(isSwapOnLR(n.cls) ? 'More prepared spells' : 'New spells', _lpSpellHtml(L, 'spells', n, n.spells, 1), `choose ${n.spells} · up to level ${n.spellLv}`);
  if (n.book) h += _lpSec('Spellbook', _lpSpellHtml(L, 'book', n, n.book, 1), `add ${n.book} · up to level ${n.spellLv}`);
  if (!n.slots.length && !n.choices.length && !n.cantrips && !n.spells && !n.book && !n.needSub) h += `<p class="lp-dim">Nothing to choose at this level.</p>`;
  return h;
}
const _lpTaken = (L, id) => { const p = _lpPlan(), out = new Set(); const add = v => (Array.isArray(v) ? v : [v]).forEach(x => { if (x) out.add(String(typeof x === 'string' ? x : x.name).toLowerCase()); });
  add((currentChar.class_choices || {})[id]); Object.entries(p.picks).forEach(([l, pk]) => { if (+l !== L) add((pk.choices || {})[id]); }); return out; };
function _lpChoiceHtml(L, def, k, n) {
  const pk = _lpPk(L), mine = pk.choices[def.id], T = def.type;
  if (T === 'dropdown' || T === 'radio') {
    const opts = (def.options || []).map(o => typeof o === 'string' ? { v: o, l: o } : { v: o.value, l: o.label || o.value });
    return `<select class="info-input lp-sel" data-l="${L}" data-d="${_lpE(def.id)}" onchange="lpSetChoice(+this.dataset.l,this.dataset.d,this.value)"><option value="">- Choose -</option>${opts.map(o => `<option value="${_lpE(o.v)}"${String(mine) === String(o.v) ? ' selected' : ''}>${_lpE(o.l)}</option>`).join('')}</select>${_lpInfoRow(def, opts.map(o => o.l))}`;
  }
  let opts;
  if (T === 'invocation-select') opts = (SRD_INVOCATIONS || []).filter(i => !(i.minLevel > n.lv)).map(i => ({ v: i.clean || i.name, note: [i.pact ? 'Pact of the ' + _lpCap(i.pact) : '', i.invocReq ? 'needs ' + i.invocReq : '', i.cantripReq ? 'needs ' + ((SRD_SPELL_LIST.find(s => s.key === i.cantripReq) || {}).name || i.cantripReq) : ''].filter(Boolean).join(', '), rep: !!i.repeatable }));
  else if (T === 'skill-select' || T === 'skill-select-expert') opts = (Array.isArray(def.pool) ? def.pool : SKILLS.map(s => s.name)).map(v => ({ v }));
  else opts = (def.options || []).map(o => ({ v: typeof o === 'string' ? o : (o.label || o.value) }));
  const taken = _lpTaken(L, def.id), sel = Array.isArray(mine) ? mine.map(x => typeof x === 'string' ? x : x.name) : [];
  const pills = opts.filter(o => o.rep || !taken.has(String(o.v).toLowerCase())).map(o => { const on = sel.includes(o.v), dis = !on && sel.length >= k;
    return `<span class="choice-pill${on ? ' selected' : ''}${dis ? ' disabled' : ''}" data-l="${L}" data-d="${_lpE(def.id)}" data-v="${_lpE(o.v)}" data-k="${k}" onclick="lpTogglePick(this)" title="${_lpE(o.note || '')}">${_lpE(o.v)}${o.note ? `<small> · ${_lpE(o.note)}</small>` : ''}<span class="cc-i" data-d="${_lpE(def.id)}" data-o="${_lpE(o.v)}" onclick="event.stopPropagation();lpInfo(this.dataset.d,this.dataset.o,'${T}')">ⓘ</span></span>`; }).join('');
  return `<div class="lp-dim" style="margin-bottom:4px">${sel.length}/${k} chosen${taken.size ? ` · already have: ${_lpE([...taken].slice(0, 12).join(', '))}` : ''}</div><div class="choice-pills-grid">${pills}</div>`;
}
function _lpInfoRow(def, names) { const rows = names.map(nm => { const i = typeof ccOptionInfo === 'function' ? (_CC.defs[def.id] = def, ccOptionInfo(def.id, nm)) : null; return i && i.text ? `<div class="cc-opt"><b>${_lpE(nm)}</b> <span>${_lpE(i.text.length > 500 ? i.text.slice(0, 497) + '...' : i.text)}</span></div>` : ''; }).filter(Boolean);
  return rows.length ? `<details class="cc-opts"><summary>What each option does</summary>${rows.join('')}</details>` : ''; }
function lpInfo(defId, opt, T) {
  if (T === 'invocation-select') { try { openInvocationInfoModal(opt); } catch (e) {} return; }
  const all = Object.values(SRD_CLASS_CHOICES).flat(); const def = all.find(d => d.id === defId) || (LP.cache && Object.values(LP.cache).flatMap(n => n ? n.choices.map(x => x.def) : []).find(d => d.id === defId));
  if (def && typeof _CC !== 'undefined') _CC.defs[defId] = def; if (typeof openChoiceOptionInfo === 'function') openChoiceOptionInfo(defId, opt);
}
function _lpSlotHtml(L, s, d) {
  const AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'], asi = d.asi || { method: 'double' }, isAsi = d.choice === 'asi', isFeat = d.choice === 'feat';
  let h = `<div style="display:flex;gap:6px;margin-bottom:6px"><button class="tbtn${isAsi ? ' vt-on' : ''}" onclick="lpSlot(${L},'${s.id}','choice','asi')">Ability Score Improvement</button><button class="tbtn${isFeat ? ' vt-on' : ''}" onclick="lpSlot(${L},'${s.id}','choice','feat')">Feat</button>${d.choice ? `<button class="tbtn" onclick="lpSlot(${L},'${s.id}','clear')">Clear</button>` : ''}</div>`;
  if (isAsi) {
    const sel = (f, v) => `<select class="info-input lp-sel" style="width:auto" onchange="lpSlot(${L},'${s.id}','${f}',this.value)"><option value="">- Ability -</option>${AB.map(a => `<option value="${a}"${v === a ? ' selected' : ''}>${_lpABN[a]}</option>`).join('')}</select>`;
    h += `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select class="info-input lp-sel" style="width:auto" onchange="lpSlot(${L},'${s.id}','method',this.value)"><option value="double"${asi.method !== 'split' ? ' selected' : ''}>+2 to one</option><option value="split"${asi.method === 'split' ? ' selected' : ''}>+1 to two</option></select>${sel('ab1', asi.ab1)}${asi.method === 'split' ? sel('ab2', asi.ab2) : ''}</div>`;
  } else if (isFeat) {
    const types = s.type === 'origin' ? ['origin'] : null, have = new Set();
    Object.values(currentChar.featSlots || {}).forEach(x => x && x.feat && have.add(x.feat)); (currentChar.feats || []).forEach(f => have.add(f.name || f));
    Object.entries(_lpPlan().picks).forEach(([l, pk]) => { if (+l !== L) Object.values(pk.feats || {}).forEach(x => x.feat && have.add(x.feat)); });
    const list = Object.values(SRD_FEATS).filter(f => f && f.name && (!types || types.includes(f.type)) && !(parseInt(f.minLevel) > L) && (typeof vaultOkFeat !== 'function' || vaultOkFeat(f)) && (!have.has(f.name) || /repeatable/i.test(f.desc || '') || f.name === d.feat))
      .sort((a, b) => a.name.localeCompare(b.name));
    const grp = {}; list.forEach(f => (grp[f.type || 'other'] = grp[f.type || 'other'] || []).push(f));
    h += `<div style="display:flex;gap:6px;align-items:center"><select class="info-input lp-sel" onchange="lpSlot(${L},'${s.id}','feat',this.value)"><option value="">- Choose a feat -</option>${Object.entries(grp).map(([t, L2]) => `<optgroup label="${_lpE(_lpCap(t))}">${L2.map(f => `<option${f.name === d.feat ? ' selected' : ''}>${_lpE(f.name)}</option>`).join('')}</optgroup>`).join('')}</select>${d.feat ? `<button class="tbtn" data-f="${_lpE(d.feat)}" onclick="openFeatInfoModal(this.dataset.f)">ⓘ</button>` : ''}</div>
      ${d.feat && SRD_FEATS[Object.keys(SRD_FEATS).find(k => SRD_FEATS[k].name === d.feat)]?.prereq ? `<div class="lp-dim">Prerequisite: ${_lpE(SRD_FEATS[Object.keys(SRD_FEATS).find(k => SRD_FEATS[k].name === d.feat)].prereq)}</div>` : ''}`;
  }
  return h;
}
function _lpSpellHtml(L, kind, n, k, minLv) {
  const pk = _lpPk(L), mine = pk[kind] || [], q = (LP.q[L + kind] || '').toLowerCase(), p = _lpPlan(), sp = currentChar.spells || {};
  const have = new Set([...(sp.known || []).map(s => s.key), ...(kind === 'book' ? (sp.spellbook || []).map(s => s.key) : [])]);
  Object.entries(p.picks).forEach(([l, x]) => { if (+l !== L) [...(x.cantrips || []), ...(x.spells || []), ...(x.book || [])].forEach(s => have.add(s)); });
  const list = n.list.filter(s => (minLv ? s.level >= 1 && s.level <= n.spellLv : s.level === 0) && (!have.has(s.key) || mine.includes(s.key)) && (typeof vaultOk !== 'function' || vaultOk('spells', s.key, s.source)))
    .filter(s => !q || s.name.toLowerCase().includes(q)).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  const chosen = mine.map(key => SRD_SPELL_LIST.find(s => s.key === key)).filter(Boolean);
  return `<div class="lp-dim" style="margin-bottom:4px">${mine.length}/${k} chosen${chosen.length ? ': ' + chosen.map(s => `<a data-k="${_lpE(s.key)}" data-n="${_lpE(s.name)}" onclick="openSpellDetailModal(this.dataset.k,this.dataset.n)">${_lpE(s.name)}</a>`).join(', ') : ''}</div>
    <input class="info-input lp-sel" placeholder="Search ${list.length} spells…" value="${_lpE(LP.q[L + kind] || '')}" oninput="LP.q['${L + kind}']=this.value;clearTimeout(LP._t);LP._t=setTimeout(()=>{const d=document.getElementById('lp-detail'),t=d.scrollTop;d.innerHTML=_lpDetail(${L},LP.cache||{});d.scrollTop=t;const i=d.querySelector('[data-q=\\'${L + kind}\\']');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},200)" data-q="${L + kind}" style="margin-bottom:6px">
    <div class="lp-spells">${list.slice(0, 300).map(s => { const on = mine.includes(s.key), dis = !on && mine.length >= k;
      return `<div class="lp-sp${on ? ' on' : ''}${dis ? ' dis' : ''}" data-l="${L}" data-kind="${kind}" data-k="${_lpE(s.key)}" data-max="${k}" onclick="lpToggleSpell(this)"><span class="lp-b">${s.level || 'C'}</span>${_lpE(s.name)}<small>${_lpE(s.school || '')}${s.conc ? ' · C' : ''}${s.ritual ? ' · R' : ''}</small><span class="cc-i" data-k="${_lpE(s.key)}" data-n="${_lpE(s.name)}" onclick="event.stopPropagation();openSpellDetailModal(this.dataset.k,this.dataset.n)">ⓘ</span></div>`; }).join('') || '<div class="lp-dim">No spells match.</div>'}</div>`;
}
function _lpRedraw() { Object.entries(_lpPlan().picks).forEach(([l, pk]) => { const n = LP.cache && LP.cache[l]; if (n && pk) { pk.cls = n.cls; pk.clsLv = n.lv; } }); _lpSave(); const d = document.getElementById('lp-detail'), t = d ? d.scrollTop : 0; lpRender(); const d2 = document.getElementById('lp-detail'); if (d2) d2.scrollTop = t; }
function lpSetClass(L, cls) {
  const p = _lpPlan(), pk = p.picks[L], had = pk && _lpPickLine(L);
  if (had && !confirm(`Level ${L} already has picks planned (${had}). Changing its class clears them. Go on?`)) { lpRender(); return; }
  p.classes[L] = cls; delete p.picks[L]; _lpRedraw();
}
function lpFillClass(L) { const p = _lpPlan(), cls = _lpClassAt(L); for (let l = L + 1; l <= LP_MAX; l++) { if (p.classes[l] && p.classes[l] !== cls) delete p.picks[l]; p.classes[l] = cls; } _lpRedraw(); }
function lpSetSub(cls, sub) { const p = _lpPlan(); if (sub) p.subs[cls] = sub; else delete p.subs[cls]; _lpRedraw(); }
function lpSetChoice(L, id, v) { const pk = _lpPk(L); if (v) pk.choices[id] = v; else delete pk.choices[id]; _lpRedraw(); }
function lpTogglePick(el) { const L = +el.dataset.l, id = el.dataset.d, v = el.dataset.v, k = +el.dataset.k, pk = _lpPk(L);
  const a = Array.isArray(pk.choices[id]) ? pk.choices[id] : []; const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (a.length < k) a.push(v); else return;
  if (a.length) pk.choices[id] = a; else delete pk.choices[id]; _lpRedraw(); }
function lpToggleSpell(el) { const L = +el.dataset.l, kind = el.dataset.kind, k = el.dataset.k, max = +el.dataset.max, pk = _lpPk(L);
  const a = pk[kind] = pk[kind] || []; const i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else if (a.length < max) a.push(k); else return; _lpRedraw(); }
function lpSlot(L, id, field, v) {
  const pk = _lpPk(L), d = pk.feats[id] = pk.feats[id] || {};
  if (field === 'clear') delete pk.feats[id];
  else if (field === 'choice') { pk.feats[id] = v === 'asi' ? { choice: 'asi', asi: { method: 'double', ab1: '', ab2: '' } } : { choice: 'feat', feat: '' }; }
  else if (field === 'feat') d.feat = v;
  else { d.asi = d.asi || { method: 'double' }; d.asi[field] = v; if (field === 'method' && v !== 'split') d.asi.ab2 = ''; }
  _lpRedraw();
}
// a character opened at a higher level than its plan was applied to (the DM levelled it, or another device): apply now
{ const _e = enterApp; enterApp = function () { const r = _e.apply(this, arguments); setTimeout(() => { try { lpCheckLevelUp(); } catch (e) {} }, 800); return r; }; window.enterApp = enterApp; }
Object.assign(window, { openLevelPlanner, lpClose, lpRender, lpSelect, lpLevelUp, lpSetClass, lpFillClass, lpSetSub, lpSetChoice, lpTogglePick, lpToggleSpell, lpSlot, lpInfo, lpNewAt, lpApplyLevel, lpCheckLevelUp, _lpDetail, LP });
{ const st = document.createElement('style'); st.textContent = `#lp-root{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;font-family:var(--font-ui)}
#lp-root .lp-box{width:min(1180px,100%);height:min(92vh,980px);display:flex;flex-direction:column;background:var(--bg);border:1px solid var(--border);border-radius:12px;overflow:hidden}
#lp-root .lp-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid var(--border);background:var(--bg2)}#lp-root .lp-top b{font-size:max(15px,var(--fmin,0px));color:var(--text)}
#lp-root .lp-dim{font-size:max(12px,var(--fmin,0px));color:var(--text3)}#lp-root .lp-dim a,#lp-root a{color:var(--accent);cursor:pointer;text-decoration:underline}
#lp-root .lp-body{flex:1;display:flex;min-height:0}#lp-root .lp-list{width:290px;flex:none;overflow:auto;border-right:1px solid var(--border);padding:6px}
#lp-root .lp-lv{display:flex;gap:8px;align-items:center;padding:7px 8px;border-radius:7px;cursor:pointer;border:1px solid transparent}#lp-root .lp-lv:hover{background:var(--bg2)}#lp-root .lp-lv.on{border-color:var(--accent);background:var(--bg2)}
#lp-root .lp-lv.done{opacity:.6}#lp-root .lp-n{width:24px;text-align:center;font-weight:700;color:var(--accent);font-size:max(14px,var(--fmin,0px))}#lp-root .lp-c{flex:1;min-width:0;display:flex;flex-direction:column;font-size:max(12px,var(--fmin,0px));color:var(--text)}
#lp-root .lp-line{color:var(--text3);font-size:max(11px,var(--fmin,0px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lp-root .lp-ok{color:var(--accent);font-size:max(11px,var(--fmin,0px))}#lp-root .lp-warn{min-width:18px;height:18px;border-radius:9px;background:var(--amber,#e0b341);color:#000;font-size:max(10px,var(--fmin,0px));font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 4px}
#lp-root .lp-detail{flex:1;overflow:auto;padding:14px 18px 40px;color:var(--text)}#lp-root h3{margin:0 0 10px;font-size:17px}
#lp-root .lp-sec{margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid var(--border)}#lp-root .lp-sh{font-size:max(10.5px,var(--fmin,0px));letter-spacing:calc(1px*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3);margin-bottom:7px;display:flex;gap:8px}#lp-root .lp-sh span{color:var(--accent);text-transform:none;letter-spacing:0}
#lp-root .lp-sel{max-width:420px}#lp-root .lp-feats{display:flex;flex-wrap:wrap;gap:6px}#lp-root .lp-feats span{font-size:max(12px,var(--fmin,0px));padding:3px 9px;border:1px solid var(--border);border-radius:12px;color:var(--text2)}
#lp-root .choice-pill small{color:var(--text3);font-size:max(10px,var(--fmin,0px))}#lp-root .tbtn.vt-on{border-color:var(--accent);color:var(--accent)}
#lp-root .lp-spells{max-height:340px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px}
#lp-root .lp-sp{display:flex;gap:6px;align-items:center;padding:5px 8px;border:1px solid var(--border);border-radius:6px;cursor:pointer;font-size:max(12px,var(--fmin,0px))}#lp-root .lp-sp small{color:var(--text3);font-size:max(10px,var(--fmin,0px));margin-left:auto}
#lp-root .lp-sp.on{border-color:var(--accent);background:var(--bg2)}#lp-root .lp-sp.dis{opacity:.45}#lp-root .lp-b{width:18px;height:18px;border-radius:4px;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:max(10px,var(--fmin,0px));font-weight:700;color:var(--accent);flex:none}
@media (max-width:760px){#lp-root{padding:0}#lp-root .lp-box{height:100vh;border-radius:0}#lp-root .lp-body{flex-direction:column}#lp-root .lp-list{width:auto;max-height:30vh;border-right:none;border-bottom:1px solid var(--border)}}`; document.head.appendChild(st); }
document.querySelectorAll('button[onclick="openLevelPlanModal()"]').forEach(b => { if (b.nextElementSibling?.dataset?.lp) return; const n = document.createElement('button'); n.className = b.className; n.style.cssText = b.style.cssText; n.dataset.lp = '1'; n.textContent = '🗺 Plan future levels'; n.onclick = () => openLevelPlanner(); b.insertAdjacentElement('afterend', n); });
