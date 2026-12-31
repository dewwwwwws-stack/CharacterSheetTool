// ═══════════════════════════════════════════════════════════════════════
// WISH (2024 rules)
// Opening Wish's spell card adds a "Use Wish" panel:
//   - Duplicate a spell: search every spell of level 8 or lower (any class,
//     any source); picking one opens that spell's card marked "via Wish" -
//     no requirements or costly components, the spell simply takes effect
//     Immunity, Sudden Learning, Roll Redo, Reshape Reality. These cause
//     Wish stress, which the sheet tracks (c._wishStress):
//       * Strength becomes 3 for 2d4 days (until you end it)
//       * until your next Long Rest, each spell you cast deals 1d10 Necrotic
//         per spell level to you (shown as a reminder)
//       * 33% chance you can never cast Wish again
//     The dice (2d4 days, d100 for the 33%) are rolled at the table; the
//     player enters the results - the sheet never rolls.
// ═══════════════════════════════════════════════════════════════════════
const WISH_EFFECTS = [
  ['Object Creation', 'Create one nonmagical object worth up to 25,000 GP, no more than 300 feet in any dimension, in an unoccupied space you can see on the ground.'],
  ['Instant Health', 'You and up to twenty creatures you can see regain all Hit Points, and you end all effects on them listed in the Greater Restoration spell.'],
  ['Resistance', 'Up to ten creatures you can see gain permanent Resistance to one damage type you choose.'],
  ['Spell Immunity', 'Up to ten creatures you can see gain immunity to a single spell or other magical effect for 8 hours.'],
  ['Sudden Learning', 'Replace one of your feats with another feat you are eligible for (not one that is a prerequisite for your other feats or features).'],
  ['Roll Redo', 'Force a reroll of any die roll made within the last round, with Advantage or Disadvantage if you like; choose the reroll or the original.'],
  ['Reshape Reality', 'State any other wish to the DM as precisely as possible. The DM rules what happens - it may fail, partly succeed, or have unforeseen consequences.'],
];
let _wishFilter = { q: '', lv: 'all' };

function _wishHtmlEsc(s) { return String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

function renderWishPanel(body) {
  let el = document.getElementById('wish-panel');
  if (!el) { el = document.createElement('div'); el.id = 'wish-panel'; body.appendChild(el); }
  el.style.cssText = 'margin-top:14px;padding:12px;border:1px solid var(--accent);border-radius:8px;font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px))';
  const st = currentChar?._wishStress;
  const banned = st?.lostWish;
  el.innerHTML = `
    <div style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1));margin-bottom:8px;color:var(--accent)">USE WISH</div>
    ${banned ? `<div style="color:var(--red);margin-bottom:8px">Your Wish stress roll (${st.lostWishRoll}) means you can never cast Wish again. Your DM can clear this.</div>` : ''}
    <div style="display:flex;gap:6px;margin-bottom:10px">
      <button class="tbtn" id="wish-tab-dup" style="color:var(--accent);border-color:var(--accent)">Duplicate a spell</button>
      <button class="tbtn" id="wish-tab-other">Other effects</button>
    </div>
    <div id="wish-tab-body"></div>`;
  const showDup = () => {
    el.querySelector('#wish-tab-dup').style.cssText = 'color:var(--accent);border-color:var(--accent)';
    el.querySelector('#wish-tab-other').style.cssText = '';
    const tb = el.querySelector('#wish-tab-body');
    tb.innerHTML = `
      <div style="color:var(--text3);margin-bottom:8px">Any spell of level 8 or lower, from any class or source. You don't need to meet its requirements, including costly components - it simply takes effect. Duplicating a spell causes no Wish stress.</div>
      <div style="display:flex;gap:6px;margin-bottom:8px">
        <input id="wish-q" class="info-input" placeholder="Search spells..." style="flex:1" value="${_wishHtmlEsc(_wishFilter.q)}">
        <select id="wish-lv" class="info-input" style="width:auto">
          <option value="all">All levels</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(l => `<option value="${l}" ${String(_wishFilter.lv) === String(l) ? 'selected' : ''}>${l ? 'Level ' + l : 'Cantrips'}</option>`).join('')}
        </select>
      </div>
      <div id="wish-list" style="max-height:260px;overflow-y:auto;border:1px solid var(--border);border-radius:6px"></div>`;
    const draw = () => {
      const q = _wishFilter.q.trim().toLowerCase();
      const list = SRD_SPELL_LIST.filter(s => s.level <= 8 && s.key !== 'wish'
        && (_wishFilter.lv === 'all' || String(s.level) === String(_wishFilter.lv))
        && (!q || s.name.toLowerCase().includes(q) || (s.desc || '').toLowerCase().includes(q)))
        .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
      const box = tb.querySelector('#wish-list');
      box.innerHTML = list.length ? list.slice(0, 300).map(s => `
        <div class="wish-row" data-key="${s.key}" style="display:flex;gap:8px;align-items:baseline;padding:5px 8px;cursor:pointer;border-bottom:1px solid var(--border)">
          <span style="color:var(--text3);min-width:18px">${s.level || 'C'}</span>
          <span style="min-width:150px">${_wishHtmlEsc(s.name)}</span>
          <span style="color:var(--text3);font-size:max(11px,var(--fmin,0px));flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_wishHtmlEsc(s.desc || '')}</span>
        </div>`).join('') + (list.length > 300 ? `<div style="padding:6px;color:var(--text3)">${list.length - 300} more - refine the search</div>` : '')
        : '<div style="padding:8px;color:var(--text3)">No matching spells</div>';
      box.querySelectorAll('.wish-row').forEach(r => r.onclick = () => openWishDuplicate(r.dataset.key));
    };
    tb.querySelector('#wish-q').oninput = e => { _wishFilter.q = e.target.value; draw(); };
    tb.querySelector('#wish-lv').onchange = e => { _wishFilter.lv = e.target.value; draw(); };
    draw();
  };
  const showOther = () => {
    el.querySelector('#wish-tab-other').style.cssText = 'color:var(--accent);border-color:var(--accent)';
    el.querySelector('#wish-tab-dup').style.cssText = '';
    const tb = el.querySelector('#wish-tab-body');
    tb.innerHTML = `
      <div style="color:var(--amber);margin-bottom:8px">Any of these causes Wish stress: Strength 3 for 2d4 days, 1d10 Necrotic per spell level whenever you cast a spell until your next Long Rest, and a 33% chance you can never cast Wish again.</div>
      ${WISH_EFFECTS.map(([n, d], i) => `<label style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;cursor:pointer">
        <input type="radio" name="wish-eff" value="${i}" style="margin-top:2px"><span><b>${n}.</b> <span style="color:var(--text2)">${d}</span></span></label>`).join('')}
      <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
        <div style="color:var(--text2);margin-bottom:6px">Roll at the table, then enter the results:</div>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:6px">Strength stays 3 for <input id="wish-days" type="number" min="2" max="8" class="info-input" style="width:60px" placeholder="2d4"> days</label>
        <label style="display:flex;gap:8px;align-items:center">d100 roll <input id="wish-d100" type="number" min="1" max="100" class="info-input" style="width:70px" placeholder="d100"> <span style="color:var(--text3)">(33 or lower: you can never cast Wish again)</span></label>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="tbtn" id="wish-apply" style="color:var(--accent);border-color:var(--accent)" disabled>Make this wish (apply Wish stress)</button></div>`;
    const ready = () => {
      const days = parseInt(tb.querySelector('#wish-days').value, 10), d100 = parseInt(tb.querySelector('#wish-d100').value, 10);
      tb.querySelector('#wish-apply').disabled = !(tb.querySelector('input[name=wish-eff]:checked') && days >= 2 && days <= 8 && d100 >= 1 && d100 <= 100);
    };
    tb.querySelectorAll('input[name=wish-eff]').forEach(r => r.onchange = ready);
    tb.querySelector('#wish-days').oninput = ready; tb.querySelector('#wish-d100').oninput = ready;
    tb.querySelector('#wish-apply').onclick = () => {
      const i = +tb.querySelector('input[name=wish-eff]:checked').value;
      applyWishStress(WISH_EFFECTS[i][0], parseInt(tb.querySelector('#wish-days').value, 10), parseInt(tb.querySelector('#wish-d100').value, 10));
      renderWishPanel(body);
    };
  };
  el.querySelector('#wish-tab-dup').onclick = showDup;
  el.querySelector('#wish-tab-other').onclick = showOther;
  showDup();
}

// open the chosen spell's card, marked as cast through Wish
function openWishDuplicate(key) {
  const sp = SRD_SPELL_LIST.find(s => s.key === key); if (!sp) return;
  window._wishDuplicating = key;
  openSpellDetailModal(key, sp.name);
}
window.openWishDuplicate = openWishDuplicate;

function _wishMarkDuplicate(body, key) {
  const sp = SRD_SPELL_LIST.find(s => s.key === key);
  const old = document.getElementById('wish-dup-note'); if (old) old.remove();
  const n = document.createElement('div'); n.id = 'wish-dup-note';
  n.style.cssText = 'margin-bottom:12px;padding:8px 10px;border:1px solid var(--accent);border-radius:8px;font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));line-height:1.5';
  n.innerHTML = `<b style="color:var(--accent);letter-spacing:calc(1px*var(--track,1))">VIA WISH</b> - duplicating ${_wishHtmlEsc(sp?.name)} with your 9th-level Wish. You don't need to meet any of its requirements, including costly components: the spell simply takes effect. No Wish stress.
    <div style="margin-top:6px"><a href="#" id="wish-back" style="color:var(--accent)">\u2190 Back to Wish</a></div>`;
  body.insertBefore(n, body.firstChild);
  n.querySelector('#wish-back').onclick = e => { e.preventDefault(); window._wishDuplicating = null; openSpellDetailModal('wish', 'Wish'); };
}

// ── Wish stress ────────────────────────────────────────────────────────
function applyWishStress(effectName, days, d100) {     // both rolled at the table
  if (!currentChar) return;
  const lost = d100 <= 33;
  currentChar._wishStress = { effect: effectName, at: new Date().toISOString(), strDays: days, strActive: true,
    necroticUntilLongRest: true, lostWish: lost || !!currentChar._wishStress?.lostWish, lostWishRoll: lost ? d100 : (currentChar._wishStress?.lostWishRoll || d100) };
  try { computeAbilities(); recalcAll && recalcAll(); } catch (e) {}
  try { if (typeof populateMainSheet === 'function') populateMainSheet(); } catch (e) {}
  debouncedSave();
  renderWishStressBanner();
  toast(`Wish (${effectName}): Strength 3 for ${days} days.${lost ? ' You can never cast Wish again.' : ''}`, lost ? 'error' : 'warn');
}

function endWishStrength() {
  if (!currentChar?._wishStress) return;
  currentChar._wishStress.strActive = false;
  _wishCleanup();
  try { computeAbilities(); recalcAll && recalcAll(); populateMainSheet(); } catch (e) {}
  debouncedSave(); renderWishStressBanner();
}
window.endWishStrength = endWishStrength;
function clearWishBan() {
  if (!currentChar?._wishStress) return;
  currentChar._wishStress.lostWish = false; _wishCleanup(); debouncedSave(); renderWishStressBanner();
}
window.clearWishBan = clearWishBan;
function _wishCleanup() {
  const s = currentChar?._wishStress;
  if (s && !s.strActive && !s.necroticUntilLongRest && !s.lostWish) delete currentChar._wishStress;
}

function renderWishStressBanner() {
  ['page-main', 'page-spells'].forEach(pid => {
    const page = document.getElementById(pid); if (!page) return;
    const old = page.querySelector('.wish-stress-banner'); if (old) old.remove();
    const s = currentChar?._wishStress; if (!s) return;
    const lines = [];
    if (s.strActive) lines.push(`Strength is 3 for ${s.strDays} days (2d4) - 2 days fewer for each day spent resting with only light activity. <a href="#" onclick="endWishStrength();return false" style="color:var(--accent)">Recovered</a>`);
    if (s.necroticUntilLongRest) lines.push('Until your next Long Rest, each spell you cast deals <b>1d10 Necrotic damage per spell level</b> to you. It can\'t be reduced or prevented.');
    if (s.lostWish) lines.push(`You can never cast Wish again (d100 roll ${s.lostWishRoll} \u2264 33).${isDM ? ' <a href="#" onclick="clearWishBan();return false" style="color:var(--accent)">Clear (DM)</a>' : ''}`);
    if (!lines.length) return;
    const b = document.createElement('div'); b.className = 'wish-stress-banner';
    b.style.cssText = 'margin:0 0 10px;padding:8px 12px;border:1px solid var(--red);border-radius:8px;font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));line-height:1.6';
    b.innerHTML = `<b style="color:var(--red);letter-spacing:calc(1px*var(--track,1))">WISH STRESS</b> (${_wishHtmlEsc(s.effect)})<br>` + lines.join('<br>');
    page.insertBefore(b, page.firstChild);
  });
}
window.renderWishStressBanner = renderWishStressBanner;

// ── hooks ──────────────────────────────────────────────────────────────
(function () {
  const wrap = (name, before, after) => {
    const orig = window[name]; if (typeof orig !== 'function') return;
    window[name] = function () {
      if (before && before.apply(this, arguments) === false) return;
      const r = orig.apply(this, arguments);
      if (after) after.apply(this, arguments);
      return r;
    };
  };
  // Strength 3 while the stress lasts
  const origHS = window.getAbilityHardSet;
  window.getAbilityHardSet = function (ab) {
    if (ab === 'str' && currentChar?._wishStress?.strActive) return 3;
    return origHS.apply(this, arguments);
  };
  // spell cards: Wish gets the panel, duplicated spells get the "via Wish" note
  wrap('openSpellDetailModal', null, (key) => {
    const body = document.getElementById('spell-detail-body'); if (!body) return;
    const p = document.getElementById('wish-panel'); if (p) p.remove();
    const n = document.getElementById('wish-dup-note'); if (n) n.remove();
    if (key === 'wish') { window._wishDuplicating = null; renderWishPanel(body); }
    else if (window._wishDuplicating === key) _wishMarkDuplicate(body, key);
    else window._wishDuplicating = null;
  });
  // a Long Rest ends the necrotic-on-cast part of the stress
  wrap('doLongRest', null, () => {
    if (typeof isSimulacrum === 'function' && isSimulacrum()) return;      // it couldn't rest
    if (currentChar?._wishStress?.necroticUntilLongRest) { currentChar._wishStress.necroticUntilLongRest = false; _wishCleanup(); debouncedSave(); }
    renderWishStressBanner();
  });
  wrap('enterApp', null, () => { try { renderWishStressBanner(); } catch (e) {} });
  wrap('switchPage', null, () => { try { renderWishStressBanner(); } catch (e) {} });
})();
