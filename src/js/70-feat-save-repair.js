// ── Repair: saving throw proficiencies left behind by a changed feat ──────
// Changing a feat slot used to keep the old feat's choices, so e.g. Resilient (Constitution) changed to Speedy
// kept Constitution save proficiency, recorded against Speedy. On load, a save proficiency stored on a feat that
// doesn't grant one is dropped, unless your first class, another feat or something else you recorded grants it.
function repairStaleFeatSaves() {
  if (!currentChar || !currentChar.featSlots) return [];
  const fixed = [];
  const slots = Object.entries(currentChar.featSlots);
  const grants = ab => {
    const first = (currentChar.classes || [])[0]; const cd = first && getClassData(first.class);
    if (cd && (cd.saves || []).includes(ab)) return true;
    return slots.some(([, d]) => d && d.choice === 'feat' && d.featDetail && d.featDetail.saveProf === ab && getFeatExtra(d.feat)?.type === 'save_prof');
  };
  slots.forEach(([id, d]) => {
    const sp = d && d.featDetail && d.featDetail.saveProf;
    if (!sp || getFeatExtra(d.feat)?.type === 'save_prof') return;
    delete d.featDetail.saveProf;
    if (currentChar.save_profs && currentChar.save_profs[sp] && !grants(sp) && !(currentChar._manualSaveProfs || {})[sp]) { delete currentChar.save_profs[sp]; fixed.push(`${sp.toUpperCase()} save (left over on ${d.feat})`); }
  });
  return fixed;
}
{ const _e = enterApp; enterApp = function () {
    try { const f = repairStaleFeatSaves(); if (f.length) { setTimeout(() => { try { recalcAll(); autoSave(); toast('Fixed: removed ' + f.join(', ') + '. That feat doesn\u2019t grant it.', 'ok'); } catch (e) {} }, 800); } } catch (e) { console.warn('[feat save repair]', e); }
    return _e.apply(this, arguments); };
  window.enterApp = enterApp; }
window.repairStaleFeatSaves = repairStaleFeatSaves;
