// ═══════════════════════════════════════════════════════════════════════
// SPELLS THE PLAN ALREADY GIVES YOU (step 128, 29 Dec 2026)
// Choosing spells for a later level now takes in the ones you get without picking them: from planned feats (Evocation Adept,
// Fey-Touched...), the planned subclass, species and class features. What is free by that level is marked and can't be picked by
// mistake, what comes free later says when, and a spell picked earlier that turns out to be free is pointed out.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (typeof _lpSpellBox !== 'function' || typeof buildKnownSpellRows !== 'function' || typeof _lpSim !== 'function') return;
  const E = _lpE, js = v => JSON.stringify(v == null ? null : v);
  // always prepared (or a known cantrip) without choosing it: not items, not rituals only, not "cast it once a day" extras from invocations
  function free() {
    const m = new Map(); buildKnownSpellRows().forEach(r => { if (!r.locked || r.available === false || r.placeholder || r.pipType === 'item-spell' || r.pipType === 'ritual-only' || /locked/.test(r.pipType || '') || r.invocationGrants) return;
      if (SRD_SPELL_LIST.some(s => s.key === r.key)) m.set(r.key, { name: r.name, level: r.level, from: r.label || 'Granted' }); }); return m;
  }
  window._freeSpells = free;
  // now: free at the open level. later: key -> the first later level it is free at
  let memo = null;
  function plan() {
    const sb = LP.sb; if (!sb) return { now: new Map(), later: new Map() };
    const p = sb.real.futurePlan || {}, own = _lpDiffChar(sb.base, currentChar), sig = [sb.real.id, sb.L, js(own), js(p.patches), js(p.picks), js(p.classes), js(p.subs)].join('|');
    if (memo && memo.sig === sig) return memo;
    const out = { sig, now: new Map(), later: new Map() }; try { out.now = free(); } catch (e) { console.warn('[level plan] free spells', e); }
    // the later levels are worked out with this level's changes in, which aren't recorded until it is closed
    const had = Object.prototype.hasOwnProperty.call(p.patches || {}, sb.L), was = had ? p.patches[sb.L] : null; p.patches = p.patches || {};
    try { p.patches[sb.L] = own; for (let l = sb.L + 1; l <= LP_MAX; l++) _lpSim(l, () => free().forEach((v, k) => { if (!out.now.has(k) && !out.later.has(k)) out.later.set(k, Object.assign({ L: l }, v)); }), -1); }
    catch (e) { console.warn('[level plan] later spells', e); } finally { if (had) p.patches[sb.L] = was; else delete p.patches[sb.L]; }
    return (memo = out);
  }
  window._lpFree = plan;
  const mineAll = () => { const S = currentChar.spells || {}; return [...(S.known || []), ...(S.spellbook || [])]; };
  // where a spell in the plan was picked: the level, or 0 when it is on the sheet already
  const pickedAt = k => { const sb = LP.sb, p = sb.real.futurePlan || {}; if ([...((sb.real.spells || {}).known || []), ...((sb.real.spells || {}).spellbook || [])].some(s => s.key === k)) return 0;
    for (const l of Object.keys(p.patches || {}).map(Number).sort((a, b) => a - b)) if (l < sb.L && (p.patches[l] || []).some(e => e.p[0] === 'spells' && e.arr && e.add.some(x => (x && x.key || x) === k))) return l;
    for (const l of Object.keys(p.picks || {}).map(Number)) if (l < sb.L && ['cantrips', 'spells', 'book'].some(t => (p.picks[l][t] || []).includes(k))) return l; return sb.L; };
  const names = a => a.map(E).join(', ');
  function group(L, tail) { const by = new Map(); L.forEach(v => { const k = v.from + (v.L ? '|' + v.L : ''); if (!by.has(k)) by.set(k, []); by.get(k).push(v); }); return [...by.values()].map(a => `<div><span class="lp-dim">${E(a[0].from)}${tail && a[0].L ? `, level ${a[0].L}` : ''}:</span> ${names(a.map(x => x.name))}</div>`).join(''); }
  { const _b = _lpSpellBox; _lpSpellBox = function () {
      const h = _b.apply(this, arguments); if (!h || !LP.sb) return h; let x = ''; const F = plan(), sb = LP.sb;
      const twice = mineAll().filter(s => F.now.has(s.key));
      if (twice.length) x += `<div class="lp-todo">${twice.map(s => { const at = pickedAt(s.key), f = F.now.get(s.key); return `<div><b>${E(s.name)}</b> is free from ${E(f.from)} by this level, ${at === sb.L ? 'so you can pick something else' : at ? `so the pick at level ${at} can go to something else` : 'and it is also one of the spells you chose, so you can swap that one'}.${at && at !== sb.L ? ` <a onclick="lpSelect(${at})">Open level ${at}</a>` : ''}</div>`; }).join('')}</div>`;
      const soon = mineAll().filter(s => F.later.has(s.key) && pickedAt(s.key) === sb.L);
      if (soon.length) x += `<div class="lp-fnote">${soon.map(s => { const f = F.later.get(s.key); return `<div><b>${E(s.name)}</b> comes free at level ${f.L} from ${E(f.from)}. Picking it now only helps until then.</div>`; }).join('')}</div>`;
      if (F.now.size) x += `<div class="lp-free"><b>Yours without picking</b>${group([...F.now.values()])}</div>`;
      if (F.later.size) x += `<details class="lp-free"><summary><b>Coming free later</b> <span class="lp-dim">${F.later.size}</span></summary>${group([...F.later.values()], 1)}</details>`;
      return h + x; }; window._lpSpellBox = _lpSpellBox; }
  // the library, opened from a planned level
  { const _v = vaultPick; vaultPick = function (cfg) {
      if (cfg && LP.sb && cfg.tab === 'spells' && /^Level \d+:/.test(cfg.title || '') && !cfg._free) {
        const st = cfg.state, lb = cfg.label, act = cfg.act; cfg = Object.assign({}, cfg, { _free: 1, again: true, prep() { return { F: plan(), mine: new Set(mineAll().map(s => s.key)) }; },
          facet: { label: 'For this plan', values: ['Not yours yet'] }, tags(r, x) { const k = r.d.key; return !x.F.now.has(k) && !x.mine.has(k) ? ['Not yours yet'] : []; },
          state(r, x) { const F = (x || {}).F || plan(), k = r.d.key, s = st(r), n = F.now.get(k), l = F.later.get(k); return n ? `Free from ${n.from}` : s ? s : l ? `Free at level ${l.L}` : null; },
          disabled(r) { const k = r.d.key, n = plan().now.get(k), s = st(r); return s === 'Known already' ? s : n && !s ? `Free from ${n.from}` : ''; },
          label(r) { const t = lb(r), l = plan().later.get(r.d.key); return l && !st(r) ? `${t} (free at level ${l.L} from ${l.from})` : t; },
          act(r) { if (plan().now.has(r.d.key) && !st(r)) return; return act(r); } }); }
      return _v.call(this, cfg); }; window.vaultPick = vaultPick; }
  const st = document.createElement('style'); st.textContent = `#lp-root .lp-free{margin-top:12px;font-size:max(14px,var(--fmin,0px));line-height:1.55;color:var(--text)}#lp-root .lp-free>b{display:block;font-weight:600;margin-bottom:2px}#lp-root .lp-free summary{cursor:pointer;min-height:32px;line-height:32px}#lp-root #lp-spells-box .lp-todo{margin-top:12px}#lp-root .lp-fnote{margin-top:12px;font-size:max(14px,var(--fmin,0px));line-height:1.5;color:var(--text2)}#lp-root #lp-spells-box .lp-todo a{color:var(--accent);text-decoration:underline;cursor:pointer}`; document.head.appendChild(st);
})();
