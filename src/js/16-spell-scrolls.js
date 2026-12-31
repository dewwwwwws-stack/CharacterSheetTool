// ═══════════════════════════════════════════════════════════════════════
// SPELL SCROLLS
// A Spell Scroll holds one spell (item.scrollSpellKey / scrollSpellLevel)
// and is named after it ("Spell Scroll of Fireball (3rd Level)"). This adds:
//  - a "which spell is on this scroll?" picker, opened when a scroll is added
//    and from the item's Choose Spell button
//  - the scroll's own save DC / attack bonus / ability-check DC, read from
//  - Read the scroll: the scroll is used up (quantity -1) and the spell card
//    opens with the scroll's numbers - on the item card, a Spells tab panel
//    and in Quick Play next to the other spells with that casting time.
// ═══════════════════════════════════════════════════════════════════════
const _scE = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _scOrd = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const _scJs = v => _scE(String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

function isSpellScroll(item) {
  if (!item || (item.type || '').toLowerCase() !== 'scroll') return false;
  return item.key === 'spell_scroll' || /^spell_scroll_(cantrip|level_\d)$/.test(item.key || '') || !!item.scrollSpellKey;
}
function scrollFixedLevel(item) {
  const k = item?.key || '';
  if (k === 'spell_scroll_cantrip') return 0;
  const m = /^spell_scroll_level_(\d)$/.exec(k); return m ? parseInt(m[1], 10) : null;
}
// The scroll's numbers for a given level, from that level's catalog text
function scrollNumbers(level) {
  const cat = typeof getEffectiveMagicItemsCatalog === 'function' ? getEffectiveMagicItemsCatalog() : [];
  const def = cat.find(d => d.key === (level === 0 ? 'spell_scroll_cantrip' : 'spell_scroll_level_' + level));
  const t = String(def?.desc || '');
  const m = /spell save DC is (\d+), and the attack bonus is \+(\d+)/i.exec(t);
  const c = /make a DC (\d+) ability check/i.exec(t);
  if (m) return { dc: +m[1], atk: +m[2], checkDc: c ? +c[1] : 10 + level };
  // Spell Scroll table (SRD 5.2): save DC and attack bonus by spell level
  const T = [[13, 5], [13, 5], [13, 5], [15, 7], [15, 7], [17, 9], [17, 9], [18, 10], [18, 10], [19, 11]][level] || [null, null];
  return { dc: T[0], atk: T[1], checkDc: 10 + level };
}
function _scMaxSlotLevel() {
  try {
    const ss = computeSpellSlotsForChar(currentChar);
    let mx = Math.max(0, ...(ss.levels || []).filter(l => l.max > 0).map(l => l.level));
    if (ss.warlock?.max && ss.warlock.slotLevel) mx = Math.max(mx, ss.warlock.slotLevel);
    return mx;
  } catch (e) { return 0; }
}
function _scOnMyList(sp) {
  try { const mine = getCharSpellClasses(); return !mine.length ? false : (sp.classes || []).some(c => mine.includes(String(c).toLowerCase())); } catch (e) { return null; }
}
// Everything the sheet needs to show about a scroll's spell
function getScrollInfo(item) {
  if (!isSpellScroll(item) || !item.scrollSpellKey) return null;
  const spell = SRD_SPELL_LIST.find(s => s.key === item.scrollSpellKey); if (!spell) return null;
  const level = item.scrollSpellLevel ?? spell.level;
  const n = scrollNumbers(level);
  const onList = _scOnMyList(spell);
  const tooHigh = level > 0 && level > _scMaxSlotLevel();
  return { item, spell, level, ...n, onList, tooHigh, qty: Math.max(1, parseInt(item.quantity, 10) || 1) };
}
window.isSpellScroll = isSpellScroll; window.getScrollInfo = getScrollInfo; window.scrollNumbers = scrollNumbers;
function getScrollEntries() {
  return (currentChar?.magicItems || []).filter(m => m._uid).map(getScrollInfo).filter(Boolean);
}
window.getScrollEntries = getScrollEntries;
function _scStat(i) {
  return [i.dc != null ? 'save DC ' + i.dc : '', i.atk != null ? '+' + i.atk + ' to hit' : ''].filter(Boolean).join(' · ');
}
function _scTime(t) {
  t = String(t || '').trim();
  return /^1\s*a\b/i.test(t) ? 'Action' : /^1\s*(bns|bonus)/i.test(t) ? 'Bonus Action' : /^1\s*rea/i.test(t) ? 'Reaction' : t;
}
function _scLvLabel(l) { return l === 0 ? 'cantrip' : _scOrd(l) + ' level'; }

// ── picker ─────────────────────────────────────────────────────────────
// mode 'save': writes straight to the owned item; mode 'pending': feeds the
// item Edit form's choice (saved with that form's Save button)
let _scDraft = null;
function _scClassesOf(c) {
  return [...new Set((c?.classes || []).map(x => String(x.class || '').toLowerCase()).filter(Boolean))];
}
function openScrollScribe(uid, mode = 'save', opts = {}) {
  if (window._previewMode) return;
  const item = mode === 'grant' ? { key: opts.key, name: opts.name, type: 'scroll' }
    : mode === 'pending' ? (typeof _miEditFormItem !== 'undefined' ? _miEditFormItem : null) : (currentChar?.magicItems || []).find(m => m._uid === uid);
  if (!item) return;
  // whose class lists the spell is checked against: the character it is for
  let who = null, classes;
  const dmTarget = mode === 'pending' && typeof _invModalDMTarget !== 'undefined' && _invModalDMTarget ? _invModalDMTarget : null;
  if (mode === 'grant') { who = opts.targetName || 'their'; classes = opts.classes || []; }
  else if (dmTarget) {
    const f = (typeof _allCharFiles !== 'undefined' ? _allCharFiles : []).find(x => x.id === dmTarget.charId);
    who = dmTarget.charName || 'their'; classes = _scClassesOf(f?.char || (typeof _partyCharCache !== 'undefined' ? _partyCharCache[dmTarget.charId] : null));
  } else { try { classes = getCharSpellClasses(); } catch (e) { classes = []; } }
  const fixed = scrollFixedLevel(item);
  const curKey = mode === 'pending' ? (typeof _miPendingScrollSpellKey !== 'undefined' ? _miPendingScrollSpellKey : null) : item.scrollSpellKey;
  const curLv = mode === 'pending' ? (typeof _miPendingScrollSpellLevel !== 'undefined' ? _miPendingScrollSpellLevel : null) : item.scrollSpellLevel;
  const casts = classes.length > 0 && SRD_SPELL_LIST.some(s => (s.classes || []).some(c => classes.includes(String(c).toLowerCase())));
  _scDraft = { item, mode, opts, who, classes, fixed, key: curKey || null, level: curLv ?? null, q: '', lvF: fixed != null ? String(fixed) : '', mineOnly: casts && (!isDM || !!who) };
  document.getElementById('sc-overlay')?.remove();
  const ov = document.createElement('div'); ov.id = 'sc-overlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
  ov.innerHTML = `<div style="background:var(--bg2,#1d1a26);border:1px solid var(--border,#444);border-radius:10px;max-width:480px;width:100%;max-height:calc(92vh / var(--zoom, 1));max-height:calc(92dvh / var(--zoom, 1));overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;padding:16px;color:var(--text,#ddd);font-family:var(--font-ui,sans-serif);font-size:max(12px,var(--fmin,0px))">
    <div style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1));font-size:max(13px,var(--fmin,0px));margin-bottom:4px">WHICH SPELL IS ON THIS SCROLL?</div>
    <div id="sc-sub" style="color:var(--text3);margin-bottom:12px;line-height:1.5"></div>
    <input id="sc-q" class="info-input" placeholder="Search spells..." autocomplete="off" style="width:100%;font-size:16px;margin-bottom:6px"/>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
      <label id="sc-mine-row" style="display:${casts ? 'flex' : 'none'};align-items:center;gap:6px;color:var(--text2)"><input type="checkbox" id="sc-mine" style="width:18px;height:18px"/> Only spells on ${who ? _scE(who) + '’s' : 'my'} class lists</label>
      <select id="sc-lvf" class="info-input" style="margin-left:auto;font-size:max(14px,var(--fmin,0px));padding:4px 8px;${fixed != null ? 'display:none' : ''}"><option value="">Any level</option><option value="0">Cantrips</option>${[1,2,3,4,5,6,7,8,9].map(l => `<option value="${l}">Level ${l}</option>`).join('')}</select>
    </div>
    <div id="sc-list" style="max-height:200px;overflow-y:auto;overflow-x:hidden;border:1px solid var(--border);border-radius:6px;margin-bottom:12px;scrollbar-width:thin"></div>
    <div id="sc-detail"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
      <button class="tbtn" id="sc-cancel" style="min-height:36px">${mode === 'save' && !item.scrollSpellKey ? 'Later' : 'Cancel'}</button>${mode === 'grant' ? '<button class="tbtn" id="sc-blank" style="min-height:36px" title="Grant it without a spell - the player picks">No spell</button>' : ''}
      <button class="tbtn" id="sc-go" style="min-height:36px;color:var(--accent);border-color:var(--accent)">${mode === 'grant' ? 'Grant' : 'Save'}</button>
    </div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#sc-cancel').onclick = () => ov.remove();
  ov.querySelector('#sc-q').oninput = e => { _scDraft.q = e.target.value; _scRenderList(); };
  ov.querySelector('#sc-mine').checked = _scDraft.mineOnly;
  ov.querySelector('#sc-mine').onchange = e => { _scDraft.mineOnly = e.target.checked; _scRenderList(); };
  ov.querySelector('#sc-lvf').value = _scDraft.lvF;
  ov.querySelector('#sc-lvf').onchange = e => { _scDraft.lvF = e.target.value; _scRenderList(); };
  ov.querySelector('#sc-go').onclick = _scConfirm;
  const blank = ov.querySelector('#sc-blank'); if (blank) blank.onclick = () => { ov.remove(); _scDraft = null; opts.onPick && opts.onPick(null, null); };
  ov.querySelector('#sc-sub').textContent = fixed != null
    ? `${item.customName || item.name || 'Spell Scroll'} holds one ${fixed === 0 ? 'cantrip' : 'level ' + fixed + ' spell'}.`
    : 'Pick the spell written on it. The scroll is then named after the spell, and its level sets the rarity, save DC and attack bonus.';
  _scRenderList();
  setTimeout(() => ov.querySelector('#sc-q')?.focus(), 50);
}
window.openScrollScribe = openScrollScribe;

function _scRenderList() {
  const ov = document.getElementById('sc-overlay'), d = _scDraft; if (!ov || !d) return;
  const q = d.q.trim().toLowerCase();
  const mine = d.classes || [];
  const list = SRD_SPELL_LIST.filter(s => (d.fixed == null || s.level === d.fixed)
      && (d.lvF === '' || String(s.level) === d.lvF)
      && (!d.mineOnly || !mine.length || (s.classes || []).some(c => mine.includes(String(c).toLowerCase())))
      && (!q || s.name.toLowerCase().includes(q)))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  const box = ov.querySelector('#sc-list');
  box.innerHTML = list.length ? list.slice(0, 700).map(s => `<div data-sc-key="${_scE(s.key)}" style="padding:8px 10px;cursor:pointer;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:8px;font-size:max(13px,var(--fmin,0px));${d.key === s.key ? 'background:var(--bg3);color:var(--accent)' : ''}"><span>${_scE(s.name)}</span><span style="color:var(--text3);flex-shrink:0">${s.level === 0 ? 'cantrip' : 'level ' + s.level} · ${_scE(s.school || '')}</span></div>`).join('')
    : '<div style="padding:10px;color:var(--text3)">No spell matches.</div>';
  box.querySelectorAll('[data-sc-key]').forEach(n => n.onclick = () => {
    d.key = n.dataset.scKey; const sp = SRD_SPELL_LIST.find(s => s.key === d.key);
    d.level = d.fixed != null ? d.fixed : sp.level; _scRenderList();
  });
  _scRenderDetail();
}
function _scRenderDetail() {
  const ov = document.getElementById('sc-overlay'), d = _scDraft; if (!ov || !d) return;
  const det = ov.querySelector('#sc-detail'), go = ov.querySelector('#sc-go');
  const sp = d.key ? SRD_SPELL_LIST.find(s => s.key === d.key) : null;
  if (!sp) { det.innerHTML = '<div style="color:var(--text3)">Pick a spell above.</div>'; go.disabled = true; go.style.opacity = '.5'; return; }
  go.disabled = false; go.style.opacity = '';
  if (d.fixed != null) d.level = d.fixed;
  if (d.level == null || d.level < sp.level) d.level = sp.level;
  const levels = []; if (d.fixed == null && sp.level > 0) for (let l = sp.level; l <= 9; l++) levels.push(l);
  const n = scrollNumbers(d.level);
  const rar = d.level <= 1 ? 'common' : d.level <= 3 ? 'uncommon' : d.level <= 5 ? 'rare' : d.level <= 8 ? 'very rare' : 'legendary';
  const onList = d.who ? (d.classes.length ? (sp.classes || []).some(c => d.classes.includes(String(c).toLowerCase())) : false) : _scOnMyList(sp);
  const tooHigh = !d.who && d.level > 0 && d.level > _scMaxSlotLevel();
  const nm = `Spell Scroll of ${sp.name} (${d.level === 0 ? 'Cantrip' : _scOrd(d.level) + ' Level'})`;
  det.innerHTML = `
    ${levels.length > 1 ? `<label style="display:block;margin-bottom:4px">Scroll level</label>
      <select id="sc-level" class="info-input" style="width:100%;font-size:16px;margin-bottom:10px">${levels.map(l => `<option value="${l}" ${l === d.level ? 'selected' : ''}>${_scOrd(l)} level${l > sp.level ? ' (cast at a higher level)' : ''}</option>`).join('')}</select>` : ''}
    <div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg3);line-height:1.6">
      <div style="font-size:max(14px,var(--fmin,0px));font-weight:700;color:${(typeof RARITY_COLOURS !== 'undefined' && RARITY_COLOURS[rar]) || 'var(--text)'}">${_scE(nm)}</div>
      <div style="color:var(--text2)">${_scE(rar)}${n.dc != null ? ` · save DC <b>${n.dc}</b> · <b>+${n.atk}</b> to hit` : ''}</div>
      ${onList === false ? `<div style="color:var(--amber)">Not on ${d.who ? _scE(d.who) + '’s' : 'your'} class spell lists - ${d.who ? 'they' : 'you'} can’t read it without a feature that allows it.</div>` : ''}
      ${onList !== false && tooHigh && n.checkDc ? `<div style="color:var(--amber)">Higher than you can cast: reading it needs a DC ${n.checkDc} spellcasting ability check.</div>` : ''}
    </div>`;
  const sel = det.querySelector('#sc-level'); if (sel) sel.onchange = e => { d.level = parseInt(e.target.value, 10); _scRenderDetail(); };
}
function _scConfirm() {
  const ov = document.getElementById('sc-overlay'), d = _scDraft; if (!ov || !d || !d.key) return;
  const sp = SRD_SPELL_LIST.find(s => s.key === d.key); if (!sp) return;
  const level = d.fixed != null ? d.fixed : Math.max(sp.level, d.level ?? sp.level);
  if (d.mode === 'grant') { ov.remove(); _scDraft = null; d.opts.onPick && d.opts.onPick(sp.key, level); return; }
  if (d.mode === 'pending') {
    try { selectScrollSpell(sp.key); setScrollLevel(level); _miPendingScrollSpellLevel = level; refreshScrollRowDisplay(); } catch (e) {}
    try { if (typeof onMagicItemBonusChange === 'function') { const it = _miEditFormItem; const was = [it.scrollSpellKey, it.scrollSpellLevel]; it.scrollSpellKey = sp.key; it.scrollSpellLevel = level; onMagicItemBonusChange(); it.scrollSpellKey = was[0]; it.scrollSpellLevel = was[1]; } } catch (e) {}
    ov.remove(); _scDraft = null; return;
  }
  const item = d.item;
  item.scrollSpellKey = sp.key; item.scrollSpellLevel = level;
  if (scrollFixedLevel(item) != null) item._baseName = 'Spell Scroll';
  try { if (typeof refreshVariableItemText === 'function') refreshVariableItemText(item); } catch (e) {}
  ov.remove(); _scDraft = null;
  try { closeModal('mi-edit-modal'); } catch (e) {}
  if (typeof debouncedSave === 'function') debouncedSave();
  _scRefresh();
  toast(`${getItemDisplayName(item)} ready`, 'ok');
}

// ── read (use) a scroll ────────────────────────────────────────────────
function readSpellScroll(uid) {
  if (window._previewMode) return;
  const idx = (currentChar?.magicItems || []).findIndex(m => m._uid === uid); if (idx < 0) return;
  const item = currentChar.magicItems[idx], i = getScrollInfo(item); if (!i) { openScrollScribe(uid); return; }
  const lines = [`Read ${getItemDisplayName(item)}?`, '', _bt('842b2067')];
  if (i.onList === false) lines.push('', 'This spell isn’t on your class spell lists, so the scroll is unintelligible to you (unless a feature lets you use it).');
  else if (i.tooHigh && i.checkDc) lines.push('', `It’s higher than you can normally cast: make a DC ${i.checkDc}${_bt('91dd34ee')}`);
  if (!confirm(lines.join('\n'))) return;
  if (i.qty > 1) item.quantity = i.qty - 1;
  else if (typeof removeMagicItem === 'function') removeMagicItem(idx);
  else currentChar.magicItems.splice(idx, 1);
  if (typeof debouncedSave === 'function') debouncedSave();
  _scRefresh();
  window._scCastNote = { key: i.spell.key, i };
  try { closeModal('magic-item-detail-modal'); } catch (e) {}
  openSpellDetailModal(i.spell.key, i.spell.name);
  toast(i.qty > 1 ? `${i.spell.name} read from a scroll · ${i.qty - 1} left` : `${i.spell.name} read from the scroll · it crumbles to dust`, 'ok');
}
window.readSpellScroll = readSpellScroll;

// you can prepare; 2 hours and 50 GP per spell level. Spell Scroll text: an
// Intelligence (Arcana) check (DC by spell level), and whether it succeeds or
// fails, the scroll is destroyed. The check is rolled at the table.
function scrollCopyInfo(i) {
  if (!i || window._previewMode) return null;
  let wiz = false; try { wiz = getCharSpellClasses().includes('wizard'); } catch (e) {}
  if (!wiz) return null;
  const sp = i.spell;
  if (!(sp.level >= 1) || !(sp.classes || []).map(c => String(c).toLowerCase()).includes('wizard')) return null;
  const book = currentChar?.spells?.spellbook || [];
  if (book.some(b => (typeof b === 'string' ? b : b?.key) === sp.key)) return { inBook: true };
  const cat = getMagicItemDef('spell_scroll_level_' + sp.level);
  const m = /copier must succeed on a DC (\d+) Intelligence \(Arcana\)/i.exec(String(cat?.desc || ''));
  return { inBook: false, canPrepare: sp.level <= _scMaxSlotLevel(), dc: m ? +m[1] : null, hours: 2 * sp.level, gp: 50 * sp.level };
}
window.scrollCopyInfo = scrollCopyInfo;
function _scConsume(item) {
  const idx = (currentChar?.magicItems || []).indexOf(item); if (idx < 0) return;
  const q = Math.max(1, parseInt(item.quantity, 10) || 1);
  if (q > 1) item.quantity = q - 1;
  else if (typeof removeMagicItem === 'function') removeMagicItem(idx);
  else currentChar.magicItems.splice(idx, 1);
}
function _scGold() {
  const el = document.getElementById('cur-gp');
  const v = parseInt(el?.value ?? currentChar?.currency?.gp, 10);
  return isNaN(v) ? 0 : v;
}
function openScrollCopy(uid) {
  if (window._previewMode) return;
  const item = (currentChar?.magicItems || []).find(m => m._uid === uid);
  const i = getScrollInfo(item), ci = scrollCopyInfo(i); if (!ci || ci.inBook) return;
  if (!ci.canPrepare) { toast(`You can't prepare ${_scOrd(i.spell.level)}-level spells yet, so you can't copy it`, 'warn'); return; }
  const gold = _scGold();
  document.getElementById('sc-copy-overlay')?.remove();
  const ov = document.createElement('div'); ov.id = 'sc-copy-overlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
  ov.innerHTML = `<div style="background:var(--bg2,#1d1a26);border:1px solid var(--border,#444);border-radius:10px;max-width:440px;width:100%;max-height:calc(92dvh / var(--zoom, 1));overflow-y:auto;padding:16px;color:var(--text,#ddd);font-family:var(--font-ui,sans-serif);font-size:max(13px,var(--fmin,0px));line-height:1.55">
    <div style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1));font-size:max(13px,var(--fmin,0px));margin-bottom:8px">COPY INTO YOUR SPELLBOOK</div>
    <div style="margin-bottom:10px"><b>${_scE(i.spell.name)}</b> <span style="color:var(--text3)">· level ${i.spell.level} Wizard spell</span></div>
    <div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg3);margin-bottom:10px">
      <div>Transcription: <b>${ci.hours} hours</b> and <b>${ci.gp} GP</b>.</div>
      ${ci.dc ? `<div>Then make a <b>DC ${ci.dc} Intelligence (Arcana)</b> check - roll it at the table.</div>` : ''}
      <div style="color:var(--amber)">Whether the check succeeds or fails, the Spell Scroll is destroyed.</div>
    </div>
    <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px;color:${gold >= ci.gp ? 'var(--text2)' : 'var(--amber)'}"><input type="checkbox" id="sc-copy-pay" style="width:18px;height:18px" ${gold >= ci.gp ? 'checked' : ''}/> Take ${ci.gp} GP from my coins (you have ${gold} GP)</label>
    <div style="color:var(--text3);margin-bottom:8px">How did the check go?</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="tbtn" id="sc-copy-ok" style="min-height:40px;flex:1;color:var(--accent);border-color:var(--accent)">Succeeded - copy it</button>
      <button class="tbtn" id="sc-copy-fail" style="min-height:40px;flex:1;color:var(--red);border-color:var(--red)">Failed - scroll lost</button>
    </div>
    <div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="tbtn" id="sc-copy-cancel" style="min-height:36px">Not now</button></div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#sc-copy-cancel').onclick = () => ov.remove();
  const finish = ok => {
    const pay = ov.querySelector('#sc-copy-pay')?.checked;
    ov.remove();
    if (pay) {
      const cur = currentChar.currency = currentChar.currency || {};
      const left = _scGold() - ci.gp; cur.gp = left;
      const el = document.getElementById('cur-gp'); if (el) el.value = left;
      try { if (typeof updateHoldingsSummary === 'function') updateHoldingsSummary(); } catch (e) {}
    }
    if (ok) { try { addSpellToSpellbook(i.spell.key); } catch (e) {} }
    _scConsume(item);
    if (typeof debouncedSave === 'function') debouncedSave();
    try { closeModal('magic-item-detail-modal'); } catch (e) {}
    _scRefresh();
    try { if (typeof renderSpellbookList === 'function') renderSpellbookList(); if (typeof renderKnownSpells === 'function') renderKnownSpells(); } catch (e) {}
    toast(ok ? `${i.spell.name} copied into your spellbook${pay ? ` · ${ci.gp} GP spent` : ''} · the scroll is destroyed`
             : `The copy failed - the scroll is destroyed${pay ? ` · ${ci.gp} GP spent` : ''}`, ok ? 'ok' : 'warn');
  };
  ov.querySelector('#sc-copy-ok').onclick = () => finish(true);
  ov.querySelector('#sc-copy-fail').onclick = () => finish(false);
}
window.openScrollCopy = openScrollCopy;

// ── shared markup ──────────────────────────────────────────────────────
function _scRowHtml(i, opts = {}) {
  const ro = !!window._previewMode, uid = _scJs(i.item._uid);
  const warn = i.onList === false ? '<div style="font-size:max(10px,var(--fmin,0px));color:var(--amber)">Not on your class spell lists</div>'
    : (i.tooHigh && i.checkDc ? `<div style="font-size:max(10px,var(--fmin,0px));color:var(--amber)">Higher than you can cast · DC ${i.checkDc} check to read</div>` : '');
  return `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;${opts.first ? '' : 'border-top:1px solid var(--border)'}">
    <div style="flex:1;min-width:0;font-family:var(--font-ui)">
      <span onclick="openSpellDetailModal('${_scJs(i.spell.key)}','${_scJs(i.spell.name)}')" style="cursor:pointer;font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));color:var(--text);text-decoration:underline dotted;text-underline-offset:3px">${_scE(i.spell.name)}</span>
      <span style="font-size:max(10px,var(--fmin,0px));color:var(--gold);margin-left:4px">${_scLvLabel(i.level)}${i.qty > 1 ? ' · ×' + i.qty : ''}</span>
      <div style="font-size:max(10px,var(--fmin,0px));color:var(--text3);line-height:1.5">${_scE(_scStat(i))}${i.spell.time ? ' · ' + _scE(_scTime(i.spell.time)) : ''}</div>${warn}
    </div>
    ${ro ? '' : (() => { const ci = scrollCopyInfo(i); return ci && !ci.inBook ? `<button class="tbtn" style="min-height:32px;${ci.canPrepare ? '' : 'opacity:.5'}" title="${ci.canPrepare ? 'Copy this spell into your spellbook' : 'You can\u2019t prepare spells of this level yet'}" onclick="openScrollCopy('${uid}')">Copy to book</button>` : ci && ci.inBook ? '<span style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3)">in your spellbook</span>' : ''; })()}
    ${ro ? '' : `<button class="tbtn" style="min-height:32px;color:var(--accent);border-color:var(--accent)" onclick="readSpellScroll('${uid}')">Read</button>`}
  </div>`;
}
function _scRefresh() {
  try { if (typeof renderMagicItemsPanel === 'function') renderMagicItemsPanel(); } catch (e) {}
  try { renderScrollsSpellPanel(); } catch (e) {}
  try { if (typeof renderQuickPlay === 'function' && window._qpOpen?.()) renderQuickPlay(); } catch (e) {}
}
// Spells tab: one panel listing every scroll the character carries
function renderScrollsSpellPanel() {
  const anchor = document.getElementById('sp-class-manage-bar');
  let el = document.getElementById('sp-scrolls-panel');
  const list = currentChar ? getScrollEntries() : [];
  if (!anchor || !list.length) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'sp-scrolls-panel';
    el.style.cssText = 'margin:8px 0;padding:10px 12px;border:1px solid var(--border,#444);border-radius:8px;background:var(--bg2)';
    anchor.insertAdjacentElement('afterend', el);
  }
  list.sort((a, b) => a.level - b.level || a.spell.name.localeCompare(b.spell.name));
  el.innerHTML = `<div style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1));font-size:max(11px,var(--fmin,0px));margin-bottom:4px">Spell Scrolls <span style="color:var(--text3);letter-spacing:0;font-family:var(--font-ui)">· the scroll's own save DC and attack bonus · used up when read</span></div>`
    + list.map((i, n) => _scRowHtml(i, { first: n === 0 })).join('');
}
window.renderScrollsSpellPanel = renderScrollsSpellPanel;

// ── hooks ──────────────────────────────────────────────────────────────
(function () {
  const wrapAfter = (name, after) => {
    const orig = window[name]; if (typeof orig !== 'function') return;
    window[name] = function () { const r = orig.apply(this, arguments); try { after.apply(this, arguments); } catch (e) { console.warn('[spell scrolls]', name, e.message); } return r; };
  };
  // A new scroll without a spell, or the detail card of one: open the picker instead
  const origDetail = window.openMagicItemDetailModal;
  if (typeof origDetail === 'function') {
    window.openMagicItemDetailModal = function (keyOrItem) {
      const it = keyOrItem && typeof keyOrItem === 'object' ? keyOrItem : null;
      if (it && it._uid && isSpellScroll(it) && !it.scrollSpellKey && !window._previewMode && (currentChar?.magicItems || []).includes(it)) { openScrollScribe(it._uid); return; }
      const r = origDetail.apply(this, arguments);
      try {
        const body = document.getElementById('mi-detail-body');
        body?.querySelectorAll('.sc-panel').forEach(n => n.remove());
        const i = it && it._uid && (currentChar?.magicItems || []).includes(it) ? getScrollInfo(it) : null;
        if (body && i) body.insertAdjacentHTML('afterbegin', `<div class="sc-panel" style="margin-bottom:12px;padding:8px 12px;border:1px solid var(--accent);border-radius:8px">${_scRowHtml(i, { first: true })}${window._previewMode ? '' : `<div style="margin-top:4px"><span onclick="openScrollScribe('${_scJs(it._uid)}')" style="cursor:pointer;font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3);text-decoration:underline dotted">Change the spell</span></div>`}</div>`);
      } catch (e) {}
      return r;
    };
  }
  // straight after adding a scroll: the picker, not the generic edit form
  const origEdit = window.openMagicItemEdit;
  if (typeof origEdit === 'function') {
    window.openMagicItemEdit = function (idx) {
      const it = currentChar?.magicItems?.[idx];
      if (it && isSpellScroll(it) && !it.scrollSpellKey && !window._previewMode) { openScrollScribe(it._uid); return; }
      return origEdit.apply(this, arguments);
    };
    try { openMagicItemEdit = window.openMagicItemEdit; } catch (e) {}
  }
  // the edit form's own Choose Spell button
  if (typeof window.openScrollSpellPicker === 'function') {
    window.openScrollSpellPicker = function () { openScrollScribe(null, 'pending'); };
  }
  wrapAfter('renderClassManageBar', function () { renderScrollsSpellPanel(); });
  // "Spell Scroll (Level 2)" + Misty Step is named "Spell Scroll of Misty Step (2nd Level)"
  const origRefresh = window.refreshVariableItemText;
  if (typeof origRefresh === 'function') {
    window.refreshVariableItemText = function (item) {
      try { if (item && item.scrollSpellKey && scrollFixedLevel(item) != null) item._baseName = 'Spell Scroll'; } catch (e) {}
      return origRefresh.apply(this, arguments);
    };
    try { refreshVariableItemText = window.refreshVariableItemText; } catch (e) {}
  }
  // DM grant: pick the scroll's spell first, then grant the finished scroll
  const origGrant = window.confirmGrantItem, origAdd = window.addMagicItemToCharacter;
  if (typeof origGrant === 'function' && typeof origAdd === 'function') {
    window.addMagicItemToCharacter = function (char, key) {
      const r = origAdd.apply(this, arguments);
      const ch = window._scGrantChoice;
      if (ch && r?.added && r.item && ch.key === key) {
        window._scGrantChoice = null;
        r.item.scrollSpellKey = ch.spell; r.item.scrollSpellLevel = ch.level;
        try { refreshVariableItemText(r.item); } catch (e) {}
      }
      return r;
    };
    try { addMagicItemToCharacter = window.addMagicItemToCharacter; } catch (e) {}
    window.confirmGrantItem = function () {
      const def = (typeof _grantItemType !== 'undefined' && _grantItemType === 'magic') ? getMagicItemDef(_grantItemKey) : null;
      const charId = document.getElementById('grant-item-target')?.value;
      if (!def || !isSpellScroll(def) || !charId || window._scGrantChoice) return origGrant.apply(this, arguments);
      const f = (typeof _allCharFiles !== 'undefined' ? _allCharFiles : []).find(x => x.id === charId);
      const self = this, args = arguments;
      openScrollScribe(null, 'grant', { key: def.key, name: def.name, targetName: f?.char?.charName || charId, classes: _scClassesOf(f?.char),
        onPick: (spell, level) => {
          window._scGrantChoice = spell ? { key: def.key, spell, level } : null;
          Promise.resolve(origGrant.apply(self, args)).finally(() => { window._scGrantChoice = null; });
        } });
    };
    try { confirmGrantItem = window.confirmGrantItem; } catch (e) {}
  }
  // spell card opened by Read: where it came from and whose numbers apply
  wrapAfter('openSpellDetailModal', function (key) {
    document.getElementById('sc-cast-note')?.remove();
    const n = window._scCastNote; window._scCastNote = null;
    if (!n || n.key !== key) return;
    const body = document.getElementById('spell-detail-body'); if (!body) return;
    const el = document.createElement('div'); el.id = 'sc-cast-note';
    el.style.cssText = 'margin-bottom:12px;padding:8px 10px;border:1px solid var(--accent);border-radius:8px;font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));line-height:1.5';
    el.innerHTML = `<b style="color:var(--accent);letter-spacing:calc(1px*var(--track,1))">VIA SPELL SCROLL</b> - ${_scLvLabel(n.i.level)}${_scStat(n.i) ? ' · ' + _scE(_scStat(n.i)) + ' (the scroll’s numbers)' : ''}. No Material components. The scroll has crumbled to dust.`;
    body.insertBefore(el, body.firstChild);
  });
})();
