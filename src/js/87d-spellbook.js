// ═══════════════════════════════════════════════════════════════════════
// SPELLBOOK (31 Dec 2026)
// A wizard's book as a list you can choose from: grouped by level, with each spell's school, its casting time and range, Ritual and
// Concentration marks and a line on what it does. Filters for rituals, concentration, what is prepared and what is not, and a search
// that looks in the book first and offers spells to copy in below it.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const E = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), TH = ['Cantrips', '1st level', '2nd level', '3rd level', '4th level', '5th level', '6th level', '7th level', '8th level', '9th level'];
  const TIME = [[/^1 a$/i, 'Action'], [/^1 b(ns)?$/i, 'Bonus Action'], [/^1 rea(ction)?$/i, 'Reaction'], [/^(\d+) min$/i, '$1 min'], [/^1 h$/i, '1 hour'], [/^(\d+) h$/i, '$1 hours']], time = t => { for (const [a, b] of TIME) if (a.test(t || '')) return t.replace(a, b); return t || ''; };
  let filter = 'all', query = '', map = null, mapOf = null, mapN = 0;
  const find = k => { if (mapOf !== SRD_SPELL_LIST || mapN !== SRD_SPELL_LIST.length) { map = new Map(SRD_SPELL_LIST.map(s => [s.key, s])); mapOf = SRD_SPELL_LIST; mapN = map.size && SRD_SPELL_LIST.length; } return map.get(k) || SRD_SPELL_LIST.find(s => s.key === k); };
  const FILTERS = [['all', 'All', () => true], ['ritual', 'Rituals', x => x.d.ritual], ['conc', 'Concentration', x => x.d.conc], ['prep', 'Prepared', x => x.prep], ['not', 'Not prepared', x => !x.prep && x.level > 0]];
  const tags = d => (d.ritual ? '<span class="sb-tag sb-r">Ritual</span>' : '') + (d.conc ? '<span class="sb-tag sb-c">Concentration</span>' : '');
  const cost = d => /ƒ|†/.test(d.components || '') ? ' · costly component' : '';
  function row(x, end) {
    const d = x.d, col = typeof getSpellSchoolColor === 'function' ? getSpellSchoolColor(d.school) : 'var(--text3)', sig = (typeof schoolSigilSVG === 'function' && d.school && schoolSigilSVG(d.school, 18, col)) || '';
    return `<div class="sp-spellbook-row sb-row${x.prep ? ' sb-on' : ''}" data-k="${E(x.key)}" data-n="${E(x.name)}" title="Open the full spell"><span class="sb-sig" title="${E(d.school)}">${sig}</span>
      <span class="sb-main"><span class="sb-top"><b>${E(x.name)}</b>${tags(d)}</span><span class="sb-meta">${E([d.school, time(d.time), String(d.range || '').replace(/^S:\s*/, 'Self, ').replace(/-ft rad$/, '-ft radius')].filter(Boolean).join(' · '))}${cost(d)}</span>${d.desc ? `<span class="sb-sum">${E(d.desc)}</span>` : ''}</span>${end}</div>`;
  }
  const book = () => currentChar.spells.spellbook.map(s => { const d = find(s.key) || s; return { key: s.key, name: d.name || s.name, level: d.level ?? s.level ?? 0, d, prep: currentChar.spells.prepared.includes(s.key) }; }).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  function hit(x, m) { return m(x.name) || m(x.d.school || '') || m(x.d.desc || ''); }

  const count = renderSpellbookList;
  renderSpellbookList = window.renderSpellbookList = function () {
    const list = document.getElementById('sp-spellbook-list'), panel = document.getElementById('sp-spellbook-panel'); if (!list || !currentChar) return;
    if (panel && panel.style.display === 'none') return;      // no spellbook on this character: nothing to draw
    ensureSpellData(); const real = currentChar.spells.spellbook; currentChar.spells.spellbook = []; try { count(); } catch (e) {} currentChar.spells.spellbook = real; tally(real);
    const B = book(), m = query ? buildSearchMatcher(query) : null, f = FILTERS.find(x => x[0] === filter) || FILTERS[0]; let bar = document.getElementById('sb-bar');
    if (!bar) { const body = document.getElementById('sp-spellbook-body'), old = document.getElementById('sp-spellbook-search'); body.classList.add('sb');
      body.firstElementChild.className = 'sb-help'; body.firstElementChild.removeAttribute('style'); old.parentElement.hidden = true; old.parentElement.style.display = 'none';
      bar = document.createElement('div'); bar.id = 'sb-bar'; bar.innerHTML = `<input class="spell-search-input" type="search" id="sb-q" placeholder="Search your book, or find a spell to copy in" aria-label="Search your spellbook"><div class="sb-f" role="group" aria-label="Show"></div>`; body.insertBefore(bar, list);
      bar.querySelector('#sb-q').addEventListener('input', ev => { query = ev.target.value.trim(); renderSpellbookList(); });
      body.addEventListener('click', ev => { const b = ev.target.closest('button'), r = ev.target.closest('.sb-row'); if (b && b.dataset.f) { filter = b.dataset.f; renderSpellbookList(); return; }
        if (b && r) { ev.stopPropagation(); const k = r.dataset.k, at = list.scrollTop; if (b.dataset.a === 'prep') toggleSpellPrepared(k); else if (b.dataset.a === 'del') removeSpellFromSpellbook(k); else if (b.dataset.a === 'add') addSpellToSpellbook(k); renderSpellbookList(); list.scrollTop = at; return; }
        if (r) openSpellDetailModal(r.dataset.k, r.dataset.n); }); }
    body2(B);
    const show = B.filter(x => f[2](x) && (!m || hit(x, m))), rit = B.some(x => x.d.ritual);
    document.querySelector('#sp-spellbook-body .sb-help').textContent = `Prepare the spells you want for the day. Tap a spell to read it in full.${rit ? ' You can cast Rituals from the book without preparing them.' : ''}`;
    let last = -1, h = ''; show.forEach(x => { if (x.level !== last) { last = x.level; h += `<div class="sb-lv">${TH[last] || last}<span>${show.filter(y => y.level === last).length}</span></div>`; }
      h += row(x, `<span class="sb-end">${x.level > 0 ? `<button type="button" class="sb-prep" data-a="prep" aria-pressed="${x.prep}">${x.prep ? '✓ Prepared' : 'Prepare'}</button>` : ''}<button type="button" class="sp-del-btn sb-del" data-a="del" title="Take out of the book" aria-label="Take ${E(x.name)} out of the book">✕</button></span>`); });
    if (!h) h = `<p class="sb-none">${B.length ? (query ? 'Nothing in your book matches.' : 'No spells here.') : 'Your spellbook is empty. Search above to copy in a spell.'}</p>`;
    if (query) { const have = new Set(real.map(s => s.key)), more = SRD_SPELL_LIST.filter(s => s.level > 0 && (s.classes || []).includes('wizard') && !have.has(s.key) && m(s.name)).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)); if (more.length) h += `<div class="sb-lv sb-more">Not in your book<span>${more.length}</span></div>` + more.slice(0, 25).map(s => row({ key: s.key, name: s.name, level: s.level, d: s }, `<span class="sb-end"><em>${TH[s.level]}</em><button type="button" class="sb-prep" data-a="add">Copy in</button></span>`)).join(''); }
    list.innerHTML = h;
  };
  function body2(B) { const box = document.querySelector('#sb-bar .sb-f'); box.innerHTML = FILTERS.map(([k, n, f]) => { const c = B.filter(f).length; return c || k === 'all' || k === filter ? `<button type="button" data-f="${k}" aria-pressed="${k === filter}">${n} <small>${c}</small></button>` : ''; }).join(''); }
  // the count in the title, as before
  function tally(real) { const el = document.getElementById('sp-spellbook-count'); if (!el) return; const L = real.filter(s => s.level > 0), sp = typeof getSpellbookFreeSplit === 'function' ? getSpellbookFreeSplit() : null; if (!sp) { el.textContent = `${L.length} spells`; return; } el.textContent = `${L.length} spell${L.length === 1 ? '' : 's'}${sp.max > 0 ? ` · ${sp.free} of ${sp.max} free picks used` : ''}${sp.extra > 0 ? ` · ${sp.extra} copied` : ''}`; el.style.color = L.filter(s => (s.source || 'levelup') === 'levelup').length > sp.max && sp.max > 0 ? 'var(--amber)' : 'var(--text3)'; }

  const st = document.createElement('style'); st.textContent = `
.sb .sb-help{font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));color:var(--text2);margin:0 0 12px;line-height:1.5}
#sb-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}#sb-bar #sb-q{flex:1 1 260px;min-width:0;max-width:none;width:auto;min-height:40px;padding:6px 12px}
.sb-f{display:flex;flex-wrap:wrap;gap:6px}.sb-f button{min-height:36px;padding:4px 12px;border:1px solid var(--border2);border-radius:999px;background:none;color:var(--text2);font:500 max(13px,var(--fmin,0px)) var(--font-ui);cursor:pointer}.sb-f button small{font-size:max(12px,var(--fmin,0px));color:var(--text3);margin-left:2px}
.sb-f button[aria-pressed=true]{background:var(--accent-bg);border-color:var(--accent);color:var(--text-hi)}
.sb #sp-spellbook-list{gap:0!important;max-height:min(70vh,760px)!important;margin:0!important}
.sb-lv{position:sticky;top:0;z-index:1;display:flex;gap:8px;align-items:baseline;padding:12px 4px 6px;background:var(--bg2);font:600 max(14px,var(--fmin,0px)) var(--font-ui);color:var(--text);border-bottom:1px solid var(--border)}.sb-lv span{font-weight:400;color:var(--text3)}.sb-more{color:var(--text2)}
body .sp-spellbook-row.sb-row{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:2px 10px;align-items:center;padding:10px 4px;border:0;border-bottom:1px solid var(--border);border-radius:0;background:none;cursor:pointer;font-weight:400;font-family:var(--font-ui)}
body .sp-spellbook-row.sb-row:hover{background:var(--bg3)}.sb-sig{align-self:start;padding-top:2px}
.sb-main{display:flex;flex-direction:column;gap:2px;min-width:0}.sb-top{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}.sb-top b{font-size:max(15px,var(--fmin,0px));font-weight:600;color:var(--text-hi)}
.sb-meta{font-size:max(13px,var(--fmin,0px));color:var(--text3)}.sb-sum{font-size:max(13px,var(--fmin,0px));line-height:1.45;color:var(--text2);max-width:90ch}
.sb-tag{font-size:max(12px,var(--fmin,0px));line-height:1.3;padding:1px 8px;border-radius:999px;border:1px solid}.sb-r{color:var(--blue,var(--accent));border-color:color-mix(in srgb,var(--blue,var(--accent)) 55%,transparent)}.sb-c{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 55%,transparent)}
.sb-end{display:flex;align-items:center;gap:6px}.sb-end em{font-style:normal;font-size:max(13px,var(--fmin,0px));color:var(--text3)}.sb-prep{min-height:36px;padding:4px 14px;border:1px solid var(--border2);border-radius:999px;background:none;color:var(--text);font:500 max(13px,var(--fmin,0px)) var(--font-ui);cursor:pointer;white-space:nowrap}.sb-prep[aria-pressed=true]{border-color:var(--accent);background:var(--accent-bg);color:var(--text-hi)}
.sb-del{opacity:1!important;min-width:32px}.sb-none{padding:20px 4px;margin:0;color:var(--text2);font:400 max(14px,var(--fmin,0px)) var(--font-ui)}
@container sheet (max-width:620px){body .sp-spellbook-row.sb-row{grid-template-columns:22px minmax(0,1fr)}.sb-end{grid-column:2;margin-top:6px}.sb-del{margin-left:auto}.sb #sp-spellbook-list{max-height:none!important}}`; document.head.appendChild(st);
})();

// the lists that wait for their tab (see SPEED): set up last, around everything that adds to them
if (window._parkable) { _parkable(); for (const n of ['switchPage', 'mView']) { const f = window[n]; if (typeof f !== 'function') continue; window[n] = function () { const r = f.apply(this, arguments); _wakeTab(); return r; }; } if (typeof renderKnownSpells === 'function') renderKnownSpells = window.renderKnownSpells; }
// library cards further down the list are laid out when they come near the screen
{ const st = document.createElement('style'); st.textContent = '#vault-root .vt-card{content-visibility:auto;contain-intrinsic-size:auto 150px}'; document.head.appendChild(st); }

{ const st = document.createElement('style'); st.textContent = `#vault-root .vt-lrow{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;padding:10px 0;overflow:visible}#vault-root .vt-lrow>.vt-lab{flex:1 0 100%;margin:0}#vault-root .vt-wl{display:inline-block;margin:0;white-space:normal;overflow-wrap:anywhere;line-height:1.5}
#vault-root .vt-lrow>.vt-more{flex:none;max-width:100%}#vault-root .vt-lrow>.vt-more[open]{flex:1 0 100%}#vault-root .vt-more>summary{cursor:pointer;color:var(--text2)}#vault-root .vt-more[open]>summary{margin-bottom:6px}#vault-root .vt-more>.vt-wl{margin:0 14px 6px 0}`; document.head.appendChild(st); }
