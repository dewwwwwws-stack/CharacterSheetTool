// ═══════════════════════════════════════════════════════════════════════
// STAT ROLLER (step 81, 7 Dec 2026)
// Ability Score Setup > 4d6 Drop Lowest (also what Quick Start's Ability Scores step opens) can now roll as well
// under a slot rolls just that one, and each slot shows its dice with the dropped one struck out. A typed total
// still works and replaces the roll in that slot. The six results are saved on the character
// (currentChar.statRolls), so closing the window or reloading the sheet brings back the same rolls, not new ones.
// ═══════════════════════════════════════════════════════════════════════
function _srD6() { const a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] % 6) + 1; }
function _srRoll() {   // 4d6, drop the lowest
  const dice = [_srD6(), _srD6(), _srD6(), _srD6()];
  const lo = dice.indexOf(Math.min(...dice));
  return { dice, dropped: lo, total: dice.reduce((t, d, i) => i === lo ? t : t + d, 0), rolled: true };
}
// the six slots as saved on the character (null where nothing is in a slot yet)
function _srSaved() { const r = currentChar && currentChar.statRolls; return Array.isArray(r) ? [...Array(6)].map((_, i) => r[i] || null) : [...Array(6)].fill(null); }
function _srKeep(slots) {
  _asiRolls = slots.map(r => r || { dice: [], dropped: null, total: null });
  if (currentChar) { currentChar.statRolls = slots.map(r => r ? { dice: r.dice || [], dropped: r.dropped ?? null, total: r.total, rolled: !!r.rolled } : null);
    try { if (typeof debouncedSave === 'function' && !window._previewMode) debouncedSave(); } catch (e) {} }
  for (const ab of ABILITIES) _asiAssign[ab] = null;   // the pool changed - assign again
  renderASIRollDisplay(); renderASIAssignment(); renderASISummary();
}
function asiRollAll() {
  const have = _srSaved().some(r => r && r.total !== null);
  if (have && !confirm('Roll all six again? The scores in the slots now are replaced.')) return;
  _srKeep([...Array(6)].map(() => _srRoll()));
}
function asiRollSlot(i) {
  const s = _srSaved();
  if (s[i] && s[i].total !== null && !confirm(`Roll slot ${i + 1} again? Its ${s[i].total} is replaced.`)) return;
  s[i] = _srRoll(); _srKeep(s);
}
function asiClearRolls() {
  if (_srSaved().some(r => r && r.total !== null) && !confirm('Clear all six slots?')) return;
  _srKeep([...Array(6)].fill(null));
}

ASI_MODES['4d6'].desc = 'Roll 4d6 and drop the lowest die for each of the six slots, here or at the table (type those totals in), then assign the slots to abilities.';

// switching to 4d6 (or opening it from Quick Start) brings back the saved slots instead of starting empty
rollASI4d6 = function () {
  _asiRolls = _srSaved().map(r => r || { dice: [], dropped: null, total: null });
  _asiAssign = {}; for (const ab of ABILITIES) _asiAssign[ab] = null;
  renderASIRollDisplay(); renderASIAssignment(); renderASISummary();
};

renderASIRollDisplay = function () {
  const disp = document.getElementById('asi-roll-display');
  const note = document.getElementById('asi-roll-note');
  if (!disp) return;
  const slots = [...Array(6)].map((_, i) => _asiRolls[i] && _asiRolls[i].total !== null && _asiRolls[i].total !== undefined ? _asiRolls[i] : null);
  disp.innerHTML = `<div class="sr-bar"><button class="btn-primary sr-all" type="button" onclick="asiRollAll()">🎲 Roll all (4d6, drop lowest)</button>
    <span class="sr-hint">or type in totals rolled at the table</span></div>` +
    `<div class="sr-slots">${slots.map((r, i) => {
      const dice = r && r.dice && r.dice.length ? r.dice.map((d, k) => `<span class="${k === r.dropped ? 'sr-drop' : ''}">${d}</span>`).join('') : '';
      return `<div class="sr-slot${r ? ' sr-has' : ''}">
        <input class="info-input sr-in" type="number" min="3" max="18" value="${r ? r.total : ''}" placeholder="#${i + 1}" data-slot="${i}" title="Slot ${i + 1}"/>
        <div class="sr-dice" title="${r && r.dice && r.dice.length ? 'Dice rolled, lowest dropped' : ''}">${dice || '&nbsp;'}</div>
        <button class="tbtn sr-one" type="button" onclick="asiRollSlot(${i})" title="Roll this slot">🎲</button>
      </div>`; }).join('')}</div>`;
  disp.querySelectorAll('.sr-in').forEach(inp => inp.addEventListener('change', () => {
    const i = +inp.dataset.slot, n = parseInt(inp.value, 10), s = _srSaved();
    if (inp.value === '') s[i] = null;
    else if (n >= 3 && n <= 18) s[i] = { dice: [], dropped: null, total: n, rolled: false };
    else { toast('A 4d6-drop-lowest total is between 3 and 18', 'warn'); inp.value = s[i] ? s[i].total : ''; return; }
    _srKeep(s);
  }));
  if (note) {
    const got = slots.filter(Boolean), t = got.reduce((x, r) => x + r.total, 0);
    note.textContent = got.length ? `${got.length}/6 slots  ·  Total: ${t}  ·  Average: ${(t / got.length).toFixed(1)}  ·  Saved on this character` : 'Roll here, or roll 4d6 six times at the table (dropping the lowest die) and type each total in.';
  }
};

{ // the Clear button in the window
  const b = document.querySelector('#asi-roll-results button[onclick="rollASI4d6()"]');
  if (b) b.setAttribute('onclick', 'asiClearRolls()');
  const st = document.createElement('style');
  st.textContent = `#asi-roll-display{display:block!important}
.sr-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.sr-all{font-size:12px;padding:7px 14px}
.sr-hint{font-family:var(--font-ui);font-size:10px;color:var(--text3);letter-spacing:.4px}
.sr-slots{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.sr-slot{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;border:1px solid var(--border);border-radius:8px;background:var(--bg2)}
.sr-slot.sr-has{border-color:var(--accent)}
.sr-in{width:58px;text-align:center;font-size:18px;font-weight:700}
.sr-dice{display:flex;gap:4px;font-family:var(--font-ui);font-size:11px;color:var(--text2);min-height:15px}
.sr-dice .sr-drop{text-decoration:line-through;opacity:.45}
.sr-one{font-size:12px;padding:2px 8px}
@media (max-width:520px){.sr-slots{grid-template-columns:repeat(3,minmax(0,1fr))}}`;
  document.head.appendChild(st);
}
// arrays came up with no way to put a score on an ability. Put the list back whenever it is drawn.
{ const _ra = renderASIAssignment;
  renderASIAssignment = function () {
    const box = document.getElementById('asi-assignment');
    if (box && _asiMode !== 'manual' && !document.getElementById('asi-assign-grid')) {
      box.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
        <span style="font-family:var(--font-ui);font-size:10px;color:var(--text2);letter-spacing:1px;text-transform:uppercase">Assign to Abilities</span>
        <button class="tbtn" type="button" id="sr-inorder" onclick="asiAssignInOrder()" style="font-size:10px;padding:3px 10px">Slots in order (STR → CHA)</button></div>
        <div id="asi-assign-grid" class="asi-assign-grid"></div>`;
    }
    const io = document.getElementById('sr-inorder'); if (io) io.style.display = _asiMode === '4d6' ? '' : 'none';
    return _ra.apply(this, arguments);
  };
}
// put slot 1 on STR, slot 2 on DEX ... slot 6 on CHA
function asiAssignInOrder() {
  const s = _srSaved(); if (s.some(r => !r || r.total === null)) { toast('Fill all six slots first', 'warn'); return; }
  ABILITIES.forEach((ab, i) => { _asiAssign[ab] = s[i].total; });
  renderASIAssignment(); renderASISummary();
}
Object.assign(window, { asiRollAll, asiRollSlot, asiClearRolls, asiAssignInOrder });
