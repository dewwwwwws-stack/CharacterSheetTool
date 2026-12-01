
// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════
function _spMigrateNames(c) {
  if (!c || typeof SRD_SPELL_LIST === 'undefined') return 0;
  const byKey = {}; SRD_SPELL_LIST.forEach(s => { byKey[s.key] = s.name; });
  let n = 0;
  const fix = e => { if (e && typeof e === 'object' && e.key && byKey[e.key] && e.name && e.name !== byKey[e.key] && e.name.toLowerCase() === byKey[e.key].toLowerCase()) { e.name = byKey[e.key]; n++; } };
  ['known', 'prepared', 'spellbook'].forEach(k => { const a = c.spells?.[k]; if (Array.isArray(a)) a.forEach(fix); });
  (c.magicItems || []).forEach(mi => (mi.storedSpells || []).forEach(fix));
  return n;
}
