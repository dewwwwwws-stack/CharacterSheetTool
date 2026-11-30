
// ═══════════════════════════════════════════════════════════════════════════
// REST & USES AUDIT (step 51): limited-use subclass features that had no tracker.
// Each entry names its feature (featureName), so the tracker shows the feature's
// own text. Counts and rests as the feature text says; nothing else changes.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  const ADD = {
    'wizard/illusionist': [
      { id: 'sc_illus_phantasmal_free', name: 'Phantasmal Creatures (each spell once)', featureName: 'Phantasmal Creatures', _max: 2, recovery: 'long rest', minLevel: 6 },
    ],
    'sorcerer/ancestral': [
      { id: 'sc_ancestral_disruption_free', name: 'Superior Spell Disruption (each spell once)', featureName: 'Superior Spell Disruption', _max: 2, recovery: 'long rest', minLevel: 6 },
    ],
    'sorcerer/defiled sorcery': [
      { id: 'sc_defiled_life_steal', name: 'Life Steal', featureName: 'Defile and Empower', _max: 1, recovery: 'long rest', minLevel: 3,
        recoveryNote: 'or expend 3 Sorcery Points to restore it' },
    ],
    'bard/college of spirits': [
      { id: 'sc_spirits_guardians_free', name: 'Spirit Guardians without a slot', featureName: 'Empowered Channeling', _max: 1, recovery: 'long rest', minLevel: 6 },
      { id: 'sc_spirits_worldly_guard', name: 'Spirit Guardians: Half Cover', featureName: 'Empowered Channeling', _max: 1, recovery: 'short rest', minLevel: 6 },
    ],
    'artificer/reanimator': [
      { id: 'sc_reanim_companion', name: 'Reanimated Companion', featureName: 'Reanimated Companion', _max: 1, recovery: 'long rest', minLevel: 3,
        recoveryNote: 'or expend a spell slot to create one' },
    ],
    'rogue/house agent': [
      { id: 'sc_house_insignia', name: 'Insignia Spells (each spell once)', featureName: 'House Insignia', type: 'formula', maxFormula: 'level<5?1:level<9?2:3', recovery: 'long rest', minLevel: 3 },
    ],
    'wizard/imaskarcanist': [
      { id: 'sc_imaskar_lore', name: 'Imaskarcana Lore (attune)', featureName: 'Secrets of Deep Imaskar', _max: 1, recovery: 'long rest', minLevel: 10 },
      { id: 'sc_imaskar_glyph', name: 'Imaskar Seals (Glyph of Warding)', featureName: 'Secrets of Deep Imaskar', _max: 1, recovery: 'long rest', minLevel: 10 },
      { id: 'sc_imaskar_doom', name: 'Doom of Unlight', featureName: 'Doom of Unlight', _max: 1, recovery: 'long rest', minLevel: 14,
        recoveryNote: 'or expend a level 6+ spell slot' },
    ],
    'sorcerer/lunar sorcery': [
      { id: 'sc_lunar_phenomenon', name: 'Lunar Phenomenon (each benefit once)', featureName: 'Lunar Phenomenon', _max: 3, recovery: 'long rest', minLevel: 18,
        recoveryNote: 'or spend 5 Sorcery Points to use one again' },
    ],
    'warlock/the hexblade': [
      { id: 'sc_hex_explosive', name: 'Explosive Hex', featureName: 'Masterful Hex', _max: 1, recovery: 'long rest', minLevel: 14,
        recoveryNote: 'or expend a Pact Magic slot to restore it' },
    ],
    // Dread Incarnate (Cutthroat): regain one expended use of Bloodthirst on a Short Rest from Rogue level 17
    'rogue/scion of the three': [
      { id: 'scfeat_rogue_scion_of_the_three_bloodthirst', name: 'Bloodthirst', featureName: 'Bloodthirst', type: 'formula', maxFormula: 'Math.max(1,int_mod)',
        recovery: 'long rest', srFrom: { cls: 'rogue', one: 17 }, minLevel: 3 },
    ],
  };
  for (const [key, list] of Object.entries(ADD)) {
    if (typeof PHB_SUBCLASSES !== 'undefined' && !PHB_SUBCLASSES[key]) continue;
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
