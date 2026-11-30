
// ═══════════════════════════════════════════════════════════
// BACKGROUNDS (step 33): "choose one" origin feats, "choose one kind of"
// tool proficiencies, and starting ammunition.
// ═══════════════════════════════════════════════════════════

// ── Origin feat choices ───────────────────────────────────────────
// A background's Feat line can be one feat ("Lucky"), "X or Y",
// "Sharp Eye or a Dark Gift feat of your choice", "A Dark Gift feat of your
// choice (Mist Walker is recommended)" or "Choose one Planar Pact feat".
// _bgFeatOpts returns null for a single feat, else the feat names to pick from
// (the recommended one first).
const _bgFeatOptsCache = {};
function _bgFeatOpts(raw) {
  if (!raw) return null;
  const s = String(raw);
  if (!/ or |of your choice|^choose one/i.test(s)) return null;
  if (_bgFeatOptsCache[s]) return _bgFeatOptsCache[s];
  const rec = (s.match(/\(([^)]+?) is recommended\)/i) || [])[1] || null;
  const all = Object.values(PHB_FEATS);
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
  return o.map(n => `<button class="tbtn" style="font-size:11px;padding:4px 10px" onclick="chooseDualOriginFeat('${slot.id}','${esc(n)}','${esc(slot.locked)}')"><span style="color:var(--gold)">${n}</span>${n === o._rec ? '<span style="font-size:9px;color:var(--text3);margin-left:4px">(recommended)</span>' : ''}</button>`).join('');
}
// A stored pick that isn't one of the options (left over from before) is cleared.
function _bgFeatSanitise() {
  if (!currentChar?.background) return;
  const bg = PHB_BACKGROUNDS[currentChar.background] || PHB_BACKGROUNDS[String(currentChar.background).toLowerCase()]
    || Object.values(PHB_BACKGROUNDS).find(b => b.name?.toLowerCase() === String(currentChar.background).toLowerCase());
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

// ── "Choose one kind of …" tool proficiencies ──────────────────────
function _bgToolCat(text) {
  const t = String(text || '').toLowerCase();
  if (/gaming set/.test(t)) return 'Gaming Sets';
  if (/musical instrument/.test(t)) return 'Musical Instruments';
  if (/artisan/.test(t)) return "Artisan's Tools";
  return null;
}
function _bgCurKey() {
  const k = currentChar?.background; if (!k) return null;
  if (PHB_BACKGROUNDS[k]) return k;
  if (PHB_BACKGROUNDS[String(k).toLowerCase()]) return String(k).toLowerCase();
  return Object.keys(PHB_BACKGROUNDS).find(x => PHB_BACKGROUNDS[x].name?.toLowerCase() === String(k).toLowerCase()) || k;
}
function _bgToolPicks() {
  const p = currentChar._bgToolPick;
  return (p && p.bgKey === _bgCurKey()) ? (p.picks || {}) : {};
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
    const pick = cat ? picks[p.text] : null;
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
      const g = PHB_GEAR.find(x => x.name === pick);
      if (g) { e.weight = g.weight || e.weight; e.desc = g.desc || e.desc; }
    }
  });
}
function _bgChooseTool(text, value) {
  if (!currentChar) return;
  const bgKey = _bgCurKey();
  const prevPick = (currentChar._bgToolPick?.bgKey === bgKey) ? currentChar._bgToolPick.picks?.[text] : null;
  if (!currentChar._bgToolPick || currentChar._bgToolPick.bgKey !== bgKey) currentChar._bgToolPick = { bgKey, picks: {} };
  // take back the previous pick
  if (prevPick) {
    const k = toolProfKey(prevPick);
    currentChar._bgToolProfs = (currentChar._bgToolProfs || []).filter(x => x !== k);
    if (!currentChar._manualToolProfs?.[k]) delete currentChar.toolProfs[k];
    currentChar._pendingToolChoices = (currentChar._pendingToolChoices || []).filter(p => p.text !== text);
    currentChar._pendingToolChoices.push({ text, _fromBg: true });
  }
  if (value) currentChar._bgToolPick.picks[text] = value; else delete currentChar._bgToolPick.picks[text];
  _bgApplyToolPicks();
  (currentChar.equipment || []).forEach(e => { if (e._bgGranted && e._bgOrigName && !_bgSameAsAbovePick(e._bgOrigName)) { e.name = e._bgOrigName; delete e._bgOrigName; } });
  try { renderToolLanguageProfsBlock(); } catch (e) {}
  try { if (typeof renderEquipList === 'function') renderEquipList(); } catch (e) {}
  try { const bg = PHB_BACKGROUNDS[bgKey]; if (bg) renderBackgroundInfo(bg); } catch (e) {}
  try { recalcAll(); } catch (e) {}
  debouncedSave();
}
window._bgChooseTool = _bgChooseTool;
// A <select> for one "choose one kind of" tool line (or plain text if it isn't one).
function _bgToolSelect(text) {
  const cat = _bgToolCat(text);
  if (!cat) return String(text);
  const opts = getToolProfCategories()[cat] || [];
  const cur = _bgToolPicks()[text] || '';
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  return `<span>${text}: <select class="choice-input" style="font-size:11px;padding:1px 4px;width:auto;max-width:100%;display:inline-block" onchange="_bgChooseTool('${esc(text)}',this.value)">`
    + `<option value="">- choose -</option>` + opts.map(o => `<option value="${o.replace(/"/g, '&quot;')}" ${o === cur ? 'selected' : ''}>${o}</option>`).join('') + `</select></span>`;
}
// Tools line of the Background panel.
function _bgToolsHtml(bg) {
  const mine = bg && PHB_BACKGROUNDS[_bgCurKey()] === bg;
  return (bg.tools || []).map(t => (mine && _bgToolCat(t) && !/same as above/i.test(t)) ? _bgToolSelect(t) : t).join(', ');
}
// Pending-choice line of the Tool Proficiencies box.
function _bgPendingToolHtml() {
  const pend = currentChar._pendingToolChoices || [];
  if (!pend.length) return '';
  const parts = pend.map(p => (p._fromBg && _bgToolCat(p.text)) ? _bgToolSelect(p.text) : p.text);
  return `<div style="color:var(--gold);padding:4px 0;font-family:var(--font-ui);font-size:10px">⚠ Pending choice: ${parts.join(', ')}</div>`;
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
      const g = PHB_GEAR.find(x => x.name === pick);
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
