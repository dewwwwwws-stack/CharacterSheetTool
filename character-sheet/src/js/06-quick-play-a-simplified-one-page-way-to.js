
// ═══════════════════════════════════════════════════════════════════════
// QUICK PLAY - a simplified one-page way to play the character, aimed at
// players who don't play often. Built automatically from the character:
//   saves, ability checks, HP, movement/AC, then Actions / Bonus Actions /
//   Reactions with plain-language explainers, a simple weapon table with a
//   damage + crit calculator, and tap-to-use counters for limited features.
// Crits follow the rules: roll the attack's damage dice twice and add the
// modifier once (e.g. Rapier + Sneak Attack: 2d8 + 10d6 + 5).
// No digital dice: all rolling happens at the table. The sheet only shows
// what to roll and adds up the total the player types in.
// Per character, set by the DM only (DM panel character card):
// Every character has the Quick Play tab; the sheet opens on the main page.
// ═══════════════════════════════════════════════════════════════════════
const _qpE = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const _qpSign = n => (n >= 0 ? '+' : '') + n;
// "back on a Short Rest" etc. for a counter; some get only one use back on a Short Rest
const _qpRecText = r => { const rec = String(r?.recovery || '').toLowerCase();
  return r?.partial && /long/.test(rec) ? ' \u00b7 one back on a Short Rest, all on a Long Rest'
    : /short/.test(rec) ? ' \u00b7 back on a Short Rest' : /long/.test(rec) ? ' \u00b7 back on a Long Rest' : ''; };
let _qp = { sneak: true, cunning: 0, spOpen: {}, up: {} };

function _qpLevelOf(cls) { return (currentChar?.classes || []).filter(c => String(c.class).toLowerCase() === cls).reduce((n, c) => n + (c.levels?.length || 0), 0); }
function _qpSub(cls) { return ((currentChar?.classes || []).find(c => String(c.class).toLowerCase() === cls)?.subclass || '').toLowerCase(); }
function _qpHasFeat(name) {
  const c = currentChar;
  return Object.values(c.featSlots || {}).some(s => String(s?.feat || '').toLowerCase().startsWith(name.toLowerCase()))
    || (c.feats || []).some(f => String(f.name || '').toLowerCase().startsWith(name.toLowerCase()));
}
function _qpFeature(name) {
  const f = (window._pdfFeatureEntries || []).find(x => x.name === name);
  return f ? (typeof pdfPlain === 'function' ? pdfPlain(f.text) : f.text) : '';
}

// ── data ───────────────────────────────────────────────────────────────
function _qpBuild() {
  const c = currentChar;
  ['renderSkillsBlock', 'renderSavesBlock', 'renderResourceTracker'].forEach(fn => { try { window[fn] && window[fn](); } catch (e) {} });
  try { populateFeaturesTab(); } catch (e) {}
  const rogue = _qpLevelOf('rogue'), fighter = _qpLevelOf('fighter');
  const champion = fighter >= 3 && /champion/.test(_qpSub('fighter'));
  const critMin = champion ? (fighter >= 15 ? 18 : 19) : 20;
  const sneakDice = rogue ? Math.ceil(rogue / 2) : 0;
  const piercer = _qpHasFeat('Piercer');
  const elvenAcc = _qpHasFeat('Elven Accuracy');
  const twf = /two-weapon/i.test(c.class_choices?.fighting_style || '') || (window._pdfFeatureEntries || []).some(f => /two-weapon fighting/i.test(f.name));
  const res = {};
  (window._pdfResourceRows || []).forEach(r => { res[r.id] = r; res['name:' + String(r.name).toLowerCase()] = r; });
  // a weapon's mastery property only applies if the character has mastered that weapon type
  const mastered = typeof getWeaponMasteries === 'function' ? getWeaponMasteries() : new Set();
  const seenW = new Set();
  const weapons = (c.weapons || []).filter(w => w.equipped !== false).map(w => {
    const a = calcWeaponAttack(w);
    const pw = a.phbWeapon || {};
    const base = String(pw.name || w.weaponKey || '').toLowerCase().replace(/_/g, ' ');
    return { name: w.name, key: w.weaponKey, idx: (c.weapons || []).indexOf(w), phbName: pw.name || '', masteryProp: pw.mastery || '', hit: a.atkBonus, dc: a.saveDC || null, count: a.dmgCount || 1, die: a.dmgDie || 4, mod: a.saveDC ? 0 : a.abilMod + (a.dmgBonus || 0) + (w.damageBonus || 0),
      type: a.dmgType || '', range: a.saveLabel ? [a.saveRange, a.saveLabel].filter(Boolean).join(' \u00b7 ') : pw.range || (a.isRanged ? 'Ranged' : 'Melee'), mastery: mastered.has(base) ? (pw.mastery || '') : '', light: !!a.isLight,
      finesseOrRanged: !!(a.isFinesse || a.isRanged), piercing: /piercing/i.test(a.dmgType || '') };
  }).filter(w => { const sig = [w.name, w.hit, w.count, w.die, w.mod].join('|'); if (seenW.has(sig)) return false; seenW.add(sig); return true; });
  const rows = (typeof buildKnownSpellRows === 'function' ? buildKnownSpellRows() : []).filter(r => r.pipType !== 'locked-level' && r.pipType !== 'subclass-locked' && r.pipType !== '');   // not yet available at this level
  let _qpRowOwner = {};
  try { _qpRowOwner = (typeof resolveSpellRowClasses === 'function' ? resolveSpellRowClasses(rows) : {}) || {}; } catch (e) {}
  const spells = rows.map(r => {
    const s = PHB_SPELL_LIST.find(x => x.key === r.key) || {};
    const t = s.time || '';
    const bucket = /\brea/i.test(t) ? 'reaction' : /bns|bonus/i.test(t) ? 'bonus' : /^1\s*a\b/i.test(t) ? 'action' : 'longer';
    // an item's own use counter (e.g. "Cloak of the Bat: Polymorph") belongs on that spell's line
    const rr = (r._resourceId && res[r._resourceId]) || res['name:' + String(r.name || s.name).toLowerCase()];
    const castLv = typeof getFeatSpellFreeCastLevel === 'function' ? getFeatSpellFreeCastLevel(r, s) : (r.level ?? s.level ?? 0);
    return { key: r.key, name: s.name || r.name, level: castLv, baseLevel: (s.level ?? r.level ?? 0), ritualOnly: r.pipType === 'ritual-only', upcast: castLv > (s.level ?? r.level ?? 0), desc: s.desc || '', source: r.label || '', bucket, res: rr && rr.type !== 'display' ? rr : null, conc: /conc/i.test(s.duration || ''),
      stat: _qpSpellStat(r, (_qpRowOwner && typeof _qpRowOwner.get === 'function') ? (_qpRowOwner.get(r.key) || _qpRowOwner.get(r)) : null), freeOnly: (r.source === 'race' || r.source === 'feat' || r.pipType === 'feat-spell'),
      pact: (castLv === (s.level ?? 0) && typeof getPactCastLevel === 'function') ? getPactCastLevel(r, s) : 0 };
  });
  spells.forEach(sp => {
    if (!sp.source) return;
    const ft = _qpFeature(sp.source) || ((window._pdfFeatureEntries || []).find(f => String(f.name).toLowerCase().startsWith(String(sp.source).toLowerCase()))?.text || '');
    const m = /\bexpend (\d+|one|two|three) ([A-Za-z ]+?) to cast (?:the )?([A-Z][A-Za-z' ]+?) spell/i.exec(typeof pdfPlain === 'function' ? pdfPlain(ft) : ft);
    if (m && m[3].toLowerCase() === String(sp.name).toLowerCase()) sp.source += ` \u00b7 costs ${m[1]} ${m[2]}`;
  });
  // Spells stored in a Ring of Spell Storing / Vancian Helm: listed with the
  // other spells of the same casting time, at the stored slot level, with
  // the original caster's numbers and a Cast button (see SPELL STORING).
  (typeof getStoredSpellEntries === 'function' ? getStoredSpellEntries() : []).forEach(e => {
    const s = PHB_SPELL_LIST.find(x => x.key === e.s.key) || {};
    const t = s.time || '';
    const bucket = /\brea/i.test(t) ? 'reaction' : /bns|bonus/i.test(t) ? 'bonus' : /^1\s*a\b/i.test(t) ? 'action' : 'longer';
    const lv = parseInt(e.s.level, 10) || s.level || 1;
    const stat = [(e.s.dc || e.s.dc === 0) ? 'DC ' + e.s.dc : '', (e.s.atk || e.s.atk === 0) ? (e.s.atk >= 0 ? '+' : '') + e.s.atk + ' to hit' : ''].filter(Boolean).join(', ') + (e.s.caster ? ` (${e.s.caster})` : '');
    spells.push({ stat: (e.s.dc || e.s.dc === 0) ? { dc: e.s.dc, atk: e.s.atk, ab: e.s.ability || '', who: e.s.caster || 'stored' } : null, baseLevel: s.level ?? lv, key: e.s.key, name: e.s.name, level: lv, ritualOnly: false, upcast: lv > (s.level ?? lv), desc: s.desc || '', source: `${stat ? stat.trim() + ' \u00b7 ' : ''}${e.itemName}`,
      bucket, res: null, conc: /conc/i.test(s.duration || ''), stored: { uid: e.uid, id: e.s.id, canCast: e.canCast } });
  });
  // Spell Scrolls: listed with the other spells of the same casting time, at
  // the scroll's level, with the scroll's own numbers and a Read button.
  (typeof getScrollEntries === 'function' ? getScrollEntries() : []).forEach(i => {
    const t = i.spell.time || '';
    const bucket = /\brea/i.test(t) ? 'reaction' : /bns|bonus/i.test(t) ? 'bonus' : /^1\s*a\b/i.test(t) ? 'action' : 'longer';
    spells.push({ stat: i.dc != null ? { dc: i.dc, atk: i.atk, ab: '', who: 'Spell Scroll' } : null, baseLevel: i.spell.level, key: i.spell.key, name: i.spell.name, level: i.level, ritualOnly: false,
      upcast: i.level > i.spell.level, desc: i.spell.desc || '', source: 'Spell Scroll' + (i.qty > 1 ? ' \u00d7' + i.qty : ''), bucket, res: null, conc: /conc/i.test(i.spell.duration || ''), scroll: { uid: i.item._uid } });
  });
  const abs = getAbilities();
  // Evasion: Rogue 7, Monk 7, or any feature of that name the character has
  const evasion = rogue >= 7 || (window._pdfFeatureEntries || []).some(f => String(f.name).toLowerCase() === 'evasion');
  // Thirsting Blade is the only source of a second attack: it works with the pact weapon only
  let pactOnlyExtra = false;
  try { pactOnlyExtra = !(window._pdfFeatureEntries || []).some(f => /^extra attack$/i.test(f.name))
    && (typeof parseInvocations === 'function' ? parseInvocations() : []).some(e => e.name === 'Thirsting Blade'); } catch (e) {}
  return { c, rogue, fighter, champion, critMin, sneakDice, piercer, elvenAcc, twf, res, weapons, spells, abs, evasion, pactOnlyExtra,
    attacksPer: 1 + (parseInt(c._extraAttacks, 10) || 0),
    slots: typeof computeSpellSlotsForChar === 'function' ? computeSpellSlotsForChar(c) : { levels: [] },
    prof: getProf(), cunningDC: 8 + getProf() + abilityMod(abs.dex), strikeFear: rogue >= 9 && /scion/.test(_qpSub('rogue')),
    swash: rogue >= 3 && /swashbuckler/.test(_qpSub('rogue')) ? rogue : 0 };
}

// ── damage maths ───────────────────────────────────────────────────────
function _qpSA(Q) { return (Q.sneakDice && _qp.sneak) ? Math.max(0, Q.sneakDice - _qp.cunning) : 0; }
function _qpFormula(w, Q, crit, offhand) {
  const sa = _qpSA(Q), mod = offhand && !Q.twf ? Math.min(0, w.mod) : w.mod;
  if (!crit) return `${w.count}d${w.die}${mod ? _qpSign(mod) : ''}${sa ? ` + ${sa}d6` : ''}`;
  const extra = Q.piercer && w.piercing ? 1 : 0;
  return `${w.count * 2 + extra}d${w.die}${mod ? _qpSign(mod) : ''}${sa ? ` + ${sa * 2}d6` : ''}`;
}
// Add-up helper: the player rolls real dice and types the total of the dice;
// the sheet adds the modifier (on a crit the dice are rolled twice).
function qpAddUp() {
  const Q = window._qpData; if (!Q) return;
  const w = Q.weapons[parseInt(document.getElementById('qp-add-w')?.value, 10) || 0]; if (!w) return;
  const crit = document.getElementById('qp-add-crit')?.checked;
  const dice = parseInt(document.getElementById('qp-add-dice')?.value, 10);
  const out = document.getElementById('qp-add-out'); if (!out) return;
  const sa = _qpSA(Q);
  const flat = w.mod;
  const roll = crit ? `${w.count * 2 + (Q.piercer && w.piercing ? 1 : 0)}d${w.die}${sa ? ` + ${sa * 2}d6` : ''}` : `${w.count}d${w.die}${sa ? ` + ${sa}d6` : ''}`;
  out.innerHTML = isNaN(dice)
    ? `Roll <b>${roll}</b>, add the dice up and type the total.`
    : `<span class="qp-big">${dice + flat}</span> <span class="qp-dim">${_qpE(w.type)} damage = your dice ${dice} ${flat >= 0 ? '+' : '-'} ${Math.abs(flat)}${crit ? ' (dice rolled twice + modifier)' : ''}</span>`;
}
window.qpAddUp = qpAddUp;
function qpSetSneak(on) { _qp.sneak = !!on; renderQuickPlay(); }
function qpSetCunning(n) { const Q = window._qpData; _qp.cunning = Math.max(0, Math.min(Q?.sneakDice || 0, n)); renderQuickPlay(); }
window.qpSetSneak = qpSetSneak; window.qpSetCunning = qpSetCunning;

// ── live state: HP and limited uses ────────────────────────────────────
function qpHP(kind) {
  const c = currentChar, inp = document.getElementById('qp-hp-amt');
  const n = Math.max(0, parseInt(inp?.value, 10) || 0); if (!n) return;
  let cur = parseInt(c.hp_current, 10) || 0, tmp = parseInt(c.hp_temp, 10) || 0, max = parseInt(c.hp_max, 10) || 0;
  if (kind === 'dmg') { const fromTemp = Math.min(tmp, n); tmp -= fromTemp; cur = Math.max(0, cur - (n - fromTemp)); }
  else if (kind === 'heal') cur = Math.min(max, cur + n);
  else if (kind === 'temp') tmp = Math.max(tmp, n);
  c.hp_current = cur; c.hp_temp = tmp;
  const a = document.querySelector('[data-key="hp_current"]'); if (a) a.value = cur;
  const b = document.querySelector('[data-key="hp_temp"]'); if (b) b.value = tmp || '';
  if (typeof debouncedSave === 'function') debouncedSave();
  renderQuickPlay();
}
window.qpHP = qpHP;

function qpUse(id, delta) {                          // +1 = use one, -1 = get one back
  const c = currentChar; c.resources = c.resources || {};
  const r = (window._pdfResourceRows || []).find(x => x.id === id);
  // some trackers keep their count in a field of their own (Wild Shape uses)
  const lf = r && r.linkedField;
  const used = parseInt(lf ? c[lf] : c.resources[id], 10) || 0;
  const v = Math.max(0, Math.min(r ? r.max : used + delta, used + delta));
  if (lf) c[lf] = v; else c.resources[id] = v;
  try { renderResourceTracker(); } catch (e) {}
  if (typeof debouncedSave === 'function') debouncedSave();
  renderQuickPlay();
}
window.qpUse = qpUse;
// spell slots: tap a filled dot to spend one, an empty dot to get one back
function qpSlot(level, delta, pact) {
  const c = currentChar; c.spell_slots_used = c.spell_slots_used || {};
  const ss = computeSpellSlotsForChar(c);
  const max = pact ? (ss.warlock?.max || 0) : ((ss.levels || []).find(l => l.level === level)?.max || 0);
  const key = i => pact ? `pact_slot_${i}` : `slot_${level}_${i}`;
  if (delta > 0) { for (let i = 0; i < max; i++) if (!c.spell_slots_used[key(i)]) { c.spell_slots_used[key(i)] = true; break; } }
  else { for (let i = max - 1; i >= 0; i--) if (c.spell_slots_used[key(i)]) { c.spell_slots_used[key(i)] = false; break; } }
  try { renderSpellSlots(); } catch (e) {}
  if (typeof debouncedSave === 'function') debouncedSave();
  renderQuickPlay();
}
window.qpSlot = qpSlot;
// Show the tab only for characters the DM has enabled; when enabled it is
// the page the sheet opens on.
function applyQuickPlayTab(onOpen) {
  const tab = document.getElementById('tab-quickplay');
  const on = !!currentChar;
  if (tab) tab.style.display = on ? '' : 'none';
  const active = document.querySelector('.page.active')?.id;
  if (!on && active === 'page-quickplay') switchPage('main');
}
window.applyQuickPlayTab = applyQuickPlayTab;

// ── rendering ──────────────────────────────────────────────────────────
// ── what a spell actually does, in numbers ─────────────────────────────
// Read from the spell's own rules text: whether it is an attack roll or a
// saving throw (and which), its damage or healing dice, and how those grow -
// cantrips with character level, levelled spells with the slot used.
// Returns null when the text has none of these (utility spells).
function _qpSpellMath(sp, charLevel, castLevel) {
  if (!sp) return null;
  const full = String(sp.descFull || sp.desc || '').replace(/\s*\n+\s*/g, ' ');
  const cut = full.search(/Using a Higher-Level Spell Slot|At Higher Levels|Cantrip Upgrade/i);
  const body = cut === -1 ? full : full.slice(0, cut), tail = cut === -1 ? '' : full.slice(cut);
  const out = { attack: null, save: null, half: false, dmg: [], heal: null, count: null };
  const am = /\b(ranged|melee) spell attack\b/i.exec(body); if (am) out.attack = am[1].toLowerCase();
  // only a save the spell makes someone roll - not "you have Advantage on Dexterity saving throws" (Haste)
  const sm = /\b(?:makes?|made|succeeds? on|fails?|repeats?)\s+(?:(?:a|an|its|another|this|the)\s+)?(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw\b/i.exec(body); if (sm) out.save = sm[1].slice(0, 3).toUpperCase();
  out.half = /half as much damage/i.test(body);
  const seen = new Set();
  for (const m of body.matchAll(/(\d+)d(\d+)(?:\s*\+\s*(\d+))?\s+(?:([A-Z][a-z]+)(?:\s+or\s+[A-Z][a-z]+)?\s+)?damage/g)) {
    const k = m[2] + '|' + (m[4] || '');
    if (seen.has(k)) continue; seen.add(k);
    out.dmg.push({ n: parseInt(m[1], 10), die: parseInt(m[2], 10), flat: m[3] ? parseInt(m[3], 10) : 0, type: m[4] || '' });
    if (out.dmg.length >= 3) break;
  }
  const hm = /regains?\s+(?:a number of\s+)?Hit Points equal to (\d+)d(\d+)(\s+plus your spellcasting ability modifier)?/i.exec(body);
  if (hm) out.heal = { n: parseInt(hm[1], 10), die: parseInt(hm[2], 10), mod: !!hm[3] };
  if (!sp.level) {
    // cantrips: thresholds named in the Cantrip Upgrade text ("levels 5 (2d10), 11 (3d10), and 17 (4d10)")
    const lv = [...tail.matchAll(/\b(\d+)\s*\(/g)].map(m => parseInt(m[1], 10)).filter(n => n > 1 && n <= 20);
    const beams = [...tail.matchAll(/\b(two|three|four)\s+(\w+)\s+at level (\d+)/gi)];
    const steps = (lv.length ? lv : beams.map(m => parseInt(m[3], 10))).filter(n => charLevel >= n).length;
    if (beams.length) { const words = { two: 2, three: 3, four: 4 }; let n = 1, noun = beams[0][2];
      beams.forEach(m => { if (charLevel >= parseInt(m[3], 10)) n = Math.max(n, words[m[1].toLowerCase()]); });
      if (n > 1) out.count = { n, noun }; }
    else if (/die increases to \d+d\d+ at level \d+/i.test(tail)) {
      // "The extra damage die increases to 1d8 at level 5, 1d10 at level 11, and 1d12 at level 17" (imported content written that way)
      let best = null;
      for (const m of tail.matchAll(/(\d+)d(\d+) at level (\d+)/gi)) if (charLevel >= parseInt(m[3], 10)) best = m;
      if (best && out.dmg[0]) { out.dmg[0].n = parseInt(best[1], 10); out.dmg[0].die = parseInt(best[2], 10); }
    }
    else if (/damage die changes when you reach/i.test(tail)) {
      // "the weapon's damage die becomes a d8" ... "The damage die changes when you reach levels 5 (d10), 11 (d12), and 17 (2d6)" (Shillelagh)
      const base = /damage die becomes a d(\d+)/i.exec(body);
      const ty = /\b(?:can be|deals?) ([A-Z][a-z]+) damage/.exec(body);
      let n = 1, die = base ? parseInt(base[1], 10) : 0;
      for (const m of tail.matchAll(/\b(\d+)\s*\((\d*)d(\d+)\)/g)) if (charLevel >= parseInt(m[1], 10)) { n = m[2] ? parseInt(m[2], 10) : 1; die = parseInt(m[3], 10); }
      if (die && !out.dmg.length) out.dmg.push({ n, die, flat: 0, type: ty ? ty[1] : '' });
    }
    else if (steps && /damage increases by/i.test(tail)) {
      const inc = /increases by (\d+)d(\d+)/i.exec(tail);
      out.dmg.forEach(d => { if (!inc || parseInt(inc[2], 10) === d.die || /one die/i.test(tail)) d.n += (inc ? parseInt(inc[1], 10) : 1) * steps; });
      if (!inc) out.dmg.forEach(d => { /* "increases by one die": handled above */ });
    }
  } else if (castLevel > sp.level) {
    const extra = castLevel - sp.level;
    const dm = /The (?:([A-Z][a-z]+) )?damage(?: of [^.]*?)? increases by (\d+)d(\d+) for each (?:spell )?slot level above/i.exec(tail);
    if (dm) { const die = parseInt(dm[3], 10);
      // a named type ("The Cold damage increases...") scales that one; otherwise every listed damage with that die
      let tgts = dm[1] ? out.dmg.filter(d => d.type === dm[1] && d.die === die) : out.dmg.filter(d => d.die === die);
      if (!tgts.length && out.dmg.length) tgts = [out.dmg[0]];
      tgts.forEach(d => { d.n += parseInt(dm[2], 10) * extra; }); }
    const hh = /healing increases by (\d+)d(\d+) for each (?:spell )?slot level above/i.exec(tail);
    if (hh && out.heal) out.heal.n += parseInt(hh[1], 10) * extra;
  }
  if (sp.level) {
    // "3+1/SL darts" style counts in the sheet's own summary line
    const cm = /(\d+)\+(\d+)\/SL\s+([a-z]+)/i.exec(String(sp.desc || ''));
    if (cm && !/d\d/.test(cm[0]) && /^(darts|rays|beams|bolts|missiles)$/i.test(cm[3])) out.count = { n: parseInt(cm[1], 10) + parseInt(cm[2], 10) * Math.max(0, castLevel - sp.level), noun: cm[3] };
  }
  return (out.attack || out.save || out.dmg.length || out.heal) ? out : null;
}
function _qpSpellMathHtml(key, castLevel) {
  const sp = PHB_SPELL_LIST.find(x => x.key === key); if (!sp) return '';
  const s = (window._qpData?.spells || []).find(x => x.key === key) || {};
  const lvl = castLevel || s.level || sp.level || 0;
  const m = _qpSpellMath(sp, (typeof getLevel === 'function' ? getLevel() : 1), lvl); if (!m) return '';
  const st = s.stat || {}, bits = [];
  // Warlock invocations that change a chosen cantrip (Agonizing Blast: + CHA to its damage; Repelling Blast: push)
  let _push = '';
  if (!sp.level && typeof parseInvocations === 'function') {
    try {
      const inv = parseInvocations().filter(e => e.cantrip === key);
      if (inv.some(e => e.name === 'Agonizing Blast')) { const cha = abilityMod(getAbilities().cha ?? 10); m.dmg.forEach(d => { d.flat += cha; }); }
      if (inv.some(e => e.name === 'Repelling Blast')) _push = 'push up to 10 ft';
    } catch (e) {}
  }
  // Potent Spellcasting: + WIS to a Druid / Cleric cantrip's damage
  if (!sp.level) { try { const pb = getPotentSpellcastingBonus(key); if (pb) m.dmg.forEach(d => { d.flat += pb; }); } catch (e) {} }
  // Elemental Affinity / Empowered Evocation: + the modifier to ONE damage roll of the spell (any spell level).
  // Several darts/rays, or a damage type chosen when casting: shown as a note instead of on every roll.
  const _oneRollNotes = [];
  try {
    const _ty = m.dmg.map(d => d.type).filter(Boolean);
    getSpellOneRollBonuses(key, _ty.length ? _ty : undefined).forEach(b => {
      const d = b.type ? m.dmg.find(x => String(x.type || '').toLowerCase() === b.type) : m.dmg[0];
      const sg = (b.mod >= 0 ? '+' : '') + b.mod;
      if (d && !m.count) d.flat += b.mod;
      else _oneRollNotes.push(sg + (m.count ? ' to one ' + String(m.count.noun).replace(/s$/, '') : '') + (b.type && !d ? ' if it deals ' + b.type[0].toUpperCase() + b.type.slice(1) + ' damage' : '') + ' (' + b.label + ')');
    });
  } catch (e) {}
  // Shillelagh: the weapon uses your spellcasting ability instead of Strength for damage
  if (key === 'shillelagh') { try { const ab = getPrimarySpellcasting()?.ability; if (ab) { const sm = abilityMod(getAbilities()[ab]); m.dmg.forEach(d => { d.flat += sm; }); } } catch (e) {} }
  if (m.attack) bits.push(`<b>${st.atk != null ? _qpSign(st.atk) + ' to hit' : 'spell attack'}</b>`);
  if (m.save) bits.push(`<b>${st.dc != null ? 'DC ' + st.dc + ' ' : ''}${m.save} save</b>`);
  const dice = d => `${d.n}d${d.die}${d.flat ? _qpSign(d.flat) : ''}${d.type ? ' ' + d.type : ''}`;
  if (m.dmg.length) bits.push(`<b>${m.count ? m.count.n + ' ' + _qpE(m.count.noun) + ' \u00d7 ' : ''}${m.dmg.map(dice).join(' / ')}</b> damage${m.half && m.save ? ' (half on a save)' : ''}`);
  else if (m.count) bits.push(`<b>${m.count.n} ${_qpE(m.count.noun)}</b>`);
  if (_push) bits.push(_push);
  _oneRollNotes.forEach(n => bits.push(n));
  if (m.heal) { const mod = st.ab && typeof getAbilities === 'function' ? abilityMod(getAbilities()[st.ab] ?? 10) : null;
    const _mt = m.heal.mod ? (mod != null ? (mod ? (mod > 0 ? ' + ' : ' - ') + Math.abs(mod) : '') : ' + modifier') : '';
    bits.push(`heals <b>${typeof srdHealText === 'function' ? srdHealText(m.heal, _mt) : m.heal.n + 'd' + m.heal.die + _mt}</b>`); }
  return bits.join(' \u00b7 ');
}
window._qpSpellMath = _qpSpellMath;

// ── magic items on Quick Play ───────────────────────────────────────────
// Everything here is driven by the items the character actually carries
// (and, where an item needs attunement, is attuned to) - nothing is tied
// to a particular character.
function _qpActiveItems() {
  return (currentChar?.magicItems || []).map((it, idx) => ({ it, idx, on: !(it.attunement && !it.attuned) }));
}
function _qpItemDesc(it) { try { return String((typeof getEffectiveItemDesc === 'function' ? getEffectiveItemDesc(it) : it.desc) || ''); } catch (e) { return String(it.desc || ''); } }
function _qpItemName(it) { try { return typeof getItemDisplayName === 'function' ? getItemDisplayName(it) : (it.customName || it.name); } catch (e) { return it.customName || it.name; } }
// Sentences in an active item's own text that mention a given rule (e.g.
// "Sneak Attack"), so they can sit beside that rule on the page.
function _qpItemSentences(rx) {
  const out = [];
  _qpActiveItems().filter(x => x.on).forEach(({ it, idx }) => {
    const plain = _qpItemDesc(it).replace(/\*+/g, '').replace(/\s*\n+\s*/g, ' ');
    const hits = plain.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(s => rx.test(s));
    if (hits.length) out.push({ name: _qpItemName(it), idx, text: hits.join(' ') });
  });
  return out;
}
// Toggleable effects the character is eligible for (Rage, an item's
// flight...) - the same list and the same switch as the Main sheet.
function qpToggleEffect(id) {
  if (window._previewMode) return;
  try { if (id === 'mutable_form' && typeof openMutableFormModal === 'function') openMutableFormModal(); else toggleActiveEffect(id); } catch (e) {}
  setTimeout(() => { try { renderQuickPlay(); } catch (e) {} }, 60);
}
window.qpToggleEffect = qpToggleEffect;
// Second Sneak Attack in a turn (an item that allows one, halved): the
// player types what their Sneak Attack dice came to; the sheet halves it.
function qpHalfSneak() {
  const Q = window._qpData; const out = document.getElementById('qp-half-out'); if (!Q || !out) return;
  const dice = parseInt(document.getElementById('qp-half-dice')?.value, 10);
  const crit = document.getElementById('qp-half-crit')?.checked;
  const sa = _qpSA(Q);
  if (isNaN(dice)) { out.innerHTML = `Roll <b>${crit ? sa * 2 : sa}d6</b>${crit ? ' (a crit: the dice are rolled twice)' : ''} and type the total.`; return; }
  const full = dice;
  out.innerHTML = `<span class="qp-big">${Math.floor(full / 2)}</span> <span class="qp-dim">Sneak Attack damage on the second target = half of ${full}, rounded down. Add the weapon's own damage as normal.</span>`;
}
window.qpHalfSneak = qpHalfSneak;

// Which save DC and attack bonus a spell uses, from where it comes from:
// the class that knows it, the species (its chosen ability), the feat (the
// ability picked or fixed for that feat), or an item's own fixed numbers.
function _qpSpellStat(r, ownerCls) {
  try {
    const abs = getAbilities(), prof = getProf();
    const mk = (ab, who) => { if (!ab) return null; ab = String(ab).toLowerCase(); const m = abilityMod(abs[ab] ?? 10);
      return { ab, who, dc: 8 + prof + m + ((typeof getSpellDCBonus === 'function' && getSpellDCBonus()) || 0), atk: prof + m + ((typeof getSpellAtkBonus === 'function' && getSpellAtkBonus()) || 0) }; };
    if (r.fixedDC || r.fixedAtk) return { ab: '', who: r.label || 'Item', dc: r.fixedDC ?? null, atk: r.fixedAtk ?? null };
    const classes = typeof getAllSpellcastingClasses === 'function' ? getAllSpellcastingClasses() : [];
    if (r.source === 'race') { const rs = typeof calcRacialSpellStats === 'function' ? calcRacialSpellStats() : null; return rs?.ability ? mk(rs.ability, 'Racial') : null; }
    if (r.source === 'feat' || r.pipType === 'feat-spell') {
      let ab = null;
      const rule = typeof getFeatSpellGrantRule === 'function' ? getFeatSpellGrantRule({ key: r.key, featKey: r.featKey, label: r.label }) : null;
      if (rule && typeof getFeatSpellAbilityFor === 'function') ab = getFeatSpellAbilityFor(rule);
      if (!ab) { const slot = String(r.featKey || '').replace(/^feat_/, ''); ab = currentChar.featSlots?.[r.featKey]?.featDetail?.spellAbility || currentChar.featSlots?.[slot]?.featDetail?.spellAbility; }
      if (!ab && typeof SPELL_FEATS !== 'undefined') ab = SPELL_FEATS[String(r.label || '').toLowerCase()]?.ability || null;
      if (!ab) ab = (typeof calcSpellStats === 'function' && calcSpellStats().ability) || null;
      return mk(ab, r.label || 'Feat');
    }
    // class and subclass spells: the owning class's own spellcasting ability
    let cls = ownerCls || null;
    if (!cls && r.subclass) cls = (getAllClasses().find(e => (e.subclass || '').toLowerCase() === String(r.subclass).toLowerCase())?.class || '').toLowerCase() || null;
    const c1 = classes.find(x => x.cls === cls) || (classes.length === 1 ? classes[0] : null);
    if (c1) return mk(c1.ability, c1.cls.charAt(0).toUpperCase() + c1.cls.slice(1));
    const main = typeof calcSpellStats === 'function' ? calcSpellStats() : null;
    return main?.ability ? mk(main.ability, r.label || 'Spells') : null;
  } catch (e) { return null; }
}
// Skills and saves: the extras that ride on a particular line rather than
// living in a footnote - a bonus die, Advantage, a guaranteed minimum.
// Shared with the Quick Play PDF so the two always agree.
function _qpCheckExtras(Q) {
  const out = { skills: {}, saves: {} };
  const add = (key, o) => { out.skills[key] = { ...(out.skills[key] || {}), ...o }; };
  const die = _qpHasFeat('Greater Mark of Shadow') ? '1d6' : _qpHasFeat('Mark of Shadow') ? '1d4' : '';
  if (die) { add('stealth', { dice: die, diceFrom: 'Cunning Intuition' }); add('performance', { dice: die, diceFrom: 'Cunning Intuition' }); }
  if (Q.champion) add('athletics', { adv: true, advFrom: 'Remarkable Athlete' });
  // Advantage from magic items (e.g. Cloak of the Bat on Stealth), read from the items themselves
  (typeof SKILLS !== 'undefined' ? SKILLS : []).forEach(sk => {
    const src = typeof getSkillAdvantageSources === 'function' ? getSkillAdvantageSources(sk.key) : [];
    if (src.length) add(sk.key, { adv: true, advFrom: [out.skills[sk.key]?.advFrom, ...src].filter(Boolean).join(', ') });
  });
  ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(ab => {
    const src = typeof getSaveAdvantageSources === 'function' ? getSaveAdvantageSources(ab) : [];
    if (src.length) out.saves[ab] = { ...(out.saves[ab] || {}), adv: true, advFrom: src.join(', ') };
  });
  out.itemNotes = [...new Set(Object.values(out.skills).map(x => x.advFrom).filter(f => f && f !== 'Remarkable Athlete').concat(Object.values(out.saves).map(x => x.advFrom).filter(Boolean)))];
  if (Q.rogue >= 7) {
    (typeof SKILLS !== 'undefined' ? SKILLS : []).forEach(sk => {
      const p = document.getElementById('skill-prof-dot-' + sk.key)?.classList.contains('prof') || document.getElementById('skill-exp-dot-' + sk.key)?.classList.contains('expert');
      const v = parseInt((document.getElementById('skill-val-' + sk.key)?.innerText || '').replace('\u2212', '-'), 10);
      if (p && !isNaN(v)) add(sk.key, { min: 10 + v });
    });
  }
  if (Q.evasion) out.saves.dex = { ...(out.saves.dex || {}), tag: 'Evasion' };
  return out;
}
window._qpCheckExtras = _qpCheckExtras;
// Folded cards are remembered on the sheet (sheetPref 'qpFolded'), so each
// character keeps its own layout on every device.
function _qpShut() {
  if (!_qp.shut) { try { _qp.shut = JSON.parse(sheetPref('qpFolded') || '{}') || {}; } catch (e) { _qp.shut = {}; } }
  return _qp.shut;
}
// another sheet opened: read its own folds and spell text choice
onSheetPrefsChange(() => { _qp.shut = null; _qp.textMode = null; });
function qpToggleCard(slug, force) {
  const shut = _qpShut(); const el = document.getElementById('qp-c-' + slug);
  const now = force === undefined ? !shut[slug] : !!force;
  if (now) shut[slug] = 1; else delete shut[slug];
  setSheetPref('qpFolded', Object.keys(shut).length ? JSON.stringify(shut) : null);
  if (el) el.classList.toggle('qp-shut', now);
  if (el && !now) { try { qpFillFull(el); } catch (e) {} }
}
window.qpToggleCard = qpToggleCard;
// Spell text on Quick Play: the spell's full rules text (the default) or
// the old one-line summary. Remembered on the sheet.
function _qpTextMode() {
  if (!_qp.textMode) _qp.textMode = sheetPref('qpSpellText') === 'short' ? 'short' : 'full';
  return _qp.textMode;
}
function qpSpellTextMode(mode) {
  _qp.textMode = mode === 'short' ? 'short' : 'full';
  setSheetPref('qpSpellText', _qp.textMode === 'short' ? 'short' : null);
  renderQuickPlay();
}
window.qpSpellTextMode = qpSpellTextMode;
// Rest buttons at the top of Quick Play - the same rest functions the Main
// sheet's buttons call, then Quick Play is redrawn with the new numbers.
function qpRest(kind) {
  if (window._previewMode) return;
  const fn = { short: 'doShortRest', long: 'doLongRest', dusk: 'doDuskReset', dawn: 'doDawnReset' }[kind];
  try { if (typeof window[fn] === 'function') window[fn](); } catch (e) { console.warn('qpRest', e); }
  setTimeout(() => { try { if (document.getElementById('page-quickplay')?.classList.contains('active')) renderQuickPlay(); } catch (e) {} }, 60);
}
window.qpRest = qpRest;
// The same pipeline the spell pop-up uses - DM text overrides, cantrip and
// upcast numbers worked out and highlighted, glossary links, tables.
// A paragraph's own heading ("Cantrip Upgrade.", "Sound.", "Using a
// Higher-Level Spell Slot.") is marked before the text pipeline runs and
// turned into a bold lead-in afterwards; paragraphs become blocks and
// "- "/"\u2022 " lines become a list.
const _SPX_LEAD = /^((?:[A-Z][A-Za-z'\u2019-]*)(?: (?:[A-Z][A-Za-z'\u2019-]*|of|the|a|an|and|or|to|in|on|with|for|from|vs\.?)){0,6}\.)(?= [A-Z0-9"(])/;
function _spxMarkLeads(raw) {
  // some catalogue text lost the space between sentences ("an action.You can")
  return String(raw || '').replace(/\r\n?/g, '\n').replace(/([a-z]{2}[.!?])([A-Z][a-z])/g, '$1 $2').split(/\n{2,}/).map(p => p.replace(_SPX_LEAD, '\u0001$1\u0002')).join('\n\n');
}
function _spxBlocks(html) {
  const lead = h => h.replace(/\u0001([\s\S]*?)\u0002/g, (m, t) => `<b class="spx-lead">${t.replace(/<[^>]+>/g, '')}</b>`);
  return html.split(/(?:<br>\s*){2,}/).map(p => p.trim()).filter(Boolean).map(p => {
    const lines = p.split(/<br>/).map(x => x.trim()).filter(Boolean);
    if (lines.length && lines.every(l => /^(?:-|\u2022)\s+(?!\d)/.test(l)))
      return `<ul class="spx-ul">${lines.map(l => `<li>${lead(l.replace(/^(?:-|\u2022)\s+/, ''))}</li>`).join('')}</ul>`;
    return `<div class="spx-p">${lead(p)}</div>`;
  }).join('');
}
window._spxMarkLeads = _spxMarkLeads; window._spxBlocks = _spxBlocks;
function _qpSpellFullHtml(key, castLevel) {
  const sp = PHB_SPELL_LIST.find(x => x.key === key); if (!sp) return '';
  const raw = (typeof getEffectiveText === 'function') ? getEffectiveText('spell:' + sp.key, sp.descFull || sp.desc || '') : (sp.descFull || sp.desc || '');
  let html = _spxMarkLeads(raw).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  if (!html) return '';
  try {
    html = sp.level === 0
      ? (typeof highlightCantripScaling === 'function' ? highlightCantripScaling(html, sp, typeof getLevel === 'function' ? getLevel() : 1) : html)
      : (typeof highlightSpellUpcast === 'function' ? highlightSpellUpcast(html, sp, Math.max(castLevel || 0, sp.level)) : html);
    if (typeof highlightSpellcastingMod === 'function') html = highlightSpellcastingMod(html);
    if (typeof linkifyGlossaryTerms === 'function') html = linkifyGlossaryTerms(html, sp.name);
    if (typeof renderInlineFeatureTables === 'function') html = renderInlineFeatureTables(html);
  } catch (e) {}
  try { html = _spxBlocks(html); } catch (e) { html = html.replace(/[\u0001\u0002]/g, ''); }
  return html;
}
// Full text is filled in only for sections that are open (a 200-spell
// caster would otherwise build every description up front).
function qpFillFull(scope) {
  (scope || document).querySelectorAll('.qp-full[data-key]:not([data-done])').forEach(el => {
    if (el.closest('details:not([open])') || el.closest('.qp-shut')) return;
    el.innerHTML = _qpSpellFullHtml(el.dataset.key, parseInt(el.dataset.lvl, 10) || 0); el.dataset.done = '1';
  });
}
window.qpFillFull = qpFillFull;
// Spells sub-sections remember whether they were folded away
function qpSpellsOpen(bucket, open) { _qp.spOpen[bucket] = !!open; if (open) { try { qpFillFull(document.getElementById('qp-body')); } catch (e) {} } }
window.qpSpellsOpen = qpSpellsOpen;
// "Cast at level" on a spell line: show what changes at that slot level,
// using the same upcast logic as the spell pop-up.
function _qpUpcastHtml(key, lvl) {
  const sp = PHB_SPELL_LIST.find(x => x.key === key); if (!sp || !(lvl > sp.level)) return '';
  const raw = String(sp.descFull || sp.desc || '');
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let html = esc(raw);
  try { if (typeof highlightSpellUpcast === 'function') html = highlightSpellUpcast(html, sp, lvl); } catch (e) {}
  const cut = html.search(/Using a Higher-Level Spell Slot|At Higher Levels/i);
  const before = cut === -1 ? html : html.slice(0, cut), after = cut === -1 ? '' : html.slice(cut);
  // the sentence(s) whose numbers changed at this level
  const hits = before.replace(/\s*\n+\s*/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z<])/).filter(x => /<span style="color:var\(--accent\)/.test(x));
  const rule = after.replace(/<[^>]+>/g, '').replace(/\s*\n+\s*/g, ' ').replace(/^(Using a Higher-Level Spell Slot|At Higher Levels)\.?\s*/i, '').trim();
  const ord = n => n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 > 10 && n % 100 < 14) ? 0 : n % 10]);
  if (hits.length) return `<b>With a ${ord(lvl)}-level slot:</b> ${hits.join(' ')}`;
  return rule ? `<b>With a ${ord(lvl)}-level slot:</b> ${rule}` : '';
}
function qpUpcast(key, bucket, v) {
  const lvl = parseInt(v, 10) || 0; _qp.up[key] = lvl;
  const box = document.getElementById('qp-up-' + bucket + '-' + key); if (!box) return;
  const fullEl = document.getElementById('qp-full-' + bucket + '-' + key);
  if (fullEl) { fullEl.dataset.lvl = String(lvl); fullEl.innerHTML = _qpSpellFullHtml(key, lvl); fullEl.dataset.done = '1'; }
  const h = fullEl ? '' : _qpUpcastHtml(key, lvl);
  box.innerHTML = h; box.style.display = h ? '' : 'none';
  // the numbers on the line follow the chosen slot level
  const sm = document.getElementById('qp-sm-' + bucket + '-' + key);
  if (sm) { const base = (window._qpData?.spells || []).find(x => x.key === key)?.level || 0; const mh = _qpSpellMathHtml(key, Math.max(lvl, base)); if (mh) { sm.innerHTML = mh; sm.style.display = ''; } }
}
window.qpUpcast = qpUpcast;

// Race (and subrace) in the header, clickable to see what it gives
function _qpRaceLink(c) {
  const r = c && c.race && typeof PHB_RACES !== 'undefined' ? PHB_RACES[c.race] : null; if (!r) return '';
  const sub = c.subrace && r.subraces?.[c.subrace] ? r.subraces[c.subrace].name : '';
  const js = v => String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return ` \u00b7 <span class="qp-feat" style="display:inline-block;padding:7px 0" onclick="openRaceInfoModal('${_qpE(js(c.race))}','${_qpE(js(c.subrace || ''))}')">${_qpE(r.name)}${sub ? ' (' + _qpE(sub) + ')' : ''}</span>`;
}
function renderQuickPlay() {
  const body = document.getElementById('qp-body');
  if (!body || !currentChar) return;
  let Q;
  try { Q = window._qpData = _qpBuild(); }
  catch (e) { body.innerHTML = `<div style="padding:16px;color:var(--red)">Couldn't build Quick Play: ${_qpE(e.message)}</div>`; console.warn(e); return; }
  const c = Q.c;
  // every card folds from its heading
  const card = (title, sub, inner) => { const slug = String(title).toLowerCase().replace(/[^a-z]+/g, '-'); const shut = !!_qpShut()[slug];
    return `<div class="qp-card${shut ? ' qp-shut' : ''}" id="qp-c-${slug}"><div class="qp-h" onclick="qpToggleCard('${slug}')" title="Tap to fold or unfold"><span class="qp-ht">${title}</span>${sub ? `<span class="qp-hs">${sub}</span>` : ''}</div><div class="qp-cb">${inner}</div></div>`; };
  const pips = r => {
    if (!r) return '';
    const left = Math.max(0, r.max - (r.used || 0));
    if (r.max > 10) {
      const rec = String(r.recovery || '').toLowerCase();
      return `<span class="qp-pips"><button class="qp-mini" onclick="qpUse('${r.id}', 1)" title="Use one">-</button> <b>${left}</b>/${r.max} <button class="qp-mini" onclick="qpUse('${r.id}', -1)" title="Get one back">+</button></span><span class="qp-dim">${_qpRecText(r)}</span>`;
    }
    let h = '<span class="qp-pips">';
    for (let i = 0; i < r.max; i++) h += `<button class="qp-pip${i < left ? ' on' : ''}" onclick="qpUse('${r.id}', ${i < left ? 1 : -1})" title="${i < left ? 'Tap to use one' : 'Tap to get one back'}"></button>`;
    const rec = String(r.recovery || '').toLowerCase();
    return h + `</span><span class="qp-dim"> ${left}/${r.max}${_qpRecText(r)}</span>`;
  };
  const item = (name, text, extra = '') => `<div class="qp-item"><div class="qp-name">${name}${extra ? ` ${extra}` : ''}</div>${text ? `<div class="qp-text">${text}</div>` : ''}</div>`;

  // 1-2. saves & checks
  const SAVE = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const QX = _qpCheckExtras(Q);
  const ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const saves = SAVE.map(k => {
    const v = (document.getElementById('save-val-' + k)?.innerText || _qpSign(abilityMod(Q.abs[k]))).replace('\u2212', '-');
    const p = document.getElementById('save-dot-' + k)?.classList.contains('prof');
    const tag = QX.saves[k]?.tag, sAdv = QX.saves[k]?.adv;
    return `<span class="qp-chip${p ? ' prof' : ''}">${k.toUpperCase()} ${v}${sAdv ? ` <span class="qp-x" title="${_qpE(QX.saves[k].advFrom || '')}">Adv.</span>` : ''}${tag ? ` <span class="qp-x">${_qpE(tag)}</span>` : ''}</span>`;
  }).join('');
  const saveNotes = [Q.evasion ? '<b>Evasion:</b> on a Dexterity save for half damage, you take none if you succeed and half if you fail.' : ''].filter(Boolean);
  const skillsBy = {};
  (typeof SKILLS !== 'undefined' ? SKILLS : []).forEach(sk => {
    const v = (document.getElementById('skill-val-' + sk.key)?.innerText || '').replace('\u2212', '-');
    const p = document.getElementById('skill-prof-dot-' + sk.key)?.classList.contains('prof');
    const x = document.getElementById('skill-exp-dot-' + sk.key)?.classList.contains('expert');
    const ex = QX.skills[sk.key] || {};
    const extras = (ex.dice ? ` <span class="qp-x" title="${_qpE(ex.diceFrom || '')}">+${ex.dice}</span>` : '') + (ex.adv ? ` <span class="qp-x" title="${_qpE(ex.advFrom || '')}">Adv.</span>` : '') + (ex.min ? ` <span class="qp-xm" title="Reliable Talent">min ${ex.min}</span>` : '');
    (skillsBy[sk.ability] = skillsBy[sk.ability] || []).push(`<span class="qp-chip${p || x ? ' prof' : ''}">${_qpE(sk.name)} ${v}${x ? ' \u2605' : ''}${extras}</span>`);
  });
  const checks = SAVE.map(k => `<div class="qp-checkrow"><span class="qp-chip qp-ab">${ABN[k]} ${_qpSign(abilityMod(Q.abs[k]))}</span>${(skillsBy[k] || []).join('')}</div>`).join('');
  const checkNotes = [
    Q.rogue >= 7 ? '<b>Reliable Talent:</b> on a check with a skill you\'re proficient in (highlighted), a d20 roll of 9 or lower counts as 10 - so <b>min</b> is the lowest total you can get.' : '',
    Q.champion ? '<b>Remarkable Athlete:</b> Advantage on Initiative and Athletics checks (marked <b>Adv.</b>).' : '',
    ...Object.entries(QX.skills).filter(([, x]) => x.adv && x.advFrom && x.advFrom !== 'Remarkable Athlete').map(([k, x]) => `<b>${_qpE(x.advFrom.replace(/^Remarkable Athlete, /, ''))}:</b> Advantage on ${_qpE((SKILLS.find(s => s.key === k) || {}).name || k)} checks (marked <b>Adv.</b>).`),
    _qpHasFeat('Greater Mark of Shadow') ? '<b>Cunning Intuition:</b> roll 1d6 and add it to Stealth and Performance checks (marked <b>+1d6</b>).' : _qpHasFeat('Mark of Shadow') ? '<b>Cunning Intuition:</b> roll 1d4 and add it to Stealth and Performance checks (marked <b>+1d4</b>).' : '',
  ].filter(Boolean);

  // 3-4. HP, movement, AC
  const hp = `<div class="qp-hp"><span class="qp-big">${c.hp_current ?? 0}</span><span class="qp-dim"> / ${c.hp_max}</span>${c.hp_temp ? ` <span class="qp-temp">+${c.hp_temp} temp</span>` : ''}</div>
    <div class="qp-hprow"><input id="qp-hp-amt" type="number" min="0" class="info-input" placeholder="amount" style="width:80px">
      <button class="tbtn" onclick="qpHP('dmg')">Take damage</button><button class="tbtn" onclick="qpHP('heal')">Heal</button><button class="tbtn" onclick="qpHP('temp')">Temp HP</button></div>`;
  const init = (document.getElementById('disp-init')?.innerText || '').trim();
  const speedTxt = (document.getElementById('disp-speed')?.innerText || c.speed || '').toString().trim();
  const ac = calcACBreakdown();
  const speedNote = (() => { const n = document.getElementById('speed-note'); if (!n) return ''; const parts = n.children.length ? [...n.children].map(x => x.textContent) : [n.textContent]; return parts.map(t => (t || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' \u00b7 '); })();
  const fxDefs = (() => { try { return typeof getActiveEffectDefs === 'function' ? getActiveEffectDefs() : []; } catch (e) { return []; } })();
  const fxRow = !fxDefs.length ? '' : `<div class="qp-fx"><span class="qp-dim">Effects - tap to switch on or off:</span>${fxDefs.map(([id, def]) => { const on = (() => { try { return isEffectActive(id); } catch (e) { return false; } })();
      return `<button class="qp-fxb${on ? ' on' : ''}" ${window._previewMode ? 'disabled' : ''} onclick="qpToggleEffect('${_qpE(id)}')" title="${_qpE(def.desc || '')}">${def.icon || ''} ${_qpE(def.label || id)}${on ? ' \u2713' : ''}</button>`; }).join('')}
      ${fxDefs.filter(([id]) => { try { return isEffectActive(id); } catch (e) { return false; } }).map(([id, def]) => def.desc ? `<div class="qp-note"><b>${_qpE(def.label)}:</b> ${_qpE(def.desc)}</div>` : '').join('')}</div>`;
  const move = `<div class="qp-stats">
      <div class="qp-stat"><div class="qp-sl">Armor Class</div><div class="qp-big">${ac.total}</div></div>
      <div class="qp-stat"><div class="qp-sl">Speed</div><div class="qp-big">${_qpE(speedTxt)}</div><div class="qp-dim">${speedNote ? _qpE(speedNote) : 'feet per turn'}</div></div>
      <div class="qp-stat"><div class="qp-sl">Initiative</div><div class="qp-big">${_qpE(init)}</div><div class="qp-dim">${Q.champion ? 'roll with Advantage' : ''}</div></div>
    </div>${fxRow}`;

  // other features & resources, sorted into Action / Bonus Action / Reaction by their own wording
  const HANDLED = new Set(['action surge', 'second wind', 'bloodthirst', 'sneak attack', 'cunning strike', 'cunning action', 'steady aim', 'uncanny dodge',
    'evasion', 'reliable talent', 'improved critical', 'remarkable athlete', 'fighting style', 'weapon mastery', 'extra attack', 'expertise', 'spellcasting',
    'pact magic', 'heroic inspiration', 'panache', 'dashing strikes', 'master duelist']);
  const SKIP_FEATURE = /known|options|improvement|choose|expanded|spell list|subclass$|book of shadows|^\w+ \(phb|proficienc|languages?$|\bspells?$/i;
  const extra = { action: [], bonus: [], reaction: [], hit: [], cast: [], other: [] };
  const shownNames = new Set(Q.spells.map(s => String(s.name).toLowerCase()));
  const STRICT = {
    bonus: /\b(as a|use a|take a|use your|as your|spend your) Bonus Action\b|\bBonus Action to\b/i,
    reaction: /\b(as a|use your|take a|you can take a|using your) Reaction\b/i,
    action: /\b(take a Magic action|as a Magic action|as an action|use an action|take an action|as an Action)\b/i,
  };
  const featureText = name => {
    const n = String(name).toLowerCase().replace(/\s*\(.*\)$/, '');
    const f = (window._pdfFeatureEntries || []).find(x => x.name.toLowerCase() === n) || (window._pdfFeatureEntries || []).find(x => x.name.toLowerCase().includes(n) || n.includes(x.name.toLowerCase()));
    return f ? (typeof pdfPlain === 'function' ? pdfPlain(f.text) : f.text) : '';
  };
  // Feature text comes in parts separated by " | " ("Flurry of Blows. You can ..."):
  // each named part that is used a particular way gets its own line.
  const HIT = /\bwhen you hit\b|\bhit (?:a|the|one) (?:creature|target)\b|\bhit it with\b|\bwhen you attack a creature and hit\b|\battack roll against a creature and miss\b/i;
  const CAST = /\b[Ww]hen you cast (?:a |an |one of your )(?:[A-Z]\w+ )*spells?\b/;
  const flat = t => String(t || '').replace(/\s*\n+\s*/g, ' ');
  const partsOf = t => flat(t).split(/\s+\|\s+/).map(x => x.trim()).filter(Boolean)
    .map((x, i) => { const m = i ? /^([A-Z][A-Za-z'’\- ]{1,40}?)\.\s+(.+)$/.exec(x) : null;
      return m && !/\b(you|your)\b/i.test(m[1]) && m[1].split(' ').length <= 5 ? { name: m[1], body: m[2] } : { name: '', body: x }; });
  const sentences = t => flat(t).replace(/\s+\|\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z])/);
  const clip = t => t.length > 300 ? t.slice(0, 297) + '...' : t;
  // the way of using it that the text names first ("As an action ... use a bonus action to leave" is an action)
  const bucketFor = text => {
    let best = null, at = Infinity;
    ['bonus', 'reaction', 'action'].forEach(b => { const m = STRICT[b].exec(flat(text)); if (m && m.index < at) { at = m.index; best = b; } });
    if (!best && HIT.test(flat(text))) best = 'hit';
    if (!best && CAST.test(flat(text))) best = 'cast';
    return best;
  };
  const sentenceFor = (text, b) => {
    const ss = sentences(text);
    const test = b === 'hit' ? (x => HIT.test(x)) : b === 'cast' ? (x => CAST.test(x)) : b ? (x => STRICT[b].test(x)) : null;
    const i = test ? ss.findIndex(test) : -1;
    let t;
    if (i >= 0) {
      const hits = ss.filter(test).slice(0, 2);
      // one matching sentence: the next one usually holds the numbers ("The reduction equals 1d10 plus ...")
      t = hits.length > 1 ? hits.join(' ') : ss.slice(i, i + 2).join(' ');
    } else {
      // a counter with no way of using it named: the part that states the uses, else the first real part
      const ps = partsOf(text).filter(p => !/following benefits|following ways|in the following/i.test(p.body));
      const use = ps.find(p => /number of times|once per|uses?\b|regain/i.test(p.body)) || ps[0];
      t = use ? sentences(use.body).slice(0, 2).join(' ') : ss.slice(0, 2).join(' ');
    }
    return clip(t);
  };
  const usedRes = new Set(['action_surge', 'second_wind', 'scfeat_rogue_scion_of_the_three_bloodthirst']);
  const _resTexts = [];
  const _resDefs = (() => { const m = {}; try { (buildAllResourceDefs() || []).forEach(d => { if (d?.id) m[d.id] = d; }); } catch (e) {} return m; })();
  const isShown = n => { n = String(n).toLowerCase(); return shownNames.has(n) || [...shownNames].some(x => x.endsWith(': ' + n)); };
  Q.spells.forEach(s => { if (s.res) usedRes.add(s.res.id); });
  (window._pdfResourceRows || []).filter(r => r.max > 0 && r.type !== 'display' && !usedRes.has(r.id) && !/heroic inspiration/i.test(r.name)).forEach(r => {
    if (shownNames.has(String(r.name).toLowerCase())) return;
    // a counter for one chosen option (e.g. "Giant Ancestry: Fire's Burn") goes by its own text, not the whole feature's
    const rd = _resDefs[r.id] || {}, own = rd.subraceReq && rd.desc ? rd.desc : '';
    const txt = own || featureText(r.name) || r.desc || '';
    // a feature in parts is sorted by the part that is used a particular way (Dread Ambusher -> Dreadful Strike)
    // ...unless its opening part already says how it is used (Rage: "You can enter it as a Bonus Action")
    const _ps = partsOf(txt);
    const part = _ps[0] && !_ps[0].name && bucketFor(_ps[0].body) ? null : _ps.find(p => p.name && bucketFor(p.body));
    const b = (part ? bucketFor(part.body) : bucketFor(txt)) || 'other';
    extra[b].push({ name: r.name, text: sentenceFor(part ? part.body : txt, b === 'other' ? null : b), res: r });
    if (own.length > 40) _resTexts.push(own);
    shownNames.add(String(r.name).toLowerCase()); shownNames.add(String(r.name).toLowerCase().replace(/\s*\(.*\)$/, ''));
    if (own && /:/.test(r.name)) shownNames.add(String(r.name).split(':')[0].trim().toLowerCase());
    if (part) shownNames.add(part.name.toLowerCase());
    if (!own) _ps.forEach(p => {
      if (!p.name || p === part || isShown(p.name)) return;
      const pb = bucketFor(p.body); if (!pb || pb === b) return;
      extra[pb].push({ name: p.name, text: sentenceFor(p.body, pb), res: null }); shownNames.add(p.name.toLowerCase());
    });
  });
  // chosen options that are their own features: Eldritch Invocations, Psionic Disciplines
  const chosen = [];
  try {
    (typeof parseInvocations === 'function' ? parseInvocations() : []).forEach(e => {
      const inv = (typeof PHB_INVOCATIONS !== 'undefined' ? PHB_INVOCATIONS : []).find(i => i.clean === e.name);
      if (!inv?.desc) return;
      const sp = e.cantrip ? PHB_SPELL_LIST.find(x => x.key === e.cantrip) : null;
      chosen.push({ name: e.name + (sp ? ` (${sp.name})` : ''), text: inv.desc });
    });
  } catch (e) {}
  try {
    const opts = partsOf(_qpFeature('Psionic Discipline Options') || ((PHB_CLASSES.psion?.features || []).find(f => f.name === 'Psionic Discipline Options')?.desc || ''));
    (c.class_choices?.psionic_disciplines || []).forEach(n => { const o = opts.find(p => p.name === n); if (o) chosen.push({ name: n, text: o.body }); });
  } catch (e) {}
  const featureList = (window._pdfFeatureEntries || []).filter(f => ['Class', 'Subclass', 'Race', 'Feat', 'Background Feat'].includes(f.sourceType))
    .map(f => ({ name: f.name, text: chosenOptionText(f.name, typeof pdfPlain === 'function' ? pdfPlain(f.text) : String(f.text || '')) })).concat(chosen);
  featureList.forEach(f => {
    const n = String(f.name).toLowerCase();
    if (HANDLED.has(n) || SKIP_FEATURE.test(f.name) || shownNames.has(n)) return;
    const txt = f.text;
    if (_resTexts.some(t => txt.includes(t))) return;   // already listed with its counter
    // its named parts, each where it is used (Monk's Focus: Flurry of Blows / Patient Defense / Step of the Wind)
    const parts = partsOf(txt).filter(p => p.name && !isShown(p.name) && bucketFor(p.body));
    if (parts.length) {
      const intro = partsOf(txt)[0], ib = intro && !intro.name ? bucketFor(intro.body) : null;
      if (ib) extra[ib].push({ name: f.name, text: sentenceFor(intro.body, ib), res: null });
      // a part that is also a feature of its own (Genie's Wrath) goes by its own name
      parts.forEach(p => { const b = bucketFor(p.body); const own = featureList.some(x => x !== f && String(x.name).toLowerCase() === p.name.toLowerCase());
        extra[b].push({ name: own ? p.name : `${f.name}: ${p.name}`, text: sentenceFor(p.body, b), res: null }); shownNames.add(p.name.toLowerCase()); });
      shownNames.add(n);
      return;
    }
    const b = bucketFor(partsOf(txt)[0]?.body || txt) || bucketFor(txt); if (!b) return;
    extra[b].push({ name: f.name, text: sentenceFor(txt, b), res: null });
    shownNames.add(n);
  });
  const _monk = _qpLevelOf('monk');
  const _num = name => {
    const ab = k => abilityMod(Q.abs[k] ?? 10), n = String(name).toLowerCase();
    if (!_monk) return '';
    const md = _monk >= 17 ? 12 : _monk >= 11 ? 10 : _monk >= 5 ? 8 : 6;
    if (n === 'deflect attacks') return ` That's <b>1d10 + ${ab('dex') + _monk}</b>.`;
    if (n === 'slow fall') return ` That's <b>${5 * _monk}</b>.`;
    if (n === 'stunning strike') return ` Save DC <b>${8 + Q.prof + ab('wis')}</b>.`;
    if (n === 'uncanny metabolism') return ` That's <b>1d${md} + ${_monk}</b> Hit Points.`;
    return '';
  };
  const extraItems = b => extra[b].map(e => item(_qpE(e.name), _qpE(e.text) + _num(e.name), e.res ? pips(e.res) : '')).join('');

  // spell slots (tap a dot to spend one)
  const slotRows = [];
  (Q.slots.levels || []).filter(l => l.max).forEach(l => {
    const left = l.max - (l.used || 0);
    slotRows.push(`<div class="qp-slotrow"><span class="qp-name">Level ${l.level}</span><span class="qp-pips">${[...Array(l.max)].map((_, i) => `<button class="qp-pip${i < left ? ' on' : ''}" onclick="qpSlot(${l.level}, ${i < left ? 1 : -1}, false)"></button>`).join('')}</span><span class="qp-dim">${left}/${l.max}</span></div>`);
  });
  if (Q.slots.warlock?.max) {
    const w = Q.slots.warlock, left = w.max - (w.used || 0);
    slotRows.push(`<div class="qp-slotrow"><span class="qp-name">Pact (level ${w.slotLevel})</span><span class="qp-pips">${[...Array(w.max)].map((_, i) => `<button class="qp-pip${i < left ? ' on' : ''}" onclick="qpSlot(${w.slotLevel}, ${i < left ? 1 : -1}, true)"></button>`).join('')}</span><span class="qp-dim">${left}/${w.max} \u00b7 back on a Short Rest</span></div>`);
  }
  const heroic = Q.res.heroic_inspiration;
  // spell save DC / attack for each casting class, shown with the slots
  let casterLine = '';
  try {
    const sc = typeof getAllSpellcastingClasses === 'function' ? getAllSpellcastingClasses() : [];
    casterLine = sc.map(x => { const m = abilityMod(Q.abs[x.ability] ?? 10);
      return `<span class="qp-chip prof">${_qpE(x.cls.charAt(0).toUpperCase() + x.cls.slice(1))} spells: save DC <b>${8 + Q.prof + m + (getSpellDCBonus() || 0)}</b> \u00b7 <b>${_qpSign(Q.prof + m + (getSpellAtkBonus() || 0))}</b> to hit</span>`; }).join(' ');
    if (casterLine) casterLine = `<div class="qp-chips" style="margin-bottom:6px">${casterLine}</div>`;
  } catch (e) {}
  let stored = '';
  try {
    const pc = typeof getPortentDieCount === 'function' ? getPortentDieCount() : 0;
    const dd = typeof hasDivinersDice === 'function' && hasDivinersDice();
    const om = typeof hasStarsDruid === 'function' && hasStarsDruid();
    if (pc || dd || om) {
      ensureStoredRolls();
      const sr = currentChar._storedRolls;
      if (pc) { while (sr.portent.length < pc) sr.portent.push({ value: null, used: false });
        stored += item('Portent', 'Replace any d20 roll you can see (yours or another creature\'s) with one of these, once per turn.', '') + `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px">${_renderDiceSlotRow(sr.portent.slice(0, pc), 20, 'setPortentValue', 'rollPortentDie', 'togglePortentUsed')}</div>`; }
      if (dd) { while (sr.divinersDice.length < 3) sr.divinersDice.push({ value: null, used: false });
        stored += item("Diviner's dice", '', '') + `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px">${_renderDiceSlotRow(sr.divinersDice.slice(0, 3), 6, 'setDivinersDiceValue', 'rollDivinersDie', 'toggleDivinersDiceUsed')}</div>`; }
      if (om) stored += item('Cosmic Omen', '', `<button class="qp-mini" style="${sr.omen === 'weal' ? 'background:var(--accent);color:#000' : ''}" onclick="setOmenManual('weal')">Weal (+1d6)</button>
          <button class="qp-mini" style="${sr.omen === 'woe' ? 'background:var(--red);color:#000' : ''}" onclick="setOmenManual('woe')">Woe (\u22121d6)</button>
          <button class="qp-mini" onclick="rollCosmicOmen()" title="Roll digitally instead">\uD83C\uDFB2</button>`);
    }
  } catch (e) { console.warn('[quick play] stored dice', e); }

  // spells get their own sub-section at the bottom of each card, below the
  // card's normal options (weapon attacks, class features, standard actions)
  const _slotLevels = (() => { try { const ss = computeSpellSlotsForChar(currentChar); const l = (ss.levels || []).filter(x => x.max > 0).map(x => x.level); if (ss.warlock?.max && ss.warlock.slotLevel) l.push(ss.warlock.slotLevel); return [...new Set(l)].sort((a, b) => a - b); } catch (e) { return []; } })();
  // the level a spell is cast at unless another slot is picked: a Warlock's pact slot level
  const dflt = s => s.pact || s.level;
  const upSelect = (s, bucket) => {
    if (!s.level || s.stored || s.scroll || s.ritualOnly || window._previewMode) return '';
    // only spells whose own text says a higher-level slot changes something
    const _full = PHB_SPELL_LIST.find(x => x.key === s.key); if (!/Using a Higher-Level Spell Slot|At Higher Levels/i.test(String(_full?.descFull || _full?.desc || ''))) return '';
    const opts = _slotLevels.filter(l => l >= s.level);
    const all = s.pact ? opts : [...new Set([s.level, ...opts])];
    if (all.length < 2 || !all.some(l => l > s.level)) return '';
    const cur = _qp.up[s.key] && all.includes(_qp.up[s.key]) ? _qp.up[s.key] : dflt(s);
    return `<select class="qp-upsel" title="Cast with a higher-level slot" onclick="event.stopPropagation()" onchange="qpUpcast('${_qpE(s.key)}','${bucket}',this.value)">${all.map(l => `<option value="${l}" ${l === cur ? 'selected' : ''}>${l === s.level ? 'level ' + l : 'cast at ' + l}</option>`).join('')}</select>`;
  };
  const upBox = (s, bucket) => {
    if (_qpTextMode() === 'full') {   // full text: the chosen level's numbers are worked into the text itself
      const cur = (_qp.up[s.key] > s.level) ? _qp.up[s.key] : dflt(s);
      return `<div class="qp-full" id="qp-full-${bucket}-${_qpE(s.key)}" data-key="${_qpE(s.key)}" data-lvl="${cur}"></div><div class="qp-upbox" id="qp-up-${bucket}-${_qpE(s.key)}" style="display:none"></div>`;
    }
    const _u = (_qp.up[s.key] > s.level) ? _qp.up[s.key] : (s.pact || 0);
    const h = _u > s.level ? _qpUpcastHtml(s.key, _u) : ''; return `<div class="qp-upbox" id="qp-up-${bucket}-${_qpE(s.key)}" style="${h ? '' : 'display:none'}">${h}</div>`; };
  const mathLine = (s, bucket) => { const cur = (_qp.up[s.key] > s.level) ? _qp.up[s.key] : dflt(s); const h = (s.stored || s.scroll) ? '' : _qpSpellMathHtml(s.key, cur);
    return `<span class="qp-sm" id="qp-sm-${bucket}-${_qpE(s.key)}" style="${h ? '' : 'display:none'}">${h}</span>${h ? '<span class="qp-sep"> \u2014 </span>' : ''}`; };
  const spellLine = (s, bucket) => item(`${_qpSpellName(s)} <span class="qp-dim">${s.level ? 'level ' + s.level + (s.pact ? ` \u00b7 cast at ${s.pact} (Pact Magic)` : s.upcast ? ' version' : '') : 'cantrip'}${s.conc ? ' \u00b7 Concentration' : ''}${s.ritualOnly ? ' \u00b7 Ritual' : ''}${s.source ? ' \u00b7 ' + _qpE(s.source) : ''}</span>${upSelect(s, bucket)}`,
    mathLine(s, bucket) + `<span class="qp-sum"${_qpTextMode() === 'full' ? ' style="display:none"' : ''}>${_qpE(s.desc)}</span>`, ((s.stored || s.scroll) && window._previewMode) ? '' : s.scroll ? `<button class="tbtn qp-stored-cast" style="min-height:28px;margin-left:6px" title="Use up the scroll and cast its spell" onclick="readSpellScroll('${_qpE(s.scroll.uid)}')">Read</button>` : s.stored ? `<button class="tbtn qp-stored-cast" style="min-height:28px;margin-left:6px" ${s.stored.canCast ? '' : 'disabled title="Requires attunement"'} onclick="castStoredSpell('${_qpE(s.stored.uid)}','${_qpE(s.stored.id)}')">Cast</button>` : s.res ? pips(s.res) : s.level === 0 ? '<span class="qp-dim">at will</span>' : '');
  const _slotLeft = (() => { const m = {}; try { const ss = computeSpellSlotsForChar(currentChar); (ss.levels || []).forEach(x => { if (x.max > 0) m[x.level] = `${x.max - (x.used || 0)}/${x.max} slots left`; }); } catch (e) {} return m; })();
  const spellSection = bucket => {
    const list = Q.spells.filter(s => s.bucket === bucket).sort((a, b) => a.level - b.level || String(a.name).localeCompare(String(b.name)));
    if (!list.length) return '';
    // save DC / attack bonus: one line if every spell here uses the same numbers, else one per source
    const groups = {};
    list.forEach(s => { if (!s.stat || (s.stat.dc == null && s.stat.atk == null)) return; const k = `${s.stat.dc}|${s.stat.atk}|${s.stat.ab}`; (groups[k] = groups[k] || { st: s.stat, who: new Set() }).who.add(s.stat.who || s.source || 'Spells'); });
    const gl = Object.values(groups);
    const fmt = g => `${g.st.dc != null ? `save DC <b>${g.st.dc}</b>` : ''}${g.st.dc != null && g.st.atk != null ? ' \u00b7 ' : ''}${g.st.atk != null ? `<b>${_qpSign(g.st.atk)}</b> to hit` : ''}${g.st.ab ? ` <span class="qp-dim">(${g.st.ab.toUpperCase()})</span>` : ''}`;
    const statLine = !gl.length ? '' : `<div class="qp-spstat">${gl.length === 1 ? `<span class="qp-chip prof">Spell ${fmt(gl[0])}</span>` : gl.map(g => `<span class="qp-chip prof">${_qpE([...g.who].join(', '))}: ${fmt(g)}</span>`).join(' ')}</div>`;
    const open = (bucket in _qp.spOpen) ? _qp.spOpen[bucket] : list.length <= 6;
    const _tm = _qpTextMode();
    const modeLine = `<div class="qp-spmode">Spell text: <span class="${_tm === 'full' ? 'on' : ''}" onclick="qpSpellTextMode('full')">Full</span><span class="${_tm === 'short' ? 'on' : ''}" onclick="qpSpellTextMode('short')">Short</span></div>`;
    let h = `<details class="qp-spellsec" ${open ? 'open' : ''} ontoggle="qpSpellsOpen('${bucket}', this.open)"><summary class="qp-spsub">Spells (${list.length}) <span class="qp-dim qp-when-open">\u00b7 tap here to fold \u00b7 tap a name for the spell card</span><span class="qp-dim qp-when-shut">\u00b7 tap to show them</span></summary>${statLine}${modeLine}`, lv = null;
    list.forEach(s => { if (s.level !== lv) { lv = s.level; h += `<div class="qp-lvl qp-lvl-${Math.min(lv, 9)}"><span class="qp-lvl-n">${lv === 0 ? 'Cantrips' : 'Level ' + lv}</span><span class="qp-lvl-s">${lv === 0 ? 'at will' : (_slotLeft[lv] || '')}</span></div>`; } h += spellLine(s, bucket).replace(/<\/div>$/, upBox(s, bucket) + '</div>'); });
    return h + '</details>';
  };

  // 5. actions
  const sa = _qpSA(Q);
  // what the character's own (attuned) items say about Sneak Attack
  const saItems = Q.sneakDice ? _qpItemSentences(/Sneak Attack/i) : [];
  const saTwice = saItems.some(x => /Sneak Attack damage twice/i.test(x.text) && /halved/i.test(x.text));
  const wRows = Q.weapons.map((w, i) => `<tr>
      <td><b class="qp-feat" onclick="openWeaponDetail(${w.idx})">${_qpE(w.name)}</b><div class="qp-dim">${_qpE(w.range)}${w.mastery ? ` \u00b7 <span class="qp-feat" onclick="openWeaponMasteryInfoModal('${_qpE(String(w.phbName).replace(/'/g, "\\'"))}')">${_qpE(w.mastery.charAt(0).toUpperCase() + w.mastery.slice(1))}</span>` : ''}</div></td>
      <td data-label="To hit"><span class="qp-num">${w.dc ? 'DC ' + w.dc : _qpSign(w.hit)}</span></td>
      <td data-label="Damage"><span class="qp-num">${_qpE(_qpFormula(w, Q, false))}</span><div class="qp-dim">${_qpE(w.type)}</div></td>
      <td data-label="Crit"><span class="qp-num qp-critlink">${w.dc ? '-' : _qpE(_qpFormula(w, Q, true))}</span></td>
    </tr>`).join('');
  const critPct = Q.elvenAcc ? 1 - Math.pow((Q.critMin - 1) / 20, 3) : 1 - Math.pow((Q.critMin - 1) / 20, 2);
  const lightsAll = Q.weapons.filter(w => w.light);
  const nickOK = lightsAll.length >= 2 && Q.weapons.some(w => w.mastery === 'nick' && w.light);
  const attackCard = card('Action', 'one each turn', `
    ${item('Attack', `${Q.weapons.length ? '' : 'You have no weapons equipped - an Unarmed Strike still works. '}Make <b>${Q.attacksPer === 1 ? 'one attack' : ['', '', 'two attacks', 'three attacks', 'four attacks'][Q.attacksPer] || Q.attacksPer + ' attacks'}</b>${Q.attacksPer > 1 ? (Q.pactOnlyExtra ? ' (Thirsting Blade: only when you attack with your pact weapon)' : ' (Extra Attack)') : ''} with ${Q.weapons.length ? (Q.attacksPer > 1 ? 'the weapons below' : 'a weapon below') : 'it'}${nickOK ? ', plus a free extra attack if you use the Nick trick (see Bonus Actions)' : ''}. Roll a d20 and add the to-hit number; if it equals or beats the target's AC, you hit.
      ${Q.critMin < 20 ? `<br>You score a <b>critical hit</b> on a d20 roll of <b>${Q.critMin} or 20</b> (Improved Critical).${Q.champion ? ' <b>Remarkable Athlete:</b> immediately after you score a Critical Hit, you can move up to half your Speed without provoking Opportunity Attacks.' : ''}` : ''}
      ${Q.elvenAcc ? `<br>With <b>Advantage</b> you roll two d20s; thanks to <b>Elven Accuracy</b> you can reroll one of them once (reroll the lower one if neither is a crit). That's about a <b>${Math.round(critPct * 100)}%</b> crit chance per attack.` : ''}`)}
    <div class="qp-calc">
      ${Q.sneakDice ? `<label class="qp-dim"><input type="checkbox" ${_qp.sneak ? 'checked' : ''} onchange="qpSetSneak(this.checked)"> include Sneak Attack (${sa}d6)</label>
        ${Q.rogue >= 5 && _qp.sneak ? `<span class="qp-dim"> \u00b7 Cunning Strike dice spent: <button class="qp-mini" onclick="qpSetCunning(${_qp.cunning - 1})">-</button> ${_qp.cunning} <button class="qp-mini" onclick="qpSetCunning(${_qp.cunning + 1})">+</button></span>` : ''}` : ''}
      ${Q.weapons.length ? `<table class="qp-table"><tr><th>Weapon</th><th>To hit</th><th>Damage</th><th>Crit${Q.piercer ? ' (incl. Piercer)' : ''}</th></tr>${wRows}</table>` : ''}
      <div class="qp-dim" style="margin-top:4px">Crit: roll the damage dice twice (shown) and add your modifier once.${Q.piercer ? ' Piercer: once per turn you can reroll one piercing damage die; on a crit you roll one extra weapon die (included above).' : ''}</div>
      <div class="qp-result"><b>Add it up:</b>
        <select id="qp-add-w" class="info-input" style="width:auto;display:inline-block" onchange="qpAddUp()">${Q.weapons.map((w, i) => `<option value="${i}">${_qpE(w.name)}</option>`).join('')}</select>
        <label class="qp-dim"><input type="checkbox" id="qp-add-crit" onchange="qpAddUp()"> crit</label>
        <input id="qp-add-dice" type="number" min="0" class="info-input" placeholder="dice total" style="width:90px;display:inline-block" oninput="qpAddUp()">
        <div id="qp-add-out" class="qp-dim" style="margin-top:6px">Pick the weapon, tick crit if it was one, and type what your damage dice add up to.</div></div>
    </div>
    ${Q.sneakDice ? item(`Sneak Attack <span class="qp-badge">${Q.sneakDice}d6</span>`, `Once per turn, add <b>${Q.sneakDice}d6</b> damage when you hit with a <b>Finesse or ranged</b> weapon, if <b>either</b> you have Advantage on the attack, <b>or</b> an ally is within 5 feet of the target (and you don't have Disadvantage)${Q.swash ? ', <b>or</b> (Rakish Audacity) you are within 5 feet of it and no other creatures are within 5 feet of you (and you don\'t have Disadvantage)' : ''}${Q.swash >= 17 ? '. <b>Master Duelist:</b> right after you use Sneak Attack, make another attack against the same target, if you are within 5 feet of it and no other creatures are within 5 feet of you' : ''}. "Once per turn" counts other creatures' turns too, so a hit with a Reaction can also Sneak Attack.${saItems.map(x => `<div class="qp-itemnote"> <b class="qp-feat" onclick="openMagicItemDetailModal(currentChar.magicItems[${x.idx}])">${_qpE(x.name)}:</b> ${_qpE(x.text)}</div>`).join('')}`).replace(/<\/div>$/, (saTwice ? `<div class="qp-result" style="margin-top:6px"><b>Second Sneak Attack this turn (halved):</b>
        <label class="qp-dim"><input type="checkbox" id="qp-half-crit" onchange="qpHalfSneak()"> crit</label>
        <input id="qp-half-dice" type="number" min="0" class="info-input" placeholder="${sa}d6 total" style="width:100px;display:inline-block" oninput="qpHalfSneak()">
        <div id="qp-half-out" class="qp-dim" style="margin-top:6px">Roll <b>${sa}d6</b> for the second target and type the total.</div></div>` : '') + '</div>') : ''}
    ${Q.rogue >= 5 ? item('Cunning Strike', `When you deal Sneak Attack damage you can give up Sneak Attack dice (before rolling) for an extra effect. Save DC <b>${Q.cunningDC}</b>.
      <ul class="qp-ul"><li><b>Poison</b> (1d6): Constitution save or Poisoned for 1 minute.</li><li><b>Trip</b> (1d6): a Large or smaller target makes a Dexterity save or falls Prone.</li><li><b>Withdraw</b> (1d6): right after the attack, move up to half your Speed without provoking Opportunity Attacks.</li>
      ${Q.swash >= 9 ? `<li><b>Goad</b> (1d6, Panache): Wisdom save, or until the end of its next turn it has Disadvantage on attack rolls against targets other than you and can't make Opportunity Attacks against targets other than you.</li><li><b>Awe</b> (3d6, Panache): each creature of your choice within 30 feet of you makes a Wisdom save or has the Charmed condition until the end of your next turn.</li>` : ''}
      ${Q.swash >= 13 ? `<li><b>Invigorate</b> (2d6, Dashing Strikes): a creature you can see within 30 feet; until the end of its next turn, it can roll 1d6 and add it to each attack roll or saving throw it makes.</li><li><b>Parrying Stance</b> (2d6, Dashing Strikes): roll 1d6; until the start of your next turn, add it to your AC.</li>` : ''}
      ${Q.strikeFear ? `<li><b>Terrify</b> (1d6): Wisdom save or Frightened for 1 minute, and <b>you have Advantage on attacks against it</b> - free Advantage for your crits. It repeats the save at the end of each of its turns.</li>` : ''}</ul>`) : ''}
    ${extra.hit.length ? `<div class="qp-sub">When you attack</div>${extraItems('hit')}` : ''}
    ${extra.cast.length ? `<div class="qp-sub">When you cast a spell</div>${extraItems('cast')}` : ''}
    ${Q.res.action_surge ? item('Action Surge', 'Once on your turn, take one extra action (not a Magic action) - for example a second Attack action.', pips(Q.res.action_surge)) : ''}
    ${extraItems('action')}
    <div class="qp-other"><b>Other actions anyone can take:</b> Dash (move again), Disengage (move without Opportunity Attacks), Dodge (attacks against you have Disadvantage), Help, Hide, Influence, Search, Study, Utilize, Ready.</div>
    ${spellSection('action')}`);

  // magic items: every one the character carries, with its full text
  const _its = _qpActiveItems();
  const itemLine = ({ it, idx, on }) => {
    const meta = [it.rarity, it.type, it.attunement ? (it.attuned ? 'attuned' : 'not attuned') : '', it.equipped ? 'equipped' : ''].filter(Boolean).join(' \u00b7 ');
    const fx = it.effects || {}; const tags = [];
    if (fx.weaponBonus) tags.push(`+${fx.weaponBonus === 'variable' ? (it.magicBonus || 0) : fx.weaponBonus} ${it.isArmour ? 'armour' : 'weapon'}`);
    if (fx.skillAdvantage) tags.push(`Adv. on ${fx.skillAdvantage}`);
    (it.grantedSpells || []).filter(g => g.grantType !== 'spellbook').forEach(g => tags.push('casts ' + g.spellName));
    let body = ''; try { body = typeof renderItemMarkdown === 'function' ? renderItemMarkdown(_qpItemDesc(it)) : _qpE(_qpItemDesc(it)); if (typeof linkifyGlossaryTerms === 'function') body = linkifyGlossaryTerms(body, _qpItemName(it)); } catch (e) { body = _qpE(_qpItemDesc(it)); }
    return `<div class="qp-item${on ? '' : ' qp-off'}"><div class="qp-name"><span class="qp-feat" onclick="openMagicItemDetailModal(currentChar.magicItems[${idx}])">${_qpE(_qpItemName(it))}</span> <span class="qp-dim">${_qpE(meta)}</span>${tags.map(t => `<span class="qp-badge">${_qpE(t)}</span>`).join('')}</div>
      ${on ? `<div class="qp-itemtext">${body || '<span class="qp-dim">No description.</span>'}</div>` : `<div class="qp-dim">Needs attunement - it does nothing for you until you attune to it.</div>`}</div>`;
  };
  const itemsCard = !_its.length ? '' : card('Magic Items', `${_its.filter(x => x.on).length} active`, _its.filter(x => x.on).map(itemLine).join('') + _its.filter(x => !x.on).map(itemLine).join(''));

  // 6. bonus actions
  const lights = Q.weapons.filter((w, i, a) => w.light && a.findIndex(x => x.light && (x.key || x.name) === (w.key || w.name)) === i);
  const nick = Q.weapons.find(w => w.mastery === 'nick' && w.light);
  const bonusCard = card('Bonus Action', 'one each turn', `
    ${Q.rogue >= 2 ? item('Cunning Action', 'Take the <b>Dash</b>, <b>Disengage</b> or <b>Hide</b> action as a Bonus Action.') : ''}
    ${Q.rogue >= 3 ? item('Steady Aim', 'Give yourself <b>Advantage on your next attack</b> this turn. Only if you haven\'t moved this turn, and your Speed becomes 0 until the end of the turn.' + (Q.elvenAcc ? ' Best friend of Elven Accuracy.' : '')) : ''}
    ${lights.length >= 2 ? item('Off-hand attack (two Light weapons)', `After attacking with a Light weapon, attack with a different Light weapon in your other hand (${lights.map(w => _qpE(w.name)).join(', ')}).${Q.twf ? ' Two-Weapon Fighting: add your +' + (lights[0]?.mod ?? 0) + ' to its damage like a normal attack.' : ' It doesn\'t add your ability modifier to damage.'}
      ${nick ? `<br><b>Nick trick:</b> if one of the two is your <b>${_qpE(nick.name)}</b> (Nick), this extra attack becomes part of your Attack <b>action</b> instead - keeping your Bonus Action free${Q.rogue >= 3 ? ' for Steady Aim' : ''}. Once per turn.` : ''}
      ${Q.rogue ? 'Sneak Attack still only once per turn.' : ''}`) : ''}
    ${Q.res.second_wind ? item('Second Wind', `Roll <b>1d10 + ${Q.fighter}</b> and regain that many Hit Points (enter it in the Hit Points box and press Heal). You get one use back on a Short Rest and all of them on a Long Rest.`, pips(Q.res.second_wind)) : ''}
    ${extraItems('bonus')}
    ${spellSection('bonus')}`);

  // 7. reactions
  const bt = Q.res.scfeat_rogue_scion_of_the_three_bloodthirst;
  const reactCard = card('Reaction', 'one each round', `
    ${item('Opportunity Attack', 'When an enemy you can see leaves your reach, make one melee attack against it.' + (Q.rogue ? ' A hit can include Sneak Attack if you haven\'t used it this turn.' : ''))}
    ${bt ? item('Bloodthirst', 'When an enemy you can see within 30 feet takes damage and becomes <b>Bloodied</b> (at or below half its HP) without dying, teleport next to it and make <b>one melee attack</b> - another chance for Sneak Attack and a crit.', pips(bt)) : ''}
    ${Q.rogue >= 5 ? item('Uncanny Dodge', 'When an attacker you can see hits you, halve the attack\'s damage against you.') : ''}
    ${extraItems('reaction')}
    ${spellSection('reaction')}`);
  const longer = Q.spells.filter(s => s.bucket === 'longer');
  // every tracker in one place (the same counters the Resources panel and the cards above use)
  const resRows = (window._pdfResourceRows || []).filter(r => r && r.max > 0 && r.type !== 'display' && r.type !== 'modal-button');
  const resCard = resRows.length ? card('Resources', 'tap a dot to use one', resRows.map(r => item(_qpE(r.name), '', pips(r))).join('')) : '';

  body.innerHTML = `
    <div class="qp-top"><div class="qp-whobox">${(c.tokenUrl || '').trim() ? `<div class="qp-token" style="background-image:url('${_qpE(String(c.tokenUrl).trim().replace(/'/g, '%27'))}')" role="img" aria-label="${_qpE(c.charName || '')}"></div>` : ''}<div><div class="qp-who">${_qpE(c.charName || '')}</div><div class="qp-dim">${_qpE((c.classes || []).map(x => `${x.class.charAt(0).toUpperCase() + x.class.slice(1)} ${x.levels?.length || 0}${x.subclass ? ' (' + x.subclass + ')' : ''}`).join(' / '))}${_qpRaceLink(c)}</div></div>
      </div><div class="qp-restbox"><div class="qp-rest">
        <button class="tbtn" style="border-color:var(--action-short-rest);color:var(--action-short-rest)" onclick="qpRest('short')" ${window._previewMode ? 'disabled' : ''}>☽ Short Rest</button>
        <button class="tbtn" style="border-color:var(--action-long-rest);color:var(--action-long-rest)" onclick="qpRest('long')" ${window._previewMode ? 'disabled' : ''}>★ Long Rest</button>
        <button class="tbtn" style="border-color:var(--action-dusk);color:var(--action-dusk)" onclick="qpRest('dusk')" title="Restore Dusk-recovery resources" ${window._previewMode ? 'disabled' : ''}>Dusk</button>
        <button class="tbtn" style="border-color:var(--action-dawn);color:var(--action-dawn)" onclick="qpRest('dawn')" title="Restore Dawn-recovery resources" ${window._previewMode ? 'disabled' : ''}>Dawn</button>
      </div><div class="qp-dim">The full sheet is still on the other tabs.</div></div></div>
    <nav class="qp-bar" aria-label="Quick Play sections">
      <a href="#" onclick="return qpJump('hit-points')" class="qp-bar-hp">HP <b>${c.hp_current ?? 0}</b>/${c.hp_max}${c.hp_temp ? ` <span class="qp-temp">+${c.hp_temp}</span>` : ''}</a>
      <span class="qp-bar-ac">AC <b>${calcACBreakdown().total}</b></span>
      ${slotRows.length ? `<a href="#" onclick="return qpJump('spell-slots')">Slots</a>` : ''}
      ${resRows.length ? `<a href="#" onclick="return qpJump('resources')">Resources</a>` : ''}
      ${stored ? `<a href="#" onclick="return qpJump('stored-dice')">Dice</a>` : ''}
      <a href="#" onclick="return qpJump('action')">Action</a>
      <a href="#" onclick="return qpJump('bonus-action')">Bonus</a>
      <a href="#" onclick="return qpJump('reaction')">Reaction</a>
      ${(currentChar.magicItems || []).length ? `<a href="#" onclick="return qpJump('magic-items')">Items</a>` : ''}
      <a href="#" onclick="return qpJump('saving-throws')">Saves</a>
      <a href="#" onclick="return qpJump('ability-checks')">Checks</a>
    </nav>
    <div class="qp-cols"><div class="qp-side">
    <div class="qp-grid3">
      ${card('Hit Points', '', hp)}
      ${card('Movement & AC', '', move)}
      ${card('Saving Throws', '', `<div class="qp-chips">${saves}</div>${saveNotes.map(n => `<div class="qp-note">${n}</div>`).join('')}`)}
    </div>
    ${slotRows.length ? card('Spell Slots', 'tap a dot to use one', `${casterLine}<div class="qp-slotgrid">${slotRows.join('')}</div>`) : ''}
    ${resCard}
    ${stored ? card('Stored dice', '', stored) : ''}
    ${card('Ability Checks', '\u2605 = Expertise', `${checks}${checkNotes.map(n => `<div class="qp-note">${n}</div>`).join('')}`)}
    </div><div class="qp-main"><div class="qp-mainA">
    ${attackCard}
    </div><div class="qp-mainB">
    <div class="qp-grid2">${bonusCard}${reactCard}</div>
    ${itemsCard}
    ${extra.other.length || heroic ? card('Other limited abilities', '', (heroic ? item('Heroic Inspiration', 'Reroll a d20 right after rolling it.', pips(heroic)) : '') + extraItems('other')) : ''}
    ${longer.length ? card('Takes longer', 'more than one action, or ritual only', spellSection('longer')) : ''}
    </div></div></div>`;

  qpPinBar();

  // feature / item / trait names open their modal, like on the other tabs;
  // anything else that's a rules term (Opportunity Attack, Heroic
  // Inspiration...) links to the glossary instead
  body.querySelectorAll('.qp-item > .qp-name').forEach(n => {
    if (n.querySelector('.qp-spell, .qp-feat')) return;
    const t = n.firstChild; if (!t || t.nodeType !== 3) return;
    const label = t.textContent.trim(); if (!label) return;
    const target = _qpFeatureTarget(label);
    if (target) {
      const s = document.createElement('span'); s.className = 'qp-feat'; s.setAttribute('onclick', target); s.textContent = t.textContent;
      n.replaceChild(s, t);
    } else if (typeof linkifyGlossaryTerms === 'function') {
      const s = document.createElement('span'); s.innerHTML = linkifyGlossaryTerms(_qpE(t.textContent), ''); n.replaceChild(s, t);
    }
  });

  try { qpFillFull(body); } catch (e) {}
  // the same automatic rule / condition / spell links as the rest of the sheet
  if (typeof linkifyGlossaryTerms === 'function') {
    body.querySelectorAll('.qp-text, .qp-note, .qp-other, .qp-always').forEach(el => {
      const own = el.closest('.qp-item')?.querySelector('.qp-name')?.firstChild?.textContent?.trim() || '';
      try { el.innerHTML = linkifyGlossaryTerms(el.innerHTML, own); } catch (e) {}
    });
  }
}
// What a feature-like name should open, using the same modals as the rest
// of the sheet: class & subclass features, feats, magic items, species.
// Returns the onclick code, or null if nothing matches.
function _qpFeatureTarget(name) {
  const c = currentChar; if (!c || !name) return null;
  const js = v => String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const lc = s => String(s || '').toLowerCase().trim();
  const full = lc(name), base = lc(String(name).replace(/\s*\(.*\)\s*$/, ''));
  const ALIAS = { 'terrify': 'strike fear', 'focus points': "monk's focus", 'sorcery points': 'font of magic', 'superiority dice': 'combat superiority', 'psionic energy dice': 'psionic power' };
  if (/^off-hand attack/.test(full)) return Q_TWF() ? `openFeatInfoModal('Two-Weapon Fighting')` : `qpOpenRule('light')`;
  if (full === 'attack') return `qpOpenRule('attack')`;
  if (full === 'opportunity attack') return `qpOpenRule('opportunity')`;
  const want = [full, base, ALIAS[base]].filter(Boolean);
  for (const e of (c.classes || [])) {
    const ck = lc(e.class), cd = (typeof PHB_CLASSES !== 'undefined') ? PHB_CLASSES[ck] : null;
    const subKey = Object.keys(typeof PHB_SUBCLASSES !== 'undefined' ? PHB_SUBCLASSES : {}).find(k => k.startsWith(ck + '/') && lc(PHB_SUBCLASSES[k].name) === lc(e.subclass)) || null;
    const sd = subKey ? PHB_SUBCLASSES[subKey] : null;
    const hit = [...(cd?.features || []), ...(sd?.features || [])].find(f => want.includes(lc(f.name)));
    if (hit) return `openClassFeatureInfoModal('${js(ck)}','${js(hit.name)}',${subKey ? `'${js(subKey)}'` : 'null'})`;
  }
  if (typeof findFeatCatalogEntry === 'function') { const f = findFeatCatalogEntry(name) || findFeatCatalogEntry(String(name).replace(/\s*\(.*\)\s*$/, '')); if (f) return `openFeatInfoModal('${js(f.name || name)}')`; }
  const mi = (c.magicItems || []).findIndex(m => want.includes(lc(m.customName)) || want.includes(lc(m.name)) || (base.length > 5 && (lc(m.customName || m.name).includes(base))));
  if (mi >= 0) return `openMagicItemDetailModal(currentChar.magicItems[${mi}])`;
  const race = (typeof getRaceData === 'function') ? getRaceData(c.race) : null;
  const traits = [...(race?.features || []), ...(race?.subraces?.[c.subrace]?.features || [])];
  if (traits.some(t => want.includes(lc(t.name || t)))) return `openRaceInfoModal('${js(c.race)}')`;
  // a chosen Eldritch Invocation
  if (typeof PHB_INVOCATIONS !== 'undefined' && PHB_INVOCATIONS.some(i => lc(i.clean) === base)) return `openInvocationInfoModal('${js(String(name).replace(/\s*\(.*\)\s*$/, ''))}')`;
  // a chosen Psionic Discipline: the Psionic Discipline Options feature
  if ((c.class_choices?.psionic_disciplines || []).some(d => lc(d) === base)) return _qpFeatureTarget('Psionic Discipline Options');
  // one part of a feature ("Monk's Focus: Flurry of Blows", "War Caster: Reactive Spell"): the feature itself
  if (/:/.test(name)) return _qpFeatureTarget(String(name).split(':')[0]);
  return null;
}
window._qpFeatureTarget = _qpFeatureTarget;
function Q_TWF() { return !!window._qpData?.twf; }

// Core rules that have no entry of their own anywhere else on the sheet,
// shown in the same info pop-up the sheet uses for features (SRD 5.2 rules,
// in plain words).
const QP_RULES = {
  attack: ['Attack (action)', 'When you take the Attack action, you make one attack roll with a weapon or an Unarmed Strike. Features like Extra Attack let you make more than one attack with the same action. You can move between those attacks.<br><br><b>Equipping and unequipping:</b> you can draw or stow one weapon as part of each attack you make with this action.'],
  opportunity: ['Opportunity Attack', 'You can make an Opportunity Attack when a creature you can see leaves your reach using its action, Bonus Action, Reaction or movement. It takes your Reaction: make one melee attack with a weapon or an Unarmed Strike against the provoking creature, right before it leaves your reach.<br><br>A creature doesn\'t provoke one if it Disengages, or if it\'s moved without using its own movement, action or Reaction (for example by being pushed, or by teleporting).'],
  light: ['Light weapons (two-weapon attacks)', 'When you take the Attack action on your turn and attack with a Light weapon, you can make one extra attack as a Bonus Action later on the same turn. That extra attack must be made with a different Light weapon, and you don\'t add your ability modifier to its damage unless the modifier is negative.'],
};
function qpOpenRule(k) {
  const r = QP_RULES[k]; if (!r) return;
  const t = document.getElementById('feat-info-title'), b = document.getElementById('feat-info-body');
  if (t) t.textContent = r[0];
  if (b) b.innerHTML = `<div style="font-family:var(--font-body);font-size:13px;line-height:1.6">${typeof linkifyGlossaryTerms === 'function' ? linkifyGlossaryTerms(r[1], r[0]) : r[1]}</div>`;
  openModal('feat-info-modal');
}
window.qpOpenRule = qpOpenRule;

// spell names open the spell's own card, like everywhere else
function _qpSpellName(s) {
  const js = v => _qpE(String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));   // JS-escape, then HTML-escape
  return `<span class="qp-spell" onclick="openSpellDetailModal('${js(s.key)}','${js(s.name)}')">${_qpE(s.name)}</span>`;
}
window.renderQuickPlay = renderQuickPlay;
// The scrolling area has padding at the top, and a sticky element sticks
// below that padding - leaving a strip where cards show through above the
// bar. Offset the bar by the padding so it sits flush against the top edge.
function qpPinBar() {
  const bar = document.querySelector('#qp-body .qp-bar'); if (!bar) return;
  let sc = bar.parentElement;
  while (sc && sc !== document.body && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  const pad = sc && sc !== document.body ? parseFloat(getComputedStyle(sc).paddingTop) || 0 : 0;
  bar.style.top = (-pad) + 'px';
  // wide layout: the stats column sticks just under the bar and scrolls by itself if it is taller than the window
  const side = document.querySelector('#qp-body .qp-side');
  if (side) { const h = bar.offsetHeight || 46; side.style.top = (h + 8 - pad) + 'px'; const room = (sc && sc !== document.body ? sc.clientHeight : window.innerHeight / (window.sheetZoom ? sheetZoom() : 1)) - h - 20; side.style.maxHeight = Math.max(240, room) + 'px'; }
}
window.qpPinBar = qpPinBar;
window.addEventListener('resize', () => { try { qpPinBar(); } catch (e) {} });
function qpJump(id) {
  const el = document.getElementById('qp-c-' + id); if (!el) return false;
  if (el.classList.contains('qp-shut')) qpToggleCard(id, false);      // jumping to a folded card opens it
  const bar = document.querySelector('#qp-body .qp-bar');
  let sc = el.parentElement;                                  // nearest scrolling container
  while (sc && sc !== document.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
  if (!sc || sc === document.body) sc = document.scrollingElement;
  const off = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - (bar ? bar.offsetHeight + 6 : 0);
  sc.scrollTo({ top: off, behavior: 'smooth' });
  return false;
}
window.qpJump = qpJump;

(function () {
  const css = document.createElement('style');
  css.textContent = `
  .qp-bar{position:sticky;top:0;z-index:20;box-shadow:0 6px 10px -8px rgba(0,0,0,.6);display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none;
    background:var(--bg);border-bottom:1px solid var(--border);padding:8px 2px;margin:-4px 0 0}
  .qp-bar::-webkit-scrollbar{display:none}
  .qp-bar a,.qp-bar span{flex-shrink:0;white-space:nowrap;padding:6px 10px;border-radius:14px;background:var(--bg3);color:var(--text2);font-size:12px;text-decoration:none}
  .qp-bar a:active{background:var(--accent);color:var(--bg)}
  .qp-bar-hp,.qp-bar-ac{color:var(--text)!important;border:1px solid var(--accent)}
  #qp-body{font-family:var(--font-ui);font-size:13px;color:var(--text);max-width:none;margin:0 auto;display:flex;flex-direction:column;gap:12px}
  /* One column, top to bottom, at every window width. The wrappers stay
     invisible to layout so the cards stack in their original order. */
  .qp-cols,.qp-side,.qp-main,.qp-mainA,.qp-mainB{display:contents}
  .qp-restbox{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
  .qp-rest{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
  .qp-rest .tbtn{min-height:32px;padding:4px 10px;font-size:11px}
  @container sheet (max-width:600px){ .qp-restbox{align-items:stretch;width:100%} .qp-rest{justify-content:stretch} .qp-rest .tbtn{flex:1 1 40%} }
  .qp-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap}
  .qp-who{font-family:var(--font-title);font-size:22px;font-weight:700}
  .qp-whobox{display:flex;align-items:center;gap:14px}
  .qp-token{width:112px;height:112px;border-radius:50%;border:3px solid var(--accent);box-shadow:0 0 0 3px var(--bg2),0 0 0 4px var(--border);background-color:var(--bg3);background-size:cover;background-position:center;flex-shrink:0}
  @container sheet (max-width:520px) {.qp-token{width:84px;height:84px}}
  .qp-grid3{display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:12px}.qp-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  @container sheet (max-width:820px) {.qp-grid3,.qp-grid2{grid-template-columns:1fr}}

  .qp-card{border:1px solid var(--border);border-radius:var(--radius,8px);background:var(--bg2);padding:12px 14px}
  .qp-h{font-family:var(--font-label);font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:8px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}
  .qp-hs{font-size:10px;color:var(--text3);letter-spacing:.05em}
  .qp-dim{color:var(--text3);font-size:11px}
  .qp-big{font-family:var(--font-title);font-size:26px;font-weight:700;line-height:1.1}
  .qp-hp{margin-bottom:8px}.qp-temp{color:var(--blue,#6af);font-weight:700}
  .qp-hprow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .qp-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .qp-stat{background:var(--bg3);border:none;border-radius:var(--radius,8px);padding:8px;text-align:center;color:var(--text);font:inherit}
  .qp-click{cursor:pointer}.qp-sl{font-family:var(--font-label);font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3)}
  .qp-chips{display:flex;flex-wrap:wrap;gap:5px}
  .qp-chip{padding:3px 9px;border-radius:12px;background:var(--bg3);border:1px solid transparent;color:var(--text2);font-size:12px}
  .qp-chip.prof{color:var(--text);border-color:var(--accent)}
  .qp-ab{font-weight:700;color:var(--text);min-width:120px;text-align:left}
  .qp-checkrow{display:flex;flex-wrap:wrap;gap:5px;padding:4px 0;border-bottom:1px solid var(--border)}.qp-checkrow:last-of-type{border-bottom:none}
  .qp-note{font-size:12px;color:var(--text2);margin-top:6px;line-height:1.45}
  .qp-item{padding:8px 0;border-bottom:1px solid var(--border)}.qp-item:last-child{border-bottom:none}
  .qp-name{font-weight:700;font-size:14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .qp-text{color:var(--text2);line-height:1.5;margin-top:3px}
  .qp-badge{background:var(--accent);color:var(--bg);border-radius:10px;padding:1px 8px;font-size:12px}
  .qp-ul{margin:4px 0 0 18px;padding:0}.qp-ul li{margin:2px 0}
  .qp-calc{background:var(--bg3);border-radius:var(--radius,8px);padding:10px;margin:6px 0 4px}
  .qp-table{width:100%;border-collapse:collapse;margin-top:6px}.qp-table th{font-family:var(--font-label);font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);text-align:left;padding:4px}
  .qp-table td{padding:6px 4px;border-top:1px solid var(--border);vertical-align:top}
  .qp-num{font-weight:700;color:var(--text)}
  .qp-critlink{color:var(--gold,#e6b84d)}
  .qp-result{margin-top:8px;padding:8px;border:1px dashed var(--border);border-radius:6px;min-height:20px}
  .qp-crit{color:var(--gold,#e6b84d)}
  .qp-mini{background:var(--bg3);border:1px solid var(--border);color:var(--text);border-radius:4px;padding:0 6px;cursor:pointer;font:inherit;font-size:11px}
  .qp-slotgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));column-gap:24px}
  .qp-spellsec{margin-top:10px;padding-top:4px;border-top:2px solid var(--border)}
  .qp-lvl{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-family:var(--font-label);letter-spacing:.08em;text-transform:uppercase;color:var(--accent);margin:18px -14px 6px;padding:8px 14px;background:var(--bg3);border-left:5px solid var(--accent);border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
  .qp-spstat + .qp-lvl, summary + .qp-lvl{margin-top:8px}
  .qp-h{cursor:pointer;user-select:none}
  .qp-ht::before{content:'\\25BE';display:inline-block;width:1.1em;transition:transform .15s}
  .qp-card.qp-shut .qp-ht::before{transform:rotate(-90deg)}
  .qp-card.qp-shut > .qp-cb{display:none}.qp-card.qp-shut > .qp-h{margin-bottom:0}
  .qp-lvl-n{font-size:13px;font-weight:700}.qp-lvl-s{font-size:10px;color:var(--text3);letter-spacing:.04em}
  .qp-lvl-0{border-left-color:var(--text3)}.qp-lvl-0 .qp-lvl-n{color:var(--text2)}
  .qp-lvl ~ .qp-item{margin-left:8px}
  details.qp-spellsec:not([open]) .qp-when-open,details.qp-spellsec[open] .qp-when-shut{display:none}
  details.qp-spellsec > summary{cursor:pointer;list-style:none}details.qp-spellsec > summary::-webkit-details-marker{display:none}
  details.qp-spellsec > summary::before{content:'\\25B8';display:inline-block;margin-right:6px;transition:transform .15s}details.qp-spellsec[open] > summary::before{transform:rotate(90deg)}
  .qp-spsub{font-family:var(--font-label);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);margin:8px 0 2px;padding:6px 0}
  .qp-spstat{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 4px}
  .qp-sm{display:block;color:var(--text);font-size:13px;margin-bottom:2px}.qp-sm b{color:var(--accent)}
  .qp-sep{display:none}.qp-sum{color:var(--text2)}
  .qp-itemtext{font-size:13px;line-height:1.55;color:var(--text2);margin-top:2px}.qp-itemtext p{margin:0 0 6px}
  .qp-item.qp-off{opacity:.6}
  .qp-itemnote{margin-top:6px;padding:6px 10px;border-left:3px solid var(--accent);background:var(--bg3);border-radius:0 6px 6px 0}
  .qp-fx{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}
  .qp-fxb{min-height:32px;padding:5px 12px;border:1px solid var(--border);border-radius:16px;background:var(--bg3);color:var(--text2);font-family:var(--font-ui);font-size:12px;cursor:pointer}
  .qp-fxb.on{border-color:var(--accent);color:var(--accent);font-weight:700}.qp-fx .qp-note{flex-basis:100%}
  .qp-full{font-size:13px;line-height:1.55;color:var(--text2);margin-top:2px}.qp-full table{font-size:12px}
  :is(.qp-full,.sp-full-text) .spx-p{margin:0 0 .55em}
  :is(.qp-full,.sp-full-text) .spx-p:last-child{margin-bottom:0}
  :is(.qp-full,.sp-full-text) .spx-lead{color:var(--text-hi,var(--text));font-weight:700;font-style:italic}
  :is(.qp-full,.sp-full-text) .spx-ul{margin:0 0 .55em;padding-left:1.3em}
  :is(.qp-full,.sp-full-text) .spx-ul li{margin:.15em 0}
  /* rule links inside long text: still tappable, just quieter than the coloured numbers */
  :is(.qp-full,.sp-full-text) span[onclick*="openGlossaryTermModal"]{color:inherit !important;text-decoration-color:color-mix(in srgb, var(--accent) 55%, transparent) !important}
  .qp-spmode{display:flex;align-items:center;gap:6px;font-family:var(--font-ui);font-size:11px;color:var(--text3);margin:2px 0 4px}
  .qp-spmode span{cursor:pointer;padding:5px 10px;min-height:28px;display:inline-flex;align-items:center;border:1px solid var(--border);border-radius:14px;color:var(--text2)}
  .qp-spmode span.on{border-color:var(--accent);color:var(--accent);font-weight:700}
  .qp-x{color:var(--accent);font-weight:700;margin-left:2px}.qp-xm{color:var(--text3);font-size:11px;margin-left:4px}
  .qp-upsel{margin-left:6px;font-size:16px;padding:2px 4px;min-height:28px;background:var(--bg3);color:var(--text);border:1px solid var(--border);border-radius:6px;font-weight:400}
  .qp-upbox{margin-top:4px;padding:6px 10px;font-size:12px;line-height:1.45;color:var(--text2);border-left:3px solid var(--accent);background:var(--bg3);border-radius:0 6px 6px 0}
  .qp-slotrow{display:grid;grid-template-columns:110px 1fr auto;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--border)}.qp-slotrow:last-child{border-bottom:none}
  .qp-pips{display:inline-flex;gap:3px;flex-wrap:wrap;align-items:center}.qp-pip{width:13px;height:13px;border-radius:50%;border:1.5px solid var(--accent);background:transparent;cursor:pointer;padding:0}.qp-pip.on{background:var(--accent)}
  .qp-other{font-size:12px;color:var(--text2);margin-top:8px;line-height:1.5}
  .qp-sub{font-family:var(--font-label);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);margin:12px 0 2px}
  .qp-feat{cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px}.qp-feat:hover{color:var(--accent)}
  .qp-spell{cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px}.qp-spell:hover{color:var(--accent)}
  .qp-always{font-size:11px;color:var(--text3);padding:4px 0}
  /* ── phones ── */
  @container sheet (max-width:600px) {
    #qp-body{font-size:14px;gap:10px}
    .qp-card{padding:12px}
    .qp-lvl{margin-left:-12px;margin-right:-12px;padding-left:12px;padding-right:12px}
    .qp-top{flex-direction:column;align-items:flex-start;gap:4px}
    .qp-who{font-size:20px}
    .qp-text{font-size:14px;line-height:1.55}
    .qp-name{font-size:15px}
    .qp-hprow .tbtn{flex:1 1 30%;min-height:40px;font-size:12px}
    .qp-hprow input{flex:1 1 100%;min-height:40px}
    .qp-chip{padding:6px 10px;font-size:13px}
    .qp-ab{min-width:0;flex:1 1 100%}
    .qp-slotgrid{grid-template-columns:1fr}
    .qp-slotrow{grid-template-columns:90px 1fr auto}
    /* weapons: one small card each instead of a 4-column table */
    .qp-table,.qp-table tbody,.qp-table tr,.qp-table td{display:block;width:100%}
    .qp-table tr:first-child{display:none}
    .qp-table tr{border-top:1px solid var(--border);padding:8px 0;display:grid;grid-template-columns:auto 1fr 1fr;gap:4px 12px}
    .qp-table td{border:none;padding:0}
    .qp-table td:first-child{grid-column:1/-1;font-size:15px}
    .qp-table td[data-label]::before{content:attr(data-label);display:block;font-family:var(--font-label);font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3)}
    .qp-result select,.qp-result input[type=number]{min-height:40px;font-size:16px}
    .qp-result{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .qp-result #qp-add-out{flex-basis:100%}
    .qp-pip{width:24px;height:24px;border-width:2px}
    .qp-pips{gap:6px}
    .qp-mini{min-width:34px;min-height:32px;font-size:14px;padding:2px 10px}
    #qp-body .qp-calc input[type=checkbox],#qp-body .qp-result input[type=checkbox]{width:24px!important;height:24px!important;min-width:24px;vertical-align:middle}
  }
  /* finger-sized controls on touch screens */
  @media (pointer:coarse){
    .qp-pip{width:24px;height:24px;border-width:2px}
    .qp-pips{gap:6px}
    .qp-mini{min-width:34px;min-height:32px;font-size:14px;padding:2px 10px}
    #qp-body .qp-calc input[type=checkbox],#qp-body .qp-result input[type=checkbox]{width:24px!important;height:24px!important;min-width:24px;vertical-align:middle}
    .qp-feat,.qp-spell{display:inline-block;padding:4px 0}
    .qp-bar a,.qp-bar span{padding:8px 12px;font-size:13px}
  }
`;
  document.head.appendChild(css);
  const wrap = (name, after) => { const o = window[name]; if (typeof o !== 'function') return; window[name] = function () { const r = o.apply(this, arguments); try { after.apply(this, arguments); } catch (e) { console.warn('[quick play]', e); } return r; }; };
  wrap('switchPage', page => { if (page === 'quickplay') renderQuickPlay(); });
  ['setPortentValue', 'rollPortentDie', 'togglePortentUsed', 'setDivinersDiceValue', 'rollDivinersDie', 'toggleDivinersDiceUsed', 'setOmenManual', 'rollCosmicOmen']
    .forEach(fn => wrap(fn, () => { if (document.getElementById('page-quickplay')?.classList.contains('active')) renderQuickPlay(); }));
  // characters the DM has enabled show the tab and open straight onto it
  wrap('enterApp', () => setTimeout(() => applyQuickPlayTab(true), 0));
  // a live update (e.g. the DM toggling it while the player has the sheet open)
  wrap('handleRemoteCharUpdate', () => setTimeout(() => applyQuickPlayTab(false), 300));
})();
