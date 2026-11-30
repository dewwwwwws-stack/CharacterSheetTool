
// ═══════════════════════════════════════════════════════════════════════════
// Each entry names its feature (featureName), so the tracker shows the feature's
// own text. Counts and rests as the feature text says; nothing else changes.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  const ADD = {
    
  };
  for (const [key, list] of Object.entries(ADD)) {
    if (typeof SRD_SUBCLASSES !== 'undefined' && !SRD_SUBCLASSES[key]) continue;
    const arr = SUPPLEMENTAL_SUBCLASS_RESOURCES[key] || (SUPPLEMENTAL_SUBCLASS_RESOURCES[key] = []);
    for (const r of list) if (!arr.some(x => x.id === r.id || x.name === r.name)) arr.push(r);
  }
})();

// Dawn / Dusk: how many uses come back. A recovery note like "regains 1d6+4" is rolled (never more than were
// used); "regains all", or no number, gives everything back. Returns the new used count and a note for the message.
function _restRegain(def, used) {
  let note = def.recoveryNote;
  if (!note && Array.isArray(currentChar?.customResources)) note = (currentChar.customResources.find(r => r.id === def.id) || {}).recoveryNote;
  note = String(note || '');
  if (/regains?\s+all|starts with/i.test(note)) return { used: 0, note: '' };
  const m = note.match(/regains?\s+(\d+)\s*d\s*(\d+)(?:\s*([+-])\s*(\d+))?/i) || note.match(/regains?\s+(\d+)\b(?!\s*d)/i);
  if (!m) return { used: 0, note: '' };
  let n, txt;
  if (m.length > 3 && m[2]) {
    const cnt = parseInt(m[1]), sides = parseInt(m[2]); n = 0;
    for (let i = 0; i < cnt; i++) n += 1 + Math.floor(Math.random() * sides);
    if (m[3]) n += (m[3] === '-' ? -1 : 1) * parseInt(m[4]);
    txt = `${cnt}d${sides}${m[3] ? ' ' + m[3] + ' ' + m[4] : ''}`;
  } else { n = parseInt(m[1]); txt = String(n); }
  n = Math.max(0, n);
  const back = Math.min(used, n);
  return { used: used - back, note: ` (+${back}: ${txt} = ${n})` };
}
window._restRegain = _restRegain;
