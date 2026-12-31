// ═══════════════════════════════════════════════════════════════════════
// STAT ROLLER (step 81, 7 Dec 2026; rebuilt 31 Dec 2026)
// Ability Score Setup, also what Quick Start's Ability Scores step opens.
//  - the dice are thrown in a tray inside the window, in the dice set and sound picked in the dice roller. With 3D
//    dice off (or reduced motion on) the scores just appear.
//  - four ways to roll: 4d6 drop lowest, 4d6 rerolling 1s, 3d6, 2d6+6. Totals rolled at the table can be typed in.
//  - scores are put on abilities by tapping: an ability takes the highest score left, a picked score goes where you
//    tap, two placed scores swap. Dragging works too, and one button lays them out for the character's class.
//  - a set is saved on the character the moment it is rolled (statRolls), and sets rolled before it are kept and
//    listed (statRollLog), so nothing is lost and rolling again is out in the open.
// The arrays use the same tiles, and so does point buy where the sheet has it.
// ═══════════════════════════════════════════════════════════════════════
const SR_WAYS = {
  '4d6':   { label: '4d6, drop lowest', roll: n => _srPick([n(), n(), n(), n()], true), min: 3, dice: 4 },
  '4d6r1': { label: '4d6, reroll 1s', roll: n => { const ones = [0, 0, 0, 0], one = k => { for (;;) { const v = n(); if (v > 1 || !n.fair) return Math.max(2, v); ones[k]++; } }; return Object.assign(_srPick([0, 1, 2, 3].map(one), true), { ones }); }, min: 6, dice: 4, low: 2 },
  '3d6':   { label: '3d6', roll: n => _srPick([n(), n(), n()], false), min: 3, dice: 3 },
  '2d6+6': { label: '2d6 + 6', roll: n => _srPick([n(), n()], false, 6), min: 8, dice: 2 }
};
// most to least useful ability for each class
const SR_ORDER = { barbarian: 'str con dex wis cha int', bard: 'cha dex con wis int str', cleric: 'wis con str dex cha int', druid: 'wis con dex int cha str', fighter: 'str con dex wis cha int', monk: 'dex wis con str int cha',
  paladin: 'str cha con wis dex int', ranger: 'dex wis con str int cha', rogue: 'dex con wis cha int str', sorcerer: 'cha con dex wis int str', warlock: 'cha con dex wis int str', wizard: 'int con dex wis cha str', artificer: 'int con dex wis str cha', psion: 'int con dex wis cha str' };
const SR_BOARD = { has: m => m === '4d6' || m === 'pointbuy' || !!(ASI_MODES[m] && ASI_MODES[m].array) };
const SR_NAME = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
let _srAt = {}, _srHeld = null, _srHide = new Set(), _srTyping = false, _srRolling = 0;   // which slot each ability has; what is picked up; slots still in the air

// a fair die: numbers past the last full set of six are thrown away, so no face comes up more often
function _srD(low) { const from = low || 1, n = 7 - from, top = 4294967296 - (4294967296 % n), a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= top); return from + (a[0] % n); }
_srD.fair = true;      // real dice, so a 1 can come up and be thrown again
function _srPick(dice, drop, plus) { const lo = drop ? dice.indexOf(Math.min(...dice)) : null; return { dice, dropped: lo, total: dice.reduce((t, d, i) => i === lo ? t : t + d, plus || 0), rolled: true }; }
const _srWay = () => SR_WAYS[currentChar && currentChar.statRollWay] ? currentChar.statRollWay : '4d6';
// the six slots as saved on the character (null where nothing is in a slot yet)
function _srSaved() { const r = currentChar && currentChar.statRolls; return Array.isArray(r) ? [...Array(6)].map((_, i) => r[i] || null) : [...Array(6)].fill(null); }
const _srFull = s => s.every(r => r && r.total !== null && r.total !== undefined);
function _srKeep(slots, log) {
  const c = currentChar, was = _srSaved(); if (!c || window._previewMode) return;
  if (log && _srFull(was)) { c.statRollLog = [{ t: was.map(r => r.total), d: was.map(r => r.dice || []), x: was.map(r => r.dropped ?? null), way: _srWay() }, ...(Array.isArray(c.statRollLog) ? c.statRollLog : [])].slice(0, 12); }
  _asiRolls = slots.map(r => r || { dice: [], dropped: null, total: null });
  c.statRolls = slots.map(r => r ? { dice: r.dice || [], dropped: r.dropped ?? null, total: r.total, rolled: !!r.rolled, ...(r.ones && r.ones.some(Boolean) ? { ones: r.ones } : {}) } : null);
  try { if (typeof debouncedSave === 'function') debouncedSave(); } catch (e) {}
}
function _srPool() { return _asiMode === '4d6' ? [...Array(6)].map((_, i) => _asiRolls[i] && _asiRolls[i].total != null ? _asiRolls[i] : null) : (_asiArray || []).map(t => ({ total: t, dice: [], dropped: null })); }
function _srSync() { const P = _srPool(); for (const ab of ABILITIES) { const i = _srAt[ab]; if (i == null || !P[i] || _srHide.has(i)) { if (!P[i]) delete _srAt[ab]; _asiAssign[ab] = null; } else _asiAssign[ab] = P[i].total; } }
// the scores already on the character, when they are exactly this set: show them where they are
function _srRecall() {
  _srAt = {}; _srHeld = null; const P = _srPool(), base = currentChar && currentChar.abilityLayers && currentChar.abilityLayers.base; if (!base || !_srFull(P)) return;
  const left = P.map((r, i) => i), at = {}; for (const ab of ABILITIES) { const k = left.findIndex(i => P[i].total === parseInt(base[ab], 10)); if (k < 0) return; at[ab] = left.splice(k, 1)[0]; } _srAt = at;
}
function _srDraw() { if (_asiMode === '4d6') renderASIRollDisplay(); else if (ASI_MODES[_asiMode] && ASI_MODES[_asiMode].array) renderASIArrayChips(); renderASIAssignment(); renderASISummary(); }

// ── rolling ──
function asiRollAll() { _srThrow([0, 1, 2, 3, 4, 5]); }
function asiRollSlot(i) { _srThrow([i]); }
function _srThrow(idx) {
  if (_srRolling || !currentChar || window._previewMode) return; const way = SR_WAYS[_srWay()], s = _srSaved(); _srTyping = false;
  const ones = {}; idx.forEach(i => { s[i] = way.roll(_srD); ones[i] = s[i].ones || []; }); _srKeep(s, true);   // saved before the dice are shown
  for (const ab of ABILITIES) if (idx.includes(_srAt[ab])) delete _srAt[ab]; _srHeld = null; _srSync();
  const look = typeof window.diceLook === 'function' ? window.diceLook() : null, still = matchMedia('(prefers-reduced-motion: reduce)').matches, turn = ++_srTurn;
  if (!look || !look.is3d || !window.Dice3D || still) { _srReveal(idx, still ? 0 : 70, turn); return; }
  _srHide = new Set(idx); _srRolling = turn; _srDraw();
  const tray = document.getElementById('sr-tray'), dice = []; idx.forEach(i => s[i].dice.forEach((v, k) => dice.push({ die: 6, v, kept: k !== s[i].dropped, key: `sr${i}.${k}` })));
  if (!tray) { _srReveal(idx, 70, turn); return; }
  tray.hidden = false; tray.scrollIntoView({ block: 'nearest' });
  const safe = setTimeout(() => { if (_srRolling === turn) _srReveal(idx, 0, turn); }, 11000 + 3500 * Math.max(0, ...idx.flatMap(i => ones[i])));
  // rerolled 1s are thrown for real: they land as 1s, are picked up, and thrown again beside the dice that stayed, until none are left
  const left = d => { const [i, k] = d.key.slice(2).split('.').map(Number); return (ones[i] || [])[k] || 0; }, face = (d, n) => left(d) > n ? Object.assign({}, d, { v: 1, kept: true }) : Object.assign({}, d, { kept: true });
  const settle = () => { const show = () => { clearTimeout(safe); if (_srRolling === turn) _srReveal(idx, idx.length > 1 ? 130 : 0, turn); }; try { if (!Dice3D.arrange || !Dice3D.arrange(_srSpot(tray, s), show)) show(); } catch (e) { console.warn('[stat roller]', e); show(); } };
  const any = dice.some(left), go = n => { const now = n ? dice.filter(d => left(d) >= n) : dice; Dice3D.throw(any ? now.map(d => face(d, n)) : now, Object.assign({ tray, colour: look.colour, sound: look.sound, size: 1, onCount: () => {}, onLanded: () => { if (_srRolling !== turn) return; if (dice.some(d => left(d) > n)) { setTimeout(() => { if (_srRolling === turn) try { go(n + 1); } catch (e) { settle(); } }, 420); return; } settle(); } }, n ? { keep: true, drop: now.map(d => d.key) } : {})); };
  try { go(0); }
  catch (e) { console.warn('[stat roller]', e); clearTimeout(safe); _srReveal(idx, 0, turn); }
}
let _srTurn = 0;
// where each die goes once it has landed: with the others of its score, above that score's card, the dropped one last
function _srSpot(tray, s) {
  const R = tray.getBoundingClientRect(), C = [...document.querySelectorAll('#asi-roll-display .sr-card')].map(e => { const r = e.getBoundingClientRect(); return { x: (r.left + r.width / 2 - R.left) / R.width, top: Math.round(r.top) }; });
  const tops = [...new Set(C.map(c => c.top))], each = Dice3D.result(), r = each.length ? Math.max(...each.map(d => d.r)) : 12, one = new Set(each.map(d => d.key.split('.')[0])).size === 1;
  return key => { const [i, k] = key.slice(2).split('.').map(Number), D = s[i], n = D.dice.length, order = D.dice.map((_, x) => x).filter(x => x !== D.dropped); if (D.dropped != null) order.push(D.dropped);
    const at = order.indexOf(k), wide = n === 3 ? (at < 2 ? 2 : 1) : 2, row = Math.floor(at / 2), rows = Math.ceil(n / 2), cx = C[i].x, cy = one ? .5 : (tops.indexOf(C[i].top) + .5) / tops.length, step = r * 2.12;
    return [cx + ((wide === 1 ? 0 : (at % 2) - .5) * step) / R.width, cy + ((row - (rows - 1) / 2) * step) / R.height]; };
}
function _srReveal(idx, gap, turn) {
  _srHide = new Set(idx); const next = k => { if (turn !== _srTurn) return; _srHide.delete(idx[k]); if (k === idx.length - 1) _srRolling = 0; _srSync(); _srDraw(); const el = document.querySelector(`#asi-roll-display [data-slot="${idx[k]}"]`); if (el && gap) el.classList.add('sr-in');
    if (k + 1 < idx.length) { gap ? setTimeout(() => next(k + 1), gap) : next(k + 1); } else setTimeout(() => { if (turn === _srTurn) _srTrayAway(); }, 3200); };
  _srRolling = turn; next(0);
}
function _srTrayAway() { const t = document.getElementById('sr-tray'); if (!t || t.hidden) return; try { Dice3D.clear(); } catch (e) {} t.hidden = true; }
function _srStop() { _srTurn++; _srRolling = 0; _srHide.clear(); _srTrayAway(); }
function asiClearRolls() { _srStop(); _srKeep([...Array(6)].fill(null), true); _srAt = {}; _srHeld = null; _srSync(); _srDraw(); }
function asiUseSet(n) {
  const L = currentChar.statRollLog || [], o = L[n]; if (!o) return; _srStop(); const was = _srSaved(); L.splice(n, 1); currentChar.statRollLog = L; currentChar.statRollWay = o.way;
  _srKeep(o.t.map((t, i) => ({ total: t, dice: (o.d || [])[i] || [], dropped: (o.x || [])[i] ?? null, rolled: !!((o.d || [])[i] || []).length })), _srFull(was)); _srRecall(); _srSync(); _srDraw();
}
// how this set compares: the exact chance of a total this low or lower, from every way the dice can fall
const _srOdds = {};
function _srBeats(way, sum) {
  if (!_srOdds[way]) { const W = SR_WAYS[way], one = new Map(), go = d => { if (d.length === W.dice) { const seq = d.slice(), t = W.roll(() => seq.shift()).total; one.set(t, (one.get(t) || 0) + 1); return; } for (let v = W.low || 1; v <= 6; v++) go([...d, v]); }; go([]);
    const n = [...one.values()].reduce((a, b) => a + b, 0); let all = new Map([[0, 1]]); for (let k = 0; k < 6; k++) { const nx = new Map(); for (const [a, p] of all) for (const [b, q] of one) nx.set(a + b, (nx.get(a + b) || 0) + p * q / n); all = nx; } _srOdds[way] = all; }
  let p = 0; for (const [t, q] of _srOdds[way]) p += t < sum ? q : t === sum ? q / 2 : 0; return Math.min(99, Math.max(1, Math.round(p * 100)));
}

// ── placing scores ──
function _srTap(ab) {
  const P = _srPool(), free = P.map((r, i) => i).filter(i => P[i] && !_srHide.has(i) && !Object.values(_srAt).includes(i)); let H = _srHeld;
  if (H && H.ab === ab) { delete _srAt[ab]; _srHeld = null; }                                                         // tapped twice: back with the others
  else if (H && H.ab) { const a = _srAt[H.ab], b = _srAt[ab]; _srAt[ab] = a; if (b == null) delete _srAt[H.ab]; else _srAt[H.ab] = b; _srHeld = null; }
  else if (H) { const from = ABILITIES.find(x => _srAt[x] === H.i), had = _srAt[ab]; if (from) { if (had == null) delete _srAt[from]; else _srAt[from] = had; } _srAt[ab] = H.i; _srHeld = null; }
  else if (_srAt[ab] != null) _srHeld = { ab };
  else if (free.length) _srAt[ab] = free.sort((a, b) => P[b].total - P[a].total)[0];
  _srSync(); _srDraw();
}
function _srTapScore(i) { const on = ABILITIES.find(x => _srAt[x] === i), same = _srHeld && (_srHeld.i === i || (on && _srHeld.ab === on)); _srHeld = same ? null : on ? { ab: on } : { i }; _srDraw(); }
function _srLay(order) { const P = _srPool(), by = order ? P.map((r, i) => i).sort((a, b) => P[b].total - P[a].total) : P.map((r, i) => i); _srAt = {}; (order || ABILITIES).forEach((ab, k) => { _srAt[ab] = by[k]; }); _srHeld = null; _srSync(); _srDraw(); }
function asiAssignInOrder() { _srLay(null); }
function _srClass() { const c = currentChar && currentChar.classes && currentChar.classes[0] && String(currentChar.classes[0].class || '').toLowerCase().trim(); if (!c) return null; const d = typeof SRD_CLASSES !== 'undefined' ? SRD_CLASSES[c] : null;
  let o = SR_ORDER[c] && SR_ORDER[c].split(' '); if (!o) { const p = ((d && d.primaryAbility) || []).map(x => ABILITIES.find(a => SR_NAME[a] === x)).filter(Boolean); if (!p.length) return null; o = [...new Set([...p, 'con', 'dex', 'wis', 'cha', 'int', 'str'])]; } return { name: (d && d.name) || c.charAt(0).toUpperCase() + c.slice(1), order: o }; }

// ── drawing ──
const _srE = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const _srMod = v => { const m = Math.floor((v - 10) / 2); return (m >= 0 ? '+' : '−') + Math.abs(m); };
const _SR_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const _srFace = (v, off) => `<svg class="sr-die${off ? ' off' : ''}" viewBox="0 0 30 30" role="img" aria-label="${v}${off ? ', dropped' : ''}"><rect x="1" y="1" width="28" height="28" rx="7"/>${(_SR_PIPS[v] || []).map(k => `<circle cx="${7.5 + (k % 3) * 7.5}" cy="${7.5 + Math.floor(k / 3) * 7.5}" r="2.7"/>`).join('')}</svg>`;
function _srCards(P, roll) {
  return `<div class="sr-cards">${P.map((r, i) => {
    const on = ABILITIES.find(x => _srAt[x] === i), held = _srHeld && (_srHeld.i === i || (on && _srHeld.ab === on)), air = _srHide.has(i);
    if (roll && _srTyping) return `<div class="sr-card"><input class="info-input sr-type" type="number" inputmode="numeric" min="3" max="18" value="${r ? r.total : ''}" data-type="${i}" aria-label="Score ${i + 1}"></div>`;
    if (!r || air) return `<div class="sr-card sr-none${air ? ' sr-air' : ''}" data-slot="${i}"><b>${air ? '…' : '–'}</b>${roll ? '<span class="sr-dice"></span>' : ''}</div>`;
    return `<div class="sr-card${on ? ' sr-used' : ''}${held ? ' sr-held' : ''}" data-slot="${i}"><button type="button" class="sr-score" draggable="true" data-score="${i}" aria-pressed="${!!held}" aria-label="${r.total}${on ? ', on ' + SR_NAME[on] : ', not placed yet'}"><b>${r.total}</b><small>${on ? on.toUpperCase() : _srMod(r.total)}</small></button>${roll ? `<span class="sr-dice">${(r.dice || []).map((d, k) => _srFace(d, k === r.dropped)).join('') || '<em>typed in</em>'}</span><button type="button" class="sr-again" data-again="${i}" title="Roll this one again" aria-label="Roll score ${i + 1} again">↻</button>` : ''}</div>`;
  }).join('')}</div>`;
}
renderASIRollDisplay = function () {
  const disp = document.getElementById('asi-roll-display'); if (!disp) return; const P = _srPool(), full = _srFull(P) && !_srHide.size, any = P.some(Boolean), way = _srWay(), log = (currentChar && currentChar.statRollLog) || [], keep = document.getElementById('sr-tray');
  const sum = full ? P.reduce((t, r) => t + r.total, 0) : 0, mods = full ? P.reduce((t, r) => t + Math.floor((r.total - 10) / 2), 0) : 0, rolled = full && P.every(r => r.rolled);
  let box = document.getElementById('sr-top'); if (!box) { disp.innerHTML = '<div id="sr-top"></div><div id="sr-tray" hidden></div><div id="sr-low"></div>'; box = document.getElementById('sr-top'); }
  box.innerHTML = `<div class="sr-ways" role="group" aria-label="How your table rolls">${Object.entries(SR_WAYS).map(([k, w]) => `<button type="button" data-way="${k}" aria-pressed="${k === way}">${w.label}</button>`).join('')}</div>
    <div class="sr-go"><button type="button" class="btn-primary" data-roll ${_srRolling ? 'disabled' : ''}>${_srRolling ? 'Rolling…' : any ? 'Roll a new set' : 'Roll my scores'}</button><button type="button" class="tbtn" data-typing aria-pressed="${_srTyping}">${_srTyping ? 'Done typing' : 'Type in table rolls'}</button></div>`;
  document.getElementById('sr-low').innerHTML = _srCards(P, true) + (full ? `<p class="sr-sum"><b>Total ${sum}</b>, modifiers ${mods >= 0 ? '+' : '−'}${Math.abs(mods)}.${rolled ? ` Better than about ${_srBeats(way, sum)}% of sets rolled this way.` : ''}</p>` : '')
    + (log.length ? `<details class="sr-log"${_srLogOpen ? ' open' : ''}><summary>${log.length} earlier set${log.length > 1 ? 's' : ''}</summary>${log.map((o, n) => `<div><span>${[...o.t].sort((a, b) => b - a).join(', ')} <em>total ${o.t.reduce((a, b) => a + b, 0)}</em></span><button type="button" class="tbtn" data-use="${n}">Use this set</button></div>`).join('')}</details>` : '');
};
let _srLogOpen = false;
renderASIArrayChips = function () { const c = document.getElementById('asi-array-chips'); if (c) c.innerHTML = _srCards(_srPool(), false); };

const _srPoints = () => ASI_MODES.pointbuy && typeof _asiPointsLeft === 'function' ? ASI_MODES.pointbuy : null;
{ const _ra = renderASIAssignment;
  renderASIAssignment = function () {
    const box = document.getElementById('asi-assignment'); if (!box) return; if (!SR_BOARD.has(_asiMode) || (_asiMode === 'pointbuy' && !_srPoints())) return _ra.apply(this, arguments);
    const L = (currentChar && currentChar.abilityLayers) || {}, plus = ab => ['background', 'featSlots', 'featDetail'].reduce((t, k) => t + (parseInt((L[k] || {})[ab], 10) || 0), 0), pb = _asiMode === 'pointbuy', P = pb ? [] : _srPool(), M = _srPoints(), left = pb ? _asiPointsLeft() : 0;
    const focus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset : null, fk = focus && (focus.ab ? `[data-ab="${focus.ab}"]` : focus.step ? `[data-step="${focus.step}"]` : null);
    const n = ABILITIES.filter(a => _asiAssign[a] != null).length, ready = pb || (_srFull(P) && !_srHide.size), cls = _srClass(), hv = _srHeld && (_srHeld.ab ? _asiAssign[_srHeld.ab] : P[_srHeld.i] && P[_srHeld.i].total);
    const say = pb ? `<b>${left}</b> of ${M.points} points left` : !ready ? (_srRolling ? 'Rolling…' : 'Your scores go here once all six are in.') : _srHeld ? `Tap where the ${hv} should go.` : n === 6 ? 'All six placed. Tap two to swap them.' : n ? 'Keep going: each tap gives that ability your highest score left.' : 'Tap your most important ability first. Each tap gives it your highest score left.';
    box.innerHTML = `<div class="sr-say" aria-live="polite"><span>${say}</span>${ready && !pb ? `<span class="sr-quick">${cls ? `<button type="button" class="tbtn" data-lay="best">Best for ${_srE(cls.name)}</button>` : ''}${_asiMode === '4d6' ? '<button type="button" class="tbtn" data-lay="order">As rolled</button>' : ''}${n ? '<button type="button" class="tbtn" data-lay="none">Clear</button>' : ''}</span>` : ''}</div>
      <div class="sr-tiles">${ABILITIES.map(ab => { const v = _asiAssign[ab], has = v != null, x = plus(ab), f = has ? parseInt(v, 10) + x : null, held = _srHeld && _srHeld.ab === ab, head = `<span class="sr-ab">${SR_NAME[ab]}</span>`;
        const body = has ? `<b>${_srMod(f)}</b><span class="sr-val">${f}${x ? `<small>${v} ${x > 0 ? '+' : '−'} ${Math.abs(x)} bonus</small>` : ''}</span>` : '<b class="sr-blank">–</b><span class="sr-val">empty</span>';
        if (pb) { const up = M.cost[+v + 1] != null && M.cost[+v + 1] - M.cost[v] <= left, dn = M.cost[+v - 1] != null; return `<div class="sr-tile sr-has">${head}${body}<span class="sr-step"><button type="button" data-step="${ab}-" ${dn ? '' : 'disabled'} aria-label="Lower ${SR_NAME[ab]}">−</button><button type="button" data-step="${ab}+" ${up ? '' : 'disabled'} aria-label="Raise ${SR_NAME[ab]}">+</button></span></div>`; }
        return `<button type="button" class="sr-tile${has ? ' sr-has' : ''}${held ? ' sr-held' : ''}" data-ab="${ab}" ${ready ? '' : 'disabled'} ${has ? 'draggable="true"' : ''}>${head}${body}</button>`; }).join('')}</div>`;
    if (fk) { const e = box.querySelector(fk); if (e) e.focus({ preventScroll: true }); }
  };
}
{ const _rs = renderASISummary; renderASISummary = function () { const s = document.getElementById('asi-summary'), hide = SR_BOARD.has(_asiMode) && (_asiMode !== 'pointbuy' || _srPoints()); if (s) s.style.display = hide ? 'none' : 'flex'; return hide ? undefined : _rs.apply(this, arguments); }; }

ASI_MODES['4d6'].label = 'Roll';
ASI_MODES['4d6'].desc = ''; ASI_MODES.standard.desc = `Everyone gets the same six scores: ${ASI_MODES.standard.array.join(', ')}.`;
if (ASI_MODES.pointbuy) ASI_MODES.pointbuy.desc = 'Every score starts at 8 and can go up to 15. Each step costs 1 point, and the steps to 14 and 15 cost 2.';
for (const [k, m] of Object.entries(ASI_MODES)) if (m.array && k !== 'standard') m.desc = `The campaign's own six scores: ${m.array.join(', ')}.`;
// switching to Roll (or opening it from Quick Start) brings back the saved set instead of starting empty
rollASI4d6 = function () { _asiRolls = _srSaved().map(r => r || { dice: [], dropped: null, total: null }); };
{ const _sw = switchASIMode; switchASIMode = function (mode) {
    _srStop(); _srTyping = false; _srHeld = null; _srAt = {}; const r = _sw.apply(this, arguments); if (!SR_BOARD.has(mode)) return r;
    if (mode === 'pointbuy') { const M = _srPoints(), b = currentChar && currentChar.abilityLayers && currentChar.abilityLayers.base; if (M && b && !ABILITIES.every(a => parseInt(b[a], 10) === 10) && ABILITIES.every(a => M.cost[b[a]] != null) && ABILITIES.reduce((t, a) => t + M.cost[b[a]], 0) <= M.points) ABILITIES.forEach(a => { _asiAssign[a] = parseInt(b[a], 10); }); }
    else { _srRecall(); _srSync(); } _srDraw(); return r; }; }
{ const _cl = closeModal; closeModal = function (id) { if (id === 'asi-modal') _srStop(); return _cl.apply(this, arguments); }; }

{ const M = document.getElementById('asi-modal'), tab = M.querySelector('.asi-tab[data-mode="4d6"]'); if (tab) tab.textContent = 'Roll'; const h = document.querySelector('#asi-roll-results > div:first-child'); if (h) h.style.display = 'none'; const note = document.getElementById('asi-roll-note'); if (note) note.style.display = 'none'; const ah = document.querySelector('#asi-array-display > div:first-child'); if (ah) ah.style.display = 'none'; M.querySelector('.modal-box').style.maxWidth = '680px';
  M.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.way) { currentChar.statRollWay = d.way; try { debouncedSave(); } catch (x) {} _srDraw(); }
    else if ('roll' in d) asiRollAll(); else if (d.again) asiRollSlot(+d.again); else if (d.use) asiUseSet(+d.use); else if (d.score) _srTapScore(+d.score); else if (d.ab) _srTap(d.ab);
    else if ('typing' in d) { _srStop(); _srTyping = !_srTyping; _srRecall(); _srSync(); _srDraw(); if (_srTyping) { const i = M.querySelector('.sr-type'); if (i) i.focus(); } }
    else if (d.lay) { if (d.lay === 'none') { _srAt = {}; _srHeld = null; _srSync(); _srDraw(); } else _srLay(d.lay === 'best' ? _srClass().order : null); }
    else if (d.step) { const ab = d.step.slice(0, 3); _asiAssign[ab] = (+_asiAssign[ab] || 8) + (d.step[3] === '+' ? 1 : -1); renderASIAssignment(); }
  });
  M.addEventListener('change', e => { if (!e.target.dataset.type) return; const i = +e.target.dataset.type, n = parseInt(e.target.value, 10), s = _srSaved();
    if (e.target.value === '') s[i] = null; else if (n >= 3 && n <= 18) { if (!s[i] || s[i].total !== n) s[i] = { dice: [], dropped: null, total: n, rolled: false }; } else { toast('A rolled score is between 3 and 18', 'warn'); e.target.value = s[i] ? s[i].total : ''; return; }
    _srKeep(s, _srFull(_srSaved()) && _srSaved().every(r => r.rolled)); _srSync(); renderASIAssignment(); });
  M.addEventListener('toggle', e => { if (e.target.classList.contains('sr-log')) _srLogOpen = e.target.open; }, true);
  M.addEventListener('dragstart', e => { const b = e.target.closest && e.target.closest('[data-score],[data-ab]'); if (!b) return; e.dataTransfer.setData('text/plain', b.dataset.score ? 's' + b.dataset.score : 'a' + b.dataset.ab); e.dataTransfer.effectAllowed = 'move'; });
  M.addEventListener('dragover', e => { const t = e.target.closest && e.target.closest('[data-ab]'); M.querySelectorAll('.sr-over').forEach(x => x !== t && x.classList.remove('sr-over')); if (t) { e.preventDefault(); t.classList.add('sr-over'); } });
  M.addEventListener('drop', e => { const t = e.target.closest && e.target.closest('[data-ab]'), x = e.dataTransfer.getData('text/plain'); if (!t || !/^(s[0-5]|a[a-z]{3})$/.test(x)) return; e.preventDefault(); if (x === 'a' + t.dataset.ab) return; _srHeld = x[0] === 's' ? { i: +x[1] } : { ab: x.slice(1) }; _srTap(t.dataset.ab); });
  const st = document.createElement('style');
  st.textContent = `#asi-roll-display{display:block!important}#asi-modal #asi-array-chips{display:block!important}
.sr-ways{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;padding:3px;background:var(--bg3);border-radius:10px}
.sr-ways button{min-height:38px;padding:4px 6px;border:0;border-radius:8px;background:none;color:var(--text2);font:inherit;font-size:max(13px,var(--fmin,0px));cursor:pointer}
.sr-ways button[aria-pressed=true]{background:var(--bg2);color:var(--text-hi);box-shadow:0 1px 3px rgba(0,0,0,.25)}
.sr-go{display:flex;gap:8px;margin:12px 0}.sr-go .btn-primary{flex:1;min-height:46px;font-size:max(15px,var(--fmin,0px))}.sr-go .tbtn{min-height:46px;padding:0 14px;font-size:max(13px,var(--fmin,0px))}
#sr-tray{height:230px;margin:0 0 12px;border-radius:12px;background:var(--bg);box-shadow:inset 0 2px 10px rgba(0,0,0,.35),inset 0 0 0 1px var(--border)}#sr-tray[hidden]{display:none}
.sr-cards,.sr-tiles{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.sr-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 4px 8px;border:1px solid var(--border2);border-radius:12px;background:var(--bg2);transition:opacity .15s}
#asi-array-chips .sr-card{padding-bottom:0}
.sr-score{display:flex;flex-direction:column;align-items:center;width:100%;min-height:58px;justify-content:center;padding:8px 0 0;border:0;background:none;color:var(--text-hi);font:inherit;cursor:pointer}
.sr-card b{font-size:26px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}.sr-score small{margin-top:4px;font-size:max(12px,var(--fmin,0px));color:var(--text2)}
.sr-none{color:var(--text3);min-height:58px;justify-content:center;border-style:dashed;padding-bottom:0}.sr-air b{animation:srWait .7s ease-in-out infinite alternate}
.sr-used{background:var(--bg3);border-color:var(--border)}.sr-used .sr-score{color:var(--text2)}.sr-used .sr-score small{color:var(--accent);font-weight:600}
.sr-card.sr-held,.sr-tile.sr-held{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent);background:var(--accent-bg)}
.sr-dice{display:flex;gap:3px;min-height:18px;align-items:center}.sr-dice em{font-size:max(11px,var(--fmin,0px));font-style:normal;color:var(--text3)}
.sr-die{width:18px;height:18px}.sr-die rect{fill:var(--text);stroke:none}.sr-die circle{fill:var(--bg2)}.sr-die.off{opacity:.3}
.sr-again{width:100%;min-height:26px;border:0;border-radius:8px;background:none;color:var(--text3);font-size:max(15px,var(--fmin,0px));line-height:1;cursor:pointer}.sr-again:hover{color:var(--accent);background:var(--bg3)}
.sr-in{animation:srPop .26s cubic-bezier(.2,.9,.3,1.2)}.sr-type{width:calc(100% - 4px);margin-top:8px;min-height:44px;text-align:center;font-size:20px!important;font-weight:700}
.sr-sum{margin:10px 0 0;font-size:max(13.5px,var(--fmin,0px));color:var(--text2)}.sr-sum b{color:var(--text-hi)}
.sr-log{margin-top:8px;font-size:max(13px,var(--fmin,0px));color:var(--text2)}.sr-log summary{cursor:pointer;padding:8px 0;color:var(--text2)}.sr-log div{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-top:1px solid var(--border)}.sr-log em{font-style:normal;color:var(--text3);margin-left:6px}.sr-log .tbtn{min-height:34px;flex-shrink:0}
.sr-say{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0 10px;font-size:max(13.5px,var(--fmin,0px));color:var(--text)}.sr-quick{display:flex;gap:6px;flex-wrap:wrap}.sr-quick .tbtn{min-height:34px;font-size:max(12.5px,var(--fmin,0px))}
.sr-tile{display:flex;flex-direction:column;align-items:center;gap:5px;min-height:104px;padding:10px 4px;border:1px dashed var(--border2);border-radius:12px;background:none;color:var(--text);font:inherit;cursor:pointer}
div.sr-tile{cursor:default}.sr-tile:disabled{opacity:.55;cursor:default}.sr-tile.sr-has{border-style:solid;background:var(--bg3)}button.sr-tile:not(:disabled):hover,.sr-tile.sr-over{border-color:var(--accent)}.sr-tile.sr-over{background:var(--accent-bg)}
.sr-ab{font-size:max(12.5px,var(--fmin,0px));color:var(--text2)}.sr-tile b{font-size:24px;line-height:1.1;color:var(--text-hi)}.sr-tile .sr-blank{color:var(--text3)}.sr-val{font-size:max(14px,var(--fmin,0px));color:var(--text2);text-align:center}.sr-val small{display:block;font-size:max(11px,var(--fmin,0px));color:var(--text3)}
.sr-step{display:flex;gap:4px;margin-top:2px}.sr-step button{width:38px;height:36px;border:1px solid var(--border2);border-radius:8px;background:var(--bg2);color:var(--text);font-size:18px;cursor:pointer}.sr-step button:disabled{opacity:.35;cursor:default}
#asi-modal :is(.sr-ways button,.sr-score,.sr-tile,.sr-again,.sr-step button):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@keyframes srPop{from{transform:scale(.8);opacity:.2}}@keyframes srWait{from{opacity:.25}}
@media (max-width:560px){.sr-cards,.sr-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.sr-ways{grid-template-columns:1fr 1fr}.sr-tile{min-height:92px}#sr-tray{height:210px}.sr-again{min-height:34px}.sr-step button{width:42px;height:40px}}
@media (prefers-reduced-motion:reduce){.sr-in,.sr-air b{animation:none}}`;
  document.head.appendChild(st);
}
Object.assign(window, { asiRollAll, asiRollSlot, asiClearRolls, asiAssignInOrder, asiUseSet });
