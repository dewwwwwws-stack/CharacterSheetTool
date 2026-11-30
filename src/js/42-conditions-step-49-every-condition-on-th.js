
// ═══════════════════════════════════════════════════════════
// CONDITIONS (step 49): every condition on the sheet does what its rules text says, where the sheet can show it.
//  - conditions that bring others: Paralyzed / Petrified / Stunned -> Incapacitated; Unconscious -> Incapacitated
//    + Prone; Frozen -> Immobilized + Defenseless; Shocked -> Dazed + Defenseless; a condition you're immune to
//    (Petrified: "Immunity to the Poisoned condition") does nothing
//  - your attack rolls: Advantage / Disadvantage on the Attacks panel (banner + a mark on each row)
//  - saving throws and ability checks: the existing marks (getConditionSaveEffect / getConditionCheckEffect) now
//    count the conditions other conditions bring and skip ones you're immune to
//  - Speed 0 (Grappled, Restrained, Paralyzed, Petrified, Unconscious, Immobilized), halved (Slowed)
//  - Initiative: Disadvantage while Incapacitated, Advantage while Invisible
//  - Petrified: Resistance to all damage; Weakened: half damage on attacks; Jinxed / Valor: the die on the attack row
//  - Incapacitated breaks Concentration when it starts
//  - everything else is listed under the conditions, quoting the condition's own text (CONDITION_INFO)
// Exhaustion and Drunkenness keep their own trackers (already wired: d20 penalty, Speed).
// ═══════════════════════════════════════════════════════════
const _cxE = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _CX_AB = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
// atk: your attack rolls ('dis'/'adv'); atkIf: when it applies; atkAb: only attack rolls with these abilities;
// vs: attack rolls against you; speed0 / speedHalf; init; resistAll; condImm; breakConc; halfDmg; die: 'minus'/'plus';
// implies: other conditions it brings; show: paragraphs of its text to list (titles), or true = the whole text
const CONDITION_FX = {
  Blinded: { atk: 'dis', vs: 'adv', show: ["Can't See"] },
  Charmed: { show: true },
  Deafened: { show: true },
  Frightened: { atk: 'dis', atkIf: 'while the source of fear is within line of sight', show: ["Can't Approach"] },
  Grappled: { speed0: true, atk: 'dis', atkIf: 'against any target other than the grappler', show: ['Movable'] },
  Incapacitated: { init: 'dis', breakConc: true, show: ['Inactive', 'Speechless'] },
  Invisible: { atk: 'adv', vs: 'dis', init: 'adv', show: ['Concealed', 'Attacks Affected'] },
  Paralyzed: { implies: ['Incapacitated'], speed0: true, vs: 'adv', show: ['Automatic Critical Hits'] },
  Petrified: { implies: ['Incapacitated'], speed0: true, vs: 'adv', resistAll: true, condImm: ['Poisoned'], show: ['Turned to Inanimate Substance'] },
  Poisoned: { atk: 'dis' },
  Prone: { atk: 'dis', vsText: 'Advantage if the attacker is within 5 feet of you, otherwise Disadvantage', show: ['Restricted Movement'] },
  Restrained: { speed0: true, atk: 'dis', vs: 'adv' },
  Stunned: { implies: ['Incapacitated'], vs: 'adv' },
  Unconscious: { implies: ['Incapacitated', 'Prone'], speed0: true, vs: 'adv', show: ['Inert', 'Automatic Critical Hits', 'Unaware'] },
  Addled: { atkAb: ['int', 'wis', 'cha'] },
  Bewildered: { show: true },
  Bleeding: { show: true },
  Burning: { show: true },
  Clumsy: { atkAb: ['dex'] },
  Dazed: { show: true },
  Defenseless: { vs: 'adv' },
  Distracted: { show: true },
  'Drakkenheim Madness': { show: true },
  Enfeebled: { atkAb: ['str'] },
  Frozen: { implies: ['Immobilized', 'Defenseless'], show: true },
  Helpless: { show: true },
  Immobilized: { speed0: true, show: true },
  Jinxed: { die: 'minus', show: true },
  Shocked: { implies: ['Dazed', 'Defenseless'], show: true },
  Sickened: {},
  Slowed: { speedHalf: true },
  Staggered: { show: true },
  Valor: { die: 'plus', show: true },
  Weakened: { halfDmg: true },
};
window.CONDITION_FX = CONDITION_FX;
const _cxLc = s => String(s || '').toLowerCase();
function _cxImmune(c, cond) {
  const cs = c?.conditionStates || {};
  return Object.keys(cs).some(k => _cxLc(k) === _cxLc(cond) && cs[k] === 'immune');
}
// the conditions in effect: { list: [names], from: { name: 'Unconscious' } (brought by), off: [immune ones] }
function cxEffective(c) {
  c = c || currentChar;
  const out = { list: [], from: {}, off: [] };
  if (!c) return out;
  const want = [];
  const add = (n, by) => { if (!n || want.includes(n)) return; want.push(n); if (by) out.from[n] = by; ((CONDITION_FX[n] || {}).implies || []).forEach(m => add(m, by || n)); };
  (Array.isArray(c.conditions) ? c.conditions : []).forEach(n => add(n, null));
  const imm = new Set();
  want.forEach(n => ((CONDITION_FX[n] || {}).condImm || []).forEach(m => imm.add(_cxLc(m))));
  want.forEach(n => { if (imm.has(_cxLc(n)) || _cxImmune(c, n)) out.off.push(n); else out.list.push(n); });
  return out;
}
window.cxEffective = cxEffective;
const _cxName = (n, E) => E.from[n] ? `${n} (from ${E.from[n]})` : n;
// your attack rolls: { adv: [...], dis: [...], byAb: { dex: [...] }, notes: [...] }
function cxAttack(abilityKey) {
  const E = cxEffective(), r = { adv: [], dis: [], byAb: {}, notes: [] };
  E.list.forEach(n => {
    const f = CONDITION_FX[n]; if (!f) return;
    const nm = _cxName(n, E) + (f.atkIf ? ` - ${f.atkIf}` : '');
    if (f.atk === 'dis') r.dis.push(nm); else if (f.atk === 'adv') r.adv.push(nm);
    (f.atkAb || []).forEach(ab => { (r.byAb[ab] = r.byAb[ab] || []).push(n); if (ab === abilityKey) r.dis.push(n); });
    if (f.halfDmg) r.notes.push(`Half damage (${n})`);
    if (f.die === 'minus') r.notes.push(`Subtract the ${n} die (${n})`);
    if (f.die === 'plus') r.notes.push(`Add the ${n} die (${n})`);
  });
  return r;
}
window.cxAttack = cxAttack;

// ── saving throws and ability checks count the conditions other conditions bring, and skip immune ones ──
{
  const wrap = name => {
    const _o = window[name]; if (typeof _o !== 'function') return;
    const w = function () {
      if (!currentChar) return _o.apply(this, arguments);
      const keep = currentChar.conditions;
      currentChar.conditions = cxEffective().list;
      try { return _o.apply(this, arguments); } finally { currentChar.conditions = keep; }
    };
    window[name] = w;
    try { if (name === 'getConditionSaveEffect') getConditionSaveEffect = w; else getConditionCheckEffect = w; } catch (e) {}
  };
  wrap('getConditionSaveEffect'); wrap('getConditionCheckEffect');
}

// ── Speed, Resistance to all damage, immunity to Poisoned: through the spell-effects hooks (module 29) ──
function _cxActiveFx() {
  if (!currentChar) return [];
  const out = [];
  cxEffective().list.forEach(n => {
    const f = CONDITION_FX[n]; if (!f) return;
    const fx = {};
    if (f.speed0) fx.speedZero = true;
    if (f.speedHalf) fx.speedMult = 0.5;
    if (f.resistAll) fx.resistAll = true;
    if (f.condImm) fx.condImm = f.condImm.map(_cxLc);
    if (Object.keys(fx).length) out.push({ key: 'cond:' + n, st: {}, f: fx, name: n, cond: true });
  });
  return out;
}
if (typeof _sfxActive === 'function') {
  const _o = _sfxActive;
  _sfxActive = function () { const r = _o.apply(this, arguments); try { return r.concat(_cxActiveFx()); } catch (e) { return r; } };
  window._sfxActive = _sfxActive;
}
if (typeof _sfxSpeed === 'function') {
  const _o = _sfxSpeed;
  _sfxSpeed = function () { return Math.floor(_o.apply(this, arguments)); };   // "Your Speed is halved": whole feet
  window._sfxSpeed = _sfxSpeed;
}
if (typeof calcSpeed === 'function') {
  const _o = calcSpeed;
  calcSpeed = function () {
    const r = _o.apply(this, arguments);
    try {
      const E = cxEffective(), z = E.list.filter(n => CONDITION_FX[n]?.speed0), h = E.list.filter(n => CONDITION_FX[n]?.speedHalf);
      const tag = z.length ? `Speed 0 - ${z.map(n => _cxName(n, E)).join(', ')}` : h.length ? `Speed halved - ${h.join(', ')}` : '';
      ['disp-speed', 'qs-speed'].forEach(id => { const el = document.getElementById(id); if (el) { el.title = String(el.title || '').replace(/ · Speed (0|halved) - .*$/, '') + (tag ? ' · ' + tag : ''); el.classList.toggle('cx-speed0', !!z.length); } });
    } catch (e) {}
    return r;
  };
  window.calcSpeed = calcSpeed;
}
// ── Initiative ──
if (typeof recalcQuickStats === 'function') {
  const _o = recalcQuickStats;
  recalcQuickStats = function () {
    const r = _o.apply(this, arguments);
    try {
      const E = cxEffective(), adv = E.list.filter(n => CONDITION_FX[n]?.init === 'adv'), dis = E.list.filter(n => CONDITION_FX[n]?.init === 'dis');
      const tag = [adv.length ? `Advantage (${adv.map(n => _cxName(n, E)).join(', ')})` : '', dis.length ? `Disadvantage (${dis.map(n => _cxName(n, E)).join(', ')})` : ''].filter(Boolean).join(' · ');
      ['qs-init', 'disp-init'].forEach(id => { const el = document.getElementById(id); if (el) el.title = String(el.title || '').replace(/ · Condition: .*$/, '') + (tag ? ' · Condition: ' + tag : ''); });
      const f = document.getElementById('qs-init-formula'); if (f) f.textContent = String(f.textContent || '').replace(/ · Condition: .*$/, '') + (tag ? ' · Condition: ' + tag : '');
    } catch (e) {}
    return r;
  };
  window.recalcQuickStats = recalcQuickStats;
}
// ── attack rows ──
if (typeof calcWeaponAttack === 'function') {
  const _o = calcWeaponAttack;
  calcWeaponAttack = function (entry) {
    const r = _o.apply(this, arguments);
    try {
      if (!currentChar) return r;
      const pw = r.phbWeapon || {}, abs = getAbilities();
      let ab = entry?.abilityOverride || (entry?.pactWeapon ? 'cha' : (r.isRanged ? 'dex' : 'str'));
      if (!entry?.abilityOverride && !entry?.pactWeapon && (pw.properties || []).includes('finesse')) ab = abs.str >= abs.dex ? 'str' : 'dex';
      const A = cxAttack(ab);
      r.cxAdv = A.adv; r.cxDis = A.dis;
      if (A.notes.length) { r.notes = r.notes || []; A.notes.forEach(n => { if (!r.notes.includes(n)) r.notes.push(n); }); }
    } catch (e) {}
    return r;
  };
  window.calcWeaponAttack = calcWeaponAttack;
}
function _cxBadge(txt, colour, title) { return `<span class="cx-badge" title="${_cxE(title)}" style="font-family:var(--font-ui);font-size:8px;color:${colour};border:1px solid ${colour};border-radius:3px;padding:0 4px;margin-left:4px;white-space:nowrap">${txt}</span>`; }
if (typeof renderAttacksPanel === 'function') {
  const _o = renderAttacksPanel;
  renderAttacksPanel = function () {
    const r = _o.apply(this, arguments);
    try {
      const body = document.getElementById('attacks-panel-body'); if (!body || !currentChar) return r;
      body.querySelector('#cx-atk-banner')?.remove();
      const A = cxAttack(null), lines = [];
      if (A.dis.length) lines.push(`Your attack rolls have <b>Disadvantage</b>: ${A.dis.map(_cxE).join('; ')}`);
      if (A.adv.length) lines.push(`Your attack rolls have <b>Advantage</b>: ${A.adv.map(_cxE).join('; ')}`);
      Object.entries(A.byAb).forEach(([ab, ns]) => lines.push(`${_CX_AB[ab]} attack rolls have <b>Disadvantage</b>: ${ns.map(_cxE).join(', ')}`));
      A.notes.forEach(n => lines.push(_cxE(n)));
      if (!lines.length) return r;
      body.insertAdjacentHTML('afterbegin', `<div id="cx-atk-banner" style="border:1px solid var(--amber);border-radius:var(--radius);padding:6px 10px;margin-bottom:8px;font-family:var(--font-ui);font-size:11px;color:var(--text2);line-height:1.5;background:color-mix(in srgb, var(--amber) 8%, transparent)">
        <span style="color:var(--amber);font-weight:600">Conditions</span> · ${lines.join('<br>')}</div>`);
      // a mark on each attack row (the conditions that apply to every attack)
      const g = A.dis.length && !A.adv.length ? _cxBadge('DISADV', 'var(--red)', A.dis.join('; ')) : A.adv.length && !A.dis.length ? _cxBadge('ADV', 'var(--accent)', A.adv.join('; ')) : A.adv.length ? _cxBadge('ADV + DISADV', 'var(--amber)', 'Advantage and Disadvantage cancel: ' + [...A.adv, ...A.dis].join('; ')) : '';
      if (g) body.querySelectorAll('.attack-row .attack-name').forEach(el => { if (!el.querySelector('.cx-badge')) el.insertAdjacentHTML('beforeend', g); });
    } catch (e) { console.warn('[conditions] attacks', e); }
    return r;
  };
  window.renderAttacksPanel = renderAttacksPanel;
}

// ── what the active conditions do, in words (under the conditions; phone Status window) ──
function _cxPlain(html) { const d = document.createElement('div'); d.innerHTML = String(html || '').replace(/<\/(p|li)>/g, '\n'); return d.textContent.trim(); }
function _cxQuote(n) {
  const f = CONDITION_FX[n], info = (typeof CONDITION_INFO !== 'undefined' && CONDITION_INFO[n]) || null;
  if (!f || !f.show || !info) return [];
  const paras = _cxPlain(info.desc).split(/\n+/).map(s => s.trim()).filter(Boolean).filter(s => !/^While you have the .* condition, you experience/.test(s));
  if (f.show === true) return paras;
  return paras.filter(p => f.show.some(t => p.startsWith(t + '.')));
}
function cxSummary() {
  if (!currentChar) return [];
  const E = cxEffective(); if (!E.list.length && !E.off.length) return [];
  const L = [], nm = n => _cxName(n, E);
  const A = cxAttack(null);
  if (A.dis.length) L.push(['Your attack rolls', 'Disadvantage: ' + A.dis.join('; ')]);
  if (A.adv.length) L.push(['Your attack rolls', 'Advantage: ' + A.adv.join('; ')]);
  Object.entries(A.byAb).forEach(([ab, ns]) => L.push([`${_CX_AB[ab]} attack rolls`, 'Disadvantage: ' + ns.join(', ')]));
  const vsA = E.list.filter(n => CONDITION_FX[n]?.vs === 'adv'), vsD = E.list.filter(n => CONDITION_FX[n]?.vs === 'dis');
  if (vsA.length) L.push(['Attack rolls against you', 'Advantage: ' + vsA.map(nm).join(', ')]);
  if (vsD.length) L.push(['Attack rolls against you', 'Disadvantage: ' + vsD.map(nm).join(', ')]);
  E.list.filter(n => CONDITION_FX[n]?.vsText).forEach(n => L.push(['Attack rolls against you', `${CONDITION_FX[n].vsText} (${nm(n)})`]));
  const sv = {}, ck = {};
  Object.keys(_CX_AB).forEach(ab => {
    const s = typeof getConditionSaveEffect === 'function' ? getConditionSaveEffect(ab) : null;
    if (s && (s.autoFail || s.disadvantage)) { const k = (s.autoFail ? 'automatically fail' : 'Disadvantage') + ' - ' + s.sources.join(', '); (sv[k] = sv[k] || []).push(_CX_AB[ab]); }
    const c = typeof getConditionCheckEffect === 'function' ? getConditionCheckEffect(ab, null) : null;
    if (c && c.disadvantage) { const k = 'Disadvantage - ' + c.sources.join(', '); (ck[k] = ck[k] || []).push(_CX_AB[ab]); }
  });
  Object.entries(sv).forEach(([k, abs]) => L.push([`${abs.length === 6 ? 'All' : abs.join(' and ')} saving throws`, k]));
  Object.entries(ck).forEach(([k, abs]) => L.push([`${abs.length === 6 ? 'Ability' : abs.join(' and ')} checks`, k]));
  const z = E.list.filter(n => CONDITION_FX[n]?.speed0), h = E.list.filter(n => CONDITION_FX[n]?.speedHalf);
  if (z.length) L.push(['Speed', '0 - ' + z.map(nm).join(', ')]); else if (h.length) L.push(['Speed', 'halved - ' + h.join(', ')]);
  const ia = E.list.filter(n => CONDITION_FX[n]?.init === 'adv'), id = E.list.filter(n => CONDITION_FX[n]?.init === 'dis');
  if (ia.length) L.push(['Initiative', 'Advantage - ' + ia.map(nm).join(', ')]);
  if (id.length) L.push(['Initiative', 'Disadvantage - ' + id.map(nm).join(', ')]);
  E.list.filter(n => CONDITION_FX[n]?.resistAll).forEach(n => L.push(['Damage', `Resistance to all damage - ${n}`]));
  E.list.filter(n => CONDITION_FX[n]?.halfDmg).forEach(n => L.push(['Your damage', `half with weapon attacks and spells - ${n}`]));
  E.off.forEach(n => L.push([n, 'no effect: you have Immunity to it' + (E.list.some(x => (CONDITION_FX[x]?.condImm || []).includes(n)) ? ` (${E.list.find(x => (CONDITION_FX[x]?.condImm || []).includes(n))})` : '')]));
  E.list.forEach(n => _cxQuote(n).forEach(q => L.push([nm(n), q])));
  return L;
}
window.cxSummary = cxSummary;
function cxSummaryHtml(big) {
  const L = cxSummary(); if (!L.length) return '';
  const fs = big ? 14 : 11, hs = big ? 12 : 9;
  return `<div id="cx-summary" style="margin-top:8px;border:1px solid var(--amber);border-radius:var(--radius);padding:6px 10px;background:color-mix(in srgb, var(--amber) 6%, transparent)">
    <div style="font-family:var(--font-ui);font-size:${hs}px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;color:var(--amber);margin-bottom:4px">What your conditions do</div>
    ${L.map(([a, b]) => `<div style="font-family:var(--font-ui);font-size:${fs}px;color:var(--text2);line-height:1.5"><b style="color:var(--text)">${_cxE(a)}:</b> ${_cxE(b)}</div>`).join('')}</div>`;
}
window.cxSummaryHtml = cxSummaryHtml;
if (typeof renderConditions === 'function') {
  const _o = renderConditions;
  renderConditions = function () {
    const r = _o.apply(this, arguments);
    try {
      document.getElementById('cx-summary')?.remove();
      const grid = document.getElementById('conditions-grid'), h = cxSummaryHtml();
      if (grid && h) grid.insertAdjacentHTML('afterend', h);
    } catch (e) { console.warn('[conditions] summary', e); }
    return r;
  };
  window.renderConditions = renderConditions;
}
// the phone's Status window
['mOpenCond', 'mToggleCond'].forEach(fn => {
  const _o = window[fn]; if (typeof _o !== 'function') return;
  window[fn] = function () {
    const r = _o.apply(this, arguments);
    try {
      const m = document.getElementById('m-cond-modal'); if (!m) return r;
      m.querySelector('#cx-summary')?.remove();
      const h = cxSummaryHtml(true), g = m.querySelector('.m-grid2');
      if (h && g) g.insertAdjacentHTML('beforebegin', h.replace('margin-top:8px', 'margin:0 0 10px'));
    } catch (e) {}
    return r;
  };
});
// ── toggling a condition: everything it touches is redrawn; Incapacitated breaks Concentration ──
if (typeof toggleCondition === 'function') {
  const _o = toggleCondition;
  toggleCondition = function (cond) {
    const was = currentChar ? cxEffective().list.some(n => CONDITION_FX[n]?.breakConc) : false;
    const r = _o.apply(this, arguments);
    try {
      const E = cxEffective(), now = E.list.find(n => CONDITION_FX[n]?.breakConc);
      if (!was && now && currentChar?._concentrating && typeof clearConcentration === 'function') {
        const what = currentChar._concentrating.name || 'a spell';
        clearConcentration();
        toast(`Concentration on ${what} ends: ${_cxName(now, E)}`, 'warn');
      }
      recalcAll();
      if (typeof renderAttacksPanel === 'function') renderAttacksPanel();
      if (typeof renderActiveEffects === 'function') renderActiveEffects();
    } catch (e) { console.warn('[conditions] toggle', e); }
    return r;
  };
  window.toggleCondition = toggleCondition;
}
