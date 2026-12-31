// ═══════════════════════════════════════════════════════════════════════
// NEW LOOK (step 95, 25 Dec 2026)
// On a computer or tablet:
//   - the tabs are a side menu in four groups (Play, Character, Creatures, World)
//   - a vitals bar stays at the top of every sheet page: HP with damage / heal / temp, AC, Initiative, Speed, spell DC and
//     attack, conditions, concentration and rests
//   - the Main Sheet opens on what a turn needs (scores, saves, skills, attacks, slots, resources); the details you set once
//     (name, species, class, size) fold away behind one line
// Phones keep the phone layout (step 22) and get the same calmer panels.
// Panels are MOVED, never copied: every id, handler and saved field is the sheet's own, and another style puts each one back.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const phone = () => document.documentElement.classList.contains('m-ui');
  const on = () => document.body.classList.contains('ui-new') && !phone();

  // ── side menu ───────────────────────────────────────────
  const GROUPS = [['Play', ['main', 'spells', 'inventory', 'table']], ['Character', ['features', 'feats', 'background', 'tables']],
    ['Creatures', ['companion', 'summon', 'horde', 'wildshape', 'titan', 'forms']], ['World', ['ship', 'calendar', 'worldmap']]];
  const ICON = {
    main: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', quickplay: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    spells: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    inventory: '<path d="M6 9a6 6 0 0 1 12 0v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7M9 14h6"/>',
    features: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>', feats: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
    background: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>', tables: '<path d="M4 5h16v14H4zM4 10h16M10 5v14"/>',
    companion: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/>',
    summon: '<circle cx="12" cy="12" r="9"/><path d="m12 4 7 12H5z"/>', horde: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2 20c.8-3.500 3-5 6-5s5.200 1.500 6 5M16 15c3 0 5.200 1.500 6 5"/>',
    wildshape: '<circle cx="5.500" cy="10.500" r="2"/><circle cx="9.500" cy="5.500" r="2"/><circle cx="14.500" cy="5.500" r="2"/><circle cx="18.500" cy="10.500" r="2"/><path d="M8 17.500c0-3 1.800-5.500 4-5.500s4 2.500 4 5.500c0 1.700-1.600 2.500-4 2.500s-4-.8-4-2.500z"/>',
    titan: '<path d="m3 20 6-12 4 7 2-4 6 9zM9 8l1-4 2 2 2-2 1 4"/>', forms: '<path d="M4 8h12l-3-3M20 16H8l3 3"/>',
    ship: '<path d="M3 16h18l-3 5H6zM12 3v13M12 4l7 9h-7M12 7l-5 6h5"/>', calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
    worldmap: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
    table: '<path d="M3 5h18v11H3zM8 20h8M12 16v4"/><circle cx="9" cy="10" r="1.6"/>' };
  const mask = p => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`)}")`;
  window.uiIcon = (k, size = 24) => ICON[k] ? `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>` : '';
  let order = '';
  GROUPS.forEach(([g, pages], i) => { order += `body.ui-new #page-tabs .ui-ng[data-g="${i}"]{order:${i * 20}}`; pages.forEach((p, j) => { order += `body.ui-new #page-tabs .page-tab[data-page="${p}"]{order:${i * 20 + j + 1}}body.ui-new .page-tab[data-page="${p}"]{--ic:${mask(ICON[p])}}`; }); });

  const D = 'html:not(.m-ui) body.ui-new';     // desktop shell
  const N = 'body.ui-new';                     // the calmer panels, phones too
  const css = `
${order}
#ui-band,.ui-ng,#ui-setup,#ui-cols,#ui-id{display:none}
/* ── shell ── */
${D} #app.visible{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr)}
${D} #app.visible > *{grid-column:2}
${D} #app.visible > #page-tabs{grid-column:1;grid-row:1 / -1;width:196px;box-sizing:border-box;flex-direction:column;align-items:stretch;gap:2px;padding:14px 10px;background:var(--bg2);border:none;border-right:1px solid var(--border);box-shadow:none;overflow:hidden auto}
${D} #page-tabs::after{display:none}
${D} #page-tabs .ui-ng{display:block;font:600 max(12px,var(--fmin,0px))/1 var(--font-ui);color:var(--text3);padding:16px 10px 6px}
${D} #page-tabs .ui-ng[data-g="0"]{padding-top:2px}
${D} #page-tabs .ui-ng.empty{display:none}
${D} #page-tabs .page-tab{display:flex;align-items:center;gap:10px;min-height:36px;box-sizing:border-box;padding:6px 10px;margin:0;border:none!important;border-radius:8px;background:none!important;color:var(--text2);font:500 max(14px,var(--fmin,0px))/1.2 var(--font-ui);letter-spacing:0;text-transform:none}
${D} #page-tabs .page-tab.page-tab::before,${D} #page-tabs #tab-calendar::before{content:'';position:static;width:18px;height:18px;flex:none;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat;opacity:.8}
${D} #page-tabs .page-tab:hover{background:var(--bg3)!important;color:var(--text-hi,var(--text))}
${D} #page-tabs .page-tab.active{background:var(--accent-bg)!important;color:var(--text-hi,var(--text));font-weight:600;box-shadow:none}
${D} #page-tabs .page-tab.page-tab.active::before,${D} #page-tabs #tab-calendar.active::before{background:var(--accent);opacity:1}
${D} #page-tabs #tab-calendar{margin-left:0}
${D} :is(.page-tab,button,select,input,a,summary,[tabindex]):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
${D} #topbar{height:52px;min-height:52px;padding:0 20px;gap:10px;background:var(--bg);border-bottom:none;box-shadow:none}
${D} #topbar > .topbar-title,${D} #topbar > .topbar-sep{display:none}
${D} #char-summary{font-size:max(14px,var(--fmin,0px));color:var(--text2)}
${D} #char-summary strong{font-size:18px;font-weight:600;color:var(--text-hi,var(--text))}
${D} #topbar .tbtn{border-color:transparent;background:none;font-size:max(13px,var(--fmin,0px));min-height:32px;color:var(--text2)}
${D} #topbar .tbtn:hover{background:var(--bg3);border-color:transparent;color:var(--text-hi,var(--text))}
${D} #topbar :is(#theme-toggle-btn,.tbtn[onclick="toggleThemePicker()"],#tb-more-btn){height:32px;width:36px;min-width:36px}
${D} #sync-status{background:none;font-size:max(12px,var(--fmin,0px))}
/* ── vitals ── */
${D} #ui-band{display:flex;align-items:stretch;gap:8px 20px;flex-wrap:wrap;padding:2px 20px 14px;background:var(--bg);border-bottom:1px solid var(--border);font-family:var(--font-ui);z-index:5}
${D}.ui-noband #ui-band{display:none}
#ui-band .u-hp{display:flex;align-items:center;gap:12px;flex:0 1 auto}
#ui-band .u-hpv{min-width:128px}
#ui-band .u-hpn{display:flex;align-items:baseline;gap:5px;font-variant-numeric:tabular-nums;white-space:nowrap}
#ui-band .u-hpn b{font-size:28px;line-height:1;font-weight:700;color:var(--text-hi,var(--text))}
#ui-band .u-hpn span{font-size:max(13px,var(--fmin,0px));color:var(--text3)}
#ui-band .u-hpn .t{color:var(--accent);font-weight:600}
#ui-band .u-bar{height:5px;border-radius:3px;background:var(--bg3);margin-top:7px;overflow:hidden}
#ui-band .u-bar i{display:block;height:100%;border-radius:3px;background:var(--c)}
#ui-band .u-amt{display:flex;height:36px;border:1px solid var(--border);border-radius:8px;overflow:hidden;background:var(--bg2)}
#ui-band .u-amt input{width:56px;border:none;background:none;color:var(--text);font:600 max(15px,var(--fmin,0px)) var(--font-ui);text-align:center;padding:0 4px;-moz-appearance:textfield}
#ui-band .u-amt input::-webkit-inner-spin-button{display:none}
#ui-band .u-amt button{border:none;border-left:1px solid var(--border);background:none;color:var(--text2);font:500 max(13px,var(--fmin,0px)) var(--font-ui);padding:0 11px;cursor:pointer}
#ui-band .u-amt button:hover{background:var(--bg3);color:var(--text-hi,var(--text))}
#ui-band .u-amt button.d{color:var(--red)}#ui-band .u-amt button.h{color:var(--green)}
#ui-band .u-st{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
#ui-band .u-s{min-width:50px;padding:0 8px;text-align:center;background:none;border:none;font-family:inherit;color:inherit;border-radius:8px}
#ui-band button.u-s{cursor:pointer}#ui-band button.u-s:hover{background:var(--bg3)}
#ui-band .u-s .m-sv{display:block;font-size:20px;line-height:1.15;font-weight:700;color:var(--text-hi,var(--text));font-variant-numeric:tabular-nums}
#ui-band .u-s small{display:block;font-size:max(12px,var(--fmin,0px));color:var(--text3);white-space:nowrap}
#ui-band .u-end{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
#ui-band .u-b{min-height:34px;padding:0 12px;border:1px solid var(--border);border-radius:8px;background:none;color:var(--text2);font:500 max(13px,var(--fmin,0px)) var(--font-ui);cursor:pointer;white-space:nowrap}
#ui-band .u-b:hover{border-color:var(--accent);color:var(--text-hi,var(--text))}
#ui-band .u-b.on{border-color:var(--amber);color:var(--amber)}#ui-band .u-b.bad{border-color:var(--red);color:var(--red)}
#ui-band .u-rest{position:relative}
#ui-band .u-menu{position:absolute;right:0;top:calc(100% + 6px);width:270px;padding:6px;background:var(--bg2);border:1px solid var(--border);border-radius:10px;box-shadow:var(--shadow-lg);z-index:50}
#ui-band .u-menu button{display:block;width:100%;text-align:left;padding:9px 10px;border:none;border-radius:6px;background:none;color:var(--text);font:600 max(14px,var(--fmin,0px)) var(--font-ui);cursor:pointer}
#ui-band .u-menu button:hover{background:var(--bg3)}
#ui-band .u-menu span{display:block;font-weight:400;font-size:max(12px,var(--fmin,0px));color:var(--text3);margin-top:2px}
body.preview-readonly #ui-band :is(.u-amt,.u-rest,.u-b){display:none}body.preview-readonly #ui-band{pointer-events:none}
/* ── page ── */
${D} #content{padding:18px 20px 90px}
${N} .panel{border-radius:10px;border-color:var(--border);padding:14px 16px 16px;box-shadow:none}
${N} .panel-title,${N} .qp-h{margin:0 0 12px;padding:0;min-height:26px;background:none;border:none;font:600 16px/1.3 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text-hi,var(--text))}
${N} .qp-card{border-radius:10px}
${N} .qp-hs{font-size:max(12px,var(--fmin,0px));color:var(--text3);letter-spacing:0;text-transform:none}
${N} .tbtn{text-transform:none;letter-spacing:0;border-radius:8px;font-size:max(13px,var(--fmin,0px))}
${D} #content .tbtn{min-height:28px;font-size:max(12px,var(--fmin,0px))!important}
${N} :is(.field-label,.stat-label,.qp-sl,.spell-stat-label,.attack-stat-label,.skill-ability,.ability-label,.cc-summary-label,.currency-sub,.currency-label,.resource-counter-label,.slot-level-label,.slot-level-count,.feat-source-legend-item,.qp-lvl-s,.qp-spsub,.feat-slot-badge,.feat-summary-pill,.attune-btn,.add-row-btn,.feat-choice-btn,.resource-recovery,.choice-label,.feat-slot-label,.feat-pill-source,.tt-l){text-transform:none;letter-spacing:0;font-size:max(12px,var(--fmin,0px));font-weight:500}
${N} #content [style*="text-transform:var(--caps,uppercase)"],${N} #content [style*="text-transform: var(--caps,uppercase)"]{text-transform:none!important;letter-spacing:0!important}
${N} :is(.sp-tag,.sp-school-abbr,.attack-type-badge,.mc-primary-label,.sp-level-badge){font-size:max(11px,var(--fmin,0px));letter-spacing:0}
${D} #content :is([style*="font-size:max(7px"],[style*="font-size:max(8px"],[style*="font-size:max(9px"],[style*="font-size:max(10px"],[style*="font-size: max(9px"],[style*="font-size: max(10px"]):not(.inv-row *){font-size:max(12px,var(--fmin,0px))!important}
${D} .inv-row :is([style*="font-size:max(7px"],[style*="font-size:max(8px"],[style*="font-size:max(9px"],[style*="font-size:max(10px"],[style*="font-size: max(9px"]){font-size:max(11px,var(--fmin,0px))!important}
${N} :is(.info-input,.choice-select,.field-select,.sheet-textarea,.spell-search-input,.spell-filter-sel){border-radius:8px;border-color:var(--border)}
${N} :is(.feat-unified-header,.sp-level-group-hdr,.qp-lvl){margin:22px 0 4px;padding:0 0 6px;background:none;border:none;border-bottom:1px solid var(--border);border-radius:0;font:600 max(15px,var(--fmin,0px))/1.3 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text-hi,var(--text))}
${N} .feat-unified-level{font:600 max(15px,var(--fmin,0px))/1.3 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text-hi,var(--text))}
${N} details.qp-prog > summary{font:600 max(14px,var(--fmin,0px)) var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text)}
${N} #page-features div[style*="font-size:max(9px"][style*="text-transform:var(--caps,uppercase)"]{letter-spacing:0!important}
${N} :is(.save-row,.skill-row){border:none;border-radius:6px;background:none;margin:0;padding:5px 6px}
${N} :is(.save-row,.skill-row):hover{background:var(--bg3)}
${N} :is(.save-row,.skill-row):has(.prof,.expert){color:var(--text-hi,var(--text))}
${N} :is(.save-row,.skill-row):has(.prof,.expert) :is(.save-name,.skill-name){font-weight:600}
${N} .ability-row{background:none;border-radius:0;border-bottom:1px solid var(--border);margin:0;padding:7px 2px}
${N} .ability-row:last-child{border-bottom:none}
${N} .ability-label{font-size:max(14px,var(--fmin,0px));font-weight:600;color:var(--text2)}
${N} .ability-mod{font-size:20px;font-variant-numeric:tabular-nums}
${N} :is(.skill-val,.save-val,.qs-val,.attack-stat,.resource-counter-val,.stat-badge){font-variant-numeric:tabular-nums}
${N} .resource-entry{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px;padding:8px 0}
${N} .resource-entry > :not(.resource-header):not(.resource-counter-row){grid-column:1 / -1}
${N} .resource-entry > .resource-header{margin:0;gap:6px;min-width:0;justify-content:flex-start;flex-wrap:wrap}
${N} .resource-entry > .resource-counter-row{margin:0}
${N} .resource-entry .resource-counter-label{display:none}
${N} .resource-recovery{border-radius:6px;padding:1px 6px;border-color:var(--border);color:var(--text3)}
${N} .resource-counter-val{font-size:20px;min-width:22px;text-align:center}
${N} .resource-counter-btn{border-radius:8px;width:30px;height:30px}
${N} .modal-box,${N} .modal{border-radius:12px}
${N} .modal-title{font:600 17px/1.3 var(--font-ui);letter-spacing:0;text-transform:none;color:var(--text-hi,var(--text))}
${N} .btn-primary{border-radius:8px;text-transform:none;letter-spacing:0;font-size:max(14px,var(--fmin,0px))}
${N} .slot-pip{border-radius:4px}
${N} :is(.btn-heal,.btn-damage){min-height:34px;border:1px solid var(--border);border-radius:8px;background:none;font:600 max(13px,var(--fmin,0px)) var(--font-ui);letter-spacing:0;text-transform:none}
${N} .btn-heal{color:var(--green)}${N} .btn-damage{color:var(--red)}${N} :is(.btn-heal,.btn-damage):hover{background:var(--bg3)}
${N} .tt-pointer{grid-column:1 / -1;border:1px solid var(--border);border-radius:8px}
/* ── main sheet ── */
${D} #ui-cols div:has(> [onclick="doShortRest()"]),${D} #ui-cols div:has(> [onclick="doDuskReset()"]){display:none!important}     /* rests are in the vitals bar */
${D} #ui-cols .ability-row{display:grid;grid-template-columns:44px 1fr auto}${D} #ui-cols .ability-mod{min-width:44px;text-align:right}
${D} #page-main.ui-on > .main-grid{display:none}
${D} #ui-setup{display:block;margin-bottom:14px;border:1px solid var(--border);border-radius:10px;background:var(--bg2)}
${D} #ui-setup:not([open]),${D} #ui-setup > summary{display:none}
${D} #ui-setup-in > .panel{border-radius:10px}
${D}.ui-idon #topbar{position:relative;height:62px;min-height:62px;z-index:6}${D}.ui-idon #char-summary{display:none}
${D}:not(.ui-idon) #ui-id{display:none}
${D} #ui-id{display:flex;align-items:center;gap:14px;flex:1 1 0;min-width:0;padding-left:114px;align-self:stretch;font-family:var(--font-ui)}
${D} .ui-id-p{position:absolute;left:20px;top:12px;width:98px;height:98px;box-sizing:border-box;padding:0;border-radius:12px;border:2px solid var(--accent);background:var(--bg3) center top/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:32px;color:var(--text3);cursor:pointer}
${D} .ui-id-n{display:flex;flex-direction:column;gap:2px;min-width:0;padding-top:8px;line-height:1.3}
${D} .ui-id-t,${D} .ui-id-f{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${D} .ui-id-t strong{font-size:20px;font-weight:600;color:var(--text-hi,var(--text));margin-right:12px}${D} .ui-id-c{font-size:max(15px,var(--fmin,0px));color:var(--text);margin-right:14px}${D} .ui-id-c b{font-weight:600}${D} .ui-id-c em{font-style:normal;font-weight:500;color:var(--accent);margin-left:7px}${D} .ui-id-c em.no{color:var(--text3);font-weight:400}
${D} .ui-id-f{font-size:max(13px,var(--fmin,0px));color:var(--text2)}${D} .ui-id-f span + span::before{content:'\\00b7';margin:0 7px;color:var(--text3)}
${D} .ui-id-b{display:flex;gap:6px;flex:none;padding-top:8px}${D} #topbar .ui-id-b .tbtn{border:1px solid var(--border2);border-radius:8px;min-height:32px;padding:4px 11px;color:var(--text);white-space:nowrap}${D} #topbar .ui-id-b .tbtn:hover,${D} #topbar .ui-id-b .tbtn[aria-expanded="true"]{border-color:var(--accent);color:var(--accent)}
${D}.ui-idon #ui-band{padding-left:134px}
${D}.ui-idon.ui-noband #ui-id{padding-left:60px}${D}.ui-noband .ui-id-p{width:44px;height:44px;top:9px;border-radius:9px;font-size:18px}${D}.ui-noband :is(.ui-id-n,.ui-id-b){padding-top:0}
@media (max-width:1600px){${D}.ui-idon #ui-id{padding-left:60px;gap:10px}${D} .ui-id-p{width:46px;height:46px;top:9px;border-radius:9px;font-size:18px}${D}.ui-idon #ui-band{padding-left:20px;padding-top:4px;column-gap:14px}${D} .ui-id-b .w{display:none}${D} #topbar .ui-id-b .tbtn{padding:4px 9px}
${D} .ui-id-t{white-space:normal;max-height:46px;line-height:1.25}${D} .ui-id-t strong{display:block;font-size:18px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${D} .ui-id-c{font-size:max(14px,var(--fmin,0px));margin-right:12px;white-space:nowrap}${D} .ui-id-f{display:none}${D} .ui-id-n{padding-top:6px}
${D}.ui-idon #topbar :is(#vault-lib-btn,.tbtn[onclick="openPartyOverview()"]){width:34px;min-width:34px;padding:0;overflow:hidden;font-size:0!important}${D}.ui-idon #topbar #vault-lib-btn::before{content:'\\1F4DA';font-size:max(15px,var(--fmin,0px))}${D}.ui-idon #topbar .tbtn[onclick="openPartyOverview()"]::before{content:'\\1F441';font-size:max(15px,var(--fmin,0px))}
#ui-band .u-b{padding:0 10px!important}}
@media (max-width:1000px){${D}.ui-idon #topbar{height:auto;flex-wrap:wrap;gap:0 10px;padding-bottom:4px}${D}.ui-idon #ui-id{flex-basis:100%;min-height:62px}${D}.ui-idon #cal-date-chip{margin-left:0!important}${D}.ui-idon #ui-id .ui-id-b{margin-left:auto}}
${D} #ui-setup-in > .panel{border:none;padding-top:4px;background:none}
${D} #ui-setup-in > .panel > .panel-title{display:none}
${D} #ui-setup-in > .panel{display:grid;grid-template-columns:168px repeat(2,minmax(0,1fr));gap:14px 20px;align-items:start;padding:16px!important}
${D} #ui-setup-in > .panel > *{margin:0!important;grid-column:2 / -1;min-width:0}
${D} #ui-setup-in > .panel > .panel-title + div{display:contents!important}
${D} #ui-setup-in > .panel > .panel-title + div > div:first-child{grid-column:1;grid-row:1 / span 5;width:168px!important;max-width:none!important}
${D} #ui-setup-in > .panel > .panel-title + div > div:last-child{grid-column:2 / -1;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 20px!important;align-items:end}
${D} #ui-setup-in :is(#ci-subrace-row,#ci-racial-spell-ability-row,#ci-creature-type-row,#ci-racial-resist-row,#ci-species-choices + div){grid-column:auto!important}
${D} #ui-setup-in .field-label{margin-bottom:4px}${D} #ui-setup-in > .panel > .field-label{margin-bottom:-8px!important}${D} #ui-setup-in > .panel > div:last-child{margin-top:-8px!important}${D} #ui-setup-in > .panel > #mc-class-rows{margin-bottom:-6px!important}${D} #ui-setup-in #ci-race-cell .field-label span{padding:0 6px!important}
${D} #ui-setup-in .mc-class-row{display:grid;grid-template-columns:minmax(0,1fr) auto 64px minmax(0,1fr) auto minmax(64px,auto) auto;gap:8px;align-items:center;margin:0 0 8px}
${D} #ui-setup-in .mc-class-row :is(select,input){width:100%!important;min-width:0;max-width:none;min-height:36px;font-size:max(14px,var(--fmin,0px));margin:0;box-sizing:border-box}${D} #ui-setup-in .mc-class-row .vt-pickbtn{min-height:36px;margin:0!important}
${D} #ui-cols{display:grid;grid-template-columns:250px minmax(0,1fr) 290px;gap:14px;align-items:start}
${D} #ui-cols[data-w="2"]{grid-template-columns:240px minmax(0,1fr)}
${D} #ui-cols[data-w="2"] > .ui-r{grid-column:1 / -1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
${D} #ui-cols[data-w="1"],${D} #ui-cols[data-w="1"] > .ui-r{grid-template-columns:minmax(0,1fr)}
${D} #ui-cols[data-w="1"] > .ui-r{display:flex}
${D} #ui-cols > div{display:flex;flex-direction:column;gap:14px;min-width:0}
${D} #ui-cols .panel{margin:0!important}
${D} #ui-cols .ui-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
${D} #ui-cols[data-w="1"] .ui-two{grid-template-columns:1fr}
${D} #ui-cols #ms-spellcasting-wrap{display:flex;flex-direction:column;gap:14px}
${D} #ui-cols #ms-spellcasting-wrap[style*="none"]{display:none}
${D} #ms-spell-slots-container{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:2px 18px}
${D} #ui-cols #saves-block,${D} #ui-cols #skills-block{display:block}
${D} #page-main.active.ui-on{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:10px}
${D} #page-main.ui-on > *{grid-column:1 / -1}
${D} #page-main.ui-on > #ui-setup{grid-column:1 / -1;grid-row:2}${D} #page-main.ui-on > #ui-cols{grid-row:3}
${D} #page-main.ui-on > #antimagic-banner-host:has(> [style*="flex-end"]){display:none}
/* ── other pages ── */
${D} .qp-top{display:none}                                       /* name and rests are at the top of every page */
${N} :is(.qp-abn,.qp-abv,.qp-kv dt,.qp-hs,.qp-table th,.qp-abt .qp-abn,.qp-abt .qp-abv){font-size:max(12px,var(--fmin,0px));letter-spacing:0;text-transform:none}
${N} .qp-table td[data-label]::before{font-size:max(12px,var(--fmin,0px));letter-spacing:0;text-transform:none}
${N} .qp-hs{font-weight:400}
${N} :is(.tt-badge,.tt-slots,.tt-hn){font-size:max(12px,var(--fmin,0px));letter-spacing:0;text-transform:none}
${N} #page-titan :is([style*="letter-spacing"],[class^="tt-"]){letter-spacing:0;text-transform:none}
${N} #page-spells .ui-leg{padding:6px 16px!important}
${N} #page-spells .ui-leg:not(.open) > div > span{display:none!important}
${N} #page-spells .ui-leg:not(.open) > div:nth-of-type(2){display:none!important}
${N} #page-spells .ui-legb{border:none;background:none;color:var(--text2);font:500 max(13px,var(--fmin,0px)) var(--font-ui);cursor:pointer;padding:6px 0;order:-1}
body:not(.ui-new) .ui-legb{display:none}
${D} #page-spells .spells-layout .panel-title .tbtn:is([onclick="doShortRest()"],[onclick="doLongRest()"]){display:none!important}
${D} #page-spells .sp-level-badge{white-space:nowrap}
${N} #page-spells .sp-known-row{grid-template-columns:16px 64px minmax(0,1fr) minmax(0,2fr) auto auto auto}
${N} .sp-level-badge{min-width:0;white-space:nowrap;text-align:left}
${N} :is(#sp-prep-label,#ms-sp-prep-label){display:block;text-transform:lowercase}${N} :is(#sp-prep-label,#ms-sp-prep-label)::first-letter{text-transform:var(--caps,uppercase)}
${N} .panel details > summary{letter-spacing:0!important}
${D} #ui-cols:not([data-w="3"]) .attack-row[title^="Click to view spell"]:has(> :nth-child(5)){grid-template-columns:minmax(0,1fr) auto auto auto!important}
${D} #ui-cols:not([data-w="3"]) .attack-row[title^="Click to view spell"]:has(> :nth-child(5)) > :nth-child(2){grid-column:1 / -1;order:9;padding:6px 0 0!important}
/* ── phones ── */
${N} .crc-vitals{display:grid;grid-template-columns:repeat(auto-fit,minmax(56px,1fr))}${N} .crc-vitals .crc-tile{min-width:0;box-sizing:border-box}
html.m-ui ${N} .crc-vitals .crc-v{font-size:18px;overflow-wrap:normal}
${N} :is(.crc-k,.crc-ab,.crc-svl,.crc-h,.crc-name,.crc-sub){letter-spacing:0;text-transform:none}
${N} :is(.crc-k,.crc-svl,.crc-ab){font-size:max(12px,var(--fmin,0px))}
${N} .crc-h{font:600 max(15px,var(--fmin,0px))/1.3 var(--font-ui);color:var(--text-hi,var(--text))}
html.m-ui ${N} .panel{padding:14px}
html.m-ui ${N} #m-top .m-hpl{white-space:nowrap}
html.m-ui ${N} #m-top .m-hpl .m-tmp{white-space:nowrap}
html.m-ui ${N} #page-features .panel table{display:block;max-width:100%;overflow-x:auto}
@media (prefers-reduced-motion:reduce){${N} *{transition:none!important}}
@media (max-width:1180px){${D} #app.visible > #page-tabs{width:64px;padding:12px 8px}${D} #page-tabs .page-tab{justify-content:center;padding:8px 0;font-size:0;gap:0;min-height:40px}${D} #page-tabs .page-tab.page-tab::before,${D} #page-tabs #tab-calendar::before{width:22px;height:22px}${D} #page-tabs .ui-ng{font-size:0;padding:0;height:1px;background:var(--border);margin:8px 6px}${D} #page-tabs .ui-ng[data-g="0"]{display:none}}
`;
  const st = document.createElement('style'); st.id = 'ui-new-css'; st.textContent = css; document.head.appendChild(st);

  // ── the vitals bar ──────────────────────────────────────
  const txt = id => ($(id)?.textContent || '').trim();
  let sig = '', queued = false;
  function band() {
    const b = $('ui-band'); if (!b) return; const c = currentChar;
    const pg = (document.querySelector('.page.active')?.id || '').slice(5);
    const tabs = $('page-tabs'), hidden = !c || (tabs && tabs.style.display === 'none') || ['dm', 'party-overview', 'worldmap', 'calendar'].includes(pg);
    document.body.classList.toggle('ui-noband', !!hidden);
    // empty menu groups lose their heading
    if (tabs) GROUPS.forEach(([, P], i) => { const h = tabs.querySelector(`.ui-ng[data-g="${i}"]`); if (h) h.classList.toggle('empty', !P.some(p => { const t = tabs.querySelector(`.page-tab[data-page="${p}"]`); return t && t.style.display !== 'none'; })); });
    if (hidden) return;
    const cur = parseInt(c.hp_current, 10) || 0, max = parseInt(c.hp_max, 10) || 0, tmp = parseInt(c.hp_temp, 10) || 0, pct = max ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
    const sp = (txt('disp-speed') || String(c.speed || '')).replace(/\s*ft\.?/gi, '').trim(), spn = (sp.match(/^\d+/) || [sp])[0];
    let dc = '', atk = ''; const cast = $('ms-spellcasting-wrap'); if (cast && cast.style.display !== 'none') { dc = txt('ms-sp-dc'); atk = txt('ms-sp-atk'); }
    const conds = Array.isArray(c.conditions) ? c.conditions : [], exh = parseInt(c.exhaustion, 10) || 0, conc = txt('conc-spell-name'), ds = c.death_saves || {};
    const F = window.shpVitals ? shpVitals() : null; if (F && F.noCast) dc = atk = '';      // in a form taken with a spell: its numbers
    const s = JSON.stringify([c.id, F, cur, max, tmp, txt('disp-ac'), txt('disp-init'), sp, txt('qs-prof'), txt('qs-pp'), dc, atk, conds, exh, conc, ds, isAntimagicActive()]);
    if ((s === sig && b.firstChild) || b.querySelector('.u-menu')) return; sig = s;       // an open rest menu is left alone until it closes
    const keep = $('ui-amt')?.value || '', foc = document.activeElement?.id === 'ui-amt';
    const stat = (v, l, extra = '', click = '') => v ? `<${click ? 'button type="button"' : 'div'} class="u-s ${extra}"${click ? ` onclick="${click}"` : ''}><span class="m-sv">${esc(v)}</span><small>${l}</small></${click ? 'button' : 'div'}>` : '';
    b.innerHTML = `<div class="u-hp"><div class="u-hpv" role="group" aria-label="Hit points ${cur} of ${max}${tmp ? ', ' + tmp + ' temporary' : ''}"><div class="u-hpn"><b>${cur}</b><span>/ ${max} HP</span>${tmp ? `<span class="t">+${tmp} temp</span>` : ''}</div><div class="u-bar"><i style="width:${pct}%;--c:${pct > 50 ? 'var(--green)' : pct > 25 ? 'var(--amber)' : 'var(--red)'}"></i></div></div>
      <div class="u-amt"><input id="ui-amt" type="number" min="0" inputmode="numeric" placeholder="0" aria-label="Hit points to change" value="${esc(keep)}"/><button type="button" class="d" onclick="uiHP('damage')">Damage</button><button type="button" class="h" onclick="uiHP('heal')">Heal</button><button type="button" onclick="uiHP('temp')">Temp</button></div></div>
      <div class="u-st">${F ? stat(F.ac, 'AC') : stat(txt('disp-ac'), 'AC', '', "openModal('ac-modal')")}${stat(F ? F.init : txt('disp-init'), 'Initiative', 'm-init')}${stat(F ? F.speed : spn, 'Speed')}${stat(txt('qs-prof'), 'Proficiency')}${stat(F ? F.pp : txt('qs-pp'), 'Passive Perc.')}${dc && dc !== '-' ? stat(dc, 'Spell DC') : ''}${atk && atk !== '-' ? stat(atk, 'Spell attack') : ''}</div>
      <div class="u-end">${F ? `<button type="button" class="u-b on" onclick="switchPage('forms')">Form: ${esc(F.name)}</button>` : ''}${cur <= 0 && max > 0 ? `<button type="button" class="u-b bad" onclick="uiGo('ds-success')">Death saves ${ds.successes || 0} / ${ds.failures || 0}</button>` : ''}${conc && conc !== 'Clear' && conc !== '-' ? `<button type="button" class="u-b on" onclick="uiGo('conc-spell-name')">Concentrating: ${esc(conc)}</button>` : ''}
      ${isAntimagicActive() ? '' : `<button type="button" class="u-b" onclick="toggleAntimagicField()" title="Simulate this character's magic items not working for a while">Antimagic</button>`}<button type="button" class="u-b${conds.length || exh ? ' on' : ''}" onclick="uiGo('conditions-grid')">${conds.length || exh ? esc(conds.concat(exh ? ['Exhaustion ' + exh] : []).join(', ')) : 'Conditions'}</button>
      <div class="u-rest"><button type="button" class="u-b" aria-haspopup="true" aria-expanded="false" id="ui-rest" onclick="uiRest(event)">Rest</button></div></div>`;
    b.querySelector('#ui-amt').addEventListener('keydown', e => { if (e.key === 'Enter') uiHP('damage'); });
    if (foc) $('ui-amt').focus();
  }
  function refresh() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (!on()) return; try { band(); setupLine(); } catch (e) { console.warn('[new look]', e); } }); }
  window.shpHead = () => { sig = ''; refresh(); };
  window.uiHP = function (kind) {
    const c = currentChar, n = parseInt($('ui-amt')?.value, 10) || 0; if (!c || n <= 0 || window._previewMode) { $('ui-amt')?.focus(); return; }
    if (kind === 'temp') { c.hp_temp = Math.max(parseInt(c.hp_temp, 10) || 0, n); const t = $('hp-temp'); if (t) t.value = c.hp_temp; debouncedSave(); }
    else { _hpDeltaTarget = null; _hpDeltaMode = kind; $('hp-delta-amount').value = n; confirmHPDelta(); }     // the sheet's own damage and healing
    $('ui-amt').value = ''; if (window._qpOpen?.()) try { renderQuickPlay(); } catch (e) {}
    refresh();
  };
  window.uiEdit = function () {
    const d = $('ui-setup'), here = !!document.querySelector('#page-main.active'); if (!d) return; if (!here) switchPage('main');
    d.open = here ? !d.open : true; if (d.open) { const C = $('content'); if (C) C.scrollTop = 0; } refresh();
  };
  window.uiGo = function (id) {
    const e = $(id); if (!e) return; if (!document.querySelector('#page-main.active')) switchPage('main');
    const x = $('cond-profs-expanded'); if (id === 'conditions-grid' && x && x.style.display === 'none') toggleProfPanelExpanded('cond');
    setTimeout(() => { const p = e.closest('.panel') || e; const C = $('content'), r = p.getBoundingClientRect(), k = C.getBoundingClientRect(); C.scrollTop += r.top - k.top - 16; }, 40);
  };
  window.uiRest = function (ev) {
    ev.stopPropagation(); const w = ev.currentTarget.parentElement, old = w.querySelector('.u-menu'); if (old) { old.remove(); $('ui-rest').setAttribute('aria-expanded', 'false'); return; }
    w.insertAdjacentHTML('beforeend', `<div class="u-menu" role="menu"><button role="menuitem" onclick="doShortRest()">Short Rest<span>Brings back Short Rest uses. Spend Hit Dice after.</span></button><button role="menuitem" onclick="doLongRest()">Long Rest<span>HP to full, and everything a Long Rest brings back.</span></button><button role="menuitem" onclick="doDuskReset()">Dusk<span>Things that recharge at dusk.</span></button><button role="menuitem" onclick="doDawnReset()">Dawn<span>Things that recharge at dawn.</span></button></div>`);
    $('ui-rest').setAttribute('aria-expanded', 'true');
  };
  const shut = () => { document.querySelectorAll('#ui-band .u-menu').forEach(m => m.remove()); $('ui-rest')?.setAttribute('aria-expanded', 'false'); refresh(); };
  document.addEventListener('click', shut); document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });

  // ── the main sheet's panels, moved into the new order (and back) ──
  const parked = [];
  const park = (el, to) => { if (!el || !to) return; const m = document.createComment('ui'); el.replaceWith(m); to.appendChild(el); parked.push([el, m]); };
  const panelOf = id => { const e = $(id); return e ? e.closest('.panel') : null; };
  function arrange() {
    const page = $('page-main'); if (!page || page.classList.contains('ui-on')) return;
    if (!$('ui-cols')) page.insertAdjacentHTML('beforeend', `<details id="ui-setup"><summary>Character details</summary><div id="ui-setup-in"></div></details><div id="ui-cols"><div class="ui-l"></div><div class="ui-m"></div><div class="ui-r"></div></div>`);
    const C = $('ui-cols'), L = C.querySelector('.ui-l'), M = C.querySelector('.ui-m'), R = C.querySelector('.ui-r');
    let two = C.querySelector('.ui-two'); if (!two) { two = document.createElement('div'); two.className = 'ui-two'; }
    park(panelOf('ci-name'), $('ui-setup-in'));
    ['ability-block', 'saves-block', 'skills-block'].forEach(i => park(panelOf(i), L));
    ['active-effects-strip', 'attacks-panel-body'].forEach(i => park(panelOf(i), M)); park($('ui-turn'), M); park($('ms-spellcasting-wrap'), M);
    park(panelOf('conditions-grid'), M); M.appendChild(two); park(panelOf('hp-max'), two); park(panelOf('disp-ac'), two);
    ['class-choices-body', 'ci-features'].forEach(i => park(panelOf(i), M));
    ['resource-tracker-body', 'stored-rolls-body', 'exh-pips', 'boons-curses-list', 'tool-profs-block', 'lang-profs-block', 'qs-prof', 'dc-calc-result', 'cont-pips', 'drunk-pips'].forEach(i => park(panelOf(i), R));
    // anything a later step added to the old columns comes along, so nothing can go missing
    page.querySelectorAll('.main-left > *, .main-mid > *, .main-right > *').forEach(e => { if (e.classList.contains('modal-overlay') || !e.classList.contains('panel') && !e.querySelector('.panel')) return; if (e.querySelector('.panel') || e.classList.contains('panel')) park(e, e.closest('.main-mid') ? M : R); });
    page.classList.add('ui-on'); measure();
    $('ui-setup').ontoggle = () => setupLine();
  }
  function restore() { const page = $('page-main'); if (!page || !page.classList.contains('ui-on')) return; while (parked.length) { const [el, m] = parked.pop(); m.replaceWith(el); } page.classList.remove('ui-on'); }
  window.uiRestorePanels = restore;
  let setupFor = null;
  function setupLine() {
    const d = $('ui-setup'), c = currentChar; if (!d || !c) { document.body.classList.remove('ui-idon'); return; }
    if (setupFor !== c.id) { setupFor = c.id; d.open = !(c.class && c.race); }       // open for a new character, folded once species and class are chosen
    const E = v => String(v ?? '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
    const rc = SRD_RACES[c.race], race = c.race ? (rc?.name || c.race) : '', ss = $('ci-subrace'), sub = c.subrace && rc?.subraces ? (ss && ss.value === c.subrace && ss.selectedOptions[0]?.textContent.trim()) || c.subrace : '';
    const cls = getAllClasses().filter(e => e.class).map(e => { const n = (e.levels || []).length; return `<span class="ui-id-c"><b>${E(SRD_CLASSES[String(e.class).toLowerCase()]?.name || e.class)} ${n}</b>${e.subclass ? `<em>${E(e.subclass)}</em>` : n >= 3 ? '<em class="no">No subclass yet</em>' : ''}</span>`; }).join('') || '<span class="ui-id-c"><em class="no">No class yet</em></span>';
    const bg = c.background === 'custom' ? c.customBackground?.name : (typeof SRD_BACKGROUNDS !== 'undefined' && SRD_BACKGROUNDS[c.background]?.name) || c.customBackground?.name || c.background, sz = typeof getBaseCreatureSizeFor === 'function' ? getBaseCreatureSizeFor(c) : c.sizeOverride || '', kind = $('ci-creature-type')?.textContent.trim() || '';
    const facts = [['Species', race || 'No species yet'], [rc?.subraces ? 'Lineage' : '', sub], ['Background', bg && bg === bg.toLowerCase() ? bg.replace(/_/g, ' ').replace(/(^|[\s-])[a-z]/g, x => x.toUpperCase()) : bg], ['Size and type', [sz, kind].filter(Boolean).join(' ')], ['Alignment', c.alignment]].filter(f => f[0] && f[1]);
    const url = tokenSrc(c), ed = d.open && !!document.querySelector('#page-main.active'), plain = h => h.replace(/<\/(b|em|span)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const t = `<button type="button" class="ui-id-p${url && window.TokenEditor && TokenEditor.baked(c) ? ' tk-own' : ''}" onclick="uiEdit()" aria-label="Edit character details" title="Edit character details"${url ? ` style="background-image:url('${E(url.replace(/[\\\n]/g, '').replace(/'/g, '%27'))}')"` : ''}>${url ? '' : '\u2694'}</button><div class="ui-id-n"><div class="ui-id-t" title="${plain(cls)}"><strong>${E(c.charName || 'No name yet')}</strong>${cls}</div><div class="ui-id-f" title="${E(facts.map(f => f[0] + ': ' + f[1]).join('\n'))}">${facts.map(f => `<span>${E(f[1])}</span>`).join('')}</div></div>${window._previewMode ? '' : `<div class="ui-id-b"><button type="button" class="tbtn" onclick="uiEdit()" aria-expanded="${ed}">${ed ? 'Done' : 'Edit'}</button><button type="button" class="tbtn" onclick="openLevelPlanModal()" title="What each level gives you, and what you'll take next">Level Plan</button></div>`}`;
    const top = $('topbar'); let l = $('ui-id'); if (!l) { l = document.createElement('div'); l.id = 'ui-id'; top.insertBefore(l, $('cal-date-chip') || top.querySelector('.topbar-right')); } if (l._h !== t) l.innerHTML = l._h = t; document.body.classList.add('ui-idon');
  }
  function measure() { const C = $('ui-cols'), h = $('content'); if (!C || !h) return; const w = h.clientWidth - 40; C.dataset.w = w >= 1020 ? 3 : w >= 640 ? 2 : 1; }

  window.uiApply = function () {
    const app = $('app'), tabs = $('page-tabs'); if (!app || !tabs) return;
    if (!$('ui-band')) { const b = document.createElement('div'); b.id = 'ui-band'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Vitals'); app.insertBefore(b, $('preview-banner')); }
    if (!tabs.querySelector('.ui-ng')) GROUPS.forEach(([g], i) => { const h = document.createElement('div'); h.className = 'ui-ng'; h.dataset.g = i; h.textContent = g; tabs.appendChild(h); });
    const lg = document.querySelector('#page-spells > .panel'); if (lg && !lg.querySelector('.ui-legb') && /Legend/.test(lg.textContent)) { lg.classList.add('ui-leg');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ui-legb'; b.setAttribute('aria-expanded', 'false'); b.textContent = 'What the symbols mean \u25B8';
      b.onclick = () => { const o = lg.classList.toggle('open'); b.setAttribute('aria-expanded', o); b.textContent = 'What the symbols mean ' + (o ? '\u25BE' : '\u25B8'); }; lg.firstElementChild.prepend(b); }
    tabs.querySelectorAll('.page-tab').forEach(t => { t.title = t.dataset.full || t.textContent.trim(); });
    const ph = phone(), pages = v => { if (window.uiPhonePages) uiPhonePages(v); };
    if (!ph) pages(false);                       // the phone pages give the panels back first
    if (on()) { arrange(); sig = ''; refresh(); } else { restore(); document.body.classList.remove('ui-noband', 'ui-idon'); if (ph) pages(true); }
  };
  // keep the bar in step with the sheet
  ['debouncedSave', 'autoSave', 'renderConditions', 'renderExhaustion', 'recalcAll', 'updateCharSummary', 'switchPage', 'enterApp', 'handleRemoteCharUpdate', 'applyAtlasChange', 'renderDeathSaves', 'updateWildShapeTabVisibility'].forEach(fn => {
    const o = window[fn]; if (typeof o !== 'function') return; window[fn] = function () { const r = o.apply(this, arguments); refresh(); return r; };
  });
  document.addEventListener('change', refresh, true); document.addEventListener('click', () => setTimeout(refresh, 0), true);
  if (window.ResizeObserver && $('content')) new ResizeObserver(measure).observe($('content'));
  new MutationObserver(() => applySheetLook()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });     // phone layout switched on or off
  applySheetLook();
})();
