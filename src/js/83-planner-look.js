// ═══════════════════════════════════════════════════════════════════════
// LEVEL PLANNER, EASIER TO READ (step 124, 29 Dec 2026)
// - what goes up at the level (HP, Proficiency, spell slots, class numbers) and the spells the subclass brings
// - what each level gives is written under it in the list; the list and the open features stay put when you change something
// - parts with nothing new at the level are folded away; previous / next level buttons; Esc closes
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (typeof _lpHead !== 'function' || typeof LP === 'undefined') return;
  const E = _lpE, open = LP.openF = new Set(), stub = n => /^(?:.* )?Subclass(?: feature)?$/i.test(n);
  const subKeyOf = (cls, sub) => { try { return sub ? getSubclassKey(cls, sub) : null; } catch (e) { return null; } };
  // every feature gained at a class level: { name, desc, key, sub, from }
  function gains(cls, lv, sub) {
    const cd = SRD_CLASSES[cls] || {}, sk = subKeyOf(cls, sub), sd = sk && SRD_SUBCLASSES[sk], at = f => f.level === lv;
    const mine = (cd.features || []).filter(at), theirs = ((sd && sd.features) || []).filter(at), say = (id, f) => { try { return getEffectiveText(id, f.desc || ''); } catch (e) { return f.desc || ''; } };
    return { waits: !sd && mine.some(f => stub(f.name)),
      list: [...mine.filter(f => !stub(f.name)).map(f => ({ name: f.name, desc: say(`class:${cls}:${f.name}`, f), key: cls + '|' + lv + '|' + f.name, from: cd.name || cls, sk })),
        ...theirs.map(f => ({ name: f.name, desc: say(`subclass:${sk}:${f.name}`, f), key: sk + '|' + lv + '|' + f.name, from: sd.name || sub, sk, isSub: true }))] };
  }
  const plain = d => { const t = String(d || '').replace(/\[TABLE[\s\S]*?\[\/TABLE\]/gi, ' ').replace(/\{\{[^}]*\}\}|<[^>]+>|#{2,}|\*\*/g, ' ').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > 150 ? t.slice(0, 147).replace(/\s+\S*$/, '') + '…' : t; };
  function body(f) { let h = formatFeatureDescHtml(f.desc || 'No description available.', f.sk); try { h = linkifyGlossaryTerms(h, f.name); } catch (e) {} return h; }
  function gainHtml(cls, lv, sub, L) {
    const G = gains(cls, lv, sub), all = G.list.length && G.list.every(f => open.has(f.key));
    let h = G.list.map(f => `<details class="lp-g" data-k="${E(f.key)}"${open.has(f.key) ? ' open' : ''}><summary><span class="lp-gn">${E(f.name)}</span><span class="lp-gt${f.isSub ? ' s' : ''}">${E(f.from)}</span><span class="lp-gp">${E(plain(f.desc))}</span></summary><div class="lp-gb">${body(f)}</div></details>`).join('');
    if (G.waits) h += `<div class="lp-dim lp-pad">Also a subclass feature. ${lv === _subLv(cls) ? 'Choose a subclass below to see it.' : 'Choose a subclass to see which.'}</div>`;
    const sp = spellsAt(L, cls, lv); if (sp.length) h += `<div class="lp-pad lp-sps"><span class="lp-dim">Always prepared from now on, on top of the spells you choose:</span> ${sp.map(s => `<button type="button" class="lp-chip" data-k="${E(s.key)}" data-n="${E(s.name)}" onclick="openSpellDetailModal(this.dataset.k,this.dataset.n)">${E(s.name)}</button>`).join('')}</div>`;
    return h ? { h, more: G.list.length > 1 ? `<button type="button" class="lp-all" onclick="lpOpenAll(${all ? 0 : 1})">${all ? 'Close all' : 'Open all'}</button>` : '' } : { h: '<div class="lp-dim">No new features at this level.</div>', more: '' };
  }
  // what the subclass adds at exactly this class level
  function spellsAt(L, cls, lv) {
    try { return _lpSim(L, () => { const e = getAllClasses().find(x => String(x.class).toLowerCase() === cls); if (!e || !e.subclass) return []; const seen = new Set();
      return getSubclassBonusSpells().filter(s => s.subclass === e.subclass && s.minClassLevel === lv && !seen.has(s.key) && seen.add(s.key)); }, -1) || []; } catch (e) { return []; }
  }
  // the numbers that change between two levels, read from the class table the sheet itself shows
  function table(cls, sub, lv) {
    const d = document.createElement('div'); d.innerHTML = (renderScalingTableParts(cls, sub, lv) || [])[0] || ''; const t = d.querySelector('table'); if (!t) return null;
    const rows = [...t.querySelectorAll('tr')].map(r => [...r.children].map(c => c.textContent.trim())), head = rows.find(r => r.length > 2) || [], row = n => rows.find(r => r !== head && parseInt(r[0], 10) === n);
    return { head, a: row(lv - 1), b: row(lv) };
  }
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
  function numbers(L, cls, lv, sub, total) {
    const out = [], one = L > 1 && _lpWithReal(() => new Set(Array.from({ length: L }, (_, i) => _lpClassAt(i + 1))).size) < 2, pb = n => Math.ceil(n / 4) + 1;
    try { const die = getHitDieForClass(cls), con = _lpSim(L, () => abilityMod(getAbilities().con), -1), s = con < 0 ? ` - ${-con}` : ` + ${con}`; const R = _lpReal(), how = R.hp_method || 'average', got = parseInt((R.hpRolls || {})[L], 10), avg = Math.floor(die / 2) + 1, reached = L <= _lpWithReal(getLevel);
      if (L > 1 && how !== 'manual') out.push(how === 'roll' ? (reached && got >= 1 ? ['Hit points', `+${got + con}`, `You rolled ${got}${s} from Constitution.`] : ['Hit points, rolled', `1d${die}${s}`, reached ? 'Not rolled yet.' : 'You roll this when you reach the level.'])
        : how === 'maximum' ? ['Hit points', `+${Math.max(1, die + con)}`, `The highest the die can give, ${die}${s} from Constitution.`] : ['Hit points', `+${Math.max(1, avg + con)}`, `Average for this level: ${avg}${s} from Constitution. Feats and species that add HP come on top.`]); } catch (e) {}
    if (L > 1 && pb(L) !== pb(L - 1)) out.push(['Proficiency', `+${pb(L - 1)} → +${pb(L)}`]);
    try { const T = table(cls, sub, lv); if (T && T.b) T.head.forEach((h, i) => { if (!i || /feature|^prof/i.test(h)) return; const a = (T.a && T.a[i]) || '', b = T.b[i] || '', no = v => !v || v === '-' || v === '—'; if (a === b || no(b)) return; const slot = /^[1-9]$/.test(h);
      if (slot && !one) return; const nm = slot ? `${ORD[h]}-level slots` : /^(known|prepared)$/i.test(h) ? 'Spells ' + h.toLowerCase() : h; out.push([nm, no(a) ? b : `${a} → ${b}`]); }); } catch (e) { console.warn('[level plan] numbers', e); }
    if (!one && L > 1) { try { const S = l => _lpSim(l, () => getMulticlassSpellSlots(), -1), arr = v => Array.isArray(v) ? v : v && typeof v === 'object' ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => v[k] || 0) : []; const a = arr(S(L - 1)), b = arr(S(L)); b.forEach((v, i) => { const x = +(v && v.max != null ? v.max : v) || 0, y = +(a[i] && a[i].max != null ? a[i].max : a[i]) || 0; if (x && x !== y) out.push([`${ORD[i + 1]}-level slots`, y ? `${y} → ${x}` : String(x)]); }); } catch (e) {} }
    return out.length ? `<div class="lp-nums">${out.map(([k, v, t]) => `<div${t ? ` title="${E(t)}"` : ''}><b>${E(v)}</b><small>${E(k)}</small></div>`).join('')}</div>` : '';
  }
  const nav = L => `<span class="lp-nav"><button type="button" class="tbtn" ${L > 1 ? '' : 'disabled'} onclick="lpSelect(${L - 1})" aria-label="Previous level">‹ ${L > 1 ? 'Level ' + (L - 1) : 'Level'}</button><button type="button" class="tbtn" ${L < LP_MAX ? '' : 'disabled'} onclick="lpSelect(${L + 1})" aria-label="Next level">${L < LP_MAX ? 'Level ' + (L + 1) : 'Level'} ›</button></span>`;
  const sec = (t, inner, right) => `<section class="lp-sec"><div class="lp-sh"><b>${t}</b>${right || ''}</div>${inner}</section>`;
  const fold = (id, t, note, inner, isOpen) => `<details class="lp-sec lp-fold" data-k="${id}"${isOpen ? ' open' : ''}><summary class="lp-sh"><b>${t}</b><span class="lp-dim">${note}</span></summary>${inner}</details>`;
  const shown = (id, fresh) => open.has('-' + id) ? false : open.has(id) || fresh;
  const title = (L, cls, lv, sub) => `<div class="lp-hd"><div><h3>Level ${L}</h3><div class="lp-cl">${E(_lpClsName(cls))} ${lv}${sub ? ` <em>${E(sub)}</em>` : ''}</div></div>${nav(L)}</div>`;

  _lpReached = function (L) {
    const cls = _lpClassAt(L), e = _lpClassesAt(L).find(x => String(x.class).toLowerCase() === cls), lv = e ? e.levels.length : 0, sub = e && lv >= 1 ? e.subclass : '', g = gainHtml(cls, lv, sub, L);
    return title(L, cls, lv, sub) + `<div class="lp-todo lp-good">You've reached this level. Change what you chose here on the sheet itself.</div>` + sec(L === 1 ? 'What you started with' : 'What you gained', numbers(L, cls, lv, sub) + g.h, g.more);
  };
  _lpHead = function (L, n) {
    if (!n) return `<p class="lp-dim">Choose a class for level ${L}.</p>`;
    const p = _lpPlan(), keys = (typeof vaultClassKeys === 'function' ? vaultClassKeys(n.cls) : Object.keys(SRD_CLASSES)).sort((a, b) => _lpClsName(a).localeCompare(_lpClsName(b)));
    const sub = n.sub || p.subs[n.cls] || '', g = gainHtml(n.cls, n.lv, sub, L);
    let h = title(L, n.cls, n.lv, sub) + `<div id="lp-open-note"></div>` + sec('You gain', numbers(L, n.cls, n.lv, sub) + g.h, g.more);
    if (n.needSub || (n.lv >= _subLv(n.cls) && !n.sub && p.subs[n.cls])) {
      const subs = ((SRD_CLASSES[n.cls] || {}).subclasses || []).filter(s => typeof vaultOkSubclass !== 'function' || vaultOkSubclass(n.cls, s));
      h += sec('Subclass', `<div class="lp-row"><select class="info-input lp-sel" aria-label="Subclass" onchange="lpSetSub('${E(n.cls)}',this.value)"><option value="">Choose a subclass</option>${subs.map(s => `<option${p.subs[n.cls] === s ? ' selected' : ''}>${E(s)}</option>`).join('')}</select><button type="button" class="tbtn" onclick="lpPickSub('${E(n.cls)}')">📚 Compare in the library</button></div>`);
    }
    if (n.casting || n.cantrips || n.spells || n.book) h += sec('Spells', `<div id="lp-spells-box"></div>`);
    h += fold('feats', 'Feats and ability scores', n.slots.length ? '' : 'Nothing new at this level', `<div id="lp-b-feat-slots-summary" style="display:none"></div><div id="lp-b-feat-slots-list"></div><button type="button" class="lp-all lp-others" onclick="lpOthers(this)">Show feats from other levels</button>`, shown('feats', !!n.slots.length));
    h += fold('choices', 'Class choices', n.choices.length ? '' : 'Nothing new at this level', `<div id="lp-b-class-choices-body"></div>`, shown('choices', !!n.choices.length));
    h += fold('class', 'Class for this level', `${E(_lpClsName(n.cls))}. Change it to multiclass`, `<div class="lp-row"><select class="info-input lp-sel" aria-label="Class for this level" onchange="lpSetClass(${L},this.value)">${keys.map(k => `<option value="${E(k)}"${k === n.cls ? ' selected' : ''}>${E(_lpClsName(k))}</option>`).join('')}</select><button type="button" class="tbtn" onclick="lpPickClass(${L})">📚 Library</button></div>
      <div class="lp-dim lp-pad">Later levels follow this class until you change one. <a onclick="lpFillClass(${L})">Use ${E(_lpClsName(n.cls))} for every later level</a></div>`, shown('class', false));
    return h + `<p class="lp-dim">This is a plan. Your sheet doesn't change until you reach level ${L}.</p>`;
  };
  window._lpHead = _lpHead; window._lpReached = _lpReached;
  window.lpOpenAll = on => document.querySelectorAll('#lp-detail .lp-g').forEach(d => { d.open = !!on; });
  window.lpOthers = b => { const r = document.getElementById('lp-b-feat-slots-list'), on = r.classList.toggle('all'); b.textContent = on ? 'Hide feats from other levels' : 'Show feats from other levels'; };
  // remember what is open while the window is redrawn
  document.addEventListener('toggle', e => { const d = e.target, k = d.dataset && d.dataset.k; if (!k || !d.closest || !d.closest('#lp-detail')) return;
    if (d.classList.contains('lp-fold')) { open.delete(d.open ? '-' + k : k); open.add(d.open ? k : '-' + k); return; }
    d.open ? open.add(k) : open.delete(k); const a = document.querySelector('#lp-detail .lp-sh .lp-all'), all = [...document.querySelectorAll('#lp-detail .lp-g')].every(x => x.open); if (a) { a.textContent = all ? 'Close all' : 'Open all'; a.setAttribute('onclick', `lpOpenAll(${all ? 0 : 1})`); } }, true);

  { const _r = lpRender; let at = null; lpRender = function () {
      const l0 = document.querySelector('#lp-root .lp-list'), d0 = document.getElementById('lp-detail'), keep = l0 && [l0.scrollTop, l0.scrollLeft], dt = d0 && at === LP.sel ? d0.scrollTop : 0;
      if (at !== LP.sel) ['feats', 'choices', 'class'].forEach(k => { open.delete(k); open.delete('-' + k); });      // a new level opens the parts it needs
      const x = _r.apply(this, arguments), root = document.getElementById('lp-root'); if (!root) return x;
      _lpWithReal(() => { const cur = getLevel(); root.querySelectorAll('.lp-lv').forEach((e, i) => { const l = i + 1, n = LP.cache && LP.cache[l], cls = _lpClassAt(l), lv = l <= cur ? (_lpClassesAt(l).find(c => String(c.class).toLowerCase() === cls)?.levels.length || 0) : n ? n.lv : 0;
        const sub = l <= cur ? _lpClassesAt(l).find(c => String(c.class).toLowerCase() === cls)?.subclass : n && (n.sub || _lpPlan().subs[n.cls]); const G = gains(cls, lv, sub), t = [...G.list.map(f => f.name), ...(G.waits ? ['Subclass feature'] : [])].join(', ');
        e.tabIndex = 0; e.setAttribute('role', 'button'); if (l === LP.sel) e.setAttribute('aria-current', 'true'); e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); lpSelect(l); } };
        const c = e.querySelector('.lp-c'); if (c && t) { const s = document.createElement('span'); s.className = 'lp-gain'; s.textContent = t; s.title = t; c.querySelector('b').after(s); } }); });
      const top = root.querySelector('.lp-top > .lp-dim'); if (top) top.textContent = `Level ${_lpWithReal(getLevel)} now. Anything you plan is added to your sheet when you reach that level.`;
      const list = root.querySelector('.lp-list'), on = root.querySelector('.lp-lv.on');
      if (keep) { list.scrollTop = keep[0]; list.scrollLeft = keep[1]; } if (on && at !== LP.sel) { const a = on.getBoundingClientRect(), b = list.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) list.scrollTop += a.top - b.top - b.height / 3; if (a.left < b.left || a.right > b.right) list.scrollLeft += a.left - b.left - b.width / 3; }
      const d = document.getElementById('lp-detail'); if (d && dt) d.scrollTop = dt; at = LP.sel; return x; }; window.lpRender = lpRender; }
  // the note and the list follow what you pick, straight away
  { const _n = _lpOpenNote; _lpOpenNote = function () { _lpCaptureNow(); const h = _n.apply(this, arguments); try { const n = LP.cache && LP.cache[LP.sel], e = document.querySelector('#lp-root .lp-lv.on'), line = _lpWithReal(() => _lpPickLine(LP.sel)); if (n && e) {
      const c = e.querySelector('.lp-c'); let l = c.querySelector('.lp-line'); if (line && !l) { l = document.createElement('span'); l.className = 'lp-line'; c.appendChild(l); } if (l) l.textContent = line;
      const o = _lpWithReal(() => _lpOpen(n)), b = e.lastElementChild; if (b !== c) { b.className = o ? 'lp-warn' : 'lp-ok'; b.textContent = o || '\u25CF'; b.title = o ? o + ' still to choose' : 'Everything planned'; } } } catch (x) {} return h; }; window._lpOpenNote = _lpOpenNote; }
  { const _c = lpClose; lpClose = function () { const x = _c.apply(this, arguments); open.clear(); return x; }; window.lpClose = lpClose; }
  document.addEventListener('keydown', e => { const r = document.getElementById('lp-root'); if (e.key !== 'Escape' || !r || r.style.display === 'none' || e.defaultPrevented || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '') || [...document.querySelectorAll('.modal-overlay:not(.hidden)')].some(m => m.offsetWidth)) return; lpClose(); });

  const st = document.createElement('style'), R = '#lp-root'; st.textContent = `
${R} .lp-top b{font-size:16px;font-weight:600}${R} .lp-dim{font-size:max(13px,var(--fmin,0px));line-height:1.45}${R} .lp-list{width:300px;padding:8px}
${R} .lp-lv{align-items:flex-start;padding:8px 9px;gap:9px}${R} .lp-lv:focus-visible,${R} .lp-g>summary:focus-visible,${R} .lp-fold>summary:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}${R} .lp-lv.done{opacity:1}${R} .lp-lv.done .lp-n,${R} .lp-lv.done .lp-c b{color:var(--text3)}
${R} .lp-c b{font-size:max(13px,var(--fmin,0px));font-weight:600}${R} .lp-gain{font-size:max(12px,var(--fmin,0px));line-height:1.35;color:var(--text3);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}${R} .lp-line{font-size:max(12px,var(--fmin,0px));color:var(--accent);line-height:1.4}${R} .lp-warn{font-size:max(11px,var(--fmin,0px))}
${R} .lp-detail{padding:18px 22px 40px}${R} .lp-hd{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;margin:0 0 14px}${R} h3{margin:0;font-size:22px;line-height:1.2;color:var(--text-hi,var(--text))}${R} .lp-cl{font-size:max(15px,var(--fmin,0px));font-weight:500;color:var(--text2);margin-top:2px}${R} .lp-cl em{font-style:normal;color:var(--accent);margin-left:5px}
${R} .lp-nav{display:flex;gap:6px;flex:none}${R} .lp-nav .tbtn{min-height:34px;padding:4px 12px;font-size:max(13px,var(--fmin,0px))}${R} .lp-nav .tbtn:disabled{opacity:.4}
${R} .lp-sec{margin:0 0 20px;padding:0;border:none}${R} .lp-sh{font-size:max(14px,var(--fmin,0px));letter-spacing:0;text-transform:none;align-items:center;justify-content:space-between;margin-bottom:9px;padding-bottom:7px;border-bottom:1px solid var(--border)}${R} .lp-sh b{font-size:max(15px,var(--fmin,0px));font-weight:600;color:var(--text-hi,var(--text))}${R} .lp-sh span.lp-dim{color:var(--text3)}
${R} .lp-fold>summary{cursor:pointer;list-style:none;justify-content:flex-start;gap:10px}${R} details>summary::-webkit-details-marker{display:none}${R} .lp-fold>summary::after{content:'';width:7px;height:7px;border:solid var(--text3);border-width:0 2px 2px 0;transform:rotate(45deg);margin:-4px 4px 0 auto;flex:none}${R} .lp-fold[open]>summary::after{transform:rotate(-135deg);margin-top:4px}
${R} .lp-all{background:none;border:none;padding:4px 0;color:var(--accent);font:500 max(13px,var(--fmin,0px)) var(--font-ui);cursor:pointer}${R} .lp-all:hover{text-decoration:underline}
${R} .lp-nums{display:flex;flex-wrap:wrap;gap:8px 26px;margin:2px 0 12px}${R} .lp-nums>div{display:flex;flex-direction:column}${R} .lp-nums>div[title]{cursor:help}${R} .lp-nums b{font-size:16px;font-weight:600;color:var(--text-hi,var(--text));font-variant-numeric:tabular-nums}${R} .lp-nums small{font-size:max(12px,var(--fmin,0px));color:var(--text3)}
${R} .lp-g{border:1px solid var(--border);border-radius:9px;background:var(--bg2);margin:0 0 7px}${R} .lp-g>summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto 14px;gap:1px 10px;align-items:center;padding:9px 13px;border-radius:9px}${R} .lp-g>summary:hover{background:var(--bg3)}
${R} .lp-g>summary::after{content:'';grid-column:3;grid-row:1;width:7px;height:7px;border:solid var(--text3);border-width:0 2px 2px 0;transform:rotate(45deg);margin-top:-4px;justify-self:center}${R} .lp-g[open]>summary::after{transform:rotate(-135deg);margin-top:4px}
${R} .lp-gn{font-size:max(14px,var(--fmin,0px));font-weight:600;color:var(--text-hi,var(--text))}${R} .lp-gt{font-size:max(12px,var(--fmin,0px));color:var(--text3)}${R} .lp-gt.s{color:var(--accent)}${R} .lp-gp{grid-column:1/-1;grid-row:2;font-size:max(13px,var(--fmin,0px));color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${R} .lp-g[open] .lp-gp{display:none}
${R} .lp-gb{padding:2px 13px 13px;font-family:var(--font-body);font-size:max(14px,var(--fmin,0px));line-height:1.6;color:var(--text2);overflow-x:auto}${R} .lp-pad{margin-top:8px}${R} .lp-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}${R} .lp-row .tbtn{min-height:36px;font-size:max(13px,var(--fmin,0px))}${R} .lp-sel{min-height:36px;font-size:max(14px,var(--fmin,0px))}
${R} .lp-chip{margin:3px 4px 0 0;padding:4px 11px;border:1px solid var(--border2);border-radius:14px;background:none;color:var(--text);font:500 max(13px,var(--fmin,0px)) var(--font-ui);cursor:pointer}${R} .lp-chip:hover{border-color:var(--accent);color:var(--accent)}
${R} .lp-todo{font-size:max(14px,var(--fmin,0px));margin:0 0 18px}${R} #lp-b-feat-slots-list:not(.all) .lp-other{display:none!important}
@media (max-width:760px){${R} .lp-top{padding:10px 12px;gap:8px}${R} .lp-top>.lp-dim{order:9;flex-basis:100%}${R} .lp-top>b{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${R} .lp-top>span:not(.lp-dim){display:none}${R} .lp-list{width:auto;max-height:none;display:flex;gap:6px;overflow:auto hidden;padding:8px 10px;flex:none}${R} .lp-lv{flex:none;flex-direction:column;align-items:center;gap:3px;width:58px;box-sizing:border-box;padding:7px 3px;border-color:var(--border)}${R} .lp-gain,${R} .lp-line{display:none}${R} .lp-c{flex:none;width:100%}${R} .lp-c b{font-size:max(11px,var(--fmin,0px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;display:block}${R} .lp-n{font-size:17px;width:auto}
${R} .lp-detail{padding:14px 14px 40px}${R} .lp-nav .tbtn{min-height:44px;padding:4px 10px}${R} .lp-g>summary{padding:11px 12px}${R} .lp-sel{font-size:16px;min-height:44px}${R} .lp-chip{min-height:38px}}`; document.head.appendChild(st);
})();
