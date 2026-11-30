
// ═══════════════════════════════════════════════════════════
// SPELLS (step 34): a character's saved copies of spell names follow the
// catalogue (names were made 1:1 with Spells.csv, e.g. "Wall Of Fire" -> "Wall of Fire").
// ═══════════════════════════════════════════════════════════
function _spMigrateNames(c) {
  if (!c || typeof PHB_SPELL_LIST === 'undefined') return 0;
  const byKey = {}; PHB_SPELL_LIST.forEach(s => { byKey[s.key] = s.name; });
  let n = 0;
  const fix = e => { if (e && typeof e === 'object' && e.key && byKey[e.key] && e.name && e.name !== byKey[e.key] && e.name.toLowerCase() === byKey[e.key].toLowerCase()) { e.name = byKey[e.key]; n++; } };
  ['known', 'prepared', 'spellbook'].forEach(k => { const a = c.spells?.[k]; if (Array.isArray(a)) a.forEach(fix); });
  (c.magicItems || []).forEach(mi => (mi.storedSpells || []).forEach(fix));
  return n;
}
