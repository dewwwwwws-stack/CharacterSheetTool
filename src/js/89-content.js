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
    return { all: () => run('readonly', s => s.getAll(), () => [...mem.values()]), put: b => run('readwrite', s => s.put(b), () => { mem.set(b.id, b); }), del: id => run('readwrite', s => s.delete(id), () => { mem.delete(id); }) };
  })();
  const strip = b => Object.assign({}, b);

  // ── into the sheet's lists, and out again ──
  const idOf = (k, e) => k + '|' + lc(k === 'subclass' || k === 'creature' ? e.key || e.k : e.name);
  const LIST = { spell: () => SRD_SPELL_LIST, invocation: () => SRD_INVOCATIONS, maneuver: () => SRD_MANEUVERS, metamagic: () => SRD_METAMAGIC, weapon: () => SRD_WEAPONS, armour: () => SRD_ARMOUR, gear: () => SRD_GEAR, item: () => SRD_MAGIC_ITEMS };
  const TABLE = { background: () => SRD_BACKGROUNDS, race: () => SRD_RACES, class: () => SRD_CLASSES, subclass: () => SRD_SUBCLASSES, feat: () => SRD_FEATS };
  function put(kind, e) {
    const o = Object.assign({}, e, FLAG);
    if (LIST[kind]) { const L = LIST[kind](); if (L.some(x => (e.key && x.key === e.key) || lc(x.clean || x.name) === lc(e.name))) return false; L.push(o); return true; }
    const T = TABLE[kind] && TABLE[kind](); if (!T) return false;
    if (kind === 'feat') {
      const k = e.key; if (T[k]) return false; T[k] = Object.assign({}, e.feat, FLAG); const nm = typeof _feCodeKey === 'function' ? _feCodeKey(e.name) : k;
      if (e.engine) { FEAT_ENGINE[k] = JSON.parse(JSON.stringify(e.engine)); FEAT_ENGINE[k]._add = true; _FE_BY_NAME[_feClean(e.name)] = k; if ((e.engine.picks || []).length && !FEAT_EXTRA_CHOICES[nm]) FEAT_EXTRA_CHOICES[nm] = { type: 'feat_engine', key: k, _add: true }; }
      if (e.asiPool && !FEAT_ASI_CHOICES[nm]) { const p = e.asiPool.slice(); p._add = true; FEAT_ASI_CHOICES[nm] = p; }
      return true;
    }
    if (T[e.key] || (kind !== 'subclass' && Object.values(T).some(x => lc(x.name) === lc(e.name)))) return false;
    if (kind === 'class') { T[e.key] = Object.assign(o, { subclasses: [] }); if (!SRD_CLASS_RESOURCES[e.key]) SRD_CLASS_RESOURCES[e.key] = []; if (!SRD_CLASS_CHOICES[e.key]) SRD_CLASS_CHOICES[e.key] = []; return true; }
    if (kind === 'subclass') { const c = SRD_CLASSES[e.cls]; if (!c) return false; o.features = (e.features || []).map(f => Object.assign({}, f)); o.bonusSpells = (e.bonusSpells || []).slice(); if (!(c.subclasses || (c.subclasses = [])).includes(e.name)) c.subclasses.push(e.name); }
    T[e.key] = o; return true;
  }
  function takeAllOut() {
    for (const L of Object.values(LIST)) { const a = L(); for (let i = a.length - 1; i >= 0; i--) if (a[i]._add) a.splice(i, 1); }
    for (const [k, s] of Object.entries(SRD_SUBCLASSES)) if (s._add) { const c = SRD_CLASSES[k.split('/')[0]]; if (c && c.subclasses) c.subclasses = c.subclasses.filter(n => n !== s.name); }
    for (const T of Object.values(TABLE)) { const t = T(); for (const k of Object.keys(t)) if (t[k]._add) delete t[k]; }
    for (const T of [FEAT_ENGINE, FEAT_EXTRA_CHOICES, FEAT_ASI_CHOICES]) for (const k of Object.keys(T)) if (T[k] && T[k]._add) delete T[k];
    for (const [n, k] of Object.entries(_FE_BY_NAME)) if (!FEAT_ENGINE[k]) delete _FE_BY_NAME[n];
  }
  // creatures are only unpacked when something looks at them, so the added ones wait for that
  let beastsIn = new Set();
  function beasts() {
    if (!_VB.list) return; const want = new Map(books.filter(b => b.on).map(b => ['add:' + b.id, b]));
    for (const f of beastsIn) if (!want.has(f)) { delete _VB.books[f]; _VB.list = _VB.list.filter(e => e.f !== f); }
    beastsIn = new Set([...beastsIn].filter(f => want.has(f)));
    for (const [f, b] of want) if (!beastsIn.has(f)) { const L = b.rows.filter(r => r.kind === 'creature').map(r => r.e); beastsIn.add(f); if (L.length) creaturesAdd(L, f); }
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
  function apply(redraw) {
    takeAllOut(); kept = new Set(); const c = typeof currentChar !== 'undefined' ? currentChar : null, mine = new Set(Object.keys((c && c.addedFrom) || {})), later = [];
    const lay = (L, only) => { for (const kind of PUT) for (const b of L) { if (kind === 'creature') continue; for (const r of b.rows) if (r.kind === kind && (!only || mine.has(idOf(kind, r.e)))) { if (kind === 'item' && !_dmgItemsLoaded) { later.push(r.e); continue; } if (put(kind, r.e) && only) kept.add(b.name); } } };
    lay(books.filter(b => b.on)); if (mine.size) lay(books.filter(b => !b.on), true);
    if (later.length) _dmgAfterFill.push(() => later.forEach(e => { if (books.some(b => b.id === e._b)) put('item', e); }));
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
    for (const f of L) try { if (f.text.length > MAX) throw new Error('too big'); files.push({ name: f.name, data: JSON.parse(f.text.replace(/^\uFEFF/, '')), from: f.from }); } catch (e) { bad.push(`${f.name}: ${e.message === 'too big' ? 'too big for the sheet to read' : 'not a .json file the sheet can read'}`); }
    let got = { books: [], problems: [], look: null }; 
    if (files.length) { takeAllOut(); try { const ids = new Set(files.flatMap(f => ((f.data && f.data.spell) || []).map(x => x && x.source))); got = ContentRead.read(files, books.filter(b => !ids.has(b.id)).flatMap(b => b.rows.filter(r => r.kind === 'spell').map(r => r.e))); } finally { apply(); } }
    const added = [], left = [];
    for (const b of got.books) {
      left.push(...b.left); if (!b.rows.length) continue; const was = books.find(x => x.id === b.id);
      // another file of a book that is already here adds to it; the same entries are replaced
      const ids = new Set(b.rows.map(r => idOf(r.kind, r.e))), rows = was ? was.rows.filter(r => !ids.has(idOf(r.kind, r.e))).concat(b.rows) : b.rows;
      const rec = { id: b.id, name: b.name !== b.id ? b.name : was ? was.name : b.name, by: b.by || (was && was.by) || '', on: true, at: was ? was.at : Date.now(), from: files.length === 1 ? files[0].from || files[0].name : '', rows };
      await db.put(rec); if (was) books[books.indexOf(was)] = rec; else books.push(rec); beastsIn.delete('add:' + b.id); added.push({ b: rec, n: b.rows.length, was: !!was });
    }
    if (got.look) { let n = 0; for (const b of books) { let hit = false; for (const r of b.rows) if (r.kind === 'spell') { const k = ContentRead.classesFor(got.look, r.e); if (k.length && k.some(x => !(r.e.classes || []).includes(x))) { r.e.classes = [...new Set([...(r.e.classes || []), ...k])]; n++; hit = true; } } if (hit) await db.put(b); } if (n) got.problems.push(`Class lists filled in for ${plural(n, 'spell')}`); }
    apply(true);
    const lone = added.flatMap(a => a.b.rows).filter(r => r.kind === 'spell' && !(r.e.classes || []).length).length;
    const msg = []; if (lone) msg.push(`${plural(lone, 'spell')} ${lone > 1 ? 'don’t' : 'doesn’t'} say which classes can learn ${lone > 1 ? 'them' : 'it'}, so ${lone > 1 ? 'they show' : 'it shows'} in the Library but not on a class’s list`);
    if (left.length) msg.push(`${left.length} already on the sheet, so left as ${left.length > 1 ? 'they were' : 'it was'}: ${left.slice(0, 5).join(', ')}${left.length > 5 ? '…' : ''}`);
    note = { ok: added.map(a => `${a.b.name}: ${counts(a.b)}`), msg: [...bad, ...got.problems, ...msg], none: !added.length };
    return added;
  }
  const counts = b => { const n = {}; b.rows.forEach(r => { n[r.kind] = (n[r.kind] || 0) + 1; }); return ORDER.filter(k => n[k]).map(k => plural(n[k], k)).join(', '); };
  const working = async fn => { if (busy) return; busy = true; note = null; draw(); await new Promise(r => setTimeout(r, 30)); try { await fn(); } catch (e) { note = { ok: [], msg: [e.message], none: true }; } busy = false; draw(); };
  const addFiles = L => working(async () => { const T = []; for (const f of L) T.push({ name: f.name, text: await f.text() }); await addTexts(T); });
  const addLink = u => working(async () => {
    const L = String(u).split(/\s+/).filter(Boolean).map(linkOf); if (!L.length) throw new Error('Paste a link first'); const T = [];
    for (const x of L) { let r; try { r = await fetch(x, { credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch (e) { throw new Error(`${new URL(x).hostname} doesn’t let other sites read its files. Download the file, then use “Choose files”.`); } if (!r.ok) throw new Error(`Nothing found at that link (${r.status})`); T.push({ name: decodeURIComponent(x.split('/').pop().split('?')[0]) || 'link', text: await r.text(), from: x }); }
    await addTexts(T); });
  async function toggle(id) { const b = books.find(x => x.id === id); if (!b) return; b.on = !b.on; await db.put(b); apply(true); draw(); }
  async function remove(id) { await db.del(id); books = books.filter(b => b.id !== id); sure = open = null; note = null; apply(true); draw(); }

  // ── the window ──
  const E = document.createElement('div'); E.id = 'content-modal'; E.className = 'modal-overlay hidden';
  E.innerHTML = '<div class="modal-box" style="max-width:640px;max-height:calc(88vh / var(--zoom, 1));display:flex;flex-direction:column"><div class="modal-title">Add content<span class="modal-close" role="button" tabindex="0" aria-label="Close">✕</span></div><div class="ct-body" style="overflow-y:auto;flex:1;min-height:0"></div></div>'; document.body.appendChild(E);
  const body = E.querySelector('.ct-body');
  const details = b => { const by = {}; b.rows.forEach(r => (by[r.kind] = by[r.kind] || []).push(r.e)); return ORDER.filter(k => by[k]).map(k => { const L = by[k].sort((x, y) => x.name.localeCompare(y.name)), part = L.filter(e => e._w && (e._w.todo || []).length).length;
    return `<p><b>${esc(plural(L.length, k))}</b> ${esc(L.slice(0, 80).map(e => e.name).join(', '))}${L.length > 80 ? ` and ${num(L.length - 80)} more` : ''}${part && k !== 'creature' ? `<br><small>${part === L.length ? 'Some effects' : `Some effects of ${part}`} are text to read, not worked out by the sheet.</small>` : ''}</p>`; }).join(''); };
  function draw() {
    const keep = body.scrollTop, link = body.querySelector('#ct-link'), typed = link && !note ? link.value : '';
    body.innerHTML = `<p class="ct-in">The sheet comes with the free SRD rules. Add books and homebrew you have as files in the 5e.tools format (.json). They stay in this browser.</p>
      <div class="ct-drop"><button type="button" class="btn-primary" data-c="files" ${busy ? 'disabled' : ''}>${busy ? 'Reading…' : 'Choose files'}</button><input type="file" id="ct-file" accept=".json,application/json" multiple hidden>
        <form><label for="ct-link">or paste a link to a file</label><div><input id="ct-link" class="info-input" type="text" inputmode="url" autocomplete="off" placeholder="https://" value="${esc(typed)}"><button type="submit" class="tbtn" ${busy ? 'disabled' : ''}>Add</button></div></form></div>
      <div aria-live="polite">${note ? `<div class="ct-note${note.none ? ' bad' : ''}">${note.ok.map(t => `<p><b>Added</b> ${esc(t)}</p>`).join('')}${note.none && !note.msg.length ? '<p>There was nothing new in that file.</p>' : ''}${note.msg.map(t => `<p>${esc(t.replace(/[.!…]$/, ''))}.</p>`).join('')}</div>` : ''}</div>
      ${books.length ? `<h3>On this device</h3><ul>${books.slice().sort((a, b) => a.name.localeCompare(b.name)).map(b => `<li data-id="${esc(b.id)}" class="${b.on ? '' : 'off'}"><div class="ct-row"><button type="button" class="ct-name" data-c="open" aria-expanded="${open === b.id}"><b>${esc(b.name)}</b><span>${esc(counts(b))}</span></button>
        <button type="button" role="switch" aria-checked="${!!b.on}" aria-label="${esc(b.name)}" class="ct-sw" data-c="sw"><i></i></button></div>
        ${open === b.id ? `<div class="ct-more">${b.by ? `<p>By ${esc(b.by)}</p>` : ''}${details(b)}${sure === b.id ? `<p>Characters that use it keep the names, but lose the text and effects.</p><button type="button" class="tbtn ct-bad" data-c="rm">Remove it</button> <button type="button" class="tbtn" data-c="no">Keep it</button>` : `<button type="button" class="tbtn" data-c="ask">Remove</button>`}</div>` : ''}</li>`).join('')}</ul>` : ''}`;
    body.scrollTop = keep;
  }
  body.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c, li = b.closest('li'), id = li && li.dataset.id;
    if (c === 'files') return body.querySelector('#ct-file').click(); if (c === 'open') { open = open === id ? null : id; sure = null; return draw(); } if (c === 'sw') return toggle(id); if (c === 'ask') { sure = id; return draw(); } if (c === 'no') { sure = null; return draw(); } if (c === 'rm') return remove(id); });
  body.addEventListener('submit', e => { e.preventDefault(); addLink(body.querySelector('#ct-link').value); });
  body.addEventListener('change', e => { if (e.target.id === 'ct-file') { const f = [...e.target.files]; e.target.value = ''; if (f.length) addFiles(f); } });
  E.addEventListener('dragover', e => e.preventDefault()); E.addEventListener('drop', e => { e.preventDefault(); const f = [...((e.dataTransfer || {}).files || [])]; if (f.length) addFiles(f); });
  { const x = E.querySelector('.modal-close'); x.onclick = () => closeModal('content-modal'); x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeModal('content-modal'); } }; }
  function show() { note = null; sure = null; draw(); openModal('content-modal'); }
  { const m = document.getElementById('tb-more-menu'); if (m) { const b = document.createElement('button'); b.className = 'tbtn'; b.setAttribute('role', 'menuitem'); b.textContent = '＋ Add content'; b.onclick = () => { tbMoreClose(); show(); }; const f = m.firstElementChild; f ? f.after(b) : m.append(b); } }
  const st = document.createElement('style'), R = '#content-modal'; st.textContent = `
${R} .ct-body{font-family:var(--font-ui);font-size:14px;line-height:1.5;color:var(--text2)}${R} p{margin:0 0 8px}${R} .ct-in{margin-bottom:14px}
${R} .ct-drop{display:grid;gap:12px;padding:14px;border:1.5px dashed var(--border2,var(--border));border-radius:12px;margin-bottom:14px}${R} form label{display:block;font-size:13px;margin-bottom:4px}${R} form div{display:flex;gap:8px}${R} form input{flex:1;min-width:0;font-size:15px;min-height:40px}${R} form button{flex:none;min-width:64px}
${R} .ct-note{padding:12px 14px;border-radius:10px;background:var(--bg3);margin-bottom:14px}${R} .ct-note p:last-child{margin:0}${R} .ct-note b{color:var(--accent)}${R} .ct-note.bad{border:1px solid var(--red)}
${R} h3{font-size:14px;font-weight:600;color:var(--text-hi,var(--text));margin:4px 0 8px}${R} ul{list-style:none;margin:0;padding:0;border:1px solid var(--border);border-radius:12px;overflow:hidden}${R} li+li{border-top:1px solid var(--border)}
${R} .ct-row{display:flex;align-items:center;gap:8px;padding-right:12px}${R} .ct-name{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:12px 14px;min-height:56px;background:none;border:0;text-align:left;font:inherit;color:inherit;cursor:pointer}${R} .ct-name b{font-size:15px;font-weight:600;color:var(--text-hi,var(--text));overflow-wrap:anywhere}${R} .ct-name span{font-size:13px}${R} .ct-name:hover{background:var(--bg3)}${R} .off .ct-name{opacity:.6}
${R} .ct-sw{flex:none;width:50px;height:44px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}${R} .ct-sw i{position:relative;width:44px;height:26px;border-radius:13px;background:var(--border2,var(--border));transition:background .15s}${R} .ct-sw i::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}${R} .ct-sw[aria-checked=true] i{background:var(--accent)}${R} .ct-sw[aria-checked=true] i::after{transform:translateX(18px)}
${R} :is(button):focus-visible{outline:2px solid var(--accent);outline-offset:-2px}${R} .ct-more{padding:4px 14px 14px;font-size:13.5px;overflow-wrap:anywhere}${R} .ct-more b{color:var(--text)}${R} .ct-more small{font-size:12.5px;color:var(--text3)}${R} .ct-more .tbtn{min-height:38px;font-size:13px}${R} .ct-bad{color:var(--red)!important;border-color:var(--red)!important}`; document.head.appendChild(st);

  const load = async () => { try { books = (await db.all() || []).filter(b => b && b.id && Array.isArray(b.rows)).sort((a, b) => (a.at || 0) - (b.at || 0)); } catch (e) { books = []; console.warn('[content]', e); } if (books.length) apply(); };
  const ready = load();
  return { ready, show, addTexts, toggle, remove, linkOf, apply, books: () => books,
    dump: async () => books.map(strip),
    restore: async L => { let n = 0; for (const x of L || []) { const b = ContentRead.clean(x); if (!b || !b.id || !Array.isArray(b.rows)) continue; b.rows = b.rows.filter(r => r && NAME[r.kind] && r.e && r.e.name); await db.put(b); n++; } beastsIn = new Set(); if (_VB.list) _VB.list = _VB.list.filter(e => !String(e.f).startsWith('add:')); await load(); apply(true); return n; } };
})();
window.Content = Content;
