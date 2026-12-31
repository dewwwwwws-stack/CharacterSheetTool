// called when a character opens (a content module can add its entries here)
function spCharChanged() {}
// ═══════════════════════════════════════════════════════════
// NEW LIBRARY SUPPORT (step 78, 30 Nov 2026)
//     prepared spells (their own Prepared column, else the matching sheet class's table), how they swap spells, and
//  2. Backgrounds: tools they grant, and the skill / tool choices some books leave open, in Skill Setup.
//  3. Quick Start: a Skills & Tools step (background, species and class proficiencies, with Skill Setup).
//  4. The DM can take any class, subclass, species, background, feat or spell off the sheet for everyone
//     (Vault > Classes > Remove from the sheet; Sources > Removed from the sheet puts it back).
//  5. The spell library (adding spells) shows cantrip / prepared totals for each class.
//  7. DM: the Characters page holds what the Party and Campaigns pages did (full party card, campaign, rests...).
// ═══════════════════════════════════════════════════════════
{ const st = document.createElement('style'); st.textContent = `.vt-src.vt-ex{text-decoration:line-through;opacity:.55}
.vt-charcard-slot [id^="dm-char-card-"]{border-radius:8px!important;background:var(--bg2)!important;font-family:var(--font-ui)}
.vt-charcard-slot [id^="dm-char-card-"] input,.vt-charcard-slot [id^="dm-char-card-"] select,.vt-charcard-slot [id^="dm-char-card-"] textarea{border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--text)}
#vt-toolpanel #dm-pane-campaigns{max-width:1100px}`; document.head.appendChild(st); }
const _5C_BASE = ['artificer', 'bard', 'cleric', 'druid', 'paladin', 'psion', 'ranger', 'sorcerer', 'warlock', 'wizard'];
const _5C = { added: new Map(), prepOrig: null };
const _5cFeats = d => { const f = d && d.features; if (Array.isArray(f)) return f; try { return JSON.parse(f || '[]'); } catch (e) { return []; } };
function _5cLists(k, d) {
  const sc = d.spellcasting || {};
  if (Array.isArray(sc.lists) && sc.lists.length) return sc.lists;
  const f = _5cFeats(d).find(x => /^(spellcasting|pact magic)$/i.test(String(x.name || '').trim()));
  const txt = f ? String(f.desc || '') : '';
  const m = txt.match(/\b(artificer|bard|cleric|druid|paladin|psion|ranger|sorcerer|warlock|wizard) spell(?:s|\s+list)\b/i);
  if (m) return [m[1].toLowerCase()];
  if (/sidekick/.test(k)) return ['cleric', 'druid', 'wizard', 'bard', 'warlock'];   // Healer / Mage / Prodigy
  const pre = _5C_BASE.find(b => k === b || k.startsWith(b + '_'));
  return pre ? [pre] : [];
}
const _5cBase = k => { const d = SRD_CLASSES[k]; return d && d._5e && d.spellcasting && (d.spellcasting.lists || [])[0] || null; };
function _5cPrepClass(k) {
  const d = SRD_CLASSES[k]; if (!d || !d._5e) return;
  const sc = d.spellcasting = d.spellcasting || { type: 'none' };
  if ((!sc.type || sc.type === 'none') && (Array.isArray(sc.cantrips) || Array.isArray(sc.prepared))) sc.type = 'half';   // the UA sidekick: a caster in all but name
  if (sc.type && sc.type !== 'none') {
    const lists = _5cLists(k, d); if (lists.length) sc.lists = lists;
    const base = lists[0] && SRD_CLASSES[lists[0]];
    if (!sc.ability && base && base.spellcasting && base.spellcasting.ability) { sc.ability = base.spellcasting.ability; sc._abilityGuessed = true; }
    if (Array.isArray(sc.cantrips) && typeof CANTRIPS_KNOWN !== 'undefined' && !CANTRIPS_KNOWN[k]) CANTRIPS_KNOWN[k] = sc.cantrips;
    if (sc.ability && typeof CLASS_SPELL_ABILITY !== 'undefined' && !CLASS_SPELL_ABILITY[k]) CLASS_SPELL_ABILITY[k] = sc.ability;
  }
  // class skills: "Choose 2: Arcana, History, ..."
  if (typeof CLASS_SKILL_POOLS !== 'undefined' && !CLASS_SKILL_POOLS[k]) {
    const m = String(d.skillsText || '').match(/choose\s+(any\s+)?(\w+)\b[^:]*:?\s*(.*)$/i);
    if (m) {
      const n = { one: 1, two: 2, three: 3, four: 4 }[m[2].toLowerCase()] || parseInt(m[2], 10) || 2;
      const names = m[1] || !m[3].trim() ? SKILLS.map(s => s.name) : m[3].split(/,\s*|\s+or\s+|\s+and\s+/).map(x => x.trim().toLowerCase()).map(x => (SKILLS.find(s => s.name.toLowerCase() === x) || {}).name).filter(Boolean);
      if (names.length) { CLASS_SKILL_POOLS[k] = names; if (typeof CLASS_SKILL_COUNTS !== 'undefined') CLASS_SKILL_COUNTS[k] = n; }
    }
  }
}
function _5cPrepSubclass(k) {
  const d = SRD_SUBCLASSES[k]; if (!d || !d._5e || typeof SUBCLASS_SPELLCASTING === 'undefined') return;
  const f = (d.features || []).find(x => /^spellcasting$/i.test(String(x.name || '').trim())); if (!f) return;
  const t = String(f.desc || ''), lm = t.match(/\b(artificer|bard|cleric|druid|paladin|ranger|sorcerer|warlock|wizard) spell\s*list\b/i), am = t.match(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) is your spellcasting ability/i);
  if (!lm) return;
  const cls = k.split('/')[0], sc = { list: lm[1].toLowerCase(), ability: am ? am[1].slice(0, 3).toLowerCase() : 'int', minLevel: f.level || 3, prepared: THIRD_CASTER_PREPARED, _5e: true };
  const keys = new Set([k]); try { const gk = getSubclassKey(cls, d.name); if (gk) keys.add(gk); } catch (e) {}
  keys.add(cls + '/' + String(d.name).toLowerCase());
  keys.forEach(x => { if (!SUBCLASS_SPELLCASTING[x]) SUBCLASS_SPELLCASTING[x] = sc; });
}
function _5cSpells() {
  if (typeof SRD_SPELL_LIST === 'undefined') return;
  const want = new Map();
  Object.keys(SRD_CLASSES).forEach(k => { const d = SRD_CLASSES[k]; if (d && d._5e && d.spellcasting && (d.spellcasting.lists || []).length) want.set(k, d.spellcasting.lists); });
  for (const [k, set] of _5C.added) if (!want.has(k)) {   // a class taken off the sheet: its name comes off the spells again
    SRD_SPELL_LIST.forEach(s => { if (set.has(s.key) && Array.isArray(s.classes)) { const i = s.classes.indexOf(k); if (i >= 0) s.classes.splice(i, 1); } });
    _5C.added.delete(k);
  }
  for (const [k, lists] of want) {
    const set = _5C.added.get(k) || new Set();
    SRD_SPELL_LIST.forEach(s => { if (!Array.isArray(s.classes) || s.classes.includes(k)) return; if (s.classes.some(c => lists.includes(c))) { s.classes.push(k); set.add(s.key); } });
    _5C.added.set(k, set);
  }
}
function libPrepare5e() {
  try { Object.keys(SRD_CLASSES).forEach(_5cPrepClass); Object.keys(SRD_SUBCLASSES).forEach(_5cPrepSubclass); _5cSpells(); } catch (e) { console.warn('[5e classes]', e); }
}
// prepared spells: the class's own Prepared column, else the matching sheet class's table (Mage -> Wizard)
{ const _o = getClassPreparedMax;
  getClassPreparedMax = function (cls, lv) {
    const d = typeof getClassData === 'function' ? getClassData(cls) : null, sc = d && d._5e && d.spellcasting;
    if (sc && sc.type && sc.type !== 'none') {
      if (Array.isArray(sc.prepared) && sc.prepared.length) return sc.prepared[Math.min(Math.max(lv, 1), sc.prepared.length) - 1] || 0;
      const b = (sc.lists || [])[0], bd = b && SRD_CLASSES[b];
      if (bd && !bd._5e && bd.spellcasting && bd.spellcasting.type === sc.type) return _o.call(this, b, lv);
    }
    return _o.apply(this, arguments); };
  window.getClassPreparedMax = getClassPreparedMax; }
// how it swaps spells: as the class whose list it uses
{ const _lr = isSwapOnLR, _lu = isSwapOnLU;
  isSwapOnLR = function (cls) { const b = _5cBase(String(cls || '').toLowerCase()); return b ? _lr(b) : _lr.apply(this, arguments); };
  isSwapOnLU = function (cls) { const b = _5cBase(String(cls || '').toLowerCase()); return b ? _lu(b) : _lu.apply(this, arguments); };
  window.isSwapOnLR = isSwapOnLR; window.isSwapOnLU = isSwapOnLU; }
if (typeof injectCustomSpellsIntoCatalog === 'function') { const _i = injectCustomSpellsIntoCatalog; injectCustomSpellsIntoCatalog = function () { const r = _i.apply(this, arguments); try { libPrepare5e(); } catch (e) {} return r; }; window.injectCustomSpellsIntoCatalog = injectCustomSpellsIntoCatalog; }
libPrepare5e();

// ── 2. Backgrounds in Skill Setup ──────────────────────────────────────
const _bgEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function _bgCurrent() { const k = currentChar && currentChar.background; try { bgAliasRefresh(); } catch (e) {} return k ? (SRD_BACKGROUNDS[k] || SRD_BACKGROUNDS[String(k).toLowerCase()] || _bgByName(k) || null) : null; }
function _bgToolCats(name) {
  const n = String(name || '').toLowerCase();
  if (/instrument/.test(n)) return ['Musical Instruments'];
  if (/gaming/.test(n)) return ['Gaming Sets'];
  if (/artisan/.test(n)) return ["Artisan's Tools"];
  return ["Artisan's Tools", 'Musical Instruments', 'Gaming Sets', 'Other Tools'];
}
// what the background grants and what it leaves to choose
function _bgProfPlan(bg) {
  const all = typeof getToolProfCategories === 'function' ? Object.values(getToolProfCategories()).flat() : [];
  const fixedTools = [], toolChoices = [];
  (bg.tools || []).forEach(t => { const clean = String(t).replace(/\s*\([^)]*\)\s*$/, '').trim(); const m = all.find(n => n.toLowerCase() === clean.toLowerCase()); if (m) fixedTools.push(m); else toolChoices.push({ label: t, cats: _bgToolCats(t) }); });
  const todo = ((bg._w && bg._w.todo) || []).join(' ').toLowerCase();
  if (/choice of tools?/.test(todo) && !toolChoices.length) toolChoices.push({ label: 'a tool of your choice', cats: _bgToolCats('') });
  const skillChoice = /choice of skills?/.test(todo) || (bg._5e && (bg.skills || []).length < 2) ? Math.max(0, 2 - (bg.skills || []).length) : 0;
  return { fixedTools, toolChoices, skillChoice };
}
function _bgSkillSetupHtml(bg) {
  if (!bg) return '';
  const p = _bgProfPlan(bg); let h = '';
  if (p.fixedTools.length) h += `<div style="margin-bottom:16px"><div class="choice-label">Background Tool Proficiencies (auto-granted)</div><div style="display:flex;gap:6px;flex-wrap:wrap">${p.fixedTools.map(t => `<div class="choice-pill selected" style="cursor:default;opacity:.7" title="Granted by ${_bgEsc(bg.name)} background">${_bgEsc(t)} 🔒</div>`).join('')}</div></div>`;
  if (p.skillChoice) {
    const chosen = _skillSetupState.bgSkills || [], have = new Set(bg.skills || []);
    h += `<div style="margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--border)"><div class="choice-label">${_bgEsc(bg.name)} Skills - choose ${p.skillChoice}</div>
      <div style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3);margin-bottom:8px">${chosen.length}/${p.skillChoice} selected · the background leaves these to you</div>
      <div class="choice-pills-grid">${SKILLS.filter(s => !have.has(s.name)).map(s => { const on = chosen.includes(s.name), dis = !on && chosen.length >= p.skillChoice;
        return `<div class="choice-pill ${on ? 'selected' : ''} ${dis ? 'disabled' : ''}" onclick="_bgToggleSkill(${_bgEsc(JSON.stringify(s.name))}, ${p.skillChoice})">${_bgEsc(s.name)}</div>`; }).join('')}</div></div>`;
  }
  if (p.toolChoices.length && typeof renderToolChoiceSection === 'function')
    h += renderToolChoiceSection('bg', `${_bgEsc(bg.name)} Tool Proficiency (${_bgEsc(p.toolChoices.map(c => c.label).join(', '))})`, [...new Set(p.toolChoices.flatMap(c => c.cats))], p.toolChoices.length);
  return h;
}
function _bgToggleSkill(name, max) { const a = _skillSetupState.bgSkills = _skillSetupState.bgSkills || []; const i = a.indexOf(name); if (i >= 0) a.splice(i, 1); else if (a.length < max) a.push(name); renderSkillSetupBody(); }
function _bgSkillSetupCheck() {
  const bg = _bgCurrent(); if (!bg) return ''; const p = _bgProfPlan(bg);
  if (p.skillChoice && (_skillSetupState.bgSkills || []).length < p.skillChoice) return `Please choose ${p.skillChoice} ${bg.name} skill${p.skillChoice === 1 ? '' : 's'}.`;
  if (p.toolChoices.length && ((_skillSetupState.toolChoices || {}).bg || []).length < p.toolChoices.length) return `Please choose the ${bg.name} tool proficiency.`;
  return '';
}
function _bgSkillSetupApply(newToolChoices) {
  const c = currentChar, bg = _bgCurrent(); if (!c) return;
  const keyOf = n => (SKILLS.find(s => s.name === n) || {}).key;
  // the previous picks come off first (unless the player ticked them by hand)
  ((c._bgChosen && c._bgChosen.skills) || []).forEach(n => { const k = keyOf(n); if (k && !(c._manualProfs || {})[k]) { delete c.skill_profs[k]; c._bgSkills = (c._bgSkills || []).filter(x => x !== k); } });
  delete c._bgChosen;
  if (!bg) return; const p = _bgProfPlan(bg);
  if (p.skillChoice) { const picks = (_skillSetupState.bgSkills || []).slice(0, p.skillChoice); c._bgChosen = { bg: c.background, skills: picks };
    picks.forEach(n => { const k = keyOf(n); if (!k) return; c.skill_profs[k] = true; if (!(c._bgSkills || []).includes(k)) (c._bgSkills = c._bgSkills || []).push(k); }); }
  if (p.toolChoices.length) { const picks = ((_skillSetupState.toolChoices || {}).bg || []).slice(0, p.toolChoices.length); newToolChoices.bg = picks;
    { const old = Object.values(_bgToolPicks()); old.filter(t => !picks.includes(t)).forEach(t => { const k = toolProfKey(t); c._bgToolProfs = (c._bgToolProfs || []).filter(x => x !== k); delete c.toolProfs[k]; }); c._bgToolPick = { bgKey: _bgCurKey(), picks: Object.fromEntries(p.toolChoices.slice(0, picks.length).map((x, i) => [x.label, picks[i]])) }; }
    picks.forEach(t => { c.toolProfs[toolProfKey(t)] = true; });
    c._pendingToolChoices = (c._pendingToolChoices || []).filter(x => !(x._fromBg && picks.length)); }
}
{ const _o = openSkillSetup; openSkillSetup = function () { const r = _o.apply(this, arguments);
    try { const c = currentChar; if (_skillSetupState && c) { _skillSetupState.bgSkills = c._bgChosen && c._bgChosen.bg === c.background ? c._bgChosen.skills.slice() : []; const T = _skillSetupState.toolChoices = _skillSetupState.toolChoices || {}; if (_bgCurrent()) T.bg = Object.values(_bgToolPicks()); renderSkillSetupBody(); } } catch (e) {}
    return r; }; window.openSkillSetup = openSkillSetup; }
// re-applying the same background keeps its chosen skills; another background drops them
{ const _o = applyBackgroundDefaults; applyBackgroundDefaults = function (bgKey) { const r = _o.apply(this, arguments);
    try { const c = currentChar; if (c && c._bgChosen) { if (c._bgChosen.bg === c.background) c._bgChosen.skills.forEach(n => { const k = (SKILLS.find(s => s.name === n) || {}).key; if (!k) return; c.skill_profs[k] = true; if (!(c._bgSkills || []).includes(k)) (c._bgSkills = c._bgSkills || []).push(k); }); else delete c._bgChosen; } } catch (e) {}
    return r; }; window.applyBackgroundDefaults = applyBackgroundDefaults; }
Object.assign(window, { _bgToggleSkill });

// ── 3. Quick Start: Skills & Tools ─────────────────────────────────────
function renderQuickStartSkillsStep(body) {
  const c = currentChar; if (!c || !body) return;
  const bg = _bgCurrent(), plan = bg ? _bgProfPlan(bg) : null;
  const cls = (c.levelPlan?.[1] || getPrimaryClass() || '').toLowerCase().trim();
  const pool = CLASS_SKILL_POOLS[cls] || [], need = CLASS_SKILL_COUNTS[cls] || 2, picked = (c._classSkills || []).length;
  const race = (c.race || '').toLowerCase().trim(), rp = typeof _spSkillPool === 'function' ? _spSkillPool(race) : (typeof RACE_SKILL_POOLS !== 'undefined' ? RACE_SKILL_POOLS[race] : null);
  const pill = (t, lock) => `<span class="choice-pill selected" style="cursor:default;opacity:${lock ? '.75' : '1'}">${_bgEsc(t)}${lock ? ' 🔒' : ''}</span>`;
  const row = (label, inner, warn) => `<div style="margin-bottom:12px"><div style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3);letter-spacing:calc(.5px*var(--track,1));text-transform:var(--caps,uppercase);margin-bottom:5px">${label}</div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${inner}${warn ? `<span style="font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--amber)">${warn}</span>` : ''}</div></div>`;
  let h = `<div style="font-family:var(--font-body);font-size:max(12px,var(--fmin,0px));color:var(--text2);margin-bottom:14px;line-height:1.5">Your background's skills and tools are already on the sheet (🔒). Choose your class skills, and anything your background or species leaves to you, in Skill Setup.</div>`;
  if (bg) {
    const chosen = (c._bgChosen && c._bgChosen.bg === c.background && c._bgChosen.skills) || [];
    const bgTools = plan.fixedTools.concat(((c._toolChoices || {}).bg) || []);
    h += row(`${_bgEsc(bg.name)} (background) skills`, (bg.skills || []).map(s => pill(s, true)).join('') + chosen.map(s => pill(s)).join(''), plan.skillChoice && chosen.length < plan.skillChoice ? `${plan.skillChoice - chosen.length} still to choose` : (bg.skills || []).length || chosen.length ? '' : 'none');
    if (bgTools.length || plan.toolChoices.length) h += row(`${_bgEsc(bg.name)} (background) tools`, bgTools.map(t => pill(t, plan.fixedTools.includes(t))).join(''), plan.toolChoices.length && !(((c._toolChoices || {}).bg) || []).length ? `choose: ${_bgEsc(plan.toolChoices.map(x => x.label).join(', '))}` : '');
  } else h += row('Background', '', 'No background chosen yet (Background step)');
  if (rp && ((rp.fixed || []).length || rp.count)) { const rs = c._raceSkills || (c._raceSkill ? [c._raceSkill] : []);
    h += row('Species skills', (rp.fixed || []).map(s => pill(s, true)).join('') + rs.map(s => pill(s)).join(''), rp.count && rs.length < rp.count ? `${rp.count - rs.length} still to choose` : ''); }
  if (cls) h += row(`${_bgEsc((SRD_CLASSES[cls] || {}).name || cls)} skills`, (c._classSkills || []).map(s => pill(s)).join(''), pool.length ? (picked < need ? `${picked} of ${need} chosen` : '') : 'this class has no skill list on the sheet');
  h += `<button class="btn-primary" style="width:100%;margin-top:6px" onclick="quickStartOpenSkillSetup()">Choose Skills &amp; Tools</button>`;
  body.innerHTML = h;
}
function quickStartOpenSkillSetup() { closeModal('quick-start-modal'); openSkillSetup(); }
Object.assign(window, { renderQuickStartSkillsStep, quickStartOpenSkillSetup });

// ── 4. Removed from the sheet (DM) ─────────────────────────────────────
const _RM_TABLE = () => ({ class: SRD_CLASSES, subclass: SRD_SUBCLASSES, race: SRD_RACES, background: SRD_BACKGROUNDS, feat: SRD_FEATS });
const _rmId = (kind, e) => kind + '|' + String((e && (e.key || e.name)) || e || '').toLowerCase();
function vaultIsRemoved(kind, e) { return !!(_vaultRemoved && _vaultRemoved[_rmId(kind, e)]); }
const _RM = { stash: {} };   // built-in entries taken off: kept here so they come back on "Put back" (or for a character that uses one)
function _rmUsedHere(kind, key) {
  const c = typeof currentChar !== 'undefined' ? currentChar : null; if (!c) return false;
  const k = String(key).toLowerCase(), lc = x => String(x || '').toLowerCase();
  if (kind === 'class') return (c.classes || []).some(x => lc(x && x.class) === k);
  if (kind === 'subclass') { const [cl, sub] = k.split('/'); const nm = lc((_RM.stash['subclass|' + k] || {}).v?.name || (SRD_SUBCLASSES[key] || {}).name); return (c.classes || []).some(x => lc(x && x.class) === cl && (lc(x.subclass) === sub || (nm && lc(x.subclass) === nm))); }
  if (kind === 'race') return lc(c.race) === k;
  if (kind === 'background') return lc(c.background) === k;
  if (kind === 'feat') { const nm = lc((SRD_FEATS[key] || (_RM.stash['feat|' + k] || {}).v || {}).name); return (c.feats || []).some(f => lc(f && (f.name || f)) === nm) || Object.values(c.featSlots || {}).some(v => lc(v && v.feat) === nm); }
  if (kind === 'spell') return ((c.spells && c.spells.known) || []).some(s => s && lc(s.key) === k) || ((c.spells && c.spells.spellbook) || []).some(s => s && lc(s.key) === k);
  return false;
}
function vaultApplyRemoved() {
  const T = _RM_TABLE(); let changed = false;
  // built-in entries: off the tables (unless this character uses it); back on when put back
  Object.keys(_vaultRemoved || {}).forEach(id => { const i = id.indexOf('|'), kind = id.slice(0, i), key = id.slice(i + 1);
    if (_rmUsedHere(kind, key)) return;
    if (kind === 'spell') { const j = SRD_SPELL_LIST.findIndex(s => String(s.key).toLowerCase() === key && !s._5e); if (j >= 0) { _RM.stash[id] = { kind, key, v: SRD_SPELL_LIST[j] }; SRD_SPELL_LIST.splice(j, 1); changed = true; } return; }
    const tab = T[kind]; if (!tab) return; const realKey = Object.keys(tab).find(k => k.toLowerCase() === key); if (!realKey || tab[realKey]._5e) return;
    _RM.stash[id] = { kind, key: realKey, v: tab[realKey] }; delete tab[realKey]; changed = true;
    if (kind === 'subclass') { const pc = SRD_CLASSES[realKey.split('/')[0]]; if (pc && Array.isArray(pc.subclasses)) pc.subclasses = pc.subclasses.filter(n => n !== _RM.stash[id].v.name); } });
  Object.keys(_RM.stash).forEach(id => { const s = _RM.stash[id]; if (_vaultRemoved[id] && !_rmUsedHere(s.kind, s.key)) return;
    if (s.kind === 'spell') { if (!SRD_SPELL_LIST.some(x => x.key === s.v.key)) SRD_SPELL_LIST.push(s.v); }
    else { const tab = T[s.kind]; if (tab && !tab[s.key]) tab[s.key] = s.v; if (s.kind === 'subclass') { const pc = SRD_CLASSES[s.key.split('/')[0]]; if (pc && !(pc.subclasses || []).includes(s.v.name)) (pc.subclasses = pc.subclasses || []).push(s.v.name); } }
    delete _RM.stash[id]; changed = true; });
  libPrepare5e();
  if (changed) {
    try { _spellDatalistPopulated = false; } catch (e) {}
    try { if (typeof _V !== 'undefined') { _V.rows = {}; _V.lx = null; _V.peekRows = {}; } vaultDraw('keep'); } catch (e) {}
    if (typeof currentChar !== 'undefined' && currentChar) ['buildClassDropdown', 'renderClassRows', 'renderSpellBrowser', 'renderFeatSlotsPanel'].forEach(fn => { try { if (typeof window[fn] === 'function') window[fn](); } catch (e) {} });
  }
}
async function vaultRemoveEntry(kind, key, name, book) {
  if (!isDM) return;
  if (!confirm(`Take ${name || key} off the sheet for everyone?\n\nIt disappears from every picker and from the Vault. A character that already has it keeps it. Sources > Removed from the sheet puts it back.`)) return;
  _vaultRemoved[_rmId(kind, key)] = { name: name || key, kind, book: book || '', at: new Date().toISOString().slice(0, 10) };
  try { await vaultSaveSources(_vaultSources ? _vaultSources.approved : null); } catch (e) { delete _vaultRemoved[_rmId(kind, key)]; toast('Not saved: ' + (e && e.message || e), 'error'); return; }
  try { const st = _vS(); st.sel = null; } catch (e) {}
  vaultApplyRemoved(); toast(`${name || key} taken off the sheet.`, 'ok');
}
async function vaultRestoreEntry(id) {
  if (!isDM || !_vaultRemoved[id]) return; const was = _vaultRemoved[id]; delete _vaultRemoved[id];
  try { await vaultSaveSources(_vaultSources ? _vaultSources.approved : null); } catch (e) { _vaultRemoved[id] = was; toast('Not saved: ' + (e && e.message || e), 'error'); return; }
  vaultApplyRemoved(); try { vaultDraw('keep'); } catch (e) {} toast(`${was.name} is back on the sheet.`, 'ok');
}
const _RM_KIND = { class: 'Class', subclass: 'Subclass', race: 'Species', background: 'Background', feat: 'Feat', spell: 'Spell', invocation: 'Invocation', maneuver: 'Maneuver', metamagic: 'Metamagic', arcaneshot: 'Arcane Shot', rune: 'Rune' };
function _vRemovedHtml() {
  const L = Object.entries(_vaultRemoved || {}); if (!isDM) return '';
  return `<details class="vt-removed" style="margin:0 0 10px"${L.length ? '' : ''}><summary style="cursor:pointer;font-size:max(12.5px,var(--fmin,0px));color:var(--accent)">🗑 Removed from the sheet (${L.length})</summary>
    <div style="font-size:max(12px,var(--fmin,0px));color:var(--text3);margin:6px 0">Entries you took off the sheet for everyone (Vault > Classes, Species, Backgrounds, Feats, Spells > Remove from the sheet, or New from 5e.tools). A character that already had one keeps it.</div>
    ${L.length ? `<div style="display:flex;flex-direction:column;gap:4px;max-width:720px">${L.sort((a, b) => String(a[1].name).localeCompare(String(b[1].name))).map(([id, v]) => `<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;border:1px solid var(--border);border-radius:6px"><b style="font-size:max(12.5px,var(--fmin,0px))">${_bgEsc(v.name)}</b><span style="font-size:max(11px,var(--fmin,0px));color:var(--text3)">${_bgEsc(_RM_KIND[id.split('|')[0]] || id.split('|')[0])}${v.book ? ' · ' + _bgEsc(typeof vaultSourceName === 'function' ? vaultSourceName(v.book) : v.book) : ''}${v.at ? ' · ' + _bgEsc(v.at) : ''}</span><span style="flex:1"></span><button class="tbtn" data-id="${_bgEsc(id)}" onclick="vaultRestoreEntry(this.dataset.id)">Put back</button></div>`).join('')}</div>` : '<div style="font-size:max(12px,var(--fmin,0px));color:var(--text3)">Nothing removed.</div>'}</details>`;
}
// a "Remove from the sheet" button on the DM's library pages
function _vRmBtn(kind, key, name, book) { return `<div class="vt-dfoot" style="border-top:none;padding-top:0"><button class="tbtn" style="border-color:var(--red);color:var(--red)" data-kind="${kind}" data-k="${_bgEsc(key)}" data-n="${_bgEsc(name)}" data-b="${_bgEsc(book || '')}" onclick="vaultRemoveEntry(this.dataset.kind,this.dataset.k,this.dataset.n,this.dataset.b)" title="Takes it out of every picker and the Vault, for everyone">🗑 Remove from the sheet</button></div>`; }
[[VAULT_CLASSES, r => r.cls ? 'class' : 'subclass'], [VAULT_SPECIES, () => 'race'], [VAULT_BGS, () => 'background'], [VAULT_FEATS, r => SRD_FEATS[r.key] ? 'feat' : null], [VAULT_SPELLS, () => 'spell']].forEach(([C, kindOf]) => {
  const _d = C.detail; C.detail = function (r) { const h = _d.apply(this, arguments);
    try { if (!isDM || _V.pick) return h; const kind = kindOf(r); if (!kind) return h; return h + _vRmBtn(kind, r.key, r.name, (r.f && r.f.src && r.f.src[0]) || ''); } catch (e) { return h; } };
});
// a character opened: what it uses comes back for it; the rest goes again
{ const _c = spCharChanged; spCharChanged = function () { try { vaultApplyRemoved(); } catch (e) {} return _c.apply(this, arguments); }; window.spCharChanged = spCharChanged; }
// ── 5. Spell library: cantrip / prepared totals per class ──────────────
function _vSpellTotalsHtml() {
  const c = currentChar; if (!c) return '';
  let L = []; try { L = getAllSpellcastingClasses(); } catch (e) {}
  if (!L.length) return `<div style="font-size:max(12px,var(--fmin,0px));color:var(--text3)">No spellcasting class: "My classes" lists every spell. Spells from feats, species and items are added from their own windows.</div>`;
  const chip = (label, n, max) => `<span class="vt-tag${max && n > max ? ' vt-hid' : n === max && max ? ' vt-have' : ''}" title="${label}">${label} <b>${n}${max != null ? ' / ' + max : ''}</b></span>`;
  return `<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-size:max(12px,var(--fmin,0px))">${L.map(sc => {
    const nm = (SRD_CLASSES[sc.cls] || {}).name || (sc.cls.charAt(0).toUpperCase() + sc.cls.slice(1)), lv = sc.level || 1;
    const cMax = typeof getClassCantripsMax === 'function' ? getClassCantripsMax(sc.cls, lv, sc.sub) : 0, cN = _getKnownSpellsForClass(sc.cls, true).length;
    const pMax = getClassPreparedMax(sc.cls, lv), pN = _getKnownSpellsForClass(sc.cls, false).filter(r => !_clsIs(sc.cls, 'wizard') || ((c.spells && c.spells.prepared) || []).includes(r.key)).length;      // a wizard's rows are the whole book: count only what is prepared from it
    const wiz = _clsIs(sc.cls, 'wizard'), book = wiz ? ((c.spells && c.spells.spellbook) || []).filter(s => s.level > 0).length : 0;
    return `<span style="display:inline-flex;gap:6px;align-items:center"><b style="color:var(--text)">${_bgEsc(nm)}${sc.type === 'third' && sc.sub ? ' (' + _bgEsc(sc.sub) + ')' : ''}</b>${cMax ? chip('Cantrips', cN, cMax) : ''}${wiz ? chip('Spellbook', book, null) : ''}${pMax ? chip(isSwapOnLR(sc.cls) ? 'Prepared' : 'Spells known', pN, pMax) : ''}</span>`;
  }).join('')}</div>`;
}
{ const _p = vaultPick; vaultPick = function (cfg) { if (cfg && cfg.tab === 'spells' && !cfg.panel) cfg.panel = _vSpellTotalsHtml; return _p.apply(this, arguments); }; window.vaultPick = vaultPick; }
window._vSpellTotalsHtml = _vSpellTotalsHtml;

// ── 7. DM: Characters page = Party + Campaigns ─────────────────────────
// The full party card (HP, death saves, conditions, coin, inventory, notes, visibility, species changes, delete) is
// the Party page's own card, moved into the detail panel, so every button works exactly as before.
// Campaigns (names, colours, order, levelling) open in a panel above the list. Bulk rests, refresh and Atlas sit in the bar.
{ const i = VAULT_TABS.findIndex(t => t[0] === 'party'); if (i >= 0) VAULT_TABS.splice(i, 1); }
{ const i = VAULT_TABS.findIndex(t => t[0] === 'campaigns'); if (i >= 0) VAULT_TABS.splice(i, 1); }
_V_OLDTAB.party = 'chars'; _V_OLDTAB.campaigns = 'chars';
if (_V.tab === 'party' || _V.tab === 'campaigns') _V.tab = 'chars';
function _vCharsFromParty() {
  if (typeof _partyCharCache === 'undefined' || !_partyCharCache) return;
  _V.chars = Object.entries(_partyCharCache).map(([id, char]) => ({ id, char }));
  _V.camps = (typeof _dmCampaigns !== 'undefined' && _dmCampaigns) || _V.camps || [];
  delete _V.rows.chars;
}
VAULT_CHARS.rows = (function (orig) { return function () {
  if (!_V.chars) { if (!_V.charsLoading) { _V.charsLoading = true; _V.charsErr = null;
      Promise.resolve(loadDMCharList()).catch(e => { _V.charsErr = String(e && e.message || e); _V.chars = []; }).then(() => { _V.charsLoading = false; if (!_V.chars) _vCharsFromParty(); delete _V.rows.chars; if (_V.tab === 'chars') vaultDraw('keep'); }); }
    return []; }
  return orig.apply(this, arguments); }; })(VAULT_CHARS.rows);
VAULT_CHARS.groupNote = g => { const camp = (_V.camps || []).find(c => c.name === g); const L = (_V.chars || []).filter(({ char: c }) => g === 'Deceased' ? c.deceased : !c.deceased && (camp ? c._campaign === camp.id : g === 'No campaign' && !(_V.camps || []).some(x => x.id === c._campaign)));
  const cur = L.reduce((s, { char: c }) => s + (parseInt(c.hp_current) || 0), 0), max = L.reduce((s, { char: c }) => s + (parseInt(c.hp_max) || 0), 0);
  let date = ''; try { if (camp && typeof calCampDateHTML === 'function') date = calCampDateHTML(camp.id).replace(/<[^>]*>/g, '').trim(); } catch (e) {}
  return L.length ? `HP ${cur}/${max}${date ? ' · ' + date : ''}` : ''; };
VAULT_CHARS.tools = () => `<button class="tbtn" onclick="vaultCharsRefresh()" title="Read every character again">↺ Refresh</button>
  <button class="tbtn" onclick="vaultCharsCampaigns()" title="Campaign names, colours, order and levelling">⚑ Campaigns</button>
  <button class="tbtn" onclick="dmBulkRest('short')">☽ Short Rest…</button><button class="tbtn" onclick="dmBulkRest('long')">★ Long Rest…</button>
  <button class="tbtn" onclick="atlasPublishAll(this)" title="Work out every character's Atlas copy now">⇪ Publish all to Atlas</button>`;
VAULT_CHARS.detail = function (r) {
  const c = r.d, id = r.key, camps = _V.camps || [];
  const sel = `<select class="info-input" style="width:auto;min-width:180px" data-k="${_bgEsc(id)}" onchange="vaultCharCampaign(this.dataset.k,this.value)"><option value="">No campaign</option>${camps.map(x => `<option value="${_bgEsc(x.id)}"${x.id === c._campaign ? ' selected' : ''}>${_bgEsc(x.name)}</option>`).join('')}</select>`;
  const nm = _bgEsc(c.charName || id);
  return _vHead(r, r.glyph, this.groupColour(r.group), `Lv ${c.level || 1} ${_vCap(c.class || '')}${c.subclass ? ' · ' + c.subclass : ''}`) +
    `<div class="vt-pills" style="align-items:center"><span style="font-size:max(12px,var(--fmin,0px));color:var(--text3)">Campaign</span>${sel}${c.playerName ? `<span class="vt-pill">Player: ${_bgEsc(c.playerName)}</span>` : ''}${c.race ? `<span class="vt-pill">${_bgEsc(c.race)}</span>` : ''}${c.background ? `<span class="vt-pill">${_bgEsc(c.background)}</span>` : ''}</div>
    <div class="vt-dfoot" style="border-top:none;flex-wrap:wrap"><button class="vt-give" data-k="${_bgEsc(id)}" onclick="dmLoadChar(this.dataset.k)">Open sheet as DM</button><button class="tbtn" data-k="${_bgEsc(id)}" onclick="previewCharacterSheet(this.dataset.k)">Preview</button><button class="tbtn" data-k="${_bgEsc(id)}" onclick="resEditOpen(this.dataset.k)">Feature uses</button><button class="tbtn" style="border-color:var(--amber);color:var(--amber)" data-k="${_bgEsc(id)}" data-n="${nm}" onclick="dmResetPIN(this.dataset.k,this.dataset.n)">Reset PIN</button></div>
    <div class="vt-dbody vt-charcard-slot" id="vt-charcard-slot" data-k="${_bgEsc(id)}" style="padding-top:4px"><div style="font-size:max(12px,var(--fmin,0px));color:var(--text3)">Loading the party card…</div></div>`;
};
function _vCharSlotFill() {
  const slot = document.getElementById('vt-charcard-slot'); if (!slot) return;
  const id = slot.dataset.k, list = document.getElementById('dm-char-list'); if (!list) return;
  let card = null; try { card = list.querySelector('#dm-char-card-' + CSS.escape(id)); } catch (e) {}
  if (!card) { const cur = slot.querySelector('[id^="dm-char-card-"]'); if (cur && cur.id === 'dm-char-card-' + id) return;
    if (_V._slotTriedId !== id && !_V.charsLoading) { _V._slotTriedId = id; loadDMCharList(); }   // once per character: the list may simply not be loaded yet
    else if (_V._slotTriedId === id) slot.innerHTML = '<div style="font-size:max(12px,var(--fmin,0px));color:var(--text3)">This character\'s party card could not be built (↺ Refresh to try again).</div>';
    return; }
  _V._slotTriedId = null; slot.replaceChildren(card);
}
function _vCharSlotRescue() {   // the detail panel is about to be redrawn: the card goes back to the party list first
  const slot = document.getElementById('vt-charcard-slot'), list = document.getElementById('dm-char-list');
  if (!slot || !list) return; const card = slot.querySelector('[id^="dm-char-card-"]');
  if (card && !list.querySelector('#' + CSS.escape(card.id))) list.appendChild(card); else if (card) card.remove();
}
{ const _d = vaultDraw; vaultDraw = function (part) {
    try { _vCharSlotRescue(); } catch (e) {}
    const tp = document.getElementById('vt-toolpanel');
    if (tp && tp.dataset.owner === 'chars' && _V.tab !== 'chars') vaultCharsCampaigns(false);
    const x = _d.apply(this, arguments);
    try { if (_V.tab === 'chars') _vCharSlotFill(); } catch (e) {}
    return x; }; window.vaultDraw = vaultDraw; }
// every full reload of the party list (refresh, realtime, after a change) brings the fresh card into the panel
{ const _l = loadDMCharList; loadDMCharList = function () { const p = _l.apply(this, arguments);
    Promise.resolve(p).then(() => { try { _vCharsFromParty(); const r = document.getElementById('vault-root'); if (r && r.style.display === 'flex' && _V.tab === 'chars') { _vCharSlotRescue(); vaultDraw('keep'); } } catch (e) {} });
    return p; }; window.loadDMCharList = loadDMCharList; }
if (typeof refreshSingleCharacterCard === 'function') { const _r = refreshSingleCharacterCard; refreshSingleCharacterCard = async function (charId) { const x = await _r.apply(this, arguments);
    try { if (_partyCharCache && _partyCharCache[charId] && _V.chars) { const e = _V.chars.find(z => z.id === charId); if (e) e.char = _partyCharCache[charId]; delete _V.rows.chars; if (_V.tab === 'chars' && document.getElementById('vault-root')?.style.display === 'flex') vaultDraw('keep'); } } catch (e) {}
    return x; }; window.refreshSingleCharacterCard = refreshSingleCharacterCard; }
function vaultCharsRefresh() { _V.chars = null; _V._slotTriedId = null; delete _V.rows.chars; vaultDraw('keep'); }
async function vaultCharCampaign(id, campId) { await dmSetCharCampaign(id, campId); try { if (_partyCharCache[id]) { if (campId) _partyCharCache[id]._campaign = campId; else delete _partyCharCache[id]._campaign; } } catch (e) {} loadDMCharList(); }
// Campaigns: the old Campaigns page itself, in the panel above the list
function vaultCharsCampaigns(open) {
  const tp = document.getElementById('vt-toolpanel'), pane = document.getElementById('dm-pane-campaigns'); if (!tp || !pane) return;
  const isOpen = tp.dataset.owner === 'chars' && tp.style.display !== 'none';
  if (open === undefined) open = !isOpen;
  if (!open) { if (pane.parentElement === tp) { pane.style.display = 'none'; document.getElementById('dm-content')?.appendChild(pane); } if (tp.dataset.owner === 'chars') { tp.style.display = 'none'; tp.innerHTML = ''; delete tp.dataset.owner; } return; }
  tp.innerHTML = ''; tp.dataset.owner = 'chars'; tp.appendChild(pane); pane.style.display = ''; tp.style.display = 'block';
  dmLoadCampaigns();
}
{ const _r = dmRenderCampaigns; dmRenderCampaigns = function () { const x = _r.apply(this, arguments);
    try { if (typeof _dmCampaigns !== 'undefined') { _V.camps = _dmCampaigns; delete _V.rows.chars; const r = document.getElementById('vault-root'); if (r && r.style.display === 'flex' && _V.tab === 'chars') { const tp = document.getElementById('vt-toolpanel'), top = tp && tp.scrollTop; vaultDraw('keep'); if (tp) tp.scrollTop = top; } } } catch (e) {}
    return x; }; window.dmRenderCampaigns = dmRenderCampaigns; }
Object.assign(window, { vaultCharsRefresh, vaultCharCampaign, vaultCharsCampaigns });

// ── Background lookups by name (30 Nov) ───────────────────────────────
// A character's background is often saved as its display name ("Sage", "house kundarak heir", or a custom
// background's own name "court mage") rather than its key ("sage", "house_kundarak_heir", "custom"). Every
// SRD_BACKGROUNDS[...] lookup in the sheet then found nothing, so Skill Setup, origin feats and the Quick Start
// left the background's skills and tools out. Each background now also answers to its name (any case), and the
// open character's own saved value answers with its background: hidden aliases, so lists never show them twice.
const _BGA = { stat: new Set(), char: new Set() };
function _bgAlias(name, bg, set) {
  const n = String(name || '').trim(); if (!n || !bg) return;
  [n, n.toLowerCase(), n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')].forEach(a => {
    if (!a) return; const own = Object.getOwnPropertyDescriptor(SRD_BACKGROUNDS, a);
    if (own && own.enumerable) return;   // a real key: never shadowed
    Object.defineProperty(SRD_BACKGROUNDS, a, { value: bg, enumerable: false, configurable: true, writable: true }); set.add(a); });
}
function bgAliasRefresh() {
  try {
    Object.entries(SRD_BACKGROUNDS).forEach(([k, b]) => { if (b && b.name) _bgAlias(b.name, b, _BGA.stat); });
    _BGA.char.forEach(a => { const d = Object.getOwnPropertyDescriptor(SRD_BACKGROUNDS, a); if (d && !d.enumerable && !_BGA.stat.has(a)) delete SRD_BACKGROUNDS[a]; }); _BGA.char.clear();
    const c = typeof currentChar !== 'undefined' ? currentChar : null; if (!c || !c.background) return;
    const raw = String(c.background).trim(), cb = c.customBackground;
    let bg = null;
    // a custom background that shares a book background's name only counts when this character's skills came from it
    const cbName = String(cb?.name || '').trim().toLowerCase(), book = cbName && Object.entries(SRD_BACKGROUNDS).find(([k, b]) => k !== 'custom' && b !== cb && String(b?.name || '').trim().toLowerCase() === cbName);
    const cbOwn = cb && (!book || raw.toLowerCase() === 'custom' || ((c._bgSkills || []).length && _customBgFor(cbName) === cb));
    if (cbOwn && (raw.toLowerCase() === 'custom' || raw.toLowerCase() === cbName)) bg = cb;
    if (!bg) bg = SRD_BACKGROUNDS[raw] || SRD_BACKGROUNDS[raw.toLowerCase()];
    // a background the sheet no longer has: rebuilt from what it granted, so its skills still show (and stay locked)
    if (!bg && (c._bgSkills || []).length) bg = { name: raw.replace(/\b\w/g, ch => ch.toUpperCase()), source: 'Saved on the character', skills: c._bgSkills.map(k => (SKILLS.find(s => s.key === k) || {}).name).filter(Boolean), skillKeys: c._bgSkills.slice(),
      tools: (c._bgToolProfs || []).map(k => { const all = typeof getToolProfCategories === 'function' ? Object.values(getToolProfCategories()).flat() : []; return all.find(n => toolProfKey(n) === k) || k; }), languages: [], langExtra: 0, originFeat: c._bgOriginFeat || '', equipmentA: [], _saved: true };
    if (bg) _bgAlias(raw, bg, _BGA.char);
    if (cb && cb.name && cbOwn) _bgAlias(cb.name, cb, _BGA.char); else if (book) _bgAlias(cb.name, book[1], _BGA.char);
  } catch (e) { console.warn('[background aliases]', e); }
}
{ const _e = enterApp; enterApp = function () { try { bgAliasRefresh(); } catch (e) {} const r = _e.apply(this, arguments); try { bgAliasRefresh(); } catch (e) {} return r; }; window.enterApp = enterApp; }
{ const _s = syncCustomBackgroundIntoCatalog; syncCustomBackgroundIntoCatalog = function () { const r = _s.apply(this, arguments); bgAliasRefresh(); return r; }; window.syncCustomBackgroundIntoCatalog = syncCustomBackgroundIntoCatalog; }
{ const _o = onBackgroundChange; onBackgroundChange = function () { bgAliasRefresh(); const r = _o.apply(this, arguments); bgAliasRefresh(); return r; }; window.onBackgroundChange = onBackgroundChange; }
{ const _o = openSkillSetup; openSkillSetup = function () { bgAliasRefresh(); return _o.apply(this, arguments); }; window.openSkillSetup = openSkillSetup; }
bgAliasRefresh();
window.bgAliasRefresh = bgAliasRefresh;
