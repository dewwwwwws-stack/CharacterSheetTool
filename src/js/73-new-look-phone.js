// ═══════════════════════════════════════════════════════════════════════
// NEW LOOK ON PHONES (step 96, 26 Dec 2026)
//   - a shorter top bar: name and date on one line, then HP, AC, Initiative, Speed and spell DC in one strip
//   - Play and Character are made of the main sheet's own panels, in short views, so nothing is missing on a phone
//   - spell slots two to a row; More's pages as tiles; quieter headings
// Phones use this whatever the sheet style; Square, Rounded and Classic are for bigger screens. Quick Play is retired.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const N = 'html.m-ui body.ui-new';
  const css = `
/* top bar */
${N} #m-top{gap:6px;padding:calc(6px + env(safe-area-inset-top)) 12px 8px;background:var(--bg);border-bottom:1px solid var(--border)}
${N} #m-top .m-r1{min-height:40px;gap:2px}
${N} #m-top .m-name{font:600 17px/1.2 var(--font-ui)}
${N} #m-top .m-line{display:flex;gap:8px;font-size:max(12px,var(--fmin,0px));line-height:1.3;color:var(--text2);white-space:nowrap;overflow:hidden}
${N} #m-top .m-line > span{overflow:hidden;text-overflow:ellipsis}
${N} #m-top .m-line .m-cls{flex:none}
${N} #m-top .m-ib{width:44px;height:40px;border:none!important}
${N} #m-top .m-badge{top:0;right:2px;min-width:18px;height:18px}
${N} #m-top .m-r2{gap:2px;align-items:stretch}
${N} #m-top .m-hp{height:44px;padding:5px 12px 7px!important;margin-right:6px;border:none!important;border-radius:10px!important;background:var(--bg3)!important}
${N} #m-top .m-hpv{font-size:21px}${N} #m-top .m-hpm{font-size:max(13px,var(--fmin,0px));white-space:nowrap}${N} #m-top .m-bar{height:5px}${N} #m-top .m-hpm i{font-style:normal}
${N} #m-top .m-st{width:auto;min-width:42px;flex:0 1 auto;height:44px;padding:0 3px;border:none;gap:3px}
${N} #m-top .m-st .m-sv{font-size:18px;max-width:none}
${N} #m-top .m-st .m-k{font-size:max(11px,var(--fmin,0px));letter-spacing:0;text-transform:none;font-weight:500;white-space:nowrap}
${N} #m-top .m-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -12px;padding:0 12px}${N} #m-top .m-chips::-webkit-scrollbar{display:none}
${N} #m-top .m-chip{flex:none;min-height:30px;padding:2px 12px!important;white-space:nowrap}
@media (max-width:359px){${N} #m-top .m-ib{width:38px}${N} #m-top .m-st{min-width:34px;padding:0 1px}${N} #m-top .m-hp{padding:5px 8px 7px!important;margin-right:2px}${N} #m-top .m-hpv{font-size:18px}${N} #m-top .m-hpm i{display:none}${N} #m-nav button{font-size:max(11px,var(--fmin,0px));letter-spacing:-.2px}${N} #page-m-char .m-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}${N} #page-m-char .m-tile{padding:6px 4px}}
/* bottom bar */
${N} #m-nav{background:var(--bg);padding:2px 4px calc(4px + env(safe-area-inset-bottom))}
${N} #m-nav button{height:52px;gap:1px}
${N} #m-nav button.on{color:var(--text-hi)!important}
${N} #m-nav button.on .m-pill{color:var(--accent)}
${N} #m-subhead.on{min-height:44px;padding:0 12px 0 4px}
/* headings and boxes */
${N} :is(.m-sec2 > .m-h2 h2,#page-m-more .m-sec h2,.m-gh h2){font:600 16px/1.3 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text-hi)}
${N} #qp-body .qp-ht{font:600 16px/1.3 var(--font-ui)!important;letter-spacing:0;text-transform:none;color:var(--text-hi)!important}
${N} #qp-body .qp-hs{letter-spacing:0;text-transform:none;text-align:right;min-width:0}
${N} :is(.m-tile,.m-with-row,.m-with-ac,.m-ab) .m-k,${N} :is(.m-pc-ac span,.m-camp .m-ct span,.m-sheet-ui .m-kick){letter-spacing:0;text-transform:none;font-weight:500;font-size:max(12px,var(--fmin,0px))}
${N} .m-lvl{letter-spacing:0;text-transform:none;font-size:max(13px,var(--fmin,0px));color:var(--text)}
${N} .m-sec2,${N} #page-m-more .m-sec{margin-bottom:22px}
${N} :is(.m-box,.m-with,.m-tile,.m-ab,.m-pc){border-radius:12px}
${N} .m-sheet-ui h3{font-size:19px}
/* views inside Play and Character */
.m-fil{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.m-fil::-webkit-scrollbar{display:none}
.m-vh{position:sticky;top:-12px;z-index:15;margin:-12px -12px 12px;padding:8px 12px;background:var(--bg);border-bottom:1px solid var(--border)}
.m-vh .m-fil button{flex:1 0 auto;height:40px;padding:0 12px;border-radius:10px;border:1px solid var(--border);background:none;color:var(--text2);font:500 max(14px,var(--fmin,0px)) var(--font-ui);cursor:pointer}
.m-vh .m-fil button.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#000);font-weight:600}
.m-view{display:none;flex-direction:column;gap:12px}.m-view.on{display:flex}.m-view > *{min-width:0;max-width:100%;box-sizing:border-box}.m-view #qp-body{width:100%}.m-view #qp-body *{min-width:0;overflow-wrap:anywhere}.m-view #qp-body .qp-num{overflow-wrap:normal}
/* light themes: the fixed label colours were picked for dark backgrounds */
html[data-theme$="light"]{--action-short-rest:#06728b;--action-long-rest:#86600a;--action-dawn:#985405;--coin-silver:#646464;--coin-gold:#806310;--coin-platinum:#4d6681}
html[data-theme$="light"] .sp-school-abbr{filter:brightness(.55) saturate(1.4)}
html[data-theme$="light"] .sp-level-group-hdr{color:var(--text)!important}
html[data-theme$="light"] [style*="color:#b0d4c0"]{color:#3a6b52!important}html[data-theme$="light"] [style*="color:#4dcc85"]{color:#177042!important}html[data-theme$="light"] [style*="color:#c9a84c"]{color:#7d6212!important}html[data-theme$="light"] [style*="color:#20b8c4"]{color:#0b6c74!important}
.m-view #disp-speed[title*="Fly "]{font-size:max(15px,var(--fmin,0px))!important;line-height:1.25!important}.m-view .panel{margin:0!important}.m-view .m-sec2{margin:0}
.m-view #ms-spellcasting-wrap{display:flex;flex-direction:column;gap:12px}.m-view #ms-spellcasting-wrap[style*="none"]{display:none}.m-view #ms-spellcasting-wrap .panel{margin:0!important}
.m-view div:has(> [onclick="doShortRest()"]),.m-view div:has(> [onclick="doDuskReset()"]){display:none!important}     /* rests are in the header */
.m-view .panel-title > [onclick^="doShortRest"],.m-view .panel-title > [onclick^="doLongRest"]{display:none!important}
.m-view #antimagic-banner-host:has(> [style*="flex-end"]){order:99}
.m-view #ms-spell-slots-container{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px}
${N} .m-view .tbtn{min-height:36px;font-size:max(13px,var(--fmin,0px))!important}
${N} .m-view :is(input:not([type=checkbox]):not([type=radio]),select){min-height:38px}
${N} .m-view .resource-counter-btn{width:38px;height:38px}
${N} .m-view :is(.save-row,.skill-row){min-height:42px;box-sizing:border-box}
.m-view .m-with button{font:inherit;color:inherit;background:none;border:0;text-align:left;cursor:pointer}.m-view .m-with-row > button + button{border-left:1px solid var(--border)!important}
#m-edit{border:1px solid var(--border);border-radius:12px;background:var(--bg2)}
#m-edit > summary{min-height:50px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;font:600 max(15px,var(--fmin,0px)) var(--font-ui);color:var(--text-hi);cursor:pointer;list-style:none}
#m-edit > summary::-webkit-details-marker{display:none}#m-edit > summary::after{content:'Open';color:var(--accent);font-size:max(14px,var(--fmin,0px))}#m-edit[open] > summary::after{content:'Close'}
#m-edit .panel{border:none;border-top:1px solid var(--border);border-radius:0;background:none}
/* proficiency dots big enough for a thumb, side by side */
${N} #m-edit [id^="skill-prof-dot-"],${N} #m-edit [id^="skill-exp-dot-"],${N} #m-edit [id^="save-dot-"],${N} .m-view [id^="tool-"] .prof-dot{position:relative;width:20px;height:20px;flex:none;margin:0 5px}
${N} #m-edit :is([id^="skill-prof-dot-"],[id^="skill-exp-dot-"],[id^="save-dot-"])::after{content:'';position:absolute;inset:-11px -5px}
${N} #m-edit .skill-row > div:has(> [id^="skill-prof-dot-"]){display:flex!important;flex-direction:row!important;align-items:center;gap:0!important}
${N} #m-edit [onclick*="stepAbility"]{min-width:38px;min-height:32px}
/* attacks: name and numbers on one line, the words underneath */
${N} .m-view .attack-row{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px 12px!important;padding:10px 0}
${N} .m-view .attack-row > :first-child{flex:1 1 34%;min-width:0}${N} .m-view .attack-row > *{flex:none}
${N} .m-view .attack-row :is(.attack-name){font-size:max(15px,var(--fmin,0px))}
${N} .m-view .attack-row[title^="Click to view spell"]:has(> :nth-child(5)) > :nth-child(2),${N} .m-view .attack-row > .attack-row-desc{display:block!important;order:9;flex:1 0 100%;padding:0!important}
.m-view #ms-spell-slots-container .slot-level-count{display:none}
${N} .m-view #ms-spell-slots-container > :not(:has(.slot-pip)){grid-column:1 / -1}
${N} .m-view .attack-row > *{max-width:100%;white-space:normal!important}
${N} .m-view #ms-spell-slots-container .slot-pip{width:23px!important;height:23px!important}${N} .m-view .slot-pips{gap:4px;flex-wrap:nowrap;justify-content:flex-end!important}
${N} .m-view .mc-class-row{display:flex;flex-wrap:wrap;gap:6px}${N} .m-view .mc-class-row select{flex:1 1 38%;min-width:0;width:auto}
${N} #page-main #sim-banner{display:block}
@media (max-width:359px){.m-view #ms-spell-slots-container{grid-template-columns:minmax(0,1fr)}.m-vh .m-fil button{padding:0 8px;font-size:max(13px,var(--fmin,0px))}}
/* what you can do on your turn: a section of the main sheet, a view of Play */
#ui-turn > summary{cursor:pointer;list-style:none;display:flex;align-items:baseline;gap:10px;margin:0;border:none!important}#ui-turn > summary::-webkit-details-marker{display:none}
#ui-turn > summary small{font:400 max(13px,var(--fmin,0px)) var(--font-ui);color:var(--text3);letter-spacing:0;text-transform:none}#ui-turn > summary::after{content:'Show';margin-left:auto;font:600 max(13px,var(--fmin,0px)) var(--font-ui);color:var(--accent);text-transform:none;letter-spacing:0}#ui-turn[open] > summary::after{content:'Hide'}#ui-turn[open] > summary{margin-bottom:10px}
:is(#ui-turn,.m-view) #qp-body :is(.qp-top,.qp-bar),
:is(#ui-turn,.m-view) #qp-body .qp-card:not(:is(#qp-c-action,#qp-c-bonus-action,#qp-c-reaction,#qp-c-other-limited-abilities,#qp-c-magic-items,#qp-c-takes-longer)){display:none!important}
#ui-turn #qp-body :is(.qp-cols,.qp-main,.qp-mainA,.qp-mainB,.qp-grid2){display:flex!important;flex-direction:column;gap:12px;min-width:0;width:auto;max-width:none}
#ui-turn #qp-body .qp-side{display:none!important}
.m-view #qp-body > .qp-foot{display:none}
${N} #page-m-spells > .m-wide,${N} #page-m-bag > .m-wide{display:none}
${N} #m-subhead.seg{position:static;margin:-4px 0 12px;padding:0;border:none;min-height:0}
${N} #m-subhead.seg .m-seg{flex:1}${N} #m-subhead.seg .m-seg button{min-height:40px;padding:0 6px!important;justify-content:center;font-size:max(14px,var(--fmin,0px));color:var(--text2)!important}${N} #m-subhead.seg .m-seg button.on{color:var(--on-accent,#000)!important}
/* Spells */
.m-caststrip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;border:1px solid var(--border);border-radius:12px;overflow:hidden;background:var(--border);margin-bottom:14px}
.m-caststrip .m-tile{border:none!important;border-radius:0!important;min-height:46px;flex-direction:row;justify-content:space-between;padding:6px 14px}
.m-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-family:var(--font-ui)}
.m-slot{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:46px;padding:4px 8px 4px 12px;border:1px solid var(--border);border-radius:10px;background:var(--bg2);font-size:max(13px,var(--fmin,0px));color:var(--text)}
.m-slot.w{grid-column:1 / -1}.m-slot.out{opacity:.65}.m-slot > span:first-child{white-space:nowrap}.m-slot.w > span:first-child{white-space:normal;min-width:0}
.m-slot .m-pips{gap:0;flex-wrap:nowrap}
.m-slot .m-pips button{width:26px!important;height:38px!important;border:none!important;border-radius:0!important;background:none!important;display:flex;align-items:center;justify-content:center}
.m-slot .m-pips button::before{content:'';width:16px;height:16px;border-radius:50%;border:2px solid var(--accent);box-sizing:border-box}
.m-slot .m-pips button.on::before{background:var(--accent)}
@media (max-width:359px){.m-slot .m-pips button{width:22px!important}.m-slot{padding:4px 4px 4px 8px}}
${N} #page-spells .sp-known-row{display:flex!important;flex-wrap:wrap;gap:4px 6px;padding:8px 0!important}
${N} #page-spells .sp-known-row > .sp-level-badge{flex:0 0 58px;min-width:0;order:1;overflow:hidden}${N} #page-spells .sp-known-row > .sp-pip{order:0}
${N} #page-spells .sp-known-row > .sp-name{order:2;flex:1 1 calc(100% - 140px);min-width:0;white-space:normal;font-size:max(15px,var(--fmin,0px))}
${N} #page-spells .sp-known-row > .sp-del-btn{order:3;opacity:.7}
${N} #page-spells .sp-known-row > .sp-tags{order:4;margin-left:20px}${N} #page-spells .sp-known-row > .sp-tag{order:5}
${N} #page-spells .panel-title .tbtn:is([onclick="doShortRest()"],[onclick="doLongRest()"]){display:none!important}
${N} #page-inventory .inv-row .tbtn{min-width:40px}
/* Character */
${N} .m-ab{padding:8px 4px 7px;position:relative}
${N} .m-ab .m-mod{font-size:24px}
${N} .m-sk{min-height:44px;padding:6px 10px}${N} .m-sk .m-skn{color:var(--text2)}${N} .m-sk.pr .m-skn{color:var(--text-hi);font-weight:600}
${N} .m-sk .m-skn small{display:none}
/* More */
.m-pgs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#content .m-pg{min-height:80px;padding:12px 4px 10px!important;border:1px solid var(--border)!important;border-radius:12px!important;background:var(--bg2)!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center!important;font:500 max(13px,var(--fmin,0px))/1.2 var(--font-ui);color:var(--text)!important}
#content .m-pg svg{color:var(--accent)}#content .m-pg:active{background:var(--bg3)!important}
${N} #page-m-more .m-sec h2{margin:0 4px 8px}
${N} #page-m-more .m-row{min-height:50px;padding:8px 14px!important}
/* the page's own title repeats the back bar's */
${N} #page-horde .hz-title{display:none}
${N} #page-titan > div:first-child > div:first-child:not(#titan-body):not(.tt-bar){display:none}
${N} :is(#page-titan,#page-horde,#page-wildshape) > div:first-child{padding:0!important}
${N} #page-titan .tt-tab{min-height:40px;font-size:max(13px,var(--fmin,0px));padding:0 12px}
${N} .crc-vitals .crc-v{font-size:17px!important;white-space:nowrap}
${N} .page .spells-layout .panel-title{flex-wrap:wrap}
${N} .panel-title :is(.tbtn){min-height:36px}
/* signing in, on every screen */
body.ui-new .login-box{border-radius:14px;box-shadow:none}
body.ui-new .login-title{font:600 24px/1.2 var(--font-ui);letter-spacing:0;text-transform:none}
body.ui-new .login-sub{font:400 max(14px,var(--fmin,0px))/1.4 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text2)}
body.ui-new .login-divider{display:none}
body.ui-new #login-screen .field-label{font-size:max(14px,var(--fmin,0px));letter-spacing:0;text-transform:none;margin-top:16px}
body.ui-new .login-link{font:400 max(14px,var(--fmin,0px)) var(--font-ui);letter-spacing:0;text-transform:none;min-height:46px;border-radius:10px;background:none}
body.ui-new #login-btn{border-radius:10px;letter-spacing:0;text-transform:none}
${N} .login-box{border:none;background:none;padding:28px 8px}
${N} .login-title,${N} .login-sub{text-align:left}
`;
  const st = document.createElement('style'); st.id = 'ui-new-phone-css'; st.textContent = css; document.head.appendChild(st);
  const $ = id => document.getElementById(id), phone = () => document.documentElement.classList.contains('m-ui');

  // ── what you can do on your turn ────────────────────────
  // Quick Play as a sheet of its own is retired: everything on it was a smaller copy of something here, except its list
  // of what you can do as an Action, a Bonus Action and a Reaction. That list (step 8 still builds it) is a section now.
  if (window.uiRestorePanels) uiRestorePanels();      // panels in their own columns while the section is added
  const atk = $('attacks-panel-body')?.closest('.panel');
  if (atk && !$('ui-turn')) {
    const d = document.createElement('details'); d.id = 'ui-turn'; d.className = 'panel';
    d.innerHTML = '<summary class="panel-title">On your turn <small>actions, bonus actions and reactions</small></summary>';
    atk.after(d); d.appendChild($('qp-body')); d.addEventListener('toggle', () => turn());
  }
  let tq = null;
  const turnShown = () => { const b = $('qp-body'); return !!b && !!currentChar && b.offsetParent !== null; };
  function turn(now) { clearTimeout(tq); tq = setTimeout(() => { if (window.Dice3D && Dice3D.busy()) { turn(); return; } const a = document.activeElement; if (!turnShown() || (a && a.closest('#qp-body') && a.matches('input,select,textarea'))) return; try { renderQuickPlay(); } catch (e) { console.warn('[turn list]', e); } }, now ? 0 : 80); }
  ['debouncedSave', 'recalcAll', 'handleRemoteCharUpdate', 'applyAtlasChange', 'doShortRest', 'doLongRest', 'doDuskReset', 'doDawnReset'].forEach(fn => { const o = window[fn]; if (typeof o === 'function') window[fn] = function () { const r = o.apply(this, arguments); if (turnShown()) turn(); after(); return r; }; });

  // ── Play and Character: the main sheet's own panels, in short views ──
  // Panels are MOVED here (and back), so a phone has every control the main sheet has. Anything a later step adds to the
  // main sheet lands under Trackers rather than going missing.
  const P = { 'm-play': [['fight', 'Fight'], ['turn', 'Actions'], ['health', 'Health'], ['track', 'Trackers']], 'm-char': [['stats', 'Stats'], ['defence', 'Defence'], ['build', 'Build']] };
  const HOMES = [['fight', ['attacks-panel-body', 'active-effects-strip', '#ms-spellcasting-wrap', 'resource-tracker-body', 'stored-rolls-body', '#antimagic-banner-host']],
    ['health', ['hp-max', 'conditions-grid', 'exh-pips']], ['track', ['cont-pips', 'drunk-pips', 'dc-calc-result']],
    ['stats', ['ability-block', 'saves-block', 'skills-block']], ['defence', ['disp-ac', 'qs-prof']],
    ['build', ['ci-name', 'class-choices-body', 'tool-profs-block', 'lang-profs-block', 'ci-features']]];
  const view = {}; try { Object.assign(view, JSON.parse(localStorage.getItem('m_views') || '{}')); } catch (e) {}
  Object.keys(P).forEach(k => { if (!P[k].some(v => v[0] === view[k])) view[k] = P[k][0][0]; });
  const parked = [];
  const park = (el, to) => { if (!el || !to) return; const m = document.createComment('m'); el.replaceWith(m); to.appendChild(el); parked.push([el, m]); };
  const V = k => document.querySelector(`.m-view[data-v="${k}"]`);
  let up = false;
  window.uiPhonePages = function (want) {
    if (!want) { if (!up) return; up = false; while (parked.length) { const [el, m] = parked.pop(); m.replaceWith(el); } const b = $('sim-banner'); if (b) $('page-main').prepend(b); return; }
    if (up || !$('page-m-play')) return; up = true;
    Object.keys(P).forEach(k => { const pg = $('page-' + k); if (pg.querySelector('.m-vh')) return;
      pg.innerHTML = `<div class="m-vh"><div class="m-fil" role="group" aria-label="Show"></div></div>` + P[k].map(([v]) => `<div class="m-view" data-v="${v}">${v === 'stats' ? '<details id="m-edit"><summary>Edit scores, saves and skills</summary></details><div id="m-char-in"></div>' : v === 'build' ? '<div class="m-pgs" id="m-build-links"></div>' : ''}</div>`).join(''); });
    HOMES.forEach(([v, ids]) => { const to = v === 'stats' ? $('m-edit') : V(v); ids.forEach(i => park(i[0] === '#' ? $(i.slice(1)) : $(i)?.closest('.panel'), to)); });
    if (!$('m-with')) { const w = document.createElement('div'); w.id = 'm-with'; V('fight').insertBefore(w, $('ms-spellcasting-wrap')); } else V('fight').insertBefore($('m-with'), $('ms-spellcasting-wrap'));
    park($('qp-body'), V('turn'));
    document.querySelectorAll('#page-main .main-left > *,#page-main .main-mid > *,#page-main .main-right > *').forEach(e => { if (e.id !== 'ui-turn' && !e.classList.contains('modal-overlay') && (e.classList.contains('panel') || e.querySelector('.panel'))) park(e, V('track')); });
    $('m-build-links').innerHTML = [['features', 'Features'], ['feats', 'Feats'], ['background', 'Background']].map(([k, l]) => `<button class="m-pg" onclick="switchPage('${k}')">${uiIcon(k, 24)}<span>${l}</span></button>`).join('');
    Object.keys(P).forEach(paint);
  };
  function paint(pg) {
    const page = $('page-' + pg), f = page?.querySelector('.m-vh .m-fil'); if (!f) return;
    f.innerHTML = P[pg].map(([v, l]) => `<button type="button" data-m-view class="${v === view[pg] ? 'on' : ''}" aria-pressed="${v === view[pg]}" onclick="mView('${pg}','${v}')">${l}</button>`).join('');
    page.querySelectorAll('.m-view').forEach(e => e.classList.toggle('on', e.dataset.v === view[pg]));
    if (page.classList.contains('active')) { after(true); if (view[pg] === 'turn') turn(1); try { autoGrowAllTextareas(page); } catch (e) {} }
  }
  window.mView = function (pg, v, keep) { view[pg] = v; try { localStorage.setItem('m_views', JSON.stringify(view)); } catch (e) {} paint(pg); if (!keep) $('content').scrollTop = 0; };
  // the parts of those pages that are drawn, not moved
  let aq = null;
  function after(now) {
    if (!up) return; clearTimeout(aq);
    aq = setTimeout(() => { const sb = $('sim-banner'); if (sb && sb.parentElement !== V('fight')) V('fight').prepend(sb);      // "this sheet is a simulacrum"
      const pg = document.querySelector('#content > .page.active')?.id;
      if (pg === 'page-m-play' && view['m-play'] === 'fight') { const h = $('m-with'), w = (window.mWithYou && mWithYou()) || ''; if (h._h !== w) h.innerHTML = h._h = w; h.style.display = w ? '' : 'none'; }
      if (pg === 'page-m-char' && view['m-char'] === 'stats') { try { mRenderChar(); } catch (e) {} } }, now ? 0 : 120);
  }
  document.addEventListener('click', e => { if (up && e.target.closest?.('#m-edit')) after(); }, true);      // on the way down: a tapped dot is redrawn before the click comes back up
  document.addEventListener('change', e => { if (up && e.target.closest?.('#m-edit')) after(); });

  // Play is where the sheet opens on a phone; links to the old pages land on the new ones
  { const o = window.switchPage; window.switchPage = function (pg) { const a = [...arguments]; if (pg === 'quickplay') a[0] = phone() ? 'm-play' : 'main'; if (phone() && up && pg === 'main') a[0] = 'm-play'; const r = o.apply(this, a); if (P[a[0]]) paint(a[0]); else if (turnShown()) turn(); return r; }; }
  { const o = window.uiGo; window.uiGo = function (id) { if (!phone()) return o(id); const e = $(id), v = e?.closest('.m-view'); if (!v) return; const pg = v.closest('.page').id.slice(5); switchPage(pg); mView(pg, v.dataset.v);
    const x = $('cond-profs-expanded'); if (id === 'conditions-grid' && x && x.style.display === 'none') toggleProfPanelExpanded('cond');
    setTimeout(() => { const C = $('content'), p = e.closest('.panel') || e; C.scrollTop += p.getBoundingClientRect().top - C.getBoundingClientRect().top - 70; }, 60); }; }
  applySheetLook();
})();
