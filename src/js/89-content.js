// ═══════════════════════════════════════════════════════════════════════
// ADD CONTENT: books the player brings in, each one a module that can be switched on and off
// (charsheet-content), so characters and content never slow each other down. Whatever is switched on is put into the sheet's
// own lists, next to the SRD, before the first character opens. The sheet's own entries always win: a name it already has is
// left out. Nothing is uploaded, and the sheet offers no content itself.
// ═══════════════════════════════════════════════════════════════════════
const Content = (() => {
  'use strict';
  const FLAG = { _5e: true, _add: true };
  const NAME = { spell: ['spell', 'spells'], feat: ['feat', 'feats'], background: ['background', 'backgrounds'], race: ['species', 'species'], class: ['class', 'classes'], subclass: ['subclass', 'subclasses'], invocation: ['invocation', 'invocations'], maneuver: ['maneuver', 'maneuvers'], metamagic: ['Metamagic option', 'Metamagic options'], item: ['magic item', 'magic items'], weapon: ['weapon', 'weapons'], armour: ['armor', 'armor'], gear: ['item', 'items of gear'], creature: ['creature', 'creatures'] };
  const ORDER = Object.keys(NAME), PUT = ['spell', 'feat', 'background', 'race', 'class', 'subclass', 'invocation', 'maneuver', 'metamagic', 'weapon', 'armour', 'gear', 'item', 'creature'];
  const lc = s => String(s || '').toLowerCase().trim(), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => n.toLocaleString(), plural = (n, k) => `${num(n)} ${(NAME[k] || [k, k])[n === 1 ? 0 : 1]}`;
  let books = [], note = null, open = null, sure = null, busy = false, kept = new Set();

  // ── kept in the browser ──
  const db = (() => {
    let p = null; const mem = new Map();
    const get = () => p || (p = new Promise(res => { let r; try { r = indexedDB.open('charsheet-content', 1); } catch (e) { return res(null); } r.onupgradeneeded = () => r.result.createObjectStore('books', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }));
    const run = async (mode, fn, plan) => { const d = await get(); if (!d) return plan(); return new Promise((res, rej) => { const t = d.transaction('books', mode), q = fn(t.objectStore('books')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error || new Error('This browser has no room left for more content')); }); };
    return { all: () => run('readonly', s => s.getAll(), () => [...mem.values()]), put: b => run('readwrite', s => s.put(b), () => { mem.set(b.id, b); }), del: id => run('readwrite', s => s.delete(id), () => { mem.delete(id); }), clear: () => run('readwrite', s => s.clear(), () => { mem.clear(); }) };
  })();

  // ── into the sheet's lists, and out again ──
  const idOf = (k, e) => k + '|' + lc(k === 'subclass' || k === 'creature' ? e.key || e.k : e.name);
  const LIST = { spell: () => SRD_SPELL_LIST, invocation: () => SRD_INVOCATIONS, maneuver: () => SRD_MANEUVERS, metamagic: () => SRD_METAMAGIC, weapon: () => SRD_WEAPONS, armour: () => SRD_ARMOUR, gear: () => SRD_GEAR, item: () => SRD_MAGIC_ITEMS };
  const TABLE = { background: () => SRD_BACKGROUNDS, race: () => SRD_RACES, class: () => SRD_CLASSES, subclass: () => SRD_SUBCLASSES, feat: () => SRD_FEATS };
  const seen = {};   // names and keys already in a list, so adding thousands of entries stays quick
  // some files write every word of a spell's name with a capital; small words go back to how the books print them
  const tidy = s => String(s || '').replace(/(\S )(Of|The|And|To|From|With|In|Or|Without|Into|On|At|For|A|An)(?= )/g, (m, a, w) => a + w.toLowerCase());
  function put(kind, e) {
    const o = Object.assign({}, e, FLAG); if (kind === 'spell') o.name = tidy(o.name);
    if (LIST[kind]) { const L = LIST[kind](); let S = seen[kind]; if (!S || S.L !== L || S.n !== L.length) { S = seen[kind] = { L, n: L.length, has: new Set() }; for (const x of L) S.has.add('k' + x.key).add('n' + lc(x.clean || x.name)); }
      const n = 'n' + lc(e.name); if ((e.key && S.has.has('k' + e.key)) || S.has.has(n)) return false; L.push(o); S.n = L.length; S.has.add(n).add('n' + lc(o.clean || o.name)); if (e.key) S.has.add('k' + e.key); return true; }
    const T = TABLE[kind] && TABLE[kind](); if (!T) return false;
    if (kind === 'feat') {
      const k = e.key; if (T[k]) return false; T[k] = Object.assign({}, e.feat, FLAG);
      if (/^X?UA/.test(e._b || '') && !/\((UA|Playtest)/i.test(T[k].name || '')) { const z = x => lc(x).replace(/\[.*?\]/g, '').replace(/[^a-z0-9]/g, ''), me = z(T[k].name); if (Object.entries(T).some(([q, x]) => q !== k && z(x.name) === me)) T[k].name += ' (UA)'; } const nm = typeof _feCodeKey === 'function' ? _feCodeKey(e.name) : k;
      if (e.engine) { FEAT_ENGINE[k] = JSON.parse(JSON.stringify(e.engine)); FEAT_ENGINE[k]._add = true; _FE_BY_NAME[_feClean(e.name)] = k; if ((e.engine.picks || []).length && !FEAT_EXTRA_CHOICES[nm]) FEAT_EXTRA_CHOICES[nm] = { type: 'feat_engine', key: k, _add: true }; }
      if (e.asiPool && !FEAT_ASI_CHOICES[nm]) { const p = e.asiPool.slice(); p._add = true; FEAT_ASI_CHOICES[nm] = p; }
      return true;
    }
    if (T[e.key] || (kind !== 'subclass' && !e._own && Object.values(T).some(x => lc(x.name) === lc(e.name)))) return false;
    if (kind === 'class') { T[e.key] = Object.assign(o, { subclasses: [] }); if (!SRD_CLASS_RESOURCES[e.key]) SRD_CLASS_RESOURCES[e.key] = []; if (!SRD_CLASS_CHOICES[e.key]) SRD_CLASS_CHOICES[e.key] = []; return true; }
    if (kind === 'subclass') { const c = SRD_CLASSES[e.cls]; if (!c) return false; o.features = (e.features || []).map(f => Object.assign({}, f)); o.bonusSpells = (e.bonusSpells || []).slice(); if (!(c.subclasses || (c.subclasses = [])).includes(e.name)) c.subclasses.push(e.name); }
    T[e.key] = o; return true;
  }
  // ── modules made for this sheet: entries in its own shapes, with their wiring (what each one does) ──
  // { format: 'charsheet-module', id, name, rows, tables: { TABLE: { key: value } }, lists: { TABLE: [...] }, opts: [...] }
  // Such a file may hold small functions (a summon's numbers, say). They are only ever run when the whole file is one the owner
  // of this sheet has approved: its SHA-256 is listed in data/approved-modules.json. From any other file they are dropped and
  // the rest is cleaned like everything else.
  const APPROVED = new Set((() => { try { return JSON.parse(document.getElementById('data-approved-modules').textContent); } catch (e) { return []; } })());
  const WIRE = new Set(('ACTIVE_EFFECT_DEFS ARCANE_SHOT_DESCS ADEPT_FEAT_CATALOG_KEYS ARTIFICER_PLANS CANTRIPS_KNOWN CANTRIP_DAMAGE CHOICE_OPTION_SPELLS CLASS_ARMOR_TRAINING '
    + 'CLASS_ASI_LEVELS CLASS_BONUS_SPELLS CLASS_CASTER_TYPE CLASS_HIT_DIE CLASS_LANGUAGE_GRANTS CLASS_PREP_FORMULA CLASS_SCALING_TABLES '
    + 'CLASS_SENSE_TABLE CLASS_SKILL_COUNTS CLASS_SKILL_POOLS CLASS_SPELL_ABILITY CLASS_SPELL_TABLE_TYPE CLASS_STARTING_EQUIPMENT CLASS_STARTING_TOOLS '
    + 'CLASS_TOOL_GRANTS CLASS_WEAPON_ARMOR_GRANTS CLASS_WEAPON_ARMOR_GRANTS_SUBCLASS CLASS_WEAPON_PROFS CLASS_WEAPON_PROFS_SUBCLASS COMPANION_DEFS CONDITION_FX '
    + 'CONDITION_INFO DISCIPLINE_DESCS DM_ITEM_FIXES FEATURE_GRANTED_SPELLS FEAT_ASI_CHOICES FEAT_ENGINE FEAT_EXTRA_CHOICES '
    + 'FEAT_RESISTANCE_CHOICES FEAT_RESISTANCE_TABLE FIGHTING_STYLE_DESCS GEAR_FX HZ_FALLBACK HZ_SPELLS ITEM_BASES '
    + 'ITEM_KEY_ALIASES MULTICLASS_PROFICIENCIES ORIGIN_FEATS RACE_SKILL_POOLS RACIAL_BONUS_SPELLS RACIAL_RESOURCES RULES_GLOSSARY '
    + 'SPECIES_MECH SPECIES_MECH2 SPECIES_TEXT SPELL_FEATS SPELL_STORING_ITEMS SPELL_FX SPELL_SLOT_TABLES SPELL_UPCAST '
    + 'SRD_CLASS_CHOICES SRD_CLASS_RESOURCES SRD_FEATS_FULL SRD_LANGUAGE_CATEGORIES SRD_SUBCLASS_RESOURCES SUBCLASS_CONDITION_IMMUNITY_TABLE SUBCLASS_DAMAGE_IMMUNITY_TABLE '
    + 'SUBCLASS_FIXED_GRANTS SUBCLASS_INLINE_TABLES SUBCLASS_RESISTANCE_TABLE SUBCLASS_SENSE_TABLE SUBCLASS_SPELLCASTING SUBCLASS_UNARMORED_DEFENSE SUMMON_CREATURES '
    + 'SUMMON_SPELL_DEFS SUPPLEMENTAL_SUBCLASS_RESOURCES VALUABLES_CATALOG MOUNTS_VEHICLES_CATALOG VERMIN_SWARMS WEAPON_PROPERTIES _FE_BY_NAME').split(' '));
  const tableOf = n => { if (!WIRE.has(n)) return null; try { return (0, eval)(n); } catch (e) { return null; } };
  const sha = async t => { try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } };
  const fnOf = src => { for (const t of [`(${src})`, `(function ${src})`]) try { const f = (0, eval)(t); if (typeof f === 'function') return f; } catch (e) {} console.warn('[content] a function in a module could not be read', src.slice(0, 80)); return undefined; };
  function revive(x, ok) {
    if (Array.isArray(x)) return x.map(y => revive(y, ok)); if (!x || typeof x !== 'object') return x;
    if (typeof x.__fn === 'string') return ok ? fnOf(x.__fn) : undefined;
    if (Array.isArray(x.__set)) return new Set(x.__set);
    const o = {}; for (const [k, v] of Object.entries(x)) {
      if (v && typeof v === 'object' && typeof v.__get === 'string') { if (ok) try { Object.defineProperty(o, k, Object.getOwnPropertyDescriptor((0, eval)(`({${v.__get}})`), k)); } catch (e) { console.warn('[content]', k, e.message); } continue; }
      const y = revive(v, ok); if (y !== undefined || v === undefined) o[k] = y; }
    return o;
  }
  // a stored module: its text is kept as it came, so its fingerprint can be checked every time
  async function openModule(rec) {
    const d = JSON.parse(rec.text), ok = APPROVED.has(await sha(rec.text)), m = revive(ok ? d : ContentRead.clean(d), ok);
    return Object.assign({}, rec, { id: /^[\w':. +-]{1,40}$/.test(d.id) ? d.id : String(m.id || m.name), name: String(m.name || m.id), startsOff: m.startsOff === true, group: typeof m.group === 'string' ? m.group : '', by: m.by || '', native: true, trusted: ok, rows: (m.rows || []).filter(r => r && NAME[r.kind] && r.e && r.e.name).map(r => { r.e._b = /^[\w':. +-]{1,40}$/.test(d.id) ? d.id : String(m.id || m.name); r.e._own = !!r.e.key; return r; }), tables: m.tables || {}, lists: m.lists || {}, opts: m.opts || [], texts: m.texts || {}, patch: m.patch || {}, code: ok && Array.isArray(m.code) ? m.code : [], deep: m.deep || {}, overrides: m.overrides || {}, dm: m.dm || {}, packed: d.creatures && typeof d.creatures.z === 'string' ? { n: +d.creatures.n || 0, z: d.creatures.z, names: (m.creatures.names || []).map(String) } : null, pics: d.pics && typeof d.pics === 'object' ? d.pics : {} });
  }
  const OWN_NAMES = new Set(Object.keys(_FE_BY_NAME));
  // links to pictures a module brings: only plain https addresses, and only for things without a picture of their own
  const PICS = new Map(), okPic = u => typeof u === 'string' && u.length < 400 && /^https:\/\/[^\s"'<>\\`]+$/.test(u.replace(/'/g, '%27')) ? u.replace(/'/g, '%27') : '';
  { const _u = itemImageUrl; itemImageUrl = function (key) { return _u.apply(this, arguments) || (key && PICS.get(String(key))) || ''; }; window.itemImageUrl = itemImageUrl; }
  { const _b = _imgBust, own = u => [...PICS.values()].includes(u); _imgBust = function (u) { return u && own(u) ? u : _b.apply(this, arguments); }; window._imgBust = _imgBust; }
  let undo = []; const ran = new Set();
  // texts the owner reworded (house rules): read through the sheet's own text-override lookup
  function reword(b) { for (const [k, v] of Object.entries(b.overrides || {})) if (typeof v === 'string' && _dmTextOverrides[k] === undefined) { _dmTextOverrides[k] = v; undo.push(() => { if (_dmTextOverrides[k] === v) delete _dmTextOverrides[k]; }); } }
  if (typeof loadDMTextOverrides === 'function') { const _l = loadDMTextOverrides; loadDMTextOverrides = async function () { const r = await _l.apply(this, arguments); books.filter(b => b.on && b.native).forEach(reword); return r; }; window.loadDMTextOverrides = loadDMTextOverrides; }
  // the owner's own items, custom feats and extra grants: read where the sheet looks for a group's shared files
  if (Store.mode === 'local') for (const fn of ['getFile', 'read']) { const _g = Store[fn]; Store[fn] = async function (name) { try { return await _g.apply(this, arguments); } catch (e) { const L = e && e.status === 404 ? books.filter(b => b.on && b.native && b.dm && b.dm[name]) : []; if (!L.length) throw e; const out = {}; for (const b of L) for (const [k, v] of Object.entries(b.dm[name])) out[k] = v && typeof v === 'object' && !Array.isArray(v) ? Object.assign({}, out[k], v) : v; return { content: JSON.parse(JSON.stringify(out)), sha: null }; } }; }
  if (typeof window._spPut !== 'function') window._spPut = () => false;   // module code may wrap this; entries go in through put() here
  function wireIn(b) {
    for (const [n, rows] of Object.entries(b.tables || {})) { const T = tableOf(n); if (!T || Array.isArray(T)) continue; for (const [k, v] of Object.entries(rows)) if (!Object.prototype.hasOwnProperty.call(T, k)) { T[k] = v; undo.push(() => { if (T[k] === v) delete T[k]; }); } }
    const into = (T, more) => { for (const [k, v] of Object.entries(more)) { if (!Object.prototype.hasOwnProperty.call(T, k)) { T[k] = v; undo.push(() => { if (T[k] === v) delete T[k]; }); } else if (Array.isArray(T[k]) && v && Array.isArray(v.__add)) for (const x of v.__add) { const L = T[k]; if (L.some(y => y && y.id === x.id)) continue; L.push(x); undo.push(() => { const i = L.indexOf(x); if (i >= 0) L.splice(i, 1); }); } else if (T[k] && typeof T[k] === 'object' && v && typeof v === 'object') into(T[k], v); } };
    for (const [n, more] of Object.entries(b.deep || {})) { const T = tableOf(n); if (T && !Array.isArray(T)) into(T, more); }
    reword(b);
    if (b.on) for (const [k, v] of Object.entries(b.pics || {})) { const u = okPic(v); if (u && !PICS.has(k)) PICS.set(k, u); }
    for (const [k, v] of Object.entries(b.texts || {})) if (typeof v === 'string' && !_BT[k]) { _BT[k] = v; undo.push(() => { delete _BT[k]; }); }
    for (const [n, L] of Object.entries(b.lists || {})) { const T = tableOf(n); if (Array.isArray(T)) for (const x of L) { if (typeof x === 'string' && T.includes(x)) continue; T.push(x); undo.push(() => { const i = T.indexOf(x); if (i >= 0) T.splice(i, 1); }); } else if (T instanceof Set) for (const x of L) if (!T.has(x)) { T.add(x); undo.push(() => T.delete(x)); } }
    for (const [n, P] of Object.entries(b.patch || {})) { const L = n === 'SRD_SPELL_LIST' ? SRD_SPELL_LIST : null; if (L) for (const [k, v] of Object.entries(P)) { const i = L.findIndex(x => x.key === k); if (i < 0) continue; const was = L[i], now = Object.assign({}, was, v); for (const q of Object.keys(v)) if (q.endsWith('+')) { delete now[q]; now[q.slice(0, -1)] = [...new Set([...(was[q.slice(0, -1)] || []), ...v[q]])]; } L[i] = now; undo.push(() => { const j = L.indexOf(now); if (j >= 0) L[j] = was; }); } }
    for (const o of b.opts || []) { const C = SRD_CLASS_CHOICES[o.cls]; if (!C) continue; if (o.def) { if (!C.some(x => x.id === o.def.id)) { C.push(o.def); undo.push(() => { const i = C.indexOf(o.def); if (i >= 0) C.splice(i, 1); }); } } else { const d = C.find(x => x.id === o.id); if (d && Array.isArray(d.options)) { d.options.push(o.option); undo.push(() => { const i = d.options.indexOf(o.option); if (i >= 0) d.options.splice(i, 1); }); } } }
  }
  function takeAllOut() {
    for (const k of Object.keys(seen)) delete seen[k]; PICS.clear();
    undo.reverse().forEach(f => { try { f(); } catch (e) {} }); undo = [];
    for (const L of Object.values(LIST)) { const a = L(); for (let i = a.length - 1; i >= 0; i--) if (a[i]._add) a.splice(i, 1); }
    for (const [k, s] of Object.entries(SRD_SUBCLASSES)) if (s._add) { const c = SRD_CLASSES[k.split('/')[0]]; if (c && c.subclasses) c.subclasses = c.subclasses.filter(n => n !== s.name); }
    for (const T of Object.values(TABLE)) { const t = T(); for (const k of Object.keys(t)) if (t[k]._add) delete t[k]; }
    for (const T of [FEAT_ENGINE, FEAT_EXTRA_CHOICES, FEAT_ASI_CHOICES]) for (const k of Object.keys(T)) if (T[k] && T[k]._add) delete T[k];
    for (const n of Object.keys(_FE_BY_NAME)) if (!OWN_NAMES.has(n)) delete _FE_BY_NAME[n];
  }
  // creatures are only unpacked when something looks at them, so the added ones wait for that
  let beastsIn = new Set();
  function beasts() {
    if (!_VB.list) return; const want = new Map(books.filter(b => b.on && edOk(b)).map(b => ['add:' + b.id, b]));
    for (const f of beastsIn) if (!want.has(f)) { delete _VB.books[f]; _VB.list = _VB.list.filter(e => e.f !== f); }
    beastsIn = new Set([...beastsIn].filter(f => want.has(f)));
    for (const [f, b] of want) if (!beastsIn.has(f)) { const L = b.rows.filter(r => r.kind === 'creature').map(r => r.e).concat(unpack(b)); beastsIn.add(f); if (L.length) creaturesAdd(L, f); }
    // the free creatures step back for the same ones from a Monster Manual module, while that is on
    const nm = n => lc(n).replace(/[‘’]/g, "'"), by = new Map(); for (const e of _VB.list) if (e.a === "MM'25" || e.a === "MM'14") by.set(e.a + '|' + nm(e.n), e.k);
    for (const e of _VB.list) { const a = /\|srd52$/.test(e.k) ? "MM'25" : /\|srd51$/.test(e.k) ? "MM'14" : ''; if (a && !e.rp) { const n = nm(e.n), k = by.get(a + '|' + n) || (n.includes(', ') && by.get(a + '|' + n.split(', ')[0])); if (k) e.rp = k; } }
  }
  // a module's creatures are kept packed: its file stays small, and they are only read when something asks for them
  function unpack(b) {
    if (!b.packed) return []; if (b._beasts) return b._beasts;
    try { const bin = atob(b.packed.z), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      const L = JSON.parse(new TextDecoder().decode(_inflateRaw(a))); b._beasts = (b.trusted ? L : ContentRead.clean(L)).filter(e => e && e.k && e.n && e.sb); b._beasts.forEach(e => { if (e.tk) e.tk = okPic(e.tk) || undefined; }); } catch (e) { console.warn('[content] creatures of', b.id, e.message); b._beasts = []; }
    return b._beasts;
  }
  { const _o = _vBeastFill; _vBeastFill = function () { const first = !_VB.list; _o.apply(this, arguments); if (first) beasts(); }; window._vBeastFill = _vBeastFill; }

  // what a character uses, so a book that is off (or gone) never takes something off a sheet without a word
  function uses(c) {
    const u = new Map(); if (!c) return u; const add = (k, n, label) => { if (n) u.set(k + '|' + lc(n), label || n); }, cc = c.class_choices || {}, S = c.spells || {};
    [...(S.known || []), ...(S.spellbook || [])].forEach(s => s && add('spell', s.name));
    (c.feats || []).forEach(f => add('feat', f && (f.name || f.key) || f)); Object.values(c.featSlots || {}).forEach(v => add('feat', v && (v.name || v.feat || (typeof v === 'string' ? v : ''))));
    add('race', (SRD_RACES[c.race] || {}).name || c._raceName); add('background', (SRD_BACKGROUNDS[c.background] || {}).name || c._bgName);
    (c.classes || []).forEach(k => { if (!k || !k.class) return; add('class', (SRD_CLASSES[lc(k.class)] || {}).name || k.class); if (k.subclass) add('subclass', lc(k.class) + '/' + lc(k.subclass), k.subclass); });
    (cc.eldritch_invocations || []).forEach(i => add('invocation', i && i.name || i)); (cc.maneuvers || []).forEach(m => add('maneuver', m)); (cc.metamagic || cc.metamagic_options || []).forEach(m => add('metamagic', m && m.name || m));
    (c.magicItems || []).forEach(i => add('item', i && (i.baseName || i.name))); (c.weapons || []).forEach(i => add('weapon', i && (i.baseName || i.name)));
    return u;
  }
  // The SRD leaves the wizards' names off some spells ("Acid Arrow"), the Player's Handbook keeps them ("Melf's Acid Arrow"). They are one spell:
  // a list shows it once, under the longer name when that book is on, and either key still finds it.
  const TWIN = { melfs_acid_arrow: 'acid_arrow', bigbys_hand: 'arcane_hand', tensers_floating_disk: 'floating_disk', leomunds_tiny_hut: 'tiny_hut', otilukes_resilient_sphere: 'resilient_sphere', evards_black_tentacles: 'black_tentacles', nystuls_magic_aura: 'arcanists_magic_aura', drawmijs_instant_summons: 'instant_summons', mordenkainens_private_sanctum: 'private_sanctum', otilukes_freezing_sphere: 'freezing_sphere', ottos_irresistible_dance: 'irresistible_dance', mordenkainens_magnificent_mansion: 'magnificent_mansion', mordenkainens_sword: 'arcane_sword', mordenkainens_faithful_hound: 'faithful_hound', leomunds_secret_chest: 'secret_chest', rarys_telepathic_bond: 'telepathic_bond', tashas_hideous_laughter: 'hideous_laughter' };
  let spare = [];
  function twins() {
    const L = SRD_SPELL_LIST, get = Array.prototype.find; spare = [];
    for (const [a, b] of Object.entries(TWIN)) { const A = get.call(L, x => x.key === a), i = L.findIndex(x => x.key === b); if (i < 0) continue; const B = L[i];
      if (A) { L.splice(i, 1); spare.push(B); undo.push(() => { if (!L.includes(B)) L.splice(Math.min(i, L.length), 0, B); }); } else spare.push(Object.assign({}, B, { key: a })); }
    if (!Object.prototype.hasOwnProperty.call(L, 'find')) Object.defineProperty(L, 'find', { configurable: true, writable: true, enumerable: false, value(f, t) { const x = get.call(this, f, t); return x === undefined ? spare.find(f, t) : x; } });
  }
  const edOk = b => typeof window._edBook !== 'function' || window._edBook(b);
  function apply(redraw) {
    takeAllOut(); if (window._edBase) window._edBase(); kept = new Set(); const c = typeof currentChar !== 'undefined' ? currentChar : null, mine = new Set(Object.keys((c && c.addedFrom) || {})), later = [];
    const lay = (L, only) => { for (const kind of PUT) for (const b of L) { if (kind === 'creature') continue; for (const r of b.rows) if (r.kind === kind && (!only || mine.has(idOf(kind, r.e)))) { if (kind === 'item' && !_dmgItemsLoaded) { later.push(r.e); continue; } if (put(kind, r.e) && only) kept.add(b.name); } } };
    books.filter(b => b.native && ((b.on && edOk(b)) || mine.size)).forEach(wireIn);
    lay(books.filter(b => b.on && edOk(b))); if (mine.size) lay(books.filter(b => !(b.on && edOk(b))), true);
    if (typeof window._edAfter === 'function') window._edAfter(books, put); twins();
    if (later.length) _dmgAfterFill.push(() => later.forEach(e => { if (books.some(b => b.id === e._b)) put('item', e); }));
    // an approved module's own code runs once, after its entries are in; switching that module off means opening the page again
    for (const b of books) if (b.on && b.trusted && b.code && b.code.length && !ran.has(b.id)) { ran.add(b.id); for (const js of b.code) { const t = document.createElement('script'); t.textContent = js; document.head.appendChild(t); t.remove(); } }
    // an older background brings no feat of its own: any Origin feat, chosen on the sheet
    const origin = Object.values(SRD_FEATS).filter(f => f.type === 'origin').map(f => f.name).sort(); for (const b of Object.values(SRD_BACKGROUNDS)) if (b._add && b._anyOrigin) b.originFeat = origin.join(' or ');
    for (const k of Object.keys(VAULT_SRC_META)) if (VAULT_SRC_META[k]._add) delete VAULT_SRC_META[k];
    for (const b of books) if (!VAULT_SRC_META[b.id]) { const m = [b.name, 'homebrew']; m._add = true; VAULT_SRC_META[b.id] = m; }
    beasts(); try { libPrepare5e(); } catch (e) {}
    try { _feOwnCache = null; _spellDatalistPopulated = false; } catch (e) {} try { _V.rows = {}; _V.lx = null; _V.peekRows = {}; } catch (e) {}
    if (redraw && c) ['onMulticlassChange', 'renderClassRows', 'renderKnownSpells', 'renderSpellBrowser', 'renderFeatsList', 'renderFeatSlotsPanel', 'populateFeaturesTab', 'renderClassChoices'].forEach(f => { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} });
    try { const v = document.getElementById('vault-root'); if (redraw && v && v.style.display === 'flex') vaultDraw('keep'); } catch (e) {}
  }
  // which books this character's things came from, remembered on the character
  function stamp(c) {
    if (!c) return; const by = new Map(); for (const b of books) for (const r of b.rows) { const id = idOf(r.kind, r.e); if (r.kind !== 'creature' && (!by.has(id) || b.on)) by.set(id, b.name); }
    const now = {}; for (const [id] of uses(c)) { if (by.has(id)) now[id] = by.get(id); else if (c.addedFrom && c.addedFrom[id] && !onSheet(id)) now[id] = c.addedFrom[id]; }
    if (JSON.stringify(now) !== JSON.stringify(c.addedFrom || {})) { if (Object.keys(now).length) c.addedFrom = now; else delete c.addedFrom; return true; }
  }
  const onSheet = id => { const [k, n] = [id.slice(0, id.indexOf('|')), id.slice(id.indexOf('|') + 1)]; if (LIST[k]) return (k === 'item' ? ensureDmgItems() : LIST[k]()).some(x => lc(x.clean || x.name) === n); const T = TABLE[k](); return k === 'subclass' ? !!T[n] : Object.values(T).some(x => lc(x.name) === n); };
  function onOpen() {
    const c = currentChar; if (!c) return; if (Object.keys(c.addedFrom || {}).length && books.some(b => !b.on)) apply(true);
    const gone = Object.entries(c.addedFrom || {}).filter(([id]) => !onSheet(id)); stamp(c);
    if (gone.length) { const B = [...new Set(gone.map(g => g[1]))]; toast(`${gone.length} thing${gone.length > 1 ? 's' : ''} on this character come${gone.length > 1 ? '' : 's'} from ${B.slice(0, 2).join(' and ')}${B.length > 2 ? ' and others' : ''}, which isn’t on this device. Open Add content to bring it in.`, 'warn'); }
  }
  { const _e = enterApp; enterApp = function () { const r = _e.apply(this, arguments); setTimeout(() => { try { onOpen(); } catch (e) { console.warn('[content]', e); } }, 0); return r; }; window.enterApp = enterApp; }
  { const _s = saveChar; saveChar = function () { try { if (books.length || (currentChar && currentChar.addedFrom)) stamp(currentChar); } catch (e) {} return _s.apply(this, arguments); }; window.saveChar = saveChar; }

  // ── bringing files in ──
  const MAX = 60e6;
  function linkOf(u) {
    let s = String(u || '').trim(); if (!/^https?:\/\//i.test(s)) s = 'https://' + s; let x; try { x = new URL(s); } catch (e) { throw new Error('That isn’t a link'); }
    if (x.hostname === 'github.com') { const m = x.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/); if (!m) throw new Error('That GitHub page isn’t one file. Open the .json file itself and copy its link.'); return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`; }
    if (x.hostname === 'gist.github.com') return `https://gist.githubusercontent.com${x.pathname.replace(/\/$/, '')}/raw`;
    return x.href;
  }
  async function addTexts(L) {   // [{ name, text, from }]
    const files = [], bad = [];
    const mods = [], gone = [];   // gone: modules an older version of the bundle had
    for (const f of L) try { if (f.text.length > MAX) throw new Error('too big'); const d = JSON.parse(f.text.replace(/^\uFEFF/, '')); if (d && d.format === 'charsheet-modules' && Array.isArray(d.modules)) { if (Array.isArray(d.replaces)) gone.push(...d.replaces.map(String)); mods.push(...d.modules.map(text => ({ text }))); } else if (d && d.format === 'charsheet-module') mods.push({ text: f.text }); else files.push({ name: f.name, data: d, from: f.from }); } catch (e) { bad.push(`${f.name}: ${e.message === 'too big' ? 'too big for the sheet to read' : 'not a .json file the sheet can read'}`); }
    let got = { books: [], problems: [], look: null }; 
    if (files.length) { takeAllOut(); try { const ids = new Set(files.flatMap(f => ((f.data && f.data.spell) || []).map(x => x && x.source))); got = ContentRead.read(files, books.filter(b => !ids.has(b.id)).flatMap(b => b.rows.filter(r => r.kind === 'spell').map(r => r.e))); } finally { apply(); } }
    const added = [], left = []; let again = false;
    for (const b of books.filter(b => b.native && gone.includes(b.id))) { await db.del(b.id); if (ran.has(b.id)) again = true; books = books.filter(x => x !== b); beastsIn.delete('add:' + b.id); }
    for (const m of mods) try { const b = await openModule({ text: m.text, on: true, at: Date.now() }), was = books.find(x => x.id === b.id); if (was) { b.at = was.at; b.on = was.on; if (ran.has(b.id)) again = true; } else if (b.startsOff) b.on = false; await db.put({ id: b.id, on: b.on, at: b.at, text: b.text }); if (was) books[books.indexOf(was)] = b; else books.push(b); beastsIn.delete('add:' + b.id); added.push({ b, n: b.rows.length, was: !!was }); } catch (e) { bad.push(e.message); }
    for (const b of got.books) {
      left.push(...b.left); if (!b.rows.length) continue; const was = books.find(x => x.id === b.id);
      // another file of a book that is already here adds to it; the same entries are replaced
      const ids = new Set(b.rows.map(r => idOf(r.kind, r.e))), rows = was ? was.rows.filter(r => !ids.has(idOf(r.kind, r.e))).concat(b.rows) : b.rows;
      const rec = { id: b.id, name: b.name !== b.id ? b.name : was ? was.name : b.name, by: b.by || (was && was.by) || '', on: true, at: was ? was.at : Date.now(), from: files.length === 1 ? files[0].from || files[0].name : '', rows };
      await db.put(rec); if (was) books[books.indexOf(was)] = rec; else books.push(rec); beastsIn.delete('add:' + b.id); added.push({ b: rec, n: b.rows.length, was: !!was });
    }
    if (got.look) { let n = 0; for (const b of books) { if (b.native) continue; let hit = false; for (const r of b.rows) if (r.kind === 'spell') { const k = ContentRead.classesFor(got.look, r.e); if (k.length && k.some(x => !(r.e.classes || []).includes(x))) { r.e.classes = [...new Set([...(r.e.classes || []), ...k])]; n++; hit = true; } } if (hit) await db.put(b); } if (n) got.problems.push(`Class lists filled in for ${plural(n, 'spell')}`); }
    apply(true);
    const lone = added.flatMap(a => a.b.rows).filter(r => r.kind === 'spell' && !(r.e.classes || []).length).length;
    const msg = []; if (lone) msg.push(`${plural(lone, 'spell')} ${lone > 1 ? 'don’t' : 'doesn’t'} say which classes can learn ${lone > 1 ? 'them' : 'it'}, so ${lone > 1 ? 'they show' : 'it shows'} in the Library but not on a class’s list`);
    if (again) msg.push('Open the page again to finish updating');
    const offs = added.filter(a => !a.b.on).map(a => a.b.name); if (offs.length) msg.push(`Added but switched off: ${offs.join(', ')}`);
    if (left.length) msg.push(`${left.length} already on the sheet, so left as ${left.length > 1 ? 'they were' : 'it was'}: ${left.slice(0, 5).join(', ')}${left.length > 5 ? '…' : ''}`);
    note = { ok: added.map(a => `${a.b.name}: ${counts(a.b)}`), msg: [...bad, ...got.problems, ...msg], none: !added.length };
    return added;
  }
  const counts = b => { const n = {}; b.rows.forEach(r => { n[r.kind] = (n[r.kind] || 0) + 1; }); if (b.packed) n.creature = (n.creature || 0) + b.packed.n; const g = Object.keys((b.tables || {}).RULES_GLOSSARY || {}).length; return ORDER.filter(k => n[k]).map(k => plural(n[k], k)).concat(g ? [`${num(g)} rules ${g > 1 ? 'entries' : 'entry'}`] : []).join(', '); };
  const working = async fn => { if (busy) return; busy = true; note = null; draw(); await new Promise(r => setTimeout(r, 30)); try { await fn(); } catch (e) { note = { ok: [], msg: [e.message], none: true }; } busy = false; draw(); };
  const addFiles = L => working(async () => { const T = []; for (const f of L) T.push({ name: f.name, text: await f.text() }); await addTexts(T); });
  const addLink = u => working(async () => {
    const L = String(u).split(/\s+/).filter(Boolean).map(linkOf); if (!L.length) throw new Error('Paste a link first'); const T = [];
    for (const x of L) { let r; try { r = await fetch(x, { credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch (e) { throw new Error(`${new URL(x).hostname} doesn’t let other sites read its files. Download the file, then use “Choose files”.`); } if (!r.ok) throw new Error(`Nothing found at that link (${r.status})`); T.push({ name: decodeURIComponent(x.split('/').pop().split('?')[0]) || 'link', text: await r.text(), from: x }); }
    await addTexts(T); });
  const kept1 = b => b.native ? { id: b.id, on: b.on, at: b.at, text: b.text } : b;
  // one book or a whole group at once. A book whose own code has run is only fully gone after a fresh page, so that waits until the window closes
  let stale = false, wipe = false;   // wipe: asking whether to remove everything
  async function setOn(ids, on) {
    const L = books.filter(b => ids.includes(b.id) && !!b.on !== on); if (!L.length || busy) return; busy = true;
    try { for (const b of L) { b.on = on; await db.put(kept1(b)); if (ran.has(b.id)) stale = L.length && !on ? true : stale; } apply(true); } catch (e) { note = { ok: [], msg: [e.message], none: true }; }
    busy = false; draw();
  }
  const toggle = id => { const b = books.find(x => x.id === id); return b ? setOn([id], !b.on) : undefined; };
  async function fresh() { stale = false; try { if (typeof currentChar !== 'undefined' && currentChar) await saveChar(); } catch (e) {} location.reload(); }
  async function remove(id) { await db.del(id); if (ran.has(id)) stale = true; books = books.filter(b => b.id !== id); beastsIn.delete('add:' + id); sure = open = null; note = null; apply(true); draw(); }

  // ── the window ──
  const E = document.createElement('div'); E.id = 'content-modal'; E.className = 'modal-overlay hidden';
  E.innerHTML = '<div class="modal-box" style="max-width:640px;max-height:calc(88vh / var(--zoom, 1));display:flex;flex-direction:column"><div class="modal-title">Add content<span class="modal-close" role="button" tabindex="0" aria-label="Close">✕</span></div><div class="ct-body" style="overflow-y:auto;flex:1;min-height:0"></div></div>'; document.body.appendChild(E);
  const body = E.querySelector('.ct-body');
  const details = b => { const by = {}; b.rows.forEach(r => (by[r.kind] = by[r.kind] || []).push(r.e)); if (b.packed) { by.creature = (by.creature || []).concat(b.packed.names.map(name => ({ name }))); by.creature.all = b.packed.n + by.creature.length - b.packed.names.length; } return ORDER.filter(k => by[k]).map(k => { const L = by[k].sort((x, y) => x.name.localeCompare(y.name)), all = by[k].all || L.length, part = L.filter(e => e._w && (e._w.todo || []).length).length;
    return `<p><b>${esc(plural(all, k))}</b> ${esc(L.slice(0, 80).map(e => e.name).join(', '))}${all > 80 ? ` and ${num(all - 80)} more` : ''}${part && k !== 'creature' ? `<br><small>${part === L.length ? 'Some effects' : `Some effects of ${part}`} are text to read, not worked out by the sheet.</small>` : ''}</p>`; }).join(''); };
  // the list, in groups: which one a book goes in is its own "group", or known from its short code
  const GROUPS = [['core', 'Core rulebooks'], ['more', 'Supplements and settings'], ['adv', 'Adventures'], ['drops', 'D&D Beyond Drops'], ['wow', 'World of Warcraft'], ['extra', 'Extras and one-offs'], ['ua', '5.5e Unearthed Arcana'], ['uatest', 'One D&D Playtest (2022–2023)'], ['ua14', '5e Unearthed Arcana'], ['own', 'Your other files']];
  const CORE = "PHB'24 DMG'24 MM'25 PHB'14 DMG'14 MM'14 Legacy".split(' ');
  const MORE = new Set('AAG ABH AI AU BAM BGG BMT EET EFA EGW ERLW FRAiF FRHoF FTD GGR LFL MCV1SC MCV2DC MCV3MC MCV4EC MOT MPMM MPP MTF NF PSA PSD PSI PSK PSX PSZ RHW SCAG SatO TCE VGM VRGR XGE'.split(' '));
  const ADV = new Set('AUD BGDIA CM CRCotN CoS CoA DC DIP DSotDQ DitLCoT DoSI ESK GoS HftT HoL HotB HotDQ IDRotF JttRC KKW KftGV LMoP LoX OoW OotA PAitM PaBTSO PotA QftIS RMBRE RoT RoTOS SCC SDW SKT SLW TftYP ToA ToFW VEoR WBtW WDH WDMM WttHC'.split(' '));
  const groupOf = b => { const i = b.id; if (!b.native) return 'own'; if (GROUPS.some(g => g[0] === b.group)) return b.group; return CORE.includes(i) ? 'core' : MORE.has(i) ? 'more' : ADV.has(i) || /^DrDe/.test(i) ? 'adv' : /^BndD/.test(i) ? 'drops' : i === 'WoW' || i === 'ICC' ? 'wow' : /^XUA2[23]/.test(i) ? 'uatest' : /^XUA/.test(i) ? 'ua' : /^UA/.test(i) || i === 'WGE' ? 'ua14' : 'extra'; };
  // the One D&D packets by their official numbers, each with what it covered
  const PACKET = { XUA22CO: '1: Character Origins', XUA22EC: '2: Bard, Ranger, Rogue', XUA22CRS: '3: Cleric and Species', XUA23DP: '4: Druid, Paladin', XUA23P5: '5: Barbarian, Fighter, Sorcerer, Warlock, Wizard', XUA23P6: '6: Bard, Cleric, Druid, Monk, Paladin, Ranger, Rogue', XUA23P7: '7: Barbarian, Fighter, Sorcerer, Warlock, Wizard', XUA23P8: '8: Barbarian, Druid, Monk' };
  const label = b => b.native && PACKET[b.id] ? 'Playtest ' + PACKET[b.id] : b.name.replace(/_/g, ' ').replace(/^Unearthed Arcana(?: (20\d\d))?: (?:(20\d\d) )?(.+)$/, (m, a, c, t) => t + (a || c ? ` (${a || c})` : '')).replace(/^D&D Beyond Drops: /, '');
  // playtests that have since been printed: the book, how many of the options are in it, and out of how many (2: one has a new name)
  // everything at once, for a clean start: saved copies that no longer open go too
  async function removeAll() {
    if (busy) return; busy = true; wipe = false; draw(); await new Promise(r => setTimeout(r, 30)); const n = books.length;
    try { await db.clear(); if (books.some(b => ran.has(b.id))) stale = true; books.forEach(b => beastsIn.delete('add:' + b.id)); books = []; q = ''; adding = false; sure = open = null; apply(true); note = { ok: [], msg: [`Removed ${num(n)} ${n === 1 ? 'book' : 'books'}. You can add your files again now`] }; } catch (e) { note = { ok: [], msg: [e.message], none: true }; }
    busy = false; draw(); body.scrollTop = 0; const f = body.querySelector('[data-c="files"]'); if (f) f.focus({ preventScroll: true });
  }
  const PRINTED = { XUA24A: ['EFA', 5, 5], XUA2025EU: ['EFA', 6, 6], XUA25FRS: ['FRHoF', 8, 8, 2], XUA25HS: ['RHW', 7, 8], XUA25ArS: ['AU', 6, 9], XUA25ArU: ['AU', 5, 6], XUA25SU: ['WoW', 1, 5], XUA26MS: ['AU', 2, 4] };
  const printed = b => { const p = b.native && PRINTED[b.id]; if (!p) return null; const k = books.find(x => x.id === p[0]), all = p[1] === p[2]; return { all, tag: all ? 'Printed' : `${p[1]} of ${p[2]} printed`, text: `${all ? 'Now in' : p[1] > 1 ? 'The printed ones are in' : 'The printed one is in'} ${k ? k.name : 'a printed book'}${p[3] ? ', one under a new name' : ''}` }; };
  const year = b => +((b.id.match(/^XUA(?:20)?(\d\d)/) || [])[1] || 0);
  const order = (g, a, b) => g === 'uatest' ? (PACKET[a.id] || '9').localeCompare(PACKET[b.id] || '9') : g === 'ua' ? year(b) - year(a) || label(a).localeCompare(label(b), undefined, { numeric: true }) : g === 'core' ? CORE.indexOf(a.id) - CORE.indexOf(b.id) : g === 'drops' ? a.id.localeCompare(b.id) : label(a).localeCompare(label(b), undefined, { numeric: true });
  const shut = new Set(GROUPS.map(g => g[0])); let q = '', adding = false, wait = 0;
  const flat = x => lc(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'");
  // everything in a book by name, for the search. Creatures are unpacked for it one book at a time, after the first search
  const inside = b => { const n = b._beasts ? 1 : 0; if (!b._names || b._names.n !== n) { const L = b.rows.map(r => [r.e.clean || r.e.name, r.kind]).concat(b.packed ? (b._beasts ? b._beasts.map(e => [e.n, 'creature']) : b.packed.names.map(x => [x, 'creature'])) : []); b._names = { n, L: L.map(([x, k]) => [x, k, flat(x)]) }; } return b._names.L; };
  async function dig() { for (const b of books.slice()) if (b.packed && !b._beasts && b.packed.n > b.packed.names.length) { await new Promise(r => setTimeout(r, 15)); unpack(b); } if (q) list(); }
  const row = (b, hit, pr = printed(b)) => `<li data-id="${esc(b.id)}" class="${b.on ? '' : 'off'}"><div class="ct-row"><button type="button" class="ct-name" data-c="open" aria-expanded="${open === b.id}"><b>${esc(label(b))}${pr ? ` <em class="${pr.all ? '' : 'part'}">${esc(pr.tag)}</em>` : ''}</b>${pr ? `<span>${esc(pr.text)}</span>` : ''}<span>${hit && hit.length ? `Has ${esc(hit.slice(0, 4).map(h => h[0]).join(', '))}${hit.length > 4 ? ` and ${num(hit.length - 4)} more` : ''}` : esc(counts(b))}</span></button>
        <button type="button" role="switch" aria-checked="${!!b.on}" aria-label="${esc(b.name)}" class="ct-sw" data-c="sw"><i></i></button></div>
        ${open === b.id ? `<div class="ct-more">${b.by ? `<p>By ${esc(b.by)}</p>` : ''}${details(b)}${sure === b.id ? `<p>Characters that use it keep the names, but lose the text and effects.</p><button type="button" class="tbtn ct-bad" data-c="rm">Remove it</button> <button type="button" class="tbtn" data-c="no">Keep it</button>` : `<button type="button" class="tbtn" data-c="ask">Remove</button>`}</div>` : ''}</li>`;
  function list() {
    const box = body.querySelector('.ct-list'); if (!box) return; const few = books.length < 9, f = document.activeElement, at = f && box.contains(f) ? [f.dataset.c, (f.closest('[data-id]') || { dataset: {} }).dataset.id, (f.closest('[data-g]') || { dataset: {} }).dataset.g] : null;
    const w = flat(q).trim(); let h = '';
    if (w) { const P = [], I = []; for (const b of books) { if (flat(label(b) + ' ' + b.name).includes(w)) { P.push([b, null]); continue; } if (w.length < 3) continue; const hit = inside(b).filter(x => x[2].includes(w)); if (hit.length) I.push([b, hit.sort((x, y) => x[2].indexOf(w) - y[2].indexOf(w) || x[0].length - y[0].length)]); }
      P.sort((x, y) => label(x[0]).localeCompare(label(y[0]))); I.sort((x, y) => x[1][0][2].length - y[1][0][2].length || x[0].name.localeCompare(y[0].name));
      h = P.length || I.length ? `<ul>${P.concat(I).map(x => row(x[0], x[1])).join('')}</ul>` : `<p class="ct-none">Nothing called “${esc(q.trim())}” in your added books. It may be part of the free rules, which are always on.</p>`; }
    else if (few) h = `<ul>${books.slice().sort((a, b) => label(a).localeCompare(label(b))).map(b => row(b)).join('')}</ul>`;
    else for (const [g, name] of GROUPS) { const L = books.filter(b => groupOf(b) === g).sort((a, b) => order(g, a, b)); if (!L.length) continue; const n = L.filter(b => b.on).length, all = n === L.length, is = shut.has(g);
      h += `<section data-g="${g}" class="${n ? '' : 'off'}"><div class="ct-row ct-g"><button type="button" class="ct-name" data-c="fold" aria-expanded="${!is}"><b><i class="ct-ar"></i>${esc(name)}</b><span>${all ? `${L.length > 1 ? `All ${L.length}` : '1 book,'} on` : n ? `${n} of ${L.length} on` : `${L.length > 1 ? `All ${L.length}` : '1 book,'} off`}</span></button>
        <button type="button" role="checkbox" aria-checked="${all ? 'true' : n ? 'mixed' : 'false'}" aria-label="Everything in ${esc(name)}" class="ct-sw" data-c="all"><i></i></button></div>${is ? '' : `<ul>${L.map(b => row(b)).join('')}</ul>`}</section>`; }
    box.innerHTML = books.length ? h : ''; const c = body.querySelector('.ct-sum'); if (c) c.textContent = `${num(books.filter(b => b.on).length)} of ${num(books.length)} on`;
    if (at) { const s = at[1] ? `[data-id="${CSS.escape(at[1])}"] ` : at[2] ? `[data-g="${at[2]}"] ` : ''; const x = box.querySelector(`${s}[data-c="${at[0]}"]`) || (at[1] && box.querySelector(`${s}[data-c="open"]`)); if (x) x.focus({ preventScroll: true }); }
  }
  function draw() {
    const keep = body.scrollTop, link = body.querySelector('#ct-link'), typed = link && !note ? link.value : '', some = books.length > 0, was = document.activeElement && document.activeElement.id === 'ct-q';
    const f = document.activeElement, at = f && body.contains(f) && f.closest('.ct-list') ? [f.dataset.c, (f.closest('[data-id]') || { dataset: {} }).dataset.id, (f.closest('[data-g]') || { dataset: {} }).dataset.g] : null;
    body.innerHTML = `${some ? '' : '<p class="ct-in">The sheet comes with the free SRD rules. Add books and homebrew you have as files: module files made for this sheet, or files in the 5e.tools format (.json). They stay in this browser.</p>'}
      <div class="ct-drop${some ? ' slim' : ''}"><div class="ct-btns"><button type="button" class="${some ? 'tbtn' : 'btn-primary'}" data-c="files" ${busy ? 'disabled' : ''}>${busy ? 'Working…' : some ? 'Add files' : 'Choose files'}</button>${some ? `<button type="button" class="tbtn" data-c="link" aria-expanded="${adding}">Add from a link</button><button type="button" class="tbtn" data-c="wipe" aria-expanded="${wipe}" ${busy ? 'disabled' : ''}>Remove all</button><span class="ct-sum"></span>` : ''}</div><input type="file" id="ct-file" accept=".json,application/json" multiple hidden>
        ${!some || adding ? `<form><label for="ct-link">${some ? 'Link to a .json file' : 'or paste a link to a file'}</label><div><input id="ct-link" class="info-input" type="text" inputmode="url" autocomplete="off" placeholder="https://" value="${esc(typed)}"><button type="submit" class="tbtn" ${busy ? 'disabled' : ''}>Add</button></div></form>` : ''}</div>
      ${wipe && some ? `<div class="ct-note bad" role="alert"><p><b>Remove all ${num(books.length)} ${books.length === 1 ? 'book' : 'books'}?</b></p><p>Your characters stay. What they use from these books keeps its name, and its text and effects come back when you add the books again.</p><div class="ct-btns"><button type="button" class="tbtn ct-bad" data-c="wipeyes">Remove all</button><button type="button" class="tbtn" data-c="wipeno">Keep them</button></div></div>` : ''}
      <div aria-live="polite">${note ? `<div class="ct-note${note.none ? ' bad' : ''}">${note.ok.length > 6 ? `<p><b>Added</b> ${num(note.ok.length)} books</p>` : note.ok.map(t => `<p><b>Added</b> ${esc(t)}</p>`).join('')}${note.none && !note.msg.length ? '<p>There was nothing new in that file.</p>' : ''}${note.msg.map(t => `<p>${esc(t.replace(/[.!…]$/, ''))}.</p>`).join('')}</div>` : ''}</div>
      ${stale ? '<p class="ct-in">The page refreshes when you close this window, to finish switching things off. Your character is saved first.</p>' : ''}
      ${books.length > 8 ? `<div class="ct-find"><input id="ct-q" class="info-input" type="search" autocomplete="off" aria-label="Search your books" placeholder="Find a book, subclass, spell or creature" value="${esc(q)}"></div>` : ''}<div class="ct-list"></div>`;
    list(); body.scrollTop = keep; if (was) body.querySelector('#ct-q')?.focus({ preventScroll: true });
    if (at) { const s = at[1] ? `[data-id="${CSS.escape(at[1])}"] ` : at[2] ? `[data-g="${at[2]}"] ` : ''; const x = body.querySelector(`.ct-list ${s}[data-c="${at[0]}"]`) || (at[1] && body.querySelector(`.ct-list ${s}[data-c="open"]`)); if (x) x.focus({ preventScroll: true }); }
  }
  body.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c, li = b.closest('li'), id = li && li.dataset.id, g = (b.closest('[data-g]') || { dataset: {} }).dataset.g;
    if (c === 'files') return body.querySelector('#ct-file').click(); if (c === 'link') { adding = !adding; draw(); if (adding) body.querySelector('#ct-link').focus(); return; }
    if (c === 'wipe' || c === 'wipeno') { wipe = c === 'wipe' && !wipe; note = null; draw(); const f = body.querySelector(wipe ? '[data-c="wipeno"]' : '[data-c="wipe"]'); if (f) f.focus({ preventScroll: true }); return; } if (c === 'wipeyes') return void removeAll();
    if (c === 'fold') { shut.has(g) ? shut.delete(g) : shut.add(g); return list(); }
    if (c === 'all') { const L = books.filter(x => groupOf(x) === g), on = !L.every(x => x.on); b.setAttribute('aria-checked', String(on)); return void setTimeout(() => setOn(L.map(x => x.id), on), 30); }
    if (c === 'open') { open = open === id ? null : id; sure = null; return list(); } if (c === 'sw') { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(on)); return void setTimeout(() => setOn([id], on), 30); } if (c === 'ask') { sure = id; return list(); } if (c === 'no') { sure = null; return list(); } if (c === 'rm') return remove(id); });
  body.addEventListener('input', e => { if (e.target.id !== 'ct-q') return; const first = !q; q = e.target.value; clearTimeout(wait); wait = setTimeout(() => { list(); if (first && q) dig(); }, 120); });
  body.addEventListener('submit', e => { e.preventDefault(); addLink(body.querySelector('#ct-link').value); });
  body.addEventListener('change', e => { if (e.target.id === 'ct-file') { const f = [...e.target.files]; e.target.value = ''; if (f.length) addFiles(f); } });
  E.addEventListener('dragover', e => e.preventDefault()); E.addEventListener('drop', e => { e.preventDefault(); const f = [...((e.dataTransfer || {}).files || [])]; if (f.length) addFiles(f); });
  { const x = E.querySelector('.modal-close'); x.onclick = () => closeModal('content-modal'); x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeModal('content-modal'); } }; }
  function show() { note = null; wipe = false; sure = null; open = null; q = ''; adding = false; draw(); body.scrollTop = 0; openModal('content-modal'); }
  new MutationObserver(() => { if (stale && E.classList.contains('hidden')) fresh(); }).observe(E, { attributes: true, attributeFilter: ['class'] });
  { const m = document.getElementById('tb-more-menu'); if (m) { const b = document.createElement('button'); b.className = 'tbtn'; b.setAttribute('role', 'menuitem'); b.textContent = '＋ Add content'; b.onclick = () => { tbMoreClose(); show(); }; const f = m.firstElementChild; f ? f.after(b) : m.append(b); } }
  const st = document.createElement('style'), R = '#content-modal'; st.textContent = `
@media (hover:hover){${R} .ct-body{padding-right:12px;margin-right:-12px}}${R} .ct-body{font-family:var(--font-ui);font-size:max(14px,var(--fmin,0px));line-height:1.5;color:var(--text2)}${R} p{margin:0 0 8px}${R} .ct-in{margin-bottom:14px}
${R} .ct-drop{display:grid;gap:12px;padding:14px;border:1.5px dashed var(--border2,var(--border));border-radius:12px;margin-bottom:14px}${R} form label{display:block;font-size:max(13px,var(--fmin,0px));margin-bottom:4px}${R} form div{display:flex;gap:8px}${R} form input{flex:1;min-width:0;font-size:max(15px,var(--fmin,0px));min-height:40px}${R} form button{flex:none;min-width:64px}
${R} .ct-note{padding:12px 14px;border-radius:10px;background:var(--bg3);margin-bottom:14px}${R} .ct-note p:last-child{margin:0}${R} .ct-note b{color:var(--accent)}${R} .ct-note.bad{border:1px solid var(--red)}
${R} h3{font-size:max(14px,var(--fmin,0px));font-weight:600;color:var(--text-hi,var(--text));margin:4px 0 8px}${R} ul{list-style:none;margin:0;padding:0;border:1px solid var(--border);border-radius:12px;overflow:hidden}${R} li+li{border-top:1px solid var(--border)}
${R} .ct-row{display:flex;align-items:center;gap:8px;padding-right:12px}${R} .ct-name{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:12px 14px;min-height:56px;background:none;border:0;text-align:left;font:inherit;color:inherit;cursor:pointer}${R} .ct-name b{font-size:max(15px,var(--fmin,0px));font-weight:600;color:var(--text-hi,var(--text));overflow-wrap:anywhere}${R} .ct-name span{font-size:max(13px,var(--fmin,0px))}${R} .ct-name em{display:inline-block;font-style:normal;font-size:max(12px,var(--fmin,0px));font-weight:600;line-height:1.5;padding:0 8px;margin:1px 0 1px 1px;border-radius:9px;white-space:nowrap;background:var(--accent);color:var(--bg)}${R} .ct-name em.part{background:none;color:var(--accent);box-shadow:inset 0 0 0 1.5px var(--accent)}@media (hover:hover){${R} .ct-row:hover{background:var(--bg3)}${R} section>ul .ct-row:hover{background:var(--bg4,var(--bg2))}}${R} .off .ct-name{opacity:.6}
${R} .ct-sw{flex:none;width:50px;height:44px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}${R} .ct-sw i{position:relative;width:44px;height:26px;border-radius:13px;background:var(--border2,var(--border));transition:background .15s}${R} .ct-sw i::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}${R} .ct-sw[aria-checked=true] i{background:var(--accent)}${R} .ct-sw[aria-checked=true] i::after{transform:translateX(18px);background:var(--on-accent,#fff)}
${R} .slim{display:block;padding:0;border:0;margin-bottom:12px}${R} .ct-btns{display:flex;flex-wrap:wrap;align-items:center;gap:8px}${R} .ct-btns .tbtn{min-height:44px!important}${R} .slim form{margin-top:12px}${R} .ct-sum{margin-left:auto;font-size:max(13px,var(--fmin,0px))}
${R} .ct-find{position:sticky;top:0;z-index:2;background:var(--bg2);padding:4px 0 10px}${R} .ct-find input{width:100%;box-sizing:border-box;min-height:44px;font-size:16px}${R} .ct-none{padding:14px 0}
${R} section{border:1px solid var(--border);border-radius:12px;overflow:hidden}${R} section+section{margin-top:8px}${R} section>ul{border:0;border-top:1px solid var(--border);border-radius:0;background:var(--bg3)}${R} section .ct-g .ct-name b{display:flex;align-items:center;gap:10px}${R} section .ct-g .ct-name span{padding-left:18px}${R} section>ul .ct-name{padding-left:32px}${R} section>ul .ct-more{padding-left:32px}
${R} .ct-ar{flex:none;width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .15s}${R} [aria-expanded=true] .ct-ar{transform:rotate(45deg)}
${R} .ct-sw[aria-checked=mixed] i{background:color-mix(in srgb,var(--accent) 45%,var(--border))}${R} .ct-sw[aria-checked=mixed] i::after{transform:translateX(9px)}
${R} :is(button):focus-visible{outline:2px solid var(--accent);outline-offset:-2px}${R} .ct-more{padding:4px 14px 14px;font-size:max(13.5px,var(--fmin,0px));overflow-wrap:anywhere}${R} .ct-more b{color:var(--text)}${R} .ct-more small{font-size:max(12.5px,var(--fmin,0px));color:var(--text3)}${R} .ct-more .tbtn{min-height:38px;font-size:max(13px,var(--fmin,0px))}${R} .ct-bad{color:var(--red)!important;border-color:var(--red)!important}`; document.head.appendChild(st);

  const load = async () => { try { const L = []; for (const b of await db.all() || []) { if (b && typeof b.text === 'string') try { L.push(await openModule(b)); } catch (e) { console.warn('[content]', b.id, e.message); } else L.push(b); } books = L.filter(b => b && b.id && Array.isArray(b.rows)).sort((a, b) => (a.at || 0) - (b.at || 0)); } catch (e) { books = []; console.warn('[content]', e); } if (books.length) apply(); };
  const ready = load();
  return { ready, show, addTexts, toggle, remove, linkOf, apply, books: () => books,
    dump: async () => books.map(kept1),
    restore: async L => { let n = 0; for (const x of L || []) { if (x && typeof x.text === 'string') { try { const m = await openModule({ text: x.text, on: x.on !== false, at: +x.at || Date.now() }); await db.put(kept1(m)); n++; } catch (e) {} continue; } const b = ContentRead.clean(x); if (!b || !b.id || !Array.isArray(b.rows)) continue; b.rows = b.rows.filter(r => r && NAME[r.kind] && r.e && r.e.name); await db.put(b); n++; } beastsIn = new Set(); if (_VB.list) _VB.list = _VB.list.filter(e => !String(e.f).startsWith('add:')); await load(); apply(true); return n; } };
})();
window.Content = Content;
