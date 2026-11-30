
// ═══════════════════════════════════════════════════════════
// SUMMONS (step 37): summon spells that weren't in the Summon tab.
// Stat blocks come from the sheet's own beast list (Riding Horse, Venomous
// Snake, Dire Wolf) or the spell's own text (Unseen Servant, Faithful Hound).
// Spells whose creature is only in the Monster Manual get an entry with a note.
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
  add('sticks_to_snakes', _smBeast('venomous snake', { name: 'Sticks to Snakes', creatureName: 'Venomous Snake', minSlot: 4,
    note: 'Up to four sticks become Venomous Snakes (two more per slot level above 4). They are Friendly to you, share your Initiative and act right after you; Bonus Action to command them (within 500 ft). With no command they Dodge and avoid danger.' }));
  add('unseen_servant', { name: 'Unseen Servant', creatureName: 'Unseen Servant', minSlot: 1, fixedStatBlock: true, size: 'Medium', type: 'Force (Invisible, mindless, shapeless)',
    ac: () => 10, hp: () => 1, speed: () => '15 ft (when commanded)', scores: { str: 2, dex: 10, con: 10, int: 1, wis: 10, cha: 1 }, senses: '', languages: 'None',
    traits: () => ["It can't attack. If it drops to 0 Hit Points, the spell ends.", 'Bonus Action (once on each of your turns): command it to move up to 15 feet and interact with an object.', 'The spell ends if a task would take it more than 60 feet from you.'],
    attacks: () => [], note: 'Performs simple tasks: fetching, cleaning, mending, folding clothes, lighting fires, serving food, pouring drinks.' });
  add('mordenkainens_faithful_hound', { name: "Mordenkainen's Faithful Hound", creatureName: 'Phantom Watchdog', minSlot: 4, fixedStatBlock: true, size: 'Medium', type: 'Phantom (intangible, invulnerable)',
    ac: () => '-', hp: () => '-', speed: () => 'Move it 30 ft (Magic action)', scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, senses: 'Truesight 30 ft', languages: 'None',
    traits: () => ['Only you can see it; it is intangible and invulnerable.', 'Barks loudly when a Small or larger creature comes within 30 feet without speaking the password.', 'Ends if you and it are more than 300 feet apart.'],
    attacks: () => [{ name: 'Bite (start of each of your turns)', bonus: null, dmg: '4d8', type: 'Force', range: '5 ft', note: 'Dexterity saving throw against your spell save DC; no damage on a success.' }] });
  add('flock_of_familiars', { name: 'Flock of Familiars', minSlot: 2, noStatBlock: true,
    note: 'Three familiars (one more per slot level above 2), using the Find Familiar forms - see the Familiar tab for their stat blocks. One fewer if you already have a familiar. All must be Celestials, Fey or Fiends (your choice).' });
  // ── stat blocks supplied by the user (27 Oct 2026) ──
  add('tiny_servant', { name: 'Tiny Servant', creatureName: 'Tiny Servant', minSlot: 3, fixedStatBlock: true, size: 'Tiny', type: 'Construct', cr: '-',
    ac: () => '15 (natural armor)', hp: () => 10, speed: () => '30 ft., climb 30 ft.', scores: { str: 4, dex: 16, con: 10, int: 2, wis: 10, cha: 1 },
    immunities: 'Poison, Psychic; Blinded, Charmed, Deafened, Exhaustion, Frightened, Paralyzed, Petrified, Poisoned',
    senses: 'Blindsight 60 ft. (blind beyond this radius), passive Perception 10', languages: '—',
    traits: () => [], attacks: () => [{ name: 'Slam', bonus: 5, dmg: '1d4+3', type: 'Bludgeoning', range: '5 ft', note: 'Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 5 (1d4 + 3) bludgeoning damage.' }],
    note: 'Animates one Tiny object (two more per slot level above 3). Bonus Action to command any or all of them within 120 ft. When it drops to 0 hit points it reverts to its object form, and any remaining damage carries over.' });
  add('create_homunculus', { name: 'Create Homunculus', creatureName: 'Homunculus', minSlot: 6, fixedStatBlock: true, size: 'Tiny', type: 'Construct', cr: '0',
    ac: () => 13, hp: () => 4, speed: () => '20 ft., fly 40 ft.', scores: { str: 4, dex: 15, con: 14, int: 10, wis: 10, cha: 7 },
    skills: 'Saves: Wis +2, Cha +0', immunities: 'Poison; Charmed, Poisoned',
    senses: 'Darkvision 60 ft., passive Perception 10', languages: "understands Common plus one other language but can't speak",
    traits: () => ['Telepathic Bond: While the homunculus is on the same plane of existence as its master, the two of them can communicate telepathically with each other.'],
    attacks: () => [{ name: 'Bite', bonus: 4, dmg: '1', type: 'Piercing', range: '5 ft', note: "Constitution Saving Throw: DC 12. Failure: The target has the Poisoned condition until the end of the homunculus's next turn. Failure by 5 or More: The target has the Poisoned condition for 1 minute. While Poisoned, the target has the Unconscious condition, which ends early if the target takes any damage." }],
    note: 'Your faithful companion; it dies if you die. Whenever you finish a Long Rest you can spend up to half your Hit Dice (adding your Constitution modifier to each) to move that many Hit Points from your maximum to the homunculus\'s, until your next Long Rest.' });
  add('spirit_of_death', { name: 'Spirit of Death', creatureName: 'Reaper Spirit', minSlot: 4, size: 'Medium', type: 'Undead',
    ac: lv => `${11 + lv} (natural armor)`, hp: lv => 40 + 10 * Math.max(0, lv - 4), speed: () => '30 ft., fly 30 ft. (hover)',
    scores: { str: 16, dex: 16, con: 16, int: 16, wis: 16, cha: 16 },
    immunities: 'Necrotic, Poison; Charmed, Exhaustion, Frightened, Paralyzed, Poisoned',
    senses: 'darkvision 60 ft., passive Perception 13', languages: 'understands the languages you speak',
    traits: () => ['Proficiency Bonus: equals your bonus', 'Incorporeal Movement: The spirit can move through other creatures and objects as if they were difficult terrain. If it ends its turn inside an object, it is shunted to the nearest unoccupied space and takes 1d10 force damage for every 5 feet shunted.'],
    attacks: lv => [{ name: 'Reaping Scythe', bonus: null, dmg: `1d8+${3 + lv}`, type: 'Necrotic', range: '5 ft', note: 'With advantage; only against the creature haunted by Haunt Creature.' }],
    multiattack: lv => Math.floor(lv / 2),
    reactions: () => ["Haunt Creature (Bonus Action): The spirit targets a creature it can see within 10 feet of itself and begins haunting it. While the target is haunted, you and the spirit sense the direction and distance to the target if it is on the same plane of existence as you. Additionally, if the target starts its turn within 10 feet of the spirit, the target must succeed on a Wisdom saving throw against your spell save DC or have the frightened condition until the start of the target's next turn. The target remains haunted until it dies, the spirit disappears, or the spirit uses this action again."],
    note: 'Shares your Initiative and takes its turn right after yours; obeys your verbal commands (no action required). With no command it takes the Dodge action and avoids danger.' });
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
  add('find_greater_steed', { name: 'Find Greater Steed', minSlot: 4, forms: Object.keys(GS).filter(k => GS[k]),
    creatureName: 'Greater Steed', fixedStatBlock: true, size: 'Large', type: 'Celestial, Fey or Fiend (your choice)',
    ac: (lv, f) => gs(f).ac, hp: (lv, f) => gs(f).hp, speed: (lv, f) => gs(f).speed,
    scores: (lv, f) => Object.assign({}, gs(f).scores, { int: Math.max(6, gs(f).scores.int) }),
    senses: (lv, f) => gs(f).senses + (gs(f).skills ? ' · ' + gs(f).skills : ''), languages: 'Understands one language you speak; telepathy with you within 1 mile',
    traits: (lv, f) => gs(f).traits, multiattack: (lv, f) => gs(f).multi || 1,
    attacks: (lv, f) => gs(f).attacks,
    note: 'Choose the form when you cast the spell. It is a Celestial, Fey or Fiend instead of its normal type; Intelligence becomes 6 if lower, and it understands one language you speak. Spells you cast that target only you can also target the mount while you ride it.' });
  const mm = (k, name, slot, note) => add(k, { name, minSlot: slot, noStatBlock: true, note });
  mm('summon_greater_demon', 'Summon Greater Demon', 4, 'A demon of challenge rating 5 or lower (+1 per slot level above 4). The DM has its stat block. It rolls its own Initiative; it makes a Charisma save at the end of each of its turns or breaks free of your control.');
  mm('create_magen', 'Create Magen', 7, 'A magen of your choice (stat blocks in Icewind Dale: Rime of the Frostmaiden). Your Hit Point maximum drops by its challenge rating (minimum 1) until a Wish undoes it. It obeys your commands.');
  mm('simulacrum', 'Simulacrum', 7, 'A copy of one Beast or Humanoid: it uses that creature\'s statistics at the time of casting, but it is a Construct with half the Hit Point maximum. It obeys your commands and acts on your turn.');
  mm('planar_ally', 'Planar Ally', 6, 'A creature sent by your deity or other entity. The DM has its stat block; it bargains for its service.');
  mm('planar_binding', 'Planar Binding', 5, 'Binds a Celestial, Elemental, Fey or Fiend you summoned or found; it must serve you for the duration. The DM has its stat block.');
})();
