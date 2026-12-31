// ═══════════════════════════════════════════════════════════════════════
// WHAT A REST ENDS, AND TWO QUIET LEVEL-UP TRAPS (step 118, 28 Dec 2026)
// Long Rest: Temporary Hit Points go, and so do Mutable Form, summoned creatures, Concentration and transformations that can't last 8 hours.
// Short Rest: Mutable Form (1 or 10 minutes). The DM's rest-everyone buttons use the same data step.
// Shown when they apply: hit points not rolled yet for a level, and ability scores locked at a typed number.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const $ = id => document.getElementById(id), C = () => (typeof currentChar !== 'undefined' ? currentChar : null);
  const spell = k => SRD_SPELL_LIST.find(s => s.key === k);
  // true when the spell can't outlast 8 hours: minutes, or up to 8 hours (and no higher slot that makes it last longer)
  const short = k => { const s = spell(k), d = String(s?.duration || ''); if (/day|dispel|instant|special|perm/i.test(d)) return false; const m = /(\d+)\s*(rnds?|rounds?|min|h)/i.exec(d); return !!m && !(/^h/i.test(m[2]) && +m[1] > 8) && !/\b(24 hours|until dispelled)\b/i.test(s.descFull || s.desc || ''); };
  let ended = [];
  function endForm() { const c = C(), m = c && c._mutableForm; if (!m || !m.active) return; Object.assign(m, { active: false, tempHP: 0, dieRoll: 0, diceSpent: 0 }); ended.push('Mutable Form'); }
  { const _l = _longRestData; window._longRestData = _longRestData = function () {
      const o = _l.apply(this, arguments), c = C(); ended = []; if (!c) return o;
      c.hp_temp = 0; endForm();
      const go = (c._activeSummons || []).filter(k => SUMMON_SPELL_DEFS[k] && short(k));
      if (go.length) { c._activeSummons = c._activeSummons.filter(k => !go.includes(k)); go.forEach(k => { if (c._summonHP) delete c._summonHP[k]; ended.push(spell(k)?.name || k); }); }
      if (c._shape && !c._shape.perm) { const k = c._shape.spell; if (c._concentrating && c._concentrating.key === k) delete c._concentrating; delete c._shape; }
      if (c._shapeOthers) { c._shapeOthers = c._shapeOthers.filter(x => x.perm); if (!c._shapeOthers.length) delete c._shapeOthers; }
      return o; }; }
  { const _s = _shortRestData; window._shortRestData = _shortRestData = function () { const o = _s.apply(this, arguments); ended = []; endForm(); return o; }; }
  function redraw() {
    const c = C(), run = f => { try { f(); } catch (e) {} }, t = $('hp-temp'); if (!c) return; if (t) t.value = c.hp_temp || 0;
    run(() => refreshMutableFormMechanics()); run(() => deactivateIneligibleActiveEffects()); run(() => syncSummonSharedResistance()); run(() => updateSummonTabVisibility()); run(() => { if ($('page-summon')?.classList.contains('active')) renderSummonTab(); });
    run(() => renderActiveEffects()); run(() => recalcAll()); run(() => renderAttacksPanel()); run(() => window.shpDraw?.()); run(() => window.mRefresh?.());
  }
  ['doLongRest', 'doShortRest'].forEach(n => { const f = window[n]; if (typeof f !== 'function') return; const w = function () {
    const c = C(); if (!c || window._previewMode || (typeof isSimulacrum === 'function' && isSimulacrum())) return f.apply(this, arguments);
    if (n === 'doLongRest' && c._concentrating && short(c._concentrating.key)) { const nm = c._concentrating.name || spell(c._concentrating.key)?.name; try { clearConcentration(); } catch (e) {} if (nm) setTimeout(() => toast(`${nm} ended: you finished a Long Rest`, 'info'), 500); }
    const o = f.apply(this, arguments), L = ended; ended = []; redraw(); if (L.length) setTimeout(() => toast(`${L.join(', ')} ended`, 'info'), 700); return o; };
    window[n] = w; if (n === 'doLongRest') doLongRest = w; else doShortRest = w; });

  // ── notes that show only when they matter ──
  const note = (id, host, before, html, act, label) => { let b = $(id); if (!html) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = id; b.className = 'rst-note'; } if (b.parentElement !== host) host.insertBefore(b, before); const h = `<span>${html}</span><button type="button" class="tbtn">${label}</button>`; if (b._h !== h) { b._h = h; b.innerHTML = h; b.querySelector('button').onclick = act; } };
  function notes() {
    const c = C(); if (!c) return;
    try { const mx = $('hp-max'), row = document.querySelector('#page-main [onclick*="hp-method-modal"]')?.closest('.panel') || mx?.closest('.panel'), after = row && row.querySelector('.panel-title');
      const miss = c.hp_method === 'roll' ? Array.from({ length: Math.max(0, getLevel() - 1) }, (_, i) => i + 2).filter(l => !(parseInt((c.hpRolls || {})[l], 10) >= 1)) : [];
      if (after) note('rst-hp', row, after.nextSibling, miss.length ? `Hit points for level${miss.length > 1 ? 's' : ''} ${miss.join(', ')} not entered yet, so ${miss.length > 1 ? 'they count' : 'it counts'} as a roll of 1.` : '', () => openModal('hp-method-modal'), 'Enter roll'); } catch (e) {}
    try { const pg = $('page-feats'), hs = (c.abilityLayers || {}).hardSet || {}, L = ['str', 'dex', 'con', 'int', 'wis', 'cha'].filter(a => hs[a] != null && hs[a] !== ''), NM = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
      if (pg) note('rst-lock', pg, pg.firstChild, L.length ? `${L.length === 6 ? 'All six ability scores are' : L.map(a => NM[a]).join(', ') + (L.length > 1 ? ' are' : ' is')} locked at a typed number, so feats and ability increases won't change ${L.length > 1 ? 'them' : 'it'}. Clear the Hard Set box in Ability Scores, Setup to unlock.` : '', () => openModal('asi-modal'), 'Open Setup'); } catch (e) {}
  }
  { const _r = recalcAll; window.recalcAll = recalcAll = function () { const o = _r.apply(this, arguments); notes(); return o; }; }
  { const _p = switchPage; window.switchPage = switchPage = function () { const o = _p.apply(this, arguments); notes(); return o; }; }
  // opening another character in the same window: the last one's Concentration doesn't stay on screen
  function concShown() { const c = C(); if (!c || c._concentrating) return; ['conc-spell-name', 'sp-conc-spell-name'].forEach(i => { const e = $(i); if (e && e.textContent !== 'Clear') { e.textContent = 'Clear'; e.style.fontStyle = 'italic'; e.style.color = 'var(--text2)'; } });
    ['conc-damage-taken', 'sp-conc-damage-taken'].forEach(i => { const e = $(i); if (e) e.value = ''; }); ['conc-dc-result', 'sp-conc-dc-result'].forEach(i => { const e = $(i); if (e) e.textContent = '-'; }); try { _concSpellKey = null; } catch (e) {} }
  { const _e = enterApp; window.enterApp = enterApp = function () { concShown(); const o = _e.apply(this, arguments); concShown(); setTimeout(notes, 900); return o; }; }
  const st = document.createElement('style'); st.textContent = `.rst-note{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 12px;padding:10px 14px;border:1px solid var(--amber,var(--accent));border-radius:10px;background:var(--bg2);font:400 max(14px,var(--fmin,0px))/1.45 var(--font-ui);color:var(--text);text-transform:none;letter-spacing:normal}.rst-note span{flex:1 1 200px}`; document.head.appendChild(st);
})();
