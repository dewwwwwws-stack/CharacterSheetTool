
// ═══════════════════════════════════════════════════════════════════════
// SPECIES TEXT (1:1) - trait wording exactly as supplied by the DM
// Generated from races-sublist.md by race_build.py / race_gen.py; no word
// is typed by hand. For each species below this replaces the sheet's older
// paraphrased trait text with the supplied wording, sets creature type,
// size, speed and Darkvision range from the same file, and gives each
// lineage / ancestry (subrace) its own line or table row from that text.
// A trait that keeps its name keeps its level gate and usage pill.
// "Ability Scores" lines are deliberately not carried over: in 5.5e
// ability score increases come from the background, not the species.
// ═══════════════════════════════════════════════════════════════════════
// Species on the DM's list that the sheet did not have at all. Text and
// header values come from the same file; only what the text states
// outright is automated (size, speed, climb / swim / fly, Darkvision,
// a stated damage resistance, a fixed skill). Their spells and limited-use
// traits are text only.
const SPECIES_NEW = {};
// What each listed species automates, written from its text above:
// counters (uses and recovery checked against the trait's own sentence by
// mech_gen.py), the spells it grants and at which character level, skill
// proficiencies, stated damage resistances, and a few flags. This REPLACES
// whatever the sheet had for these species, some of which was left over
// from older versions of the same species and no longer matched the text.
const SPECIES_MECH = {
 "dragonborn": {
  "res": [
   {
    "id": "dragonborn_breath_weapon",
    "name": "Breath Weapon",
    "feature": "Breath Weapon",
    "recovery": "long",
    "profBonus": true,
    "max": 0,
    "minLevel": 1,
    "subraceReq": null,
    "was": null,
    "_spellKey": null,
    "desc": "You can use this Breath Weapon a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest."
   },
   {
    "id": "dragonborn_draconic_flight",
    "name": "Draconic Flight",
    "feature": "Draconic Flight",
    "recovery": "long",
    "profBonus": false,
    "max": 1,
    "minLevel": 5,
    "subraceReq": null,
    "was": null,
    "_spellKey": null,
    "desc": "Once you use this trait, you can't use it again until you finish a Long Rest."
   }
  ]
 },
 "dwarf": {
  "dmgres": [
   "Poison"
  ],
  "hpPerLevel": 1,
  "res": [
   {
    "id": "dwarf_stonecunning",
    "name": "Stonecunning",
    "feature": "Stonecunning",
    "recovery": "long",
    "profBonus": true,
    "max": 0,
    "minLevel": 1,
    "subraceReq": null,
    "was": null,
    "_spellKey": null,
    "desc": "You can use this Bonus Action a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest."
   }
  ]
 },
 "elf": {
  "skills": {
   "pool": [
    "Insight",
    "Perception",
    "Survival"
   ],
   "count": 1
  },
  "spellAbility": "INT",
  "sub": {
   "dark": {
    "spells": [
     {
      "key": "dancing_lights",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "faerie_fire",
      "minLevel": 3
     },
     {
      "key": "darkness",
      "minLevel": 5
     }
    ]
   },
   "high": {
    "spells": [
     {
      "key": "prestidigitation",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "detect_magic",
      "minLevel": 3
     },
     {
      "key": "misty_step",
      "minLevel": 5
     }
    ]
   },
   "wood": {
    "spells": [
     {
      "key": "druidcraft",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "longstrider",
      "minLevel": 3
     },
     {
      "key": "pass_without_trace",
      "minLevel": 5
     }
    ]
   }
  },
  "res": []
 },
 "gnome": {
  "spellAbility": "INT",
  "sub": {
   "forest": {
    "spells": [
     {
      "key": "minor_illusion",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "speak_with_animals",
      "minLevel": 1
     }
    ]
   },
   "rock": {
    "spells": [
     {
      "key": "mending",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "prestidigitation",
      "cantrip": true,
      "minLevel": 1
     }
    ]
   }
  },
  "res": [
   {
    "id": "gnome_gnomish_lineage",
    "name": "Speak with Animals",
    "feature": "Gnomish Lineage",
    "recovery": "long",
    "profBonus": true,
    "max": 0,
    "minLevel": 1,
    "subraceReq": "forest",
    "was": "Speak with Animals",
    "_spellKey": "speak_with_animals",
    "desc": "You can cast it without a spell slot a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest."
   }
  ]
 },
 "goliath": {
  "carrySizeUp": true,
  "sub": {
   "cloud": {
    "dmgres": []
   },
   "fire": {
    "dmgres": []
   },
   "frost": {
    "dmgres": []
   },
   "hill": {
    "dmgres": []
   },
   "stone": {
    "dmgres": []
   },
   "storm": {
    "dmgres": []
   }
  },
  "res": [
   {
    "id": "goliath_giant_ancestry",
    "name": "Giant Ancestry",
    "feature": "Giant Ancestry",
    "recovery": "long",
    "profBonus": true,
    "max": 0,
    "minLevel": 1,
    "subraceReq": null,
    "was": "Giant Ancestry Trait",
    "_spellKey": null,
    "desc": "Choose one of the following benefits—a supernatural boon from your ancestry; you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest: Cloud's Jaunt (Cloud Giant)."
   },
   {
    "id": "goliath_large_form",
    "name": "Large Form",
    "feature": "Large Form",
    "recovery": "long",
    "profBonus": false,
    "max": 1,
    "minLevel": 5,
    "subraceReq": null,
    "was": null,
    "_spellKey": null,
    "desc": "Once you use this trait, you can't use it again until you finish a Long Rest."
   }
  ]
 },
 "halfling": {
  "res": []
 },
 "human": {
  "skills": {
   "pool": "any",
   "count": 1
  },
  "res": []
 },
 "orc": {
  "res": [
   {
    "id": "orc_adrenaline_rush",
    "name": "Adrenaline Rush",
    "feature": "Adrenaline Rush",
    "recovery": "short",
    "profBonus": true,
    "max": 0,
    "minLevel": 1,
    "subraceReq": null,
    "was": null,
    "_spellKey": null,
    "desc": "You can use this trait a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Short or Long Rest."
   },
   {
    "id": "orc_relentless_endurance",
    "name": "Relentless Endurance",
    "feature": "Relentless Endurance",
    "recovery": "long",
    "profBonus": false,
    "max": 1,
    "minLevel": 1,
    "subraceReq": null,
    "was": null,
    "_spellKey": null,
    "desc": "Once you use this trait, you can't do so again until you finish a Long Rest."
   }
  ]
 },
 "tiefling": {
  "dmgres": [],
  "spellAbility": "INT",
  "spells": [
   {
    "key": "thaumaturgy",
    "cantrip": true,
    "minLevel": 1
   }
  ],
  "sub": {
   "abyssal": {
    "dmgres": [
     "Poison"
    ],
    "spells": [
     {
      "key": "poison_spray",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "ray_of_sickness",
      "minLevel": 3
     },
     {
      "key": "hold_person",
      "minLevel": 5
     }
    ]
   },
   "chthonic": {
    "dmgres": [
     "Necrotic"
    ],
    "spells": [
     {
      "key": "chill_touch",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "false_life",
      "minLevel": 3
     },
     {
      "key": "ray_of_enfeeblement",
      "minLevel": 5
     }
    ]
   },
   "infernal": {
    "dmgres": [
     "Fire"
    ],
    "spells": [
     {
      "key": "fire_bolt",
      "cantrip": true,
      "minLevel": 1
     },
     {
      "key": "hellish_rebuke",
      "minLevel": 3
     },
     {
      "key": "darkness",
      "minLevel": 5
     }
    ]
   }
  },
  "res": []
 }
};
const SPECIES_TEXT = {
 "dragonborn": {
  "file": "Dragonborn",
  "type": "Humanoid",
  "sizeText": "Medium (about 5-7 feet tall)",
  "speedText": "30 feet",
  "size": "Medium",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Draconic Ancestry",
    "desc": "Your lineage stems from a dragon progenitor. Choose the kind of dragon from the Draconic Ancestors table. Your choice affects your Breath Weapon and Damage Resistance traits as well as your appearance.\n[TABLE:Draconic Ancestors]Dragon;;Damage Type~~Black;;Acid~~Blue;;Lightning~~Brass;;Fire~~Bronze;;Lightning~~Copper;;Acid~~Gold;;Fire~~Green;;Poison~~Red;;Fire~~Silver;;Cold~~White;;Cold[/TABLE]"
   },
   {
    "name": "Breath Weapon",
    "desc": "When you take the Attack action on your turn, you can replace one of your attacks with an exhalation of magical energy in either a 15-foot Cone or a 30-foot Line that is 5 feet wide (choose the shape each time). Each creature in that area must make a Dexterity saving throw (DC 8 plus your Constitution modifier and Proficiency Bonus). On a failed save, a creature takes 1d10 damage of the type determined by your Draconic Ancestry trait. On a successful save, a creature takes half as much damage. This damage increases by 1d10 when you reach character levels 5 (2d10), 11 (3d10), and 17 (4d10).\nYou can use this Breath Weapon a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest."
   },
   {
    "name": "Damage Resistance",
    "desc": "You have Resistance to the damage type determined by your Draconic Ancestry trait."
   },
   {
    "name": "Darkvision",
    "desc": "You have Darkvision with a range of 60 feet."
   },
   {
    "name": "Draconic Flight",
    "desc": "When you reach character level 5, you can channel draconic magic to give yourself temporary flight. As a Bonus Action, you sprout spectral wings on your back that last for 10 minutes or until you retract the wings (no action required) or have the Incapacitated condition. During that time, you have a Fly Speed equal to your Speed. Your wings appear to be made of the same energy as your Breath Weapon. Once you use this trait, you can't use it again until you finish a Long Rest."
   }
  ],
  "darkvision": 60,
  "subraces": {
   "black": {
    "trait": "Damage Type. Acid"
   },
   "blue": {
    "trait": "Damage Type. Lightning"
   },
   "brass": {
    "trait": "Damage Type. Fire"
   },
   "bronze": {
    "trait": "Damage Type. Lightning"
   },
   "copper": {
    "trait": "Damage Type. Acid"
   },
   "gold": {
    "trait": "Damage Type. Fire"
   },
   "green": {
    "trait": "Damage Type. Poison"
   },
   "red": {
    "trait": "Damage Type. Fire"
   },
   "silver": {
    "trait": "Damage Type. Cold"
   },
   "white": {
    "trait": "Damage Type. Cold"
   }
  }
 },
 "dwarf": {
  "file": "Dwarf",
  "type": "Humanoid",
  "sizeText": "Medium (about 4-5 feet tall)",
  "speedText": "30 feet",
  "size": "Medium",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Darkvision",
    "desc": "You have Darkvision with a range of 120 feet."
   },
   {
    "name": "Dwarven Resilience",
    "desc": "You have Resistance to Poison damage. You also have Advantage on saving throws you make to avoid or end the Poisoned condition."
   },
   {
    "name": "Dwarven Toughness",
    "desc": "Your Hit Point maximum increases by 1, and it increases by 1 again whenever you gain a level."
   },
   {
    "name": "Stonecunning",
    "desc": "As a Bonus Action, you gain Tremorsense with a range of 60 feet for 10 minutes. You must be on a stone surface or touching a stone surface to use this Tremorsense. The stone can be natural or worked.\nYou can use this Bonus Action a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest."
   }
  ],
  "darkvision": 120
 },
 "elf": {
  "file": "Elf",
  "type": "Humanoid",
  "sizeText": "Medium (about 5-6 feet tall)",
  "speedText": "30 feet",
  "size": "Medium",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Darkvision",
    "desc": "You have Darkvision with a range of 60 feet."
   },
   {
    "name": "Elven Lineage",
    "desc": "You are part of a lineage that grants you supernatural abilities. Choose a lineage from the Elven Lineages table. You gain the level 1 benefit of that lineage.\nWhen you reach character levels 3 and 5, you learn a higher-level spell, as shown on the table. You always have that spell prepared. You can cast it once without a spell slot, and you regain the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have of the appropriate level.\nIntelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait (choose the ability when you select the lineage).\n[TABLE:Elven Lineages]Lineage;;Level 1;;Level 3;;Level 5~~Drow;;The range of your Darkvision increases to 120 feet. You also know the Dancing Lights cantrip.;;Faerie Fire;;Darkness~~High Elf;;You know the Prestidigitation cantrip. Whenever you finish a Long Rest, you can replace that cantrip with a different cantrip from the Wizard spell list.;;Detect Magic;;Misty Step~~Wood Elf;;Your Speed increases to 35 feet. You also know the Druidcraft cantrip.;;Longstrider;;Pass without Trace[/TABLE]"
   },
   {
    "name": "Fey Ancestry",
    "desc": "You have Advantage on saving throws you make to avoid or end the Charmed condition."
   },
   {
    "name": "Keen Senses",
    "desc": "You have proficiency in the Insight, Perception, or Survival skill."
   },
   {
    "name": "Trance",
    "desc": "You don't need to sleep, and magic can't put you to sleep. You can finish a Long Rest in 4 hours if you spend those hours in a trancelike meditation, during which you retain consciousness."
   }
  ],
  "darkvision": 60,
  "subraces": {
   "dark": {
    "trait": "Level 1. The range of your Darkvision increases to 120 feet. You also know the Dancing Lights cantrip.\nLevel 3. Faerie Fire\nLevel 5. Darkness",
    "name": "Drow"
   },
   "high": {
    "trait": "Level 1. You know the Prestidigitation cantrip. Whenever you finish a Long Rest, you can replace that cantrip with a different cantrip from the Wizard spell list.\nLevel 3. Detect Magic\nLevel 5. Misty Step"
   },
   "wood": {
    "trait": "Level 1. Your Speed increases to 35 feet. You also know the Druidcraft cantrip.\nLevel 3. Longstrider\nLevel 5. Pass without Trace"
   }
  }
 },
 "gnome": {
  "file": "Gnome",
  "type": "Humanoid",
  "sizeText": "Small (about 3-4 feet tall)",
  "speedText": "30 feet",
  "size": "Small",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Darkvision",
    "desc": "You have Darkvision with a range of 60 feet."
   },
   {
    "name": "Gnomish Cunning",
    "desc": "You have Advantage on Intelligence, Wisdom, and Charisma saving throws."
   },
   {
    "name": "Gnomish Lineage",
    "desc": "You are part of a lineage that grants you supernatural abilities. Choose one of the following options; whichever one you choose, Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait (choose the ability when you select the lineage):\nForest Gnome. You know the Minor Illusion cantrip. You also always have the Speak with Animals spell prepared. You can cast it without a spell slot a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest. You can also use any spell slots you have to cast the spell.\nRock Gnome. You know the Mending and Prestidigitation cantrips. In addition, you can spend 10 minutes casting Prestidigitation to create a Tiny clockwork device (AC 5, 1 HP), such as a toy, fire starter, or music box. When you create the device, you determine its function by choosing one effect from Prestidigitation; the device produces that effect whenever you or another creature takes a Bonus Action to activate it with a touch. If the chosen effect has options within it, you choose one of those options for the device when you create it. For example, if you choose the spell's ignite-extinguish effect, you determine whether the device ignites or extinguishes fire; the device doesn't do both. You can have three such devices in existence at a time, and each falls apart 8 hours after its creation or when you dismantle it with a touch as a Utilize action."
   }
  ],
  "darkvision": 60,
  "subraces": {
   "forest": {
    "trait": "Forest Gnome. You know the Minor Illusion cantrip. You also always have the Speak with Animals spell prepared. You can cast it without a spell slot a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest. You can also use any spell slots you have to cast the spell."
   },
   "rock": {
    "trait": "Rock Gnome. You know the Mending and Prestidigitation cantrips. In addition, you can spend 10 minutes casting Prestidigitation to create a Tiny clockwork device (AC 5, 1 HP), such as a toy, fire starter, or music box. When you create the device, you determine its function by choosing one effect from Prestidigitation; the device produces that effect whenever you or another creature takes a Bonus Action to activate it with a touch. If the chosen effect has options within it, you choose one of those options for the device when you create it. For example, if you choose the spell's ignite-extinguish effect, you determine whether the device ignites or extinguishes fire; the device doesn't do both. You can have three such devices in existence at a time, and each falls apart 8 hours after its creation or when you dismantle it with a touch as a Utilize action."
   }
  }
 },
 "goliath": {
  "file": "Goliath",
  "type": "Humanoid",
  "sizeText": "Medium (about 7-8 feet tall)",
  "speedText": "35 feet",
  "size": "Medium",
  "speed": 35,
  "intro": "",
  "features": [
   {
    "name": "Giant Ancestry",
    "desc": "You are descended from Giants. Choose one of the following benefits—a supernatural boon from your ancestry; you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest:\nCloud's Jaunt (Cloud Giant). As a Bonus Action, you magically teleport up to 30 feet to an unoccupied space you can see.\nFire's Burn (Fire Giant). When you hit a target with an attack roll and deal damage to it, you can also deal 1d10 Fire damage to that target.\nFrost's Chill (Frost Giant). When you hit a target with an attack roll and deal damage to it, you can also deal 1d6 Cold damage to that target and reduce its Speed by 10 feet until the start of your next turn.\nHill's Tumble (Hill Giant). When you hit a Large or smaller creature with an attack roll and deal damage to it, you can give that target the Prone condition.\nStone's Endurance (Stone Giant). When you take damage, you can take a Reaction to roll 1d12. Add your Constitution modifier to the number rolled and reduce the damage by that total.\nStorm's Thunder (Storm Giant). When you take damage from a creature within 60 feet of you, you can take a Reaction to deal 1d8 Thunder damage to that creature."
   },
   {
    "name": "Large Form",
    "desc": "Starting at character level 5, you can change your size to Large as a Bonus Action if you're in a big enough space. This transformation lasts for 10 minutes or until you end it (no action required). For that duration, you have Advantage on Strength checks, and your Speed increases by 10 feet. Once you use this trait, you can't use it again until you finish a Long Rest."
   },
   {
    "name": "Powerful Build",
    "desc": "You have Advantage on any ability check you make to end the Grappled condition. You also count as one size larger when determining your carrying capacity."
   }
  ],
  "subraces": {
   "cloud": {
    "trait": "Cloud's Jaunt (Cloud Giant). As a Bonus Action, you magically teleport up to 30 feet to an unoccupied space you can see."
   },
   "fire": {
    "trait": "Fire's Burn (Fire Giant). When you hit a target with an attack roll and deal damage to it, you can also deal 1d10 Fire damage to that target."
   },
   "frost": {
    "trait": "Frost's Chill (Frost Giant). When you hit a target with an attack roll and deal damage to it, you can also deal 1d6 Cold damage to that target and reduce its Speed by 10 feet until the start of your next turn."
   },
   "hill": {
    "trait": "Hill's Tumble (Hill Giant). When you hit a Large or smaller creature with an attack roll and deal damage to it, you can give that target the Prone condition."
   },
   "stone": {
    "trait": "Stone's Endurance (Stone Giant). When you take damage, you can take a Reaction to roll 1d12. Add your Constitution modifier to the number rolled and reduce the damage by that total."
   },
   "storm": {
    "trait": "Storm's Thunder (Storm Giant). When you take damage from a creature within 60 feet of you, you can take a Reaction to deal 1d8 Thunder damage to that creature."
   }
  }
 },
 "halfling": {
  "file": "Halfling",
  "type": "Humanoid",
  "sizeText": "Small (about 2-3 feet tall)",
  "speedText": "30 feet",
  "size": "Small",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Brave",
    "desc": "You have Advantage on saving throws you make to avoid or end the Frightened condition."
   },
   {
    "name": "Halfling Nimbleness",
    "desc": "You can move through the space of any creature that is a size larger than you, but you can't stop in the same space."
   },
   {
    "name": "Luck",
    "desc": "When you roll a 1 on the d20 of a D20 Test, you can reroll the die, and you must use the new roll."
   },
   {
    "name": "Naturally Stealthy",
    "desc": "You can take the Hide action even when you are obscured only by a creature that is at least one size larger than you."
   }
  ]
 },
 "human": {
  "file": "Human",
  "type": "Humanoid",
  "sizeText": "Medium (about 4-7 feet tall) or Small (about 2-4 feet tall), chosen when you select this species",
  "speedText": "30 feet",
  "size": "Medium or Small",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Resourceful",
    "desc": "You gain Heroic Inspiration whenever you finish a Long Rest."
   },
   {
    "name": "Skillful",
    "desc": "You gain proficiency in one skill of your choice."
   },
   {
    "name": "Versatile",
    "desc": "You gain an Origin feat of your choice."
   }
  ]
 },
 "orc": {
  "file": "Orc",
  "type": "Humanoid",
  "sizeText": "Medium (about 6-7 feet tall)",
  "speedText": "30 feet",
  "size": "Medium",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Adrenaline Rush",
    "desc": "You can take the Dash action as a Bonus Action. When you do so, you gain a number of Temporary Hit Points equal to your Proficiency Bonus.\nYou can use this trait a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Short or Long Rest."
   },
   {
    "name": "Darkvision",
    "desc": "You have Darkvision with a range of 120 feet."
   },
   {
    "name": "Relentless Endurance",
    "desc": "When you are reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead. Once you use this trait, you can't do so again until you finish a Long Rest."
   }
  ],
  "darkvision": 120
 },
 "tiefling": {
  "file": "Tiefling",
  "type": "Humanoid",
  "sizeText": "Medium (about 4-7 feet tall) or Small (about 3-4 feet tall), chosen when you select this species",
  "speedText": "30 feet",
  "size": "Medium or Small",
  "speed": 30,
  "intro": "",
  "features": [
   {
    "name": "Darkvision",
    "desc": "You have Darkvision with a range of 60 feet."
   },
   {
    "name": "Fiendish Legacy",
    "desc": "You are the recipient of a legacy that grants you supernatural abilities. Choose a legacy from the Fiendish Legacies table. You gain the level 1 benefit of the chosen legacy.\nWhen you reach character levels 3 and 5, you learn a higher-level spell, as shown on the table. You always have that spell prepared. You can cast it once without a spell slot, and you regain the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have of the appropriate level. Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait (choose the ability when you select the legacy).\n[TABLE:Fiendish Legacies]Legacy;;Level 1;;Level 3;;Level 5~~Abyssal;;You have Resistance to Poison damage. You also know the Poison Spray cantrip.;;Ray of Sickness;;Hold Person~~Chthonic;;You have Resistance to Necrotic damage. You also know the Chill Touch cantrip.;;False Life;;Ray of Enfeeblement~~Infernal;;You have Resistance to Fire damage. You also know the Fire Bolt cantrip.;;Hellish Rebuke;;Darkness[/TABLE]"
   },
   {
    "name": "Otherworldly Presence",
    "desc": "You know the Thaumaturgy cantrip. When you cast it with this trait, the spell uses the same spellcasting ability you use for your Fiendish Legacy Trait."
   }
  ],
  "darkvision": 60,
  "subraces": {
   "abyssal": {
    "trait": "Level 1. You have Resistance to Poison damage. You also know the Poison Spray cantrip.\nLevel 3. Ray of Sickness\nLevel 5. Hold Person"
   },
   "chthonic": {
    "trait": "Level 1. You have Resistance to Necrotic damage. You also know the Chill Touch cantrip.\nLevel 3. False Life\nLevel 5. Ray of Enfeeblement"
   },
   "infernal": {
    "trait": "Level 1. You have Resistance to Fire damage. You also know the Fire Bolt cantrip.\nLevel 3. Hellish Rebuke\nLevel 5. Darkness"
   }
  }
 }
};
(function () {
  if (typeof PHB_RACES === 'undefined') return;
  Object.entries(SPECIES_TEXT).forEach(([key, t]) => {
    const r = PHB_RACES[key]; if (!r) return;
    const old = {}; (r.features || []).forEach(f => { old[String(f.name || '').toLowerCase()] = f; });
    r.features = t.features.map(f => {
      const o = old[f.name.toLowerCase()];
      return { name: f.name, level: o?.level ?? 1, desc: f.desc, usages: o?.usages ?? null, recovery: o?.recovery ?? null };
    });
    r.type = t.type; r.sizeText = t.sizeText; r.speedText = t.speedText; r.intro = t.intro || '';
    r.size = t.size; r.speed = t.speed;
    if ('darkvision' in t) r.darkvision = t.darkvision;
    if (t.climbEqualsSpeed) r.climbEqualsSpeed = true;
    if (t.swimEqualsSpeed) r.swimEqualsSpeed = true;
    if (t.name) r.name = t.name;
    delete r.trait;
    r._fromSuppliedText = true;
    Object.entries(t.subraces || {}).forEach(([sk, st]) => {
      if (!r.subraces) r.subraces = {};
      if (!r.subraces[sk]) r.subraces[sk] = { name: st.name || sk, trait: '', dmgres: [] };
      r.subraces[sk].trait = st.trait;
      if (st.name) r.subraces[sk].name = st.name;
      if ('darkvision' in st) r.subraces[sk].darkvision = st.darkvision;
    });
  });
  Object.entries(SPECIES_NEW).forEach(([key, r]) => { if (!PHB_RACES[key]) PHB_RACES[key] = r; });
  // The DM's list is the whole list: every other species stays defined (so
  // a character who already has one keeps working and showing correctly)
  // but is hidden from the pickers. To bring one back, add its key to the
  // SPECIES_UNHIDE list just below.
  if (PHB_RACES.multiverse_deep_gnome) PHB_RACES.multiverse_deep_gnome.name = 'Deep Gnome (MPMM)';   // the list calls it Deep Gnome
  const SPECIES_UNHIDE = [];   // e.g. ['astral_elf', 'thri_kreen']
  Object.entries(PHB_RACES).forEach(([key, r]) => { r.hidden = !(key in SPECIES_TEXT) && !(key in SPECIES_NEW) && !SPECIES_UNHIDE.includes(key); });
  // Dwarf has no lineages in the supplied text; the old "Mountain Dwarf" option goes.
  if (PHB_RACES.dwarf?.subraces) delete PHB_RACES.dwarf.subraces.mountain;
  // ── mechanics from the text ──
  (function () {
    const lc = v => String(v || '').toLowerCase();
    const arr = (n, min) => Array.from({ length: 21 }, (_, i) => (i >= (min || 1) ? n : 0));
    const pretty = k => k.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const spellEntry = sp => {
      const hit = (typeof PHB_SPELL_LIST !== 'undefined') ? PHB_SPELL_LIST.find(x => x.key === sp.key) : null;
      return { key: sp.key, name: hit ? hit.name : pretty(sp.key), minLevel: sp.minLevel || 1,
        ...(sp.cantrip ? { cantrip: true } : {}), ...(sp.noResource ? { noResource: true } : {}) };
    };
    Object.entries(SPECIES_MECH).forEach(([key, mech]) => {
      const r = PHB_RACES[key]; if (!r) return;
      if ('dmgres' in mech) r.dmgres = mech.dmgres.slice();
      if (mech.spellAbility) r.spellAbility = mech.spellAbility; else delete r.spellAbility;
      ['carrySizeUp', 'hpPerLevel', 'initProf', 'acBonus'].forEach(f => { if (f in mech) r[f] = mech[f]; });
      if (typeof RACE_SKILL_POOLS !== 'undefined') {
        if (mech.skills) RACE_SKILL_POOLS[key] = { ...mech.skills, name: r.name }; else delete RACE_SKILL_POOLS[key];
      }
      if (typeof RACIAL_BONUS_SPELLS !== 'undefined' && !mech.keepSpells) {
        RACIAL_BONUS_SPELLS[key] = (mech.spells || []).map(spellEntry);
        Object.keys(r.subraces || {}).forEach(sk => { RACIAL_BONUS_SPELLS[key + '/' + sk] = ((mech.sub || {})[sk]?.spells || []).map(spellEntry); });
      }
      Object.entries(mech.sub || {}).forEach(([sk, sm]) => {
        const sr = r.subraces?.[sk]; if (!sr) return;
        if ('dmgres' in sm) sr.dmgres = sm.dmgres.slice();
        if (mech.spellAbility) sr.spellAbility = mech.spellAbility;
      });
      if ('res' in mech && typeof RACIAL_RESOURCES !== 'undefined') {
        const old = RACIAL_RESOURCES[key] || [];
        RACIAL_RESOURCES[key] = mech.res.map(x => {
          // keep the old counter's id where it is the same counter, so marked uses carry over
          const prev = old.find(o => [x.name, x.was, x.feature].filter(Boolean).map(lc).includes(lc(o.name)));
          const f = (r.features || []).find(ft => ft.name === x.feature);
          if (f && !x.subraceReq) { f.usages = x.profBonus ? 'prof_bonus' : x.max; f.recovery = x.recovery === 'short' ? 'short rest' : 'long rest'; if (x.minLevel > 1) f.level = x.minLevel; }
          return { id: prev ? prev.id : x.id, name: x.name, recovery: x.recovery, maxByLevel: arr(x.profBonus ? 0 : x.max, x.minLevel),
            ...(x.profBonus ? { profBonus: true } : {}), minLevel: x.minLevel || 1,
            ...(x.subraceReq ? { subraceReq: x.subraceReq } : {}), ...(x._spellKey ? { _spellKey: x._spellKey } : {}), desc: x.desc };
        });
      }
    });
  })();
  // species ability score text is not shown or used anywhere (5.5e: backgrounds grant these)
  Object.values(PHB_RACES).forEach(r => { delete r.scorestxt; delete r.asi; delete r.asiNote; delete r.scoresTxt;
    Object.values(r.subraces || {}).forEach(sr => { delete sr.scorestxt; }); });
})();
