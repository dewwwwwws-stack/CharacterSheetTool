// ═══════════════════════════════════════════════════════════════════════
// SPECIES ENGINE - species audit (Oct 2026), from the DM's races-sublist.md
// - SPECIES_ADD: species new to the sheet (or brought back from hidden), text
//   1:1 from the file: no ability score increases (5.5e: the background gives
//   those); Age / Alignment kept as flavour for the info pop-up only; the
// - SPECIES_MECH2: what each species' traits do on the sheet, for every species
//   on the list (hand-checked against the text; spspec.py in tooling).
// - Species choices: size (when a species can be Small or Medium) and picks a
//   trait asks for (Feathren ancestries, Simic Hybrid enhancements, ...),
//   stored in currentChar.speciesChoices / currentChar.sizeOverride.
// The DM's per-character changes (SPECIES OVERRIDE) still go on top of all this.
// ═══════════════════════════════════════════════════════════════════════
const SPECIES_ADD = {};
const SPECIES_MECH2 = {
 "dragonborn": {
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "dwarf": {
  "condAdv": [
   "Poisoned"
  ],
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "elf": {
  "condAdv": [
   "Charmed"
  ],
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "gnome": {
  "advSaves": [
   "int",
   "wis",
   "cha"
  ],
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "goliath": {
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "halfling": {
  "condAdv": [
   "Frightened"
  ],
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "human": {
  "sizes": [
   "Small",
   "Medium"
  ],
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "orc": {
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 },
 "tiefling": {
  "sizes": [
   "Small",
   "Medium"
  ],
  "lang": {
   "choice": 2
  },
  "languagesText": "Common + 2 of your choice"
 }
};
const SPECIES_TEXT_PATCH = {};
// a spell / tracker row from SPECIES_MECH2 in the sheet's RACIAL_BONUS_SPELLS / RACIAL_RESOURCES shape
function _spSpellEntry(sp) {
  const hit = (typeof SRD_SPELL_LIST !== 'undefined') ? SRD_SPELL_LIST.find(x => x.key === sp.key) : null;
  const name = hit ? hit.name : sp.key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return { key: sp.key, name, minLevel: sp.minLevel || 1, ...(sp.cantrip ? { cantrip: true } : {}) };
}
function _spResEntry(features, x, old) {
  const lcs = v => String(v || '').toLowerCase();
  const arr = (n, min) => Array.from({ length: 21 }, (_, i) => (i >= (min || 1) ? n : 0));
  const prev = (old || []).find(o => o.id === x.id || lcs(o.name) === lcs(x.name));
  const d = { id: prev ? prev.id : x.id, name: x.name, recovery: x.recovery, minLevel: x.minLevel || 1, feature: x.feature,
    desc: (features || []).find(f => f.name === x.feature)?.desc || '' };
  if (x.profBonus) { d.profBonus = true; d.maxByLevel = arr(0, x.minLevel); }
  else if (x.maxFormula) d.maxFormula = x.maxFormula;
  else d.maxByLevel = arr(x.max || 1, x.minLevel);
  if (x.subraceReq) d.subraceReq = x.subraceReq;
  if (x._spellKey) d._spellKey = x._spellKey;
  return d;
}
(function () {
  if (typeof SRD_RACES === 'undefined') return;
  const lc = v => String(v || '').toLowerCase();
  const pretty = k => k.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const arr = (n, min) => Array.from({ length: 21 }, (_, i) => (i >= (min || 1) ? n : 0));
  const spellEntry = _spSpellEntry;
  const resEntry = (key, x, old) => _spResEntry(SRD_RACES[key]?.features, x, old);
  // Hexblood: Hex Magic is its own trait
  Object.entries(SPECIES_TEXT_PATCH).forEach(([key, feats]) => {
    const r = SRD_RACES[key]; if (!r) return;
    const old = {}; (r.features || []).forEach(f => { old[lc(f.name)] = f; });
    r.features = feats.map(f => ({ name: f.name, level: old[lc(f.name)]?.level ?? 1, desc: f.desc, usages: old[lc(f.name)]?.usages ?? null, recovery: old[lc(f.name)]?.recovery ?? null }));
  });
  // new / revived species: replace whatever the old data had
  Object.entries(SPECIES_ADD).forEach(([key, a]) => {
    SRD_RACES[key] = Object.assign({}, a, { darkvision: 0, flySpeed: 0, hidden: false, _fromSuppliedText: true });
    delete SRD_RACES[key].trait;
  });
  // wiring (also used for species added later, such as the Aetherial Expanse's: window._spWireSpecies)
  const wire = (key, m, newOverride) => {
    const r = SRD_RACES[key]; if (!r) return;
    const isNew = newOverride || key in SPECIES_ADD;
    r._mech = m;
    ['darkvision', 'telepathy', 'blindsight', 'truesight', 'carrySizeUp', 'hpPerLevel', 'initProf', 'acBonus', 'acBonusNotHeavy', 'naturalArmor', 'naturalArmorType',
     'condAdv', 'condImm', 'dmgImm', 'dmgVuln', 'advSaves', 'advChecks', 'skillAdv', 'natWeapons', 'weapons', 'featSlot', 'speed', 'heroicInspiration'].forEach(f => { if (f in m) r[f] = m[f]; });
    if ('dmgres' in m) r.dmgres = m.dmgres.slice(); else if (isNew) r.dmgres = r.dmgres || [];
    if (m.sizes) r.sizeOptions = m.sizes.slice();
    if (m.languagesText) r.languages = m.languagesText;
    if (m.lang) { r.langFixed = (m.lang.fixed || []).slice(); r.langNote = m.lang.note || ''; }
    if (m.tools) r.toolGrant = m.tools;
    const mode = (f, v) => {
      if (v === undefined) return;
      if (v === 'walk') r[f + 'EqualsSpeed'] = true; else { r[f + 'EqualsSpeed'] = false; r[f + 'Speed'] = +v || 0; }
    };
    mode('swim', m.swim); mode('climb', m.climb);
    if (m.fly === 'walk') { r.flyEqualsSpeed = true; } else if (m.fly !== undefined) r.flySpeed = +m.fly || 0;
    if (m.spellAbility) { r.spellAbility = m.spellAbility.replace('!', ''); r.spellAbilityFixed = m.spellAbility.endsWith('!'); }
    else if (isNew) delete r.spellAbility;
    if (typeof RACE_SKILL_POOLS !== 'undefined') {
      if ('skills' in m || isNew) {
        const s = m.skills;
        if (!s) delete RACE_SKILL_POOLS[key];
        else RACE_SKILL_POOLS[key] = { pool: s.pool || [], ...(s.fixed ? { fixed: s.fixed } : {}), count: s.count || 0, name: r.name };
      }
    }
    if (typeof RACIAL_BONUS_SPELLS !== 'undefined' && ('spells' in m || isNew)) RACIAL_BONUS_SPELLS[key] = (m.spells || []).map(spellEntry);
    if (typeof RACIAL_RESOURCES !== 'undefined' && ('res' in m || isNew || m.sub)) {
      const old = RACIAL_RESOURCES[key] || [];
      const base = ('res' in m || isNew) ? (m.res || []).map(x => resEntry(key, x, old)) : old.slice();
      Object.entries(m.sub || {}).forEach(([sk, sp]) => (sp.res || []).forEach(x => base.push(resEntry(key, x, old))));
      RACIAL_RESOURCES[key] = base;
    }
    Object.entries(m.sub || {}).forEach(([sk, sp]) => {
      const sr = r.subraces?.[sk]; if (!sr) return;
      if (sp.dmgres) sr.dmgres = sp.dmgres.slice();
      if (sp.darkvision) sr.darkvision = sp.darkvision;
      if (sp.spells && typeof RACIAL_BONUS_SPELLS !== 'undefined') RACIAL_BONUS_SPELLS[key + '/' + sk] = sp.spells.map(spellEntry);
    });
  };
  window._spWireSpecies = wire;
  Object.entries(SPECIES_MECH2).forEach(([key, m]) => wire(key, m));
  // species with no wiring row of their own still get their sizes from the text
  Object.values(SRD_RACES).forEach(r => {
    if (r.sizeOptions) return;
    const t = String(r.size || '') + ' ' + String(r.sizeText || '');
    const o = ['Tiny', 'Small', 'Medium', 'Large'].filter(s => new RegExp('\\b' + s + '\\b').test(t));
    r.sizeOptions = o.length ? o : ['Medium'];
  });
})();

// ── the species' own patches: chosen lineage + species choices ──────────
// Same field names as SPECIES_MECH2. Returned as one merged patch for
// effectiveSpeciesFor (SPECIES OVERRIDE), or null when nothing applies.
function _speciesPatchFor(c, base) {
  const m = base && base._mech; if (!m || !c) return null;
  const lv = (c === currentChar && typeof getLevel === 'function') ? getLevel() : (+c.level || 1);
  const parts = [];
  const sk = lc_(c.subrace);
  if (sk && m.sub && m.sub[sk]) parts.push(m.sub[sk]);
  const ch = c.speciesChoices || {};
  (m.choices || []).forEach(def => {
    if ((def.minLevel || 1) > lv) return;
    const op = (def.options || []).find(o => o.v === ch[def.id]);
    if (op && op.patch) parts.push(op.patch);
    const pk = op && op.pickSpell && ch[def.id + '_spell'];
    if (pk) parts.push({ spells: [{ key: pk, minLevel: 1, ...(op.pickSpell.level === 0 ? { cantrip: true } : {}) }] });
  });
  if (!parts.length) return null;
  const P = { natWeapons: [], spells: [], res: [], condAdv: [], dmgres: [], advChecks: [], advSaves: [], skillAdv: [] };
  parts.forEach(p => Object.entries(p).forEach(([f, v]) => {
    if (Array.isArray(P[f])) P[f] = P[f].concat(v);
    else if (f === 'acBonus' || f === 'acBonusNotHeavy' || f === 'speedBonus') P[f] = (P[f] || 0) + v;
    else P[f] = v;
  }));
  P._sig = JSON.stringify(parts) + '|' + lv;
  return P;
}
function lc_(v) { return String(v || '').toLowerCase().trim(); }
window._speciesPatchFor = _speciesPatchFor;
function _applySpeciesPatch(out, P) {
  if (!P) return out;
  if (P.darkvision) out.darkvision = Math.max(out.darkvision || 0, P.darkvision);
  ['swim', 'climb'].forEach(f => { if (P[f] === 'walk') out[f + 'EqualsSpeed'] = true; else if (P[f]) out[f + 'Speed'] = Math.max(out[f + 'Speed'] || 0, +P[f]); });
  if (P.fly === 'walk') out.flyEqualsSpeed = true;
  if (P.acBonus) out.acBonus = (out.acBonus || 0) + P.acBonus;
  if (P.acBonusNotHeavy) out.acBonusNotHeavy = (out.acBonusNotHeavy || 0) + P.acBonusNotHeavy;
  if (P.carrySizeUp) out.carrySizeUp = true;
  if (P.condAdv.length) out.condAdv = [...new Set([...(out.condAdv || []), ...P.condAdv])];
  ['advChecks', 'advSaves', 'skillAdv'].forEach(f => { if (P[f].length) out[f] = [...new Set([...(out[f] || []), ...P[f]])]; });
  if (P.speedBonus) out.speed = (+out.speed || 30) + P.speedBonus;
  if (P.natWeapons.length) out.natWeapons = [...(out.natWeapons || []), ...P.natWeapons];
  if (P.skills) out._choiceSkills = P.skills;
  out._choiceSpells = P.spells.map(_spSpellEntry);
  out._choiceRes = P.res.map(x => _spResEntry(out.features, x, null));
  return out;
}
window._applySpeciesPatch = _applySpeciesPatch;

// species skill pool, with a choice-granted skill (Custom Lineage) folded in
function _spSkillPool(race) {
  const base = (typeof RACE_SKILL_POOLS !== 'undefined') ? RACE_SKILL_POOLS[race] : null;
  if (!currentChar || lc_(currentChar.race) !== lc_(race)) return base;
  const rd = getRaceData(race); const cs = rd && rd._choiceSkills;
  if (!cs) return base;
  if (!base) return { pool: cs.pool || [], fixed: cs.fixed || [], count: cs.count || 0, name: rd.name };
  return { ...base, count: (base.count || 0) + (cs.count || 0), pool: base.pool === 'any' || cs.pool === 'any' ? 'any' : [...new Set([...(base.pool || []), ...(cs.pool || [])])] };
}
window._spSkillPool = _spSkillPool;

// senses from the species (Darkvision keeps its own path via applyRaceDefaults)
function _spRaceSense(sense) {
  if (!currentChar || !currentChar.race) return 0;
  const rd = getRaceData(currentChar.race); if (!rd) return 0;
  const v = rd[sense];
  if (v === 'level10') return 10 * (typeof getLevel === 'function' ? getLevel() : 1);
  return +v || 0;
}
window._spRaceSense = _spRaceSense;

// Advantage on saves / checks / skills that the species gives outright
function _spD20Sources(ability, effectKey) {
  if (!currentChar || !currentChar.race) return [];
  const rd = getRaceData(currentChar.race); if (!rd) return [];
  const list = effectKey === 'advSaves' ? rd.advSaves : effectKey === 'advChecks' ? rd.advChecks : null;
  return (list && (list.includes(ability) || list.includes('all'))) ? [String(rd.name || 'Species').replace(/\s*\([^)]*\)\s*$/, '')] : [];
}
window._spD20Sources = _spD20Sources;
function _spSkillAdvSources(skillName) {
  if (!currentChar || !currentChar.race) return [];
  const rd = getRaceData(currentChar.race);
  return (rd && (rd.skillAdv || []).some(s => lc_(s) === lc_(skillName))) ? [String(rd.name || 'Species').replace(/\s*\([^)]*\)\s*$/, '')] : [];
}
window._spSkillAdvSources = _spSkillAdvSources;

// Languages and tools the species names; "of your choice" tools shown as a pending choice
function applySpeciesProfGrants() {
  if (!currentChar) return;
  ['languageProfs', 'toolProfs', '_manualLanguageProfs', '_manualToolProfs'].forEach(f => { if (!currentChar[f]) currentChar[f] = {}; });
  const prevL = currentChar._raceLanguageProfs || [], prevT = currentChar._raceToolProfs || [];
  const rd = currentChar.race ? getRaceData(currentChar.race) : null;
  if (currentChar.race && !rd) return;      // species not loaded yet (or its book is off): keep what it already gave
  const allLang = (typeof SRD_LANGUAGE_CATEGORIES !== 'undefined' ? Object.values(SRD_LANGUAGE_CATEGORIES).flat() : []).concat((typeof _dmCustomLanguages !== 'undefined' ? _dmCustomLanguages : []).map(l => l.name));
  const allTools = typeof getToolProfCategories === 'function' ? Object.values(getToolProfCategories()).flat() : [];
  const wantL = (rd?.langFixed || []).map(n => toolProfKey(allLang.find(x => lc_(x) === lc_(n)) || n));
  const wantT = (rd?.toolGrant?.fixed || []).map(n => toolProfKey(allTools.find(x => lc_(x) === lc_(n)) || n));
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  prevL.filter(k => !wantL.includes(k)).forEach(k => { if (!currentChar._manualLanguageProfs[k]) delete currentChar.languageProfs[k]; });
  prevT.filter(k => !wantT.includes(k)).forEach(k => { if (!currentChar._manualToolProfs[k]) delete currentChar.toolProfs[k]; });
  wantL.forEach(k => { if (!currentChar._manualLanguageProfs[k]) currentChar.languageProfs[k] = true; });
  wantT.forEach(k => { if (!currentChar._manualToolProfs[k]) currentChar.toolProfs[k] = true; });
  if (wantL.length || prevL.length) { if (!same(prevL, wantL)) currentChar._raceLanguageProfs = wantL; if (!wantL.length) delete currentChar._raceLanguageProfs; }
  if (wantT.length || prevT.length) { if (!same(prevT, wantT)) currentChar._raceToolProfs = wantT; if (!wantT.length) delete currentChar._raceToolProfs; }
  // tool picks still owed
  const n = rd?.toolGrant?.choice || 0;
  const pend = (currentChar._pendingToolChoices || []).filter(p => !p._fromRace);
  if (n) {
    const auto = new Set([...(currentChar._bgToolProfs || []), ...(currentChar._clsToolProfs || []), ...wantT]);
    const have = Object.keys(currentChar.toolProfs).filter(k => currentChar.toolProfs[k] && !auto.has(k)).length;
    if (have < n) pend.push({ text: `choose ${n - have} more tool${n - have === 1 ? '' : 's'} (${rd.toolGrant.label || 'species'})`, _fromRace: true });
  }
  if (pend.length || (currentChar._pendingToolChoices || []).length) currentChar._pendingToolChoices = pend;
}
window.applySpeciesProfGrants = applySpeciesProfGrants;

// ── Size and species choices on the main sheet ───────────────────────────
function _spSizeOptions(rd) { return (rd && rd.sizeOptions && rd.sizeOptions.length) ? rd.sizeOptions : ['Medium']; }
function renderSpeciesSizeField() {
  const sel = document.getElementById('ci-size-override'); if (!sel || !currentChar) return;
  const rd = currentChar.race ? getRaceData(currentChar.race) : null;
  const opts = _spSizeOptions(rd);
  const cur = currentChar.sizeOverride || '';
  const all = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];
  const lab = document.getElementById('ci-size-label-hint');
  let h;
  if (rd && opts.length > 1) {
    const def = opts.includes('Medium') ? 'Medium' : opts[0];
    h = `<option value="">- Choose: ${opts.join(' or ')} (counts as ${def} until chosen) -</option>` + opts.map(s => `<option value="${s}">${s}</option>`).join('');
    if (cur && !opts.includes(cur)) h += `<option value="${cur}">${cur} (not one of this species' sizes)</option>`;
    if (lab) lab.textContent = `(your species lets you choose ${opts.join(' or ')})`;
  } else {
    h = `<option value="">Auto (${rd ? opts[0] : 'from species'})</option>` + all.map(s => `<option value="${s}">${s}</option>`).join('');
    if (lab) lab.textContent = '(only change this if your size differs from your species)';
  }
  if (sel.innerHTML !== h) sel.innerHTML = h;
  sel.value = cur;
  const owed = rd && opts.length > 1 && !cur;
  sel.style.borderColor = owed ? 'var(--amber)' : '';
  sel.title = owed ? 'Choose your size' : '';
}
window.renderSpeciesSizeField = renderSpeciesSizeField;
function renderSpeciesChoices() {
  renderSpeciesSizeField();
  const box = document.getElementById('ci-species-choices'); if (!box || !currentChar) return;
  const base = currentChar.race && typeof SRD_RACES !== 'undefined' ? SRD_RACES[lc_(currentChar.race)] : null;
  const m = base && base._mech;
  const sa = document.getElementById('ci-racial-spell-ability');
  if (sa) {
    if (base && base.spellAbilityFixed) { const ab = lc_(base.spellAbility); currentChar.racialSpellAbility = ab; sa.value = ab; sa.disabled = true; sa.title = 'Set by your species'; }
    else { sa.disabled = false; sa.title = ''; }
  }
  const defs = (m && m.choices) || [];
  if (!defs.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
  const lv = typeof getLevel === 'function' ? getLevel() : 1;
  const ch = currentChar.speciesChoices || {};
  const esc = v => String(v ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  box.style.display = '';
  box.innerHTML = defs.map(def => {
    const locked = (def.minLevel || 1) > lv;
    const other = def.notSameAs ? ch[def.notSameAs] : null;
    const opts = def.options.filter(o => o.v !== other || o.v === ch[def.id]);
    const owed = !locked && !ch[def.id];
    const sel = def.options.find(o => o.v === ch[def.id]);
    let pick = '';
    if (!locked && sel && sel.pickSpell && typeof SRD_SPELL_LIST !== 'undefined') {
      const ps = sel.pickSpell, pid = def.id + '_spell';
      const list = SRD_SPELL_LIST.filter(x => x.level === ps.level && (x.classes || []).map(lc_).includes(lc_(ps.cls))).sort((a, b) => a.name.localeCompare(b.name));
      pick = `<select class="info-input" data-spchoice="${esc(pid)}" style="width:100%;margin-top:6px${ch[pid] ? '' : ';border-color:var(--amber)'}">
        <option value="">- ${esc(ps.label || 'Choose a spell')} -</option>${list.map(x => `<option value="${esc(x.key)}"${ch[pid] === x.key ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
    }
    return `<div style="margin-bottom:10px"><label class="field-label">${esc(def.label)}${locked ? ` <span style="font-weight:400;text-transform:none;color:var(--text3)">(from level ${def.minLevel})</span>` : ''}${def.note ? ` <span style="font-weight:400;text-transform:none;color:var(--text3)">(${esc(def.note)})</span>` : ''}</label>
      <select class="info-input" data-spchoice="${esc(def.id)}" style="width:100%${owed ? ';border-color:var(--amber)' : ''}"${locked ? ' disabled' : ''}>
        <option value="">- Choose -</option>${opts.map(o => `<option value="${esc(o.v)}"${ch[def.id] === o.v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select>${pick}</div>`;
  }).join('');
  box.querySelectorAll('select[data-spchoice]').forEach(s => s.addEventListener('change', () => onSpeciesChoiceChange(s.dataset.spchoice, s.value)));
}
window.renderSpeciesChoices = renderSpeciesChoices;
function onSpeciesChoiceChange(id, v) {
  if (!currentChar) return;
  if (!currentChar.speciesChoices) currentChar.speciesChoices = {};
  const prevV = currentChar.speciesChoices[id];
  if (v) currentChar.speciesChoices[id] = v; else delete currentChar.speciesChoices[id];
  if (prevV !== v) delete currentChar.speciesChoices[id + '_spell'];   // a different option: its spell pick goes too
  if (!Object.keys(currentChar.speciesChoices).length) delete currentChar.speciesChoices;
  if (typeof _spOvRefresh === 'function') _spOvRefresh();
  ['renderClassFeatures', 'renderAttacksPanel', 'renderSpellStats'].forEach(n => { try { if (typeof window[n] === 'function') window[n](); } catch (e) {} });
  if (typeof debouncedSave === 'function') debouncedSave();
}
window.onSpeciesChoiceChange = onSpeciesChoiceChange;

// Info pop-up extras: Age / Alignment (flavour) and the file's sidebars
function speciesInfoExtrasHtml(race) {
  if (!race) return '';
  const esc = v => String(v ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  let h = '';
  if ((race.sizeOptions || []).length > 1) h += `<div style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3);margin:6px 0">You choose your size when you select this species: ${race.sizeOptions.join(' or ')}.</div>`;
  if ((race.flavour || []).length) {
    h += `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)"><div style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3);letter-spacing:calc(.5px*var(--track,1));text-transform:var(--caps,uppercase);margin-bottom:6px">About</div>`
      + race.flavour.map(f => `<div style="margin-bottom:6px;font-size:max(12px,var(--fmin,0px));line-height:1.5"><span style="font-weight:600;color:var(--text-hi)">${esc(f.name)}.</span> <span style="color:var(--text2);font-style:italic">${esc(f.text)}</span></div>`).join('') + '</div>';
  }
  (race.sidebars || []).forEach(sb => {
    h += `<div style="margin-top:10px;padding:8px 10px;border-radius:var(--radius);background:var(--bg3);border:1px solid var(--border)"><div style="font-weight:600;color:var(--text-hi);font-size:max(12px,var(--fmin,0px));margin-bottom:4px">${esc(sb.title)}</div>`
      + `<div style="color:var(--text2);font-size:max(12px,var(--fmin,0px));line-height:1.5">${esc(sb.text).replace(/\n/g, '<br>')}</div></div>`;
  });
  return h;
}
window.speciesInfoExtrasHtml = speciesInfoExtrasHtml;

// A feat-only slot (Custom Lineage): its decision is always "feat"
function _spFeatOnlyDec(id) {
  if (!currentChar) return {};
  if (!currentChar.featSlots) currentChar.featSlots = {};
  const d = currentChar.featSlots[id] || (currentChar.featSlots[id] = {});
  if (d.choice !== 'feat') d.choice = 'feat';
  return d;
}
window._spFeatOnlyDec = _spFeatOnlyDec;
