
// ═══════════════════════════════════════════════════════════
// DM CUSTOM FEATS (step 57)
// The DM makes new feats in the DM panel (Feats tab > + New feat): name, type, prerequisite, text, who can take
// it, and what it does (spells - fixed or picked from a list -, ability choices for them, trackers, an optional
// ability score increase). Kept in chars/_dm_custom_feats.json, shared with every player's sheet.
// A feat is put into the sheet's own feat tables (PHB_FEATS for its text and pickers, FEAT_ENGINE for what it
// grants), so it is taken in a feat slot and configured like any other feat. Only the characters the DM picked
// see it (and anyone who already has it); the DM sees all of them. Only the DM can change one.
// ═══════════════════════════════════════════════════════════
let _cfFeats = {}, _cfSha = null, _cfLoaded = false, _cfInjected = [];
const _cfEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CF_ABILS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const CF_AB_NAME = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const CF_HOW = [['cantrip', 'Cantrip (always known)'], ['atwill', 'At will'], ['prep', 'Always prepared'], ['lr', 'Always prepared, once free per Long Rest'],
  ['lronly', 'Once free per Long Rest'], ['sr', 'Once free per Short or Long Rest'], ['ritual', 'As a Ritual']];
const CF_TYPES = [['general', 'General'], ['origin', 'Origin'], ['epic', 'Epic Boon'], ['style', 'Fighting Style'], ['dark gift', 'Dark Gift'], ['dragonmark', 'Dragonmark']];

// what the feat grants, as the feat engine reads it
function _cfEngine(f) {
  const m = f.mech || {}, d = { name: f.name, spells: [], picks: [], res: [] };
  (m.abilities || []).forEach(a => d.picks.push({ id: a.id, kind: 'ability', label: a.label || 'Spellcasting ability', pool: (a.pool && a.pool.length ? a.pool : ['int', 'wis', 'cha']).slice(), count: 1 }));
  (m.spells || []).forEach((s, i) => {
    const ab = s.ab ? 'pick:' + s.ab : undefined;
    if (s.pick) {
      const filter = {};
      if (s.pick.level && s.pick.level.length) filter.level = s.pick.level.map(Number);
      if (s.pick.schools && s.pick.schools.length) filter.schools = s.pick.schools.slice();
      if (s.pick.classes && s.pick.classes.length) filter.classes = s.pick.classes.slice();
      d.picks.push({ id: 'sp' + i, kind: 'spell', label: s.pick.label || 'Spell', filter, how: s.how || 'lr', count: Math.max(1, +s.pick.count || 1), ab });
    } else if (s.k) d.spells.push({ k: s.k, how: s.how || 'lr', lv: Math.max(1, +s.lv || 1), ab });
  });
  (m.res || []).forEach(r => { if (r.name) d.res.push({ name: r.name, max: r.max === 'pb' || String(r.max).startsWith('mod:') ? r.max : (+r.max || 1), rec: r.rec || 'long' }); });
  if (!d.spells.length) delete d.spells; if (!d.picks.length) delete d.picks; if (!d.res.length) delete d.res;
  return d;
}
function _cfVisible(f) {
  if (typeof isDM !== 'undefined' && isDM) return true;
  if (typeof _realIsDM !== 'undefined' && _realIsDM) return true;
  const a = f.access || {};
  if (a.mode === 'all') return true;
  const id = typeof currentChar !== 'undefined' && currentChar ? currentChar.id : null;
  if (id && (a.chars || []).includes(id)) return true;
  // a character that already has it keeps it
  try { if (currentChar && typeof hasFeat === 'function' && hasFeat(f.name.toLowerCase())) return true; } catch (e) {}
  return false;
}
// put the visible custom feats into the sheet's feat tables (and take out the others)
function cfSync() {
  _cfInjected.forEach(({ key, nm }) => {
    try { delete PHB_FEATS[key]; delete FEAT_ENGINE[key]; } catch (e) {}
    try { Object.keys(_FE_BY_NAME).forEach(k => { if (_FE_BY_NAME[k] === key) delete _FE_BY_NAME[k]; }); } catch (e) {}
    try { if (FEAT_EXTRA_CHOICES[nm]?.cf) delete FEAT_EXTRA_CHOICES[nm]; } catch (e) {}
    try { if (FEAT_ASI_CHOICES[nm] && FEAT_ASI_CHOICES[nm]._cf) delete FEAT_ASI_CHOICES[nm]; } catch (e) {}
  });
  _cfInjected = [];
  Object.values(_cfFeats).forEach(f => {
    if (!f || !f.key || !f.name || !_cfVisible(f)) return;
    if (PHB_FEATS[f.key] && !PHB_FEATS[f.key]._cf) return;   // never over a real feat
    const nm = _feCodeKey(f.name);
    PHB_FEATS[f.key] = { name: f.name, type: f.type || 'general', prereq: f.prereq || '', minLevel: null, source: 'DM', desc: _cfFixText(f.desc), asi: {}, skills: [], _cf: true };
    FEAT_ENGINE[f.key] = _cfEngine(f);
    _FE_BY_NAME[_feClean(f.name)] = f.key;
    const e = FEAT_ENGINE[f.key];
    if ((e.picks || []).length && !FEAT_EXTRA_CHOICES[nm]) FEAT_EXTRA_CHOICES[nm] = { type: 'feat_engine', key: f.key, cf: true };
    if ((f.mech?.asi || []).length && !FEAT_ASI_CHOICES[nm]) { const pool = f.mech.asi.slice(); pool._cf = true; FEAT_ASI_CHOICES[nm] = pool; }
    _cfInjected.push({ key: f.key, nm });
  });
  try { if (typeof _feOwnCache !== 'undefined') _feOwnCache = null; } catch (e) {}
}
window.cfSync = cfSync;
function _cfRefreshSheet() {
  if (typeof currentChar === 'undefined' || !currentChar) return;
  ['recalcAll', 'populateFeaturesTab', 'renderFeatsList', 'renderFeatSlotsPanel', 'renderKnownSpells', 'renderResourceTracker'].forEach(fn => {
    try { if (typeof window[fn] === 'function') window[fn](); } catch (e) {}
  });
}
async function loadDMCustomFeats() {
  try {
    const { content, sha } = await Store.getFile('_dm_custom_feats.json');
    _cfFeats = (content && content.feats) || {}; _cfSha = sha;
  } catch (e) { if (e.status === 404) { _cfFeats = {}; _cfSha = null; } else console.warn('[custom feats] not loaded:', e.message); }
  _cfLoaded = true;
  const before = JSON.stringify(_cfInjected);
  cfSync();
  if (JSON.stringify(_cfInjected) !== before) _cfRefreshSheet();
  if (typeof dmRenderFeatsList === 'function' && document.getElementById('dm-pane-feats')?.style.display !== 'none') dmRenderFeatsList();
}
window.loadDMCustomFeats = loadDMCustomFeats;
async function _cfSave() {
  const body = { v: 1, feats: _cfFeats };
  try { _cfSha = (await Store.putFile('_dm_custom_feats.json', body, _cfSha)).content.sha; }
  catch (e) {
    if (e.status !== 409 && e.status !== 422) throw e;
    let fresh = {}; try { const f = await Store.getFile('_dm_custom_feats.json'); fresh = f.content?.feats || {}; _cfSha = f.sha; } catch (e2) { _cfSha = null; }
    _cfFeats = Object.assign({}, fresh, _cfFeats);
    _cfSha = (await Store.putFile('_dm_custom_feats.json', { v: 1, feats: _cfFeats }, _cfSha)).content.sha;
  }
}
// feat key from a name, never clashing with a real feat
function _cfKey(name, keep) {
  if (keep) return keep;
  let k = 'dmf_' + String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  let n = 2; const base = k; while (_cfFeats[k] || (PHB_FEATS[k] && !PHB_FEATS[k]._cf)) k = base + '_' + n++;
  return k;
}

// ── a feat's mechanics, read back from the sheet's own tables (for "Start from") ──
function _cfFromExisting(key) {
  const p = PHB_FEATS[key], e = FEAT_ENGINE[key] || {};
  if (!p) return null;
  const mech = { abilities: [], spells: [], res: [] };
  let abId = null;
  const clean = p.name.replace(/\s*\[.*?\]/g, '');
  if (e.sab === 'asi' || e.sab === 'choice') { abId = 'ab_' + key.slice(0, 12); mech.abilities.push({ id: abId, label: `${clean}: spellcasting ability`, pool: ['int', 'wis', 'cha'] }); }
  (e.picks || []).forEach(x => {
    if (x.kind === 'ability') mech.abilities.push({ id: x.id + '_' + key.slice(0, 6), label: x.label, pool: (x.pool || []).slice() });
    if (x.kind === 'spell' && !x.byOpt) mech.spells.push({ pick: { level: (x.filter?.level || []).slice(), schools: (x.filter?.schools || []).slice(), classes: (x.filter?.classes || []).slice(), count: x.count === 'pb' ? 1 : (+x.count || 1), label: x.label }, how: x.how, ab: abId });
  });
  (e.spells || []).forEach(s => mech.spells.push({ k: s.k, how: s.how, lv: s.lv || 1, ab: abId }));
  (e.res || []).forEach(r => mech.res.push({ name: r.name, max: r.max, rec: r.rec }));
  if (e.res0) mech.res.push({ name: e.res0, max: p.usages === 'prof_bonus' ? 'pb' : (+p.usages || 1), rec: /short/.test(p.recovery || '') ? 'short' : 'long' });
  return { name: clean, desc: (typeof getEffectiveText === 'function' ? getEffectiveText('feat:' + p.name, p.desc) : p.desc) || '', type: p.type, prereq: p.prereq || '', mech };
}

// The text: the sheet keeps feat paragraphs as "a | b"; the editor shows one per line (a blank line between),
// tables and ##### headings as they are.
function _cfTextToEditor(t) { return String(t || '').split(' | ').join('\n\n'); }
function _cfTextFromEditor(t) {
  const blocks = String(t || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  let out = '', prev = '';
  blocks.forEach(b => {
    if (!out) out = b;
    else if (b.startsWith('|')) out += '\n\n' + b;
    else if (b.startsWith('#')) out += '\n' + b;
    else if (prev.startsWith('|')) out += '\n' + b;   // text after a table: its own line (a " | " would be read as one more cell)
    else out += ' | ' + b;
    prev = b;
  });
  return out;
}
// text saved before that fix: "…last row.| | Next paragraph" back to "…last row.|\nNext paragraph"
function _cfFixText(t) { return String(t || '').replace(/\|( \| )(?=[^|\n]*(?:\n|$))/g, '|\n'); }
// ── the editor ─────────────────────────────────────────
let _cfEdit = null, _cfChars = null;
function _cfBlank() { return { key: null, name: '', type: 'general', prereq: '', desc: '', access: { mode: 'chars', chars: [] }, mech: { asi: [], abilities: [], spells: [], res: [] } }; }
async function cfOpenEditor(key) {
  if (!isDM) { toast('Only the DM can make feats.', 'info'); return; }
  _cfEdit = key && _cfFeats[key] ? JSON.parse(JSON.stringify(_cfFeats[key])) : _cfBlank();
  _cfEdit.mech = Object.assign({ asi: [], abilities: [], spells: [], res: [] }, _cfEdit.mech || {});
  _cfEdit.access = Object.assign({ mode: 'chars', chars: [] }, _cfEdit.access || {});
  let ov = document.getElementById('cf-modal');
  if (!ov) {
    ov = document.createElement('div');
    ov.className = 'modal-overlay hidden'; ov.id = 'cf-modal';
    ov.innerHTML = `<div class="modal-box" style="max-width:720px;max-height:calc(100dvh / var(--zoom, 1) - 40px);overflow-y:auto">
      <div class="modal-title"><span id="cf-title">New feat</span><button class="modal-close" onclick="closeModal('cf-modal')">✕</button></div>
      <div id="cf-body"></div>
      <div class="modal-error" id="cf-err"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap">
        <button class="tbtn" id="cf-del" style="margin-right:auto;color:var(--red);border-color:var(--red)" onclick="cfDelete()">Delete feat</button>
        <button class="tbtn" onclick="closeModal('cf-modal')">Cancel</button>
        <button class="btn-primary" style="width:auto;padding:8px 18px" id="cf-save" onclick="cfSaveEdit()">Save feat</button>
      </div></div>`;
    document.body.appendChild(ov);
  }
  document.getElementById('cf-title').textContent = key ? 'Edit feat: ' + _cfEdit.name : 'New feat';
  document.getElementById('cf-del').style.display = key ? '' : 'none';
  document.getElementById('cf-err').textContent = '';
  _cfRender();
  openModal('cf-modal', true);
  if (!_cfChars) {
    try { _cfChars = (await fetchAllCharacters()).map(({ id, char }) => ({ id, name: (char && (char.charName || char.name)) || id, camp: char?._campaign || '' })).sort((a, b) => a.name.localeCompare(b.name)); }
    catch (e) { _cfChars = []; }
    _cfRender();
  }
}
window.cfOpenEditor = cfOpenEditor;
function _cfLbl(t, note) { return `<label class="field-label" style="margin-top:12px">${t}${note ? ` <span style="font-weight:400;text-transform:none;letter-spacing:0;color:var(--text3)">${note}</span>` : ''}</label>`; }
function _cfAbilityOpts(sel) {
  const ab = _cfEdit.mech.abilities || [];
  return `<option value="">The character's own spellcasting ability</option>` + ab.map(a => `<option value="${_cfEsc(a.id)}" ${a.id === sel ? 'selected' : ''}>${_cfEsc(a.label || a.id)}</option>`).join('');
}
function _cfRender() {
  const f = _cfEdit, m = f.mech, body = document.getElementById('cf-body'); if (!body) return;
  const others = Object.values(PHB_FEATS).filter(x => !x._cf && x.name).map(x => x.name).sort();
  const spellNames = (typeof PHB_SPELL_LIST !== 'undefined' ? PHB_SPELL_LIST : []).map(s => s.name).sort();
  const schools = ['Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];
  const chars = _cfChars || [];
  const row = 'display:grid;gap:8px;align-items:end;background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);padding:10px;margin-bottom:8px';
  body.innerHTML = `
    ${f.key ? '' : `<div style="background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);padding:10px 12px">
      <label class="field-label">Start from existing feats <span style="font-weight:400;text-transform:none;letter-spacing:0;color:var(--text3)">(optional - copies their text and what they do; add more than one to combine them)</span></label>
      <div style="display:flex;gap:6px"><input class="info-input" list="cf-feat-names" id="cf-from" placeholder="e.g. Shadow-Touched" style="flex:1"><button class="tbtn" onclick="cfAddFrom()">Add</button></div>
      <datalist id="cf-feat-names">${others.map(n => `<option value="${_cfEsc(n)}">`).join('')}</datalist>
      ${f._from && f._from.length ? `<div style="font-family:var(--font-ui);font-size:11px;color:var(--text2);margin-top:6px">Copied from: ${f._from.map(_cfEsc).join(', ')}</div>` : ''}</div>`}
    <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px">
      <div>${_cfLbl('Name')}<input class="info-input" id="cf-name" value="${_cfEsc(f.name)}" oninput="_cfEdit.name=this.value" placeholder="Name of the feat"></div>
      <div>${_cfLbl('Type')}<select class="info-input" onchange="_cfEdit.type=this.value">${CF_TYPES.map(([v, t]) => `<option value="${v}" ${f.type === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    </div>
    ${_cfLbl('Prerequisite', '(optional)')}<input class="info-input" value="${_cfEsc(f.prereq)}" oninput="_cfEdit.prereq=this.value" placeholder="e.g. Level 4+">
    ${_cfLbl('Text', '(what the player reads - a blank line starts a new paragraph; tables in the |1d8|Behavior| form, as in the other feats)')}
    <textarea class="info-input" style="min-height:220px;font-family:var(--font-body);line-height:1.5" oninput="_cfEdit.desc=_cfTextFromEditor(this.value)">${_cfEsc(_cfTextToEditor(_cfFixText(f.desc)))}</textarea>

    ${_cfLbl('Who can take it')}
    <div style="display:flex;gap:14px;flex-wrap:wrap;font-family:var(--font-ui);font-size:12px;color:var(--text)">
      <label style="display:flex;gap:6px;align-items:center"><input type="radio" name="cf-acc" ${f.access.mode !== 'all' ? 'checked' : ''} onchange="_cfEdit.access.mode='chars';_cfRender()" style="accent-color:var(--accent)"> Only the characters I tick</label>
      <label style="display:flex;gap:6px;align-items:center"><input type="radio" name="cf-acc" ${f.access.mode === 'all' ? 'checked' : ''} onchange="_cfEdit.access.mode='all';_cfRender()" style="accent-color:var(--accent)"> Every character</label>
    </div>
    ${f.access.mode !== 'all' ? `<div style="display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-family:var(--font-ui);font-size:12px;color:var(--text2)">${chars.length ? chars.map(c => `<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" ${f.access.chars.includes(c.id) ? 'checked' : ''} onchange="cfToggleChar('${_cfEsc(c.id)}',this.checked)" style="accent-color:var(--accent)">${_cfEsc(c.name)}</label>`).join('') : 'Loading characters…'}</div>
      <div style="font-family:var(--font-ui);font-size:11px;color:var(--text3);margin-top:4px">They see it in their feat choices (take it in a feat slot). Other players never see it.</div>` : ''}

    ${_cfLbl('Ability score increase', '(optional - +1 to one of the ticked abilities)')}
    <div style="display:flex;flex-wrap:wrap;gap:6px 14px;font-family:var(--font-ui);font-size:12px;color:var(--text2)">${CF_ABILS.map(a => `<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" ${m.asi.includes(a) ? 'checked' : ''} onchange="cfToggleAsi('${a}',this.checked)" style="accent-color:var(--accent)">${CF_AB_NAME[a]}</label>`).join('')}</div>

    ${_cfLbl('Ability choices', '(the player picks one for each - e.g. the spellcasting ability for its spells)')}
    ${m.abilities.map((a, i) => `<div style="${row};grid-template-columns:1.4fr 2fr auto">
      <div><label class="field-label">Label</label><input class="info-input" value="${_cfEsc(a.label)}" oninput="_cfEdit.mech.abilities[${i}].label=this.value"></div>
      <div><label class="field-label">From</label><div style="display:flex;flex-wrap:wrap;gap:4px 10px;font-family:var(--font-ui);font-size:11px;color:var(--text2)">${CF_ABILS.map(x => `<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" ${(a.pool || []).includes(x) ? 'checked' : ''} onchange="cfAbPool(${i},'${x}',this.checked)" style="accent-color:var(--accent)">${x.toUpperCase()}</label>`).join('')}</div></div>
      <button class="tbtn" onclick="cfRemove('abilities',${i})" title="Remove">✕</button></div>`).join('')}
    <button class="tbtn" onclick="cfAdd('abilities')">+ Ability choice</button>

    ${_cfLbl('Spells')}
    ${m.spells.map((s, i) => `<div style="${row};grid-template-columns:1fr 1fr">
      <div><label class="field-label">Spell</label>
        <select class="info-input" onchange="cfSpellKind(${i},this.value)"><option value="fixed" ${!s.pick ? 'selected' : ''}>A set spell</option><option value="pick" ${s.pick ? 'selected' : ''}>The player picks one</option></select></div>
      ${s.pick ? `<div><label class="field-label">How many</label><input class="info-input" type="number" min="1" max="6" value="${s.pick.count || 1}" oninput="_cfEdit.mech.spells[${i}].pick.count=+this.value||1"></div>
        <div><label class="field-label">Level</label><select class="info-input" onchange="_cfEdit.mech.spells[${i}].pick.level=this.value===''?[]:[+this.value]"><option value="">Any</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(l => `<option value="${l}" ${(s.pick.level || [])[0] === l ? 'selected' : ''}>${l === 0 ? 'Cantrip' : 'Level ' + l}</option>`).join('')}</select></div>
        <div><label class="field-label">Label shown to the player</label><input class="info-input" value="${_cfEsc(s.pick.label || '')}" oninput="_cfEdit.mech.spells[${i}].pick.label=this.value" placeholder="e.g. Shadow Magic spell"></div>
        <div style="grid-column:1 / -1"><label class="field-label">Schools <span style="font-weight:400;text-transform:none;letter-spacing:0;color:var(--text3)">(none ticked = any)</span></label><div style="display:flex;flex-wrap:wrap;gap:4px 12px;font-family:var(--font-ui);font-size:11px;color:var(--text2)">${schools.map(sc => `<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" ${(s.pick.schools || []).includes(sc) ? 'checked' : ''} onchange="cfSchool(${i},'${sc}',this.checked)" style="accent-color:var(--accent)">${sc}</label>`).join('')}</div></div>`
      : `<div><label class="field-label">Which spell</label><input class="info-input" list="cf-spell-names" value="${_cfEsc((PHB_SPELL_LIST.find(x => x.key === s.k) || {}).name || s.k || '')}" onchange="cfSetSpell(${i},this.value)" placeholder="e.g. Invisibility"></div>`}
      <div><label class="field-label">How</label><select class="info-input" onchange="_cfEdit.mech.spells[${i}].how=this.value">${CF_HOW.map(([v, t]) => `<option value="${v}" ${s.how === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div><label class="field-label">Spellcasting ability</label><select class="info-input" onchange="_cfEdit.mech.spells[${i}].ab=this.value||null">${_cfAbilityOpts(s.ab)}</select></div>
      <div style="grid-column:1 / -1;text-align:right"><button class="tbtn" onclick="cfRemove('spells',${i})">Remove spell</button></div></div>`).join('')}
    <datalist id="cf-spell-names">${spellNames.map(n => `<option value="${_cfEsc(n)}">`).join('')}</datalist>
    <button class="tbtn" onclick="cfAdd('spells')">+ Spell</button>

    ${_cfLbl('Uses trackers', '(shown in the Resources tracker)')}
    ${m.res.map((r, i) => `<div style="${row};grid-template-columns:2fr 1.3fr 1.3fr auto">
      <div><label class="field-label">Name</label><input class="info-input" value="${_cfEsc(r.name)}" oninput="_cfEdit.mech.res[${i}].name=this.value" placeholder="e.g. Lengthened Strike"></div>
      <div><label class="field-label">Uses</label><select class="info-input" onchange="cfResMax(${i},this.value)">
        <option value="pb" ${r.max === 'pb' ? 'selected' : ''}>Proficiency Bonus</option>
        ${CF_ABILS.map(a => `<option value="mod:${a}" ${r.max === 'mod:' + a ? 'selected' : ''}>${CF_AB_NAME[a]} modifier</option>`).join('')}
        ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${+r.max === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div><label class="field-label">Comes back</label><select class="info-input" onchange="_cfEdit.mech.res[${i}].rec=this.value"><option value="long" ${r.rec !== 'short' ? 'selected' : ''}>Long Rest</option><option value="short" ${r.rec === 'short' ? 'selected' : ''}>Short or Long Rest</option></select></div>
      <button class="tbtn" onclick="cfRemove('res',${i})" title="Remove">✕</button></div>`).join('')}
    <button class="tbtn" onclick="cfAdd('res')">+ Tracker</button>`;
}
function cfToggleChar(id, on) { const a = _cfEdit.access.chars; const i = a.indexOf(id); if (on && i < 0) a.push(id); if (!on && i >= 0) a.splice(i, 1); }
function cfToggleAsi(ab, on) { const a = _cfEdit.mech.asi; const i = a.indexOf(ab); if (on && i < 0) a.push(ab); if (!on && i >= 0) a.splice(i, 1); }
function cfAbPool(i, ab, on) { const a = _cfEdit.mech.abilities[i].pool = _cfEdit.mech.abilities[i].pool || []; const j = a.indexOf(ab); if (on && j < 0) a.push(ab); if (!on && j >= 0) a.splice(j, 1); }
function cfSchool(i, sc, on) { const p = _cfEdit.mech.spells[i].pick; p.schools = p.schools || []; const j = p.schools.indexOf(sc); if (on && j < 0) p.schools.push(sc); if (!on && j >= 0) p.schools.splice(j, 1); }
function cfResMax(i, v) { _cfEdit.mech.res[i].max = (v === 'pb' || v.startsWith('mod:')) ? v : +v; }
function cfSetSpell(i, name) { const sp = PHB_SPELL_LIST.find(x => x.name.toLowerCase() === String(name).trim().toLowerCase()); _cfEdit.mech.spells[i].k = sp ? sp.key : ''; if (!sp && name) toast('No spell called "' + name + '" in the spell list.', 'warn'); }
function cfSpellKind(i, v) { const s = _cfEdit.mech.spells[i]; if (v === 'pick') { s.pick = s.pick || { level: [1], schools: [], count: 1, label: '' }; delete s.k; } else { delete s.pick; s.k = s.k || ''; } _cfRender(); }
function cfAdd(what) {
  const m = _cfEdit.mech;
  if (what === 'abilities') m.abilities.push({ id: 'ab' + Date.now().toString(36), label: 'Spellcasting ability', pool: ['int', 'wis', 'cha'] });
  if (what === 'spells') m.spells.push({ k: '', how: 'lr', ab: (m.abilities[0] || {}).id || null });
  if (what === 'res') m.res.push({ name: '', max: 'pb', rec: 'long' });
  _cfRender();
}
function cfRemove(what, i) {
  const m = _cfEdit.mech;
  if (what === 'abilities') { const id = m.abilities[i]?.id; m.spells.forEach(s => { if (s.ab === id) s.ab = null; }); }
  m[what].splice(i, 1); _cfRender();
}
// copy another feat's text and mechanics into the one being made (several = combined)
function cfAddFrom() {
  const inp = document.getElementById('cf-from'); const nm = (inp?.value || '').trim(); if (!nm) return;
  const key = Object.keys(PHB_FEATS).find(k => !PHB_FEATS[k]._cf && (PHB_FEATS[k].name.toLowerCase() === nm.toLowerCase() || _feClean(PHB_FEATS[k].name) === _feClean(nm)));
  const src = key && _cfFromExisting(key);
  if (!src) { toast('No feat called "' + nm + '".', 'warn'); return; }
  const f = _cfEdit, m = f.mech;
  f._from = (f._from || []).concat(src.name);
  if (!f.name) f.name = src.name; else if (f._from.length === 2) f.name = f._from.join(' & ');
  if (f._from.length === 1) { f.type = src.type || f.type; f.prereq = src.prereq; }
  f.desc = f.desc ? f.desc + ' | ' + src.name + '. ' + src.desc : src.desc;
  src.mech.abilities.forEach(a => m.abilities.push(a));
  src.mech.spells.forEach(s => m.spells.push(s));
  src.mech.res.forEach(r => m.res.push(r));
  _cfRender();
}
async function cfSaveEdit() {
  const f = _cfEdit, err = document.getElementById('cf-err'), btn = document.getElementById('cf-save');
  f.name = String(f.name || '').trim();
  if (!f.name) { err.textContent = 'Give the feat a name.'; return; }
  const clash = Object.values(PHB_FEATS).find(x => !x._cf && _feClean(x.name) === _feClean(f.name));
  if (clash) { err.textContent = 'There is already a feat called "' + clash.name + '". Use another name.'; return; }
  const dup = Object.values(_cfFeats).find(x => x.key !== f.key && _feClean(x.name) === _feClean(f.name));
  if (dup) { err.textContent = 'You already made a feat with that name.'; return; }
  const bad = f.mech.spells.find(s => !s.pick && !s.k); if (bad) { err.textContent = 'A spell row has no spell - pick one from the list or remove the row.'; return; }
  const oldKey = f.key, oldName = oldKey && _cfFeats[oldKey] ? _cfFeats[oldKey].name : null;
  const rec = { key: _cfKey(f.name, oldKey), name: f.name, type: f.type || 'general', prereq: f.prereq || '', desc: f.desc || '',
    access: { mode: f.access.mode === 'all' ? 'all' : 'chars', chars: (f.access.chars || []).slice() }, mech: JSON.parse(JSON.stringify(f.mech)), updated: new Date().toISOString() };
  btn.disabled = true; err.style.color = 'var(--text3)'; err.textContent = 'Saving…';
  try {
    _cfFeats[rec.key] = rec;
    await _cfSave();
    // a renamed feat: characters that took it under its old name get the new one when their sheet next opens
    if (oldName && oldName !== rec.name) { rec.renamedFrom = (rec.renamedFrom || []).concat(oldName); await _cfSave(); }
    cfSync(); _cfRefreshSheet();
    closeModal('cf-modal'); err.textContent = '';
    if (typeof dmRenderFeatsList === 'function') dmRenderFeatsList();
    toast(`Feat "${rec.name}" saved.`, 'ok');
  } catch (e) { err.style.color = 'var(--red)'; err.textContent = "Couldn't save: " + e.message; }
  finally { btn.disabled = false; }
}
async function cfDelete() {
  const f = _cfEdit; if (!f?.key) return;
  if (!confirm(`Delete the feat "${f.name}"? Characters who took it keep the name on their sheet but lose what it does.`)) return;
  try { delete _cfFeats[f.key]; await _cfSave(); cfSync(); _cfRefreshSheet(); closeModal('cf-modal'); if (typeof dmRenderFeatsList === 'function') dmRenderFeatsList(); toast('Feat deleted.', 'ok'); }
  catch (e) { document.getElementById('cf-err').textContent = "Couldn't delete: " + e.message; }
}
// a renamed custom feat: the character's slot / feats list follow the new name
function cfMigrateNames() {
  if (typeof currentChar === 'undefined' || !currentChar) return false;
  const map = {}; Object.values(_cfFeats).forEach(f => (f.renamedFrom || []).forEach(o => { map[_feClean(o)] = f.name; }));
  if (!Object.keys(map).length) return false;
  let ch = false;
  Object.values(currentChar.featSlots || {}).forEach(d => { if (d && d.feat && map[_feClean(d.feat)]) { d.feat = map[_feClean(d.feat)]; ch = true; } });
  (currentChar.feats || []).forEach(x => { if (x && x.name && map[_feClean(x.name)]) { x.name = map[_feClean(x.name)]; ch = true; } });
  return ch;
}
Object.assign(window, { cfToggleChar, cfToggleAsi, cfAbPool, cfSchool, cfResMax, cfSetSpell, cfSpellKind, cfAdd, cfRemove, cfAddFrom, cfSaveEdit, cfDelete, cfMigrateNames });
