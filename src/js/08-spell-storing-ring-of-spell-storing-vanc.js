
// ═══════════════════════════════════════════════════════════════════════
// SPELL STORING - Ring of Spell Storing / Vancian Helm
// The item's owner records each spell cast into it (who cast it, at what
// slot level, with what save DC and attack bonus) and casts it back out.
// Stored spells live on the item itself (item.storedSpells), so they move
// with it if it is given away. No dice, no writes to anyone else's file.
// ═══════════════════════════════════════════════════════════════════════
const SPELL_STORING_ITEMS = {
  // up to 5 levels of spell slots in total, spells of level 1-5
  ring_of_spell_storing: { maxLevels: 5, minSpellLevel: 1, maxSpellLevel: 5, word: 'ring' },
  // one spell of level 1-4; a new spell replaces the stored one
  vancian_helm:          { maxSpells: 1, replaces: true, minSpellLevel: 1, maxSpellLevel: 4, word: 'helm' },
};
const _ssE = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _ssOrd = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const _ssSign = n => (n >= 0 ? '+' : '') + n;

function getSpellStoringRule(item) { return item ? (SPELL_STORING_ITEMS[item.key] || null) : null; }
function _ssItemName(item) { return item.customName || item.name || 'Item'; }
function _ssFind(uid) {
  const item = (currentChar?.magicItems || []).find(m => m._uid === uid);
  const rule = getSpellStoringRule(item);
  return item && rule ? { item, rule } : null;
}
// What is stored and how much room is left.
function getSpellStoringState(item) {
  const rule = getSpellStoringRule(item); if (!rule) return null;
  const stored = Array.isArray(item.storedSpells) ? item.storedSpells : [];
  const usedLevels = stored.reduce((n, s) => n + (parseInt(s.level, 10) || 0), 0);
  let maxStoreLevel;
  if (rule.maxLevels) maxStoreLevel = Math.min(rule.maxSpellLevel, rule.maxLevels - usedLevels);
  else maxStoreLevel = (rule.replaces || stored.length < (rule.maxSpells || 1)) ? rule.maxSpellLevel : 0;
  const canCast = !(item.attunement && !item.attuned);
  const capText = rule.maxLevels ? `${usedLevels} / ${rule.maxLevels} levels` : `${stored.length} / ${rule.maxSpells || 1} spell${(rule.maxSpells || 1) > 1 ? 's' : ''}`;
  return { rule, stored, usedLevels, maxStoreLevel: Math.max(0, maxStoreLevel), canCast, capText };
}
// Every stored spell across the character's items (Spells tab, Quick Play, PDFs).
function getStoredSpellEntries() {
  const out = [];
  (currentChar?.magicItems || []).forEach(item => {
    const st = getSpellStoringState(item); if (!st) return;
    st.stored.forEach(s => out.push({ item, uid: item._uid, itemName: _ssItemName(item), canCast: st.canCast, s }));
  });
  return out;
}
function _ssStatLine(s) {
  const bits = [];
  if (s.caster) bits.push('cast by ' + s.caster);
  if (s.dc || s.dc === 0) bits.push('DC ' + s.dc);
  if (s.atk || s.atk === 0) bits.push(_ssSign(parseInt(s.atk, 10) || 0) + ' to hit');
  if (s.ability) bits.push(String(s.ability).toUpperCase());
  return bits.join(' \u00b7 ');
}
// One line per stored spell for the full PDF's magic item write-up.
function spellStoringPdfText(item) {
  try {
    const st = getSpellStoringState(item); if (!st) return '';
    if (!st.stored.length) return `\nStored spells (${st.capText}): none`;
    return `\nStored spells (${st.capText}): ` + st.stored.map(s => `${s.name} (level ${s.level}${_ssStatLine(s) ? '; ' + _ssStatLine(s).replace(/ \u00b7 /g, ', ') : ''})`).join('; ');
  } catch (e) { return ''; }
}

// ── shared list markup (item card + Spells tab) ────────────────────────
function _ssListHtml(item, opts = {}) {
  const st = getSpellStoringState(item); if (!st) return '';
  const uid = _ssE(item._uid);
  const ro = !!window._previewMode;            // Party Overview preview: list only, no actions
  const pips = st.rule.maxLevels
    ? `<span style="letter-spacing:2px;color:var(--gold)">${'\u25a0'.repeat(Math.min(st.usedLevels, st.rule.maxLevels))}<span style="color:var(--text3)">${'\u25a1'.repeat(Math.max(0, st.rule.maxLevels - st.usedLevels))}</span></span>` : '';
  const rows = st.stored.map(s => `
    <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--border)">
      <div style="flex:1;min-width:0">
        <span onclick="openSpellDetailModal('${_ssE(s.key)}','${_ssE(String(s.name).replace(/\\/g, '\\\\').replace(/'/g, "\\'"))}')" style="cursor:pointer;font-family:var(--font-body);font-size:13px;color:var(--text);text-decoration:underline dotted;text-underline-offset:3px">${_ssE(s.name)}</span>
        <span style="font-family:var(--font-ui);font-size:10px;color:var(--gold);margin-left:4px">${_ssOrd(parseInt(s.level, 10) || 1)} level</span>
        <div style="font-family:var(--font-ui);font-size:10px;color:var(--text3);line-height:1.5">${_ssE(_ssStatLine(s))}</div>
      </div>
      ${ro ? '' : `<button class="tbtn" style="min-height:32px;${st.canCast ? 'color:var(--accent);border-color:var(--accent)' : 'opacity:.5;cursor:not-allowed'}" ${st.canCast ? '' : 'disabled title="Requires attunement"'} onclick="castStoredSpell('${uid}','${_ssE(s.id)}')">Cast</button>
      <button class="tbtn" style="min-height:32px;min-width:32px;color:var(--text3)" title="Remove without casting" onclick="removeStoredSpell('${uid}','${_ssE(s.id)}')">\u2715</button>`}
    </div>`).join('');
  const room = st.maxStoreLevel > 0
    ? (st.rule.maxLevels ? `${st.rule.maxLevels - st.usedLevels} level${st.rule.maxLevels - st.usedLevels === 1 ? '' : 's'} free` : (st.stored.length && st.rule.replaces ? 'a new spell replaces the stored one' : 'empty'))
    : 'full';
  return `
    <div class="ss-panel" data-ss-uid="${uid}" style="${opts.bare ? '' : 'margin-top:12px;padding-top:10px;border-top:1px solid var(--border)'}">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-family:var(--font-ui);font-size:9px;font-weight:600;letter-spacing:.5px;color:var(--text3);text-transform:uppercase;margin-bottom:4px">
        <span>${opts.title ? _ssE(opts.title) + ' \u00b7 ' : ''}Stored spells \u00b7 ${st.capText}</span>${pips}
      </div>
      ${rows || '<div style="font-family:var(--font-ui);font-size:11px;color:var(--text3);padding:4px 0">Nothing stored.</div>'}
      ${!ro && !st.canCast && st.stored.length ? '<div style="font-family:var(--font-ui);font-size:10px;color:var(--amber);padding-top:4px">Attune to this item to cast from it.</div>' : ''}
      <div style="display:${ro ? 'none' : 'flex'};align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap">
        <button class="tbtn" style="min-height:32px;${st.maxStoreLevel > 0 ? '' : 'opacity:.5;cursor:not-allowed'}" ${st.maxStoreLevel > 0 ? '' : 'disabled'} onclick="openStoreSpellModal('${uid}')">+ Store a spell</button>
        <span style="font-family:var(--font-ui);font-size:10px;color:var(--text3)">${room}</span>
      </div>
    </div>`;
}

function _ssRefresh() {
  // item card, if it is showing one of these items
  const open = document.querySelector('#mi-detail-body .ss-panel');
  if (open) { const f = _ssFind(open.dataset.ssUid); if (f) open.outerHTML = _ssListHtml(f.item); else open.remove(); }
  try { renderStoredSpellsPanel(); } catch (e) {}
  try { if (typeof renderMagicItemsPanel === 'function') renderMagicItemsPanel(); } catch (e) {}
  try { if (typeof renderQuickPlay === 'function' && currentChar) renderQuickPlay(); } catch (e) {}
}

// ── Spells tab panel ───────────────────────────────────────────────────
function renderStoredSpellsPanel() {
  const anchor = document.getElementById('sp-class-manage-bar');
  let el = document.getElementById('sp-stored-spells-panel');
  const items = (currentChar?.magicItems || []).filter(m => m._uid && getSpellStoringRule(m));
  if (!anchor || !items.length) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'sp-stored-spells-panel';
    el.style.cssText = 'margin:8px 0;padding:10px 12px;border:1px solid var(--border,#444);border-radius:8px;background:var(--bg2)';
    anchor.insertAdjacentElement('afterend', el);
  }
  el.innerHTML = items.map((m, i) => `<div style="${i ? 'margin-top:12px;padding-top:10px;border-top:1px solid var(--border)' : ''}">${_ssListHtml(m, { bare: true, title: _ssItemName(m) })}</div>`).join('');
}
window.renderStoredSpellsPanel = renderStoredSpellsPanel;

// ── own slots (only used when the owner is the caster) ─────────────────
function _ssMySlot(level) {
  const ss = typeof computeSpellSlotsForChar === 'function' ? computeSpellSlotsForChar(currentChar) : { levels: [] };
  const l = (ss.levels || []).find(x => x.level === level);
  if (l && l.max - (l.used || 0) > 0) return { kind: 'slot', max: l.max, left: l.max - (l.used || 0) };
  const w = ss.warlock;
  if (w && w.slotLevel === level && w.max - (w.used || 0) > 0) return { kind: 'pact', max: w.max, left: w.max - (w.used || 0) };
  return null;
}
function _ssSpendMySlot(level) {
  const a = _ssMySlot(level); if (!a) return false;
  const u = currentChar.spell_slots_used = currentChar.spell_slots_used || {};
  for (let i = 0; i < a.max; i++) {
    const k = a.kind === 'pact' ? `pact_slot_${i}` : `slot_${level}_${i}`;
    if (!u[k]) { u[k] = true; break; }
  }
  try { if (typeof renderSpellSlots === 'function') renderSpellSlots(); } catch (e) {}
  return true;
}

// ── "Store a spell" ────────────────────────────────────────────────────
let _ssDraft = null;
function openStoreSpellModal(uid) {
  if (window._previewMode) return;
  const f = _ssFind(uid); if (!f) return;
  const st = getSpellStoringState(f.item);
  if (st.maxStoreLevel <= 0) { toast(`${_ssItemName(f.item)} is full`, 'warn'); return; }
  const mine = new Set((typeof buildKnownSpellRows === 'function' ? buildKnownSpellRows() : [])
    .filter(r => r.pipType !== 'locked-level' && r.pipType !== 'subclass-locked').map(r => r.key));
  const stats = typeof calcSpellStats === 'function' ? calcSpellStats() : {};
  const hasCasting = !!stats.ability;
  _ssDraft = { uid, who: (hasCasting && !isDM) ? 'me' : 'other', key: null, level: null, mineOnly: mine.size > 0, q: '', mine,
    myDc: stats.dc ?? '', myAtk: stats.atk ?? '', myAb: stats.ability || '', spend: !isDM };
  document.getElementById('ss-store-overlay')?.remove();
  const ov = document.createElement('div'); ov.id = 'ss-store-overlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
  ov.innerHTML = `<div style="background:var(--bg2,#1d1a26);border:1px solid var(--border,#444);border-radius:10px;max-width:460px;width:100%;max-height:calc(92vh / var(--zoom, 1));max-height:calc(92dvh / var(--zoom, 1));overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:var(--border2,#666) transparent;padding:16px;color:var(--text,#ddd);font-family:var(--font-ui,sans-serif);font-size:12px">
    <div style="font-family:var(--font-label);letter-spacing:1px;font-size:13px;margin-bottom:4px">STORE A SPELL</div>
    <div id="ss-sub" style="color:var(--text3);margin-bottom:12px;line-height:1.5"></div>
    <label style="display:block;margin-bottom:4px">Who cast it into the ${_ssE(st.rule.word || 'item')}?</label>
    <div id="ss-who" style="display:flex;gap:6px;margin-bottom:12px"></div>
    <label style="display:block;margin-bottom:4px">Spell</label>
    <input id="ss-q" class="info-input" placeholder="Search spells..." autocomplete="off" style="width:100%;font-size:16px;margin-bottom:6px"/>
    <label id="ss-mine-row" style="display:flex;align-items:center;gap:6px;margin-bottom:6px;color:var(--text2)"><input type="checkbox" id="ss-mine" style="width:18px;height:18px"/> Only spells on my sheet</label>
    <div id="ss-list" style="max-height:190px;overflow-y:auto;overflow-x:hidden;border:1px solid var(--border);border-radius:6px;margin-bottom:12px;scrollbar-width:thin;scrollbar-color:var(--border2,#666) transparent;color-scheme:dark"></div>
    <div id="ss-detail"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
      <button class="tbtn" id="ss-cancel" style="min-height:36px">Cancel</button>
      <button class="tbtn" id="ss-go" style="min-height:36px;color:var(--accent);border-color:var(--accent)">Store</button>
    </div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#ss-cancel').onclick = () => ov.remove();
  ov.querySelector('#ss-q').oninput = e => { _ssDraft.q = e.target.value; _ssRenderStoreList(); };
  ov.querySelector('#ss-mine').onchange = e => { _ssDraft.mineOnly = e.target.checked; _ssRenderStoreList(); };
  ov.querySelector('#ss-go').onclick = _ssConfirmStore;
  _ssRenderStore();
}
window.openStoreSpellModal = openStoreSpellModal;

function _ssRenderStore() {
  const ov = document.getElementById('ss-store-overlay'); const d = _ssDraft; if (!ov || !d) return;
  const f = _ssFind(d.uid); if (!f) { ov.remove(); return; }
  const st = getSpellStoringState(f.item);
  const replacing = st.rule.replaces && st.stored.length ? st.stored[0] : null;
  ov.querySelector('#ss-sub').innerHTML = `${_ssE(_ssItemName(f.item))} \u00b7 ` + (st.rule.maxLevels
    ? `${st.rule.maxLevels - st.usedLevels} of ${st.rule.maxLevels} levels free. A spell takes up levels equal to the slot it was cast with.`
    : `holds one spell of level ${st.rule.minSpellLevel}-${st.rule.maxSpellLevel}.`)
    + (replacing ? ` <span style="color:var(--amber)">Storing a new spell replaces ${_ssE(replacing.name)}.</span>` : '');
  const pill = (id, label) => `<button class="tbtn" data-who="${id}" style="min-height:36px;flex:1;${d.who === id ? 'color:var(--accent);border-color:var(--accent)' : ''}">${label}</button>`;
  const who = ov.querySelector('#ss-who');
  who.innerHTML = pill('me', 'Me') + pill('other', 'Someone else');
  who.querySelectorAll('button').forEach(b => b.onclick = () => { d.who = b.dataset.who; _ssRenderStore(); });
  const mineRow = ov.querySelector('#ss-mine-row');
  mineRow.style.display = (d.who === 'me' && d.mine.size) ? 'flex' : 'none';
  ov.querySelector('#ss-mine').checked = !!d.mineOnly;
  _ssRenderStoreList();
}

function _ssRenderStoreList() {
  const ov = document.getElementById('ss-store-overlay'); const d = _ssDraft; if (!ov || !d) return;
  const f = _ssFind(d.uid); if (!f) return;
  const st = getSpellStoringState(f.item);
  const q = d.q.trim().toLowerCase();
  const onlyMine = d.who === 'me' && d.mineOnly && d.mine.size;
  const list = PHB_SPELL_LIST.filter(s => s.level >= st.rule.minSpellLevel && s.level <= st.maxStoreLevel
      && (!onlyMine || d.mine.has(s.key)) && (!q || s.name.toLowerCase().includes(q)))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  if (d.key && !list.some(s => s.key === d.key)) { d.key = null; d.level = null; }
  const box = ov.querySelector('#ss-list');
  box.innerHTML = list.length ? list.slice(0, 250).map(s => `<div data-ss-key="${_ssE(s.key)}" style="padding:8px 10px;cursor:pointer;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:8px;font-size:13px;${d.key === s.key ? 'background:var(--bg3,rgba(255,255,255,.08));color:var(--accent)' : ''}"><span>${_ssE(s.name)}</span><span style="color:var(--text3);flex-shrink:0">level ${s.level}</span></div>`).join('')
    : `<div style="padding:10px;color:var(--text3)">No spell of level ${st.rule.minSpellLevel}${st.maxStoreLevel > st.rule.minSpellLevel ? '-' + st.maxStoreLevel : ''} matches.</div>`;
  box.querySelectorAll('[data-ss-key]').forEach(n => n.onclick = () => {
    d.key = n.dataset.ssKey; d.level = PHB_SPELL_LIST.find(s => s.key === d.key)?.level || 1; _ssRenderStoreList();
  });
  _ssRenderStoreDetail(st);
}

function _ssRenderStoreDetail(st) {
  const ov = document.getElementById('ss-store-overlay'); const d = _ssDraft; if (!ov || !d) return;
  const det = ov.querySelector('#ss-detail'), go = ov.querySelector('#ss-go');
  const sp = d.key ? PHB_SPELL_LIST.find(s => s.key === d.key) : null;
  if (!sp) { det.innerHTML = '<div style="color:var(--text3)">Pick a spell above.</div>'; go.disabled = true; go.style.opacity = '.5'; return; }
  go.disabled = false; go.style.opacity = '';
  const levels = []; for (let l = sp.level; l <= st.maxStoreLevel; l++) levels.push(l);
  if (!levels.includes(d.level)) d.level = levels[0];
  const inp = 'class="info-input" style="width:100%;font-size:16px"';
  const mySlot = d.who === 'me' ? _ssMySlot(d.level) : null;
  det.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 10px">
      <div style="grid-column:1/-1"><label style="display:block;margin-bottom:4px">Slot level used</label>
        <select id="ss-level" ${inp}>${levels.map(l => `<option value="${l}" ${l === d.level ? 'selected' : ''}>${_ssOrd(l)} level${l > sp.level ? ' (upcast)' : ''}</option>`).join('')}</select></div>
      ${d.who === 'other' ? `<div style="grid-column:1/-1"><label style="display:block;margin-bottom:4px">Caster's name</label><input id="ss-caster" ${inp} value="${_ssE(d.caster || '')}" placeholder="e.g. Ess" autocomplete="off"/></div>` : ''}
      <div><label style="display:block;margin-bottom:4px">${d.who === 'me' ? 'My' : 'Their'} spell save DC</label><input id="ss-dc" type="number" inputmode="numeric" ${inp} value="${_ssE(d.who === 'me' ? d.myDc : (d.dc ?? ''))}"/></div>
      <div><label style="display:block;margin-bottom:4px">${d.who === 'me' ? 'My' : 'Their'} spell attack bonus</label><input id="ss-atk" type="number" inputmode="numeric" ${inp} value="${_ssE(d.who === 'me' ? d.myAtk : (d.atk ?? ''))}"/></div>
    </div>
    ${d.who === 'me' ? `<label style="display:flex;align-items:center;gap:6px;margin-top:10px;${mySlot ? '' : 'color:var(--text3)'}"><input type="checkbox" id="ss-spend" style="width:18px;height:18px" ${mySlot && d.spend ? 'checked' : ''} ${mySlot ? '' : 'disabled'}/> ${mySlot ? `Tick off one of my ${_ssOrd(d.level)}-level ${mySlot.kind === 'pact' ? 'Pact Magic ' : ''}slots (${mySlot.left} left)` : `I have no ${_ssOrd(d.level)}-level slot left to tick off`}</label>` : ''}`;
  det.querySelector('#ss-level').onchange = e => { _ssKeepInputs(); d.level = parseInt(e.target.value, 10); _ssRenderStoreDetail(st); };
  const sp2 = det.querySelector('#ss-spend'); if (sp2) sp2.onchange = e => { d.spend = e.target.checked; };
}
function _ssKeepInputs() {
  const ov = document.getElementById('ss-store-overlay'); const d = _ssDraft; if (!ov || !d) return;
  const v = id => ov.querySelector(id)?.value;
  if (d.who === 'me') { if (v('#ss-dc') !== undefined) d.myDc = v('#ss-dc'); if (v('#ss-atk') !== undefined) d.myAtk = v('#ss-atk'); }
  else { if (v('#ss-dc') !== undefined) d.dc = v('#ss-dc'); if (v('#ss-atk') !== undefined) d.atk = v('#ss-atk'); if (v('#ss-caster') !== undefined) d.caster = v('#ss-caster'); }
}

function _ssConfirmStore() {
  const ov = document.getElementById('ss-store-overlay'); const d = _ssDraft; if (!ov || !d) return;
  if (window._previewMode) { ov.remove(); return; }
  const f = _ssFind(d.uid); if (!f) { ov.remove(); return; }
  _ssKeepInputs();
  const st = getSpellStoringState(f.item);
  const sp = PHB_SPELL_LIST.find(s => s.key === d.key); if (!sp) return;
  const level = parseInt(d.level, 10);
  if (!(level >= sp.level && level <= st.maxStoreLevel)) { toast('That slot level no longer fits', 'warn'); _ssRenderStore(); return; }
  const num = v => (v === '' || v === null || v === undefined || isNaN(parseInt(v, 10))) ? null : parseInt(v, 10);
  const entry = {
    id: 'ss_' + Math.random().toString(36).slice(2, 10), key: sp.key, name: sp.name, level,
    caster: d.who === 'me' ? (currentChar.charName || 'Me') : String(d.caster || '').trim(),
    dc: num(d.who === 'me' ? d.myDc : d.dc), atk: num(d.who === 'me' ? d.myAtk : d.atk),
    ability: d.who === 'me' ? (d.myAb || '') : '',
  };
  if (d.who === 'other' && !entry.caster) { toast("Enter the caster's name", 'warn'); ov.querySelector('#ss-caster')?.focus(); return; }
  let spent = false;
  if (d.who === 'me' && ov.querySelector('#ss-spend')?.checked) spent = _ssSpendMySlot(level);
  if (!Array.isArray(f.item.storedSpells)) f.item.storedSpells = [];
  if (st.rule.replaces) f.item.storedSpells = [];
  f.item.storedSpells.push(entry);
  ov.remove(); _ssDraft = null;
  if (typeof debouncedSave === 'function') debouncedSave();
  _ssRefresh();
  toast(`${sp.name} stored in ${_ssItemName(f.item)}${spent ? ` \u00b7 ${_ssOrd(level)}-level slot used` : ''}`, 'ok');
}

// ── cast / remove ──────────────────────────────────────────────────────
function castStoredSpell(uid, id) {
  if (window._previewMode) return;
  const f = _ssFind(uid); if (!f) return;
  const st = getSpellStoringState(f.item);
  const s = st.stored.find(x => x.id === id); if (!s) return;
  if (!st.canCast) { toast(`Attune to ${_ssItemName(f.item)} to cast from it`, 'warn'); return; }
  if (!confirm(`Cast ${s.name} (${_ssOrd(s.level)} level) from ${_ssItemName(f.item)}?\n\nIt leaves the ${st.rule.word || 'item'} once cast.`)) return;
  f.item.storedSpells = st.stored.filter(x => x.id !== id);
  if (typeof debouncedSave === 'function') debouncedSave();
  _ssRefresh();
  window._ssCastNote = { key: s.key, s, itemName: _ssItemName(f.item) };
  try { if (typeof closeModal === 'function') closeModal('magic-item-detail-modal'); } catch (e) {}
  openSpellDetailModal(s.key, s.name);
  toast(`${s.name} cast from ${_ssItemName(f.item)}`, 'ok');
}
function removeStoredSpell(uid, id) {
  if (window._previewMode) return;
  const f = _ssFind(uid); if (!f) return;
  const s = (f.item.storedSpells || []).find(x => x.id === id); if (!s) return;
  if (!confirm(`Remove ${s.name} from ${_ssItemName(f.item)} without casting it?`)) return;
  f.item.storedSpells = f.item.storedSpells.filter(x => x.id !== id);
  if (typeof debouncedSave === 'function') debouncedSave();
  _ssRefresh();
}
window.castStoredSpell = castStoredSpell; window.removeStoredSpell = removeStoredSpell;
window.getStoredSpellEntries = getStoredSpellEntries; window.getSpellStoringState = getSpellStoringState;
window.spellStoringPdfText = spellStoringPdfText;

// ── hooks into the existing sheet ──────────────────────────────────────
(function () {
  const wrap = (name, after) => {
    const orig = window[name]; if (typeof orig !== 'function') return;
    const w = function () { const r = orig.apply(this, arguments); try { after.apply(this, arguments); } catch (e) { console.warn('[spell storing]', name, e.message); } return r; };
    window[name] = w;
  };
  // item card: stored-spell list under the description, for an owned item
  wrap('openMagicItemDetailModal', function (keyOrItem) {
    const body = document.getElementById('mi-detail-body'); if (!body) return;
    body.querySelectorAll('.ss-panel').forEach(n => n.remove());
    if (keyOrItem && typeof keyOrItem === 'object' && keyOrItem._uid && getSpellStoringRule(keyOrItem)
        && (currentChar?.magicItems || []).includes(keyOrItem)) body.insertAdjacentHTML('beforeend', _ssListHtml(keyOrItem));
  });
  wrap('renderClassManageBar', function () { renderStoredSpellsPanel(); });
  // spell card opened by "Cast": say where it came from and whose numbers apply
  wrap('openSpellDetailModal', function (key) {
    const old = document.getElementById('ss-cast-note'); if (old) old.remove();
    const n = window._ssCastNote; window._ssCastNote = null;
    if (!n || n.key !== key) return;
    const body = document.getElementById('spell-detail-body'); if (!body) return;
    const el = document.createElement('div'); el.id = 'ss-cast-note';
    el.style.cssText = 'margin-bottom:12px;padding:8px 10px;border:1px solid var(--accent);border-radius:8px;font-family:var(--font-ui);font-size:12px;line-height:1.5';
    el.innerHTML = `<b style="color:var(--accent);letter-spacing:1px">VIA ${_ssE(n.itemName.toUpperCase())}</b> - ${_ssOrd(n.s.level)}-level slot${_ssStatLine(n.s) ? ' \u00b7 ' + _ssE(_ssStatLine(n.s)) : ''}. It has now left the item.`;
    body.insertBefore(el, body.firstChild);
  });
})();
