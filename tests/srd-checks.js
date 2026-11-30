// Expected SRD 5.2 results. Each check: setup (character), read (expressions over O), expect(got) -> true | reason.
const C = [];
const eq = (k, v) => g => g[k] === v ? true : `${k} = ${JSON.stringify(g[k])}, expected ${JSON.stringify(v)}`;
const all = (...fs) => g => { for (const f of fs) { const r = f(g); if (r !== true) return r; } return true; };
const has = (k, list) => g => { const got = (g[k] || []).map(String); const miss = list.filter(x => !got.includes(x)); return miss.length ? `${k} missing ${miss.join(', ')}` : true; };
const contains = (k, re) => g => re.test(String(g[k] || '')) ? true : `${k} lacks ${re}`;
const add = (id, setup, read, expect) => C.push({ id, setup, read, expect });

// ── classes ────────────────────────────────────────────────────────────
add('barbarian L1 Unarmored Defense AC 15', { cls: 'barbarian', lv: 1, ab: { dex: 14, con: 16 } }, { ac: 'O.ac()' }, eq('ac', 15));
add('barbarian L1 HP 15', { cls: 'barbarian', lv: 1, ab: { con: 16 } }, { hp: 'O.hpMax()' }, eq('hp', 15));
add('barbarian L5 Fast Movement speed 40', { cls: 'barbarian', lv: 5 }, { sp: 'O.speed()' }, eq('sp', 40));
add('barbarian L20 Primal Champion Str/Con +4', { cls: 'barbarian', lv: 20, ab: { str: 16, con: 16 } }, { s: "O.score('str')", c: "O.score('con')" }, all(eq('s', 20), eq('c', 20)));
add('barbarian saves Str/Con', { cls: 'barbarian', lv: 1, ab: { str: 14 } }, { s: "O.save('str')" }, eq('s', 4));
add('bard L2 Jack of All Trades (+1 unskilled)', { cls: 'bard', lv: 2 }, { a: "O.skill('athletics')" }, eq('a', 1));
add('monk L1 Unarmored Defense AC 16', { cls: 'monk', lv: 1, ab: { dex: 16, wis: 16 } }, { ac: 'O.ac()' }, eq('ac', 16));
add('monk L2 Unarmored Movement speed 40', { cls: 'monk', lv: 2 }, { sp: 'O.speed()' }, eq('sp', 40));
add('monk L14 Disciplined Survivor: all saves', { cls: 'monk', lv: 14 }, { i: "O.save('int')", c: "O.save('cha')" }, all(eq('i', 5), eq('c', 5)));
add('paladin L6 Aura of Protection +Cha to saves', { cls: 'paladin', sub: 'Devotion', lv: 6, ab: { cha: 16 } }, { s: "O.save('str')" }, eq('s', 3));
add('ranger L6 Roving speed 40', { cls: 'ranger', sub: 'Hunter', lv: 6 }, { sp: 'O.speed()' }, eq('sp', 40));
add('rogue L13 Use Magic Device: 4 attunement', { cls: 'rogue', sub: 'Thief', lv: 13 }, { a: 'O.attune()' }, eq('a', 4));
add('rogue L15 Slippery Mind: Wis/Cha saves', { cls: 'rogue', sub: 'Thief', lv: 15 }, { w: "O.save('wis')", c: "O.save('cha')" }, all(eq('w', 5), eq('c', 5)));
add('rogue L3 Thief Second-Story Work: climb speed', { cls: 'rogue', sub: 'Thief', lv: 3 }, { t: 'O.speedNote()' }, contains('t', /climb/i));
add('sorcerer L3 Draconic Resilience AC 15', { cls: 'sorcerer', sub: 'Draconic Sorcery', lv: 3, ab: { dex: 14, cha: 16 } }, { ac: 'O.ac()' }, eq('ac', 15));
add('sorcerer L3 Draconic Resilience HP +3', { cls: 'sorcerer', sub: 'Draconic Sorcery', lv: 3 }, { hp: 'O.hpMax()' }, eq('hp', 17));
add('fighter L1 HP 10', { cls: 'fighter', lv: 1 }, { hp: 'O.hpMax()' }, eq('hp', 10));
add('wizard L1 saves Int/Wis', { cls: 'wizard', lv: 1, ab: { int: 16 } }, { i: "O.save('int')" }, eq('i', 5));

// subclass spells (always prepared)
add('cleric Life L9 domain spells', { cls: 'cleric', sub: 'Life Domain', lv: 9 }, { s: 'O.bonusSpells()' },
  has('s', ['aid', 'bless', 'cure_wounds', 'lesser_restoration', 'mass_healing_word', 'revivify', 'aura_of_life', 'death_ward', 'greater_restoration', 'mass_cure_wounds']));
add('paladin Devotion L17 oath spells', { cls: 'paladin', sub: 'Devotion', lv: 17 }, { s: 'O.bonusSpells()' },
  has('s', ['protection_from_evil_and_good', 'shield_of_faith', 'aid', 'zone_of_truth', 'beacon_of_hope', 'dispel_magic', 'freedom_of_movement', 'guardian_of_faith', 'commune', 'flame_strike']));
add('sorcerer Draconic L9 spells', { cls: 'sorcerer', sub: 'Draconic Sorcery', lv: 9 }, { s: 'O.bonusSpells()' },
  has('s', ['alter_self', 'chromatic_orb', 'command', 'fear', 'fly', 'arcane_eye', 'charm_monster', 'legend_lore', 'summon_dragon']));
add('warlock Fiend L9 spells', { cls: 'warlock', sub: 'The Fiend', lv: 9 }, { s: 'O.bonusSpells()' },
  has('s', ['burning_hands', 'command', 'scorching_ray', 'suggestion', 'fireball', 'stinking_cloud', 'fire_shield', 'wall_of_fire', 'geas', 'insect_plague']));

// ── species ────────────────────────────────────────────────────────────
add('dwarf Dwarven Toughness HP +3 (fighter 3)', { cls: 'fighter', lv: 3, race: 'dwarf' }, { hp: 'O.hpMax()' }, eq('hp', 25));
add('dwarf Poison resistance', { cls: 'fighter', lv: 1, race: 'dwarf' }, { r: 'O.resist()' }, contains('r', /poison/i));
add('goliath speed 35', { cls: 'fighter', lv: 1, race: 'goliath' }, { sp: 'O.speed()' }, eq('sp', 35));
add('elf speed 30', { cls: 'fighter', lv: 1, race: 'elf' }, { sp: 'O.speed()' }, eq('sp', 30));

// ── background origin feats ────────────────────────────────────────────
add('criminal -> Alert: Initiative +PB', { cls: 'fighter', lv: 1, bg: 'criminal' }, { i: 'O.init()' }, eq('i', 2));

// ── magic items ────────────────────────────────────────────────────────
const it = (key, extra) => Object.assign({ key, attune: true, equip: true }, extra || {});
add('Ring of Protection +1 AC/+1 saves', { cls: 'fighter', lv: 1, items: [it('ring_of_protection')] }, { ac: 'O.ac()', s: "O.save('wis')" }, all(eq('ac', 11), eq('s', 1)));
add('Cloak of Protection +1 AC', { cls: 'fighter', lv: 1, items: [it('cloak_of_protection')] }, { ac: 'O.ac()' }, eq('ac', 11));
add('Bracers of Defense +2 AC unarmored', { cls: 'wizard', lv: 1, items: [it('bracers_of_defense')] }, { ac: 'O.ac()' }, eq('ac', 12));
add('Amulet of Health Con 19', { cls: 'fighter', lv: 1, items: [it('amulet_of_health')] }, { c: "O.score('con')" }, eq('c', 19));
add('Gauntlets of Ogre Power Str 19', { cls: 'fighter', lv: 1, items: [it('gauntlets_of_ogre_power')] }, { s: "O.score('str')" }, eq('s', 19));
add('Headband of Intellect Int 19', { cls: 'wizard', lv: 1, items: [it('headband_of_intellect')] }, { s: "O.score('int')" }, eq('s', 19));
add('Belt of Giant Strength (Hill) Str 21', { cls: 'fighter', lv: 1, items: [it('belt_of_giant_strength', { version: 'hill' })] }, { s: "O.score('str')" }, eq('s', 21));
add('Ring of Warmth: reduces Cold damage by 2d8 (SRD 2024)', { cls: 'fighter', lv: 1, items: [it('ring_of_warmth')] }, { t: "JSON.stringify((ensureDmgItems(), getMagicItemDef('ring_of_warmth')).fx)" }, contains('t', /2d8/));
add('Periapt of Proof against Poison', { cls: 'fighter', lv: 1, items: [it('periapt_of_proof_against_poison')] }, { r: 'O.resist()' }, contains('r', /poison/i));
add('Gloves of Swimming and Climbing: climb/swim', { cls: 'fighter', lv: 1, items: [it('gloves_of_swimming_and_climbing')] }, { t: 'O.speedNote()' }, contains('t', /climb/i));
add('Boots of Striding and Springing: speed 30 min', { cls: 'fighter', lv: 1, race: 'dwarf', extra: { _racialSpeed: 25 }, items: [it('boots_of_striding_and_springing')] }, { t: 'O.speedNote()', sp: 'O.speed()' }, g => g.sp >= 30 ? true : `speed ${g.sp}`);
add('Winged Boots: fly listed', { cls: 'fighter', lv: 1, items: [it('winged_boots')] }, { t: 'O.text()' }, contains('t', /Winged Boots/));
add('Staff of Power +2 AC/saves', { cls: 'wizard', lv: 1, items: [it('staff_of_power')] }, { ac: 'O.ac()', s: "O.save('str')" }, all(eq('ac', 12), eq('s', 2)));

// ── wired in this round ────────────────────────────────────────────────
const J = expr => ({ v: expr });
add('thief L3 Second-Story Work climb = speed', { cls: 'rogue', sub: 'Thief', lv: 3 }, J("_sfxMove('climb', 30)"), eq('v', 30));
add('paladin L11 Radiant Strikes active', { cls: 'paladin', sub: 'Devotion', lv: 11 }, J("_sfxActive().some(a => a.name === 'Radiant Strikes' && a.f.wDice[1] === 8)"), eq('v', true));
add('paladin L10 Aura of Courage: frightened immunity', { cls: 'paladin', sub: 'Devotion', lv: 10 }, J("((_sfxActive().find(a => a.name === 'Aura of Courage') || {}).f || {}).condImm?.[0]"), eq('v', 'frightened'));
add('paladin Devotion L7 Aura of Devotion: charmed immunity', { cls: 'paladin', sub: 'Devotion', lv: 7 }, J("((_sfxActive().find(a => a.name === 'Aura of Devotion') || {}).f || {}).condImm?.[0]"), eq('v', 'charmed'));
add('paladin L6 no Aura of Courage yet', { cls: 'paladin', sub: 'Devotion', lv: 6 }, J("_sfxActive().some(a => a.name === 'Aura of Courage')"), eq('v', false));
add('Sacred Weapon toggle: +Cha to hit', { cls: 'paladin', sub: 'Devotion', lv: 3, ab: { cha: 16 } }, J("(window._previewMode = false, setFeatureEffect('sacred_weapon', true), ((_sfxActive().find(a => a.name === 'Sacred Weapon') || {}).f || {}).wAtk)"), eq('v', 3));
add('Disciple of Life: Cure Wounds +3 at level 1', { cls: 'cleric', sub: 'Life Domain', lv: 3 }, J("(_qpSpellMath(PHB_SPELL_LIST.find(s => s.key === 'cure_wounds'), 3, 1) || {}).heal?.extra"), eq('v', 3));
add('Disciple of Life: upcast at level 3 gives +5', { cls: 'cleric', sub: 'Life Domain', lv: 5 }, J("(_qpSpellMath(PHB_SPELL_LIST.find(s => s.key === 'cure_wounds'), 5, 3) || {}).heal?.extra"), eq('v', 5));
add('no Disciple of Life for other clerics', { cls: 'cleric', lv: 3 }, J("(_qpSpellMath(PHB_SPELL_LIST.find(s => s.key === 'cure_wounds'), 3, 1) || {}).heal?.extra || 0"), eq('v', 0));
add('Supreme Healing at Life 17', { cls: 'cleric', sub: 'Life Domain', lv: 17 }, J("(_qpSpellMath(PHB_SPELL_LIST.find(s => s.key === 'cure_wounds'), 17, 1) || {}).heal?.maxed"), eq('v', true));
add("Hunter's Mark is the SRD 1st-level concentration spell", { cls: 'ranger', lv: 1 }, J("(s => s.level + '|' + s.conc)(PHB_SPELL_LIST.find(s => s.key === 'hunters_mark'))"), eq('v', '1|true'));
add("Hunter's Mark d6 at ranger 5", { cls: 'ranger', sub: 'Hunter', lv: 5 }, J("(_qpSpellMath(PHB_SPELL_LIST.find(s => s.key === 'hunters_mark'), 5, 1) || {}).dmg?.[0]?.die"), eq('v', 6));
add('Foe Slayer: Hunter\'s Mark d10 at ranger 20', { cls: 'ranger', sub: 'Hunter', lv: 20 }, J("(_qpSpellMath(PHB_SPELL_LIST.find(s => s.key === 'hunters_mark'), 20, 1) || {}).dmg?.[0]?.die"), eq('v', 10));
add("Dark One's Blessing = Cha + warlock level", { cls: 'warlock', sub: 'The Fiend', lv: 5, ab: { cha: 16 } }, J('darkOnesBlessingAmount()'), eq('v', 8));
add('Boots of Striding and Springing: Speed at least 30', { cls: 'fighter', lv: 1, extra: { speedOverrides: { walk: 25 } }, items: [it('boots_of_striding_and_springing')] }, { sp: 'O.speed()' }, eq('sp', 30));
add('Gloves of Swimming and Climbing: climb = speed', { cls: 'fighter', lv: 1, items: [it('gloves_of_swimming_and_climbing')] }, J("_sfxMove('climb', 30)"), eq('v', 30));
add('Eyes of the Eagle: Perception advantage', { cls: 'fighter', lv: 1, items: [it('eyes_of_the_eagle')] }, J("JSON.stringify(_ifxPassive('skillAdv'))"), contains('v', /perception/));
add('Periapt of Health: 1 charge, heals 2d4+2', { cls: 'fighter', lv: 1, items: [it('periapt_of_health')] }, J("(d => d.charges.max + '|' + d.fx.u.heal)((ensureDmgItems(), getMagicItemDef('periapt_of_health')))"), eq('v', '1|2d4+2'));
add('Potion of Gaseous Form has its own SRD text', { cls: 'fighter', lv: 1 }, J("(ensureDmgItems(), getMagicItemDef('potion_of_gaseous_form')).desc.slice(0, 90)"), contains('v', /Gaseous Form/));
add('Handy Haversack is in the catalogue', { cls: 'fighter', lv: 1 }, J("(ensureDmgItems(), (getMagicItemDef('heward_s_handy_haversack') || {}).name)"), eq('v', 'Handy Haversack'));
add('+1 Weapon is in the catalogue', { cls: 'fighter', lv: 1 }, J("(ensureDmgItems(), (getMagicItemDef('weapon___1___2__or__3') || {}).name)"), eq('v', 'Weapon'));
add('Rules glossary has no house rules', { cls: 'fighter', lv: 1 }, J("Object.keys(typeof RULES_GLOSSARY !== 'undefined' ? RULES_GLOSSARY : {}).filter(k => /house rule/.test(k)).length"), eq('v', 0));
// ── species, sweep 2 ────────────────────────────────────────────────────
const RD = "((r, sr) => JSON.stringify({dv: Math.max(r.darkvision || 0, (sr || {}).darkvision || 0), sp: r.speed, res: [...new Set([...(r.dmgres || []), ...((sr || {}).dmgres || [])])], shown: O.resist()}))(getRaceData(currentChar.race), getSubraceData(currentChar.race, currentChar.subrace))";
const spells = "JSON.stringify((getRacialBonusSpells() || []).map(x => x.key))";
const trackers = "JSON.stringify([...document.querySelectorAll('#resource-tracker-body *')].filter(e => !e.children.length).map(e => e.textContent.trim()).filter(t => t.length > 2 && t.length < 50))";
add('Infernal Tiefling: Fire resistance only', { cls: 'fighter', lv: 1, race: 'tiefling', extra: { subrace: 'infernal' } }, J(RD), g => /"res":\["Fire"\]/.test(g.v) ? true : g.v);
add('Abyssal Tiefling: Poison resistance only', { cls: 'fighter', lv: 1, race: 'tiefling', extra: { subrace: 'abyssal' } }, J(RD), g => /"res":\["Poison"\]/.test(g.v) ? true : g.v);
add('Infernal Tiefling L5 spells: Fire Bolt, Thaumaturgy, Hellish Rebuke, Darkness', { cls: 'fighter', lv: 5, race: 'tiefling', extra: { subrace: 'infernal' } }, J(spells), g => ['fire_bolt', 'thaumaturgy', 'hellish_rebuke', 'darkness'].every(k => g.v.includes(k)) && !g.v.includes('poison_spray') ? true : g.v);
add('Chthonic Tiefling L5 spells', { cls: 'fighter', lv: 5, race: 'tiefling', extra: { subrace: 'chthonic' } }, J(spells), g => ['chill_touch', 'false_life', 'ray_of_enfeeblement', 'thaumaturgy'].every(k => g.v.includes(k)) && !g.v.includes('hellish_rebuke') ? true : g.v);
add('Fire Goliath: no resistance', { cls: 'fighter', lv: 1, race: 'goliath', extra: { subrace: 'fire' } }, J(RD), g => /"res":\[\]/.test(g.v) ? true : g.v);
add('Goliath speed 35', { cls: 'fighter', lv: 1, race: 'goliath', extra: { subrace: 'hill' } }, J(RD), contains('v', /"sp":35/));
add('Wood Elf speed 35', { cls: 'fighter', lv: 1, race: 'elf', extra: { subrace: 'wood' } }, { sp: 'O.speed()' }, eq('sp', 35));
add('Drow darkvision 120', { cls: 'fighter', lv: 1, race: 'elf', extra: { subrace: 'dark' } }, J(RD), contains('v', /"dv":120/));
add('High Elf L5 spells: Prestidigitation, Detect Magic, Misty Step', { cls: 'fighter', lv: 5, race: 'elf', extra: { subrace: 'high' } }, J(spells), g => ['prestidigitation', 'detect_magic', 'misty_step'].every(k => g.v.includes(k)) && !g.v.includes('darkness') ? true : g.v);
add('Rock Gnome: Mending + Prestidigitation, no Speak with Animals', { cls: 'fighter', lv: 1, race: 'gnome', extra: { subrace: 'rock' } }, J(spells), g => g.v.includes('mending') && g.v.includes('prestidigitation') && !g.v.includes('speak_with_animals') ? true : g.v);
add('Forest Gnome: Minor Illusion + Speak with Animals', { cls: 'fighter', lv: 1, race: 'gnome', extra: { subrace: 'forest' } }, J(spells), g => g.v.includes('minor_illusion') && g.v.includes('speak_with_animals') && !g.v.includes('mending') ? true : g.v);
add('Red Dragonborn: Fire resistance', { cls: 'fighter', lv: 1, race: 'dragonborn', extra: { subrace: 'red' } }, J(RD), contains('v', /Fire/));
add('Orc darkvision 120', { cls: 'fighter', lv: 1, race: 'orc' }, J(RD), contains('v', /"dv":120/));
add('Dwarf: no species skill choice', { cls: 'fighter', lv: 1, race: 'dwarf' }, J("JSON.stringify(typeof RACE_SKILL_POOLS !== 'undefined' ? (RACE_SKILL_POOLS.dwarf || null) : null)"), eq('v', 'null'));
add('Goliath trackers: Giant Ancestry (Long Rest), Large Form at 5', { cls: 'fighter', lv: 5, race: 'goliath', extra: { subrace: 'fire' } }, J(trackers), g => /Giant Ancestry|Fire's Burn/.test(g.v) && /Large Form/.test(g.v) ? true : g.v);
add('Orc trackers: Adrenaline Rush, Relentless Endurance', { cls: 'fighter', lv: 1, race: 'orc' }, J(trackers), g => /Adrenaline Rush/.test(g.v) && /Relentless Endurance/.test(g.v) ? true : g.v);
add('Dragonborn trackers: Breath Weapon, Draconic Flight at 5', { cls: 'fighter', lv: 5, race: 'dragonborn', extra: { subrace: 'red' } }, J(trackers), g => /Breath Weapon/.test(g.v) && /Draconic Flight/.test(g.v) ? true : g.v);
// ── class features, sweep 2 ──────────────────────────────────────────
add('Mindless Rage: immunities only while raging', { cls: 'barbarian', sub: 'Path of the Berserker', lv: 6 }, J("[_sfxActive().some(a => a.name === 'Mindless Rage'), (window._previewMode = false, (currentChar._activeEffects = Object.assign(currentChar._activeEffects || {}, { rage: true })), _sfxActive().some(a => a.name === 'Mindless Rage'))].join('|')"), g => /^false\|true$/.test(g.v) ? true : `got ${g.v} (rage toggle may be stored elsewhere)`);
add('Superior Defense toggle: resist all but Force', { cls: 'monk', lv: 18 }, J("(window._previewMode = false, setFeatureEffect('superior_defense', true), JSON.stringify(((_sfxActive().find(a => a.name === 'Superior Defense') || {}).f || {}).resistAllExcept))"), eq('v', '["Force"]'));
add('Preserve Life pool = 5 x cleric level', { cls: 'cleric', sub: 'Life Domain', lv: 6 }, J("SRD_FEATURE_INFO.find(d => d.name === 'Preserve Life').text()"), contains('v', /restore 30 /));
add('Sear Undead dice = Wis modifier', { cls: 'cleric', sub: 'Life Domain', lv: 5, ab: { wis: 18 } }, J("SRD_FEATURE_INFO.find(d => d.name === 'Sear Undead').text()"), contains('v', /4d8/));
add('Aura Expansion: 30 ft at paladin 18', { cls: 'paladin', sub: 'Devotion', lv: 18 }, J("SRD_FEATURE_INFO.find(d => d.name === 'Aura of Protection').text()"), contains('v', /^30-ft/));
add('Every SRD Epic Boon can raise a score to 30', { cls: 'fighter', lv: 19 }, J("['boon of combat prowess','boon of dimensional travel','boon of fate','boon of irresistible offense','boon of spell recall','boon of the night spirit','boon of truesight'].filter(k => !(FEAT_ENGINE[k] || {}).cap30).join(',')"), eq('v', ''));
add('Boon of Truesight: Truesight 60 ft', { cls: 'fighter', lv: 19 }, J("FEAT_ENGINE['boon of truesight'].senses.truesight"), eq('v', 60));
// ── progression tables and equipment, sweep 3 ─────────────────────────
add('Bard table: d12 Inspiration from 15, prepared spells column', { cls: 'bard', lv: 15 }, J("(r => r.die + '|' + r.prepared)(CLASS_SCALING_TABLES.bard.rows[14])"), eq('v', 'd12|18'));
add('Barbarian table: 6 rages at level 20', { cls: 'barbarian', lv: 20 }, J("CLASS_SCALING_TABLES.barbarian.rows[19].rages"), eq('v', '6'));
add('Wizard prepares 25 spells at 20', { cls: 'wizard', lv: 20 }, J("getClassPreparedMax('wizard', 20)"), eq('v', 25));
add('Druid cantrips: 3 at 4, 4 at 10', { cls: 'druid', lv: 10 }, J("getClassCantripsMax('druid', 4, '') + '|' + getClassCantripsMax('druid', 10, '')"), eq('v', '3|4'));
add('Trident 1d8 Piercing, versatile 1d10', { cls: 'fighter', lv: 1 }, J("(w => w.damage.count + 'd' + w.damage.die + ' ' + w.damage.type + '|' + w.versatile_die)(PHB_WEAPONS.find(w => w.key === 'trident'))"), contains('v', /^1d8 piercing\|(1d10|d10|10)$/i));
add('Hide is Medium armour, AC 12', { cls: 'fighter', lv: 1 }, J("(a => a.type + '|' + a.ac)(PHB_ARMOUR.find(a => a.key === 'hide'))"), eq('v', 'medium|12'));
module.exports = C;
