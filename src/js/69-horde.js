// ═══════════════════════════════════════════════════════════════════════
// HORDE TAB (step 90, 14 Dec 2026)
// For characters who control many creatures at once (a Necromancer's Animate Dead army, Create Undead, Danse
// Macabre, Conjure Animals...). Creatures are kept as groups of the same kind, each with its own hit points.
// One button rolls every attack: every creature rolls its own d20s and damage (advantage, Bless, extra damage,
// Withering Strike and crits included), spread over the targets in order: a target that drops passes the
// remaining attackers to the next one, and a target can take only so many attackers at once.
// The horde can also take damage (each creature rolls its own save; zombies roll Undead Fortitude), and each
// casting keeps its own clock: Animate Dead and Create Undead control lasts 24 hours unless reasserted,
// Results go to the party roll log like any other roll.
// ═══════════════════════════════════════════════════════════════════════
const HZ_TYPES = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
const HZ_AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const HZ_ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const HZ_SPELLS = {
  animate_dead:  { name: 'Animate Dead', min: 3, forms: ['skeleton|xmm', 'zombie|xmm'], hours: 24, kind: 'control' },
  create_undead: { name: 'Create Undead', min: 6, forms: ['ghoul|xmm', 'ghast|xmm', 'wight|xmm', 'mummy|xmm'], hours: 24, kind: 'control' },
  danse_macabre: { name: 'Danse Macabre', min: 5, forms: ['skeleton|xmm', 'zombie|xmm'], hours: 1, kind: 'ends' },
};
// if the bestiary can't be read: the two creatures Animate Dead makes (2025 Monster Manual)
const HZ_FALLBACK = {
  'skeleton|xmm': { name: 'Skeleton', type: 'undead', ac: 14, hp: 13, hit_dice: '2d8 + 4', stats: [10, 16, 15, 6, 8, 5], damage_vulnerabilities: 'bludgeoning', damage_immunities: 'poison',
    actions: [{ name: 'Shortsword', desc: 'Melee Attack Roll: +5, reach 5 ft. Hit: 6 (1d6 + 3) Piercing damage.' }, { name: 'Shortbow', desc: 'Ranged Attack Roll: +5, range 80/320 ft. Hit: 6 (1d6 + 3) Piercing damage.' }] },
  'zombie|xmm': { name: 'Zombie', type: 'undead', ac: 8, hp: 15, hit_dice: '2d8 + 6', stats: [13, 6, 16, 3, 6, 5], saves: [{ wisdom: 0 }], damage_immunities: 'poison',
    traits: [{ name: 'Undead Fortitude', desc: 'If damage reduces the zombie to 0 Hit Points, it makes a Constitution saving throw (DC 5 plus the damage taken) unless the damage is Radiant or from a Critical Hit. On a successful save, the zombie drops to 1 Hit Point instead.' }],
    actions: [{ name: 'Slam', desc: 'Melee Attack Roll: +3, reach 5 ft. Hit: 5 (1d8 + 1) Bludgeoning damage.' }] },
};
const HZ = { ui: { add: false, src: 'animate_dead', slot: 3, thralls: true, counts: {}, find: '', findK: '', findN: 1, hurt: false, busy: false, msg: '', open: {} }, sbCache: {} };
const _hzE = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function _hzR(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return 1 + (a[0] % n); }
const _hzId = () => 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const _hzSign = n => (n >= 0 ? '+' : '−') + Math.abs(n);

function hzData() {
  if (!currentChar.horde || typeof currentChar.horde !== 'object') currentChar.horde = {};
  const H = currentChar.horde;
  H.groups = H.groups || []; H.targets = H.targets || []; H.clock = H.clock || 0; H.dead = H.dead || [];
  H.opt = Object.assign({ adv: '', bless: false, hitB: 0, dmgX: '', wither: true }, H.opt || {});
  return H;
}
function _hzSave() { try { autoSave(); } catch (e) {} }

// ── the character ───────────────────────────────────────────────────────
function hzNecro() {
  try {
    const e = getAllClasses().find(c => _clsIs(String(c.class || '').toLowerCase().trim(), 'wizard') && /necromanc/i.test(c.subclass || ''));
    if (!e) return null;
    const lv = (e.levels || []).length, key = getSubclassKey('wizard', String(e.subclass).toLowerCase());
    const au = !!(key && SRD_SUBCLASSES[key] && SRD_SUBCLASSES[key].source === 'AU');
    const int = abilityMod(getAbilities().int);
    // Undead Fortitude, Withering Strike, Bolster and Extinguish Undead all say "while holding your spellbook"
    const book = isSimulacrum() || !((currentChar.horde || {}).opt && currentChar.horde.opt.book === false);
    return { lv, au, int, book, thralls: au && lv >= 6, fort: au && lv >= 6 && book ? int + Math.floor(lv / 2) : 0, wither: au && lv >= 6 && book ? Math.max(1, int) : 0,
      harvest: au && lv >= 10, master: au && lv >= 14 && book, masterLv: au && lv >= 14, dc: 8 + getProf() + int + (typeof getSpellDCBonus === 'function' ? getSpellDCBonus() || 0 : 0) };
  } catch (e) { return null; }
}
function _hzCastMod() { try { const sc = getPrimarySpellcasting(); return sc && sc.ability ? abilityMod(getAbilities()[sc.ability]) : 0; } catch (e) { return 0; } }
// spells that create or summon creatures a player might run as a crowd: the tab appears for any character who has one
const HZ_TRIGGER = new Set(['animate_dead', 'create_undead', 'danse_macabre', 'summon_undead', 'finger_of_death', 'summon_lesser_demons', 'summon_greater_demon', 'infernal_calling',
  'animate_objects']);   // not the Conjure spells: in the 2024 rules they are areas and attacks, with no creatures to run
function _hzSpellKeys() {   // every spell the character can cast, from the same places the Summon tab looks (and the wizard's spellbook)
  const out = new Set(); const add = L => (L || []).forEach(x => { const k = typeof x === 'string' ? x : x && x.key; if (k) out.add(k); });
  try { const S = currentChar.spells || {}; add(S.known); add(S.prepared); add(S.spellbook); add(S.book); add(S.featSpells); } catch (e) {}
  try { add(getRacialBonusSpells()); } catch (e) {}
  try { add(getSubclassBonusSpells().filter(x => x.available !== false)); } catch (e) {}
  try { add(getInvocationGrantedSpells()); } catch (e) {}
  try { add(getSummonSpells()); } catch (e) {}
  try { (currentChar.magicItems || []).forEach(it => { if (it && it.scrollSpellKey) out.add(it.scrollSpellKey); }); } catch (e) {}
  try { (FEATURE_GRANTED_SPELLS || []).forEach(([sub, lv, , keys]) => { const [c, sb] = String(sub).split('/'); const e = getAllClasses().find(x => _clsIs(String(x.class || '').toLowerCase().trim(), c) && (!sb || getSubclassKey(c, String(x.subclass || '').toLowerCase()) === sub)); if (e && (e.levels || []).length >= lv) (keys || []).forEach(k => out.add(k)); }); } catch (e) {}
  return out;
}
function hordeTabWanted() {
  try {
    if (currentChar && currentChar.horde && (currentChar.horde.groups || []).some(g => (g.hp || []).length)) return true;
    if (hzNecro()) return true;
    const have = _hzSpellKeys(); for (const k of HZ_TRIGGER) if (have.has(k)) return true;
    return false;
  } catch (e) { return false; }
}
function updateHordeTabVisibility() {
  const tab = document.getElementById('tab-horde'); if (!tab) return;
  const on = !!currentChar && hordeTabWanted();
  tab.style.display = on ? '' : 'none';
  if (!on && document.getElementById('page-horde')?.classList.contains('active')) switchPage('main');
}

// ── stat blocks ─────────────────────────────────────────────────────────
function _hzTypes(t) { const s = String(t || '').toLowerCase(); return HZ_TYPES.filter(x => new RegExp('\\b' + x + '\\b').test(s) && !new RegExp('(nonmagical|non-magical)[^;]*\\b' + x).test(s)); }
const _HZ_NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
function _hzAttack(a) {
  const d = String(a.desc || '').replace(/−/g, '-');
  const m = /(Melee or Ranged|Melee|Ranged)\s*(?:Weapon|Spell)?\s*Attack(?: Roll)?:\s*([+-]\d+)/i.exec(d); if (!m) return null;
  const hi = d.indexOf('Hit:'); if (hi < 0) return null;
  const rest = d.slice(hi + 4), dot = rest.search(/\.(\s|$)/), clause = dot < 0 ? rest : rest.slice(0, dot);
  const parts = [];
  clause.split(/\bplus\b/i).forEach(seg => {
    const x = /(\d+)\s*\((\d+)d(\d+)\s*(?:([+-])\s*(\d+))?\)\s*([A-Za-z]+)\s+damage/i.exec(seg) || null;
    if (x) { parts.push({ n: +x[2], die: +x[3], mod: x[4] ? (x[4] === '-' ? -1 : 1) * +x[5] : 0, type: x[6].toLowerCase() }); return; }
    const f = /(\d+)\s+([A-Za-z]+)\s+damage/i.exec(seg); if (f) parts.push({ n: 0, die: 0, mod: +f[1], type: f[2].toLowerCase() });
  });
  if (!parts.length) return null;
  const rng = /(reach [^.,]+|range [^.,]+)/i.exec(d);
  return { name: a.name, bonus: +m[2], ranged: /^Ranged/i.test(m[1]), range: rng ? rng[1] : '', parts, note: dot < 0 ? '' : rest.slice(dot + 1).trim().slice(0, 240), per: 0 };
}
function hzFromSb(sb, k) {
  const stats = sb.stats || [10, 10, 10, 10, 10, 10], saves = {};
  HZ_AB.forEach((a, i) => { saves[a] = Math.floor(((stats[i] || 10) - 10) / 2); });
  (sb.saves || []).forEach(o => Object.entries(o).forEach(([n, v]) => { const a = HZ_AB.find(x => HZ_ABN[x].toLowerCase() === n.toLowerCase() || x === n.toLowerCase().slice(0, 3)); if (a) saves[a] = +v; }));
  const acts = sb.actions || [], attacks = acts.map(_hzAttack).filter(Boolean);
  const multi = acts.find(a => /^Multiattack/i.test(a.name || ''));
  if (attacks.length) {
    if (multi) {
      const t = String(multi.desc || ''), tot = _HZ_NUM[(/makes\s+(\w+)/i.exec(t) || [])[1]?.toLowerCase()] || +((/makes\s+(\d+)/i.exec(t) || [])[1]) || 1;
      let sum = 0;
      attacks.forEach(at => { const r = new RegExp('\\b(\\w+)\\s+(?:' + at.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i').exec(t); const n = r ? _HZ_NUM[r[1].toLowerCase()] || +r[1] || 0 : 0; at.per = n; sum += n; });
      if (!sum) (attacks.find(a => !a.ranged) || attacks[0]).per = tot;
    } else (attacks.find(a => !a.ranged) || attacks[0]).per = 1;
  }
  const traits = (sb.traits || []).map(t => t.name);
  return { k, name: sb.name, type: String(sb.type || '').toLowerCase(), ac: parseInt(sb.ac) || 10, hp: parseInt(sb.hp) || 1, hd: parseInt(sb.hit_dice) || 1, saves,
    vul: _hzTypes(sb.damage_vulnerabilities), res: _hzTypes(sb.damage_resistances), imm: _hzTypes(sb.damage_immunities), fort: traits.some(n => /undead fortitude/i.test(n)),
    attacks, other: acts.filter(a => !/^Multiattack/i.test(a.name || '') && !attacks.some(x => x.name === a.name)).map(a => a.name) };
}
async function hzStatblock(k) {
  if (HZ.sbCache[k]) return HZ.sbCache[k];
  try {
    if (!_VB.list) await _vBeastLoad();
    const L = _VB.list || [];
    const e = L.find(x => x.k === k) || L.find(x => String(x.n).toLowerCase() === String(k).split('|')[0]);
    if (e) { await _vBeastBook(e.f); const full = _vBeastFull(e); if (full && full.sb) return (HZ.sbCache[k] = hzFromSb(full.sb, e.k)); }
  } catch (err) { console.warn('[horde] bestiary', err); }
  if (HZ_FALLBACK[k]) return (HZ.sbCache[k] = hzFromSb(HZ_FALLBACK[k], k));
  throw new Error('That creature isn’t in the bestiary.');
}

// ── groups, batches and the clock ────────────────────────────────────────
// Each group: one kind of creature from one source; hp[] / tmp[] hold each living creature. Each casting adds a
// batch { n, at, h, kind, spell }: 'control' batches leave the creatures uncontrolled when they run out,
// 'ends' batches (Danse Macabre) end the spell and the creatures with it.
function hzGroupOf(sb, src) {
  const H = hzData(); let g = H.groups.find(x => x.k === sb.k && x.src === src);
  if (!g) {
    g = Object.assign(JSON.parse(JSON.stringify(sb)), { id: _hzId(), src, hp: [], tmp: [], batches: [], adv: '', atkB: 0, dmgB: 0, hpB: 0, necroSpell: !!HZ_SPELLS[src] });
    H.groups.push(g);
  }
  return g;
}
function hzControlled(g) {
  const H = hzData(), alive = (g.hp || []).length;
  if (!g.batches || !g.batches.length) return alive;
  return Math.min(alive, g.batches.filter(b => b.kind !== 'control' || b.at + b.h > H.clock).reduce((t, b) => t + b.n, 0));
}
function _hzDropFromBatches(g, n) {   // creatures that died come off the batches that run out first
  const H = hzData();
  const order = (g.batches || []).slice().sort((a, b) => ((a.at + a.h > H.clock) - (b.at + b.h > H.clock)) || (a.at + a.h) - (b.at + b.h));
  for (const b of order) { if (n <= 0) break; const x = Math.min(b.n, n); b.n -= x; n -= x; }
  g.batches = (g.batches || []).filter(b => b.n > 0);
}
function hzAdd(sb, src, n, opts) {
  opts = opts || {}; const H = hzData(), g = hzGroupOf(sb, src), nec = hzNecro();
  if (HZ_SPELLS[src] && nec && nec.fort) g.hpB = nec.fort;
  if (src === 'danse_macabre') { const m = _hzCastMod(); g.atkB = m; g.dmgB = m; }
  for (let i = 0; i < n; i++) { g.hp.push(sb.hp + (g.hpB || 0)); g.tmp.push(0); }
  g.hpMax = sb.hp + (g.hpB || 0);
  const sp = HZ_SPELLS[src]; if (sp) g.batches.push({ n, at: H.clock, h: sp.hours, kind: sp.kind, spell: src, lv: opts.lv || sp.min });
  return g;
}
function hzAdvance(h) {
  const H = hzData(), before = H.clock; H.clock = Math.max(0, before + h);
  const notes = [];
  H.groups.forEach(g => {
    (g.batches || []).forEach(b => {
      const end = b.at + b.h; if (!(end > before && end <= H.clock)) return;
      if (b.kind === 'ends') { const n = Math.min(b.n, g.hp.length); for (let i = 0; i < n; i++) { g.hp.pop(); g.tmp.pop(); } b.n = 0; notes.push(`${n} ${g.name} gone: ${HZ_SPELLS[b.spell]?.name || SUMMON_SPELL_DEFS?.[b.spell]?.name || 'the spell'} ended`); }
      else notes.push(`${b.n} ${g.name} are no longer under your control`);
    });
    g.batches = (g.batches || []).filter(b => b.n > 0);
  });
  H.groups = H.groups.filter(g => g.hp.length || g.batches.length);
  _hzSave(); renderHordeTab(); updateHordeTabVisibility();
  if (notes.length && typeof toast === 'function') toast(notes.join(' · '), 'warn');
}
function _hzWhen(hours) { const d = Math.floor(hours / 24) + 1, h = hours % 24; return `Day ${d}, ${String(h).padStart(2, '0')}:00`; }

// ── rolling a mass attack ────────────────────────────────────────────────
function _hzD20(adv) { const a = _hzR(20); if (!adv) return [a, [a]]; const b = _hzR(20); return [adv === 'adv' ? Math.max(a, b) : Math.min(a, b), [a, b]]; }
const _hzAdvMix = (...L) => { const a = L.includes('adv'), d = L.includes('dis'); return a && !d ? 'adv' : d && !a ? 'dis' : ''; };
function _hzDmgParts(parts, crit) {   // the sheet's crit rule: every die at its maximum, plus the dice rolled again
  return parts.map(p => { let t = p.mod || 0; for (let i = 0; i < p.n; i++) t += _hzR(p.die); if (crit) t += p.n * p.die; return { type: p.type, v: Math.max(0, t) }; });
}
function _hzList(s) { return _hzTypes(s); }
function hzParseExtra(s) {   // "1d4 radiant", "2d6 fire + 3", "5 necrotic"
  const out = []; String(s || '').toLowerCase().split(/[,;]|\band\b/).forEach(seg => {
    const ty = HZ_TYPES.find(t => seg.includes(t)) || '';
    const d = /(\d*)d(\d+)/.exec(seg), f = /(?:^|[^d\d])\+?\s*(\d+)(?!\s*d)/.exec(seg.replace(/(\d*)d(\d+)/, ''));
    if (d || f) out.push({ n: d ? (+d[1] || 1) : 0, die: d ? +d[2] : 0, mod: f ? +f[1] : 0, type: ty || 'extra' });
  }); return out;
}
function hzRollAttack() {
  const H = hzData(), nec = hzNecro(), O = H.opt;
  const targets = H.targets.filter(t => t.on !== false);
  if (!targets.length) { HZ.ui.msg = 'Add a target first (name and AC).'; renderHordeTab(); return; }
  const extra = hzParseExtra(O.dmgX);
  const res = targets.map(t => ({ id: t.id, name: t.name || 'Target', ac: +t.ac || 10, start: t.hp === '' || t.hp == null ? null : +t.hp, left: t.hp === '' || t.hp == null ? null : +t.hp,
    cap: +t.cap || 0, who: new Set(), atk: 0, hit: 0, crit: 0, nat1: 0, dmg: {}, total: 0, rows: [], down: !(t.hp === '' || t.hp == null) && +t.hp <= 0,
    resT: _hzList(t.res), immT: _hzList(t.imm), vulT: _hzList(t.vul), adv: t.adv || '' }));
  let idle = 0, creatures = 0;
  const avail = r => !r.down && (!r.cap || r.who.size < r.cap);
  H.groups.forEach(g => {
    if (g.attackOn === false) return;
    const n = Math.min(hzControlled(g), g.useN === '' || g.useN == null ? Infinity : Math.max(0, +g.useN || 0));
    const routine = []; (g.attacks || []).forEach((a, i) => { for (let j = 0; j < (+a.per || 0); j++) routine.push(i); });
    if (!routine.length) return;
    const wither = nec && nec.wither && O.wither && g.type === 'undead' ? nec.wither : 0;
    for (let c = 0; c < n; c++) {
      creatures++; const me = g.id + ':' + c; let cur = res.find(r => avail(r));
      if (!cur) { idle++; continue; }
      cur.who.add(me);
      for (const ai of routine) {
        if (cur.down) { const nx = res.find(r => avail(r) || (r.who.has(me) && !r.down)); if (!nx) break; cur = nx; cur.who.add(me); }
        const a = g.attacks[ai], adv = _hzAdvMix(O.adv, g.adv, cur.adv);
        const [d20, both] = _hzD20(adv), bless = O.bless ? _hzR(4) : 0;
        const tot = d20 + a.bonus + (g.atkB || 0) + (+O.hitB || 0) + bless;
        const crit = d20 === 20, hit = crit || (d20 !== 1 && tot >= cur.ac);
        cur.atk++; if (d20 === 1) cur.nat1++;
        const row = { g: g.name + ' ' + (c + 1), a: a.name, d: both, tot, hit, crit, dmg: 0 };
        if (hit) {
          cur.hit++; if (crit) cur.crit++;
          const parts = _hzDmgParts(a.parts, crit).concat(_hzDmgParts(extra, crit));
          if (g.dmgB) parts[0].v += g.dmgB;
          if (wither) parts.push({ type: 'necrotic', v: wither, wither: true });
          let sum = 0;
          parts.forEach(p => {
            let v = p.v;
            if (cur.immT.includes(p.type)) v = 0;
            else { if (cur.resT.includes(p.type) && !(p.wither && nec && nec.au && nec.lv >= 6)) v = Math.floor(v / 2); if (cur.vulT.includes(p.type)) v *= 2; }
            cur.dmg[p.type] = (cur.dmg[p.type] || 0) + v; sum += v;
          });
          row.dmg = sum; cur.total += sum;
          if (cur.left != null) { cur.left -= sum; if (cur.left <= 0) { cur.left = 0; cur.down = true; } }
        }
        cur.rows.push(row);
      }
    }
  });
  // write remaining HP back to the targets, keep the result, post one line per target to the log
  res.forEach(r => { const t = H.targets.find(x => x.id === r.id); if (t && r.left != null) t.hp = r.left; });
  HZ.rows = {}; res.forEach(r => { HZ.rows[r.id] = r.rows; });   // the single rolls: kept for this visit, not saved with the character
  H.last = { at: Date.now(), creatures, idle, res: res.map(r => Object.assign({}, r, { who: r.who.size, rows: undefined })) };
  res.filter(r => r.atk).forEach(r => {
    const dm = Object.entries(r.dmg).filter(([, v]) => v).map(([k, v]) => `${v} ${k}`).join(' + ');
    try { window.diceShareResult && diceShareResult({ kind: 'attack', label: `Horde: ${r.who.size} attacker${r.who.size === 1 ? '' : 's'} → ${r.name} (AC ${r.ac})`, expr: `${r.hit}/${r.atk} hit${r.crit ? ` · ${r.crit} crit` : ''}`,
      total: r.total, detail: `${dm || 'no damage'}${r.down ? ' · target down' : r.left != null ? ` · ${r.left} HP left` : ''}${r.nat1 ? ` · ${r.nat1} nat 1` : ''}` }); } catch (e) {}
  });
  HZ.ui.msg = ''; _hzSave(); renderHordeTab();
}

// ── the horde takes damage ───────────────────────────────────────────────
function hzHurt() {
  const H = hzData(), U = HZ.ui.h || {}, nec = hzNecro();
  let amount = 0, expr = String(U.amt || '').trim();
  if (/d/i.test(expr)) { const p = hzParseExtra(expr + ' x'); amount = p.reduce((t, x) => { let s = x.mod; for (let i = 0; i < x.n; i++) s += _hzR(x.die); return t + s; }, 0); }
  else amount = parseInt(expr) || 0;
  if (!(amount > 0)) { HZ.ui.msg = 'Enter the damage (a number, or dice like 8d6).'; renderHordeTab(); return; }
  const type = U.type || 'fire', save = U.save || '', dc = +U.dc || 10, half = U.half !== false, crit = !!U.crit;
  const pool = [];
  H.groups.forEach(g => { if (U.g && U.g !== 'all' && U.g !== g.id) return; g.hp.forEach((hp, i) => pool.push({ g, i, hp: hp + (g.tmp[i] || 0) })); });
  if (U.pick === 'healthy') pool.sort((a, b) => b.hp - a.hp); else if (U.pick === 'random') pool.sort(() => Math.random() - 0.5); else pool.sort((a, b) => a.hp - b.hp);
  const n = U.n === '' || U.n == null ? pool.length : Math.min(pool.length, +U.n || 0), hitL = pool.slice(0, n);
  let saved = 0, failed = 0, killed = 0, held = 0, total = 0; const dead = {};
  const kill = new Map();
  hitL.forEach(({ g, i }) => {
    let d = amount, ok = false;
    if (save) { const r = _hzR(20) + (g.saves[save] || 0); ok = r >= dc; if (ok) { saved++; d = half ? Math.floor(d / 2) : 0; } else failed++; }
    // Durable Summons (Conjurer): resists everything but Force, Necrotic, Psychic and Radiant while it has its Temp HP
    const durable = g.durable && (g.tmp[i] || 0) > 0 && !['force', 'necrotic', 'psychic', 'radiant'].includes(type);
    if (g.imm.includes(type)) d = 0; else { if (g.res.includes(type) || durable) d = Math.floor(d / 2); if (g.vul.includes(type)) d *= 2; }
    total += d;
    let t = g.tmp[i] || 0; const ab = Math.min(t, d); g.tmp[i] = t - ab; const rest = d - ab;
    g.hp[i] -= rest;
    if (g.hp[i] <= 0) {
      if (g.fort && type !== 'radiant' && !crit && rest > 0 && _hzR(20) + (g.saves.con || 0) >= 5 + rest) { g.hp[i] = 1; held++; }
      else { (kill.get(g) || kill.set(g, []).get(g)).push(i); }
    }
  });
  kill.forEach((idx, g) => {
    idx.sort((a, b) => b - a).forEach(i => { g.hp.splice(i, 1); g.tmp.splice(i, 1); });
    _hzDropFromBatches(g, idx.length); killed += idx.length;
    dead[g.name] = (dead[g.name] || 0) + idx.length;
    H.dead.unshift({ name: g.name, n: idx.length, hd: g.hd, undead: g.type === 'undead', at: Date.now() });
  });
  H.dead = H.dead.slice(0, 12);
  H.groups = H.groups.filter(g => g.hp.length || (g.batches || []).length);
  const what = `${amount} ${type}${save ? ` · ${HZ_ABN[save]} save DC ${dc}${half ? ' (half on a success)' : ''}` : ''}`;
  H.hurtLast = { what, hit: hitL.length, saved, failed, killed, held, dead, total };
  try { window.diceShareResult && diceShareResult({ kind: 'save', label: `Horde takes ${what}`, expr: `${hitL.length} creature${hitL.length === 1 ? '' : 's'} caught`, total: killed,
    detail: `${save ? `${saved} saved, ${failed} failed · ` : ''}${killed} destroyed${held ? ` · ${held} held on at 1 HP (Undead Fortitude)` : ''}` }); } catch (e) {}
  HZ.ui.msg = ''; _hzSave(); renderHordeTab(); updateHordeTabVisibility();
}

function hzExtinguish(i) {
  const H = hzData(), d = H.dead[i], nec = hzNecro(); if (!d) return;
  const n = Math.max(1, Math.ceil((d.hd || 1) / 2)); let t = 0; for (let j = 0; j < n; j++) t += _hzR(6);
  try { window.diceShareResult && diceShareResult({ kind: 'damage', label: `Extinguish Undead: ${d.name} explodes`, expr: `${n}d6 necrotic`, total: t,
    detail: `10-ft Emanation · Dexterity save DC ${nec ? nec.dc : '?'}${_bt('002511f4')}` }); } catch (e) {}
  d.n--; if (d.n <= 0) H.dead.splice(i, 1);
  HZ.ui.msg = `${d.name} explodes: ${t} Necrotic damage (${n}d6) to each creature within 10 ft · Dexterity save DC ${nec ? nec.dc : '?'} for half.`;
  _hzSave(); renderHordeTab();
}
function hzHarvest(gid) {
  const H = hzData(), g = H.groups.find(x => x.id === gid), nec = hzNecro(); if (!g || !g.hp.length || !nec) return;
  let w = 0; g.hp.forEach((v, i) => { if (v < g.hp[w]) w = i; }); g.hp.splice(w, 1); g.tmp.splice(w, 1); _hzDropFromBatches(g, 1);
  H.dead.unshift({ name: g.name, n: 1, hd: g.hd, undead: true, at: Date.now() }); H.dead = H.dead.slice(0, 12);
  const curEl = document.getElementById('hp-current'), max = +currentChar.hp_max || parseInt(document.getElementById('hp-max')?.value) || 0;
  const cur = Math.min(max || Infinity, (+currentChar.hp_current || 0) + nec.lv);
  currentChar.hp_current = cur; if (curEl) curEl.value = cur; try { clampCurrentHP(); } catch (e) {}
  H.groups = H.groups.filter(x => x.hp.length || (x.batches || []).length);
  HZ.ui.msg = `Harvest Undead: one ${g.name} destroyed, you regain ${nec.lv} Hit Points (now ${cur}).`;
  _hzSave(); renderHordeTab();
}
function hzBolster() {
  const H = hzData(), nec = hzNecro(); if (!nec || H.bolUsed) return; let n = 0; H.bolUsed = true;
  H.groups.forEach(g => { if (g.type !== 'undead' || !g.necroSpell) return; g.tmp = g.hp.map((_, i) => Math.max(g.tmp[i] || 0, nec.lv)); n += g.hp.length; });
  HZ.ui.msg = `Bolster Undead: ${n} undead gain ${nec.lv} Temporary Hit Points (once per Long Rest).`; _hzSave(); renderHordeTab();
}
function hzHeal(gid) {
  const H = hzData(), g = H.groups.find(x => x.id === gid); if (!g) return;
  const amt = parseInt(prompt(`Heal how much?${(hzNecro() || {}).au ? ' (Undead Vitality: the level of the spell slot you used + your Wizard level)' : ''}`, '') || '0'); if (!(amt > 0)) return;
  const n = parseInt(prompt('How many of them? (most wounded first)', '1') || '0'); if (!(n > 0)) return;
  g.hp.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).slice(0, n).forEach(([, i]) => { g.hp[i] = Math.min(g.hpMax, g.hp[i] + amt); });
  _hzSave(); renderHordeTab();
}
function hzRemove(gid, uncontrolledOnly) {
  const H = hzData(), g = H.groups.find(x => x.id === gid); if (!g) return;
  const n = uncontrolledOnly ? g.hp.length - hzControlled(g) : parseInt(prompt(`Remove how many ${g.name}? (they leave the horde; no rolls)`, String(g.hp.length)) || '0');
  if (!(n > 0)) return;
  for (let i = 0; i < Math.min(n, g.hp.length); i++) { let w = 0; g.hp.forEach((v, j) => { if (v < g.hp[w]) w = j; }); g.hp.splice(w, 1); g.tmp.splice(w, 1); }
  if (uncontrolledOnly) g.batches = (g.batches || []).filter(b => b.kind !== 'control' || b.at + b.h > H.clock); else _hzDropFromBatches(g, n);
  H.groups = H.groups.filter(x => x.hp.length || (x.batches || []).length);
  _hzSave(); renderHordeTab(); updateHordeTabVisibility();
}
function hzReassert() {
  const H = hzData(), U = HZ.ui, sp = HZ_SPELLS[U.src]; if (!sp || sp.kind !== 'control') return;
  const nec = hzNecro(), eff = +U.slot + (U.src === 'animate_dead' && nec && nec.thralls && U.thralls ? 1 : 0);
  let left = sp.reassert ? sp.reassert(eff) : U.src === 'animate_dead' ? 4 + 2 * (eff - 3) : ({ 6: 3, 7: 4, 8: 5, 9: 6 }[Math.min(9, eff)] || 3);
  const all = [];
  H.groups.forEach(g => (g.batches || []).forEach(b => { if (b.spell === U.src && b.kind === 'control' && b.at + b.h > H.clock) all.push({ g, b }); }));
  all.sort((a, b) => (a.b.at + a.b.h) - (b.b.at + b.b.h));
  let done = 0;
  for (const { g, b } of all) { if (left <= 0) break; const cost = U.src === 'create_undead' ? hzCuCost(g.k, eff) : 1, x = Math.min(Math.floor(left / cost), b.n); if (x <= 0) continue; b.n -= x; left -= x * cost; done += x; g.batches.push({ n: x, at: H.clock, h: sp.hours, kind: 'control', spell: U.src, lv: eff }); }
  H.groups.forEach(g => { g.batches = (g.batches || []).filter(b => b.n > 0); });
  HZ.ui.msg = done ? `${sp.name} (level ${eff}): control reasserted over ${done} creature${done === 1 ? '' : 's'} for another 24 hours (those closest to running out first). Spend the slot on your Spells tab.`
    : all.length ? `A level ${eff} ${sp.name} can’t keep control of these creatures: use a higher slot.` : `Nothing to reassert: ${sp.name} only reasserts control over creatures still under your control.`;
  _hzSave(); renderHordeTab();
}
async function hzCast() {
  const U = HZ.ui, sp = HZ_SPELLS[U.src]; if (!sp) return;
  const nec = hzNecro(), slot = +U.slot, eff = slot + (U.src === 'animate_dead' && nec && nec.thralls && U.thralls ? 1 : 0);
  const want = sp.forms.map(k => [k, Math.max(0, parseInt(U.counts[U.src + ':' + k]) || 0)]).filter(([, n]) => n);
  const cap = hzCastCap(U.src, eff);
  const used = want.reduce((t, [k, n]) => t + n * (U.src === 'create_undead' ? hzCuCost(k, eff) : 1), 0);
  if (!want.length) { HZ.ui.msg = 'Choose how many of each creature.'; renderHordeTab(); return; }
  if (used > cap.n) { HZ.ui.msg = `Too many: ${cap.text}.`; renderHordeTab(); return; }
  HZ.ui.busy = true; renderHordeTab();
  try {
    for (const [k, n] of want) { const sb = await hzStatblock(k); hzAdd(sb, U.src, n, { lv: eff }); }
    const H = hzData(); HZ.ui.counts = {}; HZ.ui.add = false;
    HZ.ui.msg = `${sp.name} at level ${eff}${eff !== slot ? ' (Undead Thralls +1)' : ''}: ${want.map(([k, n]) => `${n} ${(HZ.sbCache[k] || {}).name || k.split('|')[0]}`).join(', ')} added, ${sp.kind === 'ends' ? 'for 1 hour (Concentration)' : 'under your control for 24 hours'}. Spend the slot on your Spells tab${U.src === 'animate_dead' && nec && nec.thralls ? ' (or your free Undead Thralls casting)' : ''}.`;
  } catch (e) { HZ.ui.msg = String(e.message || e); }
  HZ.ui.busy = false; _hzSave(); renderHordeTab(); updateHordeTabVisibility();
}
function _hzSpellAtk() { try { const sc = getPrimarySpellcasting(); return abilityMod(getAbilities()[sc.ability]) + getProf() + (typeof getSpellAtkBonus === 'function' ? getSpellAtkBonus() || 0 : 0); } catch (e) { return 0; } }
function hzSummonSpells() {
  const have = _hzSpellKeys();
  return Object.entries(typeof SUMMON_SPELL_DEFS !== 'undefined' ? SUMMON_SPELL_DEFS : {}).filter(([k, d]) => d && !d.noStatBlock && !HZ_SPELLS[k] && typeof d.attacks === 'function' && have.has(k)).map(([k, d]) => [k, d]);
}
function hzFromSummon(key, lv, form) {
  const d = SUMMON_SPELL_DEFS[key], v = x => typeof x === 'function' ? x(lv, form) : x;
  const sc = v(d.scores) || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, mod = _hzCastMod(), atk = _hzSpellAtk();
  const attacks = (v(d.attacks) || []).map(a => { const raw = String(a.dmg || '').replace(/\s/g, ''), inner = (/\(([^)]*)\)/.exec(raw) || [])[1] || raw, m = /^(\d+)d(\d+)([+-]\d+)?/.exec(inner) || [];
    const plusMod = /spellcasting ability modifier/i.test(a.note || '');
    return { name: a.name, bonus: a.bonus == null ? atk : +a.bonus, ranged: /\d{2,}\s*ft/.test(a.range || '') && !/^5 ft/.test(a.range || ''), range: a.range || '',
      parts: [{ n: +m[1] || 0, die: +m[2] || 0, mod: (m[3] ? +m[3] : 0) + (plusMod ? mod : 0), type: String(a.type || '').toLowerCase().split(/[\s(,]/)[0] || 'force' }].concat(
        [...String(a.note || '').matchAll(/plus\s+\d+\s*\((\d+)d(\d+)\s*(?:\+\s*(\d+))?\)\s*([A-Za-z]+)/gi)].map(x => ({ n: +x[1], die: +x[2], mod: +x[3] || 0, type: x[4].toLowerCase() }))), note: plusMod ? '' : a.note || '', per: 0 }; });
  if (attacks.length) attacks[0].per = Math.max(1, typeof d.multiattack === 'function' ? d.multiattack(lv, form) || 1 : 1);
  const saves = {}; HZ_AB.forEach(a => { saves[a] = Math.floor(((sc[a] || 10) - 10) / 2); });
  return { k: 'summon:' + key + ':' + (form || '') + ':' + lv, name: (d.creatureName || d.name) + (form ? ` (${form})` : ''), type: String(v(d.type) || '').toLowerCase().split(/[\s,]/)[0],
    ac: parseInt(v(d.ac)) || 10, hp: parseInt(v(d.hp)) || 1, hd: Math.max(1, Math.round((parseInt(v(d.hp)) || 1) / 5.5)), saves, vul: _hzTypes(v(d.vulnerabilities)), res: _hzTypes(v(d.resistances)),
    imm: _hzTypes(v(d.immunities)), fort: false, attacks, other: [] };
}
function hzCastSummon() {
  const U = HZ.ui, key = U.sumK, d = SUMMON_SPELL_DEFS[key]; if (!d) return;
  const lv = Math.max(d.minSlot || 1, +U.slot || d.minSlot || 1), form = U.sumF || (d.forms || [])[0] || '', n = Math.max(1, parseInt(U.sumN) || 1);
  const sb = hzFromSummon(key, lv, form), H = hzData(), nec = hzNecro();
  const g = hzGroupOf(sb, 'summon:' + key);
  if (key === 'summon_undead') { g.necroSpell = true; if (nec && nec.fort) g.hpB = nec.fort; }
  for (let i = 0; i < n; i++) { g.hp.push(sb.hp + (g.hpB || 0)); g.tmp.push(0); }
  g.hpMax = sb.hp + (g.hpB || 0);
  g.batches.push({ n, at: H.clock, h: 1, kind: 'ends', spell: key, lv });
  HZ.ui.msg = `${n} × ${sb.name} (level ${lv}) added for 1 hour (Concentration)${g.hpB ? `, +${g.hpB} HP each (Undead Fortitude)` : ''}.`;
  _hzSave(); renderHordeTab(); updateHordeTabVisibility();
}
function hzCastCap(src, eff) {
  if (HZ_SPELLS[src] && HZ_SPELLS[src].cap) return HZ_SPELLS[src].cap(eff);
  if (src === 'animate_dead') { const n = 1 + 2 * (eff - 3); return { n, text: `level ${eff} animates up to ${n}` }; }
  if (src === 'danse_macabre') { const n = 5 + 2 * (eff - 5); return { n, text: `level ${eff} animates up to ${n}` }; }
  const lv = Math.min(9, eff); const g = { 6: 3, 7: 4, 8: 5, 9: 6 }[lv] || 3;
  return { n: g, text: lv >= 9 ? 'level 9: 6 Ghouls, 3 Ghasts or Wights, or 2 Mummies' : lv >= 8 ? 'level 8: 5 Ghouls, or 2 Ghasts or Wights' : `level ${lv}: ${g} Ghouls` };
}
function hzCuCost(k, eff) {   // Create Undead's options, counted in "Ghoul places" for the cap
  const lv = Math.min(9, eff); if (/ghoul/.test(k)) return 1;
  if (/mummy/.test(k)) return lv >= 9 ? 3 : 99;
  return lv >= 9 ? 2 : lv >= 8 ? 2.5 : 99;
}
async function hzAddCreature() {
  const U = HZ.ui, k = U.findK, n = Math.max(1, parseInt(U.findN) || 1); if (!k) { HZ.ui.msg = 'Pick a creature from the list.'; renderHordeTab(); return; }
  HZ.ui.busy = true; renderHordeTab();
  try { const sb = await hzStatblock(k); hzAdd(sb, 'creature', n); HZ.ui.msg = `${n} ${sb.name} added.`; HZ.ui.find = ''; HZ.ui.findK = ''; }
  catch (e) { HZ.ui.msg = String(e.message || e); }
  HZ.ui.busy = false; _hzSave(); renderHordeTab(); updateHordeTabVisibility();
}
function hzFind(v) {
  HZ.ui.find = v; const L = _VB.list || []; const q = v.trim().toLowerCase();
  const hit = L.filter(x => String(x.n).toLowerCase().includes(q)).sort((a, b) => (String(a.n).toLowerCase() === q ? -1 : 0) - (String(b.n).toLowerCase() === q ? -1 : 0) || String(a.n).length - String(b.n).length).slice(0, 30);
  const dl = document.getElementById('hz-find-list'); if (dl) dl.innerHTML = hit.map(x => `<option value="${_hzE(x.n + ' (' + (x.a || x.s || '') + ')')}"></option>`).join('');
  const ex = hit.find(x => (x.n + ' (' + (x.a || x.s || '') + ')') === v) || (q && L.find(x => String(x.n).toLowerCase() === q && /MM'25|XMM/.test(x.a || x.s || ''))) || (q && L.find(x => String(x.n).toLowerCase() === q));
  HZ.ui.findK = ex ? ex.k : '';
}

// ── setters from the page ─────────────────────────────────────────────────
function hzSet(path, v) {   // 'opt.adv', 't.<id>.ac', 'g.<id>.adv', 'g.<id>.a.<i>.per', 'u.slot'
  const H = hzData(), p = path.split('.');
  if (p[0] === 'opt') H.opt[p[1]] = v;
  else if (p[0] === 't') { const t = H.targets.find(x => x.id === p[1]); if (t) t[p[2]] = v; }
  else if (p[0] === 'g') { const g = H.groups.find(x => x.id === p[1]); if (!g) return; if (p[2] === 'a') g.attacks[+p[3]][p[4]] = v; else g[p[2]] = v; }
  else if (p[0] === 'u') { HZ.ui[p[1]] = v; if (p[1] === 'sumK') HZ.ui.sumF = ''; }
  else if (p[0] === 'h') { HZ.ui.h = HZ.ui.h || {}; HZ.ui.h[p[1]] = v; }
  if (p[0] !== 'u' && p[0] !== 'h') _hzSave();
}
function hzRerender(path, v) { hzSet(path, v); renderHordeTab(); }
function hzTarget(add, id) {
  const H = hzData();
  if (add) H.targets.push({ id: _hzId(), name: 'Target ' + (H.targets.length + 1), ac: 15, hp: '', adv: '', cap: '', res: '', imm: '', vul: '', on: true });
  else H.targets = H.targets.filter(t => t.id !== id);
  _hzSave(); renderHordeTab();
}

// ── the page ──────────────────────────────────────────────────────────────
function _hzHpLine(g) {
  const full = g.hp.filter(v => v >= g.hpMax).length, hurt = g.hp.filter(v => v < g.hpMax).sort((a, b) => a - b);
  const tmp = g.tmp.filter(Boolean).length;
  return `${full} unhurt${hurt.length ? ` · ${hurt.length} wounded (${hurt.slice(0, 12).join(', ')}${hurt.length > 12 ? ' …' : ''} HP)` : ''}${tmp ? ` · ${tmp} with Temp HP` : ''}`;
}
function _hzBatchLine(g) {
  const H = hzData(); if (!(g.batches || []).length) return '';
  return g.batches.slice().sort((a, b) => (a.at + a.h) - (b.at + b.h)).map(b => {
    const left = b.at + b.h - H.clock, sp = HZ_SPELLS[b.spell] || (typeof SUMMON_SPELL_DEFS !== 'undefined' && SUMMON_SPELL_DEFS[b.spell]) || {};
    const cls = left <= 0 ? 'hz-bad' : left <= (b.kind === 'ends' ? 0.5 : 4) ? 'hz-warn' : '';
    return `<span class="hz-chip ${cls}">${b.n} · ${_hzE(sp.name || '')} ${b.lv ? 'L' + b.lv : ''} · ${left <= 0 ? (b.kind === 'ends' ? 'ended' : 'NOT controlled') : `${left} h left`}</span>`;
  }).join('');
}
function renderHordeTab() {
  const el = document.getElementById('horde-root'); if (!el || !currentChar) return;
  const H = hzData(), U = HZ.ui, nec = hzNecro(), O = H.opt;
  const alive = H.groups.reduce((t, g) => t + g.hp.length, 0), ctrl = H.groups.reduce((t, g) => t + hzControlled(g), 0);
  const soon = H.groups.flatMap(g => (g.batches || []).filter(b => b.kind === 'control' || b.kind === 'ends').map(b => b.at + b.h - H.clock)).filter(x => x > 0).sort((a, b) => a - b)[0];
  const sel = (path, val, opts, re) => `<select onchange="${re ? 'hzRerender' : 'hzSet'}('${path}',this.value)">${opts.map(([v, t]) => `<option value="${v}" ${String(val) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const num = (path, val, w, ph) => `<input type="number" style="width:${w || 56}px" value="${_hzE(val)}" placeholder="${ph || ''}" onchange="hzSet('${path}',this.value)">`;
  const txt = (path, val, w, ph) => `<input type="text" style="width:${w || 120}px" value="${_hzE(val)}" placeholder="${ph || ''}" onchange="hzSet('${path}',this.value)">`;
  const ADV = [['', 'Normal'], ['adv', 'Advantage'], ['dis', 'Disadvantage']];

  // header and clock
  let h = `<div class="hz-head"><div><div class="hz-title">Horde</div>
    <div class="hz-sub">${alive ? `<b>${alive}</b> creature${alive === 1 ? '' : 's'} in ${H.groups.length} group${H.groups.length === 1 ? '' : 's'}${ctrl < alive ? ` · <span class="hz-bad">${alive - ctrl} not under your control</span>` : ''}${soon != null ? ` · next to run out in <b>${soon} h</b>` : ''}` : 'No creatures yet. Cast a spell below, or add any creature from the bestiary.'}</div></div>
    <div class="hz-clock"><span title="In-game time for the horde's control timers. A Long Rest on the sheet moves it on 8 hours.">Time: <b>${_hzWhen(H.clock)}</b></span>
      <button class="tbtn" onclick="hzAdvance(1)">+1 h</button><button class="tbtn" onclick="hzAdvance(8)">+8 h</button><button class="tbtn" onclick="hzAdvance(24)">+1 day</button>
      <button class="tbtn" title="Move time back an hour (to undo a mistake)" onclick="hzAdvance(-1)">−1 h</button></div></div>`;
  if (nec && nec.au && nec.lv >= 6) h += `<div class="hz-necro">Necromancer ${nec.lv}: ${nec.book ? `<b>Undead Fortitude</b> +${nec.fort} HP on undead from your Necromancy spells · <b>Withering Strike</b> +${nec.wither} Necrotic on each hit (ignores Necrotic resistance: Overwhelming Necrosis) · ` : ''}<b>Undead Thralls</b> +1 Animate Dead level${nec.master ? ` · <button class="tbtn" ${H.bolUsed ? 'disabled title="Used: back after a Long Rest"' : ''} onclick="hzBolster()">Bolster Undead (+${nec.lv} Temp HP to all)${H.bolUsed ? ', used' : ''}</button>` : ''}
    ${isSimulacrum() ? '' : `<div class="hz-row"><label title="Undead Fortitude, Withering Strike, Overwhelming Necrosis, Bolster Undead and Extinguish Undead work only while you hold your spellbook"><input type="checkbox" ${nec.book ? 'checked' : ''} onchange="hzRerender('opt.book',this.checked)"> Holding your spellbook</label>${nec.book ? '' : '<span class="hz-note">Without it: no extra Hit Points on new undead, no Withering Strike, no Bolster or Extinguish.</span>'}</div>`}</div>`;
  if (U.msg) h += `<div class="hz-msg">${_hzE(U.msg)} <a href="#" onclick="HZ.ui.msg='';renderHordeTab();return false">✕</a></div>`;

  // add / cast
  const sp = HZ_SPELLS[U.src], eff = +U.slot + (U.src === 'animate_dead' && nec && nec.thralls && U.thralls ? 1 : 0);
  h += `<div class="hz-box"><div class="hz-bh"><b>Add creatures</b><button class="tbtn" onclick="HZ.ui.add=!HZ.ui.add;renderHordeTab()">${U.add ? 'Hide' : 'Show'}</button></div>`;
  if (U.add) {
    const sums = hzSummonSpells();
    h += `<div class="hz-row">${sel('u.src', U.src, Object.entries(HZ_SPELLS).filter(([k, x]) => !x.when || x.when()).map(([k, x]) => [k, x.name]).concat(sums.length ? [['summon', 'A Summon spell (' + sums.map(([, d]) => d.name).join(', ') + ')']] : []).concat([['creature', 'Any creature (bestiary)']]), true)}`;
    if (U.src === 'summon' && sums.length) {
      if (!sums.some(([k]) => k === U.sumK)) { U.sumK = sums[0][0]; U.sumF = ''; }
      const d = SUMMON_SPELL_DEFS[U.sumK]; if (+U.slot < (d.minSlot || 1)) U.slot = d.minSlot || 1;
      h += ` ${sel('u.sumK', U.sumK, sums.map(([k, x]) => [k, x.name]), true)} at level ${sel('u.slot', U.slot, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(l => l >= (d.minSlot || 1)).map(l => [l, l]), true)}
        ${(d.forms || []).length ? sel('u.sumF', U.sumF || d.forms[0], d.forms.map(f => [f, f])) : ''} × <input type="number" min="1" style="width:56px" value="${_hzE(U.sumN || 1)}" onchange="HZ.ui.sumN=this.value">
        <button class="vt-give" style="flex:none;padding:6px 14px" onclick="hzCastSummon()">Add</button></div>
        <div class="hz-row hz-note">Each casting makes one; add several if you have several going (other casters, a Staff, a Scroll). They last 1 hour (Concentration). Numbers as on your Summon tab.</div>`;
    } else if (sp) {
      if (+U.slot < sp.min) U.slot = sp.min;
      h += ` at level ${sel('u.slot', U.slot, [3, 4, 5, 6, 7, 8, 9].filter(l => l >= sp.min).map(l => [l, l]), true)}`;
      if (U.src === 'animate_dead' && nec && nec.thralls) h += ` <label><input type="checkbox" ${U.thralls ? 'checked' : ''} onchange="hzRerender('u.thralls',this.checked)"> Undead Thralls (+1 level)</label>`;
      h += `</div><div class="hz-row hz-note">${_hzE(hzCastCap(U.src, eff).text)}${eff !== +U.slot ? ` (effective level ${eff})` : ''}. ${sp.kind === 'ends' ? 'Lasts 1 hour (Concentration); they add your spellcasting modifier (+' + _hzCastMod() + ') to attack and damage rolls.' : 'Under your control for 24 hours.'}${nec && nec.fort ? ` Each gets +${nec.fort} HP (Undead Fortitude).` : ''}</div><div class="hz-row">`;
      sp.forms.forEach(k => { const nm = (sp.labels || {})[k] || (k.split('|')[0][0].toUpperCase() + k.split('|')[0].slice(1) + 's'); h += `<label class="hz-cnt">${_hzE(nm)} <input type="number" min="0" style="width:56px" value="${_hzE(U.counts[U.src + ':' + k] || '')}" onchange="HZ.ui.counts['${U.src}:${k}']=this.value"></label>`; });
      h += `<button class="vt-give" style="flex:none;padding:6px 14px" ${U.busy ? 'disabled' : ''} onclick="hzCast()">${U.busy ? 'Loading stat blocks…' : 'Cast: add them'}</button>`;
      if (sp.kind === 'control') h += `<button class="tbtn" onclick="hzReassert()" title="Cast it again to keep control for another 24 hours instead of animating new ones">Cast to reassert control</button>`;
      h += `</div>`;
    } else {
      if (!_VB.list && !_VB.loading) { _vBeastLoad().then(() => { if (HZ.ui.add && HZ.ui.src === 'creature') renderHordeTab(); }); }
      h += ` <input type="text" list="hz-find-list" style="width:220px" placeholder="${_VB.list ? 'Search the bestiary…' : 'Loading the bestiary…'}" value="${_hzE(U.find)}" oninput="hzFind(this.value)"><datalist id="hz-find-list"></datalist>
        × <input type="number" min="1" style="width:56px" value="${_hzE(U.findN)}" onchange="HZ.ui.findN=this.value">
        <button class="vt-give" style="flex:none;padding:6px 14px" ${U.busy ? 'disabled' : ''} onclick="hzAddCreature()">${U.busy ? 'Loading…' : 'Add'}</button></div>
        <div class="hz-row hz-note">For creatures without a timer (Conjure Animals, a summoned pack, hirelings…). Remove them when the spell ends.</div>`;
    }
  }
  h += `</div>`;

  // groups
  H.groups.forEach(g => {
    const c = hzControlled(g), un = g.hp.length - c, open = !!U.open[g.id];
    h += `<div class="hz-card"><div class="hz-ch"><div><b>${_hzE(g.name)}</b> × ${g.hp.length}${HZ_SPELLS[g.src] ? ` <span class="hz-tag">${_hzE(HZ_SPELLS[g.src].name)}</span>` : ''}
        <div class="hz-small">AC ${g.ac} · HP ${g.hpMax}${g.hpB ? ` (incl. +${g.hpB})` : ''} each · ${_hzHpLine(g)}${g.fort ? ' · Undead Fortitude' : ''}${g.split ? ' · Splintered Summons' : ''}${g.durable ? ' · Durable Summons (resists all but force, necrotic, psychic, radiant while it has Temp HP)' : ''}${g.vul.length ? ` · vulnerable: ${g.vul.join(', ')}` : ''}${g.res.length ? ` · resists: ${g.res.join(', ')}` : ''}${g.imm.length ? ` · immune: ${g.imm.join(', ')}` : ''}</div>
        <div class="hz-chips">${_hzBatchLine(g)}</div></div>
      <div class="hz-acts"><label title="Include this group in the next horde attack"><input type="checkbox" ${g.attackOn === false ? '' : 'checked'} onchange="hzRerender('g.${g.id}.attackOn',this.checked)"> attacks</label>
        <button class="tbtn" onclick="HZ.ui.open['${g.id}']=!HZ.ui.open['${g.id}'];renderHordeTab()">${open ? 'Less' : 'Attacks & more'}</button></div></div>`;
    if (un > 0) h += `<div class="hz-row hz-bad">${un} no longer under your control: they won't attack for you (the DM runs them). <button class="tbtn" onclick="hzRemove('${g.id}',true)">Remove them</button></div>`;
    if (open) {
      h += `<div class="hz-row"><span class="hz-note">Each turn, each one makes:</span>`;
      g.attacks.forEach((a, i) => { h += `<label class="hz-cnt">${num(`g.${g.id}.a.${i}.per`, a.per, 46)} ${_hzE(a.name)} <span class="hz-note">(${_hzSign(a.bonus + (g.atkB || 0))}, ${a.parts.map(p => (p.n ? `${p.n}d${p.die}` : '') + (p.mod || (g.dmgB && p === a.parts[0]) ? (p.n ? _hzSign((p.mod || 0) + (p === a.parts[0] ? g.dmgB || 0 : 0)) : p.mod) : '') + ' ' + p.type).join(' + ')}${a.range ? ', ' + _hzE(a.range) : ''})</span></label>`; });
      h += `</div>${g.other.length ? `<div class="hz-row hz-note">Not rolled here (see its stat block in the Vault): ${_hzE(g.other.join(', '))}</div>` : ''}
        <div class="hz-row">Advantage for this group ${sel(`g.${g.id}.adv`, g.adv, ADV)} · Attack with ${num(`g.${g.id}.useN`, g.useN || '', 60, 'all')} of them
          <button class="tbtn" onclick="hzHeal('${g.id}')">Heal…</button><button class="tbtn" onclick="hzRemove('${g.id}')">Remove…</button>
          ${nec && nec.harvest && g.type === 'undead' ? `<button class="tbtn" title="Reaction when you become Bloodied: destroy one, regain ${nec.lv} HP" onclick="hzHarvest('${g.id}')">Harvest Undead</button>` : ''}</div>`;
      g.attacks.forEach(a => { if (a.note) h += `<div class="hz-row hz-note"><b>${_hzE(a.name)}:</b> ${_hzE(a.note)}</div>`; });
    }
    h += `</div>`;
  });

  // attack
  h += `<div class="hz-box"><div class="hz-bh"><b>Attack</b><span class="hz-note">Targets in order: attackers fill the first one, move on when it drops, or when it has as many attackers as it can take.</span></div>`;
  H.targets.forEach((t, i) => {
    h += `<div class="hz-row hz-tgt"><input type="checkbox" title="Attack this target" ${t.on === false ? '' : 'checked'} onchange="hzSet('t.${t.id}.on',this.checked)">${txt(`t.${t.id}.name`, t.name, 130)}
      AC ${num(`t.${t.id}.ac`, t.ac, 52)} HP ${num(`t.${t.id}.hp`, t.hp, 64, '?')} at most ${num(`t.${t.id}.cap`, t.cap, 52, 'any')} attackers ${sel(`t.${t.id}.adv`, t.adv, ADV)}
      <details class="hz-det"><summary>resist…</summary>Resists ${txt(`t.${t.id}.res`, t.res, 120, 'e.g. piercing')} Immune ${txt(`t.${t.id}.imm`, t.imm, 100)} Vulnerable ${txt(`t.${t.id}.vul`, t.vul, 100)}</details>
      <button class="tbtn" title="Remove target" onclick="hzTarget(false,'${t.id}')">✕</button></div>`;
  });
  h += `<div class="hz-row"><button class="tbtn" onclick="hzTarget(true)">+ Target</button></div>
    <div class="hz-row">All attacks: ${sel('opt.adv', O.adv, ADV)} <label><input type="checkbox" ${O.bless ? 'checked' : ''} onchange="hzSet('opt.bless',this.checked)"> Bless (+1d4)</label>
      to hit ${num('opt.hitB', O.hitB || '', 52, '+0')} extra damage on a hit ${txt('opt.dmgX', O.dmgX, 130, 'e.g. 1d4 radiant')}
      ${nec && nec.wither ? `<label title="Withering Strike works on Undead you control within 60 ft of you"><input type="checkbox" ${O.wither ? 'checked' : ''} onchange="hzSet('opt.wither',this.checked)"> Withering Strike (+${nec.wither} necrotic, within 60 ft)</label>` : ''}</div>
    <div class="hz-row"><button class="vt-give hz-go" onclick="hzRollAttack()">⚔ Roll the horde's attacks</button><span class="hz-note">Natural 20 always hits and crits; natural 1 always misses. Each target's HP goes down as it's hit. Results go to the party roll log.</span></div>`;
  if (H.last) {
    const L = H.last;
    h += `<div class="hz-res">${L.res.filter(r => r.atk).map(r => `<div class="hz-rc ${r.down ? 'hz-down' : ''}"><div class="hz-rt">${_hzE(r.name)} <span class="hz-note">AC ${r.ac}</span>${r.down ? ' <span class="hz-tag hz-bad">DOWN</span>' : ''}</div>
        <div class="hz-big">${r.total} <span>damage</span></div>
        <div class="hz-small">${r.who} attacker${r.who === 1 ? '' : 's'} · <b>${r.hit}</b> of ${r.atk} hit${r.crit ? ` · <b>${r.crit}</b> crit` : ''}${r.nat1 ? ` · ${r.nat1} nat 1` : ''}${r.left != null ? ` · ${r.left} HP left` : ''}</div>
        <div class="hz-small">${Object.entries(r.dmg).filter(([, v]) => v).map(([k, v]) => `${v} ${k}`).join(' + ') || '—'}</div>
        ${(r.rows || (HZ.rows || {})[r.id]) ? `<details class="hz-det"><summary>every roll</summary><div class="hz-rolls">${(r.rows || HZ.rows[r.id]).map(x => `<div class="${x.crit ? 'hz-crit' : x.hit ? 'hz-hit' : 'hz-miss'}">${_hzE(x.g)} · ${_hzE(x.a)}: ${x.d.length > 1 ? `[${x.d.join(', ')}]` : x.d[0]} → ${x.tot} ${x.crit ? 'CRIT' : x.hit ? 'hit' : 'miss'}${x.hit ? ` · ${x.dmg}` : ''}</div>`).join('')}</div></details>` : ''}</div>`).join('')}
      ${L.idle ? `<div class="hz-rc"><div class="hz-rt">No target</div><div class="hz-small">${L.idle} creature${L.idle === 1 ? '' : 's'} had no target left to attack (every target was down or full).</div></div>` : ''}</div>`;
  }
  h += `</div>`;

  // the horde takes damage
  const HU = U.h || (U.h = { g: 'all', n: '', pick: 'wounded', amt: '', type: 'fire', save: 'dex', dc: 15, half: true, crit: false });
  h += `<div class="hz-box"><div class="hz-bh"><b>The horde takes damage</b><span class="hz-note">A Fireball, a breath weapon, one big hit… each creature caught rolls its own save.</span></div>
    <div class="hz-row">${sel('h.g', HU.g, [['all', 'Any group']].concat(H.groups.map(g => [g.id, g.name + (HZ_SPELLS[g.src] ? ' (' + HZ_SPELLS[g.src].name + ')' : '')])))}
      how many ${num('h.n', HU.n, 60, 'all')} ${sel('h.pick', HU.pick, [['wounded', 'most wounded first'], ['healthy', 'healthiest first'], ['random', 'at random']])}</div>
    <div class="hz-row">Damage ${txt('h.amt', HU.amt, 90, '28 or 8d6')} ${sel('h.type', HU.type, HZ_TYPES.map(t => [t, t]))}
      save ${sel('h.save', HU.save, [['', 'none']].concat(HZ_AB.map(a => [a, HZ_ABN[a]])))} DC ${num('h.dc', HU.dc, 52)}
      <label><input type="checkbox" ${HU.half !== false ? 'checked' : ''} onchange="hzSet('h.half',this.checked)"> half on a success</label>
      <label title="A Critical Hit stops Undead Fortitude"><input type="checkbox" ${HU.crit ? 'checked' : ''} onchange="hzSet('h.crit',this.checked)"> critical hit</label>
      <button class="vt-give" style="flex:none;padding:6px 14px" onclick="hzHurt()">Apply</button></div>`;
  if (H.hurtLast) { const X = H.hurtLast; h += `<div class="hz-row hz-small">Last: <b>${_hzE(X.what)}</b> · ${X.hit} caught${X.saved || X.failed ? ` · ${X.saved} saved, ${X.failed} failed` : ''} · <b>${X.killed} destroyed</b>${X.held ? ` · ${X.held} held on at 1 HP` : ''}</div>`; }
  if (nec && nec.master && H.dead.some(d => d.undead)) {
    h += `<div class="hz-row hz-note">Extinguish Undead: make a destroyed undead explode (Dexterity save DC ${nec.dc} for half).</div><div class="hz-row">${H.dead.map((d, i) => d.undead ? `<button class="tbtn" onclick="hzExtinguish(${i})">💥 ${_hzE(d.name)} ×${d.n} (${Math.max(1, Math.ceil((d.hd || 1) / 2))}d6)</button>` : '').join('')}<button class="tbtn" onclick="hzData().dead=[];_hzSave();renderHordeTab()">Clear</button></div>`;
  }
  h += `</div>`;
  el.innerHTML = h;
  if (U.add && U.src === 'creature' && U.find) hzFind(U.find);
}

// ── tab, page, Long Rest, styles ─────────────────────────────────────────
{
  const st = document.getElementById('tab-summon');
  if (st && !document.getElementById('tab-horde')) st.insertAdjacentHTML('afterend', '<div class="page-tab" id="tab-horde" data-page="horde" data-short="Horde" style="display:none">Horde</div>');
  const sp = document.getElementById('page-summon');
  if (sp && !document.getElementById('page-horde')) sp.insertAdjacentHTML('afterend', `<div class="page" id="page-horde"><div style="padding:16px;max-width:1100px;margin:0 auto"><div id="horde-root"></div></div></div>`);
  const t = document.getElementById('tab-horde'); if (t) t.addEventListener('click', () => switchPage('horde'));
  const _sp = switchPage; switchPage = function (page) { const r = _sp.apply(this, arguments); if (page === 'horde') renderHordeTab(); return r; }; window.switchPage = switchPage;
  const _u = updateSummonTabVisibility; updateSummonTabVisibility = function () { const r = _u.apply(this, arguments); try { updateHordeTabVisibility(); } catch (e) {} return r; }; window.updateSummonTabVisibility = updateSummonTabVisibility;
  const _lr = doLongRest; doLongRest = function () { const sim = typeof isSimulacrum === 'function' && isSimulacrum(), r = _lr.apply(this, arguments); try { if (sim) return r; if (currentChar && currentChar.horde) delete currentChar.horde.bolUsed; if (currentChar && currentChar.horde && (currentChar.horde.groups || []).length) hzAdvance(8); } catch (e) {} return r; }; window.doLongRest = doLongRest;
  const css = document.createElement('style');
  css.textContent = `#horde-root{font-family:var(--font-ui);font-size:max(12.5px,var(--fmin,0px));color:var(--text)}
.hz-head{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px}
.hz-title{font-family:var(--font-heading);font-size:18px;letter-spacing:calc(1px*var(--track,1))}
.hz-sub,.hz-note,.hz-small{color:var(--text3);font-size:max(11.5px,var(--fmin,0px))}.hz-small{color:var(--text2)}
.hz-clock{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.hz-necro,.hz-msg{border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:var(--radius);padding:8px 10px;margin:0 0 10px;background:var(--bg2);line-height:1.6}
.hz-msg{border-left-color:var(--gold,#c9a227)}.hz-msg a{color:var(--text3);text-decoration:none;margin-left:6px}
.hz-box,.hz-card{border:1px solid var(--border);border-radius:var(--radius);padding:10px 12px;margin:0 0 10px;background:var(--bg2)}
.hz-bh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}
.hz-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}
.hz-row input,.hz-row select{background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:6px;padding:4px 6px;font:inherit}
.hz-cnt{display:inline-flex;gap:5px;align-items:center}
.hz-ch{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.hz-acts{display:flex;gap:8px;align-items:center}
.hz-tag{font-size:max(9.5px,var(--fmin,0px));letter-spacing:calc(.5px*var(--track,1));text-transform:var(--caps,uppercase);padding:2px 7px;border-radius:10px;border:1px solid var(--border);color:var(--text2);margin-left:4px}
.hz-chips{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}.hz-chip{font-size:max(10.5px,var(--fmin,0px));padding:2px 8px;border-radius:10px;background:var(--bg3);color:var(--text2)}
.hz-warn{color:var(--gold,#c9a227)!important}.hz-bad{color:var(--red,#d9534f)!important}
.hz-det{display:inline-block}.hz-det summary{cursor:pointer;color:var(--accent);font-size:max(11.5px,var(--fmin,0px))}
.hz-go{flex:none;padding:9px 20px;font-size:max(13px,var(--fmin,0px))}
.hz-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin-top:8px}
.hz-rc{border:1px solid var(--border);border-radius:var(--radius);padding:8px 10px;background:var(--bg)}.hz-rc.hz-down{border-color:var(--red,#d9534f)}
.hz-rt{font-weight:700}.hz-big{font-size:24px;font-weight:700;color:var(--accent)}.hz-big span{font-size:max(11px,var(--fmin,0px));color:var(--text3);font-weight:400}
.hz-rolls{max-height:220px;overflow:auto;font-size:max(11px,var(--fmin,0px));line-height:1.5;margin-top:4px}.hz-hit{color:var(--text)}.hz-miss{color:var(--text3)}.hz-crit{color:var(--accent);font-weight:700}
@media (max-width:600px){.hz-row input[type=text]{width:110px!important}}`;
  document.head.appendChild(css);
}
Object.assign(window, { hzCastSummon, hzSummonSpells, HZ, hzData, hzNecro, renderHordeTab, updateHordeTabVisibility, hordeTabWanted, hzAdvance, hzRollAttack, hzHurt, hzExtinguish, hzHarvest, hzBolster, hzHeal, hzRemove,
  hzReassert, hzCast, hzAddCreature, hzFind, hzSet, hzRerender, hzTarget, hzStatblock, hzFromSb, _hzSave });
