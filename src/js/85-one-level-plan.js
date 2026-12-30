// ═══════════════════════════════════════════════════════════════════════
// ONE LEVEL PLAN (step 126, 29 Dec 2026)
// The planner is the only Level Plan: levels already taken can have their class changed there too (what the old Level Plan window
// was for), later levels are planned. The old window is kept for Quick Start alone, which fills it in for a character with no levels yet.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (typeof openLevelPlanner !== 'function' || typeof _lpReached !== 'function') return;
  const E = _lpE, lc = s => String(s || '').toLowerCase(), quick = () => typeof _qsActive !== 'undefined' && _qsActive;
  { const _o = openLevelPlanModal; openLevelPlanModal = function () {
      if (quick()) return _o.apply(this, arguments);
      if (typeof _simBlocked === 'function' && _simBlocked('gain levels')) return;
      try { migrateToMulticlass(); } catch (e) {} openLevelPlanner(); };
    window.openLevelPlanModal = window.openLevelPlan = openLevelPlanModal; }
  document.querySelectorAll('button[data-lp]').forEach(b => { if (/Plan future levels/.test(b.textContent)) b.remove(); });

  { const _r = _lpReached; _lpReached = function (L) {
      const h = _r.apply(this, arguments), cls = _lpClassAt(L); if (window._previewMode) return h;
      const keys = (typeof vaultClassKeys === 'function' ? vaultClassKeys(cls) : Object.keys(SRD_CLASSES)).slice().sort((a, b) => _lpClsName(a).localeCompare(_lpClsName(b)));
      const o = keys.map(k => { let no = ''; if (L > 1 && k !== cls) { try { const q = meetsMulticlassReq(k); if (!q.ok) no = q.reason; } catch (e) {} } return `<option value="${E(k)}"${k === cls ? ' selected' : ''}${no ? ' disabled' : ''}>${E(_lpClsName(k))}${no ? ' (' + E(no) + ')' : ''}</option>`; }).join('');
      return h + `<details class="lp-sec lp-fold" data-k="class"${LP.openF && LP.openF.has('class') ? ' open' : ''}><summary class="lp-sh"><b>Class for this level</b><span class="lp-dim">${E(_lpClsName(cls))}. Change it if it was taken in another class</span></summary>
        <div class="lp-row"><select class="info-input lp-sel" aria-label="Class for this level" onchange="lpTakeClass(${L},this.value)">${o}</select></div><div class="lp-dim lp-pad">You already have this level, so this changes your character straight away.${L === 1 ? ' Level 1 is your starting class.' : ''}</div></details>`; }; window._lpReached = _lpReached; }

  // the class of a level already taken
  window.lpTakeClass = function (L, cls) {
    lpSandboxExit(); const c = currentChar, cur = getLevel(), was = _lpClassAt(L); if (!c || L > cur || !cls || cls === was) { lpRender(); return; }
    const n = l => Array.from({ length: cur }, (_, i) => _lpClassAt(i + 1)).filter(x => x === l).length;
    if (!confirm(`Change level ${L} from ${_lpClsName(was)} to ${_lpClsName(cls)}?\n\nYour character changes now: ${_lpClsName(was)} ${n(was)} becomes ${n(was) - 1 ? _lpClsName(was) + ' ' + (n(was) - 1) : 'no ' + _lpClsName(was) + ' levels'}, and ${_lpClsName(cls)} becomes ${n(cls) + 1}.`)) { lpRender(); return; }
    const own = k => ((c.classes || []).find(e => lc(e.class) === k) || {}).class || k, d = {};
    for (let l = 1; l <= cur; l++) d[l] = own(l === L ? cls : _lpClassAt(l));
    _levelPlanDraft = d; applyLevelPlan(); if (document.getElementById('lp-root')) lpRender();
  };
  { const _r = lpRender; lpRender = function () { const x = _r.apply(this, arguments), t = document.querySelector('#lp-root .lp-top > .lp-dim'); if (t) t.textContent = `Level ${_lpWithReal(getLevel)} now. Later levels are a plan, added to your sheet when you reach them.`; return x; }; window.lpRender = lpRender; }
})();
