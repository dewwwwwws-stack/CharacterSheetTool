// ═══════════════════════════════════════════════════════════════════════
// SRD FEATURE EFFECTS - class and subclass features that change numbers on
// the sheet, wired through the same effect hooks as spells and items
// (module 31: _sfxActive feeds AC, Speed, climb/swim/fly, resistances,
// condition immunities, weapon attacks...).
//   SRD_FEATURE_FX   always-on features (applied while the level is met)
//   SRD_FEATURE_TOGGLES  features switched on from the Active Effects panel
// Also here: Use Magic Device (4 attunement slots), Disciple of Life and
// Supreme Healing (spell healing), Foe Slayer (Hunter's Mark d10) and Dark
// One's Blessing (Temporary HP button).
// ═══════════════════════════════════════════════════════════════════════
const _sfeMod = ab => (typeof abilityMod === 'function' && typeof getAbilities === 'function') ? abilityMod(getAbilities()[ab] ?? 10) : 0;
const _sfeLv = cls => (typeof getClassLevelCount === 'function' ? getClassLevelCount(cls) : 0) || 0;
function _sfeSub(cls) { try { return String((getClassEntry(cls) || {}).subclass || '').toLowerCase(); } catch (e) { return ''; } }
function _sfeHas(d) { return _sfeLv(d.cls) >= d.lv && (!d.sub || _sfeSub(d.cls).includes(d.sub)) && (!d.when || d.when()); }
const _sfeRaging = () => typeof isEffectActive === 'function' && isEffectActive('rage');

const SRD_FEATURE_FX = [
  { key: 'second_story_work', name: 'Second-Story Work', cls: 'rogue', sub: 'thief', lv: 3, f: { climb: 'walk', lines: ['Climb Speed equal to your Speed; running jumps can use Dexterity'] } },
  { key: 'radiant_strikes', name: 'Radiant Strikes', cls: 'paladin', lv: 11, f: { wDice: [1, 8, 'Radiant'], melee: true } },
  { key: 'aura_of_devotion', name: 'Aura of Devotion', cls: 'paladin', sub: 'devotion', lv: 7, f: { condImm: ['charmed'], lines: ['You and allies in your Aura of Protection: Immunity to Charmed'] } },
  { key: 'aura_of_courage', name: 'Aura of Courage', cls: 'paladin', lv: 10, f: { condImm: ['frightened'], lines: ['You and allies in your Aura of Protection: Immunity to Frightened'] } },
  { key: 'mindless_rage', name: 'Mindless Rage', cls: 'barbarian', sub: 'berserker', lv: 6, when: _sfeRaging, f: { condImm: ['charmed', 'frightened'], lines: ['While raging: Immunity to Charmed and Frightened'] } },
];
const SRD_FEATURE_TOGGLES = [
  { key: 'superior_defense', name: 'Superior Defense', cls: 'monk', lv: 18, cost: '3 Focus Points · 1 minute',
    f: () => ({ resistAllExcept: ['Force'], lines: ['Resistance to all damage except Force'] }) },
  { key: 'sacred_weapon', name: 'Sacred Weapon', cls: 'paladin', sub: 'devotion', lv: 3, cost: 'Channel Divinity · 10 minutes',
    f: () => ({ wAtk: Math.max(1, _sfeMod('cha')), melee: true, lines: ['Melee weapon attacks: + your Charisma modifier to hit (minimum +1); hits can deal Radiant damage', 'The weapon sheds Bright Light 20 ft, Dim Light 20 ft more'] }) },
];
// numbers a feature uses, worked out for this character (shown under Class features)
const SRD_FEATURE_INFO = [
  { name: 'Brutal Strike', cls: 'barbarian', lv: 9, when: _sfeRaging, text: () => `Forgo Advantage from Reckless Attack on a Strength attack: if it hits, +${_sfeLv('barbarian') >= 17 ? '2d10' : '1d10'} damage of the weapon's type and ${_sfeLv('barbarian') >= 17 ? 'two Brutal Strike effects' : 'one Brutal Strike effect'}` },
  { name: 'Preserve Life', cls: 'cleric', sub: 'life', lv: 3, text: () => `Channel Divinity: restore ${5 * _sfeLv('cleric')} Hit Points, divided among Bloodied creatures within 30 ft (up to half each one's maximum)` },
  { name: 'Sear Undead', cls: 'cleric', lv: 5, text: () => `Turn Undead also deals ${Math.max(1, _sfeMod('wis'))}d8 Radiant damage to each Undead that fails the save` },
  { name: "Land's Aid", cls: 'druid', sub: 'land', lv: 3, text: () => `Wild Shape use: 10-ft Sphere, Con save or 2d6 Necrotic (half on success); one creature regains 2d6 Hit Points` },
  { name: 'Aura of Protection', cls: 'paladin', lv: 6, text: () => `${_sfeLv('paladin') >= 18 ? '30' : '10'}-ft Emanation: you and allies add +${Math.max(1, _sfeMod('cha'))} to saving throws` },
  { name: 'Empowered Strikes', cls: 'monk', lv: 6, text: () => 'Unarmed Strikes can deal Force damage instead of their normal type' },
];
window.SRD_FEATURE_FX = SRD_FEATURE_FX; window.SRD_FEATURE_TOGGLES = SRD_FEATURE_TOGGLES; window.SRD_FEATURE_INFO = SRD_FEATURE_INFO;

function _sfeActive() {
  if (!currentChar) return [];
  const out = [];
  SRD_FEATURE_FX.forEach(d => { if (_sfeHas(d)) out.push({ key: 'feat:' + d.key, st: { on: true }, f: d.f, name: d.name }); });
  const S = currentChar._featFx || {};
  SRD_FEATURE_TOGGLES.forEach(d => { if (S[d.key]?.on && _sfeHas(d)) out.push({ key: 'featfx:' + d.key, st: S[d.key], f: d.f(), name: d.name }); });
  return out;
}
window._sfeActive = _sfeActive;
if (typeof _sfxActive === 'function') {
  const _o = _sfxActive;
  _sfxActive = function () { const r = _o.apply(this, arguments); try { return r.concat(_sfeActive()); } catch (e) { return r; } };
  window._sfxActive = _sfxActive;
}

// ── toggles ──
function setFeatureEffect(key, on) {
  if (!currentChar || window._previewMode) return;
  const S = currentChar._featFx = currentChar._featFx || {};
  if (on) S[key] = { on: true, at: Date.now() }; else delete S[key];
  try { recalcAll(); } catch (e) {}
  try { if (typeof renderAttacks === 'function') renderAttacks(); } catch (e) {}
  try { renderActiveEffects(); } catch (e) {}
  if (typeof debouncedSave === 'function') debouncedSave();
}
window.setFeatureEffect = setFeatureEffect;
if (typeof doLongRest === 'function') {
  const _o = doLongRest;
  doLongRest = function () { if (currentChar) currentChar._featFx = {}; return _o.apply(this, arguments); };
  window.doLongRest = doLongRest;
}

// ── Dark One's Blessing: Temporary HP = Charisma modifier + Warlock level (min 1) ──
function darkOnesBlessingAmount() { return Math.max(1, _sfeMod('cha') + _sfeLv('warlock')); }
function useDarkOnesBlessing() {
  if (!currentChar || window._previewMode) return;
  const n = darkOnesBlessingAmount(), cur = parseInt(currentChar.hp_temp) || 0;
  if (typeof _sfxSetHP === 'function') _sfxSetHP(null, Math.max(cur, n)); else currentChar.hp_temp = Math.max(cur, n);
  const el = document.getElementById('hp-temp'); if (el) el.value = currentChar.hp_temp;
  if (typeof toast === 'function') toast(n > cur ? `Dark One's Blessing: ${n} Temporary HP` : `You already have ${cur} Temporary HP (Temporary HP doesn't stack)`, 'ok');
  if (typeof debouncedSave === 'function') debouncedSave();
}
window.useDarkOnesBlessing = useDarkOnesBlessing;
const _sfeHasBlessing = () => _sfeLv('warlock') >= _subLv('warlock') && _sfeSub('warlock').includes('fiend');

if (typeof renderActiveEffects === 'function') {
  const _o = renderActiveEffects;
  renderActiveEffects = function () {
    const r = _o.apply(this, arguments);
    try {
      document.getElementById('sfe-box')?.remove();
      const panel = document.getElementById('active-effects-panel'), strip = document.getElementById('active-effects-strip');
      if (!panel || !strip || !currentChar) return r;
      const S = currentChar._featFx || {};
      const T = SRD_FEATURE_TOGGLES.filter(_sfeHas), I = SRD_FEATURE_INFO.filter(_sfeHas);
      if (!T.length && !I.length && !_sfeHasBlessing()) return r;
      const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const rows = T.map(d => {
        const on = !!S[d.key]?.on, f = d.f();
        return `<div style="border:1px solid ${on ? 'var(--accent)' : 'var(--border)'};border-radius:var(--radius);padding:6px 8px;margin-bottom:6px;background:var(--bg3)">
          <div style="display:flex;align-items:center;gap:6px"><span style="font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));color:${on ? 'var(--accent)' : 'var(--text)'};font-weight:600">${E(d.name)}</span>
          <span style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3)">${E(d.cost || '')}</span>
          <button class="tbtn" style="margin-left:auto;font-size:max(9px,var(--fmin,0px));padding:1px 8px${on ? ';color:var(--red);border-color:var(--red)' : ''}" onclick="setFeatureEffect('${d.key}', ${!on})">${on ? 'End' : 'Activate'}</button></div>
          <div style="font-family:var(--font-body);font-size:max(12px,var(--fmin,0px));color:var(--text2);line-height:1.5;margin-top:3px">${(f.lines || []).map(E).join(' · ')}</div></div>`;
      });
      if (_sfeHasBlessing()) rows.push(`<div style="border:1px solid var(--border);border-radius:var(--radius);padding:6px 8px;margin-bottom:6px;background:var(--bg3)">
          <div style="display:flex;align-items:center;gap:6px"><span style="font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));color:var(--text);font-weight:600">Dark One's Blessing</span>
          <span style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text3)">when an enemy drops to 0 HP</span>
          <button class="tbtn" style="margin-left:auto;font-size:max(9px,var(--fmin,0px));padding:1px 8px" onclick="useDarkOnesBlessing()">+${darkOnesBlessingAmount()} Temp HP</button></div></div>`);
      I.forEach(d => rows.push(`<div style="padding:4px 2px;font-family:var(--font-body);font-size:max(12px,var(--fmin,0px));color:var(--text2);line-height:1.5"><b style="color:var(--text)">${E(d.name)}</b> · ${E(d.text())}</div>`));
      panel.style.display = '';
      (document.getElementById('sfx-box') || strip).insertAdjacentHTML('afterend', `<div id="sfe-box" style="margin-top:8px;border-top:1px solid var(--border);padding-top:8px">
        <div style="font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));font-weight:600;letter-spacing:calc(.5px*var(--track,1));color:var(--text3);text-transform:var(--caps,uppercase);margin-bottom:6px">Class features</div>${rows.join('')}</div>`);
    } catch (e) {}
    return r;
  };
  window.renderActiveEffects = renderActiveEffects;
}

// ── Use Magic Device (Thief 13): attune to up to four magic items ──
if (typeof getMaxAttunementSlots === 'function') {
  const _o = getMaxAttunementSlots;
  getMaxAttunementSlots = function () { const n = _o.apply(this, arguments); return (_sfeLv('rogue') >= 13 && _sfeSub('rogue').includes('thief')) ? Math.max(n, 4) : n; };
  window.getMaxAttunementSlots = getMaxAttunementSlots;
}

// ── spell numbers: Disciple of Life, Supreme Healing, Foe Slayer ──
if (typeof _qpSpellMath === 'function') {
  const _o = _qpSpellMath;
  _qpSpellMath = function (sp, charLevel, castLevel) {
    const out = _o.apply(this, arguments);
    try {
      if (out && sp) {
        const life = _sfeLv('cleric') >= _subLv('cleric') && _sfeSub('cleric').includes('life');
        // Disciple of Life: a spell cast with a slot that restores HP gives 2 + the slot's level more
        if (out.heal && life && sp.level >= 1) out.heal.extra = (out.heal.extra || 0) + 2 + Math.max(sp.level, castLevel || sp.level);
        // Supreme Healing (Life 17): healing dice are not rolled - each die counts as its maximum
        if (out.heal && life && _sfeLv('cleric') >= 17) out.heal.maxed = true;
        // Foe Slayer (Ranger 20): Hunter's Mark's damage die is a d10
        if (sp.key === 'hunters_mark' && _sfeLv('ranger') >= 20 && !ed14()) out.dmg.forEach(d => { d.die = 10; });
      }
    } catch (e) {}
    return out;
  };
  window._qpSpellMath = _qpSpellMath;
}
// how a spell's healing reads with the bonuses above ("2d8 + 3 + 4", or "16 + 3 + 4" when maxed)
function srdHealText(h, modText) {
  if (!h) return '';
  const dice = h.maxed ? String(h.n * h.die) : `${h.n}d${h.die}`;
  return dice + (modText || '') + (h.extra ? ` + ${h.extra}` : '') + (h.extra ? ' (Disciple of Life)' : '') + (h.maxed ? ' (Supreme Healing)' : '');
}
window.srdHealText = srdHealText;

// ── spells that add damage to your hits (shown on attack rows while active) ──
if (typeof SPELL_FX !== 'undefined') {
  if (!SPELL_FX.hunters_mark) SPELL_FX.hunters_mark = { wDice: [1, 6, 'Force'], lines: ['Hits against the marked creature: +1d6 Force', 'Advantage on Wisdom (Perception or Survival) checks to find it'] };
  if (!SPELL_FX.hex) SPELL_FX.hex = { wDice: [1, 6, 'Necrotic'], lines: ['Hits against the cursed creature: +1d6 Necrotic', 'It has Disadvantage on checks with the chosen ability'] };
}
// Foe Slayer (Ranger 20): Hunter's Mark's die is a d10 on the attack rows too
if (typeof _sfxFields === 'function') {
  const _o = _sfxFields;
  _sfxFields = function (key) {
    const f = _o.apply(this, arguments);
    try { if (f && key === 'hunters_mark' && Array.isArray(f.wDice) && _sfeLv('ranger') >= 20 && !ed14()) { f.wDice = [f.wDice[0], 10, f.wDice[2]]; f.lines = (f.lines || []).map(l => l.replace('1d6', '1d10')); } } catch (e) {}
    return f;
  };
  window._sfxFields = _sfxFields;
}

// Epic Boons raise an ability score to a maximum of 30: two SRD boons were missing from the feat engine
if (typeof FEAT_ENGINE !== 'undefined') {
  if (!FEAT_ENGINE['boon of irresistible offense']) FEAT_ENGINE['boon of irresistible offense'] = { cap30: true, name: 'Boon of Irresistible Offense' };
  if (!FEAT_ENGINE['boon of spell recall']) FEAT_ENGINE['boon of spell recall'] = { cap30: true, name: 'Boon of Spell Recall' };
}
