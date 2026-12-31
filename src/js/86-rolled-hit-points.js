// ═══════════════════════════════════════════════════════════════════════
// ROLLED HIT POINTS IN THE LEVEL PLAN (step 127, 29 Dec 2026)
// sheet's dice, type what was rolled at the table, or take the average. Levels still without a roll are marked in the list.
// A level gained, or a roll entered, raises current HP by the same amount as the maximum.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (typeof lpLevelUp !== 'function' || typeof _lpReached !== 'function') return;
  const E = _lpE, rolls = c => c && c.hp_method === 'roll', val = (c, L) => { const n = parseInt((c.hpRolls || {})[L], 10); return n >= 1 ? n : 0; }, dieAt = L => getHitDieForClass(_lpClassAt(L));
  const sim = () => window._previewMode || (typeof isSimulacrum === 'function' && isSimulacrum());
  const canRoll = () => typeof window.diceRoll === 'function' && ((currentChar.prefs || {}).diceOn !== 'off');
  let rolling = null;      // { id, L } while the dice are in the air

  // the maximum as it is worked out now, with current HP moved by the same amount (someone at 0 stays at 0)
  function refit(was) {
    const c = currentChar; if (!c || !c.hp_method || c.hp_method === 'manual') return; const max = calcHPMax(c.hp_method), cur = parseInt(c.hp_current, 10) || 0;
    c.hp_max = max; if (cur > 0) c.hp_current = Math.max(1, Math.min(Math.max(max, cur), cur + max - was)); const a = document.getElementById('hp-max'), b = document.getElementById('hp-current'); if (a) a.value = max; if (b) b.value = c.hp_current;
    try { clampCurrentHP(); } catch (e) {} try { recalcAll(); } catch (e) {} try { debouncedSave(); } catch (e) {}
  }
  window.lpSetHP = function (L, v) {
    const c = currentChar; if (!c || LP.sb || sim() || L < 2 || L > getLevel()) return; const n = parseInt(v, 10), die = dieAt(L), was = parseInt(c.hp_max, 10) || 0;
    if (String(v).trim() !== '' && !(n >= 1 && n <= die)) { toast(`A d${die} gives 1 to ${die}.`, 'warn'); lpRender(); return; }
    c.hpRolls = c.hpRolls || {}; if (n >= 1) c.hpRolls[L] = n; else delete c.hpRolls[L];
    refit(was); lpRender();
  };
  window.lpRollHP = function (L) {
    const c = currentChar; if (!c || rolling || LP.sb || sim() || val(c, L)) return; const die = dieAt(L), r = window.diceRoll('1d' + die, { label: `Hit points, level ${L}`, kind: 'other' }); if (!r) return;
    rolling = { id: c.id, L }; lpRender(); const t0 = Date.now();
    (function wait() { if (r.pending && Date.now() - t0 < 9000) { setTimeout(wait, 80); return; } rolling = null; if (currentChar && (LP.sb ? LP.sb.real : currentChar).id === c.id) { if (LP.sb) lpSandboxExit(); lpSetHP(L, r.total); } })();
  };
  function box(L) {
    const c = currentChar, v = val(c, L), die = dieAt(L), con = abilityMod(getAbilities().con), avg = Math.floor(die / 2) + 1, s = con < 0 ? `- ${-con}` : `+ ${con}`, air = rolling && rolling.id === c.id && rolling.L === L;
    const typed = `<label class="lp-hpl">${v ? 'You rolled' : 'or type your roll'} <input class="info-input lp-hpi" type="number" inputmode="numeric" min="1" max="${die}" value="${v || ''}" placeholder="1 to ${die}" ${air ? 'disabled' : ''} onchange="lpSetHP(${L},this.value)"></label>`;
    if (v) return `<section class="lp-sec lp-hp"><div class="lp-sh"><b>Hit points</b></div><div class="lp-row">${typed}<span class="lp-dim">on a d${die}, ${s} from Constitution = <b class="lp-hpt">${v + con} HP</b>. Maximum now ${E(c.hp_max)}.</span></div></section>`;
    return `<section class="lp-sec lp-hp todo"><div class="lp-hph"><b>Roll your hit points for level ${L}</b><span class="lp-dim">1d${die} ${s} from Constitution. It counts as a 1 until you do.</span></div>
      <div class="lp-row">${canRoll() ? `<button type="button" class="vt-give lp-hpb" ${air ? 'disabled' : ''} onclick="lpRollHP(${L})">${air ? 'Rolling…' : 'Roll d' + die}</button>` : ''}${typed}<button type="button" class="tbtn" ${air ? 'disabled' : ''} onclick="lpSetHP(${L},${avg})">Take the average, ${avg}</button></div></section>`;
  }
  { const _r = _lpReached; _lpReached = function (L) { const h = _r.apply(this, arguments); if (L < 2 || !rolls(currentChar) || sim()) return h; const b = box(L), i = h.indexOf('<div class="lp-todo'); return i < 0 ? b + h : h.slice(0, i) + b + h.slice(i); }; window._lpReached = _lpReached; }
  { const _r = lpRender; lpRender = function () { const x = _r.apply(this, arguments), root = document.getElementById('lp-root'); if (!root) return x;
      _lpWithReal(() => { if (!rolls(currentChar) || sim()) return; const cur = getLevel(); root.querySelectorAll('.lp-lv').forEach((e, i) => { const L = i + 1, b = e.lastElementChild; if (L >= 2 && L <= cur && !val(currentChar, L) && b && b.classList.contains('lp-ok')) { b.className = 'lp-warn'; b.textContent = 'HP'; b.title = 'Hit points not rolled yet'; } }); }); return x; }; window.lpRender = lpRender; }
  { const _u = lpLevelUp; lpLevelUp = function () {
      const c0 = _lpReal(), L0 = _lpWithReal(getLevel), was = parseInt(c0.hp_max, 10) || 0, r = _u.apply(this, arguments), L = _lpWithReal(getLevel);
      if (L > L0 && !sim() && _lpReal() === c0) { if (LP.sb) lpSandboxExit(); refit(was); if (rolls(currentChar) && !val(currentChar, L) && document.getElementById('lp-root')) { LP.sel = L; const d = document.getElementById('lp-detail'); lpRender(); if (d) { const n = document.getElementById('lp-detail'); if (n) n.scrollTop = 0; } } else if (document.getElementById('lp-root')) lpRender(); }
      return r; }; window.lpLevelUp = lpLevelUp; }
  // the note on the main sheet opens the same place
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#rst-hp button'); if (!b || !rolls(currentChar) || sim()) return; const L = Array.from({ length: getLevel() }, (_, i) => i + 1).find(l => l > 1 && !val(currentChar, l)); if (!L) return; e.preventDefault(); e.stopPropagation(); openLevelPlanner(L); }, true);

  const st = document.createElement('style'), R = '#lp-root'; st.textContent = `${R} .lp-hp.todo{border:1px solid var(--accent);border-radius:10px;background:var(--accent-bg);padding:13px 15px}${R} .lp-hph{display:flex;flex-direction:column;gap:2px;margin-bottom:10px}${R} .lp-hph b{font-size:16px;font-weight:600;color:var(--text-hi,var(--text))}${R} .lp-hp .lp-dim{color:var(--text2)}
${R} .lp-hpl{display:inline-flex;align-items:center;gap:8px;font-size:max(14px,var(--fmin,0px));color:var(--text2)}${R} .lp-hpi{width:84px;min-height:36px;font-size:max(15px,var(--fmin,0px));text-align:center}${R} .lp-hpb{flex:none;min-height:38px;padding:6px 20px;font-size:max(14px,var(--fmin,0px))}${R} .lp-hpb:disabled{opacity:.6}${R} .lp-hpt{color:var(--text-hi,var(--text))}
@media (max-width:760px){${R} .lp-hpi{font-size:16px;min-height:44px}${R} .lp-hpb,${R} .lp-hp .tbtn{min-height:44px}}`; document.head.appendChild(st);
})();
