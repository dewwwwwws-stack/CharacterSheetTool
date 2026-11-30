
// ═══════════════════════════════════════════════════════════
// EVOLVING MAGIC ITEMS (step 46) - Arcana Unleashed ch. 5, p126-132. DM only.
// The DM panel's ✦ button on a character's magic item opens the evolve window:
//  - simple evolution: the Simple Magic Item Evolution table (+1 -> +2 -> +3, Rod of the Pact Keeper's rarities) -
//    the copy moves to its next version;
//  - ready-made evolving items (Blossom Rod, Keyholes Dagger ...): the copy moves to its next stage;
//  - complex evolution: a new property from the new rarity's table (rolled or picked), stored on the copy in
//    item.evolutions and wired like any other item effect (itemFx). Name "<Property> <name>", rarity up one step,
//    attunement kept, bonuses unchanged.
// Only the character's copy changes, never the catalogue. Each evolution can be undone (last one first).
// Rules text comes word for word from the user's chapter (data block EVOLVING_ITEMS, step 46).
// ═══════════════════════════════════════════════════════════
let EVOLVING_ITEMS = {};
try { EVOLVING_ITEMS = JSON.parse(document.getElementById('data-evolving-items')?.textContent || '{}'); } catch (e) {}
window.EVOLVING_ITEMS = EVOLVING_ITEMS;
const _evoE = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EVO_RARITIES = ['common', 'uncommon', 'rare', 'very rare', 'legendary'];
const _EVO_AB = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const _evoCap = s => String(s || '').replace(/\b[a-z]/g, c => c.toUpperCase());
const _evoProp = id => (EVOLVING_ITEMS.props || []).find(p => p.id === id) || null;
const _evoDate = iso => { try { return new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return iso || ''; } };
const _evoChoiceLabel = (P, choice) => !choice ? '' : P?.choose === 'ability' ? (_EVO_AB[choice] || choice) : choice;
function _evoDef(item) { return item && !item.isCustom && item.key && typeof getMagicItemDef === 'function' ? getMagicItemDef(item.key) : null; }
function _evoRarity(item) {
  let r = '';
  try { r = String(getEffectiveItemRarity(item) || item?.rarity || '').toLowerCase(); } catch (e) { r = String(item?.rarity || '').toLowerCase(); }
  return r === 'varies' ? 'var' : r;
}
// the version a copy is on (by its choice, or by its +N)
function _evoVersionIndex(item, def) {
  const vs = def?.versions || [];
  let i = vs.findIndex(v => String(v.id) === String(item.itemVersion));
  if (i < 0 && parseInt(item.magicBonus)) i = vs.findIndex(v => v.bonus === parseInt(item.magicBonus));
  return i;
}
function _evoCursed(item, def) {
  let t = def?.desc || '';
  try { t = getEffectiveItemDesc(item) || t; } catch (e) {}
  return /\bcursed?\b/i.test(t);
}
// complex evolution: "Any Rod of the Pact Keeper or Wand of the War Mage" / "Any Armor, Staff, or Weapon that requires
// Attunement, that isn't cursed, and whose rarity is at most Very Rare" (Uncommon or rarer)
function _evoComplexCheck(item, def, rar) {
  const E = EVOLVING_ITEMS;
  if ((E.complexKeys || []).includes(def.key)) return { ok: true, why: 'Rod of the Pact Keeper or Wand of the War Mage' };
  const type = String(item.type || def.type || '').toLowerCase();
  const kind = /^staff/.test(type) ? 'Staff' : (item.isWeapon && !item.isAmmo) ? 'Weapon' : item.isArmour ? (/shield/.test(type) ? 'Shield (Armor)' : 'Armor') : null;
  if (!kind) return { ok: false, why: 'Complex evolution: only a Rod of the Pact Keeper, a Wand of the War Mage, or an Armor, Staff or Weapon can gain properties.' };
  if (!item.attunement) return { ok: false, why: `Complex evolution: this ${kind.toLowerCase()} doesn't require Attunement.` };
  if (_evoCursed(item, def)) return { ok: false, why: `Complex evolution: this ${kind.toLowerCase()} is cursed.` };
  if (rar === 'common') return { ok: false, why: `Complex evolution: this ${kind.toLowerCase()} is Common (it must be Uncommon or rarer).` };
  return { ok: true, why: `${kind} that requires Attunement, isn't cursed, ${_evoCap(rar)}` };
}
// What the DM can do with this copy: { rarity, next, cant, opts:[{kind, rarity, vid?, name?, why}], why:[...] }
function _evoOptionsBook(item, allowAny) {
  const def = _evoDef(item), E = EVOLVING_ITEMS;
  const R = { def, rarity: _evoRarity(item), opts: [], why: [] };
  if (!def) { R.cant = 'Only items from the catalogue can evolve; this is a custom item.'; return R; }
  if (R.rarity === 'legendary') { R.cant = 'A Legendary magic item can\'t evolve.'; return R; }
  const i = EVO_RARITIES.indexOf(R.rarity);
  if (i < 0) {
    R.cant = R.rarity === 'var' ? 'Pick this item\'s version or stage first (the player\'s item window, or ✎ here).'
      : `Its rarity (${_evoCap(R.rarity) || 'unknown'}) isn't one of Common, Uncommon, Rare, Very Rare or Legendary, so it can't evolve.`;
    return R;
  }
  R.next = EVO_RARITIES[i + 1];
  const complexDone = (item.evolutions || []).some(e => e.kind === 'complex');
  const vs = def.versions || [], vi = _evoVersionIndex(item, def), nv = vi >= 0 ? vs[vi + 1] : null;
  if ((E.ready || []).includes(def.key)) {
    if (complexDone) R.why.push('Its later stages are replaced by the properties it has gained.');
    else if (nv) R.opts.push({ kind: 'stage', vid: nv.id, rarity: String(nv.rarity || R.next).toLowerCase(), name: itemChoiceInfo(def, nv.id, item.itemBase).name, why: 'Ready-made evolving item: next stage' });
    else if (vi >= 0) R.why.push('Ready-made evolving item: this is its last stage.');
  }
  if ((E.simpleKeys || []).includes(def.key)) {
    if (complexDone) R.why.push('Simple evolution: not after it has gained a property (that keeps its bonus as it is).');
    else if (nv) R.opts.push({ kind: 'simple', vid: nv.id, rarity: String(nv.rarity || R.next).toLowerCase(), name: itemChoiceInfo(def, nv.id, item.itemBase).name, why: 'Simple Magic Item Evolution table' });
    else if (vi >= 0) R.why.push('Simple evolution: it is already at its highest bonus.');
  }
  const cx = _evoComplexCheck(item, def, R.rarity);
  if (cx.ok) R.opts.push({ kind: 'complex', rarity: R.next, why: 'Complex evolution: ' + cx.why });
  else if (allowAny) R.opts.push({ kind: 'complex', rarity: R.next, why: 'Complex evolution: your call (not on the eligible list)', dm: true });
  else { R.why.push(cx.why); R.canOverride = true; }
  return R;
}
// the DM's own property: any item (custom items, Legendary ones, items off the eligible list); rarity up a step or kept
function evoOptions(item, allowAny) {
  const R = _evoOptionsBook(item, allowAny);
  if (R.def && R.rarity === 'var') return R;              // pick its version first
  const i = EVO_RARITIES.indexOf(R.rarity), next = i >= 0 ? EVO_RARITIES[i + 1] || null : null;
  if (R.cant) { R.why.unshift(R.cant); delete R.cant; }
  R.opts.push({ kind: 'custom', rarity: next || R.rarity || '', canRaise: !!next,
    why: 'Your own property: its name and rules text, spells it casts, uses to track, and what it does while active' });
  return R;
}
window.evoOptions = evoOptions;

// ── applying to a character object (the DM writes it to the player's file) ──
const _EVO_SNAP = ['name', 'customName', 'rarity', 'itemVersion', 'itemBase', 'magicBonus', 'spellAtkMagicBonus', 'spellDCMagicBonus', 'effects',
  'attunement', 'attunementNote', 'desc', 'evoRarity', 'evoPrefix', 'grantedSpells', 'grantedResources', 'weaponKey', 'armourKey', '_choiceMade'];
const _evoClone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const _evoSlug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
function _evoStrip(name, prefix) { name = String(name || ''); return prefix && name.startsWith(prefix + ' ') ? name.slice(prefix.length + 1) : name; }
// pick = { prop, choice, newName, look } (complex) or { look } (stage / simple)
function evoApply(c, idx, opt, pick) {
  const item = c?.magicItems?.[idx]; if (!item) throw new Error('Item not found');
  const def = _evoDef(item); if (!def && opt.kind !== 'custom') throw new Error('Not a catalogue item');
  pick = pick || {};
  const prev = {}; _EVO_SNAP.forEach(k => { prev[k] = _evoClone(item[k]); });
  const rec = { id: 'ev' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kind: opt.kind, from: _evoRarity(item), to: opt.rarity,
    date: new Date().toISOString().slice(0, 10), prev };
  if (pick.look) rec.look = String(pick.look).trim();
  if (opt.kind === 'stage' || opt.kind === 'simple') {
    itemApplyChoice(item, def, opt.vid, item.itemBase);
    rec.vid = opt.vid;
  } else if (opt.kind === 'custom') {
    _evoApplyCustom(c, item, opt, rec, _evoCleanCustom(pick.custom));
  } else {
    const P = _evoProp(pick.prop); if (!P) throw new Error('Pick a property');
    if (P.rarity !== opt.rarity) throw new Error(`${P.name} is a ${_evoCap(P.rarity)} property`);
    if (P.choose && !(P.options || []).includes(pick.choice)) throw new Error(P.choose === 'damage' ? 'Pick the damage type' : 'Pick the ability');
    rec.prop = P.id; if (P.choose) rec.choice = pick.choice;
    const old = item.evoPrefix;
    item.name = P.name + ' ' + _evoStrip(item.name, old);
    if (pick.newName && String(pick.newName).trim()) item.customName = P.name + ' ' + _evoStrip(String(pick.newName).trim(), P.name);
    else if (item.customName) item.customName = P.name + ' ' + _evoStrip(item.customName, old);
    item.evoPrefix = P.name;
    item.evoRarity = opt.rarity; item.rarity = opt.rarity;
    const uid = item._uid || ('mi_' + Math.random().toString(36).slice(2, 10)); item._uid = uid;
    if (!Array.isArray(c.customResources)) c.customResources = [];
    if ((P.spells || []).length) {
      item.grantedSpells = Array.isArray(item.grantedSpells) ? item.grantedSpells : [];
      const shared = P.shared ? `evo_${uid}_${rec.id}` : null;
      if (shared) c.customResources.push({ id: shared, name: `${P.name}: ${P.spells.map(s => s.spellName).join(' + ')}`, desc: P.text, max: 1, recovery: 'dawn', _fromMagicItem: uid, _evo: rec.id });
      P.spells.forEach(s => {
        const rid = shared || `evo_${uid}_${rec.id}_${_evoSlug(s.spellName)}`;
        if (!shared) c.customResources.push({ id: rid, name: `${P.name}: ${s.spellName}`, desc: P.text, max: 1, recovery: 'dawn', _fromMagicItem: uid, _evo: rec.id });
        item.grantedSpells.push({ ...s, grantType: 'limited', usesMax: 1, recovery: 'dawn', _resourceId: rid, _evo: rec.id });
      });
    }
    if (P.res) {
      item.grantedResources = Array.isArray(item.grantedResources) ? item.grantedResources : [];
      item.grantedResources.push({ name: P.name, desc: P.text, usesMax: P.res.usesMax, recovery: 'dawn', _evo: rec.id });
    }
  }
  rec.name = item.customName || item.name;
  (item.evolutions = item.evolutions || []).push(rec);
  return rec;
}
window.evoApply = evoApply;
// ── the DM's own property ──
const _EVO_RECOV = { dawn: 'each dawn', long: 'Long Rest', short: 'Short Rest', dusk: 'each dusk', none: 'never (until you reset it)' };
const _EVO_COND = ['blinded', 'charmed', 'deafened', 'exhaustion', 'frightened', 'grappled', 'incapacitated', 'invisible', 'paralyzed', 'petrified', 'poisoned', 'prone', 'restrained', 'stunned', 'unconscious'];
const _EVO_DMG = ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'];
const _EVO_SENSES = ['darkvision', 'blindsight', 'tremorsense', 'truesight', 'telepathy'];
const _EVO_MOVES = ['fly', 'climb', 'swim', 'burrow'];
const _EVO_NUMS = ['ac', 'wBonus', 'allAtk', 'spellAtk', 'spellDC', 'saveBonus', 'init', 'speed', 'hpMax'];
const _evoInt = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
function _evoSpellKnown(name) { return (typeof PHB_SPELL_LIST !== 'undefined' ? PHB_SPELL_LIST : []).find(s => s.name.toLowerCase() === String(name || '').trim().toLowerCase()) || null; }
// tidy what the form holds into what is stored on the evolution
function _evoCleanCustom(C) {
  C = C || {};
  const name = String(C.name || '').trim(), text = String(C.text || '').trim();
  if (!name) throw new Error('Give the property a name');
  if (!text) throw new Error('Write what the property does (its rules text)');
  const out = { name, text, prefix: C.prefix !== false, keepRarity: !!C.keepRarity, spells: [], trackers: [], p: {}, notes: [] };
  (C.spells || []).forEach(s => {
    const sp = _evoSpellKnown(s.spellName); if (!String(s.spellName || '').trim()) return;
    if (!sp) throw new Error(`"${s.spellName}" isn't a spell on the sheet's list`);
    const g = { spellName: sp.name, how: s.how === 'atWill' ? 'atWill' : 'limited' };
    if (g.how === 'limited') { g.usesMax = Math.max(1, _evoInt(s.usesMax) || 1); g.recovery = _EVO_RECOV[s.recovery] ? s.recovery : 'dawn'; }
    if (_evoInt(s.fixedDC)) g.fixedDC = _evoInt(s.fixedDC);
    if (String(s.fixedAtk ?? '').trim() !== '' && Number.isFinite(parseInt(s.fixedAtk, 10))) g.fixedAtk = _evoInt(s.fixedAtk);
    if (String(s.note || '').trim()) g.note = String(s.note).trim();
    out.spells.push(g);
  });
  (C.trackers || []).forEach(t => {
    const n = String(t.name || '').trim(); if (!n) return;
    out.trackers.push({ name: n, usesMax: Math.max(1, _evoInt(t.usesMax) || 1), recovery: _EVO_RECOV[t.recovery] ? t.recovery : 'dawn', desc: String(t.desc || '').trim() });
  });
  const P = C.p || {}, p = out.p;
  _EVO_NUMS.forEach(k => { if (_evoInt(P[k])) p[k] = _evoInt(P[k]); });
  _EVO_MOVES.forEach(k => { if (_evoInt(P[k]) > 0) p[k] = _evoInt(P[k]); });
  ['resist', 'immune', 'vuln'].forEach(k => { if ((P[k] || []).length) p[k] = [...new Set(P[k])].filter(t => _EVO_DMG.includes(t)); });
  if ((P.condImm || []).length) p.condImm = [...new Set(P.condImm)].filter(t => _EVO_COND.includes(t));
  if ((P.advSaves || []).length) p.advSaves = [...new Set(P.advSaves)].filter(a => _EVO_AB[a]);
  if ((P.skillAdv || []).length) p.skillAdv = [...new Set(P.skillAdv)];
  if (P.initAdv) p.initAdv = true;
  const se = {}; _EVO_SENSES.forEach(k => { if (_evoInt((P.senses || {})[k]) > 0) se[k] = _evoInt(P.senses[k]); }); if (Object.keys(se).length) p.senses = se;
  if (P.wDiceN && _evoInt(P.wDiceN) > 0 && [4, 6, 8, 10, 12].includes(_evoInt(P.wDiceD))) p.wDice = [_evoInt(P.wDiceN), _evoInt(P.wDiceD), _EVO_DMG.includes(P.wDiceT) ? P.wDiceT : ''];
  if (P.scoreAb && _EVO_AB[P.scoreAb] && _evoInt(P.scoreN)) p.scoreInc = { [P.scoreAb]: [_evoInt(P.scoreN), Math.max(_evoInt(P.scoreMax) || 20, 1)] };
  out.notes = String(C.notes || '').split('\n').map(x => x.trim()).filter(Boolean);
  return out;
}
window._evoCleanCustom = _evoCleanCustom;
function _evoApplyCustom(c, item, opt, rec, C) {
  rec.custom = C;
  if (C.prefix) {
    const old = item.evoPrefix;
    item.name = C.name + ' ' + _evoStrip(item.name, old);
    if (item.customName) item.customName = C.name + ' ' + _evoStrip(item.customName, old);
    item.evoPrefix = C.name;
  }
  if (!C.keepRarity && opt.canRaise) { item.evoRarity = opt.rarity; item.rarity = opt.rarity; rec.to = opt.rarity; }
  else rec.to = rec.from;
  const uid = item._uid || ('mi_' + Math.random().toString(36).slice(2, 10)); item._uid = uid;
  if (!Array.isArray(c.customResources)) c.customResources = [];
  if (C.spells.length) {
    item.grantedSpells = Array.isArray(item.grantedSpells) ? item.grantedSpells : [];
    C.spells.forEach(s => {
      const g = { spellName: s.spellName, _evo: rec.id };
      if (s.fixedDC) g.fixedDC = s.fixedDC;
      if (s.fixedAtk != null) g.fixedAtk = s.fixedAtk;
      if (s.note) g.note = s.note;
      if (s.how === 'atWill') g.grantType = 'atWill';
      else {
        const rid = `evo_${uid}_${rec.id}_${_evoSlug(s.spellName)}`;
        c.customResources.push({ id: rid, name: `${C.name}: ${s.spellName}`, desc: C.text, max: s.usesMax, recovery: s.recovery, _fromMagicItem: uid, _evo: rec.id });
        Object.assign(g, { grantType: 'limited', usesMax: s.usesMax, recovery: s.recovery, _resourceId: rid });
      }
      item.grantedSpells.push(g);
    });
  }
  if (C.trackers.length) {
    item.grantedResources = Array.isArray(item.grantedResources) ? item.grantedResources : [];
    C.trackers.forEach(t => item.grantedResources.push({ name: t.name, desc: t.desc || C.text, usesMax: t.usesMax, recovery: t.recovery, _evo: rec.id }));
  }
}
function evoUndo(c, idx) {
  const item = c?.magicItems?.[idx]; const rec = item?.evolutions?.pop(); if (!rec) return null;
  // resources the evolution brought (its own spells and trackers, and spells a new stage's catalogue entry added since)
  const keepIds = new Set((rec.prev.grantedSpells || []).map(g => g._resourceId).filter(Boolean));
  const dropIds = new Set((item.grantedSpells || []).map(g => g._resourceId).filter(id => id && !keepIds.has(id) && id !== item._resourceId));
  const oldTr = new Set((rec.prev.grantedResources || []).map(g => g.name));
  const dropTr = new Set((item.grantedResources || []).filter(g => !oldTr.has(g.name)).map(g => `gr_${item._uid}_${_evoSlug(g.name)}`));
  c.customResources = (c.customResources || []).filter(r => r._evo !== rec.id && !dropIds.has(r.id) && !dropTr.has(r.id));
  _EVO_SNAP.forEach(k => { if (rec.prev[k] === undefined) delete item[k]; else item[k] = rec.prev[k]; });
  if (!item.evolutions.length) delete item.evolutions;
  return rec;
}
window.evoUndo = evoUndo;

// ── what an evolved copy does (complex evolutions; stages and +N come from the catalogue versions) ──
function _evoMergeCustom(out, C) {
  const p = C.p || {};
  Object.entries(p).forEach(([k, v]) => {
    if (_EVO_NUMS.includes(k)) out.p[k] = (out.p[k] || 0) + v;
    else if (_EVO_MOVES.includes(k)) out.p[k] = Math.max(typeof out.p[k] === 'number' ? out.p[k] : 0, v);
    else if (Array.isArray(v) && k !== 'wDice') out.p[k] = [...new Set([...(out.p[k] || []), ...v])];
    else if (k === 'senses') { out.p.senses = { ...(out.p.senses || {}) }; Object.entries(v).forEach(([s, ft]) => { out.p.senses[s] = Math.max(out.p.senses[s] || 0, ft); }); }
    else if (k === 'scoreInc') { out.p.scoreInc = { ...(out.p.scoreInc || {}) }; Object.entries(v).forEach(([a, x]) => { const cur = out.p.scoreInc[a]; out.p.scoreInc[a] = cur ? [cur[0] + x[0], Math.max(cur[1], x[1])] : x; }); }
    else out.p[k] = v;
  });
  (C.notes || []).forEach(n => { const t = `${C.name}: ${n}`; if (!out.notes.includes(t)) out.notes.push(t); });
}
function _evoMerge(out, rec) {
  if (rec.kind === 'custom') { if (rec.custom) _evoMergeCustom(out, rec.custom); return; }
  const P = _evoProp(rec.prop); if (!P) return;
  Object.entries(P.p || {}).forEach(([k, v]) => {
    if (k === 'skillAdv') out.p.skillAdv = [...new Set([...(out.p.skillAdv || []), ...v])];
    else if (k === 'senses') { out.p.senses = { ...(out.p.senses || {}) }; Object.entries(v).forEach(([s, ft]) => { out.p.senses[s] = Math.max(out.p.senses[s] || 0, ft); }); }
    else out.p[k] = v;
  });
  Object.entries(P.u || {}).forEach(([k, v]) => { out.u[k] = v; });
  if (P.id === 'resistant' && rec.choice) out.p.resist = [...new Set([...(out.p.resist || []), rec.choice])];
  if (P.id === 'empowering' && rec.choice) {
    out.p.scoreInc = { ...(out.p.scoreInc || {}) };
    const cur = out.p.scoreInc[rec.choice];
    out.p.scoreInc[rec.choice] = cur ? [cur[0] + 2, Math.max(cur[1] || 20, 24)] : [2, 24];
  }
  (P.notes || []).forEach(n => { if (!out.notes.includes(n)) out.notes.push(n); });
}
{
  const _o = itemFx;
  itemFx = function (item, def) {
    const r = _o.apply(this, arguments);
    try {
      const evs = (item?.evolutions || []).filter(e => e.kind === 'complex' || e.kind === 'custom');
      if (!evs.length) return r;
      const out = { ...r, p: { ...r.p }, u: { ...r.u }, notes: [...(r.notes || [])] };
      evs.forEach(e => _evoMerge(out, e));
      return out;
    } catch (e) { return r; }
  };
  window.itemFx = itemFx;
}
if (typeof itemFxOn === 'function') {
  const _o = itemFxOn;
  itemFxOn = function (item) {
    if (item && item.isCustom && (item.evolutions || []).some(e => e.kind === 'custom')) {
      if (typeof isAntimagicActive === 'function' && isAntimagicActive()) return false;
      if (item.attunement && !item.attuned) return false;
      if ((item.isWeapon && !item.isAmmo) || item.isArmour) return !!item.equipped;
      return true;
    }
    return _o.apply(this, arguments);
  };
  window.itemFxOn = itemFxOn;
}
// Telepathy from an item (Psionic): the spell-effects senses list has no telepathy
if (typeof _sfxSenses === 'function') {
  const _o = _sfxSenses;
  _sfxSenses = function () {
    const r = _o.apply(this, arguments);
    try {
      if (currentChar) _sfxActive().forEach(a => { const ft = a.f?.senses?.telepathy; if (ft) currentChar._telepathy = Math.max(parseInt(currentChar._telepathy) || 0, ft); });
    } catch (e) {}
    return r;
  };
  window._sfxSenses = _sfxSenses;
}
// the name and rarity survive the sheet re-deriving them from the catalogue
{
  const fix = item => {
    if (!item) return;
    if (item.evoPrefix && !String(item.name || '').startsWith(item.evoPrefix + ' ')) item.name = item.evoPrefix + ' ' + item.name;
    if (item.evoRarity) item.rarity = item.evoRarity;
  };
  if (typeof itemApplyChoice === 'function') {
    const _o = itemApplyChoice;
    itemApplyChoice = function (item) { const r = _o.apply(this, arguments); try { fix(item); } catch (e) {} return r; };
    window.itemApplyChoice = itemApplyChoice;
  }
  if (typeof refreshVariableItemText === 'function') {
    const _o = refreshVariableItemText;
    refreshVariableItemText = function (item) { const r = _o.apply(this, arguments); try { fix(item); } catch (e) {} return r; };
    window.refreshVariableItemText = refreshVariableItemText;
  }
  const _r = getEffectiveItemRarity;
  getEffectiveItemRarity = function (item) { if (item && item.evoRarity) return item.evoRarity; return _r.apply(this, arguments); };
  window.getEffectiveItemRarity = getEffectiveItemRarity;
}
// the property text joins the item's text (item window, PDF, Atlas)
function _evoTextFor(item) {
  return (item?.evolutions || []).filter(e => e.kind === 'complex' || e.kind === 'custom').map(e => {
    if (e.kind === 'custom') return e.custom ? `${e.custom.name}. ${e.custom.text}` : '';
    const P = _evoProp(e.prop); if (!P) return '';
    return `${P.name}. ${P.text}` + (e.choice ? `\n\n${P.choose === 'ability' ? 'Ability' : 'Damage type'} (DM's choice): ${_evoChoiceLabel(P, e.choice)}.` : '');
  }).filter(Boolean).join('\n\n');
}
window._evoTextFor = _evoTextFor;
{
  const _o = getEffectiveItemDesc;
  getEffectiveItemDesc = function (item) {
    const r = _o.apply(this, arguments);
    try { const t = _evoTextFor(item); if (t && !String(r || '').includes(t)) return (r ? r + '\n\n' : '') + t; } catch (e) {}
    return r;
  };
  window.getEffectiveItemDesc = getEffectiveItemDesc;
}
// trackers: a ready-made stage's own (Many Keyholes reroll ...) follow the copy's stage; spells' trackers mended
function _evoSyncTrackers(ch) {
  let n = 0;
  (ch?.magicItems || []).forEach(item => {
    const def = _evoDef(item); if (!def || !item._uid) return;
    // only the evolving items this step wired (other items' trackers are copied when the item is added, as before)
    if (!(EVOLVING_ITEMS.trackerKeys || []).includes(def.key) && !(item.grantedSpells || []).some(g => g._evo)) return;
    const vs = def.versions || [], vi = _evoVersionIndex(item, def);
    const want = (vi >= 0 ? vs[vi].grantedResources : (vs.length ? null : def.grantedResources)) || [];
    const cur = Array.isArray(item.grantedResources) ? item.grantedResources : [];
    const kept = cur.filter(g => g._src !== 'ver' || want.some(w => w.name === g.name));
    want.forEach(w => { if (!kept.some(g => g.name === w.name)) { kept.push({ ...w, _src: 'ver' }); n++; } });
    if (kept.length !== cur.length) n++;
    if (kept.length || cur.length) item.grantedResources = kept;
    ch.customResources = ch.customResources || [];
    (item.grantedSpells || []).forEach(g => {
      if (!g._evo || !g._resourceId || ch.customResources.some(r => r.id === g._resourceId)) return;
      const ev = (item.evolutions || []).find(e => e.id === g._evo);
      ch.customResources.push({ id: g._resourceId, name: `${ev?.custom?.name || (_evoProp(ev?.prop) || {}).name || 'Evolved'}: ${g.spellName}`, desc: ev?.custom?.text || '', max: g.usesMax || 1, recovery: g.recovery || 'dawn', _fromMagicItem: item._uid, _evo: g._evo });
      n++;
    });
  });
  return n;
}
window._evoSyncTrackers = _evoSyncTrackers;
if (typeof syncMagicItemGrantedResources === 'function') {
  const _o = syncMagicItemGrantedResources;
  syncMagicItemGrantedResources = function () { try { if (currentChar) _evoSyncTrackers(currentChar); } catch (e) {} return _o.apply(this, arguments); };
  window.syncMagicItemGrantedResources = syncMagicItemGrantedResources;
}
// the item window: its evolutions, for everyone
function _evoHistoryHtml(item, dm) {
  const evs = item?.evolutions || []; if (!evs.length) return '';
  return `<div class="evo-history">${evs.map((e, i) => {
    const P = e.kind === 'complex' ? _evoProp(e.prop) : null;
    const what = e.kind === 'custom' ? `${_evoE(e.custom?.name || 'own property')} <span style="color:var(--text3)">(your own)</span>` : P ? `${_evoE(P.name)}${e.choice ? ' (' + _evoE(_evoChoiceLabel(P, e.choice)) + ')' : ''}` : e.kind === 'stage' ? 'next stage' : 'next bonus';
    return `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text2);line-height:1.5;margin-top:${i ? 4 : 0}px">
      <span style="color:var(--gold)">✦</span> ${e.from === e.to ? `<b>${_evoE(_evoCap(e.to))}</b>` : `${_evoE(_evoCap(e.from))} → <b>${_evoE(_evoCap(e.to))}</b>`}: ${what} <span style="color:var(--text3)">· ${_evoE(e.name || '')} · ${_evoE(_evoDate(e.date))}</span>
      ${e.look ? `<div style="color:var(--text3);font-style:italic;margin-left:14px">${_evoE(e.look)}</div>` : ''}</div>`;
  }).join('')}</div>`;
}
{
  const _o = openMagicItemDetailModal;
  openMagicItemDetailModal = function (keyOrItem) {
    const r = _o.apply(this, arguments);
    try {
      const item = typeof keyOrItem === 'object' ? keyOrItem : null;
      const body = document.getElementById('mi-detail-body');
      if (item?.evolutions?.length && body && !body.querySelector('.evo-history')) {
        body.insertAdjacentHTML('beforeend', `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)"><div class="field-label" style="margin-bottom:4px">Evolved</div>${_evoHistoryHtml(item)}</div>`);
      }
    } catch (e) {}
    return r;
  };
  window.openMagicItemDetailModal = openMagicItemDetailModal;
}

// ── the evolve window (DM panel) ──
let _evoState = null;   // { charId, charName, uid, c, item, idx, pick:{opt, prop, choice, newName, look}, allowAny, busy }
function _evoModal() {
  let m = document.getElementById('evo-modal');
  if (m) return m;
  document.body.insertAdjacentHTML('beforeend', `<div class="modal-overlay hidden" id="evo-modal">
    <div class="modal-box" style="max-width:580px;max-height:calc(88vh / var(--zoom, 1));overflow-y:auto">
      <div class="modal-title"><span id="evo-title">Evolve item</span><span class="modal-close" onclick="closeModal('evo-modal')">&#x2715;</span></div>
      <div id="evo-body"></div>
    </div></div>`);
  return document.getElementById('evo-modal');
}
async function evoOpen(charId, charName, idx) {
  try {
    const { content: c } = await Store.getFile(`${charId}.json`);
    const item = c.magicItems?.[idx];
    if (!item) { toast('Item no longer exists - refreshing', 'warn'); try { refreshSingleCharacterCard(charId); } catch (e) {} return; }
    _evoState = { charId, charName, c, idx, uid: item._uid, pick: {}, allowAny: false };
    _evoModal(); _evoRender(); openModal('evo-modal');
  } catch (e) { toast('Failed to load item: ' + e.message, 'error'); }
}
window.evoOpen = evoOpen;
function _evoItem() { const S = _evoState; if (!S) return null; const i = (S.c.magicItems || []).findIndex(x => x._uid === S.uid); S.idx = i; return i < 0 ? null : S.c.magicItems[i]; }
function _evoRender() {
  const S = _evoState, body = document.getElementById('evo-body'); if (!S || !body) return;
  const item = _evoItem();
  const name = item ? (typeof getItemDisplayName === 'function' ? getItemDisplayName(item) : item.customName || item.name) : '';
  document.getElementById('evo-title').textContent = `✦ Evolve: ${name} - ${S.charName}`;
  if (!item) { body.innerHTML = '<div style="font-family:var(--font-ui);font-size:12px;color:var(--text3)">This item is no longer on the character.</div>'; return; }
  const R = evoOptions(item, S.allowAny), RU = EVOLVING_ITEMS.rules || {};
  const lab = 'font-family:var(--font-ui);font-size:11px;color:var(--text2);line-height:1.5';
  let h = `<div style="${lab}">${_evoE(_evoCap(R.rarity))}${item.attunement ? ` · ${item.attuned ? 'attuned' : 'needs attunement (not attuned)'}` : ''}</div>`;
  if (item.evolutions?.length) h += `<div style="margin-top:8px;padding:6px 8px;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg3)">
      <div class="field-label" style="margin-bottom:4px">Evolved so far</div>${_evoHistoryHtml(item, true)}
      <button class="tbtn" style="margin-top:6px;font-size:10px;color:var(--red);border-color:var(--red)" onclick="evoUndoLast()" ${S.busy ? 'disabled' : ''}>↶ Undo the last evolution</button></div>`;
  if (R.cant) {
    h += `<div style="${lab};margin-top:10px;color:var(--amber)">${_evoE(R.cant)}</div>`;
    body.innerHTML = h; return;
  }
  const nBook = R.opts.filter(o => o.kind !== 'custom').length;
  if (!nBook) {
    h += `<div style="${lab};margin-top:10px;color:var(--amber)">Not eligible for the book's evolution:</div><ul style="${lab};margin:2px 0 0 16px;padding:0">${R.why.map(w => `<li>${_evoE(w)}</li>`).join('')}</ul>
      <div style="${lab};margin-top:6px;color:var(--text3)">Eligible: ${(RU.eligible || []).map(_evoE).join('; ')}</div>`;
  }
  if (R.canOverride || S.allowAny) h += `<label style="${lab};display:flex;gap:6px;align-items:flex-start;margin-top:6px;cursor:pointer"><input type="checkbox" ${S.allowAny ? 'checked' : ''} onchange="evoSet('allowAny', this.checked)" style="margin-top:2px">
      <span>Let it gain a property anyway (your call). <span style="color:var(--text3)">${_evoE(RU.other_sources || '')}</span></span></label>`;
  if (!R.opts.length) { body.innerHTML = h; return; }
  // pick a way to evolve
  if (S.pick.opt == null || S.pick.opt >= R.opts.length) S.pick.opt = 0;
  const opt = R.opts[S.pick.opt];
  h += `<div class="field-label" style="margin-top:10px">How it evolves</div>` + R.opts.map((o, i) => {
    const t = o.kind === 'custom' ? 'Your own property' : o.kind === 'complex' ? `New property → ${_evoCap(o.rarity)}` : `${o.name} (${_evoCap(o.rarity)})`;
    return `<label style="display:flex;gap:6px;align-items:flex-start;padding:5px 8px;margin-top:4px;border:1px solid ${i === S.pick.opt ? 'var(--gold)' : 'var(--border)'};border-radius:var(--radius);cursor:pointer;${lab}">
      <input type="radio" name="evo-opt" ${i === S.pick.opt ? 'checked' : ''} onchange="evoSet('opt', ${i})" style="margin-top:2px"><span><b>${_evoE(t)}</b><br><span style="color:var(--text3)">${_evoE(o.why)}</span></span></label>`;
  }).join('');
  if (R.why.length && nBook) h += `<div style="${lab};color:var(--text3);margin-top:4px">${R.why.map(_evoE).join(' ')}</div>`;
  let ready = true;
  if (opt.kind === 'complex') {
    const list = (EVOLVING_ITEMS.props || []).filter(p => p.rarity === opt.rarity);
    const die = list[0]?.die || '';
    const P = list.find(p => p.id === S.pick.prop) || null;
    if (!P) S.pick.prop = null;
    h += `<div class="field-label" style="margin-top:10px">${_evoE(_evoCap(opt.rarity))} property</div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <select class="choice-select" id="evo-prop" style="flex:1;min-width:180px" onchange="evoSet('prop', this.value)"><option value="">- pick, or roll -</option>
          ${list.map(p => `<option value="${p.id}" ${P && P.id === p.id ? 'selected' : ''}>${p.roll} · ${_evoE(p.name)}</option>`).join('')}</select>
        <button class="tbtn" style="font-size:11px" onclick="evoRoll()" title="Roll ${die} on the ${_evoCap(opt.rarity)} Magic Item Properties table">🎲 Roll ${_evoE(die)}</button></div>`;
    if (P) {
      h += `<div style="${lab};margin-top:6px;padding:6px 8px;background:var(--bg3);border-radius:var(--radius)"><b>${_evoE(P.name)}.</b> ${_evoE(P.text)}</div>`;
      if (P.choose) {
        h += `<div style="margin-top:6px;${lab}">${P.choose === 'damage' ? 'Damage type' : 'Ability'} (your choice): <select class="choice-select" style="width:auto;display:inline-block" onchange="evoSet('choice', this.value)"><option value="">- choose -</option>
          ${P.options.map(o => `<option value="${o}" ${S.pick.choice === o ? 'selected' : ''}>${_evoE(P.choose === 'ability' ? _EVO_AB[o] : o)}</option>`).join('')}</select></div>`;
        if (!P.options.includes(S.pick.choice)) ready = false;
      }
      const base = _evoStrip(item.customName || item.name, item.evoPrefix);
      const nn = String(S.pick.newName || '').trim();
      h += `<div class="field-label" style="margin-top:10px">New name</div>
        <div style="${lab}">${_evoE(P.name + ' ' + (nn ? _evoStrip(nn, P.name) : base))}</div>
        <input class="info-input" id="evo-newname" type="text" placeholder="A new name if you like (it still starts with ${_evoE(P.name)})" value="${_evoE(S.pick.newName || '')}" oninput="evoSet('newName', this.value, true)" style="margin-top:4px">`;
    } else ready = false;
    const bon = /\((If the magic item grants a bonus.*)\)\s*$/.exec(RU.steps?.[2] || '');
    if (bon) h += `<div style="${lab};color:var(--text3);margin-top:6px">${_evoE(bon[1])}</div>`;
  } else if (opt.kind === 'custom') {
    const C = S.pick.custom = S.pick.custom || { name: '', text: '', prefix: true, keepRarity: !opt.canRaise, spells: [], trackers: [], p: {}, notes: '' };
    h += _evoCustomForm(item, opt, C);
    if (!String(C.name || '').trim() || !String(C.text || '').trim()) ready = false;
  } else {
    h += `<div class="field-label" style="margin-top:10px">New name</div><div style="${lab}">${_evoE(opt.name)}${item.customName ? ` <span style="color:var(--text3)">(shown as “${_evoE(item.customName)}”, the player's own name)</span>` : ''}</div>`;
  }
  h += `<div class="field-label" style="margin-top:10px">How it changes (optional)</div>
    <textarea class="info-input" rows="2" placeholder="${_evoE(RU.look || '')}" oninput="evoSet('look', this.value, true)" style="resize:vertical;font-size:12px">${_evoE(S.pick.look || '')}</textarea>
    <div style="${lab};color:var(--text3);margin-top:6px">${_evoE(RU.attune || '')}</div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
      <button class="tbtn" onclick="closeModal('evo-modal')">Close</button>
      <button class="tbtn" id="evo-go" style="color:var(--gold);border-color:var(--gold)" onclick="evoConfirm()" ${ready && !S.busy ? '' : 'disabled'}>✦ ${opt.kind === 'custom' && (S.pick.custom?.keepRarity || !opt.canRaise) ? 'Add the property' : 'Evolve to ' + _evoE(_evoCap(opt.rarity))}</button></div>
    <div id="evo-status" style="${lab};text-align:right;margin-top:4px"></div>`;
  body.innerHTML = h;
}
// the form for the DM's own property; every field writes to _evoState.pick.custom (evoC)
function _evoCustomForm(item, opt, C) {
  const lab = 'font-family:var(--font-ui);font-size:11px;color:var(--text2);line-height:1.5';
  const sm = 'font-family:var(--font-ui);font-size:10px;color:var(--text3)';
  const P = C.p = C.p || {};
  const inp = (path, v, ph, w, type) => `<input class="info-input" type="${type || 'text'}" value="${_evoE(v ?? '')}" placeholder="${_evoE(ph || '')}" oninput="evoC('${path}', this.value)" style="${w ? 'width:' + w + ';' : ''}padding:4px 6px;font-size:12px">`;
  const num = (path, v, ph) => inp(path, v, ph, '64px', 'number');
  const sel = (path, v, opts) => `<select class="choice-select" style="width:auto;display:inline-block;font-size:11px;padding:3px 6px" onchange="evoC('${path}', this.value)">${opts.map(([k, t]) => `<option value="${_evoE(k)}" ${String(v ?? '') === String(k) ? 'selected' : ''}>${_evoE(t)}</option>`).join('')}</select>`;
  const chips = (path, list, cur, label) => `<div class="evo-chips">${list.map(([k, t]) => `<label class="evo-chip${(cur || []).includes(k) ? ' on' : ''}"><input type="checkbox" ${(cur || []).includes(k) ? 'checked' : ''} onchange="evoCToggle('${path}', '${_evoE(k)}', this.checked)">${_evoE(t || label(k))}</label>`).join('')}</div>`;
  const recov = Object.entries(_EVO_RECOV).map(([k, t]) => [k, t === 'never (until you reset it)' ? 'never' : t]);
  const isWpn = item.isWeapon && !item.isAmmo;
  const count = (C.spells || []).length + (C.trackers || []).length + Object.keys(P).filter(k => { const v = P[k]; return Array.isArray(v) ? v.length : (v && typeof v === 'object') ? Object.values(v).some(Boolean) : v; }).length;
  const base = _evoStrip(item.customName || item.name, item.evoPrefix);
  let h = `<div class="evo-own">
    <div class="field-label" style="margin-top:10px">Property name</div>
    ${inp('name', C.name, 'e.g. Stormborn', '100%')}
    <label style="${lab};display:flex;gap:6px;align-items:center;margin-top:4px;cursor:pointer"><input type="checkbox" ${C.prefix !== false ? 'checked' : ''} onchange="evoC('prefix', this.checked, 1)">
      Add it to the item's name <span id="evo-own-name" style="color:var(--text3)">${C.prefix !== false && String(C.name || '').trim() ? '→ ' + _evoE(String(C.name).trim() + ' ' + base) : ''}</span></label>
    <div class="field-label" style="margin-top:10px">What it does (shown in the item's text)</div>
    <textarea class="info-input" rows="3" placeholder="The rules text players read, e.g. While holding this weapon, you can cast Call Lightning (save DC 15) once each dawn." oninput="evoC('text', this.value)" style="resize:vertical;font-size:12px">${_evoE(C.text || '')}</textarea>
    <div style="${lab};margin-top:8px">Rarity: ${opt.canRaise ? sel('keepRarity', C.keepRarity ? '1' : '', [['', `goes up to ${_evoCap(opt.rarity)}`], ['1', `stays ${_evoCap(_evoRarity(item))}`]]) : `<b>stays ${_evoE(_evoCap(_evoRarity(item)) || 'as it is')}</b>`}</div>
    <div style="${sm};margin-top:8px">Wire it up below (all optional) - the sheet then casts the spells, tracks the uses and applies the effects for the player.${count ? ` <b style="color:var(--gold)">${count} set</b>` : ''}</div>`;
  // spells
  h += `<details class="evo-sec" ${(C.spells || []).length || C._open === 'spells' ? 'open' : ''}><summary>Spells it lets you cast${(C.spells || []).length ? ` (${C.spells.length})` : ''}</summary>
    <datalist id="evo-spell-list">${(typeof PHB_SPELL_LIST !== 'undefined' ? PHB_SPELL_LIST : []).map(s => `<option value="${_evoE(s.name)}">`).join('')}</datalist>
    ${(C.spells || []).map((s, i) => {
      const ok = !String(s.spellName || '').trim() || _evoSpellKnown(s.spellName);
      return `<div class="evo-rowbox">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <input class="info-input" list="evo-spell-list" value="${_evoE(s.spellName || '')}" placeholder="Spell name" oninput="evoC('spells.${i}.spellName', this.value)" onchange="evoC('spells.${i}.spellName', this.value, 1)" style="flex:1;min-width:150px;padding:4px 6px;font-size:12px;${ok ? '' : 'border-color:var(--red)'}">
          <button class="tbtn" style="font-size:10px;color:var(--red);border-color:var(--red)" onclick="evoCDel('spells', ${i})" title="Remove">✕</button></div>
        <div style="${lab};display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px">
          ${sel(`spells.${i}.how`, s.how || 'limited', [['limited', 'Limited uses'], ['atWill', 'At will']])}
          ${s.how === 'atWill' ? '' : `${num(`spells.${i}.usesMax`, s.usesMax ?? 1, '1')} per ${sel(`spells.${i}.recovery`, s.recovery || 'dawn', recov)}`}
          <span>Save DC ${num(`spells.${i}.fixedDC`, s.fixedDC, 'yours')}</span><span>Attack ${num(`spells.${i}.fixedAtk`, s.fixedAtk, 'yours')}</span></div>
        ${ok ? '' : `<div style="${sm};color:var(--red)">Not on the sheet's spell list - pick one from the suggestions.</div>`}
        ${inp(`spells.${i}.note`, s.note, 'Note (optional), e.g. targeting yourself only', '100%')}</div>`;
    }).join('')}
    <button class="tbtn" style="font-size:11px;margin-top:4px" onclick="evoCAdd('spells')">+ Add a spell</button>
    <div style="${sm};margin-top:4px">Leave Save DC and Attack empty to use the caster's own.</div></details>`;
  // trackers
  h += `<details class="evo-sec" ${(C.trackers || []).length ? 'open' : ''}><summary>Uses to track${(C.trackers || []).length ? ` (${C.trackers.length})` : ''}</summary>
    ${(C.trackers || []).map((t, i) => `<div class="evo-rowbox">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${inp(`trackers.${i}.name`, t.name, 'Name, e.g. Storm Surge', '')}
          <span style="${lab}">${num(`trackers.${i}.usesMax`, t.usesMax ?? 1, '1')} per ${sel(`trackers.${i}.recovery`, t.recovery || 'dawn', recov)}</span>
          <button class="tbtn" style="font-size:10px;color:var(--red);border-color:var(--red);margin-left:auto" onclick="evoCDel('trackers', ${i})" title="Remove">✕</button></div>
        ${inp(`trackers.${i}.desc`, t.desc, 'What a use does (optional - the property text is used otherwise)', '100%')}</div>`).join('')}
    <button class="tbtn" style="font-size:11px;margin-top:4px" onclick="evoCAdd('trackers')">+ Add a tracker</button></details>`;
  // effects
  const row = (label, body) => `<div class="evo-eff"><span>${label}</span><span>${body}</span></div>`;
  const AB = Object.entries(_EVO_AB);
  const SK = (typeof SKILLS !== 'undefined' ? SKILLS : []).map(s => [s.name.toLowerCase(), s.name]);
  h += `<details class="evo-sec" ${Object.keys(P).length ? 'open' : ''}><summary>Effects while it's active</summary>
    <div style="${sm};margin-bottom:6px">Active while the character has it${item.attunement ? ' and is attuned' : ''}${(item.isWeapon && !item.isAmmo) || item.isArmour ? ' and it is equipped' : ''} - the same rule as the item's other effects.</div>
    ${row('Armour Class', '+' + num('p.ac', P.ac, '0'))}
    ${isWpn ? row("This weapon's attack and damage", '+' + num('p.wBonus', P.wBonus, '0')) : ''}
    ${isWpn ? row('Extra damage on a hit', `${num('p.wDiceN', P.wDiceN, '0')} d ${sel('p.wDiceD', P.wDiceD || 6, [[4, 4], [6, 6], [8, 8], [10, 10], [12, 12]])} ${sel('p.wDiceT', P.wDiceT || '', [['', 'same type']].concat(_EVO_DMG.map(t => [t, t])))}`) : ''}
    ${row('All weapon attacks and damage', '+' + num('p.allAtk', P.allAtk, '0'))}
    ${row('Spell attack rolls', '+' + num('p.spellAtk', P.spellAtk, '0'))}
    ${row('Spell save DC', '+' + num('p.spellDC', P.spellDC, '0'))}
    ${row('All saving throws', '+' + num('p.saveBonus', P.saveBonus, '0'))}
    ${row('Initiative', '+' + num('p.init', P.init, '0') + ` <label style="margin-left:8px;cursor:pointer"><input type="checkbox" ${P.initAdv ? 'checked' : ''} onchange="evoC('p.initAdv', this.checked, 1)"> Advantage</label>`)}
    ${row('Hit Point maximum', '+' + num('p.hpMax', P.hpMax, '0'))}
    ${row('Speed', '+' + num('p.speed', P.speed, '0') + ' ft')}
    ${row('Other movement (ft)', _EVO_MOVES.map(k => `${_evoCap(k)} ${num('p.' + k, P[k], '-')}`).join(' '))}
    ${row('Senses (ft)', _EVO_SENSES.map(k => `${_evoCap(k)} ${num('p.senses.' + k, (P.senses || {})[k], '-')}`).join(' '))}
    ${row('Ability score', `${sel('p.scoreAb', P.scoreAb || '', [['', '-']].concat(AB))} +${num('p.scoreN', P.scoreN, '2')} max ${num('p.scoreMax', P.scoreMax, '20')}`)}
    <div class="field-label" style="margin-top:8px">Resistance</div>${chips('p.resist', _EVO_DMG.map(t => [t, t]), P.resist)}
    <div class="field-label" style="margin-top:6px">Immunity</div>${chips('p.immune', _EVO_DMG.map(t => [t, t]), P.immune)}
    <div class="field-label" style="margin-top:6px">Condition immunity</div>${chips('p.condImm', _EVO_COND.map(t => [t, _evoCap(t)]), P.condImm)}
    <div class="field-label" style="margin-top:6px">Advantage on saving throws</div>${chips('p.advSaves', AB, P.advSaves)}
    <div class="field-label" style="margin-top:6px">Advantage on skill checks</div>${chips('p.skillAdv', SK, P.skillAdv)}
    <div class="field-label" style="margin-top:8px">Anything else (one line each, shown under Active Effects)</div>
    <textarea class="info-input" rows="2" placeholder="e.g. You can breathe underwater" oninput="evoC('notes', this.value)" style="resize:vertical;font-size:12px">${_evoE(C.notes || '')}</textarea>
  </details></div>`;
  return h;
}
function _evoCPath(path) { const S = _evoState; if (!S?.pick?.custom) return null; const ks = String(path).split('.'); let o = S.pick.custom; for (let i = 0; i < ks.length - 1; i++) { const k = ks[i]; if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[k]; } return [o, ks[ks.length - 1]]; }
// redraw=1: redraw the window (choices that change what is shown); typing never redraws, so the cursor stays
function evoC(path, v, redraw) {
  const t = _evoCPath(path); if (!t) return;
  if (path === 'keepRarity') { t[0][t[1]] = !!v; redraw = 1; } else t[0][t[1]] = v;
  if (/^spells\.\d+\.how$/.test(path)) redraw = 1;
  if (redraw) { _evoRender(); return; }
  const C = _evoState.pick.custom, item = _evoItem();
  if (path === 'name') { const el = document.getElementById('evo-own-name'); if (el && item) el.textContent = C.prefix !== false && String(v).trim() ? '→ ' + String(v).trim() + ' ' + _evoStrip(item.customName || item.name, item.evoPrefix) : ''; }
  const go = document.getElementById('evo-go'); if (go) go.disabled = !String(C.name || '').trim() || !String(C.text || '').trim() || _evoState.busy;
}
function evoCToggle(path, k, on) { const t = _evoCPath(path); if (!t) return; const a = new Set(t[0][t[1]] || []); on ? a.add(k) : a.delete(k); t[0][t[1]] = [...a]; _evoRender(); }
function evoCAdd(list) { const C = _evoState?.pick?.custom; if (!C) return; (C[list] = C[list] || []).push(list === 'spells' ? { how: 'limited', usesMax: 1, recovery: 'dawn' } : { usesMax: 1, recovery: 'dawn' }); _evoRender(); }
function evoCDel(list, i) { const C = _evoState?.pick?.custom; if (!C?.[list]) return; C[list].splice(i, 1); _evoRender(); }
Object.assign(window, { evoC, evoCToggle, evoCAdd, evoCDel });
// quiet: typing in a text box doesn't redraw (keeps the cursor), except the name preview
function evoSet(k, v, quiet) {
  if (!_evoState) return;
  if (k === 'allowAny') { _evoState.allowAny = !!v; _evoState.pick.opt = null; }
  else if (k === 'opt') { _evoState.pick.opt = v; }
  else if (k === 'prop') { _evoState.pick.prop = v || null; _evoState.pick.choice = null; }
  else _evoState.pick[k] = v;
  if (!quiet) _evoRender();
  else if (k === 'newName') {
    const item = _evoItem(), P = _evoProp(_evoState.pick.prop), lbl = document.getElementById('evo-newname')?.previousElementSibling;
    if (item && P && lbl) { const nn = String(v || '').trim(); lbl.textContent = P.name + ' ' + (nn ? _evoStrip(nn, P.name) : _evoStrip(item.customName || item.name, item.evoPrefix)); }
  }
}
window.evoSet = evoSet;
function evoRoll() {
  const S = _evoState, item = _evoItem(); if (!S || !item) return;
  const R = evoOptions(item, S.allowAny), opt = R.opts[S.pick.opt || 0]; if (!opt || opt.kind !== 'complex') return;
  const list = (EVOLVING_ITEMS.props || []).filter(p => p.rarity === opt.rarity);
  const n = 1 + Math.floor(Math.random() * list.length);
  const P = list.find(p => p.roll === n) || list[n - 1];
  S.pick.prop = P.id; S.pick.choice = null;
  _evoRender();
  toast(`Rolled ${n} on ${list[0].die}: ${P.name}`, 'ok');
}
window.evoRoll = evoRoll;
// write to the player's file: fresh copy, retry on a save clash (the player's sheet may be saving at the same moment)
async function _evoWrite(mutate) {
  const S = _evoState; if (!S || S.busy) return null;
  S.busy = true; let last = null, out = null;
  const st = document.getElementById('evo-status'); if (st) { st.style.color = 'var(--text3)'; st.textContent = 'Saving…'; }
  try {
    for (let a = 0; a < 3; a++) {
      try {
        if (a) await new Promise(r => setTimeout(r, 300 * a));
        const { content: c, sha } = await Store.getFile(`${S.charId}.json`);
        const idx = (c.magicItems || []).findIndex(x => x._uid === S.uid);
        if (idx < 0) throw Object.assign(new Error('The item is no longer on this character'), { fatal: true });
        out = mutate(c, idx);
        await Store.putFile(`${S.charId}.json`, c, sha);
        S.c = c;
        try { broadcastCharUpdate(S.charId, 'magicItems'); } catch (e) {}
        try { const f = (typeof _allCharFiles !== 'undefined' ? _allCharFiles : []).find(f => f.id === S.charId); if (f) f.char = c; } catch (e) {}
        try { if (typeof _partyCharCache !== 'undefined' && _partyCharCache[S.charId]) Object.assign(_partyCharCache[S.charId], c); } catch (e) {}
        try { refreshSingleCharacterCard(S.charId, c); } catch (e) {}
        return out;
      } catch (e) {
        last = e;
        if (e.fatal || !(String(e.message || '').includes('409') || e.status === 409)) break;
      }
    }
    throw last || new Error('Unknown error');
  } finally { S.busy = false; }
}
async function evoConfirm() {
  const S = _evoState, item = _evoItem(); if (!S || !item) return;
  const R = evoOptions(item, S.allowAny), opt = R.opts[S.pick.opt || 0]; if (!opt) return;
  const pick = { ...S.pick };
  try {
    const rec = await _evoWrite((c, idx) => {
      // check again on the fresh copy (the player may have changed it since the window opened)
      const R2 = evoOptions(c.magicItems[idx], S.allowAny);
      const o2 = R2.opts.find(o => o.kind === opt.kind && o.rarity === opt.rarity && o.vid === opt.vid);
      if (!o2) throw Object.assign(new Error('The item changed since this window opened - look again'), { fatal: true });
      return evoApply(c, idx, o2, pick);
    });
    S.pick = {};
    _evoRender();
    toast(`${S.charName}'s item is now ${rec.name} (${_evoCap(rec.to)})`, 'ok');
  } catch (e) {
    _evoRender();
    const st = document.getElementById('evo-status'); if (st) { st.style.color = 'var(--red)'; st.textContent = 'Not saved: ' + (e.message || e); }
  }
}
window.evoConfirm = evoConfirm;
async function evoUndoLast() {
  const S = _evoState, item = _evoItem(); if (!S || !item?.evolutions?.length) return;
  const last = item.evolutions[item.evolutions.length - 1];
  try {
    const rec = await _evoWrite((c, idx) => {
      const it = c.magicItems[idx], l2 = it.evolutions?.[it.evolutions.length - 1];
      if (!l2 || l2.id !== last.id) throw Object.assign(new Error('The item changed since this window opened - look again'), { fatal: true });
      return evoUndo(c, idx);
    });
    _evoRender();
    toast(`Undone: ${rec.name} is back to ${_evoCap(rec.from)}`, 'ok');
  } catch (e) {
    _evoRender();
    const st = document.getElementById('evo-status'); if (st) { st.style.color = 'var(--red)'; st.textContent = 'Not saved: ' + (e.message || e); }
  }
}
window.evoUndoLast = evoUndoLast;
