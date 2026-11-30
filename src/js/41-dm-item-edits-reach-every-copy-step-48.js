
// ═══════════════════════════════════════════════════════════
// DM ITEM EDITS REACH EVERY COPY (step 48)
// A character's magic item is a copy made when it was added. When the DM edits that item in the catalogue
// (_dm_items.json: a changed book item or the DM's own homebrew), every copy now follows the edit:
//  - whenever a sheet opens or the DM's edits arrive (live, self-repairing: a copy made before an edit catches up);
//  - when the DM saves the catalogue entry, every character file that owns it is updated (fresh copy, retries).
// What the item IS follows the catalogue: name, rarity, type, attunement, weapon/armour flags, text, effects,
// weight (unless the player set their own), spells (with their use trackers), trackers, charges.
// What belongs to the copy is kept: attuned, equipped, own name, notes, quantity, version / bonus / base chosen,
// weapon or armour form, container, evolutions (step 46), resistance choice, the DM's per-copy spell bonus,
// uses already spent (trackers keep their ids).
// If the DM removes an edit, copies that followed it go back to the book entry.
// ═══════════════════════════════════════════════════════════
let _dmSyncBook = null;
function _dmBookDef(key) {
  if (!_dmSyncBook) { _dmSyncBook = new Map(); [...(typeof DMG_MAGIC_ITEMS !== 'undefined' ? DMG_MAGIC_ITEMS : []), ...(typeof AU_MAGIC_ITEMS !== 'undefined' ? AU_MAGIC_ITEMS : [])].forEach(d => { if (d && d.key && !_dmSyncBook.has(d.key)) _dmSyncBook.set(d.key, d); }); }
  return _dmSyncBook.get(key) || null;
}
const _dmClone = v => v == null ? v : JSON.parse(JSON.stringify(v));
const _dmSlug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
// should this copy follow the catalogue now?
function dmItemFollows(item) {
  if (!item || item.isCustom || !item.key) return false;
  const ov = (typeof _dmItemOverrides !== 'undefined' && _dmItemOverrides) || {};
  return Object.prototype.hasOwnProperty.call(ov, item.key) || !!item._dmSynced;
}
window.dmItemFollows = dmItemFollows;
// Bring one copy in line with its catalogue entry. ch = the character object the copy lives in. Returns true if changed.
function dmSyncItemCopy(ch, item) {
  if (!ch || !item || item.isCustom || !item.key) return false;
  if (typeof isSpellScroll === 'function' && isSpellScroll(item)) return false;   // a scroll is named by the spell on it
  const def = getMagicItemDef(item.key); if (!def) return false;
  const ov = (typeof _dmItemOverrides !== 'undefined' && _dmItemOverrides) || {};
  const edited = Object.prototype.hasOwnProperty.call(ov, item.key);
  if (!item._uid) item._uid = 'mi_' + Math.random().toString(36).slice(2, 10);
  const uid = item._uid;
  ch.customResources = Array.isArray(ch.customResources) ? ch.customResources : [];
  const before = JSON.stringify([item, ch.customResources.filter(r => r && r._fromMagicItem === uid)]);
  const versioned = !!(def.versions?.length || def.bases?.length) && !(typeof isSpellScroll === 'function' && isSpellScroll(item));
  const keepBonus = { spellAtkBonus: item.spellAtkMagicBonus != null && item.effects?.spellAtkBonus === 'variable', spellDCBonus: item.spellDCMagicBonus != null && item.effects?.spellDCBonus === 'variable' };
  // what the item is
  if (versioned) {
    if (typeof itemApplyChoice === 'function') itemApplyChoice(item, def, item.itemVersion, item.itemBase);   // name, rarity, attunement, effects, +N
  } else {
    item.name = (item.evoPrefix ? item.evoPrefix + ' ' : '') + def.name;
    item.rarity = item.evoRarity || def.rarity;
    item.attunement = !!def.attunement;
    item.effects = _dmClone(def.effects) || null;
    // named tiers / +N items without versions: their name and text follow the chosen tier
    item._baseName = def.name; item._baseDesc = def.desc;
    if ((def.tiers || def.rarityByBonus || def.maxBonus) && typeof refreshVariableItemText === 'function') {
      ['rarityByBonus', 'maxBonus', 'tiers'].forEach(k => { if (def[k] !== undefined) item[k] = _dmClone(def[k]); });
      refreshVariableItemText(item);
    }
  }
  if (!item.attunement && item.attuned) item.attuned = false;
  item.attunementNoSlot = !!def.attunementNoSlot;
  if (def.attunementNote !== undefined && !versioned) item.attunementNote = def.attunementNote;
  item.type = def.type;
  item.isWeapon = !!def.isWeapon; item.isArmour = !!def.isArmour; item.isAmmo = !!def.isAmmo;
  if (!versioned) item.desc = def.desc;
  ['rarityByBonus', 'maxBonus', 'tiers', 'resistanceOptions', 'dmgres'].forEach(k => { if (def[k] !== undefined) item[k] = _dmClone(def[k]); });
  // the DM's per-copy spell attack / save DC bonus stays
  if (keepBonus.spellAtkBonus || keepBonus.spellDCBonus) {
    item.effects = { ...(item.effects || {}) };
    if (keepBonus.spellAtkBonus) item.effects.spellAtkBonus = 'variable';
    if (keepBonus.spellDCBonus) item.effects.spellDCBonus = 'variable';
  }
  // weight: the catalogue's, unless the player gave the copy their own
  // (an edit with no weight keeps the book's weight, or the copy's own if the book has none)
  const dw = def.weight || _dmBookDef(item.key)?.weight || '', lastW = item._dmWeight !== undefined ? item._dmWeight : (_dmBookDef(item.key)?.weight || '');
  if (dw && (!item.weight || item.weight === lastW || item.weight === dw)) { item.weight = dw; item._dmWeight = dw; }
  // charges: the item's own tracker
  const v = (typeof _ifxVersion === 'function') ? _ifxVersion(item, def) : null;
  const ch2 = v?.charges || def.charges;
  const cid = 'item_' + uid;
  if (ch2?.max) {
    let r = ch.customResources.find(x => x && x.id === (item._resourceId || cid));
    if (!r) { r = { id: cid, name: item.customName || item.name, desc: '', max: ch2.max, recovery: ch2.recovery || 'dawn', recoveryNote: ch2.recoveryNote || '', _fromMagicItem: uid }; ch.customResources.push(r); item._resourceId = cid; }
    else { r.max = ch2.max; r.recovery = ch2.recovery || 'dawn'; r.recoveryNote = ch2.recoveryNote || ''; if (typeof r.used === 'number' && r.used > r.max) r.used = r.max; }
  } else if (item._resourceId === cid) {
    ch.customResources = ch.customResources.filter(x => !(x && x.id === cid));
    if (ch.resources) delete ch.resources[cid];
    delete item._resourceId;
  }
  // spells: as the catalogue lists them; uses trackers keep their ids (and uses spent); evolved spells stay
  const want = (v?.grantedSpells || def.grantedSpells || []);
  const cur = Array.isArray(item.grantedSpells) ? item.grantedSpells : [];
  const same = (a, b) => String(a.spellName || '').toLowerCase() === String(b.spellName || '').toLowerCase();
  const next = want.map(gs => {
    const ex = cur.find(g => !g._evo && same(g, gs));
    const out = { ..._dmClone(gs) };
    if (out.grantType === 'limited') {
      const rid = ex?._resourceId || ('item_' + uid + '_' + _dmSlug(out.spellName));
      let r = ch.customResources.find(x => x && x.id === rid);
      if (!r) { r = { id: rid, name: `${item.customName || item.name}: ${out.spellName}`, desc: out.desc || '', max: out.usesMax || 1, recovery: out.recovery || 'long', _fromMagicItem: uid }; ch.customResources.push(r); }
      else { r.max = out.usesMax || 1; r.recovery = out.recovery || 'long'; if (typeof r.used === 'number' && r.used > r.max) r.used = r.max; }
      out._resourceId = rid;
    }
    return out;
  });
  const kept = new Set(next.map(g => g._resourceId).filter(Boolean));
  cur.forEach(g => {
    if (g._evo || !g._resourceId || kept.has(g._resourceId) || want.some(w => same(w, g))) return;
    ch.customResources = ch.customResources.filter(x => !(x && x.id === g._resourceId));
    if (ch.resources) delete ch.resources[g._resourceId];
  });
  const evo = cur.filter(g => g._evo);
  if (next.length || evo.length) item.grantedSpells = [...next, ...evo]; else delete item.grantedSpells;
  // trackers: the catalogue's list (the tracker sync keeps uses by name); evolution and stage trackers stay
  if (!versioned || def.grantedResources) {
    const gcur = Array.isArray(item.grantedResources) ? item.grantedResources : [];
    const own = gcur.filter(g => g && (g._evo || g._src === 'ver'));
    const gnext = (def.grantedResources || []).map(g => _dmClone(g));
    if (gnext.length || own.length) item.grantedResources = [...gnext, ...own]; else delete item.grantedResources;
  }
  if (edited) item._dmSynced = 1; else delete item._dmSynced;
  return JSON.stringify([item, ch.customResources.filter(r => r && r._fromMagicItem === uid)]) !== before;
}
window.dmSyncItemCopy = dmSyncItemCopy;
// every copy on a character that should follow the DM's edits
function dmSyncCharItems(ch) {
  let n = 0;
  (ch?.magicItems || []).forEach(it => { try { if (dmItemFollows(it) && dmSyncItemCopy(ch, it)) n++; } catch (e) { console.warn('[dm item sync]', it && it.key, e); } });
  return n;
}
window.dmSyncCharItems = dmSyncCharItems;
// live: on the open sheet, once the DM's edits are loaded (and again whenever they change)
let _dmSyncSig = null;
function _dmSyncOpen() {
  if (!currentChar || (typeof _dmItemsLoadedOnce !== 'undefined' && !_dmItemsLoadedOnce)) return 0;
  const ov = (typeof _dmItemOverrides !== 'undefined' && _dmItemOverrides) || {};
  const sig = currentChar;   // re-check when the character or the DM's edits object changes
  if (_dmSyncSig && _dmSyncSig[0] === sig && _dmSyncSig[1] === ov && _dmSyncSig[2] === (currentChar.magicItems || []).length) return 0;
  _dmSyncSig = [sig, ov, (currentChar.magicItems || []).length];
  const n = dmSyncCharItems(currentChar);
  if (n && !(typeof window._previewMode !== 'undefined' && window._previewMode)) { try { debouncedSave(); } catch (e) {} }
  return n;
}
window._dmSyncOpen = _dmSyncOpen;
if (typeof _ifxSyncOwned === 'function') {
  const _o = _ifxSyncOwned;
  _ifxSyncOwned = function () {
    let n = 0;
    try { n = _dmSyncOpen(); } catch (e) { console.warn('[dm item sync]', e); }
    const r = _o.apply(this, arguments);
    return r || n > 0;
  };
  window._ifxSyncOwned = _ifxSyncOwned;
}
// at save time: every character file that owns the item, written with a fresh copy (retry on a save clash)
async function dmPushItemToOwners(key) {
  let n = 0, failed = 0;
  let files = [];
  try { files = await fetchAllCharacters(); } catch (e) { console.warn('[dm item sync] list', e); return { n, failed: -1 }; }
  for (const entry of files) {
    if (!(entry.char.magicItems || []).some(mi => mi && mi.key === key)) continue;
    let ok = false;
    for (let a = 0; a < 3 && !ok; a++) {
      try {
        if (a) await new Promise(r => setTimeout(r, 300 * a));
        const { content: c, sha } = a ? await Store.getFile(`${entry.id}.json`) : { content: entry.char, sha: entry.sha };
        let changed = 0;
        (c.magicItems || []).forEach(mi => { if (mi && mi.key === key && dmSyncItemCopy(c, mi)) changed++; });
        if (!changed) { ok = true; break; }
        await Store.putFile(`${entry.id}.json`, c, sha);
        try { broadcastCharUpdate(entry.id, 'magicItems'); } catch (e) {}
        try { if (_partyCharCache[entry.id]) Object.assign(_partyCharCache[entry.id], c); } catch (e) {}
        try { const f = _allCharFiles.find(f => f.id === entry.id); if (f) f.char = c; } catch (e) {}
        try { refreshSingleCharacterCard(entry.id, c); } catch (e) {}
        n++; ok = true;
      } catch (e) {
        if (!(String(e.message || '').includes('409') || e.status === 409 || e.status === 422)) { console.warn('[dm item sync]', entry.id, e.message); break; }
      }
    }
    if (!ok) failed++;
  }
  return { n, failed };
}
window.dmPushItemToOwners = dmPushItemToOwners;
