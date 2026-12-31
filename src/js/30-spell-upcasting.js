// ═══════════════════════════════════════════════════════════
// SPELL UPCASTING & DAMAGE (step 35). SPELL_UPCAST is generated from each
// spell's own "Using a Higher-Level Spell Slot" / "At Higher Levels" text
// (tooling/spells_audit/upcast.py). It drives the dice Quick Play rolls and
// a "Cast at level N" line in the spell window.
// ═══════════════════════════════════════════════════════════
const SPELL_UPCAST = {"aid":{"flat":[[5,"hp"]]},"animal_friendship":{"per":[[1,"+{n} Beast{s}"]]},"animal_messenger":{"per":[[48,"duration +{n} hours"]]},"animate_dead":{"per":[[2,"+{n} Undead"]]},"animate_objects":{"dice":[],"tiers":[[6,"Slam damage +1d4 (Medium or smaller), +1d6 (Large) or +1d12 (Huge) per level above 5 (Summon tab)"]]},"bane":{"per":[[1,"+{n} target{s}"]]},"banishment":{"per":[[1,"+{n} target{s}"]]},"bestow_curse":{"tiers":[[4,"Concentration up to 10 minutes"],[5,"no Concentration, lasts 8 hours"],[7,"no Concentration, lasts 24 hours"],[9,"lasts until dispelled"]]},"arcane_hand":{"base":[[4,6,"Bludgeoning","Grasping Hand crush, + your spellcasting modifier"]],"dice":[[2,8,1,"Force"],[2,6,1,"Bludgeoning"]]},"bless":{"per":[[1,"+{n} target{s}"]]},"blight":{"dice":[[1,8,1,null]]},"blindness_deafness":{"per":[[1,"+{n} target{s}"]]},"burning_hands":{"dice":[[1,6,1,null]]},"call_lightning":{"dice":[[1,10,1,null]]},"chain_lightning":{"per":[[1,"+{n} bolt{s}"]]},"charm_monster":{"per":[[1,"+{n} target{s}"]]},"charm_person":{"per":[[1,"+{n} target{s}"]]},"chromatic_orb":{"dice":[[1,8,1,null]],"per":[[1,"the orb can leap up to {n} more time{s}"]]},"circle_of_death":{"dice":[[2,8,1,null]]},"cloudkill":{"dice":[[1,8,1,null]]},"command":{"per":[[1,"+{n} target{s}"]]},"cone_of_cold":{"dice":[[1,8,1,null]]},"confusion":{"per":[[5,"radius +{n} ft"]]},"conjure_animals":{"dice":[[1,10,1,null]]},"conjure_celestial":{"dice":[[1,12,1,"Radiant"]],"heal":[1,12]},"conjure_elemental":{"dice":[[1,8,1,null]]},"conjure_fey":{"base":[[3,12,"Psychic","+ your spellcasting modifier"]],"dice":[[1,12,1,null]]},"conjure_minor_elementals":{"dice":[[1,8,1,null]]},"conjure_woodland_beings":{"dice":[[1,8,1,null]]},"create_or_destroy_water":{"per":[[10,"+{n} gallons of water, or the Cube +{f5} ft"]]},"create_undead":{"tiers":[[7,"four Ghouls"],[8,"five Ghouls, or two Ghasts or Wights"],[9,"six Ghouls, three Ghasts or Wights, or two Mummies"]]},"creation":{"per":[[5,"Cube +{n} ft"]]},"cure_wounds":{"heal":[2,8]},"delayed_blast_fireball":{"base":[[12,6,"Fire","base"]],"dice":[[1,6,1,null]]},"disintegrate":{"dice":[[3,6,1,null]]},"dispel_magic":{"tiers":[[4,"automatically ends spells of this slot level or lower"]]},"dissonant_whispers":{"dice":[[1,6,1,null]]},"divine_smite":{"dice":[[1,8,1,null]]},"dominate_beast":{"tiers":[[5,"Concentration up to 10 minutes"],[6,"Concentration up to 1 hour"],[7,"Concentration up to 8 hours"]]},"dominate_monster":{"tiers":[[9,"Concentration up to 8 hours"]]},"dominate_person":{"tiers":[[6,"Concentration up to 10 minutes"],[7,"Concentration up to 1 hour"],[8,"Concentration up to 8 hours"]]},"dragons_breath":{"dice":[[1,6,1,null]]},"enhance_ability":{"per":[[1,"+{n} target{s}"]]},"ensnaring_strike":{"dice":[[1,6,1,null]]},"etherealness":{"per":[[3,"up to {n} more willing creature{s}"]]},"false_life":{"flat":[[5,"tempHP"]]},"find_steed":{"summon":true,"tiers":[[3,"The stat block uses this slot level (Summon tab)"]]},"fireball":{"dice":[[1,6,1,null]]},"flame_blade":{"base":[[3,6,"Fire","+ your spellcasting modifier"]],"dice":[[1,6,1,null]]},"flame_strike":{"dice":[[1,6,1,"Fire"],[1,6,1,"Radiant"]]},"flaming_sphere":{"dice":[[1,6,1,null]]},"fly":{"per":[[1,"+{n} target{s}"]]},"fog_cloud":{"per":[[20,"fog radius +{n} ft"]]},"freedom_of_movement":{"per":[[1,"+{n} target{s}"]]},"gaseous_form":{"per":[[1,"+{n} target{s}"]]},"geas":{"tiers":[[7,"lasts 365 days"],[9,"lasts until ended by Remove Curse, Greater Restoration or Wish"]]},"giant_insect":{"summon":true,"tiers":[[5,"The stat block uses this slot level (Summon tab)"]]},"globe_of_invulnerability":{"per":[[1,"blocks spells of {n} more level{s}"]]},"glyph_of_warding":{"base":[[5,8,null,"explosive rune: Acid, Cold, Fire, Lightning or Thunder"]],"dice":[[1,8,1,null]],"tiers":[[4,"a spell glyph can hold a spell of up to this slot level"]]},"guiding_bolt":{"dice":[[1,6,1,null]]},"heal":{"healFlat":10},"healing_word":{"heal":[2,4]},"heat_metal":{"dice":[[1,8,1,null]]},"hellish_rebuke":{"dice":[[1,10,1,null]]},"heroism":{"per":[[1,"+{n} target{s}"]]},"hex":{"tiers":[[2,"Concentration up to 4 hours"],[3,"Concentration up to 8 hours"],[5,"lasts 24 hours"]]},"hold_monster":{"per":[[1,"+{n} target{s}"]]},"hold_person":{"per":[[1,"+{n} Humanoid{s}"]]},"ice_knife":{"dice":[[1,6,1,"Cold"]]},"ice_storm":{"dice":[[1,10,1,"Bludgeoning"]]},"inflict_wounds":{"dice":[[1,10,1,null]]},"insect_plague":{"dice":[[1,10,1,null]]},"invisibility":{"per":[[1,"+{n} target{s}"]]},"jump":{"per":[[1,"+{n} target{s}"]]},"lightning_bolt":{"dice":[[1,6,1,null]]},"longstrider":{"per":[[1,"+{n} target{s}"]]},"magic_circle":{"per":[[1,"duration +{n} hour{s}"]]},"magic_missile":{"per":[[1,"+{n} dart{s}"]]},"magic_weapon":{"tiers":[[3,"bonus +2"],[6,"bonus +3"]]},"major_image":{"tiers":[[4,"lasts until dispelled, no Concentration"]]},"mass_cure_wounds":{"heal":[1,8]},"mass_healing_word":{"heal":[1,4]},"mass_suggestion":{"tiers":[[7,"lasts 10 days"],[8,"lasts 30 days"],[9,"lasts 366 days"]]},"acid_arrow":{"dice":[[1,4,1,null]]},"mind_spike":{"dice":[[1,8,1,null]]},"modify_memory":{"tiers":[[6,"events up to 7 days ago"],[7,"up to 30 days ago"],[8,"up to 365 days ago"],[9,"any time in the past"]]},"moonbeam":{"dice":[[1,10,1,null]]},"private_sanctum":{"per":[[100,"Cube +{n} ft"]]},"freezing_sphere":{"dice":[[1,6,1,null]]},"phantasmal_killer":{"dice":[[1,10,1,null]]},"planar_binding":{"tiers":[[6,"lasts 10 days"],[7,"lasts 30 days"],[8,"lasts 180 days"],[9,"lasts 366 days"]]},"prayer_of_healing":{"heal":[1,8]},"ray_of_sickness":{"dice":[[1,8,1,null]]},"scorching_ray":{"per":[[1,"+{n} ray{s}"]]},"searing_smite":{"dice":[[1,6,1,null]]},"shatter":{"dice":[[1,8,1,null]]},"shining_smite":{"dice":[[1,6,1,null]]},"spider_climb":{"per":[[1,"+{n} target{s}"]]},"spirit_guardians":{"dice":[[1,8,1,null]]},"spiritual_weapon":{"base":[[1,8,"Force","+ your spellcasting modifier"]],"dice":[[1,8,1,null]]},"summon_dragon":{"summon":true,"tiers":[[6,"The stat block uses this slot level (Summon tab)"]]},"hideous_laughter":{"per":[[1,"+{n} target{s}"]]},"thunderwave":{"dice":[[1,8,1,null]]},"true_strike":{"cantrip":{"11":[[2,6,"Radiant","extra"]],"17":[[3,6,"Radiant","extra"]],"5":[[1,6,"Radiant","extra"]]}},"vampiric_touch":{"dice":[[1,6,1,null]]},"vitriolic_sphere":{"dice":[[2,4,1,null]]},"wall_of_fire":{"dice":[[1,8,1,null]]},"wall_of_ice":{"base":[[5,6,"Cold","passing through the frigid air"]],"dice":[[2,6,1,null,0],[1,6,1,null,1]]},"wall_of_thorns":{"dice":[[1,8,1,"Piercing"],[1,8,1,"Slashing"]]}};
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
      const sp = SRD_SPELL_LIST.find(x => x.key === key); if (!sp) return html;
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
  return `<div class="su-cast-line" style="background:var(--bg3);border:1px solid var(--accent);border-radius:var(--radius);padding:6px 10px;margin-bottom:10px;font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));color:var(--text)"><b style="color:var(--accent)">Cast at level ${lv}:</b> ${parts.join(' · ').replace(/</g, '&lt;')}</div>`;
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
