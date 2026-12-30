// ═══════════════════════════════════════════════════════════════════════
// THE PLAN STAYS A PLAN (step 125, 29 Dec 2026)
// 1. Going back down a level takes back what that level's plan put on the sheet (spells, class choices), and a feat whose slot
//    is gone no longer counts: it is set aside in _parkedFeats, with its options, and returns with the level.
// 2. While a level is open in the planner the sheet works on a copy: that copy is never sent to the character's other open sheets.
// 3. A change that arrives meanwhile (another device, the DM, Atlas) waits and is put on the real character when the copy closes.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (typeof LP === 'undefined' || typeof lpCheckLevelUp !== 'function') return;
  ['_parkedFeats'].forEach(k => LP_SKIP.add(k));
  const J = JSON.stringify, cl = x => x === undefined ? undefined : JSON.parse(J(x)), at = (o, p) => p.reduce((a, k) => a == null ? undefined : a[k], o), lc = s => String(s || '').toLowerCase().trim();

  // ── 1a. feats in slots the character no longer has ──
  const clsOf = id => { const m = /^asi_(.+)_(\d+)$/.exec(id); return m && { cls: m[1], lv: +m[2] }; };
  // only class-level slots of classes the sheet knows; anything else is left alone
  const gone = id => { const s = clsOf(id); if (!s || !(CLASS_ASI_LEVELS[s.cls] || []).includes(s.lv)) return false; const e = (currentChar.classes || []).find(x => lc(x.class) === s.cls); return ((e && e.levels) || []).length < s.lv; };
  function reskill() { Object.values(currentChar.featSlots || {}).forEach(d => { const f = d && d.featDetail; if (!f) return; const key = n => (SKILLS.find(s => s.name === n) || {}).key, P = currentChar.skill_profs || {}, X = currentChar.skill_expert || {};
    [...(f.skills || []), f.skillProf, f.skillExpert, f.skillExpertAny].forEach(n => { const k = key(n); if (k) P[k] = true; }); [f.skillExpert, f.skillExpertAny].forEach(n => { const k = key(n); if (k) X[k] = true; }); if (f.saveProf && currentChar.save_profs) currentChar.save_profs[f.saveProf] = true; });
    (currentChar._classSaves || []).forEach(s => { if (currentChar.save_profs) currentChar.save_profs[s] = true; });
    ['_classSkills', '_bgSkills', '_skilledSkills', '_raceSkills'].forEach(l => (currentChar[l] || []).forEach(n => { const s = SKILLS.find(x => x.name === n || x.key === n); if (s && currentChar.skill_profs) currentChar.skill_profs[s.key] = true; })); }
  // what the plan says about a slot: undefined when it says nothing
  function planned(id) { const p = currentChar.futurePlan; if (!p) return undefined; let r; Object.values(p.picks || {}).forEach(k => { if (k && k.feats && k.feats[id] && k.feats[id].choice) r = k.feats[id].feat || 'asi'; });
    Object.values(p.patches || {}).forEach(a => (a || []).forEach(e => { if (e.p[0] !== 'featSlots' || e.p[1] !== id) return; if (e.p.length === 2) r = e.set ? e.set.feat || e.set.choice : undefined; else if (e.p[2] === 'feat') r = e.set; })); return r; }
  function sortFeats() {
    const c = currentChar, F = c && c.featSlots; if (!c || !Array.isArray(c.classes) || !c.classes.some(e => e.class && (e.levels || []).length)) return false; let hit = false;
    Object.keys(F || {}).forEach(id => { if (!F[id] || !F[id].choice || !gone(id)) return; const S = c.spells || {}, d = F[id];
      const keep = { d: cl(d), s: cl((S.featSpells || {})[id]), n: cl((S.featSpellNames || {})[id]) };
      try { if (d.featDetail) removeFeatDetailEffects(id); } catch (e) {}
      delete F[id]; if (S.featSpells) delete S.featSpells[id]; if (S.featSpellNames) delete S.featSpellNames[id]; (c._parkedFeats = c._parkedFeats || {})[id] = keep; hit = true; reskill(); });
    Object.keys(c._parkedFeats || {}).forEach(id => { if (gone(id)) return; const k = c._parkedFeats[id]; delete c._parkedFeats[id]; hit = true; const w = planned(id), was = k.d.feat || k.d.choice;
      if ((F && F[id] && F[id].choice) || (w !== undefined && w !== was)) return;          // a different pick is planned by now: the plan's is used
      (c.featSlots = c.featSlots || {})[id] = k.d; const S = c.spells = c.spells || {}; if (k.s) (S.featSpells = S.featSpells || {})[id] = k.s; if (k.n) (S.featSpellNames = S.featSpellNames || {})[id] = k.n;
      try { if (k.d.featDetail) applyFeatDetailEffects(id, k.d.feat, k.d.featDetail); } catch (e) {} });
    if (c._parkedFeats && !Object.keys(c._parkedFeats).length) delete c._parkedFeats;
    if (hit) { try { applyFeatSlotASIs(); } catch (e) {} try { rebuildFeatDetailAbilityLayer(); } catch (e) {} }
    return hit;
  }

  // ── 1b. what a level's plan added, noted when it is applied and taken back with the level ──
  { const _a = lpApplyLevel; lpApplyLevel = function (L) {
      if (LP.sb || !currentChar) return _a.apply(this, arguments);
      const before = cl(currentChar), r = _a.apply(this, arguments);
      try { const ops = _lpDiffChar(before, currentChar).filter(e => e.p[0] !== 'featSlots' && e.p[0] !== 'futurePlan').map(e => e.arr ? { p: e.p, arr: 1, add: e.add.map(_lpK), back: (at(before, e.p) || []).filter(x => e.rem.includes(_lpK(x))) } : { p: e.p, set: e.set, del: e.del, was: e.was }); const p = _lpPlan(); (p.given = p.given || {})[L] = ops; } catch (e) { console.warn('[level plan] note', e); }
      return r; }; window.lpApplyLevel = lpApplyLevel; }
  // plans applied before this was noted: worked out from the plan itself
  function guess(p, l) {
    const out = [], K = k => 'k:' + k, pk = p.picks[l]; (p.patches && p.patches[l] || []).forEach(e => { if (e.arr && e.p[0] !== 'featSlots') out.push({ p: e.p, arr: 1, add: (e.add || []).map(_lpK), back: [] }); });
    if (pk) { const s = [...(pk.cantrips || []), ...(pk.spells || [])]; if (s.length) out.push({ p: ['spells', 'known'], arr: 1, add: s.map(K), back: [] }, { p: ['spells', 'prepared'], arr: 1, add: s.map(k => J(k)), back: [] }); if ((pk.book || []).length) out.push({ p: ['spells', 'spellbook'], arr: 1, add: pk.book.map(K), back: [] });
      Object.entries(pk.choices || {}).forEach(([id, v]) => out.push(Array.isArray(v) ? { p: ['class_choices', id], arr: 1, add: v.map(_lpK), back: [] } : { p: ['class_choices', id], set: v })); }
    return out;
  }
  function undo(l) {
    const c = currentChar, p = c.futurePlan, ops = (p.given && p.given[l]) || guess(p, l);
    ops.forEach(e => { const o = at(c, e.p.slice(0, -1)), k = e.p[e.p.length - 1]; if (!o || typeof o !== 'object') return;
      if (e.arr) { if (!Array.isArray(o[k])) return; o[k] = o[k].filter(x => !e.add.includes(_lpK(x))); (e.back || []).forEach(x => { if (!o[k].some(y => _lpK(y) === _lpK(x))) o[k].push(cl(x)); }); return; }
      if (e.del ? o[k] === undefined : J(o[k]) === J(e.set)) { if (e.was === undefined) delete o[k]; else o[k] = cl(e.was); } });       // changed since by the player: theirs stays
    if (p.given) delete p.given[l]; if (p.done) delete p.done[l];
  }
  { const _c = lpCheckLevelUp; let busy = false; lpCheckLevelUp = function () {
      const c = currentChar; if (!c || LP.sb || LP.applying || busy || window._previewMode) return _c.apply(this, arguments);
      busy = true; let back = [], moved = false;
      try { const p = c.futurePlan;
        if (p && p.done) { p.picks = p.picks || {}; Object.keys(p.done).map(Number).sort((a, b) => b - a).forEach(l => { const m = (p.picks[l] && p.picks[l].cls && p.picks[l]) || (p.meta || {})[l]; if (!p.done[l] || !m || !m.cls || !m.clsLv || _lpRealClsLv(m.cls) >= m.clsLv) return; back.push(l); undo(l); }); }
        moved = sortFeats();
      } catch (e) { console.warn('[level plan] back', e); } finally { busy = false; }
      const r = _c.apply(this, arguments);
      if (back.length || moved) { ['applyChoiceEffects', 'recalcAll', 'renderAbilityBlock', 'renderKnownSpells', 'renderSpellStats', 'renderFeatSlotsPanel', 'renderClassChoices', 'populateFeaturesTab'].forEach(f => { try { window[f] && window[f](); } catch (e) {} });
        if (back.length) toast(`Level ${back.sort((a, b) => a - b).join(', ')} is a plan again. What it added has been taken off the sheet.`, 'ok'); try { debouncedSave(); } catch (e) {} }
      return r; }; window.lpCheckLevelUp = lpCheckLevelUp; }
  // older plans: their spells are named in the list too
  { const _l = _lpPickLine; _lpPickLine = function (L) { const t = _l.apply(this, arguments), pk = _lpPlan().picks[L], have = t ? t.split(' · ') : [], more = pk ? [...(pk.cantrips || []), ...(pk.spells || []), ...(pk.book || [])].map(k => (SRD_SPELL_LIST.find(s => s.key === k) || {}).name || k).filter(n => !have.includes(n)) : []; return have.concat(more).join(' · '); }; window._lpPickLine = _lpPickLine; }
  // a planned feat put on a slot that has nothing in it yet still says it is a feat
  { const _p = _lpPatch; _lpPatch = function (obj, patch) { const r = _p.apply(this, arguments); (patch || []).forEach(e => { if (e.p[0] !== 'featSlots' || e.p.length < 3) return; const s = obj.featSlots && obj.featSlots[e.p[1]]; if (s && !s.choice) { if (s.feat) s.choice = 'feat'; else if (s.asi) s.choice = 'asi'; else delete obj.featSlots[e.p[1]]; } }); return r; }; }

  // ── 2 and 3. the planner's copy and the outside world ──
  const wait = LP.wait = [];
  const hold = (name, why) => { const f = window[name]; if (typeof f !== 'function') return; const g = function () { if (LP.sb) { wait.push([why, [...arguments]]); return; } return f.apply(this, arguments); }; window[name] = g; return g; };
  { const g = hold('handleRemoteCharUpdate', 'file'); if (g) handleRemoteCharUpdate = g; }
  hold('_liveApply', 'live');
  { const _e = lpSandboxExit; lpSandboxExit = function (quick) { const r = _e.apply(this, arguments); if (!LP.sb && !quick && wait.length) { const w = wait.splice(0), id = currentChar && currentChar.id;
      setTimeout(() => { if (!currentChar || currentChar.id !== id || LP.sb) return; 
        const told = w.filter(x => x[0] === 'file' && x[1][1]).pop(); if (w.some(x => x[0] !== 'atlas')) handleRemoteCharUpdate('full', told ? told[1][1] : null); }, 0); } return r; }; window.lpSandboxExit = lpSandboxExit; }
})();
