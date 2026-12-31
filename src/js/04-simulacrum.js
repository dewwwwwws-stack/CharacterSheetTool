// ═══════════════════════════════════════════════════════════════════════
// SIMULACRUM (2024 rules)
// Casting the spell makes a frozen copy of the caster or another PC as its
// own character file, controlled by the caster:
//   - Construct, half the original's Hit Point maximum, can't cast Simulacrum
//   - it has no equipment (no items, armour, coins, gems, ammo - nothing carried)
//   - can't gain levels, can't take Short or Long Rests (spent slots and
//     uses stay spent)
//   - HP only restored by the caster repairing it: 100 GP per HP
//   - casting the spell again destroys the previous simulacrum
//   - casting it expends a 7th-level or higher spell slot; the 1,500 GP
//     ruby dust is NOT deducted automatically (players track components)
// The copy is marked with c._simulacrum = { sourceId, sourceName, casterId,
// casterName, createdAt, originalHpMax }; the caster records its id in
// c._simulacrumId.
// ═══════════════════════════════════════════════════════════════════════
const SIM_REPAIR_GP_PER_HP = 100;
const SIM_SPELL_LEVEL = 7;
let _simCache = {};          // id -> { content, sha, at }

function isSimulacrum(c = currentChar) { return !!(c && c._simulacrum && !c._simulacrum.destroyedAt); }
window.isSimulacrum = isSimulacrum;

function charKnowsSimulacrum(c = currentChar) {
  const sp = c?.spells || {};
  const has = arr => (arr || []).some(x => (typeof x === 'string' ? x : x?.key) === 'simulacrum');
  // For the open character, go by what the Spells tab actually shows. The
  // raw prepared / known lists can hold a leftover entry for a spell that
  // used to make the Create button appear for a character without the spell.
  if (c === currentChar && typeof buildKnownSpellRows === 'function') {
    try {
      const shown = buildKnownSpellRows().some(r => r.key === 'simulacrum'
        && r.pipType !== '' && r.pipType !== 'locked-level' && r.pipType !== 'subclass-locked');
      return shown;
    } catch (e) { /* fall through to the stored lists */ }
  }
  return has(sp.known) || has(sp.prepared) || has(sp.spellbook);
}

// Coins are saved from the sheet's coin boxes, so change both
function _simSpendGold(amount) {
  currentChar.currency = currentChar.currency || {};
  currentChar.currency.gp = (currentChar.currency.gp || 0) - amount;
  const el = document.getElementById('cur-gp'); if (el) el.value = currentChar.currency.gp;
  try { if (typeof updateHoldingsSummary === 'function') updateHoldingsSummary(); } catch (e) {}
}

// Spell slots of 7th level or higher that are still available
function _simAvailableSlots(c = currentChar) {
  const ss = typeof computeSpellSlotsForChar === 'function' ? computeSpellSlotsForChar(c) : { levels: [] };
  return (ss.levels || []).filter(l => l.level >= SIM_SPELL_LEVEL && (l.max - (l.used || 0)) > 0)
    .map(l => ({ level: l.level, left: l.max - (l.used || 0), max: l.max }));
}
function _simExpendSlot(level) {
  const ss = computeSpellSlotsForChar(currentChar);
  const l = (ss.levels || []).find(x => x.level === level);
  if (!l || l.max - (l.used || 0) <= 0) throw new Error(`no ${level}th-level slot left`);
  currentChar.spell_slots_used = currentChar.spell_slots_used || {};
  for (let i = 0; i < l.max; i++) {
    const key = `slot_${level}_${i}`;
    if (!currentChar.spell_slots_used[key]) { currentChar.spell_slots_used[key] = true; break; }
  }
  try { if (typeof renderSpellSlots === 'function') renderSpellSlots(); } catch (e) {}
}

function _simBlocked(what) {
  if (!isSimulacrum()) return false;
  toast(`A simulacrum can't ${what}.`, 'warn');
  return true;
}

// ── building the copy ──────────────────────────────────────────────────
function buildSimulacrumFrom(source, caster) {
  const s = JSON.parse(JSON.stringify(source));
  const self = source.id === caster.id;
  const slug = String(source.charName || 'sim').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'sim';
  s.id = `sim_${slug}_${Date.now()}`;
  s.charName = `${source.charName || 'Unnamed'} (Simulacrum)`;
  s.name = s.charName;
  s.playerName = caster.playerName || '';
  s.pinHash = caster.pinHash || Store.pinFor(`${caster.id}.json`);   // the caster controls it
  s.createdAt = new Date().toISOString();
  s._simulacrum = { sourceId: source.id, sourceName: source.charName || '', casterId: caster.id, casterName: caster.charName || '',
    createdAt: s.createdAt, originalHpMax: source.hp_max || 0 };
  delete s._simulacrumId;
  delete s.hideFromSelector;

  // equipment doesn't copy over
  s.equipment = []; s.magicItems = []; s.magic_items = []; s.valuables = []; s.armorOwned = [];
  s.currency = { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };
  s.ammo = {}; s.ammoCustom = {}; s.ammoBonus = {}; s.mountsVehicles = [];
  s.weapons = (s.weapons || []).filter(w => w.naturalWeapon || w.weaponKey === 'unarmed_strike');
  s.shield = false; s.ac_bonus = 0;
  if (s.ac_armor_key) s.ac_armor_key = null;
  if (['light', 'medium', 'heavy'].includes(s.ac_method)) s.ac_method = 'base';
  s.customResources = (s.customResources || []).filter(r => !r._fromMagicItem);
  Object.keys(s.resources || {}).forEach(k => { if (/^gr_mi_/.test(k)) delete s.resources[k]; });
  s._activeEffects = {};
  // undo everything items were granting (same bookkeeping the sheet keeps)
  (s._magicItemGrantedSkills || []).forEach(k => { if (s.skill_profs) delete s.skill_profs[k]; });
  (s._magicItemGrantedExpertise || []).forEach(k => { if (s.skill_expert) delete s.skill_expert[k]; });
  (s._magicItemGrantedTools || []).forEach(k => { if (s.toolProfs) delete s.toolProfs[k]; });
  (s._magicItemGrantedLanguages || []).forEach(k => { if (s.languageProfs) delete s.languageProfs[k]; });
  s._magicItemGrantedSkills = []; s._magicItemGrantedExpertise = []; s._magicItemGrantedTools = []; s._magicItemGrantedLanguages = [];
  const otherRes = new Set([...(s._autoGrantedSubclassResistances || []), ...(s._autoGrantedFeatResistances || []), ...(s._autoGrantedResistances || [])]);
  [...(s._autoGrantedItemResistances || []), ...(s._autoGrantedItemVulnerabilities || [])].forEach(t => {
    if (!otherRes.has(t) && s.damageStates) delete s.damageStates[t];
    if (s._resistanceSources?.[t]) delete s._resistanceSources[t].item;
  });
  s._autoGrantedItemResistances = []; s._autoGrantedItemVulnerabilities = [];

  // can't cast Simulacrum
  const noSim = arr => (arr || []).filter(x => (typeof x === 'string' ? x : x?.key) !== 'simulacrum');
  if (s.spells) {
    s.spells.known = noSim(s.spells.known); s.spells.prepared = noSim(s.spells.prepared); s.spells.spellbook = [];
    Object.keys(s.spells.featSpells || {}).forEach(k => { s.spells.featSpells[k] = noSim(s.spells.featSpells[k]); });
  }

  // half the Hit Point maximum, fixed (no auto-recalculation)
  s.hp_method = 'manual';
  s.hpMaxAdjust = 0;
  s.hp_max = Math.max(1, Math.floor((source.hp_max || 1) / 2));
  s.hp_current = s.hp_max; s.hp_temp = 0;

  // a fresh creature: nothing spent yet, no ongoing effects
  Object.keys(s.resources || {}).forEach(k => { s.resources[k] = 0; });
  s.spell_slots_used = {}; s.hd_used = 0;
  Object.keys(s.hd_used_by_class || {}).forEach(k => { s.hd_used_by_class[k] = 0; });
  s.death_saves = { successes: 0, failures: 0 }; s.deathSaves = { successes: 0, failures: 0 };
  s.conditions = []; s.conditionStates = {}; s.customConditions = []; s.exhaustion = 0;
  s._activeSummons = []; s._summonForm = {}; s._summonSlotLv = {}; s._summonHP = {}; s._activeSummonSpell = null;
  s._companionHP = {}; s._companionTempHP = {};
  s._wsUsesUsed = 0;
  ['_shape', '_shapeOthers', '_titanForm', '_titanHide', '_starryForm', '_starryFormAutoResistances', '_mutableForm', '_antimagicActive', 'aePoison'].forEach(k => delete s[k]);   // not in a form, no running effect
  // creatures the original animated or summoned stay the original's: the copy starts with no horde of its own
  delete s.horde;

  // another player's private writing never goes into a copy
  if (!self) { delete s.notes_bg; delete s.secrets; if (s.backstoryPrivate) delete s.backstory; }
  return s;
}

// ── creature simulacra (beasts, NPCs) ──────────────────────────────────
// Anything that isn't a player character is a stat block, kept on the
// controller's own sheet as c._simulacrumCreature:
//   { kind:'beast'|'npc', name, size, type, alignment, cr, ac, hpMax, hpCur,
//     originalHp, speed, scores{str..cha}, senses, languages,
//     createdAt, addedByDM }
function simCreatureFromBeast(b) {
  const sc = b.scores || [10, 10, 10, 10, 10, 10], m = x => Math.floor((x - 10) / 2), pb = b.proficiencyBonus || 2;
  return {
    kind: 'beast', name: b.name, size: b.size, type: 'Construct (simulacrum of a Beast)', alignment: 'Unaligned', cr: b.cr,
    ac: b.ac, originalHp: b.hp, speed: b.speed,
    scores: { str: sc[0], dex: sc[1], con: sc[2], int: sc[3], wis: sc[4], cha: sc[5] },
    senses: b.senses || '', languages: '',
    skills: Object.entries(b.skills || {}).map(([k, v]) => `${k.replace(/_/g, ' ').replace(/^./, ch => ch.toUpperCase())} +${v}`).join(', '),
    attacks: (b.attacks || []).map(a => {
      const mod = a.ability === 2 ? m(sc[1]) : m(sc[0]);
      const dice = String(a.dmg || '').replace(/\s+[A-Za-z]+$/, '');
      return { name: a.name, atkBonus: a.hit ?? mod + pb, dmg: /d/.test(dice) && mod ? `${dice}${mod > 0 ? '+' : ''}${mod}` : dice, dmgType: a.dmgType || '', range: a.range || '', notes: a.desc || '' };
    }),
    traits: [...(b.traits || []), ...(b.actions || [])].map(x => typeof x === 'string' ? x : `${x.name || ''}${x.desc ? ': ' + x.desc : ''}`),
  };
}

function _simRetireCreature(c) { if (c._simulacrumCreature) delete c._simulacrumCreature; }
async function _simRetireFile(c, reason) {
  if (!c._simulacrumId) return;
  try {
    const { content: old, sha } = await Store.getFile(`${c._simulacrumId}.json`);
    old._simulacrum = { ...(old._simulacrum || {}), destroyedAt: new Date().toISOString(), destroyedReason: reason };
    old.hideFromSelector = true;
    await Store.putFile(`${c._simulacrumId}.json`, old, sha);
  } catch (e) { console.warn('[simulacrum] could not retire previous copy', e); }
  delete c._simulacrumId;
}

async function createCreatureSimulacrum(creature, slotLevel) {
  const c = currentChar;
  if (slotLevel && !_simAvailableSlots(c).some(s => s.level === slotLevel)) throw new Error('that spell slot is no longer available');
  const hpMax = Math.max(1, Math.floor((parseInt(creature.originalHp, 10) || 1) / 2));
  await _simRetireFile(c, 'Simulacrum cast again');
  c._simulacrumCreature = { ...creature, hpMax, hpCur: hpMax, createdAt: new Date().toISOString(), addedByDM: !!isDM };
  if (slotLevel) _simExpendSlot(slotLevel);
  await saveChar();
  toast(`Simulacrum of ${creature.name} added`, 'ok');
  renderSimulacrumPanel();
}

async function removeSimulacrum() {
  const c = currentChar; if (!c) return;
  const name = c._simulacrumCreature?.name || 'this simulacrum';
  if (!confirm(`Remove ${name}? A copied character's sheet is kept on file (hidden) for the DM.`)) return;
  _simRetireCreature(c);
  await _simRetireFile(c, 'Removed');
  await saveChar(); _simCache = {};
  toast('Simulacrum removed', 'ok'); renderSimulacrumPanel(); applySimulacrumMode();
}
window.removeSimulacrum = removeSimulacrum;

function setSimCreatureHP(v) {
  const s = currentChar?._simulacrumCreature; if (!s) return;
  const n = Math.max(0, Math.min(s.hpMax, parseInt(v, 10) || 0));
  if (n > s.hpCur && !isDM) { toast('A simulacrum only regains HP through repair', 'warn'); renderSimulacrumPanel(); return; }
  s.hpCur = n; debouncedSave(); renderSimulacrumPanel();
}
window.setSimCreatureHP = setSimCreatureHP;

// other characters that can be copied: loaded after the window is up, so it opens without waiting
async function _simOthers(ok) {
  try {
    const files = (await Store.listFiles()).filter(f => !f.name.startsWith('_') && f.name.endsWith('.json'));
    return (await Promise.all(files.map(async f => {
      const id = f.name.replace('.json', ''); if (id === currentChar?.id) return null;
      try { const { content } = await Store.getFile(f.name); return content._simulacrum || !ok(content) ? null : { id, name: content.charName || id, camp: content._campaign || '' }; } catch (e) { return null; }
    }))).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  } catch (e) { console.warn('[simulacrum] could not list characters', e); return []; }
}
// ── creating ───────────────────────────────────────────────────────────
async function openCreateSimulacrum() {
  if (!currentChar || isSimulacrum()) return;
  if (isDM) return openDMSimulacrum();
  const caster = currentChar, party = caster._campaign || null;   // only characters in the caster's party can be copied
  const slots = _simAvailableSlots(caster);
  const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const existing = caster._simulacrumId || caster._simulacrumCreature;
  const ov = document.createElement('div');
  ov.id = 'sim-create-overlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML = `<div style="background:var(--bg2,#1d1a26);border:1px solid var(--border,#444);border-radius:10px;max-width:440px;width:100%;padding:18px;color:var(--text,#ddd);font-family:var(--font-ui,sans-serif);font-size:max(12px,var(--fmin,0px))">
    <div style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1));font-size:max(13px,var(--fmin,0px));margin-bottom:10px">CREATE SIMULACRUM</div>
    <div style="color:var(--text3);margin-bottom:10px;line-height:1.5">A copy with half the HP maximum. It has no equipment, not even a spellbook. It can't rest or level up.</div>
    <label style="display:block;margin-bottom:4px">Who is being copied?</label>
    <select id="sim-target" class="info-input" style="width:100%;margin-bottom:10px">
      <option value="${caster.id}">Yourself (${caster.charName || ''})</option>
    </select>
    <div id="sim-party" style="color:var(--text3);margin:-4px 0 10px">${party ? 'Looking for your party\u2026' : 'Join a party to copy someone else.'}</div>
    <label style="display:block;margin-bottom:4px">Spell slot</label>
    ${slots.length
      ? `<select id="sim-slot" class="info-input" style="width:100%;margin-bottom:6px">${slots.map(s => `<option value="${s.level}">${ord(s.level)}-level slot (${s.left} of ${s.max} left)</option>`).join('')}</select>`
      : `<div style="color:var(--red);margin-bottom:6px">No 7th-level or higher spell slot left - it comes back after a Long Rest.</div>`}
    <div style="color:var(--text3);margin-bottom:6px">Remember to pay for the ruby dust (1,500 GP).</div>
    ${existing ? `<div style="color:var(--amber);margin:8px 0">Casting again destroys your current simulacrum.</div>` : ''}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
      <button class="tbtn" id="sim-cancel">Cancel</button>
      <button class="tbtn" id="sim-go" style="color:var(--accent);border-color:var(--accent)" ${slots.length ? '' : 'disabled'}>Create</button>
    </div></div>`;
  document.body.appendChild(ov);
  if (party) _simOthers(c => c._campaign === party && !c.hideFromSelector).then(list => {
    if (!ov.isConnected) return;
    ov.querySelector('#sim-target').insertAdjacentHTML('beforeend', list.map(o => `<option value="${o.id}">${o.name}</option>`).join(''));
    ov.querySelector('#sim-party').textContent = list.length ? '' : 'No other characters in your party.';
  });
  ov.querySelector('#sim-cancel').onclick = () => ov.remove();
  ov.querySelector('#sim-go').onclick = async () => {
    const btn = ov.querySelector('#sim-go'); btn.disabled = true; btn.textContent = 'Creating...';
    try { await createSimulacrum(ov.querySelector('#sim-target').value, parseInt(ov.querySelector('#sim-slot')?.value, 10)); ov.remove(); }
    catch (e) { toast('Simulacrum failed: ' + e.message, 'error'); btn.disabled = false; btn.textContent = 'Create'; }
  };
}
window.openCreateSimulacrum = openCreateSimulacrum;

// character, a beast from the catalog, or a custom NPC / creature. No party
// limit, and spending a spell slot is optional.
async function openDMSimulacrum() {
  const c = currentChar;
  const beasts = (typeof WILD_SHAPE_BEASTS !== 'undefined' ? WILD_SHAPE_BEASTS : []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const slots = _simAvailableSlots(c);
  const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const has = c._simulacrumId || c._simulacrumCreature;
  const inp = (id, ph, w = '100%', v = '') => `<input id="${id}" class="info-input" placeholder="${ph}" value="${v}" style="width:${w}">`;
  const ov = document.createElement('div');
  ov.id = 'sim-create-overlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML = `<div style="background:var(--bg2,#1d1a26);border:1px solid var(--border,#444);border-radius:10px;max-width:520px;width:100%;max-height:calc(90vh / var(--zoom, 1));overflow-y:auto;padding:18px;color:var(--text,#ddd);font-family:var(--font-ui,sans-serif);font-size:max(12px,var(--fmin,0px))">
    <div style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1));font-size:max(13px,var(--fmin,0px));margin-bottom:4px">ADD SIMULACRUM (DM)</div>
    <div style="color:var(--text3);margin-bottom:10px">Controlled by ${c.charName}. Half HP maximum, no equipment.</div>
    <label style="display:block;margin-bottom:4px">A copy of...</label>
    <select id="dsim-kind" class="info-input" style="width:100%;margin-bottom:10px">
      <option value="self">${c.charName} (themselves)</option>
      <option value="pc">Another player character</option>
      <option value="beast">A beast</option>
      <option value="npc">An NPC or other creature (enter its stats)</option>
    </select>
    <div id="dsim-pc" style="display:none;margin-bottom:10px"><select id="dsim-pc-sel" class="info-input" style="width:100%">
<option value="">Loading\u2026</option></select></div>
    <div id="dsim-beast" style="display:none;margin-bottom:10px"><select id="dsim-beast-sel" class="info-input" style="width:100%">
      ${beasts.map(b => `<option value="${b.key}">${b.name} (CR ${b.cr}, ${b.size})</option>`).join('')}</select>
      <div style="color:var(--text3);margin-top:4px">Bigger beasts: use "An NPC or other creature".</div></div>
    <div id="dsim-npc" style="display:none;margin-bottom:10px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        ${inp('dsim-n-name', 'Name')} ${inp('dsim-n-type', 'Creature type, e.g. Humanoid (Elf)')}
        ${inp('dsim-n-size', 'Size', '100%', 'Medium')} ${inp('dsim-n-cr', 'CR (optional)')}
        ${inp('dsim-n-ac', 'AC')} ${inp('dsim-n-hp', "Original's HP maximum (halved)")}
        ${inp('dsim-n-speed', 'Speed', '100%', '30 ft')} ${inp('dsim-n-senses', 'Senses (optional)')}
      </div>
      <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:6px">
        ${['str', 'dex', 'con', 'int', 'wis', 'cha'].map(a => `<label style="text-align:center;font-size:max(10px,var(--fmin,0px))">${a.toUpperCase()}${inp('dsim-n-' + a, '10', '100%', '10')}</label>`).join('')}
      </div>
      <textarea id="dsim-n-attacks" class="info-input" rows="3" style="width:100%;margin-top:6px" placeholder="Attacks, one per line:  Longsword | +5 | 1d8+3 | Slashing | Melee 5 ft"></textarea>
      <textarea id="dsim-n-traits" class="info-input" rows="3" style="width:100%;margin-top:6px" placeholder="Traits, actions, spellcasting... one per line"></textarea>
    </div>
    <label style="display:block;margin-bottom:4px">Spell slot</label>
    <select id="dsim-slot" class="info-input" style="width:100%;margin-bottom:6px"><option value="">Don't spend a slot</option>
      ${slots.map(s => `<option value="${s.level}">${ord(s.level)}-level slot (${s.left} of ${s.max} left)</option>`).join('')}</select>
    ${has ? `<div style="color:var(--amber);margin:8px 0">${c.charName} already has a simulacrum - this replaces it.</div>` : ''}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
      <button class="tbtn" id="sim-cancel">Cancel</button>
      <button class="tbtn" id="sim-go" style="color:var(--accent);border-color:var(--accent)">Add</button>
    </div></div>`;
  document.body.appendChild(ov);
  const kindSel = ov.querySelector('#dsim-kind');
  _simOthers(() => true).then(l => { if (!ov.isConnected) return; l.sort((a, b) => (a.camp !== c._campaign) - (b.camp !== c._campaign) || a.name.localeCompare(b.name));
    ov.querySelector('#dsim-pc-sel').innerHTML = l.map(o => `<option value="${o.id}">${o.name}${o.camp && o.camp === c._campaign ? '' : o.camp ? ' (other party)' : ' (no party)'}</option>`).join(''); });
  const sync = () => ['pc', 'beast', 'npc'].forEach(k => { ov.querySelector('#dsim-' + k).style.display = kindSel.value === k ? '' : 'none'; });
  kindSel.onchange = sync; sync();
  ov.querySelector('#sim-cancel').onclick = () => ov.remove();
  ov.querySelector('#sim-go').onclick = async () => {
    const btn = ov.querySelector('#sim-go'); btn.disabled = true; btn.textContent = 'Adding...';
    const slot = parseInt(ov.querySelector('#dsim-slot').value, 10) || 0;
    const v = id => (ov.querySelector('#' + id)?.value || '').trim();
    try {
      const kind = kindSel.value;
      if (kind === 'self') await createSimulacrum(c.id, slot, { dm: true });
      else if (kind === 'pc') { if (!v('dsim-pc-sel')) throw new Error('no other characters'); await createSimulacrum(v('dsim-pc-sel'), slot, { dm: true }); }
      else if (kind === 'beast') {
        const b = beasts.find(x => x.key === v('dsim-beast-sel')); if (!b) throw new Error('choose a beast');
        await createCreatureSimulacrum(simCreatureFromBeast(b), slot);
      } else {
        if (!v('dsim-n-name')) throw new Error('give the creature a name');
        if (!(parseInt(v('dsim-n-hp'), 10) > 0)) throw new Error("enter the original's HP maximum");
        const attacks = v('dsim-n-attacks').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
          const [name, hit, dmg, type, range, ...rest] = l.split('|').map(x => x.trim());
          return { name, atkBonus: hit ? parseInt(hit, 10) : undefined, dmg: dmg || '', dmgType: type || '', range: range || '', notes: rest.join(' | ') };
        });
        await createCreatureSimulacrum({
          kind: 'npc', name: v('dsim-n-name'), size: v('dsim-n-size') || 'Medium', cr: v('dsim-n-cr'),
          type: `Construct (simulacrum${v('dsim-n-type') ? ' of ' + v('dsim-n-type') : ''})`, alignment: '',
          ac: parseInt(v('dsim-n-ac'), 10) || 10, originalHp: parseInt(v('dsim-n-hp'), 10), speed: v('dsim-n-speed'),
          scores: Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map(a => [a, parseInt(v('dsim-n-' + a), 10) || 10])),
          senses: v('dsim-n-senses'), languages: '', attacks, traits: v('dsim-n-traits').split('\n').map(x => x.trim()).filter(Boolean),
        }, slot);
      }
      ov.remove();
    } catch (e) { toast('Could not add simulacrum: ' + e.message, 'error'); btn.disabled = false; btn.textContent = 'Add'; }
  };
}
window.openDMSimulacrum = openDMSimulacrum;

async function createSimulacrum(targetId, slotLevel, opts = {}) {
  const caster = currentChar;
  const dm = !!opts.dm && isDM;
  if (!dm && (!slotLevel || !_simAvailableSlots(caster).some(s => s.level === slotLevel))) throw new Error('no 7th-level or higher spell slot left');
  if (dm && slotLevel && !_simAvailableSlots(caster).some(s => s.level === slotLevel)) throw new Error('that spell slot is no longer available');
  // flush the caster first so we copy (and later save) the latest state
  if (typeof _debounceSaveTimer !== 'undefined' && _debounceSaveTimer) { clearTimeout(_debounceSaveTimer); _debounceSaveTimer = null; }
  if (typeof gatherSheetData === 'function') gatherSheetData();
  let source;
  if (targetId === caster.id) source = JSON.parse(JSON.stringify(caster));
  else {
    const { content } = await Store.getFile(`${targetId}.json`);
    if (!dm && (!caster._campaign || content._campaign !== caster._campaign)) throw new Error('you can only copy a character in your own party');
    if (content._simulacrum) throw new Error("a simulacrum can't be copied");
    source = content; source.id = targetId;
  }

  const sim = buildSimulacrumFrom(source, caster);
  if (dm) sim._simulacrum.addedByDM = true;
  await Store.putFile(`${sim.id}.json`, sim, null);

  // casting again destroys the previous one (kept on file, hidden, for the DM)
  if (caster._simulacrumId && caster._simulacrumId !== sim.id) await _simRetireFile(caster, 'Simulacrum cast again');
  _simRetireCreature(caster);
  caster._simulacrumId = sim.id;
  if (dm) sim._simulacrum.addedByDM = true;
  if (slotLevel) _simExpendSlot(slotLevel);   // only once the copy has been saved
  await saveChar();
  _simCache[sim.id] = { content: sim, at: Date.now() };
  toast(`Simulacrum of ${source.charName} created`, 'ok');
  renderSimulacrumPanel();
}

// ── switching between caster and copy ──────────────────────────────────
async function _simSwitchTo(id) {
  if (typeof _debounceSaveTimer !== 'undefined' && _debounceSaveTimer) { clearTimeout(_debounceSaveTimer); _debounceSaveTimer = null; await saveChar(); }
  _simCache = {};                                   // the other sheet may have changed it
  const { content, sha } = await Store.getFile(`${id}.json`);
  currentChar = content; currentChar.id = id; currentCharSHA = sha;
  enterApp(); switchPage('main');
}
async function openSimulacrumSheet() {
  const id = currentChar?._simulacrumId; if (!id) return;
  try { await _simSwitchTo(id); } catch (e) { toast('Could not open the simulacrum: ' + e.message, 'error'); }
}
async function returnToSimulacrumCaster() {
  const id = currentChar?._simulacrum?.casterId; if (!id) return;
  try { await _simSwitchTo(id); } catch (e) { toast('Could not open the caster: ' + e.message, 'error'); }
}
window.openSimulacrumSheet = openSimulacrumSheet;
window.returnToSimulacrumCaster = returnToSimulacrumCaster;

// ── caster-side panel (Spells tab) ─────────────────────────────────────
async function _simFetch(id, force) {
  const hit = _simCache[id];
  if (hit && !force && Date.now() - hit.at < 15000) return hit;
  const { content, sha } = await Store.getFile(`${id}.json`);
  return (_simCache[id] = { content, sha, at: Date.now() });
}

function renderSimulacrumPanel() {
  const anchor = document.getElementById('sp-class-manage-bar');
  if (!anchor || !currentChar) return;
  let el = document.getElementById('sp-simulacrum-panel');
  const show = !isSimulacrum() && (currentChar._simulacrumId || currentChar._simulacrumCreature);   // nothing until one exists: it is made from the spell's own window
  if (!show) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'sp-simulacrum-panel';
    el.style.cssText = 'margin:8px 0;padding:10px 12px;border:1px solid var(--border,#444);border-radius:8px;background:var(--bg2);font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));display:flex;flex-wrap:wrap;gap:8px;align-items:center';
    anchor.insertAdjacentElement('afterend', el);
  }
  const id = currentChar._simulacrumId;
  const addBtn = isDM ? `<button class="tbtn" onclick="openCreateSimulacrum()">Replace (DM)...</button>`
    : (charKnowsSimulacrum() ? `<button class="tbtn" onclick="openCreateSimulacrum()">Cast again...</button>` : '');
  const clearBtn = `<button class="tbtn" onclick="removeSimulacrum()">Clear</button>`;   // once it has melted, anyone can tidy it away
  const removeBtn = isDM ? `<button class="tbtn" onclick="removeSimulacrum()" style="color:var(--red);border-color:var(--red)">Remove</button>` : '';
  const cr = currentChar._simulacrumCreature;
  if (cr) {
    const melted = (cr.hpCur ?? 0) <= 0, sc = cr.scores || {}, m = x => { const v = Math.floor(((x ?? 10) - 10) / 2); return (v >= 0 ? '+' : '') + v; };
    el.style.display = 'block';
    el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <span style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1))">SIMULACRUM</span>
        <span style="flex:1"><b>${cr.name}</b> &middot; ${cr.size || ''} ${cr.type || ''}${cr.cr ? ' &middot; CR ' + cr.cr : ''}${melted ? ' &middot; <span style="color:var(--red)">melted (0 HP)</span>' : ''}</span>
        ${cr.hpCur < cr.hpMax && !melted ? `<button class="tbtn" onclick="repairSimulacrum()">Repair (${SIM_REPAIR_GP_PER_HP} GP/HP)</button>` : ''}${melted ? clearBtn : ''}${addBtn}${melted ? '' : removeBtn}</div>
      <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:8px;align-items:center">
        <span>AC <b>${cr.ac}</b></span>
        <span>HP <input type="number" min="0" max="${cr.hpMax}" value="${cr.hpCur}" onchange="setSimCreatureHP(this.value)" class="info-input" style="width:56px;display:inline-block"> / ${cr.hpMax} <span style="color:var(--text3)">(original ${cr.originalHp})</span></span>
        <span>Speed ${cr.speed || '-'}</span>
        <span style="color:var(--text3)">${['str', 'dex', 'con', 'int', 'wis', 'cha'].map(a => `${a.toUpperCase()} ${sc[a] ?? 10} (${m(sc[a])})`).join(' &middot; ')}</span>
      </div>
      ${cr.senses || cr.skills ? `<div style="margin-top:6px;color:var(--text2)">${[cr.senses, cr.skills ? 'Skills ' + cr.skills : ''].filter(Boolean).join(' &middot; ')}</div>` : ''}
      ${(cr.attacks || []).length ? `<div style="margin-top:6px">${cr.attacks.map(a => `<div><b>${a.name}</b>${a.atkBonus !== undefined && !isNaN(a.atkBonus) ? ` ${a.atkBonus >= 0 ? '+' : ''}${a.atkBonus} to hit` : ''}${a.range ? ', ' + a.range : ''}${a.dmg ? ' - ' + a.dmg + ' ' + (a.dmgType || '') : ''}${a.notes ? `<span style="color:var(--text3)"> ${a.notes}</span>` : ''}</div>`).join('')}</div>` : ''}
      ${(cr.traits || []).length ? `<div style="margin-top:6px;color:var(--text2)">${cr.traits.map(t => `<div>${t}</div>`).join('')}</div>` : ''}
      <div style="margin-top:6px;color:var(--text3)">Can't rest or gain levels; HP only comes back through repairs.</div>`;
    return;
  }
  el.style.display = 'flex';
  el.innerHTML = `<span style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1))">SIMULACRUM</span><span style="color:var(--text3);flex:1">Loading...</span>`;
  _simFetch(id).then(({ content: s }) => {
    if (currentChar?._simulacrumId !== id) return;
    const gone = s._simulacrum?.destroyedAt;
    const melted = !gone && (s.hp_current ?? 0) <= 0;
    if (gone) { el.remove(); return; }
    const missing = Math.max(0, (s.hp_max || 0) - (s.hp_current || 0));
    el.innerHTML = `<span style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1))">SIMULACRUM</span>
      <span style="flex:1">${s._simulacrum?.sourceId === currentChar.id ? 'Copy of you' : 'Copy of ' + (s._simulacrum?.sourceName || s.charName)} &middot;
        <b style="color:${melted ? 'var(--red)' : 'var(--text)'}">HP ${s.hp_current ?? 0} / ${s.hp_max}</b>${melted ? ' &middot; <span style="color:var(--red)">melted (0 HP)</span>' : ''}</span>
      ${!melted ? `<button class="tbtn" onclick="openSimulacrumSheet()">Open sheet</button>` : ''}
      ${missing > 0 && !melted ? `<button class="tbtn" onclick="repairSimulacrum()">Repair (${SIM_REPAIR_GP_PER_HP} GP/HP)</button>` : ''}
      ${melted ? clearBtn : ''}${addBtn}${melted ? '' : removeBtn}`;
  }).catch(e => { el.innerHTML = `<span style="font-family:var(--font-label);letter-spacing:calc(1px*var(--track,1))">SIMULACRUM</span><span style="color:var(--red);flex:1">Couldn't load it (${e.message}).</span>${addBtn}${removeBtn}`; });
}
window.renderSimulacrumPanel = renderSimulacrumPanel;

async function repairSimulacrum() {
  const cr = currentChar?._simulacrumCreature;
  if (cr) {
    const missing = Math.max(0, cr.hpMax - cr.hpCur), gp = currentChar.currency?.gp || 0;
    const affordable = Math.min(missing, Math.floor(gp / SIM_REPAIR_GP_PER_HP));
    if (!missing) { toast('Your simulacrum is at full HP', 'info'); return; }
    if (!affordable) { toast(`Repairs cost ${SIM_REPAIR_GP_PER_HP} GP per HP - you have ${gp} GP`, 'warn'); return; }
    const n = Math.max(0, Math.min(affordable, parseInt(prompt(`Repair during your Long Rest (simulacrum within 5 ft).\nHP to restore (missing ${missing}, you can afford ${affordable}; ${SIM_REPAIR_GP_PER_HP} GP each):`, String(affordable)), 10) || 0));
    if (!n) return;
    cr.hpCur += n; _simSpendGold(n * SIM_REPAIR_GP_PER_HP); await saveChar();
    toast(`Repaired ${n} HP for ${(n * SIM_REPAIR_GP_PER_HP).toLocaleString()} GP`, 'ok'); renderSimulacrumPanel();
    return;
  }
  const id = currentChar?._simulacrumId; if (!id) return;
  try {
    const { content: s, sha } = await _simFetch(id, true);
    const missing = Math.max(0, (s.hp_max || 0) - (s.hp_current || 0));
    const gp = currentChar.currency?.gp || 0;
    const affordable = Math.min(missing, Math.floor(gp / SIM_REPAIR_GP_PER_HP));
    if (!missing) { toast('Your simulacrum is at full HP', 'info'); return; }
    if (!affordable) { toast(`Repairs cost ${SIM_REPAIR_GP_PER_HP} GP per HP - you have ${gp} GP`, 'warn'); return; }
    const ans = prompt(`Repair during your Long Rest (simulacrum within 5 ft).\nHP to restore (missing ${missing}, you can afford ${affordable}; ${SIM_REPAIR_GP_PER_HP} GP each):`, String(affordable));
    const n = Math.max(0, Math.min(affordable, parseInt(ans, 10) || 0));
    if (!n) return;
    s.hp_current = Math.min(s.hp_max, (s.hp_current || 0) + n);
    await Store.putFile(`${id}.json`, s, sha);
    _simSpendGold(n * SIM_REPAIR_GP_PER_HP);
    await saveChar();
    _simCache[id] = { content: s, at: Date.now() };
    try { broadcastCharUpdate(id, 'full'); } catch (e) {}
    toast(`Repaired ${n} HP for ${(n * SIM_REPAIR_GP_PER_HP).toLocaleString()} GP`, 'ok');
    renderSimulacrumPanel();
  } catch (e) { toast('Repair failed: ' + e.message, 'error'); }
}
window.repairSimulacrum = repairSimulacrum;

// ── the copy's own sheet: banner + rules ───────────────────────────────
function applySimulacrumMode() {
  const old = document.getElementById('sim-banner'); if (old) old.remove();
  const back = document.getElementById('sim-back-btn'); if (back) back.remove();
  // the caster's quick switch, shown on the caster's sheet too
  const tb = document.getElementById('pdf-export-btn') || document.getElementById('save-btn');
  if (isSimulacrum()) {
    const s = currentChar._simulacrum;
    // can't cast Simulacrum (in case it was added back by hand)
    if (charKnowsSimulacrum()) {
      const noSim = arr => (arr || []).filter(x => (typeof x === 'string' ? x : x?.key) !== 'simulacrum');
      currentChar.spells.known = noSim(currentChar.spells.known); currentChar.spells.prepared = noSim(currentChar.spells.prepared);
      currentChar.spells.spellbook = noSim(currentChar.spells.spellbook);
    }
    if (currentChar.hp_method !== 'manual') currentChar.hp_method = 'manual';
    const page = document.getElementById('page-main');
    if (page) {
      const b = document.createElement('div'); b.id = 'sim-banner';
      const melted = (currentChar.hp_current ?? 0) <= 0;
      b.style.cssText = `margin:0 0 10px;padding:8px 12px;border:1px solid ${melted ? 'var(--red)' : 'var(--accent)'};border-radius:8px;font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text2,#bbb);line-height:1.5`;
      b.innerHTML = `<b style="color:var(--accent);letter-spacing:calc(1px*var(--track,1))">SIMULACRUM</b> of ${s.sourceName || '?'}, controlled by ${s.casterName || '?'}. Construct &middot; half HP maximum (original ${s.originalHpMax}) &middot; no equipment but a spellbook &middot; can't rest or gain levels &middot; can't cast Simulacrum &middot; HP only restored by ${s.casterName || 'its caster'}'s repairs (${SIM_REPAIR_GP_PER_HP} GP per HP).` +
        (melted ? `<br><b style="color:var(--red)">At 0 HP the simulacrum melts away.</b>` : '');
      page.insertBefore(b, page.firstChild);
    }
    if (tb && s.casterId) {
      const btn = document.createElement('button'); btn.id = 'sim-back-btn'; btn.className = 'tbtn';
      btn.textContent = `\u2190 ${s.casterName || 'Caster'}`; btn.title = 'Back to the caster';
      btn.onclick = returnToSimulacrumCaster; tb.insertAdjacentElement('afterend', btn);
    }
  } else if (currentChar?._simulacrumId && tb) {
    const btn = document.createElement('button'); btn.id = 'sim-back-btn'; btn.className = 'tbtn';
    btn.textContent = 'Simulacrum \u2192'; btn.title = 'Open your simulacrum\'s sheet';
    btn.onclick = openSimulacrumSheet; tb.insertAdjacentElement('afterend', btn);
  }
  lockSimulacrumClassRows();
}
window.applySimulacrumMode = applySimulacrumMode;

function lockSimulacrumClassRows() {
  if (!isSimulacrum()) return;
  document.querySelectorAll('#mc-class-rows input, #mc-class-rows select, #mc-class-rows button').forEach(x => { x.disabled = true; x.title = "A simulacrum can't gain levels"; });
  document.querySelectorAll('button[onclick="addClassRow()"], button[onclick="openLevelPlanModal()"]').forEach(x => { x.disabled = true; x.title = "A simulacrum can't gain levels"; });
}

// ── hooks into the existing sheet ──────────────────────────────────────
(function () {
  const wrap = (name, before, after) => {
    const orig = window[name];
    if (typeof orig !== 'function') return;
    const w = function () {
      if (before && before.apply(this, arguments) === false) return;
      const r = orig.apply(this, arguments);
      if (after) after.apply(this, arguments);
      return r;
    };
    window[name] = w;
  };
  wrap('doShortRest', () => !_simBlocked('take a Short Rest'));
  wrap('doLongRest', () => !_simBlocked('take a Long Rest'));
  wrap('addClassRow', () => !_simBlocked('gain levels'));
  wrap('openLevelPlanModal', () => !_simBlocked('gain levels'));
  wrap('renderClassRows', null, lockSimulacrumClassRows);
  wrap('renderClassManageBar', null, () => { try { renderSimulacrumPanel(); } catch (e) {} });
  wrap('openSpellDetailModal', null, key => {
    document.getElementById('sd-simulacrum')?.remove();
    if (key !== 'simulacrum' || !currentChar || isSimulacrum() || !(isDM || charKnowsSimulacrum())) return;
    const has = currentChar._simulacrumId || currentChar._simulacrumCreature;
    document.getElementById('spell-detail-body')?.insertAdjacentHTML('beforebegin', `<div id="sd-simulacrum" style="margin:0 0 12px"><button class="tbtn" style="color:var(--accent);border-color:var(--accent)" onclick="closeModal('spell-detail-modal');openCreateSimulacrum()">${isDM ? (has ? 'Replace the simulacrum (DM)\u2026' : 'Add a simulacrum (DM)\u2026') : has ? 'Cast again: make a new simulacrum\u2026' : 'Cast: make a simulacrum\u2026'}</button></div>`);
  });
  wrap('enterApp', null, () => { try { applySimulacrumMode(); } catch (e) { console.warn('[simulacrum]', e); } });
})();
