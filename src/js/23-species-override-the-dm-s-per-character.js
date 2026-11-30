
// ═══════════════════════════════════════════════════════════════════════
// SPECIES OVERRIDE - the DM's per-character changes to a character's species
// (e.g. an Aasimar who cheated death and is now Undead), without making a
// whole new species for one character.
// Stored on the character as `speciesOverride` (a DM-owned field: the DM
// panel writes it, an open sheet never overwrites it - see DM_OWNED_FIELDS):
//   race        the species key it was made for (ignored if the species changes)
//   note        the DM's reason (shown to the DM only)
//   type, size, speed, fly, swim, climb, darkvision   ('' = the species' own)
//   damage      { necrotic: 'resistant'|'immune'|'vulnerable'|'none' }
//   conditions  { Poisoned: 'immune'|'resistant' }
//   traits      { 'Healing Hands': { off: true } | { text: '...' } }   (by trait name,
//               a lineage's text is '<Lineage> Traits' as on the Features tab)
//   resOff      species tracker ids switched off
//   spellsOff   species spell keys switched off
//   uses        { 'res:<tracker id>' | 'spell:<spell key>': 'prof_bonus' | '<abil>_mod' | number }
//               the DM's number of uses for a species tracker or once-a-rest species spell
//   added       [{ id, name, level, desc, usages, recovery, grant }] homebrew traits;
//               usages: number | 'prof_bonus' | '<abil>_mod'; grant: the same
//               { spells, resources, proficiencies } shape the Grants editor uses
// getRaceData() hands back "species + override" for the open character, so
// everything that reads species data follows it. Changed or added things
// show a "DM change" mark.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const st = document.createElement('style');
  st.textContent = `
.sp-dm-badge{display:inline-block;font-family:var(--font-ui);font-size:8px;letter-spacing:.5px;text-transform:uppercase;color:var(--amber);border:1px solid color-mix(in srgb,var(--amber) 45%,transparent);background:color-mix(in srgb,var(--amber) 10%,transparent);border-radius:3px;padding:1px 4px;margin-left:6px;vertical-align:middle;white-space:nowrap;font-weight:600}
.sp-dm-note{font-family:var(--font-ui);font-size:10px;color:var(--amber);margin-bottom:8px}
#species-ov-modal .spo-sec{border-top:1px solid var(--border);padding-top:10px;margin-top:12px}
#species-ov-modal .spo-h{font-family:var(--font-ui);font-size:10px;color:var(--gold,var(--accent));letter-spacing:1px;text-transform:uppercase;margin-bottom:6px}
#species-ov-modal .spo-hint{font-family:var(--font-ui);font-size:9px;color:var(--text3);line-height:1.4;margin-bottom:6px}
#species-ov-modal .spo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}
#species-ov-modal .spo-grid label,#species-ov-modal .spo-lab{display:block;font-family:var(--font-ui);font-size:9px;color:var(--text3);margin-bottom:2px}
#species-ov-modal .spo-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:6px 8px;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg3);margin-bottom:6px}
#species-ov-modal .spo-row .spo-name{font-weight:600;color:var(--text-hi);font-size:13px;flex:1;min-width:120px}
#species-ov-modal .spo-off .spo-name{text-decoration:line-through;color:var(--text3)}
#species-ov-modal textarea{width:100%;box-sizing:border-box;min-height:70px;font-family:var(--font-body);font-size:12px;resize:vertical}
#species-ov-modal .spo-chk{display:flex;align-items:center;gap:4px;font-family:var(--font-ui);font-size:10px;color:var(--text2);cursor:pointer;min-height:28px}
#species-ov-modal .spo-small{font-size:10px;padding:3px 9px}
#species-ov-modal .spo-hb{padding:8px;border:1px solid color-mix(in srgb,var(--amber) 40%,var(--border));border-radius:var(--radius);background:var(--bg3);margin-bottom:8px}
#species-ov-modal .spo-hb .spo-grid{margin-top:6px}
`;
  document.head.appendChild(st);
})();

const _SP_TYPES = ['Aberration', 'Beast', 'Celestial', 'Construct', 'Dragon', 'Elemental', 'Fey', 'Fiend', 'Giant', 'Humanoid', 'Monstrosity', 'Ooze', 'Plant', 'Undead'];
const _SP_SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge'];
const _SP_DMG = ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'];
const _spLc = v => String(v || '').toLowerCase().trim();
const _spEsc = v => String(v ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const _spSet = v => v !== undefined && v !== null && v !== '';

// The character's override, only while it still matches their species.
function _spOv(c) {
  const o = c && c.speciesOverride;
  if (!o || typeof o !== 'object') return null;
  if (o.race && _spLc(o.race) !== _spLc(c.race)) return null;
  return o;
}
window._spOv = _spOv;
function _spOvBadge(kind) {
  const t = kind === 'added' ? 'Added by your DM for this character' : 'Changed by your DM for this character';
  return `<span class="sp-dm-badge" title="${t}">DM change</span>`;
}
window._spOvBadge = _spOvBadge;

// Species + override, as one species object. Cached per character + override.
let _spCache = { c: null, sig: '', base: null, out: null };
function effectiveSpeciesFor(c, base) {
  if (!base || !c) return base;
  const o = _spOv(c);
  // the species' own patches first: chosen lineage + species choices (SPECIES ENGINE)
  const P = typeof _speciesPatchFor === 'function' ? _speciesPatchFor(c, base) : null;
  if (!o && !P) return base;
  const sig = JSON.stringify(o || null) + '|' + (P ? P._sig : '') + '|' + (c.subrace || '') + '|' + (typeof getLevel === 'function' && c === currentChar ? getLevel() : '');
  if (_spCache.c === c && _spCache.sig === sig && _spCache.base === base) return _spCache.out;
  const out = Object.assign({}, base);
  if (P && typeof _applySpeciesPatch === 'function') _applySpeciesPatch(out, P);
  if (!o) { _spCache = { c, sig, base, out }; return out; }
  const basics = [];
  if (o.type) { out.type = o.type; basics.push('type'); }
  if (o.size) { out.size = o.size; out.sizeText = o.size; basics.push('size'); }
  if (+o.speed > 0) { out.speed = +o.speed; out.speedText = `${+o.speed} feet`; basics.push('speed'); }
  if (_spSet(o.fly)) { out.flySpeed = Math.max(0, +o.fly || 0); basics.push('fly'); }
  if (o.swim === 'walk') { out.swimEqualsSpeed = true; basics.push('swim'); } else if (o.swim === 'none') { out.swimEqualsSpeed = false; basics.push('swim'); }
  if (o.climb === 'walk') { out.climbEqualsSpeed = true; basics.push('climb'); } else if (o.climb === 'none') { out.climbEqualsSpeed = false; basics.push('climb'); }
  if (_spSet(o.darkvision)) { out.darkvision = Math.max(0, +o.darkvision || 0); basics.push('darkvision'); }
  if (Object.keys(o.damage || {}).length) basics.push('damage');
  if (Object.keys(o.conditions || {}).length) basics.push('conditions');
  const T = o.traits || {};
  out.features = (base.features || []).filter(f => !(T[f.name] && T[f.name].off)).map(f => {
    const t = T[f.name];
    return (t && typeof t.text === 'string' && t.text.trim()) ? Object.assign({}, f, { desc: t.text, _dm: 'changed' }) : f;
  });
  (o.added || []).forEach(t => {
    if (!t || !String(t.name || '').trim()) return;
    out.features.push({ name: String(t.name).trim(), level: Math.max(1, +t.level || 1), desc: t.desc || '', usages: null, recovery: null, _dm: 'added', _dmId: t.id });
  });
  out.subraces = {};
  Object.entries(base.subraces || {}).forEach(([sk, sr]) => {
    const s = Object.assign({}, sr);
    if (basics.includes('speed')) s.speed = null;
    if (basics.includes('fly')) s.flySpeed = 0;
    if (basics.includes('darkvision')) s.darkvision = null;
    if (basics.includes('type')) s.type = null;
    const t = T[`${sr.name || sk} Traits`];
    if (t && t.off) { s.trait = ''; s._dm = 'changed'; }
    else if (t && typeof t.text === 'string' && t.text.trim()) { s.trait = t.text; s._dm = 'changed'; }
    out.subraces[sk] = s;
  });
  out._dmOverride = true;
  out._dmBasics = basics;
  _spCache = { c, sig, base, out };
  return out;
}
window.effectiveSpeciesFor = effectiveSpeciesFor;
// Species data for any character (the DM panel / party lists), override included.
function getRaceDataFor(c) {
  if (!c || !c.race || typeof PHB_RACES === 'undefined') return null;
  const base = PHB_RACES[_spLc(c.race)] || null;
  return base ? effectiveSpeciesFor(c, base) : null;
}
window.getRaceDataFor = getRaceDataFor;

function _spIsCurRace(race) { return !!currentChar && _spLc(race) === _spLc(currentChar.race); }
// Species trackers / spells, minus what the DM switched off for this character.
function _spRes(race) {
  let list = (typeof RACIAL_RESOURCES !== 'undefined' && RACIAL_RESOURCES[race]) || [];
  if (!_spIsCurRace(race)) return list;
  const rd = getRaceData(race);
  if (rd && (rd._choiceRes || []).length) list = list.concat(rd._choiceRes);   // trackers a species choice gives
  const o = _spOv(currentChar);
  if (!o) return list;
  if ((o.resOff || []).length) list = list.filter(r => !o.resOff.includes(r.id));
  // the DM's Uses box wins; otherwise a trait whose changed text gives a new number of uses sets it
  const U = Object.assign({}, _spTextUses(o.traits, race, currentChar.subrace), o.uses || {});
  if (!Object.keys(U).length) return list;
  list = list.map(r => _spSet(U['res:' + r.id]) ? _spUsesDef(r, U['res:' + r.id]) : r);
  // a once-a-rest species spell with the DM's number of uses becomes a tracker of its own (same id as before, so
  // uses already spent are kept); the automatic 1-use tracker then skips it
  const sub = _spLc(currentChar.subrace || '');
  [..._spSpells(race), ...(sub ? _spSpells(race + '/' + sub) : [])].forEach(sp => {
    const v = U['spell:' + sp.key];
    if (!_spSet(v) || sp.cantrip || sp.placeholder || sp.noResource || !sp.minLevel) return;
    const id = `racial_spell_${race}_${sp.key}`.replace(/[^a-z0-9_]/g, '_');
    list.push(_spUsesDef({ id, name: sp.name, recovery: sp.recovery || 'long', minLevel: sp.minLevel, _racialSpell: true, _spellKey: sp.key, desc: `Cast ${sp.name} without a spell slot (species spell).` }, v));
  });
  return list;
}
window._spRes = _spRes;
// ── uses read from a changed trait's text ("Proficiency Bonus times per day", "twice per Long Rest") ──
const _SP_AB = { strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha' };
const _SP_NUM = { once: 1, one: 1, twice: 2, two: 2, thrice: 3, three: 3, four: 4, five: 5, six: 6 };
function _spUsesIn(sentence) {
  const t = String(sentence || '');
  if (/(times?|uses?) equal to your proficiency bonus|\b(?:PB|proficiency bonus)\s*(?:times|uses|x\b|×|\/\s*(?:day|long|short|dawn))|proficiency bonus number of times/i.test(t)) return 'prof_bonus';
  let m = /(?:times?|uses?) equal to your (strength|dexterity|constitution|intelligence|wisdom|charisma) modifier/i.exec(t);
  if (m) return _SP_AB[m[1].toLowerCase()] + '_mod';
  m = /\b(once|twice|thrice|one|two|three|four|five|six|\d+)\s*(?:times?|uses?)?\s*(?:per|a|each|every|\/)\s*(?:day|long rest|short rest|dawn|short or long rest)\b/i.exec(t);
  if (m) return _SP_NUM[m[1].toLowerCase()] || parseInt(m[1]) || null;
  return null;
}
// what a trait's text says, per tracker / species spell it covers: {'res:<id>' | 'spell:<key>': value}
function _spUsesFromText(text, traitName, race, sub, trackers, spells) {
  const out = {};
  String(text || '').split(/(?<=[.!?])\s+|\n+/).forEach(sen => {
    const v = _spUsesIn(sen); if (v == null) return;
    const named = spells.filter(sp => sp.name && new RegExp('\\b' + sp.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(sen));
    if (named.length) { named.forEach(sp => { out['spell:' + sp.key] = v; }); return; }
    const tn = _spLc(traitName), lineage = /\straits$/.test(tn);
    trackers.forEach(r => {
      const rn = _spLc(r.name);
      if (lineage ? (r.subraceReq && _spLc(r.subraceReq) === _spLc(sub)) : (rn === tn || rn.startsWith(tn + ':') || rn.startsWith(tn + ' ('))) out['res:' + r.id] = v;
    });
  });
  return out;
}
// for every trait with changed text: the uses that differ from what the original text says
function _spTextUses(traits, race, sub) {
  const out = {};
  if (!traits || typeof PHB_RACES === 'undefined') return out;
  const rk = _spLc(race), base = PHB_RACES[rk]; if (!base) return out;
  const sk = _spLc(sub), sr = sk ? base.subraces?.[sk] : null;
  const trackers = (typeof RACIAL_RESOURCES !== 'undefined' && RACIAL_RESOURCES[rk]) || [];
  const spells = [...((typeof RACIAL_BONUS_SPELLS !== 'undefined' && RACIAL_BONUS_SPELLS[rk]) || []), ...((sk && typeof RACIAL_BONUS_SPELLS !== 'undefined' && RACIAL_BONUS_SPELLS[rk + '/' + sk]) || [])]
    .filter(sp => !sp.cantrip && !sp.placeholder && !sp.noResource && sp.minLevel >= 1);
  Object.entries(traits).forEach(([name, t]) => {
    if (!t || t.off || typeof t.text !== 'string' || !t.text.trim()) return;
    const orig = (sr && name === `${sr.name || sk} Traits`) ? sr.trait : ((base.features || []).find(f => f.name === name) || {}).desc;
    const now = _spUsesFromText(t.text, name, rk, sk, trackers, spells), was = _spUsesFromText(orig, name, rk, sk, trackers, spells);
    Object.entries(now).forEach(([k, v]) => { if (String(was[k]) !== String(v)) out[k] = v; });
  });
  return out;
}
window._spTextUses = _spTextUses;
// a tracker with the DM's number of uses: Proficiency Bonus, an ability modifier (at least 1) or a fixed number
function _spUsesDef(r, v) {
  const d = Object.assign({}, r, { _dm: 'changed', _dmUses: v });
  delete d.maxByLevel; delete d.profBonus; delete d.maxFormula; delete d._max;
  if (v === 'prof_bonus') d.profBonus = true;
  else if (/^(str|dex|con|int|wis|cha)_mod$/.test(String(v))) d.maxFormula = `Math.max(1, ${v})`;
  else d._max = Math.max(1, parseInt(v) || 1);
  return d;
}
window._spUsesDef = _spUsesDef;
const _spUsesLabel = v => v === 'prof_bonus' ? 'Proficiency Bonus' : /_mod$/.test(String(v)) ? String(v).slice(0, 3).toUpperCase() + ' modifier' : String(v);
function _spUsesSelect(attr, cur, fromText) {
  const o = (v, t) => `<option value="${v}"${String(cur ?? '') === String(v) ? ' selected' : ''}>${t}</option>`;
  return `<select class="choice-select spo-uses" ${attr} title="How many uses" style="width:auto;display:inline-block;font-size:10px;padding:1px 4px">${o('', fromText != null ? `Uses: from the changed text (${_spUsesLabel(fromText)})` : 'Uses: as written')}${o('prof_bonus', 'Uses: Proficiency Bonus')}`
    + ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(a => o(a + '_mod', `Uses: ${a.toUpperCase()} modifier`)).join('')
    + [1, 2, 3, 4, 5, 6].map(n => o(n, `Uses: ${n}`)).join('') + `</select>`;
}
function _spSpells(key) {
  if (!key) return [];
  let list = (typeof RACIAL_BONUS_SPELLS !== 'undefined' && RACIAL_BONUS_SPELLS[key]) || [];
  if (!String(key).includes('/') && _spIsCurRace(key)) {
    const rd = getRaceData(key);
    if (rd && (rd._choiceSpells || []).length) list = list.concat(rd._choiceSpells);   // spells a species choice gives
  }
  const o = _spIsCurRace(String(key).split('/')[0]) ? _spOv(currentChar) : null;
  if (!o || !(o.spellsOff || []).length) return list;
  return list.filter(s => !o.spellsOff.includes(s.key));
}
window._spSpells = _spSpells;

// A trait's text for this character (wins over the DM's text for every character).
function _spOvText(key) {
  if (!key || !currentChar) return null;
  const o = _spOv(currentChar); if (!o || !o.traits) return null;
  const pre = `race:${_spLc(currentChar.race)}:`;
  if (!String(key).startsWith(pre)) return null;
  const t = o.traits[String(key).slice(pre.length)];
  return (t && !t.off && typeof t.text === 'string' && t.text.trim()) ? t.text : null;
}
window._spOvText = _spOvText;

// Resistances: the species' list with the DM's adds and removals.
function _spAdjustRes(list) {
  const o = currentChar ? _spOv(currentChar) : null;
  if (!o || !o.damage) return list;
  let out = (list || []).slice();
  Object.entries(o.damage).forEach(([type, state]) => {
    const T = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
    out = out.filter(x => _spLc(x) !== _spLc(type));
    if (state === 'resistant') out.push(T);
  });
  return out;
}
window._spAdjustRes = _spAdjustRes;

// Immunities, vulnerabilities and condition states from the species itself
// (Undead Nature, Fey Ancestry, Brave...) and from the DM's changes, which win.
// Granted and taken back like the subclass ones: only what this added is removed.
function syncSpeciesOverrideDefenses() {
  if (!currentChar) return;
  const o = _spOv(currentChar);
  const rd = currentChar.race && typeof getRaceData === 'function' ? getRaceData(currentChar.race) : null;
  const sp = rd && ((rd.dmgImm || []).length || (rd.dmgVuln || []).length || (rd.condAdv || []).length || (rd.condImm || []).length);
  if (!o && !sp && !currentChar._spOvDmgAuto && !currentChar._spOvCondAuto) return;   // nothing to give or take back
  if (!currentChar.damageStates) currentChar.damageStates = {};
  const ds = currentChar.damageStates;
  const wantD = {};
  (rd?.dmgVuln || []).forEach(t => { wantD[_spLc(t)] = 'vulnerable'; });
  (rd?.dmgImm || []).forEach(t => { wantD[_spLc(t)] = 'immune'; });
  Object.entries((o && o.damage) || {}).forEach(([t, s]) => { if (s === 'immune' || s === 'vulnerable') wantD[_spLc(t)] = s; else delete wantD[_spLc(t)]; });
  const prevD = currentChar._spOvDmgAuto || {};
  // taken back: the species' own resistance (if any) returns underneath
  const speciesRes = (currentChar._autoGrantedResistances || []).map(_spLc);
  Object.entries(prevD).forEach(([t, s]) => { if (wantD[t] !== s && ds[t] === s) { if (speciesRes.includes(t)) ds[t] = 'resistant'; else delete ds[t]; } });
  Object.entries(wantD).forEach(([t, s]) => { ds[t] = s; });
  if (Object.keys(wantD).length) currentChar._spOvDmgAuto = wantD; else delete currentChar._spOvDmgAuto;
  const cs = typeof getConditionStates === 'function' ? getConditionStates() : (currentChar.conditionStates = currentChar.conditionStates || {});
  const wantC = {};
  (rd?.condAdv || []).forEach(cnd => { wantC[cnd] = 'resistant'; });
  (rd?.condImm || []).forEach(cnd => { wantC[cnd] = 'immune'; });
  Object.entries((o && o.conditions) || {}).forEach(([cnd, s]) => { if (s === 'immune' || s === 'resistant') wantC[cnd] = s; });
  const prevC = currentChar._spOvCondAuto || {};
  Object.entries(prevC).forEach(([cnd, s]) => { if (wantC[cnd] !== s && cs[cnd] === s) delete cs[cnd]; });
  Object.entries(wantC).forEach(([cnd, s]) => { cs[cnd] = s; });
  if (Object.keys(wantC).length) currentChar._spOvCondAuto = wantC; else delete currentChar._spOvCondAuto;
  currentChar.conditionImmunities = Object.keys(cs).filter(k => cs[k] === 'immune');
  if (typeof setResistanceSourceLabels === 'function') {
    const fromDm = t => !!(o && o.damage && o.damage[t]);
    const nm = String(rd?.name || 'Species').replace(/\s*\([^)]*\)\s*$/, '');
    try { setResistanceSourceLabels('speciesov', Object.keys(wantD).map(type => ({ type, label: fromDm(type) ? 'DM change (species)' : `Race (${nm})` }))); } catch (e) {}
  }
}
window.syncSpeciesOverrideDefenses = syncSpeciesOverrideDefenses;

// Grants: the DM's catalogue grants plus this character's homebrew traits
// (their uses become a tracker; their spells / proficiencies come from Grants).
function _dmGrantEntries() {
  const out = Object.entries(typeof _dmFeatGrants !== 'undefined' ? _dmFeatGrants : {});
  const o = currentChar ? _spOv(currentChar) : null;
  if (!o) return out;
  (o.added || []).forEach(t => {
    if (!t || !t.id || !String(t.name || '').trim()) return;
    const g = t.grant || {};
    const res = (g.resources || []).slice();
    if (_spSet(t.usages)) {
      let n = typeof resolveFeatureUsage === 'function' ? +resolveFeatureUsage(t.usages) : +t.usages;
      if (!(n > 0)) n = 1;
      res.unshift({ name: String(t.name).trim(), desc: '', usesMax: n, recovery: t.recovery === 'short' ? 'short' : 'long' });
    }
    if (res.length || (g.spells || []).length || g.proficiencies) out.push(['pcrace:' + t.id, { spells: g.spells || [], resources: res, proficiencies: g.proficiencies || null }]);
  });
  return out;
}
window._dmGrantEntries = _dmGrantEntries;
function _spAddedTrait(key) {
  const o = currentChar ? _spOv(currentChar) : null;
  return o ? (o.added || []).find(t => 'pcrace:' + t.id === key) || null : null;
}
window._spAddedTrait = _spAddedTrait;

// Re-apply everything species-driven on the open sheet.
function _spOvRefresh() {
  if (!currentChar) return;
  _spCache = { c: null, sig: '', base: null, out: null };
  const run = f => { try { f(); } catch (e) { console.warn('[species override]', e.message); } };
  if (currentChar.race && typeof applyRaceDefaults === 'function') run(() => applyRaceDefaults(currentChar.race, currentChar.subrace));
  run(() => syncSpeciesOverrideDefenses());
  ['applySpeciesProfGrants', 'renderSpeciesChoices', 'syncFeatCatalogGrantedResources', 'syncFeatCatalogGrantedProficiencies', 'calcSpeed', 'renderResourceTracker', 'renderKnownSpells',
    'renderSkillsBlock', 'renderResistances', 'populateFeaturesTab', 'renderCreatureType', 'updateCharSummary'].forEach(n => {
    if (typeof window[n] === 'function') run(() => window[n]());
  });
  if (typeof captureSheetGlance === 'function') run(() => captureSheetGlance());
}
window._spOvRefresh = _spOvRefresh;

// ── DM editor ───────────────────────────────────────────────────────────
let _spEd = null;   // { id, char, sha, base, draft }
function _spEnsureModal() {
  let m = document.getElementById('species-ov-modal');
  if (m) return m;
  m = document.createElement('div');
  m.className = 'modal-overlay hidden';
  m.id = 'species-ov-modal';
  m.style.cssText = 'background:rgba(0,0,0,.6);backdrop-filter:blur(3px)';
  m.innerHTML = `<div class="modal-box" style="max-width:640px;display:flex;flex-direction:column;max-height:calc(88vh / var(--zoom, 1))">
    <div class="modal-header" style="flex-shrink:0"><span class="modal-title" id="spo-title">Species changes</span>
      <button class="modal-close" onclick="closeSpeciesOverrideEditor()">×</button></div>
    <div id="spo-body" style="padding:14px 18px;overflow-y:auto;flex:1"></div>
    <div style="flex-shrink:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 18px;border-top:1px solid var(--border)">
      <span id="spo-status" style="font-family:var(--font-ui);font-size:10px;color:var(--text3);flex:1;min-width:120px"></span>
      <button class="tbtn" id="spo-clear" onclick="spoClearAll()" style="border-color:var(--red);color:var(--red)">Remove all changes</button>
      <button class="tbtn" onclick="closeSpeciesOverrideEditor()">Cancel</button>
      <button class="tbtn" id="spo-save" onclick="spoSave()" style="border-color:var(--accent);color:var(--accent)">Save</button>
    </div></div>`;
  document.body.appendChild(m);
  const body = m.querySelector('#spo-body');
  const onEdit = e => {
    const el = e.target; if (!_spEd || !el.dataset) return;
    const d = _spEd.draft;
    if (el.dataset.f) {
      const f = el.dataset.f;
      d[f] = el.type === 'number' ? (el.value === '' ? '' : Math.max(0, parseInt(el.value) || 0)) : el.value;
      if (e.type === 'change') spoRender();
    } else if (el.dataset.dmg) {
      d.damage = d.damage || {}; if (el.value) d.damage[el.dataset.dmg] = el.value; else delete d.damage[el.dataset.dmg];
    } else if (el.dataset.cond) {
      d.conditions = d.conditions || {}; if (el.value) d.conditions[el.dataset.cond] = el.value; else delete d.conditions[el.dataset.cond];
    } else if (el.dataset.trOn !== undefined) {
      const name = _spEd.traitNames[+el.dataset.trOn];
      d.traits = d.traits || {}; const t = d.traits[name] || {};
      if (el.checked) delete t.off; else { t.off = true; }
      // a trait switched off takes its own tracker with it
      (_spEd.trackers || []).forEach(r => { if (_spLc(r.name) === _spLc(name)) { d.resOff = (d.resOff || []).filter(x => x !== r.id); if (!el.checked) d.resOff.push(r.id); } });
      if (Object.keys(t).length) d.traits[name] = t; else delete d.traits[name];
      spoRender();
    } else if (el.dataset.trText !== undefined) {
      const name = _spEd.traitNames[+el.dataset.trText];
      d.traits = d.traits || {}; const t = d.traits[name] || {};
      t.text = el.value; d.traits[name] = t;
    } else if (el.dataset.usesFor !== undefined) {
      d.uses = d.uses || {}; const k = el.dataset.usesFor;
      if (el.value === '') delete d.uses[k]; else d.uses[k] = /^\d+$/.test(el.value) ? +el.value : el.value;
      _spEd.dirty = true; spoStatus('Not saved yet.');
    } else if (el.dataset.resOn !== undefined) {
      const id = el.dataset.resOn; d.resOff = (d.resOff || []).filter(x => x !== id); if (!el.checked) d.resOff.push(id);
    } else if (el.dataset.spOn !== undefined) {
      const k = el.dataset.spOn; d.spellsOff = (d.spellsOff || []).filter(x => x !== k); if (!el.checked) d.spellsOff.push(k);
    } else if (el.dataset.hb !== undefined) {
      const t = (d.added || [])[+el.dataset.hb]; if (!t) return;
      const k = el.dataset.hbf;
      if (k === 'level') t.level = Math.max(1, Math.min(20, parseInt(el.value) || 1));
      else if (k === 'utype') {
        t._utype = el.value;
        t.usages = el.value === 'none' ? null : el.value === 'fixed' ? (+t._ufixed || 1) : el.value === 'prof_bonus' ? 'prof_bonus' : (t._uabil || 'wis') + '_mod';
        spoRender();
      } else if (k === 'ufixed') { t._ufixed = Math.max(1, parseInt(el.value) || 1); t.usages = t._ufixed; }
      else if (k === 'uabil') { t._uabil = el.value; t.usages = el.value + '_mod'; }
      else t[k] = el.value;
    }
    _spEd.dirty = true; spoStatus('Not saved yet.');
  };
  body.addEventListener('input', onEdit);
  body.addEventListener('change', e => { if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT' || e.target.dataset.f) onEdit(e); });
  return m;
}
function spoStatus(t, colour) { const s = document.getElementById('spo-status'); if (s) { s.textContent = t || ''; s.style.color = colour || 'var(--text3)'; } }
function _spUsageType(t) {
  if (t._utype) return t._utype;
  const u = t.usages;
  if (!_spSet(u)) return 'none';
  if (u === 'prof_bonus') return 'prof_bonus';
  if (/_mod$/.test(String(u))) return 'ability_mod';
  return 'fixed';
}

async function openSpeciesOverrideEditor(id) {
  if (!id) return;
  _spEnsureModal();
  let char = null, sha = null;
  spoStatus('Loading…');
  try {
    const r = await Store.getFile(`${id}.json`); char = r.content; sha = r.sha;
  } catch (e) {
    if (currentChar && currentChar.id === id) { char = JSON.parse(JSON.stringify(currentChar)); }
    else { toast('Could not load that character: ' + e.message, 'error'); return; }
  }
  const base = (typeof PHB_RACES !== 'undefined' && char.race) ? PHB_RACES[_spLc(char.race)] : null;
  const ov = char.speciesOverride && typeof char.speciesOverride === 'object' ? JSON.parse(JSON.stringify(char.speciesOverride)) : {};
  const stale = !!(ov.race && base && _spLc(ov.race) !== _spLc(char.race));
  _spEd = { id, char, sha, base, stale, draft: stale ? {} : ov, dirty: false };
  document.getElementById('spo-title').textContent = `Species changes – ${char.charName || id}`;
  spoRender();
  spoStatus(stale ? '' : (Object.keys(ov).length ? '' : 'No changes yet.'));
  openModal('species-ov-modal', true);
}
window.openSpeciesOverrideEditor = openSpeciesOverrideEditor;
function closeSpeciesOverrideEditor() {
  if (_spEd && _spEd.dirty && !confirm('Close without saving these species changes?')) return;
  closeModal('species-ov-modal'); _spEd = null;
}
window.closeSpeciesOverrideEditor = closeSpeciesOverrideEditor;

function spoRender() {
  const body = document.getElementById('spo-body'); if (!body || !_spEd) return;
  const { char, base, draft: d } = _spEd;
  if (!base) { body.innerHTML = `<div class="spo-hint" style="font-size:11px">${_spEsc(char.charName || 'This character')} has no species chosen yet. Pick one on the sheet first.</div>`; return; }
  const sk = _spLc(char.subrace), sub = sk && base.subraces ? base.subraces[sk] : null;
  const scrollTop = body.scrollTop;
  const opt = (v, label, cur) => `<option value="${_spEsc(v)}"${String(cur ?? '') === String(v) ? ' selected' : ''}>${_spEsc(label)}</option>`;
  const baseType = sub?.type || base.type || 'Humanoid';
  const baseSwim = base.swimEqualsSpeed ? 'equal to Speed' : 'none', baseClimb = base.climbEqualsSpeed ? 'equal to Speed' : 'none';
  const baseFly = sub?.flySpeed || base.flySpeed || 0;
  const baseDv = Math.max(base.darkvision || 0, sub?.darkvision || 0);
  const baseRes = ((sub?.dmgres || []).length ? sub.dmgres : (base.dmgres || [])).map(_spLc);
  let h = '';
  if (_spEd.stale) h += `<div class="sp-dm-note">This character's species changed since the last changes were made, so those no longer apply. Saving starts fresh for ${_spEsc(base.name)}.</div>`;
  h += `<div class="spo-hint" style="font-size:10px">Changes apply to <b>${_spEsc(char.charName || _spEd.id)}</b> only (${_spEsc(base.name)}${sub ? ' – ' + _spEsc(sub.name) : ''}). Anything left blank stays as the species has it. The player sees a "DM change" mark on what you change, not the original.</div>`;
  h += `<label class="spo-lab">Why (only you see this)</label><textarea class="info-input" data-f="note" style="min-height:44px" placeholder="e.g. Cheated death in session 12">${_spEsc(d.note || '')}</textarea>`;
  // basics
  h += `<div class="spo-sec"><div class="spo-h">Basics</div><div class="spo-grid">
    <div><label>Creature type</label><select class="choice-select" data-f="type">${opt('', `Species' own (${baseType})`, d.type)}${_SP_TYPES.map(t => opt(t, t, d.type)).join('')}</select></div>
    <div><label>Size</label><select class="choice-select" data-f="size">${opt('', `Species' own (${base.size || 'Medium'})`, d.size)}${_SP_SIZES.map(t => opt(t, t, d.size)).join('')}</select></div>
    <div><label>Speed (ft)</label><input class="info-input" type="number" min="0" step="5" data-f="speed" value="${_spEsc(d.speed ?? '')}" placeholder="${_spEsc(sub?.speed || base.speed || 30)}"></div>
    <div><label>Fly speed (ft)</label><input class="info-input" type="number" min="0" step="5" data-f="fly" value="${_spEsc(d.fly ?? '')}" placeholder="${baseFly}"></div>
    <div><label>Swim speed</label><select class="choice-select" data-f="swim">${opt('', `Species' own (${baseSwim})`, d.swim)}${opt('walk', 'Equal to Speed', d.swim)}${opt('none', 'None', d.swim)}</select></div>
    <div><label>Climb speed</label><select class="choice-select" data-f="climb">${opt('', `Species' own (${baseClimb})`, d.climb)}${opt('walk', 'Equal to Speed', d.climb)}${opt('none', 'None', d.climb)}</select></div>
    <div><label>Darkvision (ft)</label><input class="info-input" type="number" min="0" step="10" data-f="darkvision" value="${_spEsc(d.darkvision ?? '')}" placeholder="${baseDv}"></div>
  </div></div>`;
  // damage
  h += `<div class="spo-sec"><div class="spo-h">Damage</div><div class="spo-hint">"Species' own" keeps what the species gives (shown in brackets). This doesn't rewrite trait text: if a trait mentions a resistance you change here, change that trait's text below too.</div><div class="spo-grid">`;
  _SP_DMG.forEach(t => {
    const k = _spLc(t), cur = (d.damage || {})[k] || '';
    const own = baseRes.includes(k) ? 'Resistant' : 'nothing';
    h += `<div><label>${t}</label><select class="choice-select" data-dmg="${k}">${opt('', `Species' own (${own})`, cur)}${opt('resistant', 'Resistant', cur)}${opt('immune', 'Immune', cur)}${opt('vulnerable', 'Vulnerable', cur)}${baseRes.includes(k) ? opt('none', 'Remove resistance', cur) : ''}</select></div>`;
  });
  h += `</div></div>`;
  // conditions
  const conds = (typeof CONDITIONS_5E !== 'undefined' ? CONDITIONS_5E : []).map(c => typeof c === 'string' ? c : c.name).filter(Boolean);
  h += `<div class="spo-sec"><div class="spo-h">Conditions</div><div class="spo-grid">`;
  conds.forEach(cnd => {
    const cur = (d.conditions || {})[cnd] || '';
    h += `<div><label>${_spEsc(cnd)}</label><select class="choice-select" data-cond="${_spEsc(cnd)}">${opt('', 'No change', cur)}${opt('immune', 'Immune', cur)}${opt('resistant', 'Advantage on saves', cur)}</select></div>`;
  });
  h += `</div></div>`;
  // traits
  const traits = (base.features || []).map(f => ({ name: f.name, desc: f.desc || '' }));
  if (sub && String(sub.trait || '').trim()) traits.unshift({ name: `${sub.name} Traits`, desc: sub.trait });
  _spEd.traitNames = traits.map(t => t.name);
  h += `<div class="spo-sec"><div class="spo-h">Species traits</div><div class="spo-hint">Untick to take a trait away. "Change text" rewrites it for this character only.</div>`;
  traits.forEach((t, i) => {
    const o = (d.traits || {})[t.name] || {};
    const editing = typeof o.text === 'string';
    h += `<div class="spo-row${o.off ? ' spo-off' : ''}"><label class="spo-chk"><input type="checkbox" data-tr-on="${i}"${o.off ? '' : ' checked'}> On</label>
      <span class="spo-name">${_spEsc(t.name)}${editing && o.text.trim() ? _spOvBadge('changed') : ''}</span>
      ${o.off ? '' : `<button class="tbtn spo-small" onclick="spoToggleText(${i})">${editing ? 'Use the original text' : 'Change text'}</button>`}
      ${editing && !o.off ? `<textarea class="info-input" data-tr-text="${i}">${_spEsc(o.text || t.desc)}</textarea>` : ''}</div>`;
  });
  h += `</div>`;
  // trackers + spells
  const trackers = ((typeof RACIAL_RESOURCES !== 'undefined' && RACIAL_RESOURCES[_spLc(char.race)]) || []).filter(r => !r.subraceReq || _spLc(r.subraceReq) === sk);
  _spEd.trackers = trackers;
  const spells = [...((typeof RACIAL_BONUS_SPELLS !== 'undefined' && RACIAL_BONUS_SPELLS[_spLc(char.race)]) || []), ...((sk && typeof RACIAL_BONUS_SPELLS !== 'undefined' && RACIAL_BONUS_SPELLS[_spLc(char.race) + '/' + sk]) || [])].filter(s => !s.placeholder);
  if (trackers.length || spells.length) {
    h += `<div class="spo-sec"><div class="spo-h">Species trackers and spells</div><div class="spo-hint">Untick to take one away. Switching a trait off above also switches off its tracker. "Uses" changes how many times it can be used (changing a trait's text doesn't change its tracker).</div>`;
    const U = d.uses || {}, TU = _spTextUses(d.traits, char.race, char.subrace);
    trackers.forEach(r => { h += `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><label class="spo-chk"><input type="checkbox" data-res-on="${_spEsc(r.id)}"${(d.resOff || []).includes(r.id) ? '' : ' checked'}> Tracker: ${_spEsc(r.name)}</label>${_spUsesSelect(`data-uses-for="res:${_spEsc(r.id)}"`, U['res:' + r.id], TU['res:' + r.id])}</div>`; });
    spells.forEach(s => {
      const tracked = !s.cantrip && !s.noResource && s.minLevel >= 1;
      h += `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><label class="spo-chk"><input type="checkbox" data-sp-on="${_spEsc(s.key)}"${(d.spellsOff || []).includes(s.key) ? '' : ' checked'}> Spell: ${_spEsc(s.name)}${s.minLevel > 1 ? ` (level ${s.minLevel})` : ''}</label>${tracked ? _spUsesSelect(`data-uses-for="spell:${_spEsc(s.key)}"`, U['spell:' + s.key], TU['spell:' + s.key]) : ''}</div>`;
    });
    h += `</div>`;
  }
  // homebrew
  h += `<div class="spo-sec"><div class="spo-h">Homebrew traits</div><div class="spo-hint">New traits for this character. Uses get a tracker that resets on the chosen rest. "Spells &amp; proficiencies" adds spells, skills, tools or languages that come with the trait.</div>`;
  (d.added || []).forEach((t, i) => {
    const ut = _spUsageType(t);
    const g = t.grant || {};
    const gBits = [(g.spells || []).length ? `${g.spells.length} spell${g.spells.length === 1 ? '' : 's'}` : '', (g.resources || []).length ? `${g.resources.length} extra tracker${g.resources.length === 1 ? '' : 's'}` : '',
      g.proficiencies ? 'proficiencies' : ''].filter(Boolean).join(', ');
    h += `<div class="spo-hb"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <input class="info-input" data-hb="${i}" data-hbf="name" value="${_spEsc(t.name || '')}" placeholder="Trait name" style="flex:1;min-width:140px;font-weight:600">
        <button class="tbtn spo-small" onclick="spoRemoveTrait(${i})" style="border-color:var(--red);color:var(--red)">Remove</button></div>
      <div style="margin-top:6px"><textarea class="info-input" data-hb="${i}" data-hbf="desc" placeholder="What it does (shown on the sheet)">${_spEsc(t.desc || '')}</textarea></div>
      <div class="spo-grid">
        <div><label>From character level</label><input class="info-input" type="number" min="1" max="20" data-hb="${i}" data-hbf="level" value="${_spEsc(t.level || 1)}"></div>
        <div><label>Uses</label><select class="choice-select" data-hb="${i}" data-hbf="utype">${opt('none', 'No limit / no tracker', ut)}${opt('fixed', 'Fixed number', ut)}${opt('prof_bonus', 'Proficiency Bonus', ut)}${opt('ability_mod', 'Ability modifier', ut)}</select></div>
        ${ut === 'fixed' ? `<div><label>Number of uses</label><input class="info-input" type="number" min="1" data-hb="${i}" data-hbf="ufixed" value="${_spEsc(t._ufixed || (typeof t.usages === 'number' ? t.usages : 1))}"></div>` : ''}
        ${ut === 'ability_mod' ? `<div><label>Ability</label><select class="choice-select" data-hb="${i}" data-hbf="uabil">${['str', 'dex', 'con', 'int', 'wis', 'cha'].map(a => opt(a, a.toUpperCase(), (t._uabil || String(t.usages || 'wis_mod').replace(/_mod$/, '')))).join('')}</select></div>` : ''}
        ${ut !== 'none' ? `<div><label>Uses come back on</label><select class="choice-select" data-hb="${i}" data-hbf="recovery">${opt('long', 'Long Rest', t.recovery || 'long')}${opt('short', 'Short Rest', t.recovery || 'long')}</select></div>` : ''}
      </div>
      <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><button class="tbtn spo-small" onclick="spoTraitGrants(${i})">Spells &amp; proficiencies…</button>
        <span class="spo-hint" style="margin:0">${gBits ? 'Gives: ' + _spEsc(gBits) : ''}</span></div></div>`;
  });
  h += `<button class="tbtn" onclick="spoAddTrait()">+ Add homebrew trait</button></div>`;
  body.innerHTML = h;
  body.scrollTop = scrollTop;
}
window.spoRender = spoRender;
function spoToggleText(i) {
  if (!_spEd) return; const d = _spEd.draft; const name = _spEd.traitNames[i];
  d.traits = d.traits || {}; const t = d.traits[name] || {};
  if (typeof t.text === 'string') delete t.text;
  else {
    const base = _spEd.base; const sub = base.subraces?.[_spLc(_spEd.char.subrace)];
    t.text = (name === `${sub?.name} Traits` ? sub.trait : ((base.features || []).find(f => f.name === name) || {}).desc) || '';
  }
  if (Object.keys(t).length) d.traits[name] = t; else delete d.traits[name];
  _spEd.dirty = true; spoRender(); spoStatus('Not saved yet.');
}
window.spoToggleText = spoToggleText;
function spoAddTrait() {
  if (!_spEd) return; const d = _spEd.draft; d.added = d.added || [];
  d.added.push({ id: 't' + Date.now().toString(36), name: '', level: 1, desc: '', usages: null, recovery: 'long' });
  _spEd.dirty = true; spoRender(); spoStatus('Not saved yet.');
  const b = document.getElementById('spo-body'); if (b) b.scrollTop = b.scrollHeight;
}
window.spoAddTrait = spoAddTrait;
function spoRemoveTrait(i) {
  if (!_spEd) return; const d = _spEd.draft;
  const t = (d.added || [])[i]; if (!t) return;
  if (String(t.name || t.desc || '').trim() && !confirm(`Remove "${t.name || 'this trait'}"?`)) return;
  d.added.splice(i, 1); _spEd.dirty = true; spoRender(); spoStatus('Not saved yet.');
}
window.spoRemoveTrait = spoRemoveTrait;
// The Grants editor, pointed at this homebrew trait instead of the shared catalogue.
function spoTraitGrants(i) {
  if (!_spEd || typeof openFeatGrantsModal !== 'function') return;
  const t = (_spEd.draft.added || [])[i]; if (!t) return;
  window._fgStoreNext = {
    get: () => t.grant || null,
    save: async g => { if (g) t.grant = g; else delete t.grant; _spEd.dirty = true; spoRender(); spoStatus('Not saved yet.'); },
    label: `Only ${_spEd.char.charName || 'this character'} gets these, from the "${t.name || 'homebrew'}" trait. They are kept when you press Save in Species changes.`,
  };
  openFeatGrantsModal('pcrace:' + t.id, (t.name || 'Homebrew trait') + ' (homebrew)');
  const gm = document.getElementById('feat-grants-modal'); if (gm) document.body.appendChild(gm);
}
window.spoTraitGrants = spoTraitGrants;

function _spClean(d, race) {
  const o = {};
  ['note', 'type', 'size', 'swim', 'climb'].forEach(k => { if (_spSet(d[k]) && String(d[k]).trim()) o[k] = String(d[k]).trim(); });
  ['speed', 'fly', 'darkvision'].forEach(k => { if (_spSet(d[k])) o[k] = Math.max(0, parseInt(d[k]) || 0); });
  if (Object.keys(d.damage || {}).length) o.damage = { ...d.damage };
  if (Object.keys(d.conditions || {}).length) o.conditions = { ...d.conditions };
  const tr = {};
  Object.entries(d.traits || {}).forEach(([n, t]) => {
    if (t.off) tr[n] = { off: true };
    else if (typeof t.text === 'string' && t.text.trim()) tr[n] = { text: t.text.trim() };
  });
  if (Object.keys(tr).length) o.traits = tr;
  if ((d.resOff || []).length) o.resOff = [...new Set(d.resOff)];
  if ((d.spellsOff || []).length) o.spellsOff = [...new Set(d.spellsOff)];
  const uses = {}; Object.entries(d.uses || {}).forEach(([k, v]) => { if (_spSet(v)) uses[k] = v; });
  if (Object.keys(uses).length) o.uses = uses;
  const added = (d.added || []).filter(t => String(t.name || '').trim()).map(t => {
    const x = { id: t.id, name: String(t.name).trim(), level: Math.max(1, +t.level || 1), desc: String(t.desc || '').trim() };
    if (_spSet(t.usages)) { x.usages = t.usages; x.recovery = t.recovery === 'short' ? 'short' : 'long'; }
    if (t.grant) x.grant = t.grant;
    return x;
  });
  if (added.length) o.added = added;
  const any = Object.keys(o).some(k => k !== 'note');
  if (!any && !o.note) return null;
  o.race = _spLc(race);
  return o;
}
async function dmSaveSpeciesOverride(id, ov) {
  const { content: c, sha } = await Store.getFile(`${id}.json`);
  if (ov) c.speciesOverride = ov; else delete c.speciesOverride;
  const res = await Store.putFile(`${id}.json`, c, sha);
  if (typeof syncOpenCharAfterDmWrite === 'function') syncOpenCharAfterDmWrite(id, { speciesOverride: ov || undefined }, res);
  if (currentChar && currentChar.id === id) _spOvRefresh();
  if (typeof broadcastCharUpdate === 'function') { try { broadcastCharUpdate(id, 'speciesOverride'); } catch (e) {} }
  return c;
}
window.dmSaveSpeciesOverride = dmSaveSpeciesOverride;
async function spoSave() {
  if (!_spEd) return;
  if (!_spEd.base) { closeModal('species-ov-modal'); _spEd = null; return; }
  const unnamed = (_spEd.draft.added || []).some(t => !String(t.name || '').trim() && String(t.desc || '').trim());
  if (unnamed) { spoStatus('Give every homebrew trait a name first.', 'var(--red)'); return; }
  const ov = _spClean(_spEd.draft, _spEd.char.race);
  spoStatus('Saving…', 'var(--text2)');
  try {
    const c = await dmSaveSpeciesOverride(_spEd.id, ov);
    toast(ov ? `Species changes saved for ${c.charName || _spEd.id}.` : `Species changes removed for ${c.charName || _spEd.id}.`, 'ok');
    _spEd.dirty = false; closeModal('species-ov-modal'); _spEd = null;
    if (typeof refreshSingleCharacterCard === 'function') { try { refreshSingleCharacterCard(c.id || ''); } catch (e) {} }
  } catch (e) { spoStatus('Failed to save: ' + e.message, 'var(--red)'); }
}
window.spoSave = spoSave;
function spoClearAll() {
  if (!_spEd) return;
  if (!confirm('Remove every species change for this character? Their species goes back to normal.')) return;
  _spEd.draft = {}; _spEd.dirty = true; spoRender(); spoStatus('All changes cleared – press Save to apply.');
}
window.spoClearAll = spoClearAll;
