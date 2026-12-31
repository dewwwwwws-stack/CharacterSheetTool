// ═══════════════════════════════════════════════════════════
// SPELL EFFECTS (step 36): spells that change your character get an
// Activate button (Active Effects panel on the main sheet, and in the spell
// window). While active they change AC, Speed, flying/climbing/swimming,
// resistances and immunities, advantage on saves/checks, weapon attacks,
// Temporary HP, Hit Point maximum and senses. Concentration spells fill in
// the Concentration tracker and end each other; a Long Rest ends effects
// shorter than 24 hours. Each entry is read from the spell's own text.
// ═══════════════════════════════════════════════════════════
// Field guide: ac (+AC), acMin (AC can't be lower than), speed (+ft), speedMult, fly/climb/swim ('walk' = equal to
// Speed, or feet), hover, resist/immune/condImm (lists), resistAll, resistAllExcept, immuneAll, advSaves/advChecks
// (ability keys or 'all'), saveBonus (+ to all saves), wAtk/wDmg (+ to weapon attack/damage), wDice [n,die,type]
// (extra damage on weapon hits), melee:true (wDice only on melee), tempHP (number or 'NdM+K'), hpMax, senses,
// lines (what it does, in words), choose {label, options, sets} - the pick fills the field named by sets,
// forms {Option: {...fields}} - pick one form, weapon:true - pick which weapon it affects,
// up {field: per-level or [[slot, value]...]} - how the slot level changes a field, instant:true - nothing lasts.
const _SFX_DMG = ['Acid', 'Cold', 'Fire', 'Lightning', 'Thunder'];
const _SFX_ALLDMG = ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'];
const _SFX_AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const SPELL_FX = {
  guidance: { lines: ['+1d4 to ability checks with the chosen skill'], choose: { label: 'Skill', options: 'skills', sets: 'note' } },
  resistance: { lines: ['Reduce damage of the chosen type by 1d4 (once per turn)'], choose: { label: 'Damage type', options: ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Lightning', 'Necrotic', 'Piercing', 'Poison', 'Radiant', 'Slashing', 'Thunder'], sets: 'note' } },
  shillelagh: { weapon: true, lines: ['Club or Quarterstaff: use your spellcasting ability for attack and damage; damage die d8 (d10 at level 5, d12 at 11, 2d6 at 17); can deal Force damage'] },
  // ── level 1 ──
  bless: { saveDice: '1d4', atkDice: '1d4', lines: ['+1d4 to attack rolls and saving throws'] },
  divine_favor: { wDice: [1, 4, 'Radiant'], lines: ['Your weapon attacks deal +1d4 Radiant damage'] },
  expeditious_retreat: { lines: ['Dash as a Bonus Action'] },
  false_life: { instant: true, tempHP: '2d4+4', up: { tempHPFlat: 5 } },
  heroism: { condImm: ['frightened'], lines: ['Immune to Frightened', 'Temporary Hit Points equal to your spellcasting modifier at the start of each of your turns'] },
  jump: { lines: ['Once per turn: jump up to 30 feet by spending 10 feet of movement'] },
  longstrider: { speed: 10 },
  mage_armor: { native: 'mage_armor' },
  protection_from_evil_and_good: { lines: ['Aberrations, Celestials, Elementals, Fey, Fiends and Undead have Disadvantage on attacks against you', "They can't possess, Charm or Frighten you"] },
  sanctuary: { lines: ['Attackers must succeed on a Wisdom save or choose a new target', 'Ends if you attack, cast a spell or deal damage'] },
  shield: { ac: 5, lines: ['+5 AC until the start of your next turn; no damage from Magic Missile'] },
  shield_of_faith: { ac: 2 },
  disguise_self: { lines: ['You look different (Investigation check vs your spell save DC to see through it)'] },
  feather_fall: { lines: ['Fall at 60 feet per round, no falling damage'] },
  // ── level 2 ──
  aid: { hpMax: 5, up: { hpMax: 5 }, lines: ['Current Hit Points rise by the same amount'] },
  alter_self: { forms: { 'Aquatic Adaptation': { swim: 'walk', lines: ['Breathe underwater'] }, 'Change Appearance': { lines: ['You look however you choose'] }, 'Natural Weapons': { lines: ['Natural weapons: 1d6 damage, use your spellcasting ability, magical'] } } },
  barkskin: { acMin: 17 },
  blur: { lines: ['Attack rolls against you have Disadvantage (not from Blindsight or Truesight)'] },
  darkvision: { senses: { darkvision: 150 } },
  enhance_ability: { choose: { label: 'Ability', options: ['str', 'dex', 'int', 'wis', 'cha'], sets: 'advChecks' } },
  enlarge_reduce: { forms: { Enlarge: { advChecks: ['str'], advSaves: ['str'], wDice: [1, 4, ''], lines: ['Size +1 category', 'Advantage on Strength checks and saves', 'Weapon and Unarmed Strike hits +1d4 damage'] }, Reduce: { disChecks: ['str'], disSaves: ['str'], wDice: [-1, 4, ''], lines: ['Size −1 category', 'Disadvantage on Strength checks and saves', 'Weapon and Unarmed Strike hits −1d4 damage (minimum 1)'] } } },
  invisibility: { lines: ['Invisible; ends when you attack, deal damage or cast a spell'] },
  magic_weapon: { weapon: true, wAtk: 1, wDmg: 1, up: { wAtk: [[3, 2], [6, 3]], wDmg: [[3, 2], [6, 3]] } },
  mirror_image: { lines: ['Three duplicates: when hit, roll a d6 per duplicate - 3+ hits a duplicate instead'] },
  pass_without_trace: { lines: ['+10 to Dexterity (Stealth) checks, no tracks'], skillBonus: { stealth: 10 } },
  protection_from_poison: { resist: ['Poison'], lines: ['Advantage on saves against being Poisoned'] },
  see_invisibility: { lines: ['You see Invisible creatures and objects, and into the Ethereal Plane'] },
  spider_climb: { climb: 'walk', lines: ['Walk on walls and ceilings'] },
  warding_bond: { ac: 1, saveBonus: 1, resistAll: true, lines: ['+1 AC and saves, Resistance to all damage (within 60 ft of the caster, who takes the same damage)'] },
  // ── level 3 ──
  beacon_of_hope: { advSaves: ['wis'], lines: ['Advantage on Wisdom saves and Death Saving Throws', 'Healing restores the maximum possible'] },
  fly: { fly: 60, hover: true },
  gaseous_form: { forms: { 'Misty cloud': { fly: 10, hover: true, speedZero: true, resist: ['Bludgeoning', 'Piercing', 'Slashing'], condImm: ['prone'], advSaves: ['str', 'dex', 'con'], lines: ["Can't talk, attack, cast spells or handle objects", 'Pass through narrow openings'] } } },
  haste: { ac: 2, speedMult: 2, advSaves: ['dex'], lines: ['One extra action each turn: Attack (one attack), Dash, Disengage, Hide or Utilize', 'When it ends: Incapacitated and Speed 0 until the end of your next turn'] },
  meld_into_stone: { lines: ['Merged with stone: undetectable by normal senses'] },
  nondetection: { lines: ["Can't be targeted by Divination spells or seen by scrying sensors"] },
  protection_from_energy: { choose: { label: 'Damage type', options: _SFX_DMG, sets: 'resist' } },
  water_breathing: { lines: ['Breathe underwater'] },
  water_walk: { lines: ['Walk on liquid surfaces'] },
  // ── level 4 ──
  aura_of_life: { resist: ['Necrotic'], lines: ["Your Hit Point maximum can't be reduced", 'Allies at 0 HP in the aura regain 1 HP'] },
  conjure_minor_elementals: { lines: ['Attacks against creatures in the 15-ft Emanation: +2d8 Acid, Cold, Fire or Lightning (+1d8 per slot level above 4)'] },
  death_ward: { lines: ['The first time you would drop to 0 HP you drop to 1 instead; negates one instant-kill effect'] },
  fire_shield: { forms: { 'Warm shield': { resist: ['Cold'], lines: ['A creature within 5 ft that hits you with a melee attack takes 2d8 Fire'] }, 'Chill shield': { resist: ['Fire'], lines: ['A creature within 5 ft that hits you with a melee attack takes 2d8 Cold'] } } },
  freedom_of_movement: { swim: 'walk', condImm: ['paralyzed', 'restrained'], lines: ['Ignore Difficult Terrain; magic can\'t reduce your Speed', 'Spend 5 ft to escape nonmagical restraints or a grapple'] },
  greater_invisibility: { lines: ['Invisible for the duration (attacking or casting doesn\'t end it)'] },
  stoneskin: { resist: ['Bludgeoning', 'Piercing', 'Slashing'] },
  mislead: { lines: ['Invisible, with an illusory double you control'] },
  heroes_feast: { resist: ['Poison'], condImm: ['frightened', 'poisoned'], hpMax: '2d10', lines: ['Lasts 24 hours'], long: true },
  true_seeing: { senses: { truesight: 120 } },
  wind_walk: { fly: 300, hover: true, resist: ['Bludgeoning', 'Piercing', 'Slashing'], condImm: ['prone'], lines: ['Only Dash or a Magic action to revert'] },
  holy_aura: { advSaves: ['all'], lines: ['Attack rolls against you have Disadvantage', 'Fiends and Undead that hit you: CON save or Blinded'] },
  mind_blank: { immune: ['Psychic'], condImm: ['charmed'], lines: ["Can't be read, sensed, located or observed by magic"], long: true },
  foresight: { advSaves: ['all'], advChecks: ['all'], lines: ['Advantage on all D20 Tests', 'Attack rolls against you have Disadvantage'] },
};
const _SFX_LONG_DUR = /24 h|day|Till|until|10 days|30 days/i;

function _sfxSpell(key) { return SRD_SPELL_LIST.find(s => s.key === key); }
function _sfxState() { if (!currentChar) return {}; if (!currentChar._spellFx) currentChar._spellFx = {}; return currentChar._spellFx; }
function _sfxResolve(v, lv, base) {
  if (Array.isArray(v) && Array.isArray(v[0])) { let r = null; v.forEach(([m, x]) => { if (lv >= m) r = x; }); return r; }
  return v;
}
// Effective fields of one active spell effect (form, choice and slot level applied)
function _sfxFields(key, st) {
  const D = SPELL_FX[key]; const sp = _sfxSpell(key); if (!D || !sp) return null;
  const f = JSON.parse(JSON.stringify(Object.assign({}, D, (D.forms && st.form && D.forms[st.form]) || {})));
  if (D.forms && st.form && D.lines && D.forms[st.form].lines) f.lines = [...D.lines, ...D.forms[st.form].lines];
  const lv = st.level || sp.level, extra = Math.max(0, lv - sp.level), U = D.up || {};
  if (U.tempHP && typeof f.tempHP === 'number') f.tempHP += U.tempHP * extra;
  if (U.hpMax) f.hpMax = (f.hpMax || 0) + U.hpMax * extra;
  if (U.speed) f.speed = (f.speed || 0) + U.speed * extra;
  ['wAtk', 'wDmg'].forEach(k => { if (U[k]) { const r = _sfxResolve(U[k], lv); if (r != null) f[k] = r; } });
  if (U.wDiceN && f.wDice) { const r = _sfxResolve(U.wDiceN, lv); if (r != null) f.wDice[0] = r; }
  const ch = st.choice;
  if (D.choose && ch) {
    if (D.choose.sets === 'resist') f.resist = [...(f.resist || []), ch];
    else if (D.choose.sets === 'advChecks') f.advChecks = [...(f.advChecks || []), ch];
    else if (D.choose.sets === 'wDiceType' && f.wDice) f.wDice[2] = ch;
    else if (D.choose.sets === 'note') f.lines = (f.lines || []).map((l, i) => i === 0 ? l + ': ' + ch : l);
  }
  return f;
}
function _sfxActive() {
  const S = _sfxState(); const out = [];
  Object.keys(S).forEach(k => { const st = S[k]; if (!st || !st.on) return; const f = _sfxFields(k, st); if (f && !f.native) out.push({ key: k, st, f, name: _sfxSpell(k)?.name || k }); });
  return out;
}
window._sfxActive = _sfxActive;
function _sfxIsBuff(key) { return !!SPELL_FX[key] && !SPELL_FX[key].native; }

// ── speed ──
function _sfxSpeed(final) {
  let v = final;
  const A = _sfxActive();
  if (A.some(a => a.f.speedZero)) return 0;
  A.forEach(a => { v += a.f.speed || 0; });
  A.forEach(a => { if (a.f.speedMult) v = v * a.f.speedMult; });
  return Math.max(0, v);
}
function _sfxMove(kind, walk) {
  let best = 0; _sfxActive().forEach(a => { const x = a.f[kind]; if (!x) return; const n = x === 'walk' ? walk : +x; if (n > best) best = n; });
  return best;
}
function _sfxMoveName(kind) { const a = _sfxActive().find(a => a.f[kind]); return a ? a.name : 'Spell'; }
function _sfxSpeedParts(parts, walk) {
  ['climb', 'swim'].forEach(kind => {
    const n = _sfxMove(kind, walk); if (!n) return;
    const label = kind[0].toUpperCase() + kind.slice(1);
    const cur = parts.find(p => p.label === label);
    if (!cur) parts.push({ label, val: n, note: ` (${_sfxMoveName(kind)})` });
    else if (n > cur.val) { cur.val = n; cur.note = ` (${_sfxMoveName(kind)})`; }
  });
  const fly = parts.find(p => p.label === 'Fly');
  if (fly && _sfxActive().some(a => a.f.hover && a.f.fly) && !/hover/.test(fly.note)) fly.note += ' (hover)';
}
// ── AC ──
function _sfxACCandidates() { const out = []; _sfxActive().forEach(a => { if (a.f.acMin) out.push({ val: a.f.acMin, label: `${a.name} ${a.f.acMin}` }); }); return out; }
function _sfxACBonus() { let val = 0; const labels = []; _sfxActive().forEach(a => { if (a.f.ac) { val += a.f.ac; labels.push(`${a.name} +${a.f.ac}`); } }); return { val, labels }; }
// ── resistances, immunities, condition immunities ──
function _sfxDefenses() {
  if (!currentChar) return;
  if (!currentChar.damageStates) currentChar.damageStates = {};
  const ds = currentChar.damageStates, A = _sfxActive();
  const want = {}, labels = [];
  const add = (t, state, who) => { const k = String(t).toLowerCase(); if (want[k] === 'immune') return; want[k] = state; labels.push({ type: k, label: who }); };
  A.forEach(a => {
    (a.f.resist || []).forEach(t => add(t, 'resistant', a.name));
    if (a.f.resistAll) _SFX_ALLDMG.forEach(t => add(t, 'resistant', a.name));
    if (a.f.resistAllExcept) _SFX_ALLDMG.filter(t => !a.f.resistAllExcept.includes(t)).forEach(t => add(t, 'resistant', a.name));
  });
  A.forEach(a => { (a.f.immune || []).forEach(t => { want[String(t).toLowerCase()] = 'immune'; }); if (a.f.immuneAll) _SFX_ALLDMG.forEach(t => { want[t.toLowerCase()] = 'immune'; }); });
  const prev = currentChar._sfxDmgAuto || {};
  Object.keys(prev).forEach(t => { if (!want[t] && ds[t] === prev[t]) delete ds[t]; });
  const claimed = {};
  Object.keys(want).forEach(t => {
    if (prev[t]) { claimed[t] = want[t]; ds[t] = (ds[t] === 'immune' && want[t] !== 'immune' && prev[t] !== 'immune') ? 'immune' : want[t]; return; }
    if (ds[t] === want[t] || ds[t] === 'immune') return;      // the player's own (or a stronger) state stays theirs
    ds[t] = want[t]; claimed[t] = want[t];
  });
  if (Object.keys(claimed).length) currentChar._sfxDmgAuto = claimed; else delete currentChar._sfxDmgAuto;
  if (typeof setResistanceSourceLabels === 'function') { try { setResistanceSourceLabels('spellfx', labels); } catch (e) {} }
  const cs = typeof getConditionStates === 'function' ? getConditionStates() : (currentChar.conditionStates = currentChar.conditionStates || {});
  const wantC = {}; A.forEach(a => (a.f.condImm || []).forEach(c => { wantC[c] = 'immune'; }));
  const prevC = currentChar._sfxCondAuto || {};
  Object.keys(prevC).forEach(c => { if (!wantC[c] && cs[c] === 'immune') delete cs[c]; });
  Object.keys(wantC).forEach(c => { cs[c] = 'immune'; });
  if (Object.keys(wantC).length) currentChar._sfxCondAuto = wantC; else delete currentChar._sfxCondAuto;
  if (Object.keys(wantC).length || Object.keys(prevC).length) currentChar.conditionImmunities = Object.keys(cs).filter(k => cs[k] === 'immune');
}
// ── senses ──
function _sfxSenses() {
  if (!currentChar) return;
  const F = { darkvision: '_darkvision', blindsight: '_blindsight', truesight: '_truesight', tremorsense: '_tremorsense' };
  _sfxActive().forEach(a => Object.entries(a.f.senses || {}).forEach(([s, ft]) => { if (F[s]) currentChar[F[s]] = Math.max(parseInt(currentChar[F[s]]) || 0, ft); }));
}
// ── HP maximum (Aid, Heroes' Feast) ──
// ── advantage on saves and checks, save bonus ──
(function () {
  if (typeof _getMagicItemD20Sources === 'function') {
    const _o = _getMagicItemD20Sources;
    _getMagicItemD20Sources = function (ability, effectKey) {
      const r = _o.apply(this, arguments);
      const field = { advSaves: 'advSaves', disSaves: 'disSaves', advChecks: 'advChecks', disChecks: 'disChecks' }[effectKey];
      if (field) _sfxActive().forEach(a => { const l = a.f[field] || []; if ((l.includes('all') || l.includes(ability)) && !r.includes(a.name)) r.push(a.name); });
      return r;
    };
  }
  if (typeof getMagicItemSaveBonusByAbility === 'function') {
    const _s = getMagicItemSaveBonusByAbility;
    getMagicItemSaveBonusByAbility = function (ability) { return _s.apply(this, arguments) + _sfxActive().reduce((t, a) => t + (a.f.saveBonus || 0), 0); };
    window.getMagicItemSaveBonusByAbility = getMagicItemSaveBonusByAbility;
  }
})();
// ── weapon attacks ──
(function () {
  if (typeof calcWeaponAttack !== 'function') return;
  const _w = calcWeaponAttack;
  calcWeaponAttack = function (entry) {
    const r = _w.apply(this, arguments);
    try {
      _sfxActive().forEach(a => {
        const f = a.f;
        if (!(f.wAtk || f.wDmg || f.wDice || f.atkDice)) return;
        if (f.weapon && a.st.weapon && a.st.weapon !== (entry.name || entry.weaponKey)) return;
        if (f.melee && r.isRanged) return; if (f.ranged && !r.isRanged) return;
        if (f.wAtk) r.atkBonus += f.wAtk;
        if (f.wDmg) { r.dmgStr = String(r.dmgStr).replace(/^(\d+d\d+)([+-]\d+)?/, (m, d, b) => { const n = (parseInt(b) || 0) + f.wDmg; return d + (n >= 0 ? '+' : '') + n; }); }
        const bits = [];
        if (f.wAtk || f.wDmg) bits.push(`+${f.wAtk || f.wDmg}`);
        if (f.wDice) bits.push(`${f.wDice[0] < 0 ? '−' : '+'}${Math.abs(f.wDice[0])}d${f.wDice[1]}${f.wDice[2] ? ' ' + f.wDice[2] : ''}`);
        if (f.atkDice) bits.push(`+${f.atkDice} to hit`);
        r.notes = r.notes || []; r.notes.push(`${a.name}: ${bits.join(', ')}`);
      });
    } catch (e) {}
    return r;
  };
  window.calcWeaponAttack = calcWeaponAttack;
})();
// skill bonus (Pass without Trace +10 Stealth) - shown with the other skill notes
function _sfxSkillBonus(skillKey) { return _sfxActive().reduce((t, a) => t + ((a.f.skillBonus || {})[skillKey] || 0), 0); }
window._sfxSkillBonus = _sfxSkillBonus;

// ── slots ──
function _sfxSpendSlot(level) {
  const s = computeSpellSlotsForChar(currentChar); if (!currentChar.spell_slots_used) currentChar.spell_slots_used = {};
  const L = s.levels.find(l => l.level === level);
  if (L && L.used < L.max) { for (let i = 0; i < L.max; i++) if (!currentChar.spell_slots_used[`slot_${level}_${i}`]) { currentChar.spell_slots_used[`slot_${level}_${i}`] = true; return 'slot'; } }
  if (s.warlock && s.warlock.slotLevel === level && s.warlock.used < s.warlock.max) { for (let i = 0; i < s.warlock.max; i++) if (!currentChar.spell_slots_used[`pact_slot_${i}`]) { currentChar.spell_slots_used[`pact_slot_${i}`] = true; return 'pact'; } }
  return null;
}
function _sfxSlotLevels(sp) {
  const s = computeSpellSlotsForChar(currentChar); const out = new Set();
  s.levels.forEach(l => { if (l.level >= sp.level && l.used < l.max) out.add(l.level); });
  if (s.warlock && s.warlock.slotLevel >= sp.level && s.warlock.used < s.warlock.max) out.add(s.warlock.slotLevel);
  return [...out].sort((a, b) => a - b);
}
function _sfxSetHP(cur, temp) {
  const c = document.getElementById('hp-current'), t = document.getElementById('hp-temp');
  if (cur != null) { currentChar.hp_current = cur; if (c) c.value = cur; }
  if (temp != null) { currentChar.hp_temp = temp; if (t) t.value = temp; }
  try { if (typeof clampCurrentHP === 'function') clampCurrentHP(); } catch (e) {}
}
function _sfxRoll(expr) { const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(String(expr)); if (!m) return +expr || 0; let t = +(m[3] || 0); for (let i = 0; i < +m[1]; i++) t += 1 + Math.floor(Math.random() * +m[2]); return t; }

// ── activate / end ──
function sfxActivate(key, opts) {
  if (!currentChar) return;
  opts = opts || {};
  const D = SPELL_FX[key], sp = _sfxSpell(key); if (!D || !sp) return;
  if (D.native === 'mage_armor') { if (!isEffectActive('mage_armor')) toggleActiveEffect('mage_armor'); return; }
  const lv = Math.max(sp.level, parseInt(opts.level) || sp.level);
  const st = { on: true, level: lv, form: opts.form || (D.forms ? Object.keys(D.forms)[0] : null), choice: opts.choice || null, weapon: opts.weapon || null, at: Date.now(), conc: !!sp.conc };
  let spent = null;
  if (opts.useSlot && sp.level > 0) { spent = _sfxSpendSlot(lv); if (!spent) toast(`No level ${lv} spell slot left - activated without spending one`, 'warn'); }
  // Concentration: only one at a time
  if (sp.conc) {
    Object.entries(_sfxState()).forEach(([k, s]) => { if (k !== key && s?.on && s.conc) { s.on = false; } });
    if (typeof setConcentrationSpell === 'function') setConcentrationSpell(key, sp.name);
  }
  const f = _sfxFields(key, st);
  // Temporary Hit Points (keep the higher amount) and HP maximum increases
  if (f.tempHP != null) {
    let t = typeof f.tempHP === 'number' ? f.tempHP : _sfxRoll(f.tempHP);
    if (D.up?.tempHPFlat) t += D.up.tempHPFlat * Math.max(0, lv - sp.level);
    _sfxSetHP(null, Math.max(parseInt(currentChar.hp_temp) || 0, t));
    toast(`${sp.name}: ${t} Temporary Hit Points`, 'ok');
  }
  if (f.hpMax) { const n = typeof f.hpMax === 'number' ? f.hpMax : _sfxRoll(f.hpMax); st.hpMax = n; if (f.hpMaxOnly) st.hpMaxOnly = true; else st._hpPending = n; if (typeof f.hpMax !== 'number') toast(`${sp.name}: Hit Point maximum +${n}`, 'ok'); }
  if (!D.instant) _sfxState()[key] = st;
  else if (f.tempHP == null) toast(`${sp.name} cast`, 'ok');
  _sfxRefresh();
}
window.sfxActivate = sfxActivate;
function sfxEnd(key, silent) {
  const st = _sfxState()[key]; if (!st) return;
  const _lostHp = st.hpMaxOnly ? 0 : (st.hpMax || 0);
  if (st.conc && currentChar._concentrating?.key === key && typeof clearConcentration === 'function') { _sfxClearing = true; try { clearConcentration(); } finally { _sfxClearing = false; } }
  delete _sfxState()[key];
  if (_lostHp) _sfxAfterHp = -_lostHp;
  else if (st.hpMaxOnly) setTimeout(() => { try { recalcAll(); const mx = currentChar.hp_max; if (mx != null && (parseInt(currentChar.hp_current) || 0) > mx) _sfxSetHP(mx, null); } catch (e) {} }, 0);
  if (!silent) _sfxRefresh();
}
let _sfxAfterHp = 0;
window.sfxEnd = sfxEnd;
let _sfxClearing = false;
function _sfxRefresh() {
  Object.values(_sfxState()).forEach(s => { if (s && s._hpPending) { _sfxAfterHp += s._hpPending; delete s._hpPending; } });
  try { if (typeof refreshAutoHPMax === 'function') refreshAutoHPMax(); } catch (e) {}
  try { recalcAll(); } catch (e) {}
  if (_sfxAfterHp) { const d = _sfxAfterHp; _sfxAfterHp = 0; const mx = document.getElementById('hp-max'); if (mx && currentChar.hp_max != null) mx.value = currentChar.hp_max; _sfxSetHP(Math.max(0, Math.min((parseInt(currentChar.hp_current) || 0) + d, d > 0 ? Infinity : (currentChar.hp_max || Infinity))), null); }
  try { renderActiveEffects(); } catch (e) {}
  try { if (typeof renderAttacksPanel === 'function') renderAttacksPanel(); } catch (e) {}
  try { if (typeof renderSpellSlots === 'function') renderSpellSlots(); } catch (e) {}
  try { if (typeof renderHP === 'function') renderHP(); } catch (e) {}
  debouncedSave();
}
(function () {
  if (typeof clearConcentration === 'function') {
    const _c = clearConcentration;
    clearConcentration = function () {
      const r = _c.apply(this, arguments);
      if (!_sfxClearing && currentChar) { let any = false; Object.entries(_sfxState()).forEach(([k, s]) => { if (s?.on && s.conc) { sfxEnd(k, true); any = true; } }); if (any) _sfxRefresh(); }
      return r;
    };
    window.clearConcentration = clearConcentration;
  }
  if (typeof doLongRest === 'function') {
    const _l = doLongRest;
    doLongRest = function () {
      if (currentChar) Object.keys(_sfxState()).forEach(k => { const sp = _sfxSpell(k); if (!(SPELL_FX[k]?.long || _SFX_LONG_DUR.test(sp?.duration || ''))) sfxEnd(k, true); });
      return _l.apply(this, arguments);
    };
    window.doLongRest = doLongRest;
  }
})();

// ── which buff spells this character can cast ──
function _sfxCastable() {
  let rows = [];
  try { rows = buildKnownSpellRows(); } catch (e) {}
  const keys = new Set(rows.map(r => r.key).filter(k => _sfxIsBuff(k) || k === 'mage_armor'));
  Object.keys(_sfxState()).forEach(k => keys.add(k));
  return [...keys].map(k => _sfxSpell(k)).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}
// ── panel on the main sheet ──
function _sfxEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function _sfxSummary(f) {
  const L = [];
  if (f.ac) L.push(`+${f.ac} AC`);
  if (f.acMin) L.push(`AC at least ${f.acMin}`);
  if (f.speed) L.push(`Speed +${f.speed} ft`);
  if (f.speedMult) L.push('Speed doubled');
  if (f.speedZero) L.push('Speed 0');
  if (f.fly) L.push(`Fly ${f.fly === 'walk' ? '= Speed' : f.fly + ' ft'}${f.hover ? ' (hover)' : ''}`);
  if (f.climb) L.push(`Climb ${f.climb === 'walk' ? '= Speed' : f.climb + ' ft'}`);
  if (f.swim) L.push(`Swim ${f.swim === 'walk' ? '= Speed' : f.swim + ' ft'}`);
  if (f.resistAll) L.push('Resistance to all damage');
  if (f.resistAllExcept) L.push(`Resistance to all damage except ${f.resistAllExcept.join(', ')}`);
  if ((f.resist || []).length) L.push(`Resistance: ${f.resist.join(', ')}`);
  if (f.immuneAll) L.push('Immunity to all damage');
  if ((f.immune || []).length) L.push(`Immunity: ${f.immune.join(', ')}`);
  if ((f.condImm || []).length) L.push(`Immune to ${f.condImm.map(c => c[0].toUpperCase() + c.slice(1)).join(', ')}`);
  const ab = l => l.map(x => x === 'all' ? 'all' : x.toUpperCase()).join(', ');
  if ((f.advSaves || []).length) L.push(`Advantage on ${ab(f.advSaves)} saves`);
  if ((f.advChecks || []).length) L.push(`Advantage on ${ab(f.advChecks)} checks`);
  if (f.saveBonus) L.push(`+${f.saveBonus} to saves`);
  if (f.saveDice) L.push(`+${f.saveDice} to saves`);
  if (f.atkDice) L.push(`+${f.atkDice} to attacks`);
  if (f.wAtk || f.wDmg) L.push(`Weapon +${f.wAtk || f.wDmg}${f.wAtk && f.wDmg ? ' to hit and damage' : f.wAtk ? ' to hit' : ' damage'}`);
  if (f.wDice) L.push(`${f.melee ? 'Melee weapon' : 'Weapon'} hits ${f.wDice[0] < 0 ? '−' : '+'}${Math.abs(f.wDice[0])}d${f.wDice[1]}${f.wDice[2] ? ' ' + f.wDice[2] : ''}`);
  if (typeof f.hpMax === 'number' && f.hpMax) L.push(`HP max +${f.hpMax}`);
  Object.entries(f.senses || {}).forEach(([s, ft]) => L.push(`${s[0].toUpperCase() + s.slice(1)} ${ft} ft`));
  (f.lines || []).forEach(l => L.push(l));
  return L;
}
function _sfxChoiceOptions(D) {
  const o = D.choose?.options;
  if (o === 'skills') return (typeof SKILLS !== 'undefined' ? SKILLS.map(s => s.name) : []);
  return o || [];
}
function _sfxPicker(key, idp) {
  const D = SPELL_FX[key], sp = _sfxSpell(key); if (!D || !sp) return '';
  const p = [];
  if (D.forms) p.push(`<select id="${idp}-form" class="info-input" style="width:auto;font-size:max(11px,var(--fmin,0px))">${Object.keys(D.forms).map(x => `<option>${_sfxEsc(x)}</option>`).join('')}</select>`);
  if (D.choose) p.push(`<select id="${idp}-choice" class="info-input" style="width:auto;font-size:max(11px,var(--fmin,0px))"><option value="">${_sfxEsc(D.choose.label)}…</option>${_sfxChoiceOptions(D).map(x => `<option value="${_sfxEsc(x)}">${_sfxEsc(_SFX_AB.includes(x) ? x.toUpperCase() : x)}</option>`).join('')}</select>`);
  if (D.weapon) p.push(`<select id="${idp}-weapon" class="info-input" style="width:auto;font-size:max(11px,var(--fmin,0px))"><option value="">Which weapon…</option>${(currentChar.weapons || []).map(w => `<option value="${_sfxEsc(w.name || w.weaponKey)}">${_sfxEsc(w.name || w.weaponKey)}</option>`).join('')}</select>`);
  if (sp.level > 0) {
    // Spend the lowest slot available. The level picker only appears when the spell
    // actually does more at a higher level (it has "Using a Higher-Level Spell Slot" text).
    const lvls = _sfxSlotLevels(sp);
    const scales = !!D.up || /higher-level spell slot|slot level above/i.test(sp.descFull || '') || (typeof SPELL_UPCAST !== 'undefined' && !!SPELL_UPCAST[key]);
    const opts = lvls.length ? lvls : [sp.level];
    if (scales && opts.length > 1) p.push(`<select id="${idp}-level" class="info-input" style="width:auto;font-size:max(11px,var(--fmin,0px))">${opts.map(l => `<option value="${l}">Level ${l}</option>`).join('')}</select>`);
    else p.push(`<input type="hidden" id="${idp}-level" value="${opts[0]}">`);
  }
  return p.join(' ');
}
function sfxActivateFrom(key, idp) {
  const g = s => document.getElementById(idp + '-' + s);
  const D = SPELL_FX[key];
  if (D?.choose && !g('choice')?.value) { toast(`Choose ${D.choose.label.toLowerCase()} first`, 'warn'); return; }
  sfxActivate(key, { form: g('form')?.value, choice: g('choice')?.value || null, weapon: g('weapon')?.value || null, level: g('level')?.value, useSlot: true });
}
window.sfxActivateFrom = sfxActivateFrom;
function _sfxPanelHtml() {
  const A = Object.entries(_sfxState()).filter(([k, s]) => s?.on);
  const castable = _sfxCastable().filter(sp => !(_sfxState()[sp.key]?.on) && !(sp.key === 'mage_armor'));
  if (!A.length && !castable.length) return '';
  let h = `<div id="sfx-box" style="margin-top:8px;border-top:1px solid var(--border);padding-top:8px">
    <div style="font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));font-weight:600;letter-spacing:calc(.5px*var(--track,1));color:var(--text3);text-transform:var(--caps,uppercase);margin-bottom:6px">Spell effects</div>`;
  A.forEach(([k, st]) => {
    const sp = _sfxSpell(k); const f = _sfxFields(k, st); if (!sp || !f) return;
    const tags = [st.level > sp.level ? `level ${st.level}` : '', st.form || '', st.choice ? (_SFX_AB.includes(st.choice) ? st.choice.toUpperCase() : st.choice) : '', st.weapon || '', st.conc ? 'Concentration' : ''].filter(Boolean).join(' · ');
    h += `<div class="sfx-card" data-sfx="${k}" style="border:1px solid var(--accent);border-radius:var(--radius);padding:6px 8px;margin-bottom:6px;background:var(--bg3)">
      <div style="display:flex;align-items:center;gap:6px"><span style="font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));color:var(--accent);font-weight:600;cursor:pointer" onclick="openSpellDetailModal('${k}','${_sfxEsc(sp.name)}')">✦ ${_sfxEsc(sp.name)}</span>
      <span style="font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));color:var(--text3)">${_sfxEsc(tags)}</span>
      <button class="tbtn" style="margin-left:auto;font-size:max(9px,var(--fmin,0px));padding:1px 8px;color:var(--red);border-color:var(--red)" onclick="sfxEnd('${k}')">End</button></div>
      <div style="font-family:var(--font-body);font-size:max(12px,var(--fmin,0px));color:var(--text2);line-height:1.5;margin-top:3px">${_sfxSummary(f).map(_sfxEsc).join(' · ')}</div></div>`;
  });
  if (castable.length) {
    h += `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
      <select id="sfx-add" class="info-input" style="width:auto;font-size:max(11px,var(--fmin,0px))" onchange="_sfxPickerShow(this.value)"><option value="">Activate a spell…</option>${castable.map(sp => `<option value="${sp.key}">${_sfxEsc(sp.name)}${sp.level ? ' (' + sp.level + ')' : ''}</option>`).join('')}</select>
      <span id="sfx-add-opts" style="display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center"></span></div>`;
  }
  return h + '</div>';
}
function _sfxPickerShow(key) {
  const el = document.getElementById('sfx-add-opts'); if (!el) return;
  if (!key) { el.innerHTML = ''; return; }
  if (key === 'mage_armor') { el.innerHTML = ''; toggleActiveEffect('mage_armor'); return; }
  el.innerHTML = `<button type="button" class="tbtn sfx-info" title="Open the spell" aria-label="Open the spell" style="font-size:max(11px,var(--fmin,0px));padding:1px 7px;border-radius:50%;font-family:var(--font-ui);font-weight:700;font-style:italic" onclick="openSpellDetailModal('${key}',(SRD_SPELL_LIST.find(s=>s.key==='${key}')||{}).name)">i</button> ` + _sfxPicker(key, 'sfxp') + ` <button class="tbtn" style="font-size:max(10px,var(--fmin,0px));padding:2px 10px;color:var(--accent);border-color:var(--accent)" onclick="sfxActivateFrom('${key}','sfxp')">Activate</button>`;
}
window._sfxPickerShow = _sfxPickerShow;
(function () {
  if (typeof renderActiveEffects !== 'function') return;
  const _r = renderActiveEffects;
  renderActiveEffects = function () {
    const r = _r.apply(this, arguments);
    try {
      const panel = document.getElementById('active-effects-panel'); const strip = document.getElementById('active-effects-strip');
      if (!panel || !strip || !currentChar) return r;
      document.getElementById('sfx-box')?.remove();
      const html = _sfxPanelHtml();
      if (html) { panel.style.display = ''; strip.insertAdjacentHTML('afterend', html); }
    } catch (e) {}
    return r;
  };
  window.renderActiveEffects = renderActiveEffects;
})();
// ── Activate button in the spell window ──
(function () {
  if (typeof renderSpellDetailBody !== 'function') return;
  const _r = renderSpellDetailBody;
  renderSpellDetailBody = function (sp, castLevel) {
    const r = _r.apply(this, arguments);
    try {
      if (!sp || !currentChar || !(_sfxIsBuff(sp.key) || sp.key === 'mage_armor') || window._previewMode) return r;
      const el = document.getElementById('spell-detail-body'); if (!el) return r;
      const st = _sfxState()[sp.key];
      const box = document.createElement('div');
      box.className = 'sfx-detail';
      box.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px';
      if (st?.on) box.innerHTML = `<span style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--accent)">✦ Active on you</span><button class="tbtn" style="font-size:max(10px,var(--fmin,0px));padding:2px 10px;color:var(--red);border-color:var(--red)" onclick="sfxEnd('${sp.key}');renderSpellDetailBody(SRD_SPELL_LIST.find(s=>s.key==='${sp.key}'),${castLevel || sp.level})">End effect</button>`;
      else {
        box.innerHTML = (sp.key === 'mage_armor' ? '' : _sfxPicker(sp.key, 'sfxd')) + ` <button class="tbtn" style="font-size:max(10px,var(--fmin,0px));padding:2px 10px;color:var(--accent);border-color:var(--accent)" onclick="${sp.key === 'mage_armor' ? "toggleActiveEffect('mage_armor')" : `sfxActivateFrom('${sp.key}','sfxd')`};renderSpellDetailBody(SRD_SPELL_LIST.find(s=>s.key==='${sp.key}'),${castLevel || sp.level})">✦ Activate on me</button>`;
        const lvSel = box.querySelector('#sfxd-level'); if (lvSel && lvSel.options && castLevel && [...lvSel.options].some(o => +o.value === castLevel)) lvSel.value = String(castLevel);
      }
      el.insertBefore(box, el.firstChild);
    } catch (e) {}
    return r;
  };
  window.renderSpellDetailBody = renderSpellDetailBody;
})();
function _sfxHpNow() { try { return _sfxActive().reduce((s, a) => s + (a.st.hpMax || 0), 0); } catch (e) { return 0; } }
window._sfxHpNow = _sfxHpNow;
(function () {
  if (typeof getOrderSkillBonus !== 'function') return;
  const _g = getOrderSkillBonus;
  getOrderSkillBonus = function (skillKey) { return _g.apply(this, arguments) + _sfxSkillBonus(skillKey); };
  window.getOrderSkillBonus = getOrderSkillBonus;
})();
