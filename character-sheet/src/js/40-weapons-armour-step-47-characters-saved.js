
// ═══════════════════════════════════════════════════════════
// WEAPONS & ARMOUR (step 47) - characters' saved data after the Items.csv audit
//  - a gear row that is really a base weapon or armour ("Quarterstaff", "Chain Shirt", "Shield" typed into the gear
//    list) moves to Weapons / Armour, not equipped or worn, keeping its name, quantity and text. A row whose weapon or
//    armour the character already has in its own section stays (it may be the same item listed twice). Once per
//    character (`_waGearMoved`).
//  - Musket and Pistol now use Firearm Bullets: Sling Bullets counted for them move over, if the character has no
//    sling or hoopak to use them with. Once per character (`_waAmmoMoved`).
// ═══════════════════════════════════════════════════════════
const _waNorm = s => String(s || '').toLowerCase().replace(/armour/g, 'armor').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[^a-z0-9]/g, '');
function waMoveGearRows(c) {
  if (!c || c._waGearMoved || typeof PHB_WEAPONS === 'undefined' || typeof PHB_ARMOUR === 'undefined') return 0;
  const W = new Map(), A = new Map();
  PHB_WEAPONS.forEach(w => { if (!w.unarmed && !w.baseOnly && w.name) W.set(_waNorm(w.name), w); });
  PHB_ARMOUR.forEach(a => {
    if (!a.name || a.baseOnly || a.key === 'mage_armor') return;
    A.set(_waNorm(a.name), a); A.set(_waNorm(a.name.replace(/ Armou?r$/i, '')), a);
  });
  const keep = [], moved = [];
  (c.equipment || []).forEach(row => {
    const nm = row && (row.customName || row.name);
    // catalogue-linked gear (a real gear item) is never moved
    if (!row || !nm || (row.key && !row.custom)) { keep.push(row); return; }
    const k = _waNorm(nm), w = W.get(k), a = A.get(k);
    const text = [row.desc, row.note].filter(x => x && String(x).trim()).join('\n\n') || null;
    if (w && !(c.weapons || []).some(x => x && x.weaponKey === w.key && !x._fromMagicItem)) {   // a magic weapon's row isn't the plain weapon
      (c.weapons = c.weapons || []).push({ weaponKey: w.key, name: nm, attackBonus: 0, damageBonus: 0, customDamage: null, desc: text,
        qty: Math.max(1, parseInt(row.qty) || 1), weight: w.weight || row.weight || null, equipped: false, versatileMode: false, offhand: false });
      moved.push(nm); return;
    }
    const wearing = a && (a.key === 'shield' ? !!c.shield : c.ac_armor_key === a.key);
    if (a && !wearing && !(c.armorOwned || []).some(x => x && x.key === a.key)) {
      (c.armorOwned = c.armorOwned || []).push({ key: a.key, name: a.name, customAC: 0, magicBonus: 0, weight: a.weight || row.weight || null, notes: text, worn: false });
      moved.push(nm); return;
    }
    keep.push(row);
  });
  if (moved.length) c.equipment = keep;
  c._waGearMoved = 1;
  return moved.length;
}
window.waMoveGearRows = waMoveGearRows;
function waMoveAmmo(c) {
  if (!c || c._waAmmoMoved) return 0;
  c._waAmmoMoved = 1;
  const has = k => (c.weapons || []).some(w => w && w.weaponKey === k) || (c.magicItems || []).some(i => i && i.weaponKey === k);
  if (!(has('musket') || has('pistol')) || has('sling') || has('hoopak')) return 0;
  const a = c.ammo || {}, b = parseInt(a.bullets) || 0;
  if (!b) return 0;
  a.firearm_rounds = (parseInt(a.firearm_rounds) || 0) + b; a.bullets = 0; c.ammo = a;
  return 1;
}
window.waMoveAmmo = waMoveAmmo;
// "Long Sword" is the Longsword and "Battle Axe" the Battleaxe (3 Nov): copies and weapon rows made with the old forms move over
const _WA_FOLD = { 'Long Sword': 'Longsword', 'Battle Axe': 'Battleaxe' }, _WA_FOLDKEY = { long_sword: 'longsword', battle_axe: 'battleaxe' };
function waLongsword(c) {
  let n = 0;
  (c?.magicItems || []).forEach(it => {
    if (!it) return;
    if (_WA_FOLD[it.itemBase]) {
      it.itemBase = _WA_FOLD[it.itemBase]; n++;
      const d = typeof getMagicItemDef === 'function' ? getMagicItemDef(it.key) : null;
      if (d && typeof itemApplyChoice === 'function') { try { itemApplyChoice(it, d, it.itemVersion, it.itemBase); } catch (e) {} }
    }
    if (_WA_FOLDKEY[it.weaponKey]) { it.weaponKey = _WA_FOLDKEY[it.weaponKey]; n++; }
  });
  (c?.weapons || []).forEach(w => { if (w && _WA_FOLDKEY[w.weaponKey]) { w.weaponKey = _WA_FOLDKEY[w.weaponKey]; n++; } });
  return n;
}
window.waLongsword = waLongsword;
if (typeof renderUnifiedInventory === 'function') {
  const _o = renderUnifiedInventory;
  renderUnifiedInventory = function () {
    let changed = 0;
    // also in the DM's read-only view (so "Publish all to Atlas" shows the same), where nothing is saved
    const preview = typeof window._previewMode !== 'undefined' && window._previewMode;
    try { if (currentChar) { changed += waLongsword(currentChar); changed += waMoveGearRows(currentChar); changed += waMoveAmmo(currentChar); } } catch (e) { console.warn('[weapons] move', e); }
    const r = _o.apply(this, arguments);
    if (changed) { if (!preview) { try { debouncedSave(); } catch (e) {} } try { if (typeof renderAttacksPanel === 'function') renderAttacksPanel(); } catch (e) {} }
    return r;
  };
  window.renderUnifiedInventory = renderUnifiedInventory;
}
