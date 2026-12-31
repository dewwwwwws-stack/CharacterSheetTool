// ═══════════════════════════════════════════════════════════
// tool proficiencies, and starting ammunition.
// ═══════════════════════════════════════════════════════════

// ── Origin feat choices ───────────────────────────────────────────
// A background's Feat line can be one feat ("Lucky"), "X or Y",
// _bgFeatOpts returns null for a single feat, else the feat names to pick from
// (the recommended one first).
const _bgFeatOptsCache = {};
function _bgFeatOpts(raw) {
  if (!raw) return null;
  const s = String(raw);
  if (!/ or |of your choice|^choose one/i.test(s)) return null;
  if (_bgFeatOptsCache[s]) return _bgFeatOptsCache[s];
  const rec = (s.match(/\(([^)]+?) is recommended\)/i) || [])[1] || null;
  const all = Object.values(SRD_FEATS);
  const out = [];
  const add = n => { if (n && !out.includes(n)) out.push(n); };
  s.replace(/\([^)]*recommended\)/i, '').replace(/^choose one\s+/i, '').split(/\s+or\s+/i).forEach(p => {
    p = p.trim();
    if (/dark gift feat/i.test(p)) all.filter(f => f.type === 'dark gift').map(f => f.name).sort().forEach(add);
    else if (/planar pact feat/i.test(p)) all.filter(f => /planar pact/i.test(f.prereq || '')).map(f => f.name).sort().forEach(add);
    else { const f = findFeatCatalogEntry(p); add(f ? f.name : p); }
  });
  if (rec) { const f = findFeatCatalogEntry(rec); const rn = f ? f.name : rec; const i = out.indexOf(rn); if (i > 0) { out.splice(i, 1); out.unshift(rn); } }
  out._rec = rec ? (findFeatCatalogEntry(rec)?.name || rec) : null;
  return (_bgFeatOptsCache[s] = out);
}
function _bgFeatIsChoice(raw) { return !!_bgFeatOpts(raw); }
// The feat the character actually has from its background: the feat itself,
// or the one picked for a choice (null while not picked yet).
function _bgFeatResolved(raw) {
  const o = _bgFeatOpts(raw);
  if (!o) return raw || null;
  const c = currentChar?.featSlots?.origin_bg?.feat;
  return c && o.includes(c) ? c : null;
}
// The choice buttons, shared by the Feats tab and Quick Start.
function _bgFeatChoiceButtons(slot) {
  const o = _bgFeatOpts(slot.locked) || [];
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return o.map(n => `<button class="tbtn" style="font-size:max(11px,var(--fmin,0px));padding:4px 10px" onclick="chooseDualOriginFeat('${slot.id}','${esc(n)}','${esc(slot.locked)}')"><span style="color:var(--gold)">${n}</span>${n === o._rec ? '<span style="font-size:max(9px,var(--fmin,0px));color:var(--text3);margin-left:4px">(recommended)</span>' : ''}</button>`).join('');
}
// A stored pick that isn't one of the options (left over from before) is cleared.
function _bgFeatSanitise() {
  if (!currentChar?.background) return;
  const bg = SRD_BACKGROUNDS[currentChar.background] || SRD_BACKGROUNDS[String(currentChar.background).toLowerCase()]
    || _bgByName(String(currentChar.background));
  const o = _bgFeatOpts(bg?.originFeat || bg?.feat);
  const d = currentChar.featSlots?.origin_bg;
  if (o && d?.feat && !o.includes(d.feat)) { delete d.feat; delete d.featDetail; delete d.choice; }
}
(function () {
  const _orig = getFeatSlots;
  getFeatSlots = function () { try { _bgFeatSanitise(); } catch (e) {} return _orig.apply(this, arguments); };
  window.getFeatSlots = getFeatSlots;
  const _info = window.openFeatInfoModal;
  if (typeof _info === 'function') {
    openFeatInfoModal = function (name) {
      const o = _bgFeatOpts(name);
      if (o && !findFeatCatalogEntry(name)) { toast('Pick this feat on the Feats tab: ' + o.join(', '), 'info'); return; }
      return _info.apply(this, arguments);
    };
    window.openFeatInfoModal = openFeatInfoModal;
  }
})();

function _bgToolCat(text) {
  const t = String(text || '').toLowerCase();
  if (/gaming set/.test(t)) return 'Gaming Sets';
  if (/musical instrument/.test(t)) return 'Musical Instruments';
  if (/artisan/.test(t)) return "Artisan's Tools";
  return null;
}
function _bgCurKey() {
  const k = currentChar?.background; if (!k) return null;
  if (SRD_BACKGROUNDS[k]) return k;
  if (SRD_BACKGROUNDS[String(k).toLowerCase()]) return String(k).toLowerCase();
  const hit = _bgByName(k);      // never the leftover custom background of the same name while the book's is loading
  return Object.keys(SRD_BACKGROUNDS).find(x => SRD_BACKGROUNDS[x] === hit) || k;
}
// A background is sometimes held by its key and sometimes by its name ("house_agent", "House Agent"; "custom" and the name the player gave it).
function _bgSameKey(a, b) {
  const own = String(currentChar?.customBackground?.name || '').trim().toLowerCase();
  const r = x => { const t = String(x || '').trim().toLowerCase(); return t === 'custom' || (own && t === own) ? 'custom' : t.replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); };
  return !!a && !!b && r(a) === r(b);
}
function _bgToolPicks() {
  const p = currentChar._bgToolPick;
  return (p && _bgSameKey(p.bgKey, _bgCurKey())) ? (p.picks || {}) : {};
}
// A tool of this kind the player already picked for the background somewhere else, if there is one.
function _bgToolElsewhere(cat, used) {
  const c = currentChar, all = getToolProfCategories()[cat] || [], T = c._toolChoices || {};
  const inSetup = (T.bg || []).find(t => all.includes(t) && !used.includes(t)); if (inSetup) return inSetup;
  const other = new Set([...(c._clsToolProfs || []), ...(c._raceToolProfs || []), ...Object.entries(T).filter(([k]) => k !== 'bg').flatMap(([, v]) => (v || []).map(toolProfKey))]);
  return all.find(t => { const k = toolProfKey(t); return !used.includes(t) && c.toolProfs?.[k] && c._manualToolProfs?.[k] && !other.has(k); }) || null;
}
// Turns pending background tool choices that have a pick into real proficiencies.
function _bgApplyToolPicks() {
  if (!currentChar) return;
  const picks = _bgToolPicks();
  currentChar._pendingToolChoices = currentChar._pendingToolChoices || [];
  currentChar._bgToolProfs = currentChar._bgToolProfs || [];
  currentChar._manualToolProfs = currentChar._manualToolProfs || {};
  currentChar.toolProfs = currentChar.toolProfs || {};
  const keep = [];
  currentChar._pendingToolChoices.forEach(p => {
    const cat = p._fromBg ? _bgToolCat(p.text) : null;
    let pick = cat ? picks[p.text] : null;
    if (cat && !pick) {      // chosen another way: in Skill Setup, or ticked by hand in the list
      pick = _bgToolElsewhere(cat, Object.values(picks));
      if (pick) { const k = _bgCurKey(); if (!currentChar._bgToolPick || !_bgSameKey(currentChar._bgToolPick.bgKey, k)) currentChar._bgToolPick = { bgKey: k, picks: {} }; (currentChar._bgToolPick.picks = currentChar._bgToolPick.picks || {})[p.text] = pick; picks[p.text] = pick; }
    }
    if (pick && (getToolProfCategories()[cat] || []).includes(pick)) {
      const key = toolProfKey(pick);
      if (!currentChar._bgToolProfs.includes(key)) currentChar._bgToolProfs.push(key);
      if (!currentChar._manualToolProfs[key]) currentChar.toolProfs[key] = true;
    } else keep.push(p);
  });
  currentChar._pendingToolChoices = keep;
  _bgRenameSameAsAbove();
}
// The tool chosen for a background's "(same as above)" equipment item.
function _bgSameAsAbovePick(itemName) {
  const m = String(itemName).match(/^(.*?)\s*\(same as above\)\s*$/i);
  if (!m) return null;
  const cat = _bgToolCat(m[1]); if (!cat) return null;
  const picks = _bgToolPicks();
  const t = Object.keys(picks).find(x => _bgToolCat(x) === cat);
  return t ? picks[t] : null;
}
// Granted "Gaming Set (same as above)" rows take the chosen tool's name.
function _bgRenameSameAsAbove() {
  (currentChar.equipment || []).forEach(e => {
    if (!e._bgGranted) return;
    const base = e._bgOrigName || e.name;
    const pick = _bgSameAsAbovePick(base);
    if (pick && e.name !== pick) {
      e._bgOrigName = base; e.name = pick;
      const g = SRD_GEAR.find(x => x.name === pick);
      if (g) { e.weight = g.weight || e.weight; e.desc = g.desc || e.desc; }
    }
  });
}
function _bgChooseTool(text, value) {
  if (!currentChar) return;
  const bgKey = _bgCurKey();
  const prevPick = _bgSameKey(currentChar._bgToolPick?.bgKey, bgKey) ? currentChar._bgToolPick.picks?.[text] : null;
  if (!currentChar._bgToolPick || !_bgSameKey(currentChar._bgToolPick.bgKey, bgKey)) currentChar._bgToolPick = { bgKey, picks: {} };
  // take back the previous pick
  if (prevPick) {
    const k = toolProfKey(prevPick);
    currentChar._bgToolProfs = (currentChar._bgToolProfs || []).filter(x => x !== k);
    if (!currentChar._manualToolProfs?.[k]) delete currentChar.toolProfs[k];
    currentChar._pendingToolChoices = (currentChar._pendingToolChoices || []).filter(p => p.text !== text);
    currentChar._pendingToolChoices.push({ text, _fromBg: true });
  }
  if (value && currentChar._manualToolProfs) delete currentChar._manualToolProfs[toolProfKey(value)];   // picked on purpose: an earlier untick no longer counts
  if (value) currentChar._bgToolPick.picks[text] = value; else delete currentChar._bgToolPick.picks[text];
  _bgApplyToolPicks();
  (currentChar.equipment || []).forEach(e => { if (e._bgGranted && e._bgOrigName && !_bgSameAsAbovePick(e._bgOrigName)) { e.name = e._bgOrigName; delete e._bgOrigName; } });
  try { renderToolLanguageProfsBlock(); } catch (e) {}
  try { if (typeof renderEquipList === 'function') renderEquipList(); } catch (e) {}
  try { const bg = SRD_BACKGROUNDS[bgKey]; if (bg) renderBackgroundInfo(bg); } catch (e) {}
  try { recalcAll(); } catch (e) {}
  debouncedSave();
}
window._bgChooseTool = _bgChooseTool;
// Ticking a tool in the list can be the background's choice; unticking the chosen one asks again.
{ const _t = toggleToolProf; toggleToolProf = function (name) {
    const r = _t.apply(this, arguments), c = currentChar; if (!c) return r;
    try {
      const P = _bgToolPicks(), text = Object.keys(P).find(t => P[t] === name), had = JSON.stringify(c._pendingToolChoices || []);
      if (text && !c.toolProfs[toolProfKey(name)]) { delete c._bgToolPick.picks[text]; if (c._toolChoices && c._toolChoices.bg) c._toolChoices.bg = c._toolChoices.bg.filter(t => t !== name); c._bgToolProfs = (c._bgToolProfs || []).filter(k => k !== toolProfKey(name)); (c._pendingToolChoices = c._pendingToolChoices || []).push({ text, _fromBg: true }); }
      _bgApplyToolPicks(); if (JSON.stringify(c._pendingToolChoices) !== had) renderToolLanguageProfsBlock();
    } catch (e) { console.warn('[background tools]', e); }
    return r; }; window.toggleToolProf = toggleToolProf; }
function _bgToolSelect(text) {
  const cat = _bgToolCat(text);
  if (!cat) return String(text);
  const opts = getToolProfCategories()[cat] || [];
  const cur = _bgToolPicks()[text] || '';
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  return `<span>${text}: <select class="choice-input" style="font-size:max(11px,var(--fmin,0px));padding:1px 4px;width:auto;max-width:100%;display:inline-block" onchange="_bgChooseTool('${esc(text)}',this.value)">`
    + `<option value="">- choose -</option>` + opts.map(o => `<option value="${o.replace(/"/g, '&quot;')}" ${o === cur ? 'selected' : ''}>${o}</option>`).join('') + `</select></span>`;
}
// Tools line of the Background panel.
function _bgToolsHtml(bg) {
  const mine = bg && SRD_BACKGROUNDS[_bgCurKey()] === bg;
  return (bg.tools || []).map(t => (mine && _bgToolCat(t) && !/same as above/i.test(t)) ? _bgToolSelect(t) : t).join(', ');
}
// Pending-choice line of the Tool Proficiencies box.
function _bgPendingToolHtml() {
  const pend = currentChar._pendingToolChoices || [];
  if (!pend.length) return '';
  const parts = pend.map(p => (p._fromBg && _bgToolCat(p.text)) ? _bgToolSelect(p.text) : p.text);
  return `<div style="color:var(--gold);padding:4px 0;font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px))">⚠ Pending choice: ${parts.join(', ')}</div>`;
}
(function () {
  const _orig = applyBackgroundDefaults;
  applyBackgroundDefaults = function () {
    const r = _orig.apply(this, arguments);
    try { _bgApplyToolPicks(); renderToolLanguageProfsBlock(); } catch (e) {}
    return r;
  };
  window.applyBackgroundDefaults = applyBackgroundDefaults;
})();

// ── Starting ammunition (20 Arrows, 20 Bolts, …) goes to the Ammunition tracker ──
function _startAmmoKey(name) {
  const n = String(name || '').trim().toLowerCase();
  for (const [k, v] of Object.entries(AMMO_TYPES)) {
    const l = v.label.toLowerCase();
    if (n === l || n + 's' === l || n === l.replace(/s$/, '') || (k === 'bullets' && /^sling bullets?$/.test(n))) return k;
  }
  return null;
}
(function () {
  const _push = _pushResolvedStartingEquipment;
  _pushResolvedStartingEquipment = function (cleanName, qty, match, flagKey) {
    const ak = !match ? _startAmmoKey(cleanName) : null;
    if (ak) {
      currentChar.ammo = currentChar.ammo || {};
      currentChar.ammo[ak] = (currentChar.ammo[ak] || 0) + (qty || 0);
      currentChar._startAmmo = currentChar._startAmmo || {};
      const t = (currentChar._startAmmo[flagKey] = currentChar._startAmmo[flagKey] || {});
      t[ak] = (t[ak] || 0) + (qty || 0);
      try { renderAttacksPanel(); } catch (e) {}
      return;
    }
    const pick = (flagKey === '_bgGranted') ? _bgSameAsAbovePick(cleanName) : null;
    if (pick) {
      const g = SRD_GEAR.find(x => x.name === pick);
      _push(pick, qty, g ? { type: 'gear', key: g.key || null, weight: g.weight || '', desc: g.desc || '' } : match, flagKey);
      const e = (currentChar.equipment || [])[currentChar.equipment.length - 1];
      if (e && e.name === pick) e._bgOrigName = cleanName;
      return;
    }
    return _push.apply(this, arguments);
  };
  const _rm = _removeResolvedStartingEquipment;
  _removeResolvedStartingEquipment = function (cleanName, qty, flagKey) {
    const ak = _startAmmoKey(cleanName);
    const t = currentChar._startAmmo?.[flagKey];
    if (ak && t && t[ak]) {
      const n = Math.min(t[ak], qty || 0);
      currentChar.ammo[ak] = Math.max(0, (currentChar.ammo?.[ak] || 0) - n);
      t[ak] -= n; if (!t[ak]) delete t[ak];
      return;
    }
    const i = (currentChar.equipment || []).findIndex(e => e[flagKey] && e._bgOrigName === cleanName && e.qty === qty);
    if (i !== -1) { currentChar.equipment.splice(i, 1); return; }
    return _rm.apply(this, arguments);
  };
})();
