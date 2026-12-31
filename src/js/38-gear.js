// ═══════════════════════════════════════════════════════════════════════
// GEAR (28 Oct) - mundane items work like magic items: a gear row on a
// character links to a catalogue entry (SRD_GEAR, from Items.csv) by key, so
// its name, text, weight and wiring come from the catalogue. Players can give
// it their own name and a note. Anything that isn't in the catalogue is
// Custom Gear (custom: true): free name, text and weight, as gear always was.
//   row: { key, name (catalogue name), qty, weight (catalogue), containerUid,
//          customName?, note?, _uid }      custom: { custom: true, name, qty, weight, desc }
// Wiring per catalogue key (GEAR_FX, from the item's text, tools/gearfx.py):
//   acts  - rows on the Attacks panel (saving throw with its DC, or an attack, damage, range)
//   uses  - a tracker (Healer's Kit: ten uses)      use - used up when used (Use button: one fewer)
//   notes - what the sheet can't do itself ("Not automatic")
// The DM can add gear to the catalogue (stored in _dm_gear.json, not in _dm_items.json).
// ═══════════════════════════════════════════════════════════════════════
let GEAR_FX = {}; try { GEAR_FX = JSON.parse(document.getElementById('data-gear-fx')?.textContent || '{}'); } catch (e) {}
const _gE = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// ── catalogue ──
let _dmGear = {}, _dmGearSHA = null, _dmGearLoaded = false;
const _gearBook = {};   // book entries the DM has changed, to put back if the DM's entry is deleted
function _gearApplyDm() {
  if (typeof SRD_GEAR === 'undefined') return;
  // take out earlier DM entries, put back book ones
  for (let i = SRD_GEAR.length - 1; i >= 0; i--) if (SRD_GEAR[i]._dmGear) SRD_GEAR.splice(i, 1);
  Object.values(_gearBook).forEach(b => { if (!SRD_GEAR.some(g => g.key === b.key)) SRD_GEAR.push(b); });
  Object.values(_dmGear).forEach(d => {
    if (!d || !d.key) return;
    const i = SRD_GEAR.findIndex(g => g.key === d.key);
    if (i >= 0) { if (!_gearBook[d.key]) _gearBook[d.key] = SRD_GEAR[i]; SRD_GEAR.splice(i, 1); }
    SRD_GEAR.push({ ...d, _dmGear: true });
  });
  _gearIdx = null;
}
let _gearIdx = null;
function gearDef(key) {
  if (key == null || typeof SRD_GEAR === 'undefined') return null;
  if (!_gearIdx || _gearIdx.n !== SRD_GEAR.length) { _gearIdx = { n: SRD_GEAR.length, m: new Map() }; SRD_GEAR.forEach(g => _gearIdx.m.set(g.key, g)); }
  return _gearIdx.m.get(key) || null;
}
window.gearDef = gearDef;
function gearFx(key) {
  const d = gearDef(key);
  if (d?._dmGear) return { uses: d.uses || null, use: !!d.use, notes: d.notes || [], acts: d.acts || [] };
  return GEAR_FX[key] || {};
}
window.gearFx = gearFx;
async function loadDMGear() {
  try {
    const { content, sha } = await Store.read('_dm_gear.json');
    if (_dmGearLoaded && _dmGearSHA === sha) return;
    _dmGear = content.gear || {}; _dmGearSHA = sha; _dmGearLoaded = true;
  } catch (e) {
    if (!_dmGearLoaded) { _dmGear = {}; _dmGearSHA = null; }
  }
  _gearApplyDm();
  try { if (typeof renderGearBrowser === 'function' && document.getElementById('gear-browser-modal') && !document.getElementById('gear-browser-modal').classList.contains('hidden')) renderGearBrowser(); } catch (e) {}
}
window.loadDMGear = loadDMGear;
async function saveDMGear() {
  try { const r = await Store.putFile('_dm_gear.json', { gear: _dmGear }, _dmGearSHA); if (r?.content?.sha) _dmGearSHA = r.content.sha; }
  catch (e) {
    if (e.status !== 422 && e.status !== 409) throw e;
    let fresh = {}, sha = null;
    try { const f = await Store.getFile('_dm_gear.json'); fresh = f.content.gear || {}; sha = f.sha; } catch (e2) {}
    _dmGear = Object.assign({}, fresh, _dmGear);
    const r = await Store.putFile('_dm_gear.json', { gear: _dmGear }, sha); if (r?.content?.sha) _dmGearSHA = r.content.sha;
  }
  try { const f = await Store.getFile('_dm_gear.json'); _dmGearSHA = f.sha; } catch (e) {}
}
if (typeof loadDMItemOverrides === 'function') {
  const _o = loadDMItemOverrides;
  loadDMItemOverrides = async function () { const r = await _o.apply(this, arguments); try { await loadDMGear(); } catch (e) {} return r; };
  window.loadDMItemOverrides = loadDMItemOverrides;
}

// ── linking a character's gear rows to the catalogue ──
function _gearByName(n) {
  n = String(n || '').toLowerCase().trim();
  if (!n || typeof SRD_GEAR === 'undefined') return null;
  const hit = x => SRD_GEAR.find(g => g.name.toLowerCase() === x);
  return hit(n) || (n.endsWith('es') && hit(n.slice(0, -2))) || (n.endsWith('s') && !n.endsWith('ss') && hit(n.slice(0, -1))) || null;
}
// "Oil (3 flasks)" -> Oil x3; "10 Torches" -> Torch x10; "Book (history)" -> Book, note "history";
// "Arcane Focus (Crystal)" -> Crystal
function gearMatchName(name) {
  const nm = String(name || '').trim();
  if (!nm) return null;
  let g = _gearByName(nm);
  if (g) return { g, n: 1 };
  let m = /^(.*?)\s*\((\d+)\s*([a-z ]*)\)\s*$/i.exec(nm) || /^(.*?)\s*[x×]\s*(\d+)\s*$/i.exec(nm);
  if (m && (g = _gearByName(m[1]))) return { g, n: parseInt(m[2]) || 1 };
  m = /^(\d+)\s+(.*)$/.exec(nm);
  if (m && (g = _gearByName(m[2]))) return { g, n: parseInt(m[1]) || 1 };
  m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(nm);
  if (m) {
    if (/^(arcane|druidic|holy) focus|^holy symbol/i.test(m[1]) && (g = _gearByName(m[2].replace(/^quarterstaff$/i, 'Staff')))) return { g, n: 1 };
    if (!/same as|any\b|choose/i.test(m[2]) && (g = _gearByName(m[1]))) return { g, n: 1, note: m[2] };
  }
  return null;
}
window.gearMatchName = gearMatchName;
// an older copy of the catalogue text (saved when the row was added) is not a note of the player's
function _gearSameText(a, b) {
  const w = s => new Set(String(s || '').toLowerCase().match(/[a-z]{3,}/g) || []);
  const A = w(a), B = w(b); if (!A.size) return true;
  let n = 0; A.forEach(x => { if (B.has(x)) n++; });
  if (n / A.size >= 0.6) return true;
  return (typeof SRD_GEAR !== 'undefined') && SRD_GEAR.some(g => g.desc && String(g.desc).slice(0, 40).toLowerCase() === String(a).slice(0, 40).toLowerCase());
}
function gearLinkRows(char) {
  let n = 0;
  const uid = row => _stableUid('g_', char, row, char.equipment);
  (char?.equipment || []).forEach(row => {
    if (!row || row.custom) return;
    if (row.key) {
      const g = gearDef(row.key);
      if (g) { if (row.name !== g.name) { row.name = g.name; n++; } if ((row.weight || '') !== (g.weight || '')) { row.weight = g.weight || ''; n++; } }
      if (!row._uid) { row._uid = uid(row); n++; }
      return;
    }
    const hit = gearMatchName(row.name);
    if (!hit) { row.custom = true; n++; return; }
    const g = hit.g, old = String(row.desc || '').trim();
    row.key = g.key; row.name = g.name; row.weight = g.weight || '';
    row.qty = (parseInt(row.qty) || 1) * hit.n;
    const notes = [hit.note, old && !_gearSameText(old, g.desc) ? old : ''].filter(Boolean);
    if (notes.length) row.note = notes.join('\n');
    delete row.desc;
    row._uid = uid(row);
    n++;
  });
  return n;
}
window.gearLinkRows = gearLinkRows;
const gearRowName = row => (row?.customName || row?.name || 'Item');
window.gearRowName = gearRowName;

// ── uses trackers (Healer's Kit) on the Resources panel ──
function gearSyncTrackers(char) {
  if (!char) return 0;
  if (!char.customResources) char.customResources = [];
  let n = 0;
  const want = new Set();
  (char.equipment || []).forEach(row => {
    if (!row?.key || row.custom) return;
    const u = gearFx(row.key).uses; if (!u?.max) return;
    const id = 'gear_' + row._uid; want.add(id);
    if (!char.customResources.some(r => r.id === id)) {
      char.customResources.push({ id, name: gearRowName(row), desc: '', max: u.max * Math.max(1, parseInt(row.qty) || 1), recovery: u.recovery || 'none', _fromGear: row._uid });
      n++;
    }
  });
  for (let i = char.customResources.length - 1; i >= 0; i--) {
    const r = char.customResources[i];
    if (r._fromGear && !want.has(r.id)) { char.customResources.splice(i, 1); n++; }
  }
  return n;
}
window.gearSyncTrackers = gearSyncTrackers;

if (typeof renderUnifiedInventory === 'function') {
  const _o = renderUnifiedInventory;
  renderUnifiedInventory = function () {
    let changed = 0;
    try { if (currentChar) { changed += gearLinkRows(currentChar); changed += gearSyncTrackers(currentChar); } } catch (e) { console.warn('[gear] link', e); }
    const r = _o.apply(this, arguments);
    if (changed) { try { debouncedSave(); } catch (e) {} try { if (typeof renderResourceTracker === 'function') renderResourceTracker(); } catch (e) {} }
    return r;
  };
  window.renderUnifiedInventory = renderUnifiedInventory;
}

// ── the inventory row for linked gear (custom rows keep the editable row) ──
function _gearRowHtml(r, containerPicker) {
  const row = r.item, g = gearDef(row.key), i = r.idx;
  const fx = gearFx(row.key);
  const sub = [row.customName ? (g?.name || row.name) : (g?.category || ''), row.note ? '📝 ' + String(row.note).slice(0, 60) : '',
    fx.acts?.length ? 'on Attacks' : '', fx.uses ? 'uses tracked' : ''].filter(Boolean);
  return `
    <div class="inv-row" data-kind="gear" data-idx="${i}" style="display:flex;align-items:center;gap:6px;padding:5px 8px;background:rgba(255,255,255,.02);border:1px solid var(--border);border-radius:var(--radius);cursor:pointer"
      onclick="openGearWindow(${i})" onmouseover="this.style.background='rgba(255,255,255,.06)'" onmouseout="this.style.background='rgba(255,255,255,.02)'">
      <span onpointerdown="startInventoryDrag(event,'gear',${i})" onclick="event.stopPropagation()" style="cursor:grab;color:var(--text3);font-size:max(14px,var(--fmin,0px));flex-shrink:0;padding:0 2px;touch-action:none" title="Drag to reorder">⠿</span>
      ${typeof itemThumbImg === 'function' ? itemThumbImg(row.key, 30) : ''}
      <span style="font-family:var(--font-ui);font-size:max(8px,var(--fmin,0px));font-weight:700;color:var(--text3);border:1px solid var(--text3);border-radius:3px;padding:1px 4px;flex-shrink:0;letter-spacing:calc(.3px*var(--track,1))">GEAR</span>
      <input type="number" min="1" value="${row.qty || 1}" onclick="event.stopPropagation()" style="width:34px;text-align:center;background:var(--bg2);border:1px solid var(--border);border-radius:3px;padding:2px;color:var(--text);font-size:max(11px,var(--fmin,0px));flex-shrink:0"
        oninput="currentChar.equipment[${i}].qty=parseInt(this.value)||1;debouncedSave()" onchange="renderUnifiedInventory()"/>
      <div class="inv-row-name" style="flex:1;min-width:0;overflow:hidden">
        <div style="font-family:var(--font-body);font-size:max(12px,var(--fmin,0px));color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_gE(gearRowName(row))}</div>
        ${sub.length || r.containerUid ? `<div style="font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${[...sub.map(_gE), r.containerUid && typeof containerBadge === 'function' ? containerBadge(r.containerUid) : ''].filter(Boolean).join(' · ')}</div>` : ''}
      </div>
      ${row.weight ? `<span style="font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));color:var(--text3);flex-shrink:0" title="Weight of one">${_gE(row.weight)}</span>` : ''}
      <span onclick="event.stopPropagation()">${containerPicker ? containerPicker('gear', i, r.containerUid) : ''}</span>
      <button class="tbtn" style="font-size:max(9px,var(--fmin,0px));padding:1px 5px;flex-shrink:0" onclick="event.stopPropagation();openGiveItemModal('equipment',${i})" title="Give to a party member">🎁</button>
      <button class="sp-del-btn" style="opacity:1;flex-shrink:0" onclick="event.stopPropagation();removeEquipItem(${i})">✕</button>
    </div>`;
}
window._gearRowHtml = _gearRowHtml;

// ── the item window ──
function _gearDC(a) {
  if (a.dc != null) return a.dc;
  if (!a.dcAb) return null;
  try { return 8 + abilityMod(getAbilities()[a.dcAb]) + getProf(); } catch (e) { return null; }
}
function _gearAtk(a) {
  try { return abilityMod(getAbilities()[a.atk]) + getProf() - (typeof exhaustionD20Penalty === 'function' ? exhaustionD20Penalty() : 0); } catch (e) { return 0; }
}
const _gAB = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };
function gearActText(a) {
  const bits = [];
  if (a.save) { const dc = _gearDC(a); bits.push(`${_gAB[a.save]} save${dc != null ? ' DC ' + dc : ''}`); }
  else if (a.atk) { const n = _gearAtk(a); bits.push(`${n >= 0 ? '+' : ''}${n} to hit`); }
  if (a.dmg) bits.push(a.dmg + (a.half ? ' (half on a success)' : ''));
  if (a.cond?.length) bits.push(a.cond.join(', '));
  if (a.note) bits.push(a.note);
  return bits.join(' · ');
}
window.gearActText = gearActText;
let _gearWinIdx = null, _gearWinKey = null;
function _gearWindowHtml(g, row, idx) {
  const fx = gearFx(g.key), parts = [];
  if (fx.acts?.length || fx.uses || fx.use || fx.notes?.length || row) {
    parts.push(`<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)"><div class="field-label" style="margin-bottom:4px">On the sheet</div>`);
    (fx.acts || []).forEach(a => parts.push(`<div style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text2);line-height:1.6">${_gE([a.time === 'Attack' ? 'Attack (in place of one attack)' : a.time, a.range, a.area].filter(Boolean).join(' · '))}: ${_gE(gearActText(a))}</div>`));
    if (fx.acts?.length) parts.push(`<div style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3)">Shown on the Attacks panel while you carry it.</div>`);
    if (fx.uses) parts.push(`<div style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text2);margin-top:4px">${fx.uses.max} uses each, tracked on the Resources panel</div>`);
    if (fx.notes?.length) parts.push(`<div style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text2);line-height:1.5;margin-top:6px"><span style="color:var(--text3)">Not automatic:</span><ul style="margin:2px 0 0 16px;padding:0">${fx.notes.map(n => `<li>${_gE(n)}</li>`).join('')}</ul></div>`);
    if (row && idx != null) {
      if (fx.use) parts.push(`<button class="tbtn" style="margin-top:6px;font-size:max(11px,var(--fmin,0px));color:var(--accent);border-color:var(--accent)" onclick="useGear(${idx})">✦ Use one (${row.qty || 1} left)</button>`);
      parts.push(`<div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
        <label class="field-label" style="margin:0">Your name for it <span style="color:var(--text3);text-transform:none;letter-spacing:0">(optional)</span></label>
        <input class="info-input" id="gear-win-name" value="${_gE(row.customName || '')}" placeholder="${_gE(g.name)}" onchange="setGearCustom(${idx},'customName',this.value)"/>
        <label class="field-label" style="margin:0">Note</label>
        <textarea class="info-input" id="gear-win-note" rows="2" placeholder="e.g. engraved with my mother's name" onchange="setGearCustom(${idx},'note',this.value)">${_gE(row.note || '')}</textarea>
      </div>`);
    }
    parts.push('</div>');
  }
  return parts.join('');
}
function openGearWindow(idxOrKey, otherRow) {
  // otherRow: someone else's gear row (party view) - shown read-only
  const row = otherRow || (typeof idxOrKey === 'number' ? currentChar?.equipment?.[idxOrKey] : null);
  if (row && !otherRow && (row.custom || !row.key)) { if (typeof openGearEditModal === 'function') openGearEditModal(idxOrKey); return; }
  const g = gearDef(row ? row.key : idxOrKey); if (!g) return;
  _gearWinIdx = (row && !otherRow) ? idxOrKey : null; _gearWinKey = g.key;
  const imgEl = document.getElementById('td-detail-img');
  if (imgEl && typeof itemDetailImgTag === 'function') imgEl.innerHTML = itemDetailImgTag(g.key);
  document.getElementById('td-detail-title').textContent = row ? gearRowName(row) : g.name;
  document.getElementById('td-detail-meta').textContent = [row?.customName ? g.name : '', g.category, g.weight, g.value, g.source, g._dmGear ? 'DM' : '', row && (row.qty || 1) > 1 ? '×' + row.qty : ''].filter(Boolean).join(' · ');
  let body = typeof renderItemMarkdown === 'function' ? renderItemMarkdown(g.desc || '') : _gE(g.desc || '');
  if (!g.desc) body = '<p style="color:var(--text3)">No further details.</p>';
  if (row?.note) body += `<p style="color:var(--text2)"><strong>Note:</strong> ${_gE(row.note).replace(/\n/g, '<br>')}</p>`;
  if (typeof linkifyGlossaryTerms === 'function') body = linkifyGlossaryTerms(body, g.name);
  document.getElementById('td-detail-body').innerHTML = body + _gearWindowHtml(g, otherRow ? null : row, _gearWinIdx);
  openModal('treasure-detail-modal');
  if (typeof positionItemDetailImgOutside === 'function') positionItemDetailImgOutside('td-detail-img', 'td-detail-content-wrap');
}
window.openGearWindow = openGearWindow;
function setGearCustom(idx, field, val) {
  const row = currentChar?.equipment?.[idx]; if (!row) return;
  val = String(val || '').trim();
  if (val) row[field] = val; else delete row[field];
  try { renderUnifiedInventory(); } catch (e) {}
  try { debouncedSave(); } catch (e) {}
  document.getElementById('td-detail-title').textContent = gearRowName(row);
}
window.setGearCustom = setGearCustom;
function useGear(idx) {
  const row = currentChar?.equipment?.[idx]; if (!row) return;
  const name = gearRowName(row), q = Math.max(1, parseInt(row.qty) || 1);
  if (q > 1) row.qty = q - 1; else removeEquipItem(idx);
  try { closeModal('treasure-detail-modal'); } catch (e) {}
  try { renderUnifiedInventory(); } catch (e) {}
  try { renderAttacksPanel(); } catch (e) {}
  try { debouncedSave(); } catch (e) {}
  toast(`${name}: used one${q > 1 ? `, ${q - 1} left` : ', none left'}`, 'ok');
}
window.useGear = useGear;
// the catalogue view from the gear browser and Tool Proficiencies shows the same "On the sheet" part
if (typeof openToolDetailModal === 'function') {
  const _o = openToolDetailModal;
  openToolDetailModal = function (name) {
    const r = _o.apply(this, arguments);
    try {
      const g = (typeof SRD_GEAR !== 'undefined') ? SRD_GEAR.find(x => x.name.toLowerCase() === String(name).toLowerCase()) : null;
      if (g) document.getElementById('td-detail-body').insertAdjacentHTML('beforeend', _gearWindowHtml(g, null, null));
    } catch (e) {}
    return r;
  };
  window.openToolDetailModal = openToolDetailModal;
}

// ── adding gear: catalogue rows link by key; "Custom Gear" is a free row ──
if (typeof addGearFromCatalog === 'function') {
  addGearFromCatalog = function (key) {
    if (!currentChar) return;
    const g = gearDef(key); if (!g) return;
    if (!currentChar.equipment) currentChar.equipment = [];
    // the same item again stacks on a plain row of it (not one with its own name, a note, or in a container)
    const same = currentChar.equipment.find(e => e && e.key === g.key && !e.custom && !e.customName && !e.note && !e.containerUid);
    if (same) same.qty = (parseInt(same.qty) || 1) + 1;
    else currentChar.equipment.push({ key: g.key, name: g.name, qty: 1, weight: g.weight || '', _uid: 'g_' + Math.random().toString(36).slice(2, 10) });
    renderEquipList();
    if (typeof renderToolLanguageProfsBlock === 'function') renderToolLanguageProfsBlock();
    try { renderAttacksPanel(); } catch (e) {}
    debouncedSave();
    toast(`Added ${g.name}.`, 'ok');
  };
  window.addGearFromCatalog = addGearFromCatalog;
}
if (typeof replaceGearRowFromCatalog === 'function') {
  const _o = replaceGearRowFromCatalog;
  replaceGearRowFromCatalog = function (key) {
    const row = currentChar?.equipment?.[_gearBrowserReplaceRowIdx];
    const r = _o.apply(this, arguments);
    try {
      const g = gearDef(key);
      if (row && g) {
        const old = String(row.desc || '').trim();
        row.key = g.key; row.name = g.name; row.weight = g.weight || ''; delete row.custom;
        if (old && !_gearSameText(old, g.desc)) row.note = old;
        delete row.desc;
        if (!row._uid) row._uid = 'g_' + Math.random().toString(36).slice(2, 10);
        renderUnifiedInventory(); debouncedSave();
      }
    } catch (e) {}
    return r;
  };
  window.replaceGearRowFromCatalog = replaceGearRowFromCatalog;
}
if (typeof addEquipItem === 'function') {
  addEquipItem = function () {
    if (!currentChar) return;
    if (!currentChar.equipment) currentChar.equipment = [];
    currentChar.equipment.push({ custom: true, name: '', qty: 1, weight: '', desc: '' });
    renderEquipList();
    debouncedSave();
  };
  window.addEquipItem = addEquipItem;
}

// ── gear on the Attacks panel ──
if (typeof renderAttacksPanel === 'function') {
  const _o = renderAttacksPanel;
  renderAttacksPanel = function () {
    const r = _o.apply(this, arguments);
    try {
      const body = document.getElementById('attacks-panel-body'); if (!body || !currentChar) return r;
      const rows = [];
      (currentChar.equipment || []).forEach((row, idx) => {
        if (!row?.key || row.custom || row.containerUid) return;
        (gearFx(row.key).acts || []).forEach(a => rows.push({ row, idx, a }));
      });
      if (!rows.length) return r;
      const sep = document.createElement('div');
      sep.style.cssText = 'font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));color:var(--text3);letter-spacing:calc(1px*var(--track,1));text-transform:var(--caps,uppercase);margin:10px 0 4px;border-bottom:1px solid var(--border);padding-bottom:2px';
      sep.textContent = 'Gear';
      body.appendChild(sep);
      rows.forEach(({ row, idx, a }) => {
        const fx = gearFx(row.key);
        const stat = a.save ? (_gearDC(a) != null ? 'DC ' + _gearDC(a) : '-') : a.atk ? ((n => (n >= 0 ? '+' : '') + n)(_gearAtk(a))) : '-';
        const lab = a.save ? `${_gAB[a.save]} Save` : a.atk ? 'To Hit' : '';
        const el = document.createElement('div');
        el.className = 'attack-row';
        el.style.cssText = 'background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);display:grid;grid-template-columns:minmax(120px,auto) 1fr auto auto auto;gap:0 8px;align-items:center;padding:5px 8px;margin-bottom:3px;cursor:pointer';
        el.title = 'Click for the item';
        el.addEventListener('click', () => openGearWindow(idx));
        el.innerHTML = `
          <div><div class="attack-name">${_gE(gearRowName(row))}${(row.qty || 1) > 1 ? ` <span style="color:var(--text3);font-size:max(10px,var(--fmin,0px))">×${row.qty}</span>` : ''}</div>
            <div class="attack-sub">${_gE([a.time === 'Attack' ? 'Attack (replaces one)' : a.time, a.range, a.area].filter(Boolean).join(' · '))}</div></div>
          <div style="font-family:var(--font-body);font-size:max(11px,var(--fmin,0px));color:var(--text2);padding:0 12px;line-height:1.4">${_gE([a.cond?.join(', '), a.half ? 'half on a success' : '', a.note].filter(Boolean).join(' · '))}</div>
          <div style="text-align:center"><div class="attack-stat">${stat}</div><div class="attack-stat-label">${lab || '&nbsp;'}</div></div>
          <div style="text-align:center"><div class="attack-stat" style="font-size:max(11px,var(--fmin,0px))">${_gE(a.dmg || '-')}</div><div class="attack-stat-label">Damage</div></div>
          <div>${fx.use ? `<button class="tbtn" style="font-size:max(9px,var(--fmin,0px));padding:2px 6px" onclick="event.stopPropagation();useGear(${idx})" title="Use one">Use</button>` : ''}</div>`;
        body.appendChild(el);
      });
    } catch (e) { console.warn('[gear] attacks', e); }
    return r;
  };
  window.renderAttacksPanel = renderAttacksPanel;
}

// ── DM: add or change gear in the catalogue ──
function dmOpenGearEditor(key) {
  if (!isDM) return;
  const g = key ? gearDef(key) : null;
  const d = g ? (_dmGear[key] || { ...g, ...(GEAR_FX[key] ? { uses: GEAR_FX[key].uses, use: GEAR_FX[key].use, notes: GEAR_FX[key].notes } : {}) }) : { name: '', category: 'Adventuring Gear', weight: '', value: '', desc: '' };
  let m = document.getElementById('dm-gear-editor');
  if (!m) {
    m = document.createElement('div'); m.id = 'dm-gear-editor'; m.className = 'modal-overlay hidden';
    m.style.cssText = 'background:rgba(0,0,0,.6);backdrop-filter:blur(3px)';
    document.body.appendChild(m);
  }
  const cats = [...new Set(SRD_GEAR.map(x => x.category).filter(Boolean))].sort();
  m.innerHTML = `<div class="modal-box" style="max-width:520px;max-height:calc(90vh / var(--zoom, 1));overflow-y:auto">
    <div class="modal-header"><span class="modal-title">${g ? 'Edit gear' : 'New gear'}</span><button class="modal-close" onclick="closeModal('dm-gear-editor')">×</button></div>
    <div style="display:flex;flex-direction:column;gap:8px;padding:12px 20px">
      <label class="field-label">Name</label><input class="info-input" id="dge-name" value="${_gE(d.name)}"/>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <div style="flex:2;min-width:140px"><label class="field-label">Category</label><input class="info-input" id="dge-cat" list="dge-cats" value="${_gE(d.category || '')}"/><datalist id="dge-cats">${cats.map(c => `<option value="${_gE(c)}">`).join('')}</datalist></div>
        <div style="flex:1;min-width:80px"><label class="field-label">Weight</label><input class="info-input" id="dge-wt" value="${_gE(d.weight || '')}" placeholder="1 lb."/></div>
        <div style="flex:1;min-width:80px"><label class="field-label">Cost</label><input class="info-input" id="dge-val" value="${_gE(d.value || '')}" placeholder="5 GP"/></div>
      </div>
      <label class="field-label">Text</label><textarea class="info-input" id="dge-desc" rows="7">${_gE(d.desc || '')}</textarea>
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <label style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px))"><input type="checkbox" id="dge-use" ${d.use ? 'checked' : ''}/> Used up when used (Use button takes one off)</label>
        <label style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px))">Uses each <input class="info-input" id="dge-uses" type="number" min="0" style="width:60px;display:inline-block" value="${d.uses?.max || ''}"/></label>
      </div>
      <label class="field-label">Not automatic (one per line)</label><textarea class="info-input" id="dge-notes" rows="3">${_gE((d.notes || []).join('\n'))}</textarea>
      <div id="dge-status" style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3)"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        ${g && _dmGear[key] ? `<button class="tbtn" style="color:var(--red);border-color:var(--red)" onclick="dmDeleteGear('${_gE(key)}')">${_gearBook[key] ? 'Revert to book' : 'Delete'}</button>` : ''}
        <button class="tbtn" style="color:var(--accent);border-color:var(--accent)" onclick="dmSaveGear(${g ? `'${_gE(key)}'` : 'null'})">Save</button>
      </div>
    </div></div>`;
  openModal('dm-gear-editor', true);
}
window.dmOpenGearEditor = dmOpenGearEditor;
async function dmSaveGear(key) {
  const v = id => document.getElementById(id)?.value?.trim() || '';
  const name = v('dge-name'); const st = document.getElementById('dge-status');
  if (!name) { st.textContent = 'Name is required.'; st.style.color = 'var(--red)'; return; }
  key = key || name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const book = _gearBook[key] || (gearDef(key) && !gearDef(key)._dmGear ? gearDef(key) : null);
  const uses = parseInt(v('dge-uses')) || 0;
  const entry = { key, name, category: v('dge-cat') || 'Adventuring Gear', weight: v('dge-wt') || null, value: v('dge-val') || null, desc: v('dge-desc'),
    source: book ? (book.source || null) : 'Homebrew', ...(book?.page ? { page: book.page } : {}),
    use: !!document.getElementById('dge-use')?.checked, ...(uses ? { uses: { max: uses, recovery: 'none' } } : {}),
    notes: v('dge-notes').split('\n').map(s => s.trim()).filter(Boolean), ...(book && GEAR_FX[key]?.acts ? { acts: GEAR_FX[key].acts } : {}) };
  _dmGear[key] = entry;
  st.textContent = 'Saving…';
  try { await saveDMGear(); _gearApplyDm(); closeModal('dm-gear-editor'); try { renderGearBrowser(); } catch (e) {} toast(`${name} saved to the gear catalogue`, 'ok'); }
  catch (e) { st.textContent = 'Failed to save: ' + e.message; st.style.color = 'var(--red)'; }
}
window.dmSaveGear = dmSaveGear;
async function dmDeleteGear(key) {
  if (!_dmGear[key]) return;
  if (!confirm(_gearBook[key] ? 'Put the book version of this gear back?' : 'Delete this gear from the catalogue? Characters who have it keep their copy.')) return;
  delete _dmGear[key];
  try { await saveDMGear(); _gearApplyDm(); closeModal('dm-gear-editor'); try { renderGearBrowser(); } catch (e) {} toast('Done', 'ok'); }
  catch (e) { toast('Failed: ' + e.message, 'warn'); }
}
window.dmDeleteGear = dmDeleteGear;
// the gear browser: DM gets "New gear" and an edit button on each row
if (typeof renderGearBrowser === 'function') {
  const _o = renderGearBrowser;
  renderGearBrowser = function () {
    const r = _o.apply(this, arguments);
    try {
      const top = document.getElementById('gear-browser-custom-btn');
      let nb = document.getElementById('gear-browser-dm-new');
      if (isDM && top && !nb) top.insertAdjacentHTML('afterend', `<button id="gear-browser-dm-new" class="tbtn" style="font-size:max(11px,var(--fmin,0px));padding:6px 10px;margin-left:6px;color:var(--accent);border-color:var(--accent)" onclick="dmOpenGearEditor()">＋ New gear (DM)</button>`);
      if (!isDM && nb) nb.remove();
      if (isDM) document.querySelectorAll('#gear-browser-list > div').forEach(el => {
        if (el.querySelector('.gear-dm-edit')) return;
        const m = /addGearFromCatalog\('([^']+)'\)|replaceGearRowFromCatalog\('([^']+)'\)/.exec(el.innerHTML); const k = m && (m[1] || m[2]); if (!k) return;
        el.insertAdjacentHTML('beforeend', `<span class="gear-dm-edit" style="font-size:max(12px,var(--fmin,0px));color:var(--text3);cursor:pointer;padding:2px 6px" title="Edit (DM)" onclick="event.stopPropagation();dmOpenGearEditor('${k}')">✎</span>`);
        if (gearDef(k)?._dmGear) el.querySelector('div').insertAdjacentHTML('beforeend', '<div style="font-family:var(--font-ui);font-size:max(8px,var(--fmin,0px));color:var(--accent)">DM</div>');
      });
    } catch (e) {}
    return r;
  };
  window.renderGearBrowser = renderGearBrowser;
}

// another character's linked gear (party view, DM views) opens the catalogue window read-only
if (typeof openInventoryItemDetailModal === 'function') {
  const _o = openInventoryItemDetailModal;
  openInventoryItemDetailModal = function (entry, kind) {
    if (kind === 'gear' && entry?.key && !entry.custom && gearDef(entry.key)) { openGearWindow(null, entry); return; }
    return _o.apply(this, arguments);
  };
  window.openInventoryItemDetailModal = openInventoryItemDetailModal;
}
