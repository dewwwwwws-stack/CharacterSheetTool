
// ═══════════════════════════════════════════════════════════
// ITEM EFFECTS (step 43): what an item does to the sheet, read from its
// Items.csv text (catalogue field `fx`, per version `versions[].fx`).
//  - fx.p: while the item is active - owned (and attuned, if it needs
//    attunement); weapons, armour and shields while equipped; potions and
//    scrolls never just by being carried.
//  - fx.u: when it is used - a Use button in the item window (potions are
//    drunk: one fewer); lasting parts show under Active Effects until ended
//    or a Long Rest.
// Effects go through the same hooks as spell effects (module 29): AC, Speed,
// flying/climbing/swimming, resistances and immunities, senses, advantage,
// save and skill bonuses, HP maximum, this weapon's attacks. Ability scores,
// initiative and spell attack / save DC have their own hooks here. Effects an
// item already had in its older fields are not repeated.
// Charges and spells cast from items are added to characters' copies, and an
// item's attunement requirement ("by a Wizard") is checked when attuning.
// ═══════════════════════════════════════════════════════════
const _ifxE = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _IFX_AB = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

function _ifxDef(item) { return item?.key && !item.isCustom ? getMagicItemDef(item.key) : null; }
function _ifxVersion(item, def) { return (def?.versions && item?.itemVersion != null) ? def.versions.find(v => String(v.id) === String(item.itemVersion)) : null; }
// The item's effects: the entry's own, with its chosen version's on top
function itemFx(item, def) {
  def = def || _ifxDef(item);
  if (!def) return { p: {}, u: {}, notes: [] };
  const v = _ifxVersion(item, def);
  // a version with its own text (Hawk mask, Greater Healing) follows that text only; the base text describes the
  // first version (and, for some items, every version at once)
  const base = (v && v.desc) ? {} : (def.fx || {});
  const out = {
    p: Object.assign({}, base.p || {}, v?.fx?.p || {}),
    u: Object.assign({}, base.u || {}, v?.fx?.u || {}),
    notes: [...(base.notes || []), ...(v?.fx?.notes || [])],
  };
  // an item that switches between states the wearer picks (Gi of Shifting Seasons: Winter/Spring/Summer/Autumn)
  const M = def.fx?.modes;
  if (M) {
    out.modes = M;
    const m = (M.list || []).find(x => x.id === item?.fxMode);
    if (m) { out.mode = m; Object.assign(out.p, m.p || {}); out.notes.push(...(m.notes || [])); }
  }
  return out;
}
// pick the item's state; "when the gi changes to this season, you gain 1d4 + 4 temporary hit points"
function setItemMode(idx, id) {
  const item = currentChar?.magicItems?.[idx]; if (!item) return;
  const F = itemFx(item); const m = (F.modes?.list || []).find(x => x.id === id);
  if (!id) delete item.fxMode; else item.fxMode = id;
  const msgs = [m ? m.name : 'none'];
  if (m?.enter?.tempHP && itemFxOn(item)) {
    const t = typeof _sfxRoll === 'function' ? _sfxRoll(m.enter.tempHP) : 0;
    const cur = parseInt(currentChar.hp_temp) || 0;
    if (typeof _sfxSetHP === 'function') _sfxSetHP(null, Math.max(cur, t)); else currentChar.hp_temp = Math.max(cur, t);
    msgs.push(`${t} Temporary HP (${m.enter.tempHP})`);
  }
  try { recalcAll(); } catch (e) {}
  try { renderMagicItemsPanel(); } catch (e) {}
  try { if (typeof renderActiveEffects === 'function') renderActiveEffects(); } catch (e) {}
  try { debouncedSave(); } catch (e) {}
  // reopen the item window only if it was open (the pickers on the item row and the main sheet don't open it)
  try { const m = document.getElementById('magic-item-detail-modal'); if (m && !m.classList.contains('hidden')) openMagicItemDetailModal(item); } catch (e) {}
  toast(`${_ifxName(item)}: ${msgs.join(', ')}`, 'ok');
}
window.setItemMode = setItemMode;
function _ifxModeSelect(idx, F, item, css) {
  return `<select class="info-input" title="${_ifxE(F.modes.label || 'Mode')}" onclick="event.stopPropagation()" onchange="setItemMode(${idx}, this.value)" style="width:auto;display:inline-block;font-size:11px;padding:1px 6px;${css || ''}"><option value="">${_ifxE(F.modes.label || 'Mode')}…</option>${(F.modes.list || []).map(m => `<option value="${_ifxE(m.id)}" ${item.fxMode === m.id ? 'selected' : ''}>${_ifxE(m.name)}</option>`).join('')}</select>`;
}
window._ifxModeSelect = _ifxModeSelect;
// notes written for the reader: "conditional fly: While you're holding..." -> "While you're holding..."
const _ifxNoteText = n => String(n).replace(/^(conditional [a-z ]+|permanent increase when used):\s*/i, '');
window.itemFx = itemFx;
// ── a DM edit of a book item keeps what the edit doesn't set itself (28 Oct) ──
// The DM item editor saves a whole new entry: source "DM", no page, no attunement note, no class requirement,
// no wiring. Those come from the book entry unless the edit has its own; the wiring only while the text is the book's.
if (typeof _itOverlay === 'function') {
  const _o = _itOverlay;
  _itOverlay = function (base, o) {
    const r = _o.apply(this, arguments);
    try {
      if (!r || !base || r === base) return r;
      const m = { ...r };
      if ((!m.source || m.source === 'DM') && base.source) m.source = base.source;
      if (m.page == null && base.page != null && m.source === base.source) m.page = base.page;
      if (m.attunement && m.attunementNote == null && base.attunementNote) m.attunementNote = base.attunementNote;
      if (m.attunement && !m.attuneReq && base.attuneReq) m.attuneReq = base.attuneReq;
      if (!m.fx && base.fx && String(m.desc || '').trim() === String(base.desc || '').trim()) m.fx = base.fx;
      return m;
    } catch (e) { return r; }
  };
  window._itOverlay = _itOverlay;
}
// ── Dragon Masks: the one item with a colour version, and any item named "Red Dragon Mask" etc. (DM-made copies) ──
const _IFX_MASK = {
  black: { dmg: 'Acid', extra: 'Water Breathing: you can breathe underwater' },
  blue: { dmg: 'Lightning', extra: "Lingering Shock: a creature you deal Lightning damage to can't take Reactions until its next turn" },
  green: { dmg: 'Poison', extra: 'Water Breathing: you can breathe underwater' },
  red: { dmg: 'Fire', extra: 'Dragon Fire: a creature or flammable object you deal Fire damage to starts burning: 1d6 Fire damage at the start of each of its turns, until a creature within reach takes an action to put it out' },
  white: { dmg: 'Cold', extra: "Winter's Fury: while your Hit Points are at half your maximum or lower, your melee attacks deal an extra 1d8 Cold damage" },
};
function _ifxMaskColour(item) {
  if (!item) return null;
  const m = /^\s*(black|blue|green|red|white) dragon mask\s*$/i.exec(item.key === 'dragon_mask' ? String(item.itemVersion || '') : String(item.name || ''));
  if (m) return m[1].toLowerCase();
  if (/^\s*mask of the dragon queen\s*$/i.test(String(item.name || ''))) return 'queen';
  return item.key === 'dragon_mask' ? '' : null;   // '' = a Dragon Mask with no colour picked yet
}
window._ifxMaskColour = _ifxMaskColour;
function _ifxMaskFx(c) {
  // Mask of the Dragon Queen: "the Damage Absorption from each of the five dragon masks, and five uses of Legendary
  // Resistance"; the one mask whose other properties you use is the player's pick, so those stay a note
  if (c === 'queen') return {
    p: { resist: Object.values(_IFX_MASK).map(t => t.dmg) }, u: {},
    notes: ['Damage Absorption for Acid, Cold, Fire, Lightning and Poison: if you already have Resistance from another source, you have Immunity instead; if you already have Immunity, that damage heals you for half the damage instead',
            'Legendary Resistance (5/day): if you fail a saving throw, you can choose to succeed instead',
            'You can also have the properties of any one of the five dragon masks'],
  };
  const t = _IFX_MASK[c], D = t ? t.dmg : 'the mask\'s damage type', d = D.toLowerCase(), who = c ? c[0].toUpperCase() + c.slice(1) : 'that colour of';
  return {
    p: { ...(t ? { resist: [t.dmg] } : {}), acIf: { ab: 'cha', noArmour: true }, sensesAddIfHas: { darkvision: 60 }, languages: ['Draconic'] },
    u: { senses: { blindsight: 30 } },
    notes: [
      `Damage Absorption: if you already have Resistance to ${D} damage from another source, you have Immunity instead; if you already have Immunity, ${d} damage heals you for half the damage instead`,
      'Draconic Majesty: with no armour, add your Charisma bonus to AC',
      'Dragon Breath: a breath weapon that needs a rest to recharge gains Recharge 6',
      'Dragon Sight: Darkvision 60 ft, or +60 ft if you already have it; once per day, Use for Blindsight 30 ft (5 minutes)',
      `Dragon Tongue: you speak and understand Draconic; Advantage on Charisma checks against ${who} dragons`,
      'Legendary Resistance (1/day): if you fail a saving throw, you can choose to succeed instead',
      ...(t ? [t.extra] : []),
    ],
  };
}
{
  const _o = itemFx;
  itemFx = function (item, def) {
    const r = _o.apply(this, arguments);
    try {
      const c = _ifxMaskColour(item);
      if (c !== null) { const m = _ifxMaskFx(c); return { p: { ...r.p, ...m.p }, u: { ...r.u, ...m.u }, notes: [...r.notes.filter(n => !/^conditional resistance:/i.test(n)), ...m.notes] }; }
    } catch (e) {}
    return r;
  };
  window.itemFx = itemFx;
}
// the mask's once-a-day uses as trackers on the character's copy (added once; the player can delete them)
const _IFX_MASK_RES = [
  { name: 'Legendary Resistance', desc: 'If you fail a saving throw, you can choose to succeed instead.', usesMax: 1, recovery: 'dawn' },
  { name: 'Dragon Sight: Blindsight', desc: 'Blindsight out to 30 feet for 5 minutes.', usesMax: 1, recovery: 'dawn' },
];
function _ifxMaskMend(c) {
  let n = 0;
  (c?.magicItems || []).forEach(it => {
    const c = _ifxMaskColour(it);
    if (c === null || it._ifxMaskRes) return;
    it.grantedResources = it.grantedResources || [];
    (c === 'queen' ? [{ ..._IFX_MASK_RES[0], usesMax: 5 }] : _IFX_MASK_RES).forEach(g => { if (!it.grantedResources.some(x => x.name === g.name)) { it.grantedResources.push({ ...g }); n++; } });
    it._ifxMaskRes = true;
  });
  return n;
}
window._ifxMaskMend = _ifxMaskMend;
if (typeof syncMagicItemGrantedResources === 'function') {
  const _o = syncMagicItemGrantedResources;
  syncMagicItemGrantedResources = function () { try { if (currentChar) _ifxMaskMend(currentChar); } catch (e) {} return _o.apply(this, arguments); };
  window.syncMagicItemGrantedResources = syncMagicItemGrantedResources;
}
// "Darkvision 60 ft, or +60 ft if you already have that sense" - read by the senses calculation
function _ifxSensePartials(sense) {
  const out = [];
  try {
    (currentChar?.magicItems || []).forEach(item => {
      if (!itemFxOn(item)) return;
      const n = itemFx(item).p.sensesAddIfHas?.[sense];
      if (n) out.push({ ft: n, addIfHas: n });
    });
  } catch (e) {}
  return out;
}
window._ifxSensePartials = _ifxSensePartials;
function _ifxConsumable(item) { return /^(potion|scroll)$/i.test(String(item?.type || '').trim()); }
// Is this owned item's passive effect on right now?
function itemFxOn(item) {
  if (!item || item.isCustom) return false;
  if (typeof isAntimagicActive === 'function' && isAntimagicActive()) return false;
  if (_ifxConsumable(item)) return false;
  if (item.attunement && !item.attuned) return false;
  if ((item.isWeapon && !item.isAmmo) || item.isArmour) return !!item.equipped;
  return true;
}
window.itemFxOn = itemFxOn;
const _ifxSkillKey = name => { const s = (typeof SKILLS !== 'undefined' ? SKILLS : []).find(x => x.name.toLowerCase() === String(name).toLowerCase()); return s ? s.key : null; };
const _ifxName = item => (typeof getItemDisplayName === 'function' ? getItemDisplayName(item) : (item.customName || item.name)) || 'Magic item';
// One entry in the spell-effects list for an item's fields
function _ifxEntry(key, name, p, weaponName) {
  const f = {}, st = {};
  ['speed', 'speedMult', 'fly', 'climb', 'swim', 'resist', 'immune', 'condImm', 'advSaves', 'advChecks', 'saveBonus', 'senses', 'resistAll', 'ac', 'burrow', 'vuln', 'initAdv'].forEach(k => { if (p[k] != null) f[k] = p[k]; });
  if (p.armourBonus) f.ac = (f.ac || 0) + p.armourBonus;
  if (p.acBase && !currentChar?.ac_armor_key) {
    const dex = typeof abilityMod === 'function' ? abilityMod(getAbilities().dex) : 0;
    f.acMin = p.acBase + dex;
  }
  if (p.skillBonus) { f.skillBonus = {}; Object.entries(p.skillBonus).forEach(([n, v]) => { const k = _ifxSkillKey(n); if (k) f.skillBonus[k] = v; }); }
  if ((p.wBonus || p.wDice) && weaponName) { f.weapon = true; st.weapon = weaponName; if (p.wBonus) { f.wAtk = p.wBonus; f.wDmg = p.wBonus; } if (p.wDice) f.wDice = p.wDice; }
  // AC only with no armour / no shield (Bracers of Defence wording)
  if (p.acIf && (!p.acIf.noArmour || !currentChar?.ac_armor_key) && (!p.acIf.noShield || !currentChar?.shield)) {
    // "add your Charisma bonus to your Armor Class" (Dragon Mask): the bonus, never a penalty
    const n = p.acIf.ab ? Math.max(0, typeof abilityMod === 'function' ? abilityMod(getAbilities()[p.acIf.ab]) : 0) : p.acIf.n;
    if (n) f.ac = (f.ac || 0) + n;
  }
  // a bonus to ability checks reaches every skill of that ability
  if (p.checkBonus && typeof SKILLS !== 'undefined') {
    f.skillBonus = f.skillBonus || {};
    Object.entries(p.checkBonus).forEach(([ab, n]) => SKILLS.forEach(sk => { if (ab === 'all' || sk.ability === ab) f.skillBonus[sk.key] = (f.skillBonus[sk.key] || 0) + n; }));
  }
  // "+1 bonus to attack and damage rolls" from a ring or similar: every weapon attack
  if (p.allAtk) { f.wAtk = (f.wAtk || 0) + p.allAtk; f.wDmg = (f.wDmg || 0) + p.allAtk; }
  if (p.hpMax) st.hpMax = p.hpMax;
  if (p.hpMaxPerLevel) st.hpMax = (st.hpMax || 0) + p.hpMaxPerLevel * (typeof getLevel === 'function' ? getLevel() : 1);
  return { key, st, f, name, item: true };
}
function _ifxActive() {
  if (!currentChar || window._ifxDisabled) return [];   // _ifxDisabled: test switch
  const out = [];
  (currentChar.magicItems || []).forEach(item => {
    if (!itemFxOn(item)) return;
    const F = itemFx(item);
    if (!Object.keys(F.p).length) return;
    const wName = (item.isWeapon && !item.isAmmo) ? (item.customName || item.name) : null;
    out.push(_ifxEntry('item:' + (item._uid || item.key), _ifxName(item), F.p, wName));
  });
  Object.entries(currentChar._itemUse || {}).forEach(([uid, st]) => {
    if (st && st.on && st.f) out.push(_ifxEntry('itemuse:' + uid, st.name, st.f, st.weapon || null));
  });
  return out;
}
window._ifxActive = _ifxActive;
// every spell-effects hook (module 29) also sees the items
if (typeof _sfxActive === 'function') {
  const _o = _sfxActive;
  _sfxActive = function () { const r = _o.apply(this, arguments); try { return r.concat(_ifxActive()); } catch (e) { return r; } };
  window._sfxActive = _sfxActive;
}
// burrow speed (module 29 only lists climb and swim)
if (typeof _sfxSpeedParts === 'function') {
  const _o = _sfxSpeedParts;
  _sfxSpeedParts = function (parts, walk) {
    const r = _o.apply(this, arguments);
    try {
      const n = _sfxMove('burrow', walk);
      if (n) {
        const cur = parts.find(p => p.label === 'Burrow'), who = ` (${_sfxMoveName('burrow')})`;
        if (!cur) parts.push({ label: 'Burrow', val: n, note: who }); else if (n > cur.val) { cur.val = n; cur.note = who; }
      }
    } catch (e) {}
    return r;
  };
  window._sfxSpeedParts = _sfxSpeedParts;
}
// vulnerability (curses, some armour): set only where you have no state of your own, removed when the item stops applying
if (typeof _sfxDefenses === 'function') {
  const _o = _sfxDefenses;
  _sfxDefenses = function () {
    const r = _o.apply(this, arguments);
    try {
      if (currentChar) {
        const ds = currentChar.damageStates || (currentChar.damageStates = {});
        const want = {};
        _sfxActive().forEach(a => (a.f.vuln || []).forEach(t => { want[String(t).toLowerCase()] = 'vulnerable'; }));
        const prev = currentChar._ifxVulnAuto || {};
        Object.keys(prev).forEach(t => { if (!want[t] && ds[t] === 'vulnerable') delete ds[t]; });
        const mine = {};
        Object.keys(want).forEach(t => { if (prev[t] || !ds[t]) { if (!ds[t] || ds[t] === 'vulnerable') { ds[t] = 'vulnerable'; mine[t] = 1; } } });
        if (Object.keys(mine).length) currentChar._ifxVulnAuto = mine; else delete currentChar._ifxVulnAuto;
      }
    } catch (e) {}
    return r;
  };
  window._sfxDefenses = _sfxDefenses;
}
// Advantage on Initiative: shown on the Initiative stat's formula
if (typeof recalcQuickStats === 'function') {
  const _o = recalcQuickStats;
  recalcQuickStats = function () {
    const r = _o.apply(this, arguments);
    try {
      const who = (typeof _sfxActive === 'function' ? _sfxActive() : []).filter(a => a.f.initAdv).map(a => a.name);
      if (who.length) {
        const tag = ` · Advantage (${who.join(', ')})`;
        ['qs-init', 'disp-init'].forEach(id => { const el = document.getElementById(id); if (el && !String(el.title).includes(tag)) el.title += tag; });
        const f = document.getElementById('qs-init-formula'); if (f && !f.textContent.includes(tag)) f.textContent += tag;
      }
    } catch (e) {}
    return r;
  };
  window.recalcQuickStats = recalcQuickStats;
}
// a bonus to one ability's saving throws ("+1 bonus to Wisdom saving throws")
if (typeof getMagicItemSaveBonusByAbility === 'function') {
  const _o = getMagicItemSaveBonusByAbility;
  getMagicItemSaveBonusByAbility = function (ability) {
    let t = _o.apply(this, arguments);
    try { _ifxPassive('saveBonusAb').forEach(([o]) => { t += (o && o[ability]) || 0; }); } catch (e) {}
    return t;
  };
  window.getMagicItemSaveBonusByAbility = getMagicItemSaveBonusByAbility;
}
// magic ammunition whose bonus was read from its text (the ammo tracker reads this)
if (typeof getMagicItemBonusValue === 'function') {
  const _o = getMagicItemBonusValue;
  getMagicItemBonusValue = function (item) {
    const v = _o.apply(this, arguments);
    try {
      if (!v && item?.isAmmo && !window._ifxDisabled && !(item.attunement && !item.attuned) && !(typeof isAntimagicActive === 'function' && isAntimagicActive()))
        return itemFx(item).p.wBonus || 0;
    } catch (e) {}
    return v;
  };
  window.getMagicItemBonusValue = getMagicItemBonusValue;
}
// +N armour: older copies carry acBonus 'variable' next to weaponBonus 'variable'; the AC total added the word
// itself ("17" + "variable" ...). Copies are mended on load, and the total only ever adds numbers.
function _ifxMendEffects(c) {
  let n = 0;
  (c?.magicItems || []).forEach(it => {
    const e = it.effects;
    if (e && e.acBonus === 'variable' && it.isArmour) { delete e.acBonus; if (e.weaponBonus === undefined) e.weaponBonus = 'variable'; n++; }
  });
  return n;
}
window._ifxMendEffects = _ifxMendEffects;
if (typeof getMagicItemACBonus === 'function') {
  const _o = getMagicItemACBonus;
  getMagicItemACBonus = function () {
    try { _ifxMendEffects(currentChar); } catch (e) {}
    const v = _o.apply(this, arguments);
    return typeof v === 'number' ? v : (parseInt(v) || 0);
  };
  window.getMagicItemACBonus = getMagicItemACBonus;
}
// ── DM-edited items: wiring their own text calls for (tooling/items_audit/tools/dmfix.py, reviewed 27 Oct) ──
// Each fix carries a hash of the DM text it was made from and applies only while that text is unchanged, so a later
// DM edit always wins. The catalogue gets fixed copies; the DM's own data is never changed.
let DM_ITEM_FIXES = {};
try { DM_ITEM_FIXES = JSON.parse(document.getElementById('data-item-dm-fixes')?.textContent || '{}'); } catch (e) {}
window.DM_ITEM_FIXES = DM_ITEM_FIXES;
function _ifxHash(s) { let x = 0; for (const ch of String(s || '')) x = (x * 33 + ch.codePointAt(0)) >>> 0; return x; }
function _ifxApplyDmFix(entry) {
  const f = DM_ITEM_FIXES[entry?.key];
  if (!f || entry._dmFix || !(_dmItemOverrides || {})[entry.key] || _ifxHash(entry.desc) !== f.h) return entry;
  const c = { ...entry, _dmFix: true };
  if (f.effects) c.effects = { ...(entry.effects || {}), ...f.effects };
  if (f.charges) c.charges = { ...(entry.charges || {}), ...f.charges };
  if (f.fx) {
    const b = entry.fx || {};
    c.fx = { p: { ...(b.p || {}), ...(f.fx.p || {}) }, u: { ...(b.u || {}), ...(f.fx.u || {}) }, notes: [...(b.notes || []), ...(f.fx.notes || [])] };
  }
  if (f.spells) {
    const have = new Set((entry.grantedSpells || []).map(g => String(g.spellName).toLowerCase()));
    c.grantedSpells = [...(entry.grantedSpells || []), ...f.spells.filter(g => !have.has(String(g.spellName).toLowerCase()))];
  }
  return c;
}
if (typeof getEffectiveMagicItemsCatalog === 'function') {
  const _o = getEffectiveMagicItemsCatalog;
  getEffectiveMagicItemsCatalog = function () {
    const m = _o.apply(this, arguments);
    try {
      if (m && !m._ifxDmFixed) {
        m.forEach((e, i) => {
          const c = _ifxApplyDmFix(e);
          if (c !== e) { m[i] = c; if (typeof _miCatCache !== 'undefined' && _miCatCache?.byKey) _miCatCache.byKey.set(c.key, c); }
        });
        Object.defineProperty(m, '_ifxDmFixed', { value: true });
      }
    } catch (e) {}
    return m;
  };
  window.getEffectiveMagicItemsCatalog = getEffectiveMagicItemsCatalog;
}
// characters' copies made before the fix get the effects the fix adds (keys the copy doesn't already have)
function _ifxMendDmCopies(c) {
  let n = 0;
  (c?.magicItems || []).forEach(it => {
    const f = DM_ITEM_FIXES[it.key]; if (!f || !f.effects) return;
    const d = typeof getMagicItemDef === 'function' ? getMagicItemDef(it.key) : null;
    if (!d || !d._dmFix) return;
    it.effects = it.effects || {};
    Object.entries(f.effects).forEach(([k, v]) => { if (it.effects[k] === undefined) { it.effects[k] = JSON.parse(JSON.stringify(v)); n++; } });
  });
  return n;
}
window._ifxMendDmCopies = _ifxMendDmCopies;
// "Gain proficiency in X; if you already have proficiency, gain expertise instead" (Amulet of the Watcher)
if (typeof syncMagicItemGrantedProficiencies === 'function') {
  const _o = syncMagicItemGrantedProficiencies;
  syncMagicItemGrantedProficiencies = function () {
    try { if (currentChar) _ifxMendDmCopies(currentChar); } catch (e) {}
    const r = _o.apply(this, arguments);
    try {
      if (currentChar && !(typeof isAntimagicActive === 'function' && isAntimagicActive())) {
        const gs = currentChar._magicItemGrantedSkills || (currentChar._magicItemGrantedSkills = []);
        const ge = currentChar._magicItemGrantedExpertise || (currentChar._magicItemGrantedExpertise = []);
        (currentChar.magicItems || []).forEach(item => {
          if (item.attunement && !item.attuned) return;
          (item.effects?.skillProfOrExpert || []).forEach(k => {
            if (!currentChar.skill_profs[k]) { currentChar.skill_profs[k] = true; gs.push(k); }
            else if (!gs.includes(k) && !currentChar.skill_expert[k]) { currentChar.skill_expert[k] = true; ge.push(k); }
          });
        });
        // languages from an item's text (Dragon Mask: "You can speak and understand Draconic")
        const gl = currentChar._magicItemGrantedLanguages || (currentChar._magicItemGrantedLanguages = []);
        if (!currentChar.languageProfs) currentChar.languageProfs = {};
        (currentChar.magicItems || []).forEach(item => {
          if (!itemFxOn(item)) return;
          (itemFx(item).p.languages || []).forEach(n => {
            const k = typeof toolProfKey === 'function' ? toolProfKey(n) : String(n).toLowerCase();
            if (!currentChar.languageProfs[k]) { currentChar.languageProfs[k] = true; gl.push(k); }
          });
        });
      }
    } catch (e) {}
    return r;
  };
  window.syncMagicItemGrantedProficiencies = syncMagicItemGrantedProficiencies;
}
// Passive fields of every active item, with the item's name (for the hooks below)
function _ifxPassive(field) {
  const out = [];
  if (window._ifxDisabled) return out;
  (currentChar?.magicItems || []).forEach(item => { if (!itemFxOn(item)) return; const v = itemFx(item).p[field]; if (v != null) out.push([v, _ifxName(item)]); });
  Object.values(currentChar?._itemUse || {}).forEach(st => { if (st?.on && st.f?.[field] != null) out.push([st.f[field], st.name]); });
  return out;
}

// ── ability scores: "your Strength score is 19"; potions only when drunk ──
{
  const _o = getMagicItemAbilityOverrides;
  getMagicItemAbilityOverrides = function () {
    if (typeof isAntimagicActive === 'function' && isAntimagicActive()) return {};
    ensureMagicItems();
    const KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'], out = {};
    const take = (ab, val) => { if (val > 0 && (!out[ab] || val > out[ab])) out[ab] = val; };
    currentChar.magicItems.forEach(item => {
      if (!item.effects?.scoresOverride || _ifxConsumable(item)) return;   // a carried potion does nothing
      if (item.attunement && !item.attuned) return;
      item.effects.scoresOverride.forEach((val, i) => take(KEYS[i], val));
    });
    _ifxPassive('scores').forEach(([o]) => Object.entries(o).forEach(([ab, v]) => take(ab, v)));
    return out;
  };
  window.getMagicItemAbilityOverrides = getMagicItemAbilityOverrides;
}
// "your Constitution increases by 2, to a maximum of 20"
if (typeof getClassCapstoneAbilityBonus === 'function') {
  const _o = getClassCapstoneAbilityBonus;
  getClassCapstoneAbilityBonus = function (ab) {
    const r = _o.apply(this, arguments);
    try {
      _ifxPassive('scoreInc').forEach(([o, name]) => {
        const v = o[ab]; if (!v) return;
        r.add += v[0]; r.max = Math.max(r.max || 0, v[1] || 20); r.label = r.label ? r.label + ', ' + name : name;
      });
    } catch (e) {}
    return r;
  };
  window.getClassCapstoneAbilityBonus = getClassCapstoneAbilityBonus;
}
// recalcAll never re-ran computeAbilities, so attuning, equipping or drinking an
// item that sets or raises a score showed nothing until the sheet was reopened.
// Re-run it whenever the item score sources change.
if (typeof recalcAll === 'function' && typeof computeAbilities === 'function') {
  const _o = recalcAll; let _last = null;
  recalcAll = function () {
    try {
      if (currentChar) {
        const sig = JSON.stringify([getMagicItemAbilityOverrides(), getMagicItemAbilityMaxima(),
          ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(a => getClassCapstoneAbilityBonus(a))]);
        if (_last !== null && sig !== _last) {
          computeAbilities();
          if (typeof renderAbilityBlock === 'function') renderAbilityBlock();
        }
        _last = sig;
      }
    } catch (e) {}
    return _o.apply(this, arguments);
  };
  window.recalcAll = recalcAll;
}
// ── initiative ──
if (typeof getClassInitiativeBonus === 'function') {
  const _o = getClassInitiativeBonus;
  getClassInitiativeBonus = function () {
    const r = _o.apply(this, arguments);
    try { _ifxPassive('init').forEach(([v, name]) => { r.total += v; r.parts.push(`${name} +${v}`); }); } catch (e) {}
    return r;
  };
  window.getClassInitiativeBonus = getClassInitiativeBonus;
}
// ── spell attack / save DC ──
{
  const _a = getMagicItemSpellAtkBonus, _d = getMagicItemSpellDCBonus;
  getMagicItemSpellAtkBonus = function () { let t = _a.apply(this, arguments); try { _ifxPassive('spellAtk').forEach(([v]) => { t += v; }); } catch (e) {} return t; };
  getMagicItemSpellDCBonus = function () { let t = _d.apply(this, arguments); try { _ifxPassive('spellDC').forEach(([v]) => { t += v; }); } catch (e) {} return t; };
  window.getMagicItemSpellAtkBonus = getMagicItemSpellAtkBonus; window.getMagicItemSpellDCBonus = getMagicItemSpellDCBonus;
}
// ── advantage on a skill ──
if (typeof getSkillAdvantageSources === 'function') {
  const _o = getSkillAdvantageSources;
  getSkillAdvantageSources = function (skillKey) {
    const r = _o.apply(this, arguments);
    try {
      const sk = SKILLS.find(s => s.key === skillKey); if (!sk) return r;
      _ifxPassive('skillAdv').forEach(([list, name]) => { if (list.includes(sk.name.toLowerCase()) && !r.includes(name)) r.push(name); });
    } catch (e) {}
    return r;
  };
  window.getSkillAdvantageSources = getSkillAdvantageSources;
}
// ── this weapon: "use your Wisdom modifier instead", conditional extra damage as a note ──
// a "weapon of your choice" item's form before one is picked (the form list still lets the player change it)
const ITEM_DEFAULT_WEAPON = { blade_of_the_chosen: 'scimitar' };
// ...and which forms it may take, where its own text is narrower than its type ("a Melee Simple or Martial weapon")
window.ITEM_WEAPON_TYPE = { blade_of_the_chosen: 'weapon (any melee)' };
if (typeof addMagicItemToCharacter === 'function') {
  const _o = addMagicItemToCharacter;
  addMagicItemToCharacter = function (char, key) {
    const r = _o.apply(this, arguments);
    try { if (r?.added && r.item && !r.item.weaponKey && ITEM_DEFAULT_WEAPON[r.item.key]) r.item.weaponKey = ITEM_DEFAULT_WEAPON[r.item.key]; } catch (e) {}
    return r;
  };
  window.addMagicItemToCharacter = addMagicItemToCharacter;
}
if (typeof syncMagicWeaponsToInventory === 'function') {
  const _o = syncMagicWeaponsToInventory;
  syncMagicWeaponsToInventory = function () {
    // an item that is its own weapon (no weapon on the sheet to base it on, e.g. bolas): give it its own key
    try {
      (currentChar?.magicItems || []).forEach(item => {
        if (item.weaponKey || !item.isWeapon) return;
        const ws = itemFx(item).p.wSelf; if (ws) item.weaponKey = ws.key;
        else if (ITEM_DEFAULT_WEAPON[item.key]) item.weaponKey = ITEM_DEFAULT_WEAPON[item.key];
      });
    } catch (e) {}
    const r = _o.apply(this, arguments);
    try {
      (currentChar?.magicItems || []).forEach(item => {
        const e = (currentChar.weapons || []).find(w => w._fromMagicItem && w._fromMagicItem === item._uid); if (!e) return;
        const ws = itemFx(item).p.wSelf;
        if (ws && e.weaponKey === ws.key) e.damageLines = [{ count: ws.count, die: ws.die, type: ws.type, bonus: 0 }];
        const ab = itemFx(item).p.wAbility;
        if (ab) e.abilityOverride = ab; else if (e._ifxAbility) delete e.abilityOverride;
        if (ab) e._ifxAbility = true; else delete e._ifxAbility;
      });
    } catch (e) {}
    return r;
  };
  window.syncMagicWeaponsToInventory = syncMagicWeaponsToInventory;
}
if (typeof calcWeaponAttack === 'function') {
  const _o = calcWeaponAttack;
  calcWeaponAttack = function (entry) {
    const r = _o.apply(this, arguments);
    try {
      // "whenever you hit with an unarmed strike, the target takes an additional 2 fire damage" (Gi, Summer)
      // ...on every unarmed strike: Unarmed Strike itself and natural weapons that are unarmed strikes (Talons, Claws)
      if (entry?.weaponKey === 'unarmed_strike' || r.phbWeapon?.unarmed) (currentChar?.magicItems || []).forEach(it => {
        if (!itemFxOn(it)) return; const P = itemFx(it).p;
        if (P.unarmedDmg) r.dmgStr = `${r.dmgStr} + ${P.unarmedDmg}`;
        (P.unarmedNotes || []).forEach(n => { r.notes = r.notes || []; r.notes.push(n); });
      });
      if (entry?._fromMagicItem) {
        const item = (currentChar.magicItems || []).find(i => i._uid === entry._fromMagicItem);
        const notes = item && itemFxOn(item) ? (itemFx(item).p.wNotes || []) : [];
        if (notes.length) { r.notes = r.notes || []; notes.forEach(n => r.notes.push(n)); }
        // a save attack like a save cantrip (Magebane Bolas: "Strength saving throw (DC = 8 + Dex + Prof)"):
        // the attacks list shows the DC instead of a to-hit bonus
        const sa = item && itemFxOn(item) ? itemFx(item).p.wSaveAtk : null;
        if (sa) {
          const m = abilityMod(getAbilities()[sa.dcAb]), pr = getProf();
          r.saveDC = 8 + m + pr; r.saveLabel = sa.save.toUpperCase() + ' Save';
          r.saveBreakdown = `8 (base) + ${sa.dcAb.toUpperCase()} mod (${m >= 0 ? '+' : ''}${m}) + Proficiency (+${pr}) = DC ${r.saveDC}`;
          if (sa.dmg) r.dmgStr = sa.dmg;
          r.saveRange = sa.range || null;
          if (sa.note) { r.notes = r.notes || []; r.notes.push(sa.note); }
        }
      }
    } catch (e) {}
    return r;
  };
  window.calcWeaponAttack = calcWeaponAttack;
}

// ── charges and spells reach characters' copies ──
function _ifxSyncOwned() {
  if (!currentChar) return false;
  // wait for the DM's item edits: an item the DM has edited follows the DM's version, not the book's
  if (typeof _dmItemsLoadedOnce !== 'undefined' && !_dmItemsLoadedOnce) return false;
  let changed = false;
  // copies made before a DM-item fix get the effects it adds (Amulet of the Watcher's Perception)
  try {
    if (typeof _ifxMendDmCopies === 'function' && _ifxMendDmCopies(currentChar)) {
      changed = true;
      if (typeof syncMagicItemGrantedProficiencies === 'function') syncMagicItemGrantedProficiencies();
      if (typeof renderSkillsBlock === 'function') renderSkillsBlock();
    }
  } catch (e) {}
  if (!currentChar.customResources) currentChar.customResources = [];
  (currentChar.magicItems || []).forEach(item => {
    const def = _ifxDef(item); if (!def || !item._uid) return;
    const v = _ifxVersion(item, def);
    const ch = v?.charges || def.charges;
    // a tracker this sync made earlier follows the item's current version (it can be made before the version is set)
    if (ch?.max && item._resourceId === 'item_' + item._uid) {
      const r = currentChar.customResources.find(x => x.id === item._resourceId && x._fromMagicItem === item._uid);
      if (r && (r.max !== ch.max || (ch.recovery && r.recovery !== ch.recovery))) {
        r.max = ch.max; if (ch.recovery) r.recovery = ch.recovery; r.recoveryNote = ch.recoveryNote || '';
        if (typeof r.used === 'number' && r.used > r.max) r.used = r.max;
        changed = true;
      }
    }
    if (ch?.max && !item._resourceId) {
      const id = 'item_' + item._uid;
      if (!currentChar.customResources.some(r => r.id === id))
        currentChar.customResources.push({ id, name: def.name === item.name ? def.name : (item.customName || item.name), desc: '', max: ch.max, recovery: ch.recovery || 'dawn', recoveryNote: ch.recoveryNote || '', _fromMagicItem: item._uid });
      item._resourceId = id; changed = true;
    }
    const gsList = v?.grantedSpells || def.grantedSpells || [];
    if (gsList.length) {
      if (!Array.isArray(item.grantedSpells)) item.grantedSpells = [];
      gsList.forEach(gs => {
        if (item.grantedSpells.some(g => (g.spellName || '').toLowerCase() === (gs.spellName || '').toLowerCase())) return;
        const out = { ...gs };
        if (out.grantType === 'limited') {
          const rid = 'item_' + item._uid + '_' + (out.spellName || '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
          if (!currentChar.customResources.some(r => r.id === rid))
            currentChar.customResources.push({ id: rid, name: `${item.customName || item.name}: ${out.spellName}`, desc: '', max: out.usesMax || 1, recovery: out.recovery || 'long', _fromMagicItem: item._uid });
          out._resourceId = rid;
        }
        item.grantedSpells.push(out); changed = true;
      });
    }
  });
  return changed;
}
window._ifxSyncOwned = _ifxSyncOwned;
if (typeof syncMagicItemGrantedResources === 'function') {
  const _o = syncMagicItemGrantedResources;
  syncMagicItemGrantedResources = function () { const r = _o.apply(this, arguments); try { _ifxSyncOwned(); } catch (e) { console.error('item charges/spells', e); } return r; };
  window.syncMagicItemGrantedResources = syncMagicItemGrantedResources;
}
// The spell list reads the owned copies, so bring them up to date first (the read-only preview and
// Atlas copy draw the Spells page without going through the inventory sync)
if (typeof getMagicItemGrantedSpells === 'function') {
  const _o = getMagicItemGrantedSpells;
  getMagicItemGrantedSpells = function () { try { _ifxSyncOwned(); } catch (e) {} return _o.apply(this, arguments); };
  window.getMagicItemGrantedSpells = getMagicItemGrantedSpells;
}
// When the DM's item edits arrive after the sheet is drawn, redraw if they change what an owned item does
if (typeof loadDMItemOverrides === 'function') {
  const _o = loadDMItemOverrides;
  const sig = () => { try { return JSON.stringify((currentChar?.magicItems || []).map(i => itemFx(i).p)); } catch (e) { return ''; } };
  loadDMItemOverrides = function () {
    const before = currentChar ? sig() : null, who = currentChar;
    const after = () => {
      try {
        if (!currentChar || currentChar !== who) return;
        const synced = _ifxSyncOwned();
        if (synced || sig() !== before) { computeAbilities(); recalcAll(); }
      } catch (e) {}
    };
    const r = _o.apply(this, arguments);
    if (r && typeof r.then === 'function') return r.then(x => { after(); return x; });
    after(); return r;
  };
  window.loadDMItemOverrides = loadDMItemOverrides;
}

// ── attunement requirement ("by a Wizard", "by a Spellcaster", "by a Creature of Good Alignment") ──
function itemAttuneReqMet(req) {
  if (!req || !currentChar) return { ok: true };
  const why = 'Requires attunement ' + String(req.text || '').replace(/^by/i, 'by');
  if (req.classes && req.classes.length && !req.classes.some(c => typeof hasClass === 'function' && hasClass(c))) return { ok: false, why };
  if (req.spellcaster) {
    let caster = false;
    try { caster = (typeof getCharSpellClasses === 'function' && getCharSpellClasses().length > 0) || (typeof calcSpellStats === 'function' && !!calcSpellStats()?.ability); } catch (e) {}
    if (!caster) return { ok: false, why };
  }
  if (req.species && !String(currentChar.race || '').toLowerCase().includes(req.species)) {
    const rn = (typeof PHB_RACES !== 'undefined' && PHB_RACES[currentChar.race]?.name) || '';
    if (!rn.toLowerCase().includes(req.species)) return { ok: false, why };
  }
  if (req.alignment && !String(currentChar.alignment || '').toLowerCase().includes(req.alignment)) return { ok: false, why };
  return { ok: true };
}
window.itemAttuneReqMet = itemAttuneReqMet;
{
  const _o = toggleAttunement;
  toggleAttunement = function (idx) {
    const item = currentChar?.magicItems?.[idx];
    if (item && !item.attuned && !(typeof isDM !== 'undefined' && isDM)) {
      const def = _ifxDef(item);
      const chk = itemAttuneReqMet(def?.attuneReq);
      if (!chk.ok) { toast(`${item.name}: ${chk.why}`, 'warn'); return; }
    }
    return _o.apply(this, arguments);
  };
  window.toggleAttunement = toggleAttunement;
}

// ── using an item: potions are drunk, "for 1 hour" effects switched on ──
function _ifxLasting(u) { const o = { ...u }; delete o.heal; delete o.tempHP; return o; }
function useMagicItem(idx) {
  const item = currentChar?.magicItems?.[idx]; if (!item) return;
  const F = itemFx(item);
  const u = F.u || {};
  const msgs = [];
  if (u.heal) {
    const roll = typeof _sfxRoll === 'function' ? _sfxRoll(u.heal) : 0;
    const max = parseInt(currentChar.hp_max) || 0, cur = parseInt(currentChar.hp_current) || 0;
    const now = max ? Math.min(max, cur + roll) : cur + roll;
    if (typeof _sfxSetHP === 'function') _sfxSetHP(now, null); else currentChar.hp_current = now;
    msgs.push(`regained ${roll} HP (${u.heal})`);
  }
  if (u.tempHP) {
    const t = typeof _sfxRoll === 'function' ? _sfxRoll(u.tempHP) : (+u.tempHP || 0);
    const cur = parseInt(currentChar.hp_temp) || 0;
    if (typeof _sfxSetHP === 'function') _sfxSetHP(null, Math.max(cur, t)); else currentChar.hp_temp = Math.max(cur, t);
    msgs.push(`${t} Temporary HP`);
  }
  const lasting = _ifxLasting(u);
  if (Object.keys(lasting).length) {
    if (!currentChar._itemUse) currentChar._itemUse = {};
    const id = (item._uid || item.key) + (_ifxConsumable(item) ? ':' + Date.now().toString(36) : '');
    currentChar._itemUse[id] = { on: true, name: _ifxName(item), f: lasting, ...((item.isWeapon && !item.isAmmo) ? { weapon: item.customName || item.name } : {}) };
    msgs.push('active until you end it or take a Long Rest');
  }
  if (_ifxConsumable(item)) {
    const q = Math.max(1, parseInt(item.quantity) || 1);
    if (q > 1) item.quantity = q - 1;
    else if (typeof removeMagicItem === 'function') { removeMagicItem(idx); }
  }
  try { closeModal('magic-item-detail-modal'); } catch (e) {}
  try { renderMagicItemsPanel(); } catch (e) {}
  try { recalcAll(); } catch (e) {}
  try { if (typeof renderActiveEffects === 'function') renderActiveEffects(); } catch (e) {}
  try { debouncedSave(); } catch (e) {}
  toast(`${_ifxName(item)}: ${msgs.join(', ') || 'used'}`, 'ok');
}
window.useMagicItem = useMagicItem;
function endItemUse(id) {
  if (currentChar?._itemUse) delete currentChar._itemUse[id];
  try { recalcAll(); } catch (e) {}
  try { if (typeof renderActiveEffects === 'function') renderActiveEffects(); } catch (e) {}
  try { debouncedSave(); } catch (e) {}
}
window.endItemUse = endItemUse;
if (typeof doLongRest === 'function') {
  const _o = doLongRest;
  doLongRest = function () { if (currentChar) currentChar._itemUse = {}; return _o.apply(this, arguments); };
  window.doLongRest = doLongRest;
}
if (typeof renderActiveEffects === 'function') {
  const _o = renderActiveEffects;
  renderActiveEffects = function () {
    const r = _o.apply(this, arguments);
    try {
      const panel = document.getElementById('active-effects-panel'), strip = document.getElementById('active-effects-strip');
      document.getElementById('ifx-box')?.remove();
      const U = Object.entries(currentChar?._itemUse || {}).filter(([, s]) => s?.on);
      // items whose state the wearer picks (Gi of Shifting Seasons): a small picker on the main sheet too
      const MI = (currentChar?.magicItems || []).map((it, i) => ({ it, i, F: itemFx(it) })).filter(x => x.F.modes && itemFxOn(x.it));
      document.getElementById('ifx-mode-box')?.remove();
      if (panel && strip && MI.length) {
        panel.style.display = '';
        const mh = `<div id="ifx-mode-box" style="margin-top:8px;border-top:1px solid var(--border);padding-top:8px">` + MI.map(({ it, i, F }) => {
          const m = F.mode, sum = m ? [...itemFxSummary(m.p || {}), ...(m.notes || []).map(n => n.replace(/^[A-Z][a-z]+: /, ''))] : [];
          return `<div style="border:1px solid var(--accent);border-radius:var(--radius);padding:6px 8px;margin-bottom:6px;background:var(--bg3)">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="font-family:var(--font-body);font-size:13px;color:var(--accent);font-weight:600;cursor:pointer" onclick="openMagicItemDetailModal(currentChar.magicItems[${i}])">${_ifxE(_ifxName(it))}</span>
            ${_ifxModeSelect(i, F, it, 'margin-left:auto')}</div>
            ${sum.length ? `<div style="font-family:var(--font-body);font-size:12px;color:var(--text2);line-height:1.5;margin-top:3px">${sum.map(_ifxE).join(' · ')}</div>` : `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text3);margin-top:3px">Pick a ${_ifxE((F.modes.label || 'mode').toLowerCase())}</div>`}</div>`;
        }).join('') + '</div>';
        (document.getElementById('sfx-box') || strip).insertAdjacentHTML('afterend', mh);
      }
      if (panel && strip && U.length) {
        const html = `<div id="ifx-box" style="margin-top:8px;border-top:1px solid var(--border);padding-top:8px">
          <div style="font-family:var(--font-ui);font-size:9px;font-weight:600;letter-spacing:.5px;color:var(--text3);text-transform:uppercase;margin-bottom:6px">Item effects</div>` +
          U.map(([id, s]) => `<div style="border:1px solid var(--gold);border-radius:var(--radius);padding:6px 8px;margin-bottom:6px;background:var(--bg3)">
            <div style="display:flex;align-items:center;gap:6px"><span style="font-family:var(--font-body);font-size:13px;color:var(--gold);font-weight:600">${_ifxE(s.name)}</span>
            <button class="tbtn" style="margin-left:auto;font-size:9px;padding:1px 8px;color:var(--red);border-color:var(--red)" onclick="endItemUse('${_ifxE(id).replace(/'/g, "\\'")}')">End</button></div>
            <div style="font-family:var(--font-body);font-size:12px;color:var(--text2);line-height:1.5;margin-top:3px">${itemFxSummary(s.f).map(_ifxE).join(' · ')}</div></div>`).join('') + '</div>';
        panel.style.display = '';
        (document.getElementById('sfx-box') || strip).insertAdjacentHTML('afterend', html);
      }
    } catch (e) {}
    return r;
  };
  window.renderActiveEffects = renderActiveEffects;
}

// ── what the sheet does with an item, in words (item window) ──
function itemFxSummary(p) {
  const L = [], sg = n => (n >= 0 ? '+' : '') + n;
  if (!p) return L;
  if (p.ac) L.push(`AC ${sg(p.ac)}`);
  if (p.armourBonus) L.push(`armour ${sg(p.armourBonus)} AC`);
  if (p.acBase) L.push(`base AC ${p.acBase} + Dex without armour`);
  if (p.saveBonus) L.push(`saving throws ${sg(p.saveBonus)}`);
  Object.entries(p.saveBonusAb || {}).forEach(([a, v]) => L.push(`${_IFX_AB[a]} saving throws ${sg(v)}`));
  Object.entries(p.checkBonus || {}).forEach(([a, v]) => L.push(`${a === 'all' ? 'ability checks' : _IFX_AB[a] + ' checks'} ${sg(v)}`));
  if (p.acIf) L.push(`AC ${p.acIf.ab ? '+' + p.acIf.ab.toUpperCase() + ' bonus' : sg(p.acIf.n)} ${p.acIf.noArmour && p.acIf.noShield ? 'with no armour or shield' : p.acIf.noArmour ? 'with no armour' : 'with no shield'}`);
  if (p.allAtk) L.push(`all weapon attacks ${sg(p.allAtk)} to hit and damage`);
  if (p.wBonus) L.push(`this weapon ${sg(p.wBonus)} to hit and damage`);
  if (p.wDice) L.push(`this weapon +${p.wDice[0]}d${p.wDice[1]} ${p.wDice[2]}`);
  if (p.wAbility) L.push(`this weapon uses ${_IFX_AB[p.wAbility]}`);
  if (p.spellAtk) L.push(`spell attack ${sg(p.spellAtk)}`);
  if (p.spellDC) L.push(`spell save DC ${sg(p.spellDC)}`);
  Object.entries(p.scores || {}).forEach(([a, v]) => L.push(`${_IFX_AB[a]} ${v}`));
  Object.entries(p.scoreInc || {}).forEach(([a, v]) => L.push(`${_IFX_AB[a]} +${v[0]} (max ${v[1]})`));
  if (p.speed) L.push(`Speed ${sg(p.speed)} ft`);
  if (p.speedMult) L.push(`Speed ×${p.speedMult}`);
  ['fly', 'climb', 'swim', 'burrow'].forEach(k => { if (p[k]) L.push(`${k[0].toUpperCase() + k.slice(1)} ${p[k] === 'walk' ? '= Speed' : p[k] + ' ft'}`); });
  Object.entries(p.senses || {}).forEach(([s, ft]) => L.push(`${s[0].toUpperCase() + s.slice(1)} ${ft} ft`));
  if (p.resist?.length) L.push(`resistance: ${p.resist.join(', ')}`);
  if (p.resistAll) L.push('resistance to all damage');
  if (p.immune?.length) L.push(`immunity: ${p.immune.join(', ')}`);
  if (p.condImm?.length) L.push(`can't be ${p.condImm.join(', ')}`);
  if (p.vuln?.length) L.push(`vulnerable: ${p.vuln.join(', ')}`);
  if (p.advSaves?.length) L.push(`advantage on ${p.advSaves.includes('all') ? 'saving throws' : p.advSaves.map(a => _IFX_AB[a]).join(', ') + ' saves'}`);
  if (p.advChecks?.length) L.push(`advantage on ${p.advChecks.map(a => _IFX_AB[a]).join(', ')} checks`);
  if (p.skillAdv?.length) L.push(`advantage on ${p.skillAdv.join(', ')}`);
  Object.entries(p.skillBonus || {}).forEach(([s, v]) => L.push(`${s} ${sg(v)}`));
  if (p.init) L.push(`Initiative ${sg(p.init)}`);
  if (p.initAdv) L.push('advantage on Initiative');
  if (p.hpMax) L.push(`HP maximum ${sg(p.hpMax)}`);
  if (p.hpMaxPerLevel) L.push(`HP maximum +${p.hpMaxPerLevel === 2 ? 'twice ' : ''}your level`);
  if (p.heal) L.push(`heals ${p.heal}`);
  if (p.tempHP) L.push(`${p.tempHP} Temporary HP`);
  (p.wNotes || []).forEach(n => L.push('this weapon ' + n));
  return L;
}
window.itemFxSummary = itemFxSummary;
{
  const _o = openMagicItemDetailModal;
  openMagicItemDetailModal = function (keyOrItem) {
    const r = _o.apply(this, arguments);
    try {
      const item = (typeof keyOrItem === 'string') ? getMagicItemDef(keyOrItem) : keyOrItem;
      const body = document.getElementById('mi-detail-body');
      if (!item || !body || !document.getElementById('magic-item-detail-modal') || document.getElementById('magic-item-detail-modal').classList.contains('hidden')) return r;
      const def = item._uid ? _ifxDef(item) : item;
      const F = item._uid ? itemFx(item, def) : { p: Object.assign({}, def?.fx?.p || {}), u: Object.assign({}, def?.fx?.u || {}), notes: def?.fx?.notes || [], modes: def?.fx?.modes };
      const P = itemFxSummary(F.p), U = itemFxSummary(F.u);
      let html = '';
      const NOTES = (F.notes || []).map(_ifxNoteText);
      if (P.length || U.length || def?.attuneReq || F.modes || NOTES.length) {
        const idx = item._uid ? (currentChar?.magicItems || []).indexOf(item) : -1;
        const on = item._uid ? itemFxOn(item) : null;
        html += `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)"><div class="field-label" style="margin-bottom:4px">On the sheet</div>`;
        if (P.length) html += `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text2);line-height:1.6">${P.map(_ifxE).join(' · ')}${on === false ? ` <span style="color:var(--amber)">(not active: ${item.attunement && !item.attuned ? 'not attuned' : (item.isWeapon || item.isArmour) && !item.equipped ? 'not equipped' : 'used up when drunk/read'})</span>` : ''}</div>`;
        if (U.length) html += `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text2);line-height:1.6;margin-top:4px">When used: ${U.map(_ifxE).join(' · ')}</div>`;
        if (F.modes && idx !== -1) html += `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text2);margin-top:6px">${_ifxE(F.modes.label || 'Mode')}: <select class="info-input" style="width:auto;display:inline-block;font-size:11px;padding:2px 6px" onchange="setItemMode(${idx}, this.value)"><option value="">- choose -</option>${(F.modes.list || []).map(m => `<option value="${_ifxE(m.id)}" ${item.fxMode === m.id ? 'selected' : ''}>${_ifxE(m.name)}</option>`).join('')}</select></div>`;
        else if (F.modes) html += `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text3);margin-top:4px">${_ifxE(F.modes.label || 'Mode')}: pick one once the item is on your character</div>`;
        if (NOTES.length) html += `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text2);line-height:1.5;margin-top:6px"><span style="color:var(--text3)">Not automatic:</span><ul style="margin:2px 0 0 16px;padding:0">${NOTES.map(n => `<li>${_ifxE(n)}</li>`).join('')}</ul></div>`;
        if (U.length && idx !== -1) html += `<button class="tbtn" style="margin-top:6px;font-size:11px;color:var(--accent);border-color:var(--accent)" onclick="useMagicItem(${idx})">✦ ${_ifxConsumable(item) ? 'Use (drink/read)' : 'Use'}</button>`;
        if (def?.attuneReq && item._uid) { const ok = itemAttuneReqMet(def.attuneReq); if (!ok.ok) html += `<div style="font-family:var(--font-ui);font-size:11px;color:var(--amber);margin-top:4px">${_ifxE(ok.why)} - you don't meet it</div>`; }
        html += '</div>';
      }
      if (html) body.insertAdjacentHTML('beforeend', html);
    } catch (e) { console.error('item effects window', e); }
    return r;
  };
  window.openMagicItemDetailModal = openMagicItemDetailModal;
}

// the Monk's own unarmed rows (Flurry of Blows, the bonus-action Unarmed Strike) are drawn separately: same extras
function _ifxUnarmedExtras() {
  const dmg = [], notes = [], flurry = [];
  (currentChar?.magicItems || []).forEach(it => {
    if (!itemFxOn(it)) return; const P = itemFx(it).p;
    if (P.unarmedDmg) dmg.push(P.unarmedDmg);
    (P.unarmedNotes || []).forEach(n => notes.push(n));
    if (P.flurryNote) flurry.push(P.flurryNote);
  });
  return { dmg, notes, flurry };
}
if (typeof renderAttacksPanel === 'function') {
  const _o = renderAttacksPanel;
  renderAttacksPanel = function () {
    const r = _o.apply(this, arguments);
    try {
      const X = _ifxUnarmedExtras(); if (!X.dmg.length && !X.flurry.length) return r;
      document.querySelectorAll('#attacks-panel-body .attack-row').forEach(row => {
        const nm = row.querySelector('.attack-name')?.textContent || '';
        const isFlurry = nm === 'Flurry of Blows', isBA = nm === 'Unarmed Strike (BA)';
        if (!isFlurry && !isBA) return;
        const stats = row.querySelectorAll('.attack-stat'); const dmgEl = stats[stats.length - 1];
        if (dmgEl && X.dmg.length && !dmgEl.dataset.ifx) { dmgEl.textContent += X.dmg.map(d => ' + ' + d).join(''); dmgEl.dataset.ifx = '1'; }
        const lines = [...X.notes, ...(isFlurry ? X.flurry : [])];
        const desc = row.children[1];
        if (desc && lines.length && !desc.querySelector('.ifx-unarmed')) desc.insertAdjacentHTML('beforeend', `<div class="ifx-unarmed" style="margin-top:3px;color:var(--accent)">${lines.map(_ifxE).join('<br>')}</div>`);
      });
    } catch (e) {}
    return r;
  };
  window.renderAttacksPanel = renderAttacksPanel;
}

// "Once per turn when you hit a creature with your organic weapon..." (Aboleth Brain, Devouring Urge): a reminder on
// each organic weapon's attack row, with a button that spends one Hit Die (you roll it at the table)
function ifxSpendHitDie() {
  if (!currentChar) return;
  const cls = (getAllClasses() || []).map(e => ({ k: (e.class || '').toLowerCase(), n: e.levels?.length || 0 }))
    .map(c => ({ ...c, used: parseInt(currentChar.hd_used_by_class?.[c.k]) || 0, die: typeof getHitDieForClass === 'function' ? getHitDieForClass(c.k) : '?' }))
    .filter(c => c.k && c.n - c.used > 0).sort((a, b) => b.die - a.die);
  if (!cls.length) { toast('No Hit Dice left to spend', 'warn'); return; }
  adjustHitDiceUsed(cls[0].k, 1);
  const con = abilityMod(getAbilities().con);
  toast(`Spent a d${cls[0].die} Hit Die: roll it, add ${con >= 0 ? '+' : ''}${con} (Con), and add that much HP (at least 1)`, 'ok');
}
window.ifxSpendHitDie = ifxSpendHitDie;
if (typeof renderAttacksPanel === 'function') {
  const _o = renderAttacksPanel;
  renderAttacksPanel = function () {
    const r = _o.apply(this, arguments);
    try {
      const notes = [];
      (currentChar?.magicItems || []).forEach(it => { if (itemFxOn(it)) { const n = itemFx(it).p.organicNote; if (n) notes.push([_ifxName(it), n]); } });
      if (!notes.length) return r;
      const organic = new Set((currentChar.weapons || []).filter(w => (w.organicWeapon || ['bone_blade', 'flesh_maul', 'viscera_launcher'].includes(w.weaponKey)) && w.equipped !== false).map(w => w.name));
      document.querySelectorAll('#attacks-panel-body .attack-row').forEach(row => {
        const nm = row.querySelector('.attack-name')?.textContent || '';
        if (!organic.has(nm) || row.parentElement?.querySelector('.ifx-organic')) return;
        row.insertAdjacentHTML('afterend', `<div class="ifx-organic" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:3px 8px 6px;font-family:var(--font-ui);font-size:10px;color:var(--accent)">${notes.map(([w, n]) => `<span>${_ifxE(w)}: ${_ifxE(n)}</span>`).join('')}
          <button class="tbtn" style="font-size:9px;padding:1px 6px" onclick="event.stopPropagation();ifxSpendHitDie()" title="Mark one Hit Die as spent">Spend a Hit Die</button></div>`);
      });
    } catch (e) {}
    return r;
  };
  window.renderAttacksPanel = renderAttacksPanel;
}
