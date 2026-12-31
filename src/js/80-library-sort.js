// ═══════════════════════════════════════════════════════════════════════
// LIBRARY: SORT, AND FROM–TO FILTERS (step 120, 29 Dec 2026)
// Every page of the Library, the DM's Vault and every "Browse / choose" window (all one screen, block 073):
//   - Sort by what matters on that page, either way round. The choice is remembered per page (choosing a form starts at the highest CR)
//   - From–to filters: exact Challenge Rating, spell level, HP, AC, cost, weight, level needed
// _V.st[tab].rg = { range id: [from, to] } (null = open); sort choices live in localStorage 'vault_sort'.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const num = v => { const m = /-?\d[\d,]*(\.\d+)?/.exec(String(v ?? '')); return m ? +m[0].replace(/,/g, '') : null; };
  const gp = v => { const n = num(v), m = /\b(cp|sp|ep|gp|pp)\b/i.exec(String(v ?? '')); return n == null || !m ? null : n * ({ cp: .01, sp: .1, ep: .5, gp: 1, pp: 10 })[m[1].toLowerCase()]; };
  const lb = v => { const s = String(v ?? '').replace('½', '.5').replace('¼', '.25').replace('¾', '.75'), f = /^(\d+)\/(\d+)/.exec(s), n = f ? f[1] / f[2] : /^[\d.,]/.test(s) ? num(s) : null; return n == null ? null : /oz/i.test(s) ? n / 16 : n; };
  const need = d => { if (d.minLevel) return +d.minLevel; const m = /\blevel (\d+)|\b(?:artificer|barbarian|bard|cleric|druid|fighter|monk|paladin|psion|ranger|rogue|sorcerer|warlock|wizard) (\d+)/i.exec(d.prereq || ''); return m ? +(m[1] || m[2]) : 0; };
  const speed = d => { const L = String(d.sp || '').match(/\d+(?= ?f)/g); return L ? Math.max(...L.map(Number)) : null; };
  const feet = s => { s = String(s || ''); if (/^self|^s:/i.test(s)) return 0; if (/touch/i.test(s)) return 5; if (/sight|unlimited/i.test(s)) return 1e9; const n = num(s); return n == null ? null : /mile/i.test(s) ? n * 5280 : n; };
  const SZ = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'], TIME = ['Action', 'Bonus action', 'Reaction', 'Longer'];
  const crTxt = n => ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[n] || String(n);

  // sort: [id, label, value, heading(r) or null for one list, highest first to begin with]. id '' = the page's own groups
  const NAME = ['name', 'Name', r => r.name.toLowerCase()], BOOK = ['src', 'Book', r => vaultSourceName(r.f.src[0]).toLowerCase(), r => vaultSourceName(r.f.src[0])];
  const SORT = {
    bestiary: [['cr', 'Challenge Rating', r => r.crn, r => r.crn == null ? 'CR unknown' : 'CR ' + crTxt(r.crn)], NAME, ['type', 'Creature type', r => r.f.type[0], r => r.f.type[0]], ['size', 'Size', r => SZ.indexOf(r.f.size[0]), r => r.f.size[0] || 'Size unknown'],
      ['hp', 'Hit Points', r => num(r.d.hp), null, 1], ['ac', 'Armor Class', r => num(r.d.ac), null, 1], ['speed', 'Fastest speed', r => speed(r.d), null, 1], BOOK],
    spells: [['', 'Level'], NAME, ['school', 'School', r => r.f.school[0], r => r.f.school[0]], ['time', 'Casting time', r => TIME.indexOf(r.f.time[0]), r => r.f.time[0]], ['range', 'Range', r => feet(r.d.range), null, 1], BOOK],
    magic: [['', 'Rarity'], NAME, ['type', 'Type', r => (r.types || []).find(t => t !== 'Variant') || 'Variant', r => (r.types || []).find(t => t !== 'Variant') || 'Variant'], ['att', 'Attunement', r => ['Not needed', 'Needed', 'Only for some'].indexOf(r.f.att[0]), r => 'Attunement: ' + r.f.att[0].toLowerCase()], BOOK],
    itemlib: [['', 'Kind'], NAME, ['cat', 'Category', r => r.f.cat[0], r => r.f.cat[0]], ['cost', 'Cost', r => gp(r.d.value), null, 1], ['wt', 'Weight', r => lb(r.d.weight), null, 1], BOOK],
    featlib: [['', 'Type'], NAME, ['lvl', 'Level needed', r => need(r.d), r => need(r.d) ? 'Level ' + need(r.d) : 'No level needed'], BOOK],
    opts: [['', 'Name'], ['lvl', 'Level needed', r => need(r.d), r => need(r.d) ? 'Level ' + need(r.d) : 'No level needed']],
    classes: [['', 'Class'], NAME, BOOK],
    species: [['', 'Creature type'], NAME, ['speed', 'Speed', r => r.d.speed || 30, null, 1], ['dv', 'Darkvision', r => r.d.darkvision || 0, null, 1], BOOK],
    bgs: [['', 'Book'], NAME, ['feat', 'Origin feat', r => r.f.feat[0], r => r.f.feat[0]]],
    chars: [['', 'Campaign'], NAME, ['lvl', 'Level', r => parseInt(r.d.level) || 1, r => 'Level ' + (parseInt(r.d.level) || 1), 1], ['cls', 'Class', r => r.f.cls[0], r => r.f.cls[0]], ['hp', 'Hit Points left', r => { const m = parseInt(r.d.hp_max) || 0; return m ? (parseInt(r.d.hp_current) || 0) / m : null; }]],
    raw: [['', 'Section'], NAME, BOOK],
  };
  // from–to filters: [id, label, value, unit words, list of choices from the entries (true) or a typed number]. The first one stands beside Sort
  const RANGE = {
    bestiary: [['cr', 'CR', r => r.crn, crTxt, true], ['hp', 'Hit Points', r => num(r.d.hp)], ['ac', 'Armor Class', r => num(r.d.ac)]],
    spells: [['lvl', 'Level', r => r.d.level, n => n ? String(n) : 'Cantrip', true]],
    itemlib: [['cost', 'Cost (GP)', r => gp(r.d.value)], ['wt', 'Weight (lb.)', r => lb(r.d.weight)]],
    featlib: [['lvl', 'Level needed', r => need(r.d), n => n ? String(n) : 'None', true]],
    opts: [['lvl', 'Level needed', r => need(r.d), n => n ? String(n) : 'None', true]],
    chars: [['lvl', 'Level', r => parseInt(r.d.level) || 1, String, true]],
  };
  const ranges = () => RANGE[_V.tab] || [], sorts = () => { const L = SORT[_V.tab] || []; return _V.tab === 'opts' && !_vRows().some(r => need(r.d)) ? [] : L; };
  const DIR = { name: ['A to Z', 'Z to A'], num: ['Low to high', 'High to low'], own: ['First to last', 'Last to first'] };
  const dirWords = S => S[0] === '' ? (/spells|magic/.test(_V.tab) ? DIR.num : /bgs|opts/.test(_V.tab) ? DIR.name : DIR.own) : /^(cr|size|hp|ac|speed|range|cost|wt|lvl|dv)$/.test(S[0]) ? DIR.num : /^(time|att)$/.test(S[0]) ? DIR.own : DIR.name;

  // ── the choice, per page (and apart for choosing) ──
  let mem = {}; try { mem = JSON.parse(localStorage.getItem('vault_sort')) || {}; } catch (e) {}
  const memKey = () => (_V.pick ? 'pick:' : '') + _V.tab;
  function sortNow() { const L = sorts(); if (!L.length) return null; const m = mem[memKey()], S = (m && L.find(x => x[0] === m[0])) || L[0], first = _V.pick && _V.tab === 'bestiary' && S[0] === 'cr' ? 1 : S[4] || 0; return { S, desc: !!(m && m[0] === S[0] && m[1] != null ? m[1] : first) }; }
  function setSort(id, desc) { mem[memKey()] = [id, desc == null ? null : desc ? 1 : 0]; try { localStorage.setItem('vault_sort', JSON.stringify(mem)); } catch (e) {} vaultDraw(); }

  // ── filtering ──
  const rgOn = id => { const x = (_vS().rg || {})[id]; return x && (x[0] != null || x[1] != null) ? x : null; };
  const words = R => { const x = rgOn(R[0]), f = R[3] || (n => n.toLocaleString()); return !x ? '' : R[1] + ' ' + (x[0] == null ? 'up to ' + f(x[1]) : x[1] == null ? f(x[0]) + ' or more' : x[0] === x[1] ? f(x[0]) : f(x[0]) + ' to ' + f(x[1])); };
  { const _p = _vPass; window._vPass = _vPass = function (r, skip) { for (const R of ranges()) { const x = rgOn(R[0]); if (!x) continue; const v = R[2](r); if (v == null || (x[0] != null && v < x[0]) || (x[1] != null && v > x[1])) return false; } return _p.apply(this, arguments); }; }
  function setRange(id, end, v) { const st = _vS(), rg = st.rg = st.rg || {}, x = rg[id] = rg[id] || [null, null]; x[end] = v; if (x[0] != null && x[1] != null && x[0] > x[1]) x[1 - end] = v; if (x[0] == null && x[1] == null) delete rg[id]; vaultDraw(); }
  window.vaultRangeCount = () => ranges().filter(R => rgOn(R[0])).length;
  { const _c = vaultClear; window.vaultClear = vaultClear = function () { _vS().rg = {}; return _c.apply(this, arguments); }; }
  { const _k = vaultPick; window.vaultPick = vaultPick = function (cfg) { try { if (cfg && cfg.tab) _vS(cfg.tab).rg = {}; } catch (e) {} return _k.apply(this, arguments); }; }
  { const _b = vaultClassBack; window.vaultClassBack = vaultClassBack = function () { _vS('classes').rg = {}; return _b.apply(this, arguments); }; }

  // ── ordering ──
  { const _g = _vGroups; window._vGroups = _vGroups = function () {
      const o = _g.apply(this, arguments), N = sortNow(), T = _V.stream; if (!N || !T) return o; const [id, , val, head] = N.S;
      if (id === '') { if (N.desc) { T.order.reverse(); if (T.order.length === 1) T.order[0][1] = T.order[0][1].slice().reverse(); } return o; }
      const L = T.order.flatMap(x => x[1]).map(r => [r, val(r)]), sg = N.desc ? -1 : 1, gone = v => v == null || v === -1 || Number.isNaN(v);
      L.sort((a, b) => gone(a[1]) !== gone(b[1]) ? (gone(a[1]) ? 1 : -1) : (gone(a[1]) ? 0 : sg * (typeof a[1] === 'string' ? a[1].localeCompare(b[1]) : a[1] - b[1])) || a[0].name.localeCompare(b[0].name));
      const by = new Map(); L.forEach(([r]) => { const h = head ? head(r) : `${N.S[1]}: ${dirWords(N.S)[+N.desc].toLowerCase()}`; (by.get(h) || by.set(h, []).get(h)).push(r); });
      T.order = [...by]; T.heads = true; return o; }; }
  const colour = (h, r) => { const id = sortNow().S[0], C = _vC(); try { return id === 'cr' ? C.groupColour(r.group) : /^(type|school|cls|cat)$/.test(id) ? r.col : 'var(--accent)'; } catch (e) { return 'var(--accent)'; } };
  { const _a = _vAppend; window._vAppend = _vAppend = function (k) {
      const T = _V.stream, main = $('vt-main'); if (!T || !T.heads || !main || T.tab !== _V.tab) return _a.apply(this, arguments);
      const C = _vC(); let done = 0;
      while (k > 0 && T.gi < T.order.length) {
        const [h, L] = T.order[T.gi]; let grid = main.querySelector(`.vt-grid[data-gi="${T.gi}"]`);
        if (!grid) { main.insertAdjacentHTML('beforeend', `<div class="vt-group"><div class="vt-ghead"><span class="vt-dot" style="background:${colour(h, L[0])}"></span><span class="vt-gname">${esc(h)}</span><span class="vt-gnote">${esc(C.async && C.groupNote ? C.groupNote(L[0].group) : '')}</span><span class="vt-gcount">${L.length.toLocaleString()}</span></div><div class="vt-grid" data-gi="${T.gi}"></div></div>`); grid = main.querySelector(`.vt-grid[data-gi="${T.gi}"]`); }
        const part = L.slice(T.off, T.off + k); grid.insertAdjacentHTML('beforeend', part.map(r => C.card(r)).join('')); T.off += part.length; T.shown += part.length; k -= part.length; done += part.length;
        if (part.some(r => r.gl)) _vGlyphPump(); if (T.off >= L.length) { T.gi++; T.off = 0; }
      }
      return done; }; }

  // ── how a creature moves: its own filter ("Flying" was one of the "Has" boxes) ──
  { const B = VAULT_LIB.bestiary, _r = B.rows; B.rows = function () { const L = _r.apply(this, arguments); L.forEach(r => { const s = String(r.d.sp || ''), x = String(r.d.x || ''); r.f.mv = [/fly/i.test(s) || x.includes('F') ? 'Fly' : null, /swim/i.test(s) ? 'Swim' : null, /climb/i.test(s) ? 'Climb' : null, /burrow/i.test(s) ? 'Burrow' : null].filter(Boolean); }); return L; };
    const F = B.facets, h = F.find(f => f.id === 'has'); if (h) h.values = h.values.filter(v => v !== 'Flying'); F.splice(F.findIndex(f => f.id === 'size') + 1, 0, { id: 'mv', label: 'Can', values: ['Fly', 'Swim', 'Climb', 'Burrow'], every: true }); }

  // ── the controls ──
  const steps = R => [...new Set(_vRows().map(R[2]).filter(v => v != null))].sort((a, b) => a - b);
  function rangeHtml(R, at) {
    const x = (_vS().rg || {})[R[0]] || [null, null], f = R[3] || String, box = end => { const lab = `${R[1]}, ${end ? 'highest' : 'lowest'}`, id = `data-rg="${R[0]}" data-end="${end}" data-at="${at}" aria-label="${esc(lab)}"`;
      if (R[4]) { const L = steps(R); if (x[end] != null && !L.includes(x[end])) L.push(x[end]); L.sort((a, b) => a - b); return `<select ${id}><option value="">${end ? 'Highest' : 'Lowest'}</option>${L.map(v => `<option value="${v}"${x[end] === v ? ' selected' : ''}>${esc(f(v))}</option>`).join('')}</select>`; }
      return `<input type="number" inputmode="decimal" min="0" step="any" ${id} placeholder="${end ? 'Any' : '0'}" value="${x[end] ?? ''}">`; };
    return `<span class="vt-rg"><span class="vt-rgl">${esc(R[1])}</span>${box(0)}<span class="vt-rgl">to</span>${box(1)}</span>`;
  }
  function controls() {
    const r = $('vault-root'), bar = r && r.querySelector('.vt-bar'), main = $('vt-main'), old = $('vt-sort'); if (!bar || !main) return;
    const ok = !VAULT_LEGACY[_V.tab] && _V.tab !== 'sources' && VAULT_LIB[_V.tab], small = matchMedia('(max-width:900px)').matches, N = ok ? sortNow() : null; if (!N) { if (old) old.remove(); return; }
    const a = document.activeElement, foc = a && a.closest && a.closest('#vt-sort,.vt-rgs') ? [a.id, a.dataset.rg, a.dataset.end, a.dataset.at] : null;
    const R = ranges(), one = R[0] && R[0][4] && steps(R[0]).length > 1 ? R[0] : null, el = old || document.createElement('div'); el.id = 'vt-sort'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Sort and range');
    el.innerHTML = `<span class="vt-rg"><label class="vt-rgl" for="vt-sortby">Sort by</label><select id="vt-sortby">${sorts().map(s => `<option value="${s[0]}"${s === N.S ? ' selected' : ''}>${esc(s[1])}</option>`).join('')}</select><button type="button" id="vt-sortdir" title="Turn the order round">${esc(dirWords(N.S)[+N.desc])}<span aria-hidden="true">${N.desc ? '↓' : '↑'}</span></button></span>${one ? rangeHtml(one, 'bar') : ''}`;
    if (small) { const c = main.querySelector('.vt-crumb,.vt-rawbar'); if (c) c.after(el); else main.prepend(el); } else if (el.parentElement !== bar) bar.querySelector('#vt-q').after(el);
    // the filter column: every from–to filter of the page
    const side = $('vt-side'); if (side) { side.querySelectorAll('.vt-rgs').forEach(e => e.remove()); if (R.length) { const box = document.createElement('div'); box.className = 'vt-rgs'; box.innerHTML = R.map(x => `<div class="vt-fh">${esc(x[1])}</div>${rangeHtml(x, 'side').replace(/<span class="vt-rgl">(?!to<)[^<]*<\/span>/, '')}`).join('');
      const src = side.querySelector('.vt-srcbox'); if (src) src.after(box); else { const h = side.querySelector('.vt-shead'); if (h) h.after(box); else side.prepend(box); } } }
    // what is on: a chip like the other filters, and the count on the Filters button
    const on = R.filter(x => rgOn(x[0]));
    if (on.length) { let row = main.querySelector('.vt-onrow'); if (!row) { row = document.createElement('div'); row.className = 'vt-onrow'; row.innerHTML = '<button type="button" class="vt-onall">Clear all</button>'; const at = main.querySelector('.vt-quickrow') || (small ? el : main.querySelector('.vt-crumb,.vt-rawbar')); if (at) at.after(row); else main.prepend(row); }
      row.insertAdjacentHTML('afterbegin', on.map(x => `<button type="button" class="vt-onr" data-r="${x[0]}" aria-label="Remove filter: ${esc(words(x))}">${esc(words(x))}</button>`).join('')); }
    if (foc) { const n = foc[0] ? $(foc[0]) : [...r.querySelectorAll('[data-rg]')].find(e => e.dataset.rg === foc[1] && e.dataset.end === foc[2] && e.dataset.at === foc[3]); if (n) n.focus({ preventScroll: true }); }
  }
  { const _d = vaultDraw; window.vaultDraw = vaultDraw = function (part) { const o = _d.apply(this, arguments); try { const r = $('vault-root'); if (part !== 'detail' && r && r.style.display !== 'none') controls(); } catch (e) { console.warn('[library] sort', e); } return o; }; }
  const keepSheet = f => { const r = $('vault-root'), was = r && r.classList.contains('filters'); f(); if (was && !r.classList.contains('filters')) r.classList.add('filters'); };
  document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('#vault-root')) return; if (t.id === 'vt-sortby') setSort(t.value, null); else if (t.dataset.rg) { const v = t.value.trim(); keepSheet(() => setRange(t.dataset.rg, +t.dataset.end, v === '' || !isFinite(+v) ? null : +v)); } });
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#vt-sortdir,.vt-onr,.vt-also button'); if (!t) return; if (t.id === 'vt-sortdir') { const N = sortNow(); setSort(N.S[0], !N.desc); } else if (t.dataset.r) { const rg = _vS().rg || {}; delete rg[t.dataset.r]; vaultDraw(); } else _vS(t.dataset.t).rg = {}; }, true);
  let was = null; addEventListener('resize', () => { const s = matchMedia('(max-width:900px)').matches; if (s !== was) { was = s; const r = $('vault-root'); if (r && r.style.display !== 'none' && $('vt-sort')) vaultDraw('keep'); } });

  const X = '#vault-root'; const st = document.createElement('style'); st.textContent = `
${X} #vt-sort{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;min-width:0}${X} .vt-rg{display:inline-flex;align-items:center;gap:6px;min-width:0}${X} .vt-rgl{font:500 max(13px,var(--fmin,0px))/1 var(--font-ui);color:var(--text2);white-space:nowrap;letter-spacing:0;text-transform:none}
${X} .vt-rg :is(select,input,button){min-height:38px;box-sizing:border-box;padding:0 10px;border:1px solid var(--border);border-radius:10px;background:var(--bg2);color:var(--text);font:500 max(14px,var(--fmin,0px))/1.2 var(--font-ui);letter-spacing:0;text-transform:none;min-width:0}${X} .vt-rg button{display:inline-flex;align-items:center;gap:6px;background:none;cursor:pointer;white-space:nowrap}${X} .vt-rg :is(select,button):hover{background:var(--bg3)}
${X} .vt-side > .vt-rgs{width:100%}${X} .vt-rgs .vt-rg{width:100%}${X} .vt-rgs :is(select,input){flex:1 1 0;width:0}
${X} .vt-onr{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 10px 0 12px;border:none;border-radius:15px;background:var(--accent-bg);color:var(--text);font:500 max(13px,var(--fmin,0px))/1 var(--font-ui);cursor:pointer}${X} .vt-onr::after{content:'✕';font-size:max(11px,var(--fmin,0px));color:var(--text3)}
@media (min-width:901px){${X} .vt-bar{flex-wrap:wrap;row-gap:8px}${X} #vt-sort{margin-left:8px}}
@media (max-width:900px){${X} #vt-sort{margin:0 0 12px;gap:8px}${X} .vt-rg :is(select,input){font-size:16px;min-height:44px}${X} .vt-rg button{min-height:44px}${X} #vt-sort > .vt-rg{flex:1 1 100%}${X} #vt-sort select{flex:1 1 0}}`; document.head.appendChild(st);
})();
