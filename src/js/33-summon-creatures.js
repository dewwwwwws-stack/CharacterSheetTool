// ═══════════════════════════════════════════════════════════
// SUMMON CREATURES (step 38): stat blocks supplied by the user (27 Oct 2026)
// for Summon Greater Demon, Summon Lesser Demons, Infernal Calling,
// Create Undead and Create Magen. SUMMON_CREATURES is built by
// tooling/spells_audit/statparse.py from the user's files.
// ═══════════════════════════════════════════════════════════
const SUMMON_CREATURES = {"Ghoul":[{"name":"Ghoul","size":"Medium","type":"Undead","alignment":"chaotic evil","ac":"12","hp":22,"hpText":"22 (5d8)","speed":"30 ft.","scores":{"str":13,"dex":15,"con":10,"int":7,"wis":10,"cha":6},"saves":"","skills":"","resistances":"","vulnerabilities":"","immunities":"Poison","condImm":"Charmed, Exhaustion, Poisoned","senses":"Darkvision 60 ft., passive Perception 10","languages":"Common","cr":"1","traits":[],"actions":[{"name":"Multiattack","desc":"The ghoul makes two Bite attacks."},{"name":"Bite","desc":"Melee Attack Roll: +4, reach 5 ft. Hit: 5 (1d6 + 2) Piercing damage plus 3 (1d6) Necrotic damage."},{"name":"Claw","desc":"Melee Attack Roll: +4, reach 5 ft. Hit: 4 (1d4 + 2) Slashing damage. If the target is a creature that isn't an Undead or elf, it is subjected to the following effect. Constitution Saving Throw: DC 10. Failure: The target has the Paralyzed condition until the end of its next turn."}],"bonus":[],"reactions":[],"crNum":1,"attacks":[{"name":"Bite","bonus":4,"dmg":"1d6+2","type":"Piercing","range":"5 ft","note":"plus 3 (1d6) Necrotic damage","desc":"Melee Attack Roll: +4, reach 5 ft. Hit: 5 (1d6 + 2) Piercing damage plus 3 (1d6) Necrotic damage."},{"name":"Claw","bonus":4,"dmg":"1d4+2","type":"Slashing","range":"5 ft","note":"If the target is a creature that isn't an Undead or elf, it is subjected to the following effect. Constitution Saving Throw: DC 10. Failure: The target has the Paralyzed condition until the end of its next turn","desc":"Melee Attack Roll: +4, reach 5 ft. Hit: 4 (1d4 + 2) Slashing damage. If the target is a creature that isn't an Undead or elf, it is subjected to the following effect. Constitution Saving Throw: DC 10. Failure: The target has the Paralyzed condition until the end of its next turn."}],"multi":2}],"Wight":[{"name":"Wight","size":"Medium","type":"Undead","alignment":"neutral evil","ac":"14","hp":82,"hpText":"82 (11d8 + 33)","speed":"30 ft.","scores":{"str":15,"dex":14,"con":16,"int":10,"wis":13,"cha":15},"saves":"","skills":"Perception +3, Stealth +4","resistances":"Necrotic","vulnerabilities":"","immunities":"Poison","condImm":"Exhaustion, Poisoned","senses":"Darkvision 60 ft., passive Perception 13","languages":"Common plus one other language","cr":"3","traits":[{"name":"Sunlight Sensitivity","desc":"While in sunlight, the wight has Disadvantage on ability checks and attack rolls."}],"actions":[{"name":"Multiattack","desc":"The wight makes two attacks, using Necrotic Sword or Necrotic Bow in any combination. It can replace one attack with a use of Life Drain."},{"name":"Necrotic Sword","desc":"Melee Attack Roll: +4, reach 5 ft. Hit: 6 (1d8 + 2) Slashing damage plus 4 (1d8) Necrotic damage."},{"name":"Necrotic Bow","desc":"Ranged Attack Roll: +4, range 150/600 ft. Hit: 6 (1d8 + 2) Piercing damage plus 4 (1d8) Necrotic damage."},{"name":"Life Drain","desc":"Constitution Saving Throw: DC 13, one creature within 5 feet. Failure: 6 (1d8 + 2) Necrotic damage, and the target's Hit Point maximum decreases by an amount equal to the damage taken. A Humanoid slain by this attack rises 24 hours later as a Zombie under the wight's control, unless the Humanoid is restored to life or its body is destroyed. The wight can have no more than twelve zombies under its control at a time."}],"bonus":[],"reactions":[],"crNum":3,"attacks":[{"name":"Necrotic Sword","bonus":4,"dmg":"1d8+2","type":"Slashing","range":"5 ft","note":"plus 4 (1d8) Necrotic damage","desc":"Melee Attack Roll: +4, reach 5 ft. Hit: 6 (1d8 + 2) Slashing damage plus 4 (1d8) Necrotic damage."},{"name":"Necrotic Bow","bonus":4,"dmg":"1d8+2","type":"Piercing","range":"range 150/600 ft","note":"plus 4 (1d8) Necrotic damage","desc":"Ranged Attack Roll: +4, range 150/600 ft. Hit: 6 (1d8 + 2) Piercing damage plus 4 (1d8) Necrotic damage."}],"multi":2}],"Ghast":[{"name":"Ghast","size":"Medium","type":"Undead","alignment":"chaotic evil","ac":"13","hp":36,"hpText":"36 (8d8)","speed":"30 ft.","scores":{"str":16,"dex":17,"con":10,"int":11,"wis":10,"cha":8},"saves":"Wis +2","skills":"","resistances":"Necrotic","vulnerabilities":"","immunities":"Poison","condImm":"Charmed, Exhaustion, Poisoned","senses":"Darkvision 60 ft., passive Perception 10","languages":"Common","cr":"2","traits":[{"name":"Stench","desc":"Constitution Saving Throw: DC 10, any creature that starts its turn in a 5-foot Emanation originating from the ghast. Failure: The target has the Poisoned condition until the start of its next turn. Success: The target is immune to this ghast's Stench for 24 hours."}],"actions":[{"name":"Bite","desc":"Melee Attack Roll: +5, reach 5 ft. Hit: 7 (1d8 + 3) Piercing damage plus 9 (2d8) Necrotic damage."},{"name":"Claw","desc":"Melee Attack Roll: +5, reach 5 ft. Hit: 10 (2d6 + 3) Slashing damage. If the target is a non-Undead creature, it is subjected to the following effect. Constitution Saving Throw: DC 10. Failure: The target has the Paralyzed condition until the end of its next turn."}],"bonus":[],"reactions":[],"crNum":2,"attacks":[{"name":"Bite","bonus":5,"dmg":"1d8+3","type":"Piercing","range":"5 ft","note":"plus 9 (2d8) Necrotic damage","desc":"Melee Attack Roll: +5, reach 5 ft. Hit: 7 (1d8 + 3) Piercing damage plus 9 (2d8) Necrotic damage."},{"name":"Claw","bonus":5,"dmg":"2d6+3","type":"Slashing","range":"5 ft","note":"If the target is a non-Undead creature, it is subjected to the following effect. Constitution Saving Throw: DC 10. Failure: The target has the Paralyzed condition until the end of its next turn","desc":"Melee Attack Roll: +5, reach 5 ft. Hit: 10 (2d6 + 3) Slashing damage. If the target is a non-Undead creature, it is subjected to the following effect. Constitution Saving Throw: DC 10. Failure: The target has the Paralyzed condition until the end of its next turn."}],"multi":1}],"Mummy":[{"name":"Mummy","size":"Small or Medium","type":"Undead","alignment":"lawful evil","ac":"11","hp":58,"hpText":"58 (9d8 + 18)","speed":"20 ft.","scores":{"str":16,"dex":8,"con":15,"int":6,"wis":12,"cha":12},"saves":"Wis +3","skills":"","resistances":"","vulnerabilities":"Fire","immunities":"Necrotic, Poison","condImm":"Charmed, Exhaustion, Frightened, Paralyzed, Poisoned","senses":"Darkvision 60 ft., passive Perception 11","languages":"Common plus two other languages","cr":"3","traits":[],"actions":[{"name":"Multiattack","desc":"The mummy makes two Rotting Fist attacks and uses Dreadful Glare."},{"name":"Rotting Fist","desc":"Melee Attack Roll: +5, reach 5 ft. Hit: 8 (1d10 + 3) Bludgeoning damage plus 10 (3d6) Necrotic damage. If the target is a creature, it is cursed. While cursed, the target can't regain Hit Points, its Hit Point maximum doesn't return to normal when finishing a Long Rest, and its Hit Point maximum decreases by 10 (3d6) every 24 hours that elapse. A creature dies and turns to dust if reduced to 0 Hit Points by this attack."},{"name":"Dreadful Glare","desc":"Wisdom Saving Throw: DC 11, one creature the mummy can see within 60 feet. Failure: The target has the Frightened condition until the end of the mummy's next turn. Success: The target is immune to this mummy's Dreadful Glare for 24 hours."}],"bonus":[],"reactions":[],"crNum":3,"attacks":[{"name":"Rotting Fist","bonus":5,"dmg":"1d10+3","type":"Bludgeoning","range":"5 ft","note":"plus 10 (3d6) Necrotic damage. If the target is a creature, it is cursed. While cursed, the target can't regain Hit Points, its Hit Point maximum doesn't return to normal when finishing a Long Rest, and its Hit Point maximum decreases by 10 (3d6) every 24 hours that elapse. A creature dies and turns to dust if reduced to 0 Hit Points by this attack","desc":"Melee Attack Roll: +5, reach 5 ft. Hit: 8 (1d10 + 3) Bludgeoning damage plus 10 (3d6) Necrotic damage. If the target is a creature, it is cursed. While cursed, the target can't regain Hit Points, its Hit Point maximum doesn't return to normal when finishing a Long Rest, and its Hit Point maximum decreases by 10 (3d6) every 24 hours that elapse. A creature dies and turns to dust if reduced to 0 Hit Points by this attack."}],"multi":2}]};
// The same creature as a familiar / Pact of the Chain form: one picture and one set of notes for both
const SUMMON_IMG_SAME = {
  'animate_dead::Skeleton': 'familiar::skeleton',
  'animate_dead::Zombie': 'familiar::zombie',
  'infernal_calling::Imp (CR 1)': 'familiar::imp',
  'summon_greater_demon::Quasit (CR 1)': 'familiar::quasit'
};
// a summon's image / notes key: spells calling the same creatures share one (Summon Lesser Demons uses Greater's)
function summonImgKey(key, form) {
  const d = typeof SUMMON_SPELL_DEFS !== 'undefined' ? SUMMON_SPELL_DEFS[key] : null;
  // Create Magen: the magen already have their own pictures ("magen::<type>", from the Magen cards)
  if (key === 'create_magen' && form && typeof MAGEN_TYPES !== 'undefined') {
    const nm = String(form).replace(/\s*\(CR [^)]*\)\s*$/, '');
    const t = Object.values(MAGEN_TYPES).find(x => x.name === nm);
    if (t) return `magen::${t.key}`;
  }
  const b = (d && d.imgKeyBase) || key;
  const k = form ? `${b}::${form}` : b;
  return SUMMON_IMG_SAME[k] || k;
}
window.summonImgKey = summonImgKey;
function _scLabel(c) { return `${c.name} (CR ${c.cr})`; }
function _scDef(key, o) {
  // o: { name, minSlot, groups:[...], list(lv) -> creatures, note(lv, c) }
  const pick = () => {
    const lv = o.fixed ? o.minSlot : (typeof getSummonSlotFor === 'function' ? getSummonSlotFor(key) : o.minSlot);
    const L = o.list(lv); const f = typeof getSummonFormFor === 'function' ? getSummonFormFor(key) : '';
    return L.find(c => _scLabel(c) === f || c.name === f) || L[0] || null;
  };
  const C = (lv, f) => { const L = o.list(lv); return L.find(c => _scLabel(c) === f || c.name === f) || L[0] || null; };
  const txt = a => `${a.name}: ${a.desc}`;
  const d = {
    name: o.name, creatureName: o.creatureName || o.name, minSlot: o.minSlot, fixedStatBlock: !!o.fixed,
    imgKeyBase: o.imgKeyBase || null, dmListName: o.dmListName || null,
    ac: (lv, f) => C(lv, f)?.ac || '-', hp: (lv, f) => C(lv, f)?.hp || 0, speed: (lv, f) => C(lv, f)?.speed || '-',
    scores: (lv, f) => C(lv, f)?.scores || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    skills: (lv, f) => C(lv, f)?.skills || '', saves: (lv, f) => C(lv, f)?.saves || '',   // saves: shown with the ability scores
    resistances: (lv, f) => C(lv, f)?.resistances || '', immunities: (lv, f) => C(lv, f)?.immunities || '',
    conditionImmunities: (lv, f) => C(lv, f)?.condImm || '', vulnerabilities: (lv, f) => C(lv, f)?.vulnerabilities || '',
    senses: (lv, f) => C(lv, f)?.senses || '', languages: (lv, f) => C(lv, f)?.languages || '',
    traits: (lv, f) => { const c = C(lv, f); if (!c) return []; const atk = new Set(c.attacks.map(a => a.name));
      return [...c.traits.map(txt), ...c.actions.filter(a => !atk.has(a.name)).map(a => 'Action - ' + txt(a)), ...c.bonus.map(a => 'Bonus Action - ' + txt(a))]; },
    attacks: (lv, f) => C(lv, f)?.attacks || [],
    multiattack: (lv, f) => C(lv, f)?.multi || 1,
    reactions: (lv, f) => (C(lv, f)?.reactions || []).map(txt),
  };
  // every creature the spell can ever call (a 9th-level slot): the DM's Summons list, for images and notes
  Object.defineProperty(d, 'allForms', { enumerable: false, get() { return o.list(o.fixed ? o.minSlot : 9).map(_scLabel); } });
  Object.defineProperty(d, 'forms', { enumerable: true, get() { const lv = o.fixed ? o.minSlot : (typeof getSummonSlotFor === 'function' ? getSummonSlotFor(key) : o.minSlot); return o.list(lv).map(_scLabel); } });
  Object.defineProperty(d, 'size', { enumerable: true, get() { return pick()?.size || ''; } });
  Object.defineProperty(d, 'type', { enumerable: true, get() { const c = pick(); return c ? `${c.type}${c.alignment ? ', ' + c.alignment : ''}` : ''; } });
  Object.defineProperty(d, 'cr', { enumerable: true, get() { return pick()?.cr || ''; } });
  Object.defineProperty(d, 'note', { enumerable: true, get() { const lv = typeof getSummonSlotFor === 'function' ? getSummonSlotFor(key) : o.minSlot; return o.note(lv, pick()); } });
  return d;
}
(function () {
  if (typeof SUMMON_SPELL_DEFS === 'undefined') return;
  const byCR = (g, max) => (SUMMON_CREATURES[g] || []).filter(c => c.crNum <= max).slice().sort((a, b) => b.crNum - a.crNum || a.name.localeCompare(b.name));
  const set = (k, d) => { SUMMON_SPELL_DEFS[k] = d; if (typeof SUMMON_SPELL_KEYS !== 'undefined') SUMMON_SPELL_KEYS.add(k); };
  set('summon_greater_demon', _scDef('summon_greater_demon', { name: 'Summon Greater Demon', creatureName: 'Greater Demon', minSlot: 4, dmListName: 'Demon',
    list: lv => byCR('Summon_Greater_Demon', 5 + Math.max(0, lv - 4)),
    note: lv => `A demon of challenge rating ${5 + Math.max(0, lv - 4)}${_bt('9ee700c3')}` }));
  set('summon_lesser_demons', _scDef('summon_lesser_demons', { name: 'Summon Lesser Demons', creatureName: 'Lesser Demons', minSlot: 3,
    imgKeyBase: 'summon_greater_demon',   // same demons as Summon Greater Demon: one image and one set of notes per demon
    list: () => byCR('Summon_Greater_Demon', 1),
    note: (lv, c) => { const x = lv >= 8 ? 3 : lv >= 6 ? 2 : 1; const cr = c ? c.crNum : 1;
      const n = cr <= 0.25 ? 8 : cr <= 0.5 ? 4 : 2; return `Roll 1d6: 1-2 two demons of CR 1 or lower, 3-4 four of CR 1/2 or lower, 5-6 eight of CR 1/4 or lower${x > 1 ? ` (×${x} at this slot level)` : ''}. The DM chooses the demons. For this demon: up to ${n * x}. They are hostile to everyone, including you, and roll Initiative as a group.`; } }));
  set('infernal_calling', _scDef('infernal_calling', { name: 'Infernal Calling', creatureName: 'Devil', minSlot: 5,
    list: lv => byCR('InfernalCalling', 6 + Math.max(0, lv - 5)),
    note: lv => `A devil of challenge rating ${6 + Math.max(0, lv - 5)}${_bt('f83d454a')}` }));
  const undead = lv => [...(SUMMON_CREATURES.Ghoul || []), ...(lv >= 8 ? [...(SUMMON_CREATURES.Ghast || []), ...(SUMMON_CREATURES.Wight || [])] : []), ...(lv >= 9 ? (SUMMON_CREATURES.Mummy || []) : [])];
  set('create_undead', _scDef('create_undead', { name: 'Create Undead', creatureName: 'Undead', minSlot: 6,
    list: lv => undead(lv),
    note: (lv, c) => { const n = c?.name === 'Ghoul' ? ({ 6: 3, 7: 4, 8: 5, 9: 6 })[lv] || 3 : c?.name === 'Mummy' ? 2 : lv >= 9 ? 3 : 2;
      return `Up to ${n} ${c ? c.name + (n > 1 ? 's' : '') : 'Undead'} at this slot level. Bonus Action to command any within 120 feet; each obeys for 24 hours, then recast to keep control.`; } }));
  set('create_magen', _scDef('create_magen', { name: 'Create Magen', creatureName: 'Magen', minSlot: 7, fixed: true,
    list: () => (SUMMON_CREATURES.magen || []).slice(),
    note: (lv, c) => `Your Hit Point maximum decreases by its challenge rating${c ? ` (${c.cr === '0' ? 1 : c.cr})` : ''}, minimum 1, until a Wish undoes it. It obeys your commands without question.` }));
})();
