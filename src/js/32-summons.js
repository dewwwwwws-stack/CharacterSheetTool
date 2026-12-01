
// ═══════════════════════════════════════════════════════════
// Stat blocks come from the sheet's own beast list (Riding Horse, Venomous
// Snake, Dire Wolf) or the spell's own text (Unseen Servant, Faithful Hound).
// ═══════════════════════════════════════════════════════════
function _smBeast(key, over) {
  const b = (typeof WILD_SHAPE_BEASTS !== 'undefined' ? WILD_SHAPE_BEASTS : []).find(x => x.key === key || x.name.toLowerCase() === key);
  if (!b) return null;
  const AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const scores = {}; AB.forEach((a, i) => { scores[a] = b.scores[i]; });
  const mod = v => Math.floor((v - 10) / 2), pb = b.proficiencyBonus || 2;
  const attacks = (b.attacks || []).filter(a => a.dmg).map(a => {
    const m = mod(b.scores[(a.ability || 1) - 1] || 10);
    const dm = /^(\d+d\d+|\d+)\s+(\w+)/.exec(a.dmg || '');
    return { name: a.name, bonus: pb + m, dmg: dm ? (/d/.test(dm[1]) ? `${dm[1]}${m ? (m > 0 ? '+' : '') + m : ''}` : String(Math.max(1, +dm[1] + m))) : a.dmg, type: dm ? dm[2] : (a.dmgType || ''), range: (a.range || 'Melee (5 ft)').replace(/^Melee \((.*)\)$/, '$1'), note: a.desc || '' };
  });
  return Object.assign({
    creatureName: b.name, fixedStatBlock: true, size: b.size, type: 'Beast', cr: b.cr,
    ac: () => b.ac, hp: () => b.hp, speed: () => b.speed, scores,
    skills: Object.entries(b.skills || {}).map(([k, v]) => k[0].toUpperCase() + k.slice(1) + ' +' + v).join(', '),
    senses: b.senses || '', languages: 'None',
    traits: () => (b.traits || []).map(t => `${t.name}: ${t.desc}`),
    attacks: () => attacks,
  }, over || {});
}
(function () {
  if (typeof SUMMON_SPELL_DEFS === 'undefined') return;
  const add = (k, d) => { if (!d || SUMMON_SPELL_DEFS[k]) return; SUMMON_SPELL_DEFS[k] = d; if (typeof SUMMON_SPELL_KEYS !== 'undefined') SUMMON_SPELL_KEYS.add(k); };
  add('phantom_steed', _smBeast('riding horse', { name: 'Phantom Steed', creatureName: 'Phantom Steed (Riding Horse)', minSlot: 3, speed: () => '100 ft',
    note: 'Uses the Riding Horse stat block, except its Speed is 100 feet and it can travel 13 miles in an hour. It vanishes if it takes any damage; when the spell ends you have 1 minute to dismount.' }));
  add('unseen_servant', { name: 'Unseen Servant', creatureName: 'Unseen Servant', minSlot: 1, fixedStatBlock: true, size: 'Medium', type: 'Force (Invisible, mindless, shapeless)',
    ac: () => 10, hp: () => 1, speed: () => '15 ft (when commanded)', scores: { str: 2, dex: 10, con: 10, int: 1, wis: 10, cha: 1 }, senses: '', languages: 'None',
    traits: () => ["It can't attack. If it drops to 0 Hit Points, the spell ends.", 'Bonus Action (once on each of your turns): command it to move up to 15 feet and interact with an object.', 'The spell ends if a task would take it more than 60 feet from you.'],
    attacks: () => [], note: 'Performs simple tasks: fetching, cleaning, mending, folding clothes, lighting fires, serving food, pouring drinks.' });
  add('faithful_hound', { name: 'Faithful Hound', creatureName: 'Phantom Watchdog', minSlot: 4, fixedStatBlock: true, size: 'Medium', type: 'Phantom (intangible, invulnerable)',
    ac: () => '-', hp: () => '-', speed: () => 'Move it 30 ft (Magic action)', scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, senses: 'Truesight 30 ft', languages: 'None',
    traits: () => ['Only you can see it; it is intangible and invulnerable.', 'Barks loudly when a Small or larger creature comes within 30 feet without speaking the password.', 'Ends if you and it are more than 300 feet apart.'],
    attacks: () => [{ name: 'Bite (start of each of your turns)', bonus: null, dmg: '4d8', type: 'Force', range: '5 ft', note: 'Dexterity saving throw against your spell save DC; no damage on a success.' }] });
  const dw = _smBeast('dire wolf');
  const GS = {
    'Dire Wolf': dw ? { size: 'Large', ac: dw.ac(), hp: dw.hp(), speed: dw.speed(), scores: Object.assign({}, dw.scores), skills: dw.skills, senses: dw.senses, traits: dw.traits(), attacks: dw.attacks(), multi: 1 } : null,
    'Griffon': { size: 'Large', ac: 12, hp: 59, speed: '30 ft., fly 80 ft.', scores: { str: 18, dex: 15, con: 16, int: 2, wis: 13, cha: 8 }, skills: 'Perception +5', senses: 'Darkvision 60 ft., passive Perception 15', traits: [], multi: 2,
      attacks: [{ name: 'Rend', bonus: 6, dmg: '1d8+4', type: 'Piercing', range: '5 ft', note: "If the target is a Medium or smaller creature, it has the Grappled condition (escape DC 14) from both of the griffon's front claws." }] },
    'Pegasus': { size: 'Large', ac: 12, hp: 59, speed: '60 ft., fly 90 ft.', scores: { str: 18, dex: 15, con: 16, int: 10, wis: 15, cha: 13 }, skills: 'Perception +6; Saves: Dex +4, Con +5, Wis +4, Cha +3', senses: 'passive Perception 16', traits: [], multi: 1,
      attacks: [{ name: 'Hooves', bonus: 6, dmg: '1d6+4', type: 'Bludgeoning', range: '5 ft', note: 'plus 5 (2d4) Radiant damage.' }] },
    'Peryton': { size: 'Medium', ac: 13, hp: 33, speed: '20 ft., fly 60 ft.', scores: { str: 16, dex: 12, con: 13, int: 9, wis: 12, cha: 10 }, skills: 'Perception +5, Stealth +3', senses: 'passive Perception 15', multi: 2,
      traits: ["Flyby: The peryton doesn't provoke an Opportunity Attack when it flies out of an enemy's reach."],
      attacks: [{ name: 'Gore', bonus: 5, dmg: '1d8+3', type: 'Piercing', range: '5 ft', note: 'If the peryton moved 30+ feet straight toward the target immediately before the hit, the target takes an extra 9 (2d8) Piercing damage.' },
                { name: 'Talons', bonus: 5, dmg: '2d4+3', type: 'Piercing', range: '5 ft', note: 'If the attack reduces a Humanoid target to 0 Hit Points, the peryton kills the target by removing its heart.' }] },
    'Rhinoceros': { size: 'Large', ac: 13, hp: 45, speed: '40 ft.', scores: { str: 21, dex: 8, con: 15, int: 2, wis: 12, cha: 6 }, skills: '', senses: 'passive Perception 11', traits: [], multi: 1,
      attacks: [{ name: 'Gore', bonus: 7, dmg: '2d8+5', type: 'Piercing', range: '5 ft', note: 'If target is a Large or smaller creature and the rhinoceros moved 20+ feet straight toward it immediately before the hit, the target takes an extra 9 (2d8) Piercing damage and has the Prone condition.' }] },
    'Saber-Toothed Tiger': { size: 'Large', ac: 13, hp: 52, speed: '40 ft.', scores: { str: 18, dex: 17, con: 15, int: 3, wis: 12, cha: 8 }, skills: 'Perception +5, Stealth +7; Saves: Str +6, Dex +5', senses: 'Darkvision 60 ft., passive Perception 15', multi: 2,
      traits: ['Running Leap: With a 10-foot running start, the tiger can Long Jump up to 25 feet.', 'Nimble Escape (Bonus Action): The tiger takes the Disengage or Hide action.'],
      attacks: [{ name: 'Rend', bonus: 6, dmg: '2d6+4', type: 'Slashing', range: '5 ft', note: '' }] },
  };
  const gs = f => GS[f] || GS['Dire Wolf'] || GS['Griffon'];
  const mm = (k, name, slot, note) => add(k, { name, minSlot: slot, noStatBlock: true, note });
  mm('simulacrum', 'Simulacrum', 7, 'A copy of one Beast or Humanoid: it uses that creature\'s statistics at the time of casting, but it is a Construct with half the Hit Point maximum. It obeys your commands and acts on your turn.');
  mm('planar_ally', 'Planar Ally', 6, 'A creature sent by your deity or other entity. The DM has its stat block; it bargains for its service.');
  mm('planar_binding', 'Planar Binding', 5, 'Binds a Celestial, Elemental, Fey or Fiend you summoned or found; it must serve you for the duration. The DM has its stat block.');
})();
