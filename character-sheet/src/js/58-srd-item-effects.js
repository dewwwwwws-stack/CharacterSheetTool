// ═══════════════════════════════════════════════════════════════════════
// SRD ITEM EFFECTS - what SRD 5.2 magic items do to the sheet, for the
// items whose catalogue entry had no effect fields. Read from each item's
// SRD text; merged into the catalogue entry at load (an entry's own fields
// win). Field meanings: see ITEM EFFECTS (module 37) and SPELL EFFECTS
// (module 31). Two fields are added here:
//   speedMin   Speed becomes at least this much (Boots of Striding and Springing)
//   wDmgIf     { names: [...weapon names], dmg }: + damage with those weapons
// Items that only do something in the story (bags, decks, summoning horns)
// keep their text and need nothing here.
// ═══════════════════════════════════════════════════════════════════════
const SRD_ITEM_FX = {
  belt_of_giant_strength: { versions: [
    ['hill', 'Belt of Giant Strength (Hill)', 'rare', 21], ['frost', 'Belt of Giant Strength (Frost)', 'very rare', 23],
    ['stone', 'Belt of Giant Strength (Stone)', 'very rare', 23], ['fire', 'Belt of Giant Strength (Fire)', 'very rare', 25],
    ['cloud', 'Belt of Giant Strength (Cloud)', 'legendary', 27], ['storm', 'Belt of Giant Strength (Storm)', 'legendary', 29],
  ].map(([id, name, rarity, str]) => ({ id, label: name.replace(/^.*\((.*)\)$/, '$1'), name, rarity, fx: { p: { scores: { str } } } })) },
  boots_of_striding_and_springing: { fx: { p: { speedMin: 30 }, notes: ['Speed is not reduced by carrying too much or by Heavy Armor', 'Once per turn: jump up to 30 ft for 10 ft of movement'] } },
  bracers_of_archery: { fx: { p: { wDmgIf: { names: ['Longbow', 'Shortbow'], dmg: 2 } }, notes: ['Proficiency with the Longbow and Shortbow'] } },
  gloves_of_swimming_and_climbing: { fx: { p: { climb: 'walk', swim: 'walk' }, notes: ['+5 to Strength (Athletics) checks made to climb or swim'] } },
  eyes_of_the_eagle: { fx: { p: { skillAdv: ['perception'] }, notes: ['Advantage on Wisdom (Perception) checks that rely on sight'] } },
  eyes_of_minute_seeing: { fx: { notes: ['Darkvision within 1 ft; Advantage on Intelligence (Investigation) checks to examine something within 1 ft'] } },
  cloak_of_displacement: { fx: { notes: ['Attack rolls against you have Disadvantage; stops until the start of your next turn when you take damage'] } },
  gloves_of_missile_snaring: { fx: { notes: ['Reaction when hit by a Ranged or Thrown weapon: reduce the damage by 1d10 + your Dexterity modifier'] } },
  mantle_of_spell_resistance: { fx: { notes: ['Advantage on saving throws against spells'] } },
  ring_of_spell_turning: { fx: { notes: ['Advantage on saving throws against spells; a spell of level 7 or lower has no effect on you on a success'] } },
  necklace_of_adaptation: { fx: { notes: ['You can breathe normally in any environment', 'Advantage on saving throws to avoid or end the Poisoned condition'] } },
  periapt_of_health: { charges: { max: 1, recovery: 'dawn' }, fx: { u: { heal: '2d4+2' }, notes: ['Advantage on saving throws to avoid or end the Poisoned condition'] } },
  periapt_of_wound_closure: { fx: { notes: ['Death Saving Throws: a roll of 9 or lower counts as 10', 'Hit Point Dice spent to heal restore double'] } },
  pearl_of_power: { charges: { max: 1, recovery: 'dawn' }, fx: { notes: ['Magic action: regain one expended spell slot of level 3 or lower'] } },
  ring_of_warmth: { fx: { notes: ['Cold damage you take is reduced by 2d8', 'Unharmed by temperatures of 0 °F or lower'] } },
  ring_of_free_action: { fx: { notes: ['Difficult Terrain costs no extra movement', 'Magic can\'t reduce your Speeds or give you the Paralyzed or Restrained condition'] } },
  ring_of_feather_falling: { fx: { notes: ['When you fall you descend 60 ft per round and take no falling damage'] } },
  ring_of_regeneration: { fx: { notes: ['Regain 1d6 Hit Points every 10 minutes while you have at least 1 Hit Point'] } },
  broom_of_flying: { fx: { u: { fly: 50, hover: true }, notes: ['Fly Speed 30 ft while carrying over 200 lb'] } },
  potion_of_speed: { fx: { u: { ac: 2, speedMult: 2, advSaves: ['dex'] }, notes: ['Haste for 1 minute (no Concentration, no lethargy afterwards): one extra Attack (one attack only), Dash, Disengage, Hide or Utilize action each turn'] } },
  potion_of_growth: { fx: { u: { advChecks: ['str'], advSaves: ['str'], wDice: [1, 4, ''] }, notes: ['Enlarge for 10 minutes: one size larger, weapon hits +1d4 damage'] } },
  potion_of_diminution: { fx: { u: { disChecks: ['str'], disSaves: ['str'], wDice: [-1, 4, ''] }, notes: ['Reduce for 1d4 hours: one size smaller, weapon hits −1d4 damage (minimum 1)'] } },
  potion_of_gaseous_form: { desc: 'When you drink this potion, you gain the effect of the Gaseous Form spell for 1 hour (no Concentration required) or until you end the effect as a Bonus Action.',
    fx: { u: { fly: 10, hover: true, resist: ['Bludgeoning', 'Piercing', 'Slashing'], condImm: ['prone'], advSaves: ['str', 'dex', 'con'] }, notes: ['Gaseous Form: you can\'t attack or cast spells; you can pass through narrow openings'] } },
  potion_of_invisibility: { fx: { notes: ['Invisible for 1 hour; ends early if you attack, deal damage or cast a spell'] } },
  potion_of_water_breathing: { fx: { notes: ['Breathe underwater for 24 hours'] } },
};
window.SRD_ITEM_FX = SRD_ITEM_FX;
function applySrdItemFx() {
  (typeof DMG_MAGIC_ITEMS !== 'undefined' ? DMG_MAGIC_ITEMS : []).forEach(it => {
    const add = SRD_ITEM_FX[it.key]; if (!add || it._srdFx) return;
    it._srdFx = true;
    if (add.desc) it.desc = add.desc;
    if (add.versions && !(it.versions || []).length) it.versions = add.versions;
    if (add.charges && !it.charges) it.charges = add.charges;
    if (add.fx) {
      const fx = it.fx = it.fx || {};
      ['p', 'u'].forEach(k => { if (add.fx[k]) fx[k] = Object.assign({}, add.fx[k], fx[k] || {}); });
      if (add.fx.notes) fx.notes = [...(fx.notes || []), ...add.fx.notes];
    }
  });
  try { _miCatCache = null; } catch (e) {}
}
// the catalogue is unpacked lazily (ensureDmgItems / after page load): apply as soon as it is filled
if (typeof _dmgItemsFill === 'function') {
  const _o = _dmgItemsFill;
  _dmgItemsFill = function () { const r = _o.apply(this, arguments); try { applySrdItemFx(); } catch (e) { console.error('SRD item effects', e); } return r; };
}
if (typeof _dmgItemsLoaded !== 'undefined' && _dmgItemsLoaded) applySrdItemFx();

// item effects are copied field by field (_ifxEntry): carry the new fields across
if (typeof _ifxEntry === 'function') {
  const _o = _ifxEntry;
  _ifxEntry = function (key, name, p) {
    const r = _o.apply(this, arguments);
    try { if (p?.speedMin) r.f.speedMin = p.speedMin; if (p?.wDmgIf) r.f.wDmgIf = p.wDmgIf; } catch (e) {}
    return r;
  };
}
// ── speedMin: "your Speed becomes 30 feet unless your Speed is higher" ──
if (typeof _sfxSpeed === 'function') {
  const _o = _sfxSpeed;
  _sfxSpeed = function () {
    let v = _o.apply(this, arguments);
    try { const m = Math.max(0, ..._sfxActive().map(a => a.f.speedMin || 0)); if (m > v && !_sfxActive().some(a => a.f.speedZero)) v = m; } catch (e) {}
    return v;
  };
  window._sfxSpeed = _sfxSpeed;
}
// ── wDmgIf: + damage with named weapons (Bracers of Archery) ──
if (typeof calcWeaponAttack === 'function') {
  const _w = calcWeaponAttack;
  calcWeaponAttack = function (entry) {
    const r = _w.apply(this, arguments);
    try {
      const nm = [entry?.weaponKey, entry?.baseName, entry?.weaponName, entry?.name].filter(Boolean).join(' ').toLowerCase().replace(/_/g, ' ');
      _sfxActive().forEach(a => {
        const c = a.f.wDmgIf; if (!c || !c.names.some(n => nm.includes(n.toLowerCase()))) return;
        r.dmgStr = String(r.dmgStr).replace(/^(\d+d\d+)([+-]\d+)?/, (m, d, b) => { const n = (parseInt(b) || 0) + c.dmg; return d + (n >= 0 ? '+' : '') + n; });
        r.notes = r.notes || []; r.notes.push(`${a.name}: +${c.dmg} damage`);
      });
    } catch (e) {}
    return r;
  };
  window.calcWeaponAttack = calcWeaponAttack;
}
// item window wording for the new fields
if (typeof itemFxSummary === 'function') {
  const _o = itemFxSummary;
  itemFxSummary = function (p) {
    const L = _o.apply(this, arguments);
    try {
      if (p?.speedMin) L.push(`Speed at least ${p.speedMin} ft`);
      if (p?.wDmgIf) L.push(`+${p.wDmgIf.dmg} damage with ${p.wDmgIf.names.join(' and ')}`);
    } catch (e) {}
    return L;
  };
  window.itemFxSummary = itemFxSummary;
}
