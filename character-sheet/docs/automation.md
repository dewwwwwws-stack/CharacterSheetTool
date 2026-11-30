# What the sheet automates (SRD 5.2)

"Automated" means the sheet works out the number itself: AC, HP, saves, skills, Speed, resistances, attack and damage, spell healing, resource trackers. Features that only matter in the story (or that need the DM's judgement) are shown as text.

`tests/srd-probe.js` checks these against the SRD rules by building characters in a headless browser:

```
node tests/srd-probe.js dist/CharacterSheet.html
```

## Classes and subclasses

All 12 classes: hit points, saving throws, proficiency, spell slots, scaling tables (Rage, Sneak Attack, Martial Arts, Focus Points…), resource trackers with Short/Long Rest recovery, Unarmored Defense (Barbarian, Monk, Draconic Sorcerer), Fast Movement, Unarmored Movement, Roving, Jack of All Trades, Aura of Protection, Disciplined Survivor, Slippery Mind, Primal Champion, Champion crit range (in the dice roller too), fighting styles, Hunter's Mark from Favored Enemy.

Subclass spells are always prepared: Life, Devotion, Draconic and Fiend.

Wired in `src/js/57-srd-feature-effects.js`:

| Feature | What the sheet does |
|---|---|
| Second-Story Work (Thief 3) | Climb Speed = Speed |
| Use Magic Device (Thief 13) | 4 attunement slots |
| Radiant Strikes (Paladin 11) | +1d8 Radiant on melee weapon attack rows |
| Aura of Devotion (Devotion 7), Aura of Courage (Paladin 10) | Charmed / Frightened immunity |
| Sacred Weapon (Devotion 3) | Active Effects toggle: + Charisma modifier to melee weapon attacks |
| Disciple of Life (Life 3) | spell healing shows + 2 + slot level |
| Supreme Healing (Life 17) | spell healing dice count as their maximum |
| Foe Slayer (Ranger 20) | Hunter's Mark die is a d10 |
| Dark One's Blessing (Fiend 3) | button: Temporary HP = Charisma modifier + Warlock level |
| Mindless Rage (Berserker 6) | Charmed / Frightened immunity while raging |
| Superior Defense (Monk 18) | Active Effects toggle: Resistance to all damage but Force |

Worked-out numbers under Class features in the Active Effects panel: Brutal Strike dice (while raging), Preserve Life's healing pool, Sear Undead dice, Land's Aid, Aura of Protection size and bonus (30 ft from Paladin 18), Empowered Strikes.

## Species, backgrounds, feats

All 9 species' traits (speeds, senses, resistances, Dwarven Toughness, lineage spells and resources per Dragonborn ancestry, Elf lineage, Gnome lineage, Goliath ancestry and Tiefling legacy), background ability increases (the background's own three abilities) and origin feats, the SRD feats (Alert, Magic Initiate, Savage Attacker, Skilled, Grappler, fighting styles, Epic Boons up to 30, Boon of Truesight).

## Spells

All 339 spells: attack bonus, save DC, damage and healing read from the text, upcasting (109 spells with their own table), spells that change your own numbers (Mage Armor, Shield, Haste, Enlarge/Reduce, Hunter's Mark, Hex…) as Active Effects, and summons.

## Magic items

The +1/+2/+3 weapons, armour, shields and ammunition; stat items (Belt of Giant Strength, Amulet of Health, Gauntlets of Ogre Power, Headband of Intellect, Tomes, Manuals); AC/save items (Ring/Cloak of Protection, Bracers of Defense, Staff of Power…); charges and spells cast from items; potions as one-use effects.

Added in `src/js/58-srd-item-effects.js`: Belt of Giant Strength versions, Boots of Striding and Springing (Speed at least 30), Bracers of Archery (+2 damage with bows), Gloves of Swimming and Climbing, Eyes of the Eagle, Periapt of Health and Pearl of Power (once per dawn), Broom of Flying, and the Speed, Growth, Diminution and Gaseous Form potions. Other items with a rule worth seeing at the table (Ring of Warmth, Cloak of Displacement, Mantle of Spell Resistance…) show it in the item window.

## Rules choices

The sheet follows the SRD rules, with no house rules. A Critical Hit rolls the damage dice twice. A natural 1 or 20 only counts on attack rolls.

## Data checked against the SRD

Every SRD class at every level (spell slots, Pact Magic, cantrips, prepared spells, Rage, Focus, Sorcery Points, Channel Divinity, Wild Shape, Second Wind, invocations, weapon masteries, Metamagic, Rage damage, Sneak Attack, Martial Arts, Unarmored Movement, Bardic Inspiration die); all 38 weapons and 13 armours (dice, damage type, properties, mastery, range, AC, Strength requirement, Stealth); every spell's level, school, Concentration, components, ritual tag, class lists, damage dice and type, save ability and healing; every magic item's rarity and attunement.

The 5e-bits dataset used for the comparison has a few errors of its own (Wizard prepared spells, Druid cantrips, Trident, Sling, Hide Armor, Protection from Evil and Good, Flaming Sphere); in each case the sheet matches the published 2024 rules.
