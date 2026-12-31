// ═══════════════════════════════════════════════════════════════════════
// LIBRARY, NEW LOOK (step 99, 27 Dec 2026)
// Lists, filters, details and buttons are block 58's own; this dresses them and adds:
//   - computer: the categories as a side menu; the filter column can be put away
//   - phone: search with a way back beside it, the categories in a row you swipe, filters as a sheet, an entry as its own page
//   - both: one-tap buttons for the main filter, chips for what is switched on, and what the search finds in other categories
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const small = () => matchMedia('(max-width:900px)').matches;
  const I = { spells: 'spells', featlib: 'feats', itemlib: 'inventory', species: 'main', bgs: 'background', bestiary: 'wildshape', chars: 'main', party: 'horde', campaigns: 'worldmap', summons: 'summon' };
  const P = { magic: '<path d="M7 4h10l4 5-9 11L3 9zM3 9h18M9.500 9 12 20l2.500-11L12 4z"/>', classes: '<path d="M12 3 4.500 6v6c0 4.500 3 7.500 7.500 9 4.500-1.500 7.500-4.500 7.500-9V6z"/>', other: '<path d="M5 5h14v14H5zM9 9h6M9 13h6"/>',
    filter: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', back: '<path d="m14.500 5-7 7 7 7"/>' };
  const svg = (p, s = 18) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const icon = t => I[t] && window.uiIcon ? uiIcon(I[t], 18) : svg(P[t] || P.other);

  const R = '#vault-root', B = '@media (min-width:901px)', S = '@media (max-width:900px)';
  const st = document.createElement('style'); st.id = 'vault-new-css'; st.textContent = `
${R}{font-size:max(14px,var(--fmin,0px))}
${R} :is(button,summary,input,select,a,[tabindex]):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
/* category menu */
${R} .vt-tab{display:flex;align-items:center;gap:10px;font-weight:500;white-space:nowrap}
${R} .vt-tab svg{flex:none;opacity:.8}
${R} .vt-tab.on{background:var(--accent-bg);color:var(--text-hi,var(--text));font-weight:600}${R} .vt-tab.on svg{color:var(--accent);opacity:1}
/* bar */
${R} .vt-title{font:600 20px/1.2 var(--font-ui)}${R} .vt-count{font-size:max(13px,var(--fmin,0px));color:var(--text2);white-space:nowrap}
${R} .vt-search{font-size:max(15px,var(--fmin,0px));padding:9px 14px!important;border-radius:10px;border:1px solid var(--border);background:var(--bg2)}
${R} .vt-search:focus{border-color:var(--accent);outline:none}
${R} .vt-filterbtn{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:0 14px;border-radius:10px;border:1px solid var(--border);background:none;color:var(--text2);font:500 max(14px,var(--fmin,0px))/1 var(--font-ui);letter-spacing:0;text-transform:none;white-space:nowrap}
${R} .vt-filterbtn b{min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:var(--accent);color:var(--on-accent,#fff);font:600 max(12px,var(--fmin,0px))/18px var(--font-ui);text-align:center}
/* filters: buttons to press, not rows of tick boxes */
${R} .vt-side{display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;padding:4px 16px 24px}
${R} .vt-side > :is(.vt-fh,.vt-srcbox,.tbtn,.vt-sfoot,.vt-shead){width:100%!important;box-sizing:border-box}
${R} .vt-fh{font:600 max(14px,var(--fmin,0px))/1.2 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text-hi,var(--text));margin:16px 0 2px}
${R} .vt-side > .vt-chk{padding:6px 10px;border:1px solid var(--border);border-radius:16px;font-size:max(13px,var(--fmin,0px));line-height:1.2;gap:7px;max-width:100%;box-sizing:border-box}
${R} .vt-side > .vt-chk input{position:absolute;opacity:0;width:1px;height:1px}
${R} .vt-side > .vt-chk:focus-within{outline:2px solid var(--accent);outline-offset:1px}
${R} .vt-side > .vt-chk:hover{border-color:var(--border2,var(--accent));background:var(--bg3)}
${R} .vt-side > .vt-chk.on{background:var(--accent);border-color:var(--accent)}${R} .vt-side > .vt-chk.on :is(.vt-lbl,.vt-n){color:var(--on-accent,#fff)}
${R} :is(.vt-n,.vt-gcount,.vt-wt,.vt-mono){font-family:var(--font-ui);font-variant-numeric:tabular-nums;font-size:max(12px,var(--fmin,0px))}
${R} .vt-srcbox summary{border-radius:10px;padding:10px 12px;font-size:max(14px,var(--fmin,0px))}${R} .vt-srclist .vt-chk{padding:6px}${R} .vt-srclist .vt-chk input{accent-color:var(--accent);width:16px;height:16px}
${R} .vt-sgh{font-size:max(12px,var(--fmin,0px));letter-spacing:0;text-transform:none}
/* above the list: the main filter, what is switched on, other places the search finds something */
${R} .vt-quickrow,${R} .vt-onrow,${R} .vt-also{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 12px}
${R} .vt-qk{flex:none;min-height:34px;padding:0 13px;border-radius:17px;border:1px solid var(--border);background:none;color:var(--text2);font:500 max(13px,var(--fmin,0px))/1 var(--font-ui);cursor:pointer;display:inline-flex;align-items:center;gap:7px;text-transform:capitalize}
${R} .vt-qk:hover{background:var(--bg3);color:var(--text)}${R} .vt-qk[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff);font-weight:600}
${R} .vt-onc{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 10px 0 12px;border:none;border-radius:15px;background:var(--accent-bg);color:var(--text);font:500 max(13px,var(--fmin,0px))/1 var(--font-ui);cursor:pointer;text-transform:capitalize}${R} .vt-onc::after{content:'✕';font-size:max(11px,var(--fmin,0px));color:var(--text3)}
${R} .vt-onall{border:none;background:none;color:var(--accent);font:500 max(13px,var(--fmin,0px))/1 var(--font-ui);cursor:pointer;padding:8px 6px}
${R} .vt-also{font-size:max(13px,var(--fmin,0px));color:var(--text2)}${R} .vt-also button{border:none;background:none;padding:6px 4px;color:var(--accent);font:500 max(13px,var(--fmin,0px))/1 var(--font-ui);cursor:pointer}${R} .vt-also button:hover{text-decoration:underline}
/* cards */
${R} .vt-gname{font:600 16px/1.3 var(--font-ui)}${R} .vt-ghead{position:sticky;top:-14px;z-index:3;margin:0 -4px 8px;padding:8px 4px;background:var(--bg)}
${R} .vt-ghead .vt-gname{color:var(--text-hi,var(--text))!important}
${R} .vt-grid{grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
${R} .vt-card{border:1px solid transparent;border-radius:12px;padding:14px;gap:9px;background:var(--bg2);min-height:0;transition:background .12s}
${R} .vt-card:hover{background:var(--bg3);border-color:transparent}
${R} .vt-card.sel{border-color:var(--accent);box-shadow:none;background:var(--bg3)}
${R} .vt-ico{width:40px;height:40px;border-radius:10px}${R} .vt-name{font:600 max(15px,var(--fmin,0px))/1.3 var(--font-ui)}${R} .vt-type{font-size:max(13px,var(--fmin,0px));color:var(--text2)}
${R} .vt-sum{font-size:max(13.5px,var(--fmin,0px));line-height:1.45;flex:none}${R} .vt-card > .vt-tags{margin-top:auto}${R} .vt-tag{font-size:max(12px,var(--fmin,0px));padding:2px 9px;border-radius:11px}${R} :is(.vt-tag,.vt-pill).vt-have{color:var(--text)!important}${R} .vt-tag.vt-ch{color:var(--text);border-color:var(--border2,var(--border))}${R} .vt-wt{color:var(--text2)}
${R} .vt-empty{font-size:max(15px,var(--fmin,0px));color:var(--text2);padding:48px 20px}
/* the DM's book list, in the sheet's own colours */
${R} .vt-srcmode{flex-wrap:wrap}${R} .vt-src{border-radius:8px;border-color:var(--border);font-size:max(13px,var(--fmin,0px));padding:5px 11px}${R} .vt-src.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}${R} .vt-src.part{border-color:var(--accent);color:var(--text)}${R} .vt-srcpart{border-left-color:currentColor}
${R} .vt-quick{flex-wrap:wrap;gap:5px;margin:0}${R} .vt-quick .vt-src.vt-src{border-radius:8px;margin:0}${R} .vt-pillgrid{gap:6px}${R} .vt-partsbox{border-color:var(--accent);border-radius:10px}
${R} .vt-srcpage :is(h3){font:600 18px/1.3 var(--font-ui);margin-top:14px}${R} .vt-srcpage p{font-size:max(14px,var(--fmin,0px))!important}${R} .vt-srcpage .tbtn{font-size:max(13px,var(--fmin,0px));letter-spacing:0;text-transform:none}
html[data-theme$="light"] ${R} :is(.vt-ico,.vt-dico)::before,html[data-theme$="light"] ${R} .vt-pill[style*="color"]{filter:brightness(.55) saturate(1.6)}
/* an entry */
${R} .vt-dname{font:600 20px/1.25 var(--font-ui)}${R} .vt-detail{background:var(--bg2);border-left-color:var(--border)}
${R} .vt-pill{font-size:max(13px,var(--fmin,0px));padding:4px 11px;border-radius:14px}${R} a.vt-pill.vt-wl{font-size:max(13px,var(--fmin,0px))}
${R} .vt-stat{padding:8px 10px;border-radius:10px}${R} .vt-sl{font-size:max(12px,var(--fmin,0px));letter-spacing:0;text-transform:none;color:var(--text2)}${R} .vt-sv{font-size:max(14px,var(--fmin,0px));line-height:1.3;white-space:normal;overflow-wrap:break-word;margin-top:1px}${R} .vt-stats{flex-wrap:wrap}${R} .vt-stat{flex:1 1 auto;box-sizing:border-box;max-width:100%}
${R} .vt-dbody{font-size:max(15px,var(--fmin,0px));line-height:1.6;padding:14px 16px}${R} .vt-sb{font-size:max(14.5px,var(--fmin,0px))}
${R} .vt-lab,${R} .vt-sbh,${R} .vt-peekbar span{font-size:max(13px,var(--fmin,0px));letter-spacing:0;text-transform:none}${R} .vt-lab{color:var(--text2)}${R} .vt-wl{font-size:max(14px,var(--fmin,0px))}${R} .vt-sbab b{font-size:max(12px,var(--fmin,0px));letter-spacing:0}
${R} .vt-x{width:36px;height:36px;border-radius:10px;flex:none;margin:-6px -6px 0 0}${R} .vt-x:hover{background:var(--bg3)}
${R} .vt-dfoot{padding:12px 84px 12px 16px}${R} .vt-give{border-radius:10px;font-size:max(15px,var(--fmin,0px));min-height:42px}${R} .vt-dfoot .tbtn{min-height:42px;border-radius:10px;font-size:max(14px,var(--fmin,0px));letter-spacing:0;text-transform:none}
${R} .vt-bk{display:none}
${B}{
${R}{display:none;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr)}
${R}[style*="flex"]{display:grid!important}${R} > *{grid-column:2}${R} > .vt-bar{grid-row:2}${R} > .vt-toolpanel{grid-row:3}${R} > .vt-body{grid-row:4}
${R}:not(.vt-picking) > .vt-top{grid-column:1;grid-row:1 / -1;width:196px;box-sizing:border-box;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:2px;padding:12px 10px;border:none;border-right:1px solid var(--border);overflow:hidden auto}
${R}:not(.vt-picking) .vt-top > span[style]{display:none}
${R}:not(.vt-picking) .vt-top > .tbtn{order:-2;border:none;background:none;text-align:left;font:500 max(14px,var(--fmin,0px))/1.2 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text2);padding:9px 10px;border-radius:8px}
${R}:not(.vt-picking) .vt-top > .tbtn:hover{background:var(--bg3);color:var(--text)}
${R}:not(.vt-picking) .vt-brand{order:-1;margin:8px 10px 8px;font:600 20px/1.2 var(--font-ui)}
${R} .vt-tab{min-height:36px;padding:6px 10px;border-radius:8px}${R} .vt-tab:hover{background:var(--bg3)}
${R}.vt-picking > .vt-top{grid-column:1 / -1;min-height:52px;box-sizing:border-box}${R}.vt-picking > *{grid-column:1 / -1}${R}.vt-picking > .vt-top{grid-row:1}${R}.vt-picking .vt-tab{display:none}
${R} .vt-tools .tbtn{white-space:nowrap}${R} .vt-bar .vt-qbar{min-width:150px;flex-shrink:1}
${R} .vt-bar{padding:12px 20px;border:none}${R} .vt-qbar{width:min(420px,40vw);margin-left:8px;order:0}
${R} .vt-side{width:252px;border:none;border-right:1px solid var(--border)}${R}.nofilters .vt-side{display:none!important}
${R} .vt-detail{width:400px}
${R}.legacy{bottom:0!important;background:none;pointer-events:none}${R}.legacy > *{pointer-events:auto}${R}.legacy > .vt-bar{background:var(--bg)}
html body.vault-legacy #page-dm{left:196px}
}
@media (min-width:901px) and (max-width:1240px){${R}:not(.vt-picking) > .vt-top{width:60px}${R}:not(.vt-picking) :is(.vt-brand){display:none}${R}:not(.vt-picking) .vt-tab{font-size:0;justify-content:center;gap:0}${R}:not(.vt-picking) .vt-top > .tbtn{font-size:0;text-align:center}${R}:not(.vt-picking) .vt-top > .tbtn::before{content:'←';font-size:18px}html body.vault-legacy #page-dm{left:60px}${R} .vt-detail{width:380px}}
${S}{
${R} > .vt-bar{order:1;flex-wrap:wrap;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 12px 6px 4px;border:none}
${R} > .vt-top{order:2;flex-wrap:nowrap!important;gap:4px;padding:0 12px 8px;background:var(--bg);border-bottom:1px solid var(--border);scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}
${R} > .vt-top::-webkit-scrollbar{display:none}${R} > .vt-top.end{-webkit-mask-image:none;mask-image:none}
${R} > .vt-toolpanel{order:3}${R} > .vt-body{order:4}
${R} .vt-top > :is(.vt-brand,.tbtn,span[style]){display:none}
${R} .vt-tab{flex:none;min-height:38px;padding:0 13px;border-radius:19px;gap:7px;font-size:max(14px,var(--fmin,0px))}
${R}.vt-picking > .vt-top{padding:0 12px 6px;mask-image:none;-webkit-mask-image:none}${R}.vt-picking .vt-tab{display:none}${R}.vt-picking .vt-brand{display:block;margin:0 4px;font:600 17px/1.3 var(--font-ui)}
${R} .vt-bk{display:flex;align-items:center;justify-content:center;flex:none;width:40px;height:44px;border:none;background:none;color:var(--accent)}
${R} .vt-bar :is(.vt-title,.vt-count,span[style]){display:none}${R}:is(.legacy,.nolib) .vt-bar .vt-title{display:block;line-height:44px}
${R} .vt-qbar{order:0;flex:1 1 100px;width:auto;min-width:0;margin:0;height:44px;box-sizing:border-box;font-size:16px}
${R} .vt-filterbtn{order:3;width:44px;height:44px;padding:0;justify-content:center;flex:none;position:relative}${R} .vt-filterbtn span{display:none}${R} .vt-filterbtn b{position:absolute;top:-5px;right:-5px}${R}.legacy .vt-filterbtn{display:none}
${R} .vt-tools:empty{display:none}${R} .vt-tools{order:4;flex:1 1 100%;min-width:0;overflow-x:auto;scrollbar-width:none;padding-left:8px}${R} .vt-tools .tbtn{flex:none;white-space:nowrap;min-height:40px}
${R} .vt-ghead{flex-wrap:wrap}${R} .vt-gname{flex:1 1 60%}${R} .vt-gnote{order:3;flex:1 1 100%}
${R} .vt-main{padding:12px 12px calc(28px + env(safe-area-inset-bottom))}${R} .vt-ghead{top:-12px}
${R} .vt-quickrow{flex-wrap:nowrap;overflow-x:auto;margin:0 -12px 12px;padding:0 12px;scrollbar-width:none}${R} .vt-quickrow::-webkit-scrollbar{display:none}${R} .vt-qk{min-height:38px;font-size:max(14px,var(--fmin,0px))}
${R} .vt-grid{grid-template-columns:minmax(0,1fr);gap:8px}${R} .vt-name{font-size:16px}${R} .vt-sum{font-size:max(14px,var(--fmin,0px))}
/* filters: a sheet over the list */
${R} .vt-side{position:fixed;inset:auto 0 0 0;width:auto;max-height:86%;z-index:20;padding:0 16px;border:none;border-top:1px solid var(--border);border-radius:18px 18px 0 0;background:var(--bg2);box-shadow:0 -10px 40px rgba(0,0,0,.45);transform:translateY(105%);visibility:hidden;transition:transform .2s,visibility .2s;overflow-y:auto;overscroll-behavior:contain}
${R}.filters .vt-side{transform:none;visibility:visible}${R}.filters::after{content:'';position:fixed;inset:0;z-index:19;background:rgba(0,0,0,.5)}
${R} .vt-side > .vt-chk{min-height:40px;font-size:max(14px,var(--fmin,0px));padding:6px 13px;border-radius:20px}${R} .vt-srclist .vt-chk{min-height:40px}
${R} .vt-side > .vt-shead{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;margin:0 -16px;padding:14px 16px 6px;width:calc(100% + 32px)!important;background:var(--bg2);font:600 18px/1.3 var(--font-ui);color:var(--text-hi,var(--text))}
${R} .vt-side > .vt-sfoot{position:sticky;bottom:0;z-index:2;margin:14px -16px 0;padding:10px 16px calc(12px + env(safe-area-inset-bottom));width:calc(100% + 32px)!important;background:var(--bg2);border-top:1px solid var(--border)}${R} .vt-sfoot .vt-give{width:100%;min-height:48px}
${R} .vt-side > .tbtn{display:none}
/* an entry: its own page */
${R} .vt-detail{position:fixed!important;inset:0;width:auto;z-index:15;border:none;box-shadow:none;background:var(--bg);padding-top:env(safe-area-inset-top)}
${R} .vt-dbk{display:flex;align-items:center;gap:4px;flex:none;min-height:48px;padding:0 12px 0 6px;border:none;background:none;color:var(--accent);font:500 16px/1 var(--font-ui);text-align:left}
${R} .vt-dhead{padding:4px 16px 10px}${R} .vt-dhead .vt-x{display:none}${R} .vt-dname{font-size:22px}${R} .vt-dbody{font-size:16px}
${R} .vt-stats{flex-wrap:wrap}${R} .vt-stat{flex:1 1 40%}${R} .vt-dfoot{padding:10px 16px calc(12px + env(safe-area-inset-bottom))}${R} .vt-dfoot > *{min-height:48px}
}
${B}{${R} :is(.vt-shead,.vt-sfoot,.vt-dbk){display:none}}
#companion-blocks .crc-vitals.crc-vitals{display:flex!important;flex-wrap:wrap}#companion-blocks .crc-vitals > .crc-tile{flex:1 1 90px!important;min-width:0;box-sizing:border-box}#companion-blocks .crc-vitals > .crc-tile:last-child{flex:2 1 210px!important}
#spell-detail-meta .meta-pill{white-space:normal;max-width:100%;box-sizing:border-box}
@media (prefers-reduced-motion:reduce){${R} *{transition:none!important}}
`; document.head.appendChild(st);

  // ── what is added to each drawing ──
  const lib = () => { try { return VAULT_LEGACY[_V.tab] || _V.tab === 'sources' ? null : _vC(); } catch (e) { return null; } };
  const facets = () => _vFacets().filter(F => !F.dmOnly || isDM);
  const nameOf = (F, v) => F.kind === 'src' ? vaultSourceName(v) : F.name ? F.name(v) : v;
  const picked = () => { const s = _vS(); return facets().flatMap(F => _vOn(s.f[F.id]).map(v => [F, v])); };
  let wide = null; try { wide = localStorage.getItem('vault_filters'); } catch (e) {}
  function frame() {
    const r = $('vault-root'); if (!r) return;
    r.classList.toggle('vt-picking', !!_V.pick); r.classList.toggle('nolib', !lib());
    r.classList.toggle('nofilters', wide ? wide === 'off' : innerWidth < 1500);
    r.querySelectorAll('.vt-tab').forEach(b => { if (!b.querySelector('svg')) { const t = b.textContent; b.innerHTML = icon(b.dataset.t) + `<span>${esc(t)}</span>`; b.title = t; b.style.fontSize = ''; } b.setAttribute('aria-current', b.dataset.t === _V.tab ? 'page' : 'false'); });
    const bar = r.querySelector('.vt-bar');
    if (bar && !bar.querySelector('.vt-bk')) { const k = document.createElement('button'); k.type = 'button'; k.className = 'vt-bk'; k.setAttribute('aria-label', 'Back to the sheet'); k.innerHTML = svg(P.back, 24); k.onclick = () => vaultClose(); bar.prepend(k); }
    const top = r.querySelector('.vt-top'); if (top && !top._e) { top._e = 1; top.addEventListener('scroll', () => top.classList.toggle('end', top.scrollLeft + top.clientWidth > top.scrollWidth - 6), { passive: true }); }
    const fb = r.querySelector('.vt-filterbtn'); if (fb && !fb._n) { fb._n = 1; fb.removeAttribute('onclick'); fb.onclick = () => { if (small()) r.classList.toggle('filters'); else { wide = r.classList.contains('nofilters') ? 'on' : 'off'; try { localStorage.setItem('vault_filters', wide); } catch (e) {} r.classList.toggle('nofilters', wide === 'off'); } mark(); }; }
    // on a computer the menu stands at the side: the DM's older pages start below the bar only
    if (!small()) document.documentElement.style.setProperty('--vt-top', (r.classList.contains('legacy') ? bar.offsetHeight + (_V.pick ? top.offsetHeight : 0) : 0) + 'px');
  }
  function mark() {
    const r = $('vault-root'), fb = r && r.querySelector('.vt-filterbtn'); if (!fb) return; const C = lib(), n = C ? picked().length + (window.vaultRangeCount ? vaultRangeCount() : 0) : 0;
    fb.style.display = C ? '' : 'none'; fb.innerHTML = svg(P.filter, 20) + `<span>Filters</span>${n ? `<b>${n}</b>` : ''}`;
    fb.setAttribute('aria-label', n ? `Filters, ${n} on` : 'Filters'); fb.setAttribute('aria-expanded', String(small() ? r.classList.contains('filters') : !r.classList.contains('nofilters')));
  }
  function above() {
    const main = $('vt-main'); if (!main) return; main.querySelectorAll('.vt-quickrow,.vt-onrow,.vt-also').forEach(e => e.remove());
    if (_V.tab === 'classes' && _vS().cls && !_V.pick) { const c = $('vt-count'), n = _V.stream ? _V.stream.n : 0; if (c) c.textContent = n + (n === 1 ? ' subclass' : ' subclasses'); }
    const s = _vS(), F = facets(), q = F.find(f => f.kind !== 'src'); let h = '';
    if (q) { const cnt = _vCount(q.id), on = s.f[q.id] || {}; let vals = q.values || Object.keys(cnt).sort((a, b) => a.localeCompare(b)); vals = vals.filter(v => cnt[v] || on[v]);
      if (vals.length > 1 && vals.length <= 24) h += `<div class="vt-quickrow" role="group" aria-label="${esc(q.label)}">${vals.map(v => `<button type="button" class="vt-qk" aria-pressed="${!!on[v]}" data-g="${esc(q.id)}" data-v="${esc(v)}">${q.dot ? `<span class="vt-dot" style="background:${q.dot(v)}"></span>` : ''}${esc(nameOf(q, v))}</button>`).join('')}</div>`; }
    const shown = picked().filter(([f]) => !q || f.id !== q.id);
    if (shown.length) h += `<div class="vt-onrow">${shown.map(([f, v]) => `<button type="button" class="vt-onc" data-g="${esc(f.id)}" data-v="${esc(v)}" aria-label="Remove filter: ${esc(nameOf(f, v))}">${esc(nameOf(f, v))}</button>`).join('')}<button type="button" class="vt-onall">Clear all</button></div>`;
    const row = main.querySelector('.vt-crumb'); if (row) row.insertAdjacentHTML('afterend', h); else main.insertAdjacentHTML('afterbegin', h);
    const pr = main.querySelector('.vt-quickrow [aria-pressed="true"]'), qr = pr && pr.parentElement; if (qr && qr.scrollWidth > qr.clientWidth) qr.scrollLeft = pr.offsetLeft - qr.offsetLeft - 40;
    also();
  }
  // the same words in the other categories
  let alsoT = 0;
  function also() {
    clearTimeout(alsoT); const q = _vS().q.trim().toLowerCase(); if (q.length < 3 || _V.pick) return; const at = _V.tab;
    alsoT = setTimeout(() => { try {
      if (_V.tab !== at || _vS().q.trim().toLowerCase() !== q) return; const main = $('vt-main'); if (!main || main.querySelector('.vt-also')) return;
      const hit = VAULT_PLAYER_TABS.filter(t => t !== at && !(VAULT_LIB[t].async && !(VAULT_LIB[t].ready && VAULT_LIB[t].ready()))).map(t => [t, _vRowsOf(t).filter(r => String(r.name).toLowerCase().includes(q) && (isDM || (!r.d.dmOnly && !r.d.baseOnly && _vRowOk(r, t)))).length]).filter(([, n]) => n);
      if (!hit.length) return; const h = `<div class="vt-also">Also in ${hit.map(([t, n]) => `<button type="button" data-t="${t}">${esc((VAULT_TABS.find(x => x[0] === t) || [0, t])[1])} (${n})</button>`).join('')}</div>`;
      const after = main.querySelector('.vt-onrow') || main.querySelector('.vt-quickrow') || main.querySelector('.vt-crumb'); if (after) after.insertAdjacentHTML('afterend', h); else main.insertAdjacentHTML('afterbegin', h);
    } catch (e) { console.warn('[library] other categories', e); } }, 350);
  }
  function sideExtras() {
    const s = $('vt-side'); if (!s || s.querySelector('.vt-shead')) return; const n = _V.stream ? _V.stream.n : 0, C = lib();
    s.insertAdjacentHTML('afterbegin', `<div class="vt-shead"><span>Filters</span>${picked().length || _vS().q || (window.vaultRangeCount && vaultRangeCount()) ? '<button type="button" class="vt-onall">Clear all</button>' : ''}</div>`);
    s.insertAdjacentHTML('beforeend', `<div class="vt-sfoot"><button type="button" class="vt-give vt-sdone">Show ${n.toLocaleString()} ${esc(C ? C.noun : '')}</button></div>`);
  }
  function detailExtras() { const d = $('vt-detail'); if (!d || d.style.display === 'none' || d.querySelector('.vt-dbk')) return; const C = lib(); d.insertAdjacentHTML('afterbegin', `<button type="button" class="vt-dbk">${svg(P.back, 22)}<span>${esc((_V.peek || []).length ? 'Back' : _V.pick ? 'Back to the list' : C ? C.title : 'Back')}</span></button>`); }
  let lastTab = '';
  { const _d = window.vaultDraw; window.vaultDraw = vaultDraw = function (part) {
      const s = $('vt-side'), sy = s ? s.scrollTop : 0;
      const out = _d.apply(this, arguments);
      try { const r = $('vault-root'); if (!r || r.style.display === 'none') return out; frame();
        if (lib()) { if (part !== 'detail') { above(); sideExtras(); if (s) s.scrollTop = lastTab === _V.tab ? sy : 0; } detailExtras(); }
        if (_V.tab === 'sources') { const t = $('vt-tools'); if (t) t.innerHTML = ''; }
        mark();
        if (lastTab !== _V.tab) { lastTab = _V.tab; r.classList.remove('filters'); if (small()) { const t = r.querySelector('.vt-tab.on'), top = r.querySelector('.vt-top'); if (t && top) top.scrollLeft = t.offsetLeft - top.offsetLeft - 60; } }
      } catch (e) { console.warn('[library] new look', e); }
      return out; }; }
  { const _p = window._vPeekDraw || _vPeekDraw; window._vPeekDraw = _vPeekDraw = function () { const o = _p.apply(this, arguments); try { detailExtras(); } catch (e) {} return o; }; }
  { const _s = window.vaultSelect; window.vaultSelect = vaultSelect = function (k) { const c = _V.tab === 'classes' ? _vS().cls : null, o = _s.apply(this, arguments); if (k && small() && _V.tab === 'classes' && !_V.pick && _vS().cls && _vS().cls !== c) { _vS().sel = null; vaultDraw('detail'); } return o; }; }
  // on a phone the filters stay open while you pick
  { const _t = window.vaultToggle; window.vaultToggle = vaultToggle = function () { const r = $('vault-root'), was = r && (r.classList.contains('filters') || r._keep); const o = _t.apply(this, arguments); if (was && small()) { r.classList.add('filters'); mark(); } return o; }; }
  { const _c = window.vaultClose; window.vaultClose = vaultClose = function () { $('vault-root')?.classList.remove('filters'); lastTab = ''; return _c.apply(this, arguments); }; }
  document.addEventListener('click', e => { const r = $('vault-root'); if (r && r.contains(e.target) && e.target.closest('.vt-side .vt-chk')) { if (r.classList.contains('filters')) { r._keep = true; setTimeout(() => { r._keep = false; }, 80); } } }, true);
  document.addEventListener('click', e => {
    const r = $('vault-root'); if (!r) return; if (e.target === r && r.classList.contains('filters')) { r.classList.remove('filters'); mark(); return; } if (!r.contains(e.target)) return;
    const b = e.target.closest('.vt-qk,.vt-onc'); if (b) { const x = r.querySelector('.vt-quickrow')?.scrollLeft; vaultToggle(b.dataset.g, b.dataset.v); const q = r.querySelector('.vt-quickrow'); if (q && x != null) q.scrollLeft = x; return; }
    if (e.target.closest('.vt-onall')) { const f = r.classList.contains('filters'); vaultClear(); if (f && small()) r.classList.add('filters'); mark(); return; }
    if (e.target.closest('.vt-sdone')) { r.classList.remove('filters'); mark(); return; }
    if (e.target.closest('.vt-dbk')) { if ((_V.peek || []).length) vaultPeekBack(); else vaultSelect(null); return; }
    const a = e.target.closest('.vt-also button'); if (a) { const q = _vS().q; _vS(a.dataset.t).q = q; _vS(a.dataset.t).f = {}; vaultTab(a.dataset.t); }
  });
  // keyboard: / to search, arrows through the list, Esc one step back
  document.addEventListener('keydown', e => {
    const r = $('vault-root'); if (!r || r.style.display === 'none' || !lib() || e.ctrlKey || e.metaKey || e.altKey) return;
    if ([...document.querySelectorAll('.modal-overlay:not(.hidden),.item-detail-overlay')].some(m => m.offsetParent !== null || getComputedStyle(m).position === 'fixed' && getComputedStyle(m).display !== 'none')) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''), q = $('vt-q');
    if (e.key === '/' && !typing) { e.preventDefault(); q.focus(); q.select(); }
    else if (e.key === 'Escape') { if (r.classList.contains('filters')) { r.classList.remove('filters'); mark(); } else if ((_V.peek || []).length) vaultPeekBack(); else if (_vS().sel) vaultSelect(null); else if (typing) document.activeElement.blur(); else return; e.preventDefault(); e.stopPropagation(); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (!typing || document.activeElement === q)) { const L = [...r.querySelectorAll('#vt-main .vt-card')]; if (!L.length) return; e.preventDefault(); const i = L.findIndex(c => c.classList.contains('sel')), n = L[Math.max(0, Math.min(L.length - 1, i < 0 ? 0 : i + (e.key === 'ArrowDown' ? 1 : -1)))]; vaultSelect(n.dataset.k); n.scrollIntoView({ block: 'nearest' }); }
  }, true);
  addEventListener('resize', () => { const r = $('vault-root'); if (r && r.style.display !== 'none') { frame(); mark(); } });
})();
