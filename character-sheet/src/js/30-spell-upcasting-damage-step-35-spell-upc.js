
// ═══════════════════════════════════════════════════════════
// SPELL UPCASTING & DAMAGE (step 35). SPELL_UPCAST is generated from each
// spell's own "Using a Higher-Level Spell Slot" / "At Higher Levels" text
// (tooling/spells_audit/upcast.py). It drives the dice Quick Play rolls and
// a "Cast at level N" line in the spell window.
// ═══════════════════════════════════════════════════════════
const SPELL_UPCAST = {"absorb_elements":{"dice":[[1,6,1,null]]},"aganazzar_s_scorcher":{"dice":[[1,8,1,null]]},"aid":{"flat":[[5,"hp"]]},"air_bubble":{"per":[[2,"+{n} globes"]]},"animal_friendship":{"per":[[1,"+{n} Beast{s}"]]},"animal_messenger":{"per":[[48,"duration +{n} hours"]]},"animate_dead":{"per":[[2,"+{n} Undead"]]},"animate_objects":{"dice":[],"tiers":[[6,"Slam damage +1d4 (Medium or smaller), +1d6 (Large) or +1d12 (Huge) per level above 5 (Summon tab)"]]},"antagonize":{"dice":[[1,4,1,null]]},"arcane_vigor":{"per":[[1,"+{n} Hit Point Di{ce}"]]},"armor_of_agathys":{"flat":[[5,"tempHP"],[5,"dmg"]]},"arms_of_hadar":{"dice":[[1,6,1,null]]},"ashardalon_s_stride":{"base":[[1,6,"Fire","trail of heat"]],"dice":[[1,6,1,"Fire"]],"per":[[5,"Speed +{n} ft"]]},"astral_flood":{"dice":[[1,10,1,null]]},"backlash":{"dice":[[1,6,1,"Force"]],"per":[[1,"damage reduction +{n}d6"]]},"bane":{"per":[[1,"+{n} target{s}"]]},"banishment":{"per":[[1,"+{n} target{s}"]]},"battle_familiar":{"summon":true,"tiers":[[3,"The stat block uses this slot level (Summon tab)"]]},"bestow_curse":{"tiers":[[4,"Concentration up to 10 minutes"],[5,"no Concentration, lasts 8 hours"],[7,"no Concentration, lasts 24 hours"],[9,"lasts until dispelled"]]},"bigbys_hand":{"base":[[4,6,"Bludgeoning","Grasping Hand crush, + your spellcasting modifier"]],"dice":[[2,8,1,"Force"],[2,6,1,"Bludgeoning"]]},"blade_of_disaster":{"attack":"melee"},"bleeding_darkness":{"dice":[[1,8,1,null]]},"bless":{"per":[[1,"+{n} target{s}"]]},"blight":{"dice":[[1,8,1,null]]},"blinding_smite":{"dice":[[1,8,1,null]]},"blindness_deafness":{"per":[[1,"+{n} target{s}"]]},"bones_of_the_earth":{"per":[[2,"+{n} pillars"]]},"booming_blade":{"cantrip":{"1":[[1,8,"Thunder","if the target moves"]],"11":[[2,8,"Thunder","on a hit"],[3,8,"Thunder","if the target moves"]],"17":[[3,8,"Thunder","on a hit"],[4,8,"Thunder","if the target moves"]],"5":[[1,8,"Thunder","on a hit"],[2,8,"Thunder","if the target moves"]]}},"burning_hands":{"dice":[[1,6,1,null]]},"cacophonic_shield":{"dice":[[1,6,1,null]]},"call_lightning":{"dice":[[1,10,1,null]]},"catapult":{"dice":[[1,8,1,null]],"per":[[5,"object weight +{n} lb"]]},"catnap":{"per":[[1,"+{n} willing target{s}"]]},"cause_fear":{"per":[[1,"+{n} target{s}"]]},"chain_lightning":{"per":[[1,"+{n} bolt{s}"]]},"chaos_bolt":{"base":[[2,8,null,"type from one d8"],[1,6,null,""]],"dice":[[1,6,1,null]]},"charm_monster":{"per":[[1,"+{n} target{s}"]]},"charm_person":{"per":[[1,"+{n} target{s}"]]},"chromatic_orb":{"dice":[[1,8,1,null]],"per":[[1,"the orb can leap up to {n} more time{s}"]]},"circle_of_death":{"dice":[[2,8,1,null]]},"cloud_of_daggers":{"dice":[[2,4,1,null]]},"cloudkill":{"dice":[[1,8,1,null]]},"command":{"per":[[1,"+{n} target{s}"]]},"cone_of_cold":{"dice":[[1,8,1,null]]},"confusion":{"per":[[5,"radius +{n} ft"]]},"conjure_animals":{"dice":[[1,10,1,null]]},"conjure_barrage":{"dice":[[1,8,1,null]]},"conjure_celestial":{"dice":[[1,12,1,"Radiant"]],"heal":[1,12]},"conjure_constructs":{"dice":[[1,6,1,null]],"per":[[1,"Temporary Hit Points +{n}d6"]]},"conjure_elemental":{"dice":[[1,8,1,null]]},"conjure_fey":{"base":[[3,12,"Psychic","+ your spellcasting modifier"]],"dice":[[1,12,1,null]]},"conjure_minor_elementals":{"dice":[[1,8,1,null]]},"conjure_tools":{"tiers":[[3,"you work as efficiently as two characters"]]},"conjure_woodland_beings":{"dice":[[1,8,1,null]]},"contaminated_power":{"base":[[1,12,"Necrotic","extra per contamination level, once per turn"]]},"cordon_of_arrows":{"per":[[2,"+{n} pieces of ammunition"]]},"create_homunculus":{"base":[[2,4,"Piercing","you take"]]},"create_or_destroy_water":{"per":[[10,"+{n} gallons of water, or the Cube +{f5} ft"]]},"create_undead":{"tiers":[[7,"four Ghouls"],[8,"five Ghouls, or two Ghasts or Wights"],[9,"six Ghouls, three Ghasts or Wights, or two Mummies"]]},"creation":{"per":[[5,"Cube +{n} ft"]]},"crown_of_stars":{"per":[[2,"+{n} motes"]]},"cure_wounds":{"heal":[2,8]},"danse_macabre":{"per":[[2,"+{n} corpses"]]},"delayed_blast_fireball":{"base":[[12,6,"Fire","base"]],"dice":[[1,6,1,null]]},"delerium_blast":{"base":[[10,6,"Psychic",""]],"dice":[[2,6,1,null]]},"delerium_orb":{"dice":[[2,6,1,null]]},"disintegrate":{"dice":[[3,6,1,null]]},"dispel_magic":{"tiers":[[4,"automatically ends spells of this slot level or lower"]]},"dissonant_whispers":{"dice":[[1,6,1,null]]},"distort_value":{"per":[[1,"object size +{n} ft"]]},"divine_smite":{"dice":[[1,8,1,null]]},"dominate_beast":{"tiers":[[5,"Concentration up to 10 minutes"],[6,"Concentration up to 1 hour"],[7,"Concentration up to 8 hours"]]},"dominate_monster":{"tiers":[[9,"Concentration up to 8 hours"]]},"dominate_person":{"tiers":[[6,"Concentration up to 10 minutes"],[7,"Concentration up to 1 hour"],[8,"Concentration up to 8 hours"]]},"dragons_breath":{"dice":[[1,6,1,null]]},"dueling_ground":{"per":[[1,"+{n} willing target{s}"]]},"dust_devil":{"dice":[[1,8,1,null]]},"earth_tremor":{"dice":[[1,6,1,null]]},"ectoplasmic_trail":{"per":[[10,"Speed +{n} ft while cloaked"]]},"elemental_bane":{"per":[[1,"+{n} target{s}"]]},"elemental_weapon":{"tiers":[[5,"+2 to hit, extra damage 2d4"],[7,"+3 to hit, extra damage 3d4"]]},"elminster_s_effulgent_spheres":{"per":[[1,"+{n} sphere{s}"]]},"enervation":{"dice":[[1,8,1,null]]},"enhance_ability":{"per":[[1,"+{n} target{s}"]]},"ensnaring_strike":{"dice":[[1,6,1,null]]},"erupting_earth":{"dice":[[1,12,1,null]]},"etherealness":{"per":[[3,"up to {n} more willing creature{s}"]]},"false_life":{"flat":[[5,"tempHP"]]},"fast_friends":{"per":[[1,"+{n} target{s}"]]},"festering_blast":{"dice":[[1,10,1,null]]},"find_steed":{"summon":true,"tiers":[[3,"The stat block uses this slot level (Summon tab)"]]},"fireball":{"dice":[[1,6,1,null]]},"flame_arrows":{"base":[[1,6,"Fire","extra on a hit"]],"per":[[2,"+{n} pieces of ammunition"]]},"flame_blade":{"base":[[3,6,"Fire","+ your spellcasting modifier"]],"dice":[[1,6,1,null]]},"flame_strike":{"dice":[[1,6,1,"Fire"],[1,6,1,"Radiant"]]},"flaming_sphere":{"dice":[[1,6,1,null]]},"flock_of_familiars":{"per":[[1,"+{n} familiar{s}"]]},"fly":{"per":[[1,"+{n} target{s}"]]},"fog_cloud":{"per":[[20,"fog radius +{n} ft"]]},"fortune_s_favor":{"per":[[1,"+{n} target{s}"]]},"freedom_of_movement":{"per":[[1,"+{n} target{s}"]]},"frost_fingers":{"dice":[[1,8,1,null]]},"galder_s_speedy_courier":{"tiers":[[8,"can send the chest to another plane"]]},"galder_s_tower":{"per":[[1,"+{n} stor{y}"]]},"gaseous_form":{"per":[[1,"+{n} target{s}"]]},"gate_seal":{"tiers":[[6,"lasts until dispelled"]]},"geas":{"tiers":[[7,"lasts 365 days"],[9,"lasts until ended by Remove Curse, Greater Restoration or Wish"]]},"giant_insect":{"summon":true,"tiers":[[5,"The stat block uses this slot level (Summon tab)"]]},"globe_of_invulnerability":{"per":[[1,"blocks spells of {n} more level{s}"]]},"glyph_of_warding":{"base":[[5,8,null,"explosive rune: Acid, Cold, Fire, Lightning or Thunder"]],"dice":[[1,8,1,null]],"tiers":[[4,"a spell glyph can hold a spell of up to this slot level"]]},"grasping_vine":{"per":[[1,"can grapple {n} more creature{s}"]]},"grave_ground":{"dice":[[1,6,1,null]]},"gravity_fissure":{"dice":[[1,8,1,null]]},"gravity_sinkhole":{"dice":[[1,10,1,null]]},"green_flame_blade":{"cantrip":{"1":[[0,0,"Fire","second creature: your spellcasting modifier"]],"11":[[2,8,"Fire","on a hit"],[2,8,"Fire","second creature (+ modifier)"]],"17":[[3,8,"Fire","on a hit"],[3,8,"Fire","second creature (+ modifier)"]],"5":[[1,8,"Fire","on a hit"],[1,8,"Fire","second creature (+ your spellcasting modifier)"]]}},"guardian_of_nature":{"base":[[1,6,"Force","extra on melee weapon hits (Primal Beast)"]]},"guiding_bolt":{"dice":[[1,6,1,null]]},"hail_of_thorns":{"dice":[[1,10,1,null]]},"heal":{"healFlat":10},"healing_spirit":{"heal":[1,6],"healBase":[1,6]},"healing_word":{"heal":[2,4]},"heat_metal":{"dice":[[1,8,1,null]]},"hellish_rebuke":{"dice":[[1,10,1,null]]},"heroism":{"per":[[1,"+{n} target{s}"]]},"hex":{"tiers":[[2,"Concentration up to 4 hours"],[3,"Concentration up to 8 hours"],[5,"lasts 24 hours"]]},"hold_monster":{"per":[[1,"+{n} target{s}"]]},"hold_person":{"per":[[1,"+{n} Humanoid{s}"]]},"homunculus_servant":{"summon":true,"tiers":[[3,"The stat block uses this slot level (Summon tab)"]]},"hunger_of_hadar":{"dice":[[1,6,1,"Cold"],[1,6,1,"Acid"]]},"ice_knife":{"dice":[[1,6,1,"Cold"]]},"ice_storm":{"dice":[[1,10,1,"Bludgeoning"]]},"immovable_object":{"tiers":[[4,"DC +5, up to 8,000 lb, lasts 24 hours"],[6,"DC +10, up to 20,000 lb, permanent until dispelled"]]},"infernal_calling":{"per":[[1,"challenge rating +{n}"]]},"inflict_wounds":{"dice":[[1,10,1,null]]},"insect_plague":{"dice":[[1,10,1,null]]},"insidious_rhythm":{"per":[[1,"+{n} target{s}"]]},"intellect_fortress":{"per":[[1,"+{n} target{s}"]]},"invisibility":{"per":[[1,"+{n} target{s}"]]},"jallarzis_storm_of_radiance":{"dice":[[1,10,1,"Radiant"],[1,10,1,"Thunder"]]},"jim_s_magic_missile":{"per":[[1,"+{n} dart{s} (royalty +{n} gp)"]]},"jump":{"per":[[1,"+{n} target{s}"]]},"kinetic_jaunt":{"base":[[1,8,"Force","you take, if you end in a creature's space"]]},"laeral_s_silver_lance":{"dice":[[1,10,1,null]]},"life_inversion_field":{"heal":[1,8]},"life_siphon":{"dice":[[1,10,1,null]],"per":[[1,"+{n} Hit Point Di{ce} you can spend"]]},"life_transference":{"base":[[4,8,"Necrotic","you take"]],"dice":[[1,8,1,null]]},"lightning_arrow":{"dice":[[1,8,1,null]]},"lightning_bolt":{"dice":[[1,6,1,null]]},"longstrider":{"per":[[1,"+{n} target{s}"]]},"magic_circle":{"per":[[1,"duration +{n} hour{s}"]]},"magic_missile":{"per":[[1,"+{n} dart{s}"]]},"magic_weapon":{"tiers":[[3,"bonus +2"],[6,"bonus +3"]]},"magnify_gravity":{"dice":[[1,8,1,null]]},"major_image":{"tiers":[[4,"lasts until dispelled, no Concentration"]]},"mass_cure_wounds":{"heal":[1,8]},"mass_healing_word":{"heal":[1,4]},"mass_suggestion":{"tiers":[[7,"lasts 10 days"],[8,"lasts 30 days"],[9,"lasts 366 days"]]},"melf_s_minute_meteors":{"per":[[2,"+{n} meteors"]]},"melfs_acid_arrow":{"dice":[[1,4,1,null]]},"mind_blast":{"dice":[[1,8,1,null]]},"mind_spike":{"dice":[[1,8,1,null]]},"modify_memory":{"tiers":[[6,"events up to 7 days ago"],[7,"up to 30 days ago"],[8,"up to 365 days ago"],[9,"any time in the past"]]},"moonbeam":{"dice":[[1,10,1,null]]},"mordenkainens_lucubration":{"tiers":[[6,"recover slots up to level 3"],[8,"recover slots up to level 4"]]},"mordenkainens_private_sanctum":{"per":[[100,"Cube +{n} ft"]]},"motivational_speech":{"flat":[[5,"tempHP"]]},"negative_energy_flood":{"dice":[[1,10,1,null]]},"otilukes_freezing_sphere":{"dice":[[1,6,1,null]]},"phantasmal_killer":{"dice":[[1,10,1,null]]},"planar_binding":{"tiers":[[6,"lasts 10 days"],[7,"lasts 30 days"],[8,"lasts 180 days"],[9,"lasts 366 days"]]},"prayer_of_healing":{"heal":[1,8]},"psionic_blast":{"dice":[[1,8,1,null]]},"pulse_wave":{"dice":[[1,6,1,null]],"per":[[5,"push or pull +{n} ft"]]},"raulothim_s_psychic_lance":{"dice":[[1,6,1,null]]},"ray_of_contamination":{"per":[[1,"+{n} target{s}"]]},"ray_of_sickness":{"dice":[[1,8,1,null]]},"ride_the_rifts":{"dice":[[2,6,1,null]]},"rime_s_binding_ice":{"dice":[[1,8,1,"Cold"]]},"scorching_ray":{"per":[[1,"+{n} ray{s}"]]},"searing_orb":{"dice":[[1,4,1,null]]},"searing_smite":{"dice":[[1,6,1,null]]},"shadow_blade":{"base":[[2,8,"Psychic","on a hit"]],"setDice":[[3,3,8,"Psychic"],[5,4,8,"Psychic"],[7,5,8,"Psychic"]]},"shadow_of_moil":{"base":[[2,8,"Necrotic","to a creature within 10 ft that hits you"]]},"shatter":{"dice":[[1,8,1,null]]},"shining_smite":{"dice":[[1,6,1,null]]},"snilloc_s_snowball_swarm":{"dice":[[1,6,1,null]]},"spellfire_flare":{"per":[[1,"+{n} blast{s}"]]},"spellfire_storm":{"dice":[[1,10,1,null]]},"spider_climb":{"per":[[1,"+{n} target{s}"]]},"spirit_guardians":{"dice":[[1,8,1,null]]},"spirit_of_death":{"summon":true,"tiers":[[5,"The stat block uses this slot level (Summon tab)"]]},"spirit_shroud":{"base":[[1,8,null,"extra on a hit within 10 ft (Radiant, Necrotic or Cold)"]],"dice":[[1,8,2,null]]},"spiritual_weapon":{"base":[[1,8,"Force","+ your spellcasting modifier"]],"dice":[[1,8,1,null]]},"spray_of_cards":{"dice":[[1,10,1,null]]},"staggering_smite":{"dice":[[1,6,1,null]]},"sticks_to_snakes":{"per":[[2,"+{n} objects"]]},"storm_sphere":{"dice":[[1,6,1,null]]},"summon_aberration":{"summon":true,"tiers":[[5,"The stat block uses this slot level (Summon tab)"]]},"summon_astral_entity":{"summon":true,"tiers":[[4,"The stat block uses this slot level (Summon tab)"]]},"summon_beast":{"summon":true,"tiers":[[3,"The stat block uses this slot level (Summon tab)"]]},"summon_celestial":{"summon":true,"tiers":[[6,"The stat block uses this slot level (Summon tab)"]]},"summon_construct":{"summon":true,"tiers":[[5,"The stat block uses this slot level (Summon tab)"]]},"summon_dinosaur":{"summon":true,"tiers":[[7,"The stat block uses this slot level (Summon tab)"]]},"summon_dragon":{"summon":true,"tiers":[[6,"The stat block uses this slot level (Summon tab)"]]},"summon_elemental":{"summon":true,"tiers":[[5,"The stat block uses this slot level (Summon tab)"]]},"summon_fey":{"summon":true,"tiers":[[4,"The stat block uses this slot level (Summon tab)"]]},"summon_fiend":{"summon":true,"tiers":[[7,"The stat block uses this slot level (Summon tab)"]]},"summon_greater_demon":{"per":[[1,"challenge rating +{n}"]]},"summon_lesser_demons":{"tiers":[[6,"twice as many demons"],[8,"three times as many demons"]]},"summon_plant":{"summon":true,"tiers":[[6,"The stat block uses this slot level (Summon tab)"]]},"summon_shadowspawn":{"summon":true,"tiers":[[4,"The stat block uses this slot level (Summon tab)"]]},"summon_undead":{"summon":true,"tiers":[[4,"The stat block uses this slot level (Summon tab)"]]},"sylune_s_viper":{"dice":[[1,6,1,"Force"]],"flat":[[5,"tempHP"]]},"tasha_s_caustic_brew":{"dice":[[2,4,1,null]]},"tasha_s_mind_whip":{"per":[[1,"+{n} target{s}"]]},"tashas_hideous_laughter":{"per":[[1,"+{n} target{s}"]]},"telekinetic_crush":{"dice":[[1,6,1,null]]},"temporal_shunt":{"per":[[1,"+{n} target{s}"]]},"tenser_s_transformation":{"base":[[2,12,"Force","extra on weapon hits"]]},"thunder_step":{"dice":[[1,10,1,null]]},"thunderous_smite":{"dice":[[1,6,1,null]]},"thunderwave":{"dice":[[1,8,1,null]]},"tiny_servant":{"per":[[2,"+{n} objects"]]},"transfix":{"dice":[[1,8,1,null]]},"true_strike":{"cantrip":{"11":[[2,6,"Radiant","extra"]],"17":[[3,6,"Radiant","extra"]],"5":[[1,6,"Radiant","extra"]]}},"vampiric_touch":{"dice":[[1,6,1,null]]},"vitriolic_sphere":{"dice":[[2,4,1,null]]},"void_star":{"dice":[[1,12,1,null]]},"vortex_warp":{"per":[[30,"range +{n} ft"]]},"wall_of_fire":{"dice":[[1,8,1,null]]},"wall_of_ice":{"base":[[5,6,"Cold","passing through the frigid air"]],"dice":[[2,6,1,null,0],[1,6,1,null,1]]},"wall_of_light":{"dice":[[1,8,1,null]]},"wall_of_thorns":{"dice":[[1,8,1,"Piercing"],[1,8,1,"Slashing"]]},"wardaway":{"dice":[[2,4,1,null]]},"warp_bolt":{"per":[[1,"+{n} target{s}"]]},"witch_bolt":{"dice":[[1,12,1,null]]},"wither_and_bloom":{"dice":[[1,6,1,null]],"per":[[1,"+{n} Hit Point Di{ce}"]]},"wrathful_smite":{"dice":[[1,6,1,null]]},"zephyr_strike":{"base":[[1,8,"Force","extra on one attack"]]}};
const _SU_TYPES = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
function _suFill(tpl, k, extra) {
  const n = k * extra;
  return tpl.replace(/\{n\}/g, n).replace(/\{f5\}/g, 5 * extra).replace(/\{s\}/g, n === 1 ? '' : 's').replace(/\{ce\}/g, n === 1 ? 'e' : 'ce').replace(/\{y\}/g, n === 1 ? 'y' : 'ies');
}
// Damage written with a lowercase type ("2d8 fire damage", "an extra 1d6 force damage") - the
// sheet's own reader only knows capitalised types, so these spells showed no damage at all.
function _suLowerDamage(body) {
  const out = [];
  const re = new RegExp('(\\d+)d(\\d+)(?:\\s*\\+\\s*(\\d+)(?!d))?\\s+(?:extra\\s+)?(' + _SU_TYPES.join('|') + ')(?:\\s+or\\s+\\w+)?\\s+damage', 'gi');
  for (const m of body.matchAll(re)) out.push({ n: +m[1], die: +m[2], flat: m[3] ? +m[3] : 0, type: m[4][0].toUpperCase() + m[4].slice(1).toLowerCase() });
  return out;
}
// The upcast notes (targets, duration, temp HP...) for a cast level.
function _suNotes(sp, castLevel) {
  const S = SPELL_UPCAST[sp?.key]; if (!S || !sp.level) return [];
  const extra = Math.max(0, castLevel - sp.level); if (!extra) return [];
  const notes = [];
  (S.per || []).forEach(([k, t]) => notes.push(_suFill(t, k, extra)));
  (S.flat || []).forEach(([k, what]) => notes.push(({ tempHP: 'Temporary Hit Points', dmg: 'damage', hp: 'Hit Points (current and maximum)' })[what] + ' +' + k * extra));
  if (S.healFlat) notes.push('healing +' + S.healFlat * extra);
  let tier = null; (S.tiers || []).forEach(([lv, t]) => { if (castLevel >= lv) tier = t; }); if (tier) notes.push(tier);
  return notes;
}
function _suApply(sp, charLevel, castLevel, out) {
  const S = SPELL_UPCAST[sp.key];
  const full = String(sp.descFull || sp.desc || '').replace(/\s*\n+\s*/g, ' ');
  const cut = full.search(/Using a Higher-Level Spell Slot|At Higher Levels|Cantrip Upgrade/i);
  const body = cut === -1 ? full : full.slice(0, cut);
  if (!out) out = { attack: null, save: null, half: false, dmg: [], heal: null, count: null };
  // damage with a lowercase type that the reader missed
  if (!out.dmg.length || out.dmg.some(d => !d.type)) {
    _suLowerDamage(body).forEach(d => {
      const same = out.dmg.find(x => x.n === d.n && x.die === d.die);
      if (same) { if (!same.type) same.type = d.type; }
      else if (out.dmg.length < 3) out.dmg.push(d);
    });
  }
  // healing written other ways ("regain 2d8 Hit Points", "regain hit points equal to 1d6")
  if (!out.heal) {
    const h1 = /regains?\s+(?:a number of\s+)?hit points equal to (\d+)d(\d+)(\s+(?:\+|plus) your spellcasting ability modifier)?/i.exec(body)
      || /regains?\s+(\d+)d(\d+)(?:\s*\+\s*\d+)?\s+hit points/i.exec(body);
    if (h1) out.heal = { n: +h1[1], die: +h1[2], mod: !!h1[3] };
  }
  if (S) {
    if (S.attack && !out.attack) out.attack = S.attack;
    if (S.healBase && !out.heal) out.heal = { n: S.healBase[0], die: S.healBase[1], mod: false };
    (S.base || []).forEach(([n, die, type, label]) => {
      if (!n) return;
      if (!out.dmg.some(x => x.n === n && x.die === die)) out.dmg.push({ n, die, flat: 0, type: type || '', label });
      else { const x = out.dmg.find(x => x.n === n && x.die === die); if (label && !x.label) x.label = label; }
    });
    if (S.cantrip && !sp.level) {
      let tier = null; Object.keys(S.cantrip).map(Number).sort((a, b) => a - b).forEach(l => { if (charLevel >= l) tier = S.cantrip[l]; });
      if (tier) { out.dmg = tier.filter(t => t[0]).map(([n, die, type, label]) => ({ n, die, flat: 0, type, label })); const z = tier.find(t => !t[0]); if (z) out.note0 = z[3]; }
    }
    const extra = sp.level ? Math.max(0, castLevel - sp.level) : 0;
    if (extra) {
      let set = null; (S.setDice || []).forEach(t => { if (castLevel >= t[0]) set = t; });
      if (set) out.dmg.filter(d => d.die === set[2]).forEach(d => { d.n = set[1]; });
      (S.dice || []).forEach(([n, die, per, type, idx]) => {
        const steps = Math.floor(extra / (per || 1)); if (!steps) return;
        let tg = idx != null ? [out.dmg[idx]].filter(Boolean) : type ? out.dmg.filter(d => d.die === die && String(d.type).toLowerCase() === type.toLowerCase()) : out.dmg.filter(d => d.die === die);
        if (!tg.length && type) tg = out.dmg.filter(d => String(d.type).toLowerCase() === type.toLowerCase());
        if (!tg.length) { out.dmg.push({ n: n * steps, die, flat: 0, type: type || '', label: 'extra' }); return; }
        tg.forEach(d => { d.n += n * steps; });
      });
      if (S.heal && out.heal) out.heal.n += S.heal[0] * extra;
    }
  }
  return (out.attack || out.save || out.dmg.length || out.heal) ? out : null;
}
(function () {
  if (typeof _qpSpellMath !== 'function') return;
  const _orig = _qpSpellMath;
  _qpSpellMath = function (sp, charLevel, castLevel) {
    if (!sp) return null;
    const S = SPELL_UPCAST[sp.key];
    // for a spell with a written spec, the base maths come from the text at its own level, then the spec scales it
    const out = _orig.call(this, sp, charLevel, S && sp.level ? sp.level : castLevel);
    return _suApply(sp, charLevel, castLevel || sp.level, out ? JSON.parse(JSON.stringify(out)) : null);
  };
  window._qpSpellMath = _qpSpellMath;
  if (typeof _qpSpellMathHtml === 'function') {
    const _h = _qpSpellMathHtml;
    _qpSpellMathHtml = function (key, castLevel) {
      let html = _h.apply(this, arguments);
      const sp = PHB_SPELL_LIST.find(x => x.key === key); if (!sp) return html;
      const s = (window._qpData?.spells || []).find(x => x.key === key) || {};
      const lvl = castLevel || s.level || sp.level || 0;
      const m = _qpSpellMath(sp, (typeof getLevel === 'function' ? getLevel() : 1), lvl);
      const extra = [];
      (m?.dmg || []).forEach(d => { if (d.label && html.includes(`${d.n}d${d.die}`)) extra.push(`${d.n}d${d.die} ${d.label}`); });
      if (m?.note0) extra.push(m.note0);
      _suNotes(sp, lvl).forEach(n => extra.push(n));
      if (extra.length) html = (html ? html + ' · ' : '') + extra.map(x => (typeof _qpE === 'function' ? _qpE(x) : x)).join(' · ');
      return html;
    };
    window._qpSpellMathHtml = _qpSpellMathHtml;
  }
})();
// "Cast at level N" line at the top of the spell window
function _suDetailLine(sp, lv) {
  if (!sp || !sp.level || lv <= sp.level) return '';
  const m = _qpSpellMath(sp, (typeof getLevel === 'function' ? getLevel() : 1), lv);
  const parts = [];
  if (m?.dmg?.length) parts.push(m.dmg.map(d => `${d.n}d${d.die}${d.flat ? (d.flat > 0 ? '+' : '') + d.flat : ''}${d.type ? ' ' + d.type : ''}${d.label ? ' (' + d.label + ')' : ''}`).join(', ') + ' damage');
  if (m?.heal) { const _mt = m.heal.mod ? ' + your spellcasting modifier' : ''; parts.push(`heals ${typeof srdHealText === 'function' ? srdHealText(m.heal, _mt) : m.heal.n + 'd' + m.heal.die + _mt}`); }
  _suNotes(sp, lv).forEach(n => parts.push(n));
  if (!parts.length) return '';
  return `<div class="su-cast-line" style="background:var(--bg3);border:1px solid var(--accent);border-radius:var(--radius);padding:6px 10px;margin-bottom:10px;font-family:var(--font-body);font-size:13px;color:var(--text)"><b style="color:var(--accent)">Cast at level ${lv}:</b> ${parts.join(' · ').replace(/</g, '&lt;')}</div>`;
}
(function () {
  if (typeof renderSpellDetailBody !== 'function') return;
  const _r = renderSpellDetailBody;
  renderSpellDetailBody = function (sp, castLevel) {
    const r = _r.apply(this, arguments);
    try {
      const el = document.getElementById('spell-detail-body');
      const line = _suDetailLine(sp, castLevel);
      if (el && line) el.insertAdjacentHTML('afterbegin', line);
    } catch (e) {}
    return r;
  };
  window.renderSpellDetailBody = renderSpellDetailBody;
})();
