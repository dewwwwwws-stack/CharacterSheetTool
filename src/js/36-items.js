// ═══════════════════════════════════════════════════════════
// ITEMS (step 42): the item catalogue follows Items.csv.
//  - One entry per item. Items that come in several strengths or versions
//    ("+1/+2/+3 Weapon", "Potions of Healing") have rarity 'var' (Varies) and
//    a list of `versions`; items made from many weapons/armours list their
//    name for each pairing in `baseRows`.
//  - Adding such an item (browser, DM grant, Replicate Magic Item, giving)
//    opens a pop-up asking which version / base. The choice is stored on the
//    character's copy (itemVersion / itemBase) and drives the name, rarity,
//    attunement, +N bonus and the weapon/armour/ammunition it uses.
//  - Old catalogue keys (the per-weapon "+1 Longsword" entries etc.) are kept
//    in ITEM_KEY_ALIASES; characters are moved over when opened.
//  - Items not in Items.csv are kept, marked Homebrew and flagged.
// ═══════════════════════════════════════════════════════════
const ITEM_KEY_ALIASES = (() => { try { return JSON.parse(document.getElementById('data-item-key-aliases').textContent); } catch (e) { return {}; } })();
const ITEM_BASES = (() => { try { return JSON.parse(document.getElementById('data-item-bases').textContent); } catch (e) { return {}; } })();
window.ITEM_KEY_ALIASES = ITEM_KEY_ALIASES; window.ITEM_BASES = ITEM_BASES;
const _itE = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function rarityLabel(r) { r = String(r || ''); return r === 'var' || r === 'varies' ? 'Varies' : r; }
window.rarityLabel = rarityLabel;

// ── catalogue lookups follow old keys ─────────────────────────
{
  const _o = getMagicItemDef;
  getMagicItemDef = function (key) {
    const d = _o(key);
    if (d !== undefined || key == null) return d;
    const a = ITEM_KEY_ALIASES[key];
    return a ? _o(a[0]) : d;
  };
  window.getMagicItemDef = getMagicItemDef;
}
// A DM edit of an entry that now has versions / bases / a Homebrew flag keeps the DM's own
// name, text and effects, and gains the new version and base lists (used by the catalogue merge).
function _itOverlay(base, o) {
  if (!o || !base || o === base) return o;
  if (!(base.versions || base.bases || base.fixedBase || base.homebrew)) return o;
  const m = { ...o };
  ['versions', 'bases', 'baseRows', 'baseRarity', 'baseAttune', 'fixedBase', 'homebrew', 'oldSource', 'descTail'].forEach(f => {
    if (base[f] !== undefined && m[f] === undefined) m[f] = base[f];
  });
  if (base.rarity === 'var' && m.versions === base.versions) m.rarity = 'var';
  if (base.rarityByBonus && !m.rarityByBonus) m.rarityByBonus = base.rarityByBonus;
  m._dmEdited = true;
  return m;
}
window._itOverlay = _itOverlay;
// old key -> new key (for item pictures saved under the old key)
let _itArtFallback = null;
function _itOldKeyFor(newKey) {
  if (!_itArtFallback) {
    _itArtFallback = {};
    Object.entries(ITEM_KEY_ALIASES).forEach(([old, [nk, ver, base]]) => {
      const cur = _itArtFallback[nk];
      if (!cur || (cur.score > 0 && ver == null && base == null)) _itArtFallback[nk] = { old, score: (ver == null && base == null) ? 0 : 1 };
    });
  }
  return _itArtFallback[newKey]?.old || null;
}
{
  // try the item's own picture, then the picture saved under its old key
  const addFallback = (html, key) => {
    const old = _itOldKeyFor(key);
    if (!html || !old) return html;
    return html.replace('<img ', `<img data-alt="${_itE(itemImageUrl(old))}" `)
      .replace('onerror="', 'onerror="if(this.dataset.alt){const a=this.dataset.alt;this.dataset.alt=\'\';this.src=a;return;}');
  };
  const _t = itemThumbImg;
  itemThumbImg = function (key, sizePx) { return addFallback(_t.apply(this, arguments), key); };
  window.itemThumbImg = itemThumbImg;
  const _d = itemDetailImgTag;
  itemDetailImgTag = function (key) { return addFallback(_d.apply(this, arguments), key); };
  window.itemDetailImgTag = itemDetailImgTag;
}

// ── versions and bases ────────────────────────────────────────
function _itVersion(def, vid) {
  if (vid == null) return null;
  return (def?.versions || []).find(v => String(v.id) === String(vid)) || null;
}
function itemNeedsChoice(def) {
  return !!def && ((def.versions?.length || 0) > 1 || (def.bases?.length || 0) > 1);
}
window.itemNeedsChoice = itemNeedsChoice;
// Everything that follows from a choice: the CSV's own name for it, rarity, attunement, text, +N.
function itemChoiceInfo(def, vid, base) {
  const v = _itVersion(def, vid);
  const k = (v ? v.id : '') + '|' + (base || '');
  const rows = def.baseRows || {};
  let name = (base && (rows[k] || rows['|' + base])) || (v && v.name) || def.name;
  if (base && !rows[k] && !rows['|' + base] && v) name = v.name;
  if (def._dmEdited && !v) name = def.name;   // the DM's own name for an item they edited
  const rarity = (def.baseRarity || {})[k] || (v && v.rarity) || def.rarity;
  let att = !!def.attunement, note = def.attunementNote ?? null;
  if (v && 'attunement' in v) { att = !!v.attunement; note = v.attunementNote ?? null; }
  const ba = (def.baseAttune || {})[k]; if (ba) { att = !!ba[0]; note = ba[1] ?? null; }
  return {
    version: v, name, rarity, attunement: att, attunementNote: note,
    desc: (def._dmEdited && def.desc) ? def.desc : ((v && v.desc) || def.desc || ''),   // the DM's own wording wins
    bonus: v && typeof v.bonus === 'number' ? v.bonus : null,
    effects: (v && v.effects) || def.effects || null,
    base: base ? (ITEM_BASES[base] || { kind: 'other' }) : null,
  };
}
window.itemChoiceInfo = itemChoiceInfo;
function itemApplyChoice(item, def, vid, base) {
  if (!item || !def) return;
  if (vid == null && def.versions?.length === 1) vid = def.versions[0].id;
  if (!base && def.fixedBase) base = def.fixedBase;
  if (!base && def.bases?.length === 1) base = def.bases[0];
  const v = _itVersion(def, vid);
  if (!base && v?.fixedBase) base = v.fixedBase;
  const r = itemChoiceInfo(def, v ? v.id : null, base);
  item.itemVersion = v ? v.id : null;
  item.itemBase = base || null;
  item.name = r.name;
  item.rarity = r.rarity;
  item._baseName = def.name; item._baseDesc = def.desc;
  if (!r.attunement && item.attuned) item.attuned = false;
  item.attunement = r.attunement; item.attunementNote = r.attunementNote;
  if (r.bonus != null) {
    item.magicBonus = r.bonus;
    if (item.spellAtkMagicBonus != null) item.spellAtkMagicBonus = r.bonus;
    if (item.spellDCMagicBonus != null) item.spellDCMagicBonus = r.bonus;
  }
  if (v && v.effects) item.effects = v.effects;
  else if (def.versions?.length) item.effects = def.effects || item.effects || null;
  if (r.base) {
    if (r.base.kind === 'weapon' && r.base.key) item.weaponKey = r.base.key;
    if (r.base.kind === 'armour' && r.base.key) item.armourKey = r.base.key;
    if (r.base.kind === 'ammo' && r.base.key) item.ammoType = r.base.key;
  }
  item._choiceMade = true;
}
window.itemApplyChoice = itemApplyChoice;
// The base an older copy already points at (its weaponKey / armourKey / ammoType)
function _itBaseFromKeys(def, mi) {
  const want = [['weapon', mi.weaponKey], ['armour', mi.armourKey], ['ammo', mi.ammoType]].filter(x => x[1]);
  for (const [kind, key] of want) {
    const hit = (def.bases || []).filter(b => ITEM_BASES[b]?.kind === kind && ITEM_BASES[b]?.key === key);
    if (hit.length) return hit.find(b => !/,\s*(silver|wooden)$/i.test(b)) || hit[0];
  }
  return null;
}
function _itNeedsPick(item, def) {
  if (!def || !itemNeedsChoice(def)) return false;
  const vOk = !(def.versions?.length > 1) || item.itemVersion != null;
  const bOk = !(def.bases?.length > 1) || !!item.itemBase;
  return !(vOk && bOk);
}

// ── the pop-up ────────────────────────────────────────────────
let _itcPending = null;      // { version, base } applied by the next addMagicItemToCharacter
let _itcState = null;
function _itcEl() {
  let el = document.getElementById('item-choice-modal');
  if (el) return el;
  el = document.createElement('div');
  el.className = 'modal-overlay hidden'; el.id = 'item-choice-modal';
  el.innerHTML = `
  <div class="modal-box" style="max-width:480px;width:calc(100vw - 32px)">
    <div class="modal-title"><span id="itc-title">Choose version</span><span class="modal-close" onclick="itemChoiceCancel()">✕</span></div>
    <div id="itc-intro" style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3);margin-bottom:8px;line-height:1.5"></div>
    <div id="itc-versions-wrap">
      <div class="field-label" style="margin-bottom:4px">Version</div>
      <div id="itc-versions" style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;max-height:180px;overflow-y:auto"></div>
    </div>
    <div id="itc-base-wrap">
      <div class="field-label" style="margin-bottom:4px" id="itc-base-label">Made from</div>
      <input id="itc-base-filter" class="spell-search-input" placeholder="Filter…" oninput="_itcRenderBases()" style="width:100%;margin-bottom:4px;box-sizing:border-box"/>
      <select id="itc-base" class="choice-select" size="8" onchange="_itcPickBase(this.value)" style="width:100%;box-sizing:border-box"></select>
    </div>
    <div id="itc-preview" style="margin-top:10px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg3);font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));min-height:34px"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
      <button class="tbtn" onclick="itemChoiceCancel()">Cancel</button>
      <button class="tbtn" id="itc-ok" style="color:var(--accent);border-color:var(--accent)" onclick="itemChoiceConfirm()">Add</button>
    </div>
  </div>`;
  document.body.appendChild(el);
  return el;
}
const _ITC_KIND_LABEL = { weapon: 'Weapons', armour: 'Armour', shield: 'Shields', ammo: 'Ammunition', other: 'Other' };
function openItemChoicePicker(def, opts = {}) {
  if (!def) return;
  _itcEl();
  _itcState = { def, version: opts.version != null ? String(opts.version) : null, base: opts.base || null, opts };
  if (_itcState.version == null && def.versions?.length) _itcState.version = String(def.versions[0].id);
  if (!_itcState.base && (def.bases?.length || 0) === 1) _itcState.base = def.bases[0];
  document.getElementById('itc-title').textContent = def.name;
  const parts = [];
  if (def.versions?.length > 1 && !opts.lockVersion) parts.push('which version');
  if (def.bases?.length > 1) parts.push('what it is made from');
  document.getElementById('itc-intro').textContent = parts.length ? `Choose ${parts.join(' and ')}. You can change this later from the item's edit window.` : '';
  document.getElementById('itc-versions-wrap').style.display = (def.versions?.length > 1 && !opts.lockVersion) ? '' : 'none';
  document.getElementById('itc-base-wrap').style.display = def.bases?.length > 1 ? '' : 'none';
  const bk = def.bases?.length ? (ITEM_BASES[def.bases[0]]?.kind || 'other') : 'other';
  document.getElementById('itc-base-label').textContent = bk === 'weapon' ? 'Weapon' : bk === 'armour' ? 'Armour' : bk === 'ammo' ? 'Ammunition' : 'Made from';
  document.getElementById('itc-base-filter').value = '';
  document.getElementById('itc-ok').textContent = opts.okLabel || 'Add';
  _itcRenderVersions(); _itcRenderBases(); _itcPreview();
  openModal('item-choice-modal', true);
  setTimeout(() => { const f = document.getElementById(def.bases?.length > 1 ? 'itc-base-filter' : 'itc-ok'); f?.focus?.(); }, 30);
}
window.openItemChoicePicker = openItemChoicePicker;
function _itcRenderVersions() {
  const s = _itcState, box = document.getElementById('itc-versions');
  if (!s || !box) return;
  box.innerHTML = (s.def.versions || []).map(v => {
    const r = itemChoiceInfo(s.def, v.id, s.base).rarity;
    const col = RARITY_COLOURS[r] || 'var(--text2)';
    const on = String(v.id) === String(s.version);
    return `<button class="tbtn" type="button" onclick="_itcPickVersion('${_itE(String(v.id)).replace(/\\/g, '\\\\').replace(/&#39;/g, "\\'")}')"
      style="font-size:max(11px,var(--fmin,0px));padding:4px 9px;${on ? `background:${col}22;border-color:${col};color:var(--text)` : ''}">
      ${_itE(v.label || v.name)} <span style="color:${col};font-size:max(9px,var(--fmin,0px));text-transform:capitalize;margin-left:3px">${_itE(rarityLabel(r))}</span></button>`;
  }).join('');
}
function _itcPickVersion(id) { if (!_itcState) return; _itcState.version = String(id); _itcRenderVersions(); _itcPreview(); }
window._itcPickVersion = _itcPickVersion;
function _itcRenderBases() {
  const s = _itcState, sel = document.getElementById('itc-base');
  if (!s || !sel) return;
  const q = (document.getElementById('itc-base-filter')?.value || '').trim().toLowerCase();
  const groups = {};
  (s.def.bases || []).forEach(b => {
    if (q && !b.toLowerCase().includes(q)) return;
    const kind = ITEM_BASES[b]?.kind || 'other';
    let g = _ITC_KIND_LABEL[kind] || 'Other';
    if (kind === 'weapon') {
      const w = SRD_WEAPONS.find(x => x.key === ITEM_BASES[b].key);
      if (w) g = w.list === 'firearm' ? 'Firearms' : w.category === 'Advanced' ? 'Advanced weapons' : `${w.type} ${w.list} weapons`;
    }
    if (kind === 'armour') {
      const a = SRD_ARMOUR.find(x => x.key === ITEM_BASES[b].key);
      if (a) g = `${a.type[0].toUpperCase()}${a.type.slice(1)} armour`;
    }
    (groups[g] = groups[g] || []).push(b);
  });
  const order = ['Simple melee weapons', 'Simple ranged weapons', 'Martial melee weapons', 'Martial ranged weapons', 'Firearms', 'Advanced weapons', 'Light armour', 'Medium armour', 'Heavy armour', 'Shields', 'Ammunition', 'Weapons', 'Armour', 'Other'];
  const names = Object.keys(groups).sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99 || a.localeCompare(b));
  sel.innerHTML = names.map(g => `<optgroup label="${_itE(g)}">${groups[g].map(b => `<option value="${_itE(b)}"${b === s.base ? ' selected' : ''}>${_itE(b)}</option>`).join('')}</optgroup>`).join('')
    || '<option disabled>No match</option>';
}
window._itcRenderBases = _itcRenderBases;
function _itcPickBase(b) { if (!_itcState) return; _itcState.base = b || null; _itcRenderVersions(); _itcPreview(); }
window._itcPickBase = _itcPickBase;
function _itcPreview() {
  const s = _itcState, el = document.getElementById('itc-preview'), ok = document.getElementById('itc-ok');
  if (!s || !el) return;
  const needV = s.def.versions?.length > 1 && s.version == null;
  const needB = s.def.bases?.length > 1 && !s.base;
  if (ok) { ok.disabled = needV || needB; ok.style.opacity = (needV || needB) ? '.5' : ''; }
  if (needB) { el.innerHTML = `<span style="color:var(--text3)">Pick ${_itE(document.getElementById('itc-base-label').textContent.toLowerCase())} from the list.</span>`; return; }
  const r = itemChoiceInfo(s.def, s.version, s.base);
  const col = RARITY_COLOURS[r.rarity] || 'var(--text2)';
  el.innerHTML = `<div style="font-weight:600;color:${col}">${_itE(r.name)}</div>
    <div style="font-size:max(10px,var(--fmin,0px));color:var(--text3);margin-top:2px;text-transform:capitalize">${_itE(rarityLabel(r.rarity))}${r.attunement ? ' · requires attunement' + (r.attunementNote ? ' ' + _itE(r.attunementNote.replace(/^by/i, 'by')) : '') : ''}</div>`;
}
window._itcPreview = _itcPreview;
function itemChoiceConfirm() {
  const s = _itcState; if (!s) return;
  if ((s.def.versions?.length > 1 && s.version == null) || (s.def.bases?.length > 1 && !s.base)) return;
  closeModal('item-choice-modal');
  _itcState = null;
  try { s.opts.onDone?.({ version: s.version, base: s.base }); } catch (e) { console.error('item choice', e); }
}
window.itemChoiceConfirm = itemChoiceConfirm;
function itemChoiceCancel() {
  const s = _itcState;
  closeModal('item-choice-modal');
  _itcState = null;
  try { s?.opts?.onCancel?.(); } catch (e) {}
}
window.itemChoiceCancel = itemChoiceCancel;

// ── adding items: every path goes through addMagicItemToCharacter ──
{
  const _o = addMagicItemToCharacter;
  addMagicItemToCharacter = function (char, key) {
    const res = _o.apply(this, arguments);
    try {
      if (res && res.added && res.item) {
        const def = getMagicItemDef(res.item.key);
        const alias = ITEM_KEY_ALIASES[key];
        const ch = _itcPending || (alias ? { version: alias[1], base: alias[2] } : null);
        if (def && (def.versions?.length || def.bases?.length || def.fixedBase)) itemApplyChoice(res.item, def, ch ? ch.version : null, ch ? ch.base : null);
      }
    } catch (e) { console.error('item choice', e); }
    return res;
  };
  window.addMagicItemToCharacter = addMagicItemToCharacter;
}
{
  const _o = isStackableMagicItemType;
  isStackableMagicItemType = function (def) {
    if (def && ((def.versions?.length || 0) > 1 || (def.bases?.length || 0) > 1)) return true;
    return _o.apply(this, arguments);
  };
  window.isStackableMagicItemType = isStackableMagicItemType;
}
// the player's own "+ Add" in the item browser
{
  const _o = addMagicItem;
  addMagicItem = function (key) {
    const def = getMagicItemDef(key);
    if (def && itemNeedsChoice(def) && !_itcPending) {
      openItemChoicePicker(def, { okLabel: 'Add', onDone: ch => { _itcPending = ch; try { _o(key); } finally { _itcPending = null; } } });
      return;
    }
    return _o.apply(this, arguments);
  };
  window.addMagicItem = addMagicItem;
}
// the DM's "Grant to a player"
{
  const _o = confirmGrantItem;
  confirmGrantItem = function () {
    if (_grantItemType === 'magic' && !_itcPending) {
      const def = getMagicItemDef(_grantItemKey);
      if (def && itemNeedsChoice(def)) {
        openItemChoicePicker(def, { okLabel: 'Grant', onDone: ch => { _itcPending = ch; Promise.resolve(_o()).finally(() => { _itcPending = null; }); } });
        return;
      }
    }
    return _o.apply(this, arguments);
  };
  window.confirmGrantItem = confirmGrantItem;
}
// Artificer: Replicate Magic Item ("Weapon, +2" plans already fix the strength)
{
  const _o = replicateArtificerPlan;
  replicateArtificerPlan = function (pid) {
    const [key, b] = String(pid).split('@');
    const def = getMagicItemDef(key);
    if (def && !_itcPending && ((def.bases?.length || 0) > 1 || ((def.versions?.length || 0) > 1 && !b))) {
      const bonus = parseInt(b) || 0;
      const owned = (currentChar?.magicItems || []).some(i => i.key === def.key && (!bonus || (parseInt(i.magicBonus) || 0) === bonus));
      if (!owned) {
        openItemChoicePicker(def, { version: b || null, lockVersion: !!b, okLabel: 'Create', keep: true,
          onDone: ch => { _itcPending = ch; try { _o(pid); } finally { _itcPending = null; } } });
        return;
      }
    }
    return _o.apply(this, arguments);
  };
  window.replicateArtificerPlan = replicateArtificerPlan;
}
function _itemAddLike(char, item) {
  _itcPending = (item && (item.itemVersion != null || item.itemBase)) ? { version: item.itemVersion, base: item.itemBase } : null;
  try { return addMagicItemToCharacter(char, item.key); } finally { _itcPending = null; }
}
window._itemAddLike = _itemAddLike;

// ── an owned item's name / text / rarity follow its choice ─────
{
  const _o = refreshVariableItemText;
  refreshVariableItemText = function (item) {
    const def = item?.key ? getMagicItemDef(item.key) : null;
    if (def && (def.versions?.length || def.bases?.length) && !(typeof isSpellScroll === 'function' && isSpellScroll(item))) {
      let vid = item.itemVersion;
      const b = parseInt(item.magicBonus) || 0;
      const vb = b && (def.versions || []).find(v => v.bonus === b);
      if (vb) vid = vb.id;
      itemApplyChoice(item, def, vid, item.itemBase);
      return;
    }
    return _o.apply(this, arguments);
  };
  window.refreshVariableItemText = refreshVariableItemText;
}
{
  const _o = getEffectiveItemRarity;
  getEffectiveItemRarity = function (item) {
    if (item && item._uid && item.key && (item.itemVersion != null || item.itemBase)) {
      const def = getMagicItemDef(item.key);
      if (def && (def.versions?.length || def.bases?.length)) return itemChoiceInfo(def, item.itemVersion, item.itemBase).rarity;
    }
    const r = _o.apply(this, arguments);
    return r === 'varies' ? 'var' : r;
  };
  window.getEffectiveItemRarity = getEffectiveItemRarity;
}
{
  const _o = getEffectiveItemDesc;
  getEffectiveItemDesc = function (item) {
    const def = item?.key ? getMagicItemDef(item.key) : null;
    if (def && def.versions?.length && item._uid && item.itemVersion != null && !(typeof isSpellScroll === 'function' && isSpellScroll(item))) {
      const r = itemChoiceInfo(def, item.itemVersion, item.itemBase);
      return r.desc + (def.descTail ? '\n\n' + def.descTail : '');
    }
    return _o.apply(this, arguments);
  };
  window.getEffectiveItemDesc = getEffectiveItemDesc;
}

function _itAfterOwnedChange() {
  try { renderMagicItemsPanel(); } catch (e) {}
  try { if (typeof renderResourceTracker === 'function') renderResourceTracker(); } catch (e) {}
  try { recalcAll(); } catch (e) {}
  try { debouncedSave(); } catch (e) {}
}
// Change the version / base of an owned item
function changeOwnedItemChoice(idx) {
  const item = currentChar?.magicItems?.[idx]; if (!item) return;
  const def = getMagicItemDef(item.key); if (!def || !itemNeedsChoice(def)) return;
  openItemChoicePicker(def, { version: item.itemVersion, base: item.itemBase, okLabel: 'Save',
    onDone: ch => { itemApplyChoice(item, def, ch.version, ch.base); _itAfterOwnedChange(); toast(`${item.name}`, 'ok'); } });
}
window.changeOwnedItemChoice = changeOwnedItemChoice;

// ── item window: version list, bases, Homebrew flag, source ───
function _itSourceLabel(def) {
  if (!def) return '';
  if (def.homebrew) return 'Homebrew';
  return (def.source || '') + (def.page ? ' p.' + def.page : '');
}
function _itDecorateDetail(item) {
  if (!item) return;
  const def = item._uid ? getMagicItemDef(item.key) : item;
  if (!def) return;
  const metaEl = document.getElementById('mi-detail-meta');
  const bodyEl = document.getElementById('mi-detail-body');
  if (metaEl) {
    let extra = '';
    if (def.homebrew) extra += `<span class="meta-pill" style="color:#e8873a;border:1px solid #e8873a66" title="Not in Items.csv - kept as homebrew. Review it.">⚑ Homebrew</span>`;
    else if (def.source) extra += `<span class="meta-pill" style="color:var(--text3)">${_itE(_itSourceLabel(def))}</span>`;
    if (item._uid && itemNeedsChoice(def)) {
      const idx = (currentChar?.magicItems || []).indexOf(item);
      if (idx !== -1) extra += `<button class="tbtn" style="font-size:max(10px,var(--fmin,0px));padding:2px 8px" onclick="closeModal('magic-item-detail-modal');changeOwnedItemChoice(${idx})">Change version…</button>`;
    }
    metaEl.insertAdjacentHTML('beforeend', extra);
  }
  if (bodyEl && !item._uid) {
    let html = '';
    if (def.versions?.length > 1) {
      html += `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)"><div class="field-label" style="margin-bottom:4px">Versions</div>` +
        def.versions.map(v => { const col = RARITY_COLOURS[v.rarity] || 'var(--text2)'; return `<div style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));padding:2px 0">${_itE(v.name)} <span style="color:${col};text-transform:capitalize;font-size:max(10px,var(--fmin,0px))">· ${_itE(rarityLabel(v.rarity))}</span></div>`; }).join('') + '</div>';
    }
    if (def.bases?.length > 1) {
      html += `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)"><div class="field-label" style="margin-bottom:4px">Can be made from (${def.bases.length})</div>
        <div style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text2);line-height:1.6">${def.bases.map(_itE).join(' · ')}</div></div>`;
    }
    if (html) bodyEl.insertAdjacentHTML('beforeend', html);
  }
}
{
  const _o = openMagicItemDetailModal;
  openMagicItemDetailModal = function (keyOrItem) {
    const item = (typeof keyOrItem === 'string') ? getMagicItemDef(keyOrItem) : keyOrItem;
    if (item && item._uid && currentChar) {
      const def = getMagicItemDef(item.key);
      const idx = (currentChar.magicItems || []).indexOf(item);
      if (idx !== -1 && _itNeedsPick(item, def)) {
        openItemChoicePicker(def, { version: item.itemVersion, base: item.itemBase, okLabel: 'Save',
          onDone: ch => { itemApplyChoice(item, def, ch.version, ch.base); _itAfterOwnedChange(); _o(item); try { _itDecorateDetail(item); } catch (e) {} } });
        return;
      }
    }
    const r = _o.apply(this, arguments);
    try { _itDecorateDetail(item); } catch (e) { console.error('item detail', e); }
    return r;
  };
  window.openMagicItemDetailModal = openMagicItemDetailModal;
}
{
  const _o = populateMagicItemEditForm;
  populateMagicItemEditForm = function (item) {
    const r = _o.apply(this, arguments);
    try {
      const host = document.getElementById('mi-edit-bonus-row')?.parentElement;
      let btn = document.getElementById('mi-edit-choice-row');
      const def = item?.key ? getMagicItemDef(item.key) : null;
      const idx = (currentChar?.magicItems || []).indexOf(item);
      if (!def || !itemNeedsChoice(def) || idx === -1) { if (btn) btn.style.display = 'none'; return r; }
      if (!btn && host) {
        btn = document.createElement('div'); btn.id = 'mi-edit-choice-row'; btn.style.marginBottom = '8px';
        host.insertBefore(btn, document.getElementById('mi-edit-bonus-row'));
      }
      if (btn) {
        btn.style.display = '';
        const info = itemChoiceInfo(def, item.itemVersion, item.itemBase);
        btn.innerHTML = `<div class="field-label">Version</div><div style="display:flex;align-items:center;gap:8px">
          <span style="font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));color:${RARITY_COLOURS[info.rarity] || 'var(--text)'}">${_itE(info.name)}</span>
          <button class="tbtn" type="button" style="font-size:max(10px,var(--fmin,0px));padding:2px 8px" onclick="closeModal('mi-edit-modal');changeOwnedItemChoice(${idx})">Change…</button></div>`;
      }
    } catch (e) { console.error('item edit', e); }
    return r;
  };
  window.populateMagicItemEditForm = populateMagicItemEditForm;
}

// ── browser helpers: search covers version and base names; rarity filter covers Varies ──
const _itSearchCache = new WeakMap();
function _itSearchText(item) {
  if (!item || typeof item !== 'object') return '';
  let t = _itSearchCache.get(item);
  if (t === undefined) {
    t = [(item.versions || []).map(v => v.name).join(' | '), Object.values(item.baseRows || {}).join(' | '), (item.alsoIn || []).join(' ')].join(' | ');
    _itSearchCache.set(item, t);
  }
  return t;
}
window._itSearchText = _itSearchText;
function _itRarityMatches(item, rarF) {
  const r = item.rarity === 'varies' ? 'var' : item.rarity;
  if (r === rarF) return true;
  if (r === 'var') return (item.versions || []).some(v => v.rarity === rarF) || Object.values(item.baseRarity || {}).includes(rarF);
  return false;
}
window._itRarityMatches = _itRarityMatches;
function _itBrowserTags(item) {
  let t = '';
  if (item.homebrew) t += '<span class="sp-tag" style="color:#e8873a;border-color:#e8873a" title="Not in Items.csv - kept as homebrew">⚑ Homebrew</span>';
  if ((item.versions?.length || 0) > 1) t += `<span class="sp-tag" title="${_itE(item.versions.map(v => v.label || v.name).join(', '))}">${item.versions.length} versions</span>`;
  if ((item.bases?.length || 0) > 1) t += `<span class="sp-tag" title="Choose what it is made from when you add it">${item.bases.length} bases</span>`;
  return t;
}
window._itBrowserTags = _itBrowserTags;

// ── saved characters move to the new entries when opened ──────
// An item whose exact old key the DM has edited stays as the DM's own item. Nothing changes until
// the DM's edits have loaded (this runs again after every load of them).
function _itMigrateChar(c) {
  if (!c || !Array.isArray(c.magicItems)) return 0;
  let n = 0;
  const dmReady = (typeof _dmItemsLoadedOnce === 'undefined') ? true : !!_dmItemsLoadedOnce;
  const dmOv = (typeof _dmItemOverrides !== 'undefined' && _dmItemOverrides) || {};
  if (!dmReady) return 0;   // the DM's edits decide names and which items stay as they are: wait for them
  c.magicItems.forEach(mi => {
    if (!mi || !mi.key || mi.isCustom || mi.geniesVessel) return;
    const a = ITEM_KEY_ALIASES[mi.key];
    if (a && (!dmReady || dmOv[mi.key])) return;
    const def = getMagicItemDef(a ? a[0] : mi.key);
    if (!def) return;
    let ver = null, base = null, moved = false;
    if (a) { ver = a[1]; base = a[2]; mi.key = a[0]; moved = true; }
    const hasChoice = (def.versions?.length || 0) > 0 || (def.bases?.length || 0) > 0 || !!def.fixedBase;
    if (!hasChoice) {
      const scroll = typeof isSpellScroll === 'function' && isSpellScroll(mi);
      if (!scroll && !mi.tiers) {
        if (mi.name !== def.name) { mi.name = def.name; n++; }
        if (def.rarity && def.rarity !== 'var' && mi.rarity !== def.rarity) { mi.rarity = def.rarity; n++; }
        const att = !!def.attunement;
        if (mi.attunement !== att) { mi.attunement = att; if (!att) mi.attuned = false; n++; }
        if ((def.attunementNote ?? null) !== (mi.attunementNote ?? null)) mi.attunementNote = def.attunementNote ?? null;
      }
      if (moved) n++;
      return;
    }
    if (mi.itemVersion !== undefined && mi.itemBase !== undefined && !moved) return;   // already done
    const tier = mi.tiers ? (mi.tiers[String(mi.magicBonus || 1)] || null) : null;
    if (ver == null && mi.itemVersion != null) ver = mi.itemVersion;
    if (ver == null && def.versions?.length) {
      const b = parseInt(mi.magicBonus) || 0;
      const vb = (b && !tier) ? def.versions.find(v => v.bonus === b) : null;
      const nm = ((tier && tier.name) || mi.name || '').toLowerCase();
      const vn = def.versions.find(v => (v.name || '').toLowerCase() === nm);
      const vr = tier ? def.versions.find(v => v.rarity === tier.rarity) : null;
      ver = vb ? vb.id : vn ? vn.id : vr ? vr.id : null;
    }
    if (base == null && mi.itemBase) base = mi.itemBase;
    if (base == null && def.bases?.length) base = _itBaseFromKeys(def, mi);
    if (ver == null && base == null && !moved && !def.fixedBase && (def.versions?.length || 0) !== 1 && (def.bases?.length || 0) !== 1) return;   // asked when next opened
    const keep = { equipped: mi.equipped, quantity: mi.quantity, weaponKey: mi.weaponKey, armourKey: mi.armourKey, ammoType: mi.ammoType, effects: mi.effects };
    const before = JSON.stringify([mi.key, mi.name, mi.rarity, mi.itemVersion, mi.itemBase]);
    itemApplyChoice(mi, def, ver, base);
    // keep the weapon/armour the character already used when this item's choice doesn't name one,
    // and the item's own effects unless the chosen version has its own
    ['weaponKey', 'armourKey', 'ammoType'].forEach(f => { if (!mi[f] && keep[f]) mi[f] = keep[f]; });
    if (!(_itVersion(def, mi.itemVersion)?.effects) && keep.effects) mi.effects = keep.effects;
    mi.equipped = keep.equipped; if (keep.quantity != null) mi.quantity = keep.quantity;
    if (def.versions?.length) { delete mi.tiers; if (tier) mi.magicBonus = 0; }
    if (JSON.stringify([mi.key, mi.name, mi.rarity, mi.itemVersion, mi.itemBase]) !== before) n++;
  });
  // Artificer plans the character knows ("key@bonus")
  const inf = c.class_choices?.infusions_known;
  if (Array.isArray(inf) && dmReady) {
    c.class_choices.infusions_known = inf.map(pid => {
      const [k, b] = String(pid).split('@');
      const al = ITEM_KEY_ALIASES[k]; if (!al || dmOv[k]) return pid;
      const nb = b || (al[1] && /^\d$/.test(String(al[1])) ? al[1] : '');
      n++;
      return al[0] + (nb ? '@' + nb : '');
    });
  }
  return n;
}
window._itMigrateChar = _itMigrateChar;
// DM edits retired at the item audit: these items follow Items.csv now
const ITEM_RETIRED_DM_EDITS = (() => { try { return JSON.parse(document.getElementById('data-item-retired-dm-edits').textContent); } catch (e) { return []; } })();
{
  const _o = loadDMItemOverrides;
  loadDMItemOverrides = async function () {
    const r = await _o.apply(this, arguments);
    try {
      let gone = 0;
      ITEM_RETIRED_DM_EDITS.forEach(k => { if (_dmItemOverrides && Object.prototype.hasOwnProperty.call(_dmItemOverrides, k)) { delete _dmItemOverrides[k]; gone++; } });
      if (gone) { _dmItemOverrides = { ..._dmItemOverrides }; try { renderMagicItemBrowser(); } catch (e) {} try { if (typeof dmRenderItemsList === 'function') dmRenderItemsList(); } catch (e) {} }
    } catch (e) { console.error('retired DM edits', e); }
    // redraw only: the character is saved with the next change the player makes (a read-only preview never saves)
    try { if (currentChar && _itMigrateChar(currentChar) > 0) { try { renderMagicItemsPanel(); } catch (e) {} try { recalcAll(); } catch (e) {} } } catch (e) { console.error('item migration', e); }
    return r;
  };
  window.loadDMItemOverrides = loadDMItemOverrides;
}
