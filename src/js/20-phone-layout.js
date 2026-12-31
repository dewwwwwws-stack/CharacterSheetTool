// ═══════════════════════════════════════════════════════════════════════
// PHONE LAYOUT
// On a narrow screen (700px or less) the sheet switches to a phone layout:
// a fixed bar at the top with HP, AC, Initiative and Speed, five tabs along
// the bottom (Play, Spells, Bag, Character, More) and every pop-up shown as
// a sheet that slides up from the bottom and scrolls on its own.
// It is a second layout over the same sheet: the same character, the same
// saving and syncing, the same rules code. Nothing here changes what is
// saved. Tabs not yet redesigned for phones open from More as full pages.
//   Play     - Quick Play, laid out as short rows that open a sheet, with
//              what's out with you (familiar, summons, Wild Shape) on top
//   Spells   - the castable spells by level, slots on top; the full Spells
//              tab is one tap away for preparing and learning
//   Bag      - coin, attuned items, weapons, armour, magic items and gear;
//              the full Inventory tab is one tap away for editing
//   Character- ability scores, saves, skills, feats and details; the full
//              main sheet is one tap away for editing
//   Parties  - each party as short cards; the full overview one tap away
//   DM panel - the Party tab as short cards that open an HP pad, death
//              saves, conditions and exhaustion; the full cards one tap away
//   - Anyone can switch back: More > Full sheet layout (remembered per device).
//   - To turn it off for everyone: set PHONE_LAYOUT_DEFAULT to 'full'.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const PHONE_LAYOUT_DEFAULT = 'auto';   // 'auto' (phones get it) or 'full' (nobody does unless they switch it on)
  const PHONE_MAX_W = 700;
  // Layout is a per-sheet setting (sheetPref('layout')): 'auto' - phone layout on a
  // phone-sized screen, full sheet otherwise - or 'phone' - phone layout everywhere.
  // A phone can show the full sheet for the rest of the visit (tempFull), never saved.
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  let tempFull = false;
  // a phone turned sideways is still a phone: wide but very short, with a finger rather than a mouse
  const small = () => window.innerWidth <= PHONE_MAX_W || (window.innerHeight <= 500 && window.innerWidth <= 960 && Math.min(screen.width, screen.height) <= 500 && !!window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const pref = () => { const v = typeof sheetPref === 'function' ? sheetPref('layout') : null; return v === 'phone' ? 'phone' : PHONE_LAYOUT_DEFAULT; };
  const wantPhone = () => small() ? !tempFull : pref() === 'phone';
  const isOn = () => root.classList.contains('m-ui');
  const nu = () => document.body.classList.contains('ui-new');     // the New look (styles in step 96); the older sheet styles keep the older phone pages
  window.isPhoneLayout = isOn;
  const isIOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // pages that have a place in the bottom bar; everything else is reached from More
  const PAGE_TAB = { quickplay: 'play', 'm-play': 'play', 'm-spells': 'spells', 'm-bag': 'bag', 'm-char': 'char', 'm-more': 'more', 'm-allies': 'allies' };
  // full pages opened from a tab: which tab they belong to, and what the back bar says
  const SUB_PARENT = { features: 'm-char', feats: 'm-char', background: 'm-char', main: 'm-char', spells: 'm-spells', inventory: 'm-bag', companion: 'm-allies', summon: 'm-allies', horde: 'm-allies', wildshape: 'm-allies', titan: 'm-allies', forms: 'm-allies' };
  const PARENT_NAME = { 'm-char': 'Character', 'm-spells': 'Spells', 'm-bag': 'Bag', quickplay: 'Play', 'm-more': 'More', 'm-allies': 'Summons' };
  const SUB_TITLES = { features: 'Features', tables: 'Tables', background: 'Background', feats: 'Feats', companion: 'Companion', summon: 'Summons',
    wildshape: 'Wild Shape', forms: 'Forms', 'party-overview': 'Parties', dm: 'DM panel', spells: 'All spells', inventory: 'Inventory', main: 'Full sheet' };

  const ICON = {
    play: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    spells: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    bag: '<path d="M6 9a6 6 0 0 1 12 0v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7M9 14h6"/>',
    char: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    more: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    party: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.7.8 2.9 2.6 3.5 5.2"/>',
    dm: '<path d="M12 3 3 7.5v9L12 21l9-4.5v-9z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    allies: '<circle cx="5.5" cy="10.5" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="18.5" cy="10.5" r="2"/><path d="M8 17.5c0-3 1.8-5.5 4-5.5s4 2.5 4 5.5c0 1.7-1.6 2.5-4 2.5s-4-.8-4-2.5z"/>',
  };
  const svg = (k, size = 22, w = 1.8) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

  // ── styles ──────────────────────────────────────────────────────────
  const css = document.createElement('style');
  css.id = 'phone-layout-css';
  css.textContent = `
#m-top, #m-nav, #m-subhead, #m-backdrop { display: none; }
@keyframes mUp { from { transform: translateY(100%); } to { transform: none; } }
html.m-ui, html.m-ui body { height: 100%; overflow: hidden; overscroll-behavior: none; }
html.m-ui #topbar, html.m-ui #page-tabs, html.m-ui #fab-save { display: none !important; }
html.m-ui #content { padding: 12px 12px 28px; overflow-x: hidden; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
html.m-ui #content::-webkit-scrollbar { display: none; }
html.m-ui.m-modal-open #content { overflow: hidden; }
html.m-ui .page { max-width: 100%; }
html.m-ui #preview-banner { flex-wrap: wrap; padding: 8px 12px; }
/* Play (Quick Play): the top bar already shows who, HP and AC, and rests are under its moon button */
html.m-ui #qp-body .qp-top, html.m-ui #qp-body .qp-bar, html.m-ui #qp-c-hit-points { display: none !important; }
/* spell pop-up: the spell first, its glyph and drawing options after */
html.m-ui #spell-detail-glyph-col { order: 2; flex-basis: 100% !important; }
html.m-ui #spell-detail-glyph svg, html.m-ui #spell-detail-glyph canvas { max-width: 100%; height: auto; }

/* top bar */
html.m-ui #m-top { display: flex; flex: none; flex-direction: column; gap: 8px; padding: calc(10px + env(safe-area-inset-top)) 12px 10px; background: var(--bg2); border-bottom: 1px solid var(--border); font-family: var(--font-ui); }
#m-top button, #m-nav button, #m-subhead button, #page-m-more button, #page-m-spells button, #page-m-bag button, #m-play-head button, #page-m-allies button, .m-sheet-ui button { font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0; cursor: pointer; text-align: left; -webkit-tap-highlight-color: transparent; }
#m-top .m-r1 { display: flex; align-items: center; gap: 10px; min-height: 44px; }
#m-top .m-who { flex: 1; min-width: 0; }
#m-top .m-name { font-family: var(--font-title, var(--font-ui)); font-size: 19px; font-weight: 600; color: var(--text-hi); line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#m-top .m-cls { font-size: max(13px,var(--fmin,0px)); color: var(--text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#m-top .m-ib { flex: none; width: 44px; height: 44px; border-radius: 12px !important; border: 1px solid var(--border) !important; display: flex; align-items: center; justify-content: center; color: var(--text2) !important; position: relative; }
#m-top .m-badge { position: absolute; top: -5px; right: -5px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--red); color: #fff; font-size: max(12px,var(--fmin,0px)); font-weight: 600; display: flex; align-items: center; justify-content: center; }
#m-top .m-sync { flex: none; width: 10px; height: 10px; border-radius: 50%; background: transparent; }
#m-top .m-sync.syncing { background: var(--amber, #a8843a); }
#m-top .m-sync.error, #m-top .m-sync.err, #m-top .m-sync.offline { background: var(--red); }
#m-top .m-r2 { display: flex; gap: 8px; }
/* the dice roller lives in the header on a phone, so its round button never covers the page */
body.dr-off #m-top .m-dice { display: none !important; }
html.m-ui.m-dicetop body.dr-on #dr-fab { display: none !important; }
@media (max-width: 359px) { #m-top .m-r1 { gap: 6px; } #m-top .m-ib { width: 40px; height: 40px; } #m-top .m-r2 { gap: 6px; } #m-top .m-st { width: 50px; } #m-top .m-hp { padding: 7px 10px !important; } #m-top .m-hpl { white-space: nowrap; gap: 4px; } #m-top .m-hpv { font-size: 20px; } #m-top .m-hpm { font-size: max(13px,var(--fmin,0px)); } #m-top .m-tmp { font-size: max(11px,var(--fmin,0px)); } }
#m-top .m-hp { flex: 1; min-width: 0; height: 56px; border-radius: 12px !important; background: var(--bg3) !important; border: 1px solid var(--border2, var(--border)) !important; padding: 7px 12px !important; display: flex; flex-direction: column; justify-content: space-between; }
#m-top .m-hpl { display: flex; align-items: baseline; gap: 6px; }
#m-top .m-k { font-size: max(11px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); color: var(--text2); font-weight: 600; text-transform: var(--caps,uppercase); }
#m-top .m-hpv { font-size: 23px; font-weight: 700; color: var(--text-hi); line-height: 1; }
#m-top .m-hpm { font-size: max(14px,var(--fmin,0px)); color: var(--text2); }
#m-top .m-tmp { margin-left: auto; font-size: max(13px,var(--fmin,0px)); color: var(--accent); font-weight: 600; }
#m-top .m-bar, .m-sheet-ui .m-bar { display: block; height: 6px; border-radius: 3px; background: var(--bg); overflow: hidden; }
#m-top .m-bar > span, .m-sheet-ui .m-bar > span { display: block; height: 100%; border-radius: inherit; transition: width .25s; }
#m-top .m-st { flex: none; width: 56px; height: 56px; border-radius: 12px; border: 1px solid var(--border); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
#m-top .m-sv { font-size: 19px; font-weight: 700; color: var(--text-hi); line-height: 1; white-space: nowrap; max-width: 52px; overflow: hidden; text-overflow: ellipsis; }
#m-top .m-st { overflow: hidden; }
#m-top .m-ssub { font-size: max(9.5px,var(--fmin,0px)); font-weight: 600; color: var(--amber); line-height: 1; white-space: nowrap; max-width: 52px; overflow: hidden; text-overflow: ellipsis; }
#m-top .m-st:has(.m-ssub) { gap: 1px; }
#m-top .m-chips { display: flex; flex-wrap: wrap; gap: 6px; }
#m-top .m-chip { min-height: 32px; padding: 4px 12px !important; border-radius: 16px !important; font-size: max(13px,var(--fmin,0px)); font-weight: 600; background: var(--red-bg, var(--bg3)) !important; color: var(--text-hi) !important; border: 1px solid var(--red) !important; }
#m-top .m-chip.soft { border-color: var(--border2, var(--border)) !important; background: var(--bg3) !important; }

/* bottom bar */
html.m-ui #m-nav { display: grid; flex: none; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); background: var(--bg2); border-top: 1px solid var(--border); padding: 4px 4px calc(6px + env(safe-area-inset-bottom)); font-family: var(--font-ui); }
#m-nav button { height: 56px; display: flex; flex-direction: column; align-items: center !important; justify-content: center; gap: 2px; font-size: max(12px,var(--fmin,0px)); font-weight: 500; color: var(--text2) !important; text-align: center !important; }
#m-nav button .m-pill { width: 52px; height: 28px; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
#m-nav button.on { color: var(--accent) !important; font-weight: 600; }
#m-nav button.on .m-pill { background: var(--accent-bg, var(--bg3)); }

/* back bar on pages opened from More */
html.m-ui #m-subhead.on { display: flex; position: sticky; top: -12px; z-index: 20; margin: -12px -12px 12px; padding: 4px 12px 4px 4px; align-items: center; gap: 4px; background: var(--bg); border-bottom: 1px solid var(--border); font-family: var(--font-ui); }
#m-subhead button { min-height: 44px; padding: 0 10px 0 6px !important; display: flex; align-items: center; gap: 2px; color: var(--accent) !important; font-size: max(15px,var(--fmin,0px)); font-weight: 600; }
#m-subhead .m-st-t { font-size: max(15px,var(--fmin,0px)); font-weight: 600; color: var(--text-hi); }

/* More */
#page-m-more { font-family: var(--font-ui); }
#page-m-more .m-sec { margin: 0 0 20px; }
#page-m-more .m-sec h2 { margin: 0 4px 8px; font-size: max(13px,var(--fmin,0px)); letter-spacing: calc(.1em*var(--track,1)); text-transform: var(--caps,uppercase); color: var(--accent); font-weight: 600; }
#page-m-more .m-list { border-radius: 14px; background: var(--bg2); border: 1px solid var(--border); overflow: hidden; }
#page-m-more .m-row { width: 100%; min-height: 56px; padding: 10px 14px !important; display: flex; align-items: center; gap: 12px; border-top: 1px solid var(--border) !important; color: var(--text-hi) !important; }
#page-m-more .m-row:first-child { border-top: 0 !important; }
#page-m-more .m-row .m-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: max(15px,var(--fmin,0px)); font-weight: 500; }
#page-m-more .m-row .m-s { font-size: max(13px,var(--fmin,0px)); color: var(--text2); font-weight: 400; }
#page-m-more .m-row svg { flex: none; color: var(--text3); }
#page-m-more .m-row.danger { color: var(--red) !important; }

/* pop-ups as bottom sheets */
html.m-ui .modal-overlay, html.m-ui .m-js-ov { align-items: center !important; justify-content: flex-end !important; flex-direction: column !important; padding: calc(env(safe-area-inset-top) + 20px) 0 0 !important; gap: 8px !important; }
html.m-ui .m-sheet-box { width: 100% !important; max-width: none !important; min-width: 0 !important; margin: 0 !important; flex: 0 1 auto !important; min-height: 0 !important; height: auto !important;
  max-height: calc(100dvh / var(--zoom, 1) - 20px - env(safe-area-inset-top)) !important; overflow-y: auto !important; overflow-x: hidden !important; overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch; border-radius: 18px 18px 0 0 !important; border-bottom: 0 !important; padding: 0 16px calc(20px + env(safe-area-inset-bottom)) !important; animation: mUp .22s cubic-bezier(.2,.8,.2,1); box-sizing: border-box !important; }
html.m-ui .m-sheet-box .m-grab { position: sticky; top: 0; z-index: 6; display: flex; justify-content: center; margin: 0 -16px; padding: 8px 0 8px; background: inherit; touch-action: none; cursor: grab; }
html.m-ui .m-sheet-box .m-grab > span { width: 40px; height: 5px; border-radius: 3px; background: var(--border2, var(--border)); }
html.m-ui .m-sheet-box .m-sticky-head { position: sticky; top: 21px; z-index: 5; background: inherit; margin-left: -16px; margin-right: -16px; padding-left: 16px; padding-right: 16px; padding-bottom: 8px; touch-action: none; }
html.m-ui .m-sheet-box .modal-close { min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; font-size: 18px; }
html.m-ui .m-sheet-box select, html.m-ui .m-sheet-box textarea, html.m-ui .m-sheet-box input:not([type=checkbox]):not([type=radio]) { max-width: 100% !important; min-width: 0 !important; box-sizing: border-box; }
html.m-ui .m-sheet-box .m-unscroll { max-height: none !important; min-height: 0 !important; height: auto !important; flex: none !important; overflow-y: visible !important; }
/* a window with one long list: heading, search and buttons stay where they are and only the list scrolls */
html.m-ui .m-sheet-box { position: relative; }
html.m-ui .m-sheet-box.m-pick { display: flex !important; flex-direction: column !important; overflow: hidden !important; padding-bottom: calc(12px + env(safe-area-inset-bottom)) !important; }
html.m-ui .m-sheet-box.m-pick.m-tall { height: calc(100dvh / var(--zoom, 1) - 20px - env(safe-area-inset-top)) !important; }
html.m-ui .m-sheet-box.m-pick > * { flex-shrink: 0; }
html.m-ui .m-sheet-box.m-pick > .m-pickscroll { flex: 1 1 auto !important; min-height: 0 !important; max-height: none !important; overflow-y: auto !important; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
/* a long window: its Save row stays at the bottom edge */
html.m-ui .m-sheet-box .m-sticky-foot { position: sticky; bottom: calc(-20px - env(safe-area-inset-bottom)); z-index: 5; background: var(--m-foot, var(--bg2)); padding-top: 10px !important; padding-bottom: calc(12px + env(safe-area-inset-bottom)) !important; margin-bottom: calc(-20px - env(safe-area-inset-bottom)) !important; box-shadow: 0 -8px 10px -6px var(--m-foot, var(--bg2)); }
html.m-ui .m-sheet-box button.m-sticky-foot { bottom: -8px; padding: 12px !important; margin-bottom: 0 !important; background: var(--accent); box-shadow: 0 0 0 10px var(--m-foot, var(--bg2)), 0 26px 0 10px var(--m-foot, var(--bg2)); }
/* window headings: one tidy row */
html.m-ui .m-sheet-box > .modal-title, html.m-ui .m-sheet-box > .modal-header { min-height: 44px; margin-bottom: 14px !important; padding-top: 0 !important; padding-bottom: 6px !important; }
html.m-ui .m-sheet-box > .modal-header { border-bottom: 1px solid var(--border); }
html.m-ui .m-sheet-box .modal-header .modal-title { border: 0 !important; margin: 0 !important; padding: 0 !important; }
html.m-ui .m-sheet-box .m-sticky-head button, html.m-ui .m-sheet-box > div:nth-child(2) > button.tbtn { white-space: nowrap; flex: none; }
html.m-ui .m-sheet-box .modal-header button, html.m-ui .m-sheet-box .m-sticky-foot button { white-space: nowrap; }
/* fields and buttons big enough for a thumb; 16px text stops iPhones zooming in on a field */
html.m-ui:not(#_):not(#_) input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]), html.m-ui:not(#_):not(#_) select, html.m-ui:not(#_):not(#_) textarea { font-size: 16px !important; }
html.m-ui input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]), html.m-ui select { min-height: 38px; }
html.m-ui input[type=checkbox], html.m-ui input[type=radio] { min-width: 20px; min-height: 20px; }
html.m-ui :is(#content, .m-sheet-box) .spell-search-input { flex: 1 1 150px !important; min-width: 130px !important; }
html.m-ui :is(#content, .m-sheet-box) .spell-filter-sel { width: auto !important; flex: 0 1 auto; }
html.m-ui :is(#content, .m-sheet-box) :is(.tbtn, .btn-sm, .sp-add-btn, .attune-btn, .active-effect-btn, .feat-choice-btn, .add-row-btn, .ui-legb) { min-height: 36px; font-size: max(12px, 1em, var(--fmin,0px)) !important; }
html.m-ui :is(#content, .m-sheet-box) :is(.tbtn, .sp-del-btn, .sp-spellbook-row > button) { min-width: 36px; }
html.m-ui .sp-spellbook-row > button, html.m-ui .sp-del-btn { min-height: 36px; }
html.m-ui body .choice-pill { min-height: 38px; padding: 6px 13px !important; border-radius: 19px !important; font-size: max(13px,var(--fmin,0px)) !important; display: inline-flex; align-items: center; }
html.m-ui .sg-arrow { height: 40px !important; min-width: 40px; }
html.m-ui summary { min-height: 40px; padding-top: 8px; padding-bottom: 8px; box-sizing: border-box; }
html.m-ui #sp-text-mode .opt { padding: 7px 12px !important; }
html.m-ui .sp-level-group-hdr { min-height: 36px; }
html.m-ui .m-sheet-box #sbs-levels-container details { padding-top: 2px !important; padding-bottom: 2px !important; }
html.m-ui .m-sheet-box label:has(> input[type=checkbox]) { min-height: 32px; font-size: max(13px,var(--fmin,0px)) !important; }
html.m-ui #resist-edit-modal [style*="grid-template-columns"] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
html.m-ui #resist-edit-modal .m-sheet-box div[onclick], html.m-ui #resist-edit-modal .m-sheet-box button:not(.modal-close) { min-height: 36px; }
html.m-ui #vault-root .vt-chip a { display: inline-block; padding: 6px 4px; }
html.m-ui .sp-pip, html.m-ui .qp-pip, html.m-ui .slot-pip { position: relative; }
html.m-ui .sp-pip::after, html.m-ui .qp-pip::after { content: ''; position: absolute; inset: -9px -5px; }
html.m-ui .slot-pip { width: 28px !important; height: 28px !important; }
html.m-ui .inv-row select { max-width: 92px !important; width: 92px; } html.m-ui .inv-row .sp-del-btn { font-size: 17px !important; } html.m-ui .inv-row > div > span { font-size: max(14px,var(--fmin,0px)) !important; }
html.m-ui .inv-row { gap: 6px !important; }
html.m-ui .inv-row .tbtn { padding: 0 !important; width: 36px; }
html.m-ui #page-feats .feat-slot-row .tbtn, html.m-ui #page-feats .feat-row .tbtn, html.m-ui .attune-btn { white-space: nowrap; }
html.m-ui #ae-traits-panel > div:has(> button) { flex-wrap: wrap; }
html.m-ui .attack-row .attack-type-badge.cantrip { display: none; }
html.m-ui #page-features > div { padding: 0 !important; }
html.m-ui #page-background .two-col-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 10px 8px !important; }
html.m-ui #page-background .two-col-grid > :nth-child(-n+3), html.m-ui #page-background .two-col-grid > :has(textarea) { grid-column: 1 / -1; }
html.m-ui .inv-row-name > div, html.m-ui .sg-pick-label { font-size: max(11px, 1em, var(--fmin,0px)) !important; }
/* Quick Start: more of the screen for the choices */
html.m-ui #quick-start-modal .m-sheet-box { height: calc(100dvh / var(--zoom, 1) - 20px - env(safe-area-inset-top)) !important; }
html.m-ui #quick-start-modal .modal-title { font-size: max(15px,var(--fmin,0px)) !important; margin-bottom: 8px !important; padding-top: 0 !important; padding-bottom: 0 !important; border-bottom: 0 !important; color: var(--text2) !important; }
html.m-ui #quick-start-modal #qs-progress-dots { margin-bottom: 12px !important; gap: 4px !important; }
html.m-ui #quick-start-modal #qs-step-label { position: absolute; top: 34px; right: 66px; margin: 0 !important; font-size: max(12px,var(--fmin,0px)) !important; letter-spacing: 0 !important; text-transform: none !important; color: var(--text2) !important; z-index: 6; }
html.m-ui #quick-start-modal #qs-step-title { font-size: 21px !important; margin-bottom: 10px !important; }
html.m-ui #quick-start-modal #qs-step-body + div { margin-top: 0 !important; padding: 10px 0 0 !important; }
html.m-ui #quick-start-modal #qs-step-body + div > button { min-height: 48px; white-space: nowrap; }
html.m-ui #quick-start-modal #qs-step-body + div > div { display: none; }
html.m-ui #quick-start-modal #qs-step-body + div > .btn-primary { flex: 1 1 auto; width: auto; }
/* feat rows: the name on its own line, its buttons under it */
html.m-ui #quick-start-modal .feat-slot-row > div > div:has(> button) { flex-wrap: wrap; justify-content: flex-start !important; gap: 8px; }
html.m-ui #quick-start-modal .feat-slot-row > div > div:has(> button) > span:first-child { flex: 1 0 100%; font-size: max(15px,var(--fmin,0px)) !important; }
html.m-ui #quick-start-modal .feat-slot-row > div > div:has(> button) > button { margin-left: 0 !important; font-size: max(13px,var(--fmin,0px)) !important; min-height: 36px; padding: 6px 12px !important; white-space: nowrap; }
html.m-ui #quick-start-modal .feat-slot-row > div > div:has(> button) > span:not(:first-child) { flex: 1; margin-left: 0 !important; font-size: max(12px,var(--fmin,0px)) !important; }
/* the feat list opens in the page under its box, not floating over it */
html.m-ui [id^=fp-list-] { position: static !important; width: 100% !important; max-height: 42dvh !important; overflow-y: auto; margin-top: 6px; }
/* ability scores */
html.m-ui #asi-modal .asi-tabs { gap: 6px; } html.m-ui #asi-modal .asi-tab { min-height: 40px; font-size: max(12px,var(--fmin,0px)) !important; letter-spacing: calc(.02em*var(--track,1)) !important; text-transform: none !important; padding: 6px 12px !important; }
html.m-ui #asi-modal .asi-assign-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
html.m-ui #asi-modal .asi-assign-row { min-width: 0; padding: 8px; gap: 6px; } html.m-ui #asi-modal .asi-assign-select { flex: 1 1 0; width: 0; min-width: 0 !important; padding: 0 17px 0 6px !important; background-position: right 5px center !important; }
html.m-ui .m-sheet-box > div > .btn-primary ~ .tbtn { flex: none !important; }
html.m-ui .item-detail-overlay:not(.hidden) { display: flex !important; }
html.m-ui .item-detail-overlay > .item-detail-img-outside { order: 0 !important; }
html.m-ui .item-detail-overlay > .modal, html.m-ui .item-detail-overlay > .modal-box { order: 1 !important; }
html.m-ui .item-detail-img-outside { max-height: 26dvh !important; max-width: 70vw !important; flex: none !important; }
html.m-ui .item-detail-img-outside img { max-height: 26dvh !important; max-width: 70vw !important; }
html.m-ui #pdf-choice, html.m-ui #theme-picker-panel { position: fixed !important; top: auto !important; left: 0 !important; right: 0 !important; bottom: 0 !important; width: auto !important; max-height: 80dvh; overflow-y: auto; overscroll-behavior: contain;
  border-radius: 18px 18px 0 0 !important; padding: 16px 16px calc(20px + env(safe-area-inset-bottom)) !important; z-index: 10001 !important; animation: mUp .22s cubic-bezier(.2,.8,.2,1); box-sizing: border-box; }
html.m-ui #pdf-choice .tbtn { min-height: 52px; font-size: max(14px,var(--fmin,0px)) !important; }
html.m-ui #m-backdrop.on { display: block; position: fixed; inset: 0; z-index: 10000; background: rgba(0,0,0,.5); }

/* the sheets the phone layout itself opens */
.m-sheet-ui { font-family: var(--font-ui); color: var(--text); }
.m-sheet-ui h3 { margin: 4px 0 2px; font-size: 21px; line-height: 1.2; font-weight: 600; color: var(--text-hi); }
.m-sheet-ui .m-kick { font-size: max(12px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); text-transform: var(--caps,uppercase); color: var(--accent); font-weight: 600; }
.m-sheet-ui .m-head { display: flex; align-items: flex-start; gap: 12px; padding: 0 0 12px; border-bottom: 1px solid var(--border); margin-bottom: 14px; }
.m-sheet-ui .m-head > div { flex: 1; min-width: 0; padding-top: 4px; }
.m-sheet-ui .m-x { flex: none; width: 44px; height: 44px; border-radius: 22px !important; background: var(--bg3) !important; display: flex; align-items: center; justify-content: center; color: var(--text-hi) !important; }
.m-sheet-ui .m-big { font-size: 40px; font-weight: 700; color: var(--text-hi); line-height: 1; }
.m-sheet-ui .m-amt { height: 56px; border-radius: 12px; border: 1px solid var(--border2, var(--border)); background: var(--bg); display: flex; align-items: center; justify-content: center; font-size: 30px; font-weight: 700; color: var(--text-hi); margin: 12px 0 8px; }
.m-sheet-ui .m-keys { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.m-sheet-ui .m-keys button { height: 52px; border-radius: 12px !important; background: var(--bg3) !important; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 500; color: var(--text-hi) !important; }
.m-sheet-ui .m-acts { display: flex; gap: 8px; margin-top: 12px; }
.m-sheet-ui .m-btn { flex: 1; min-height: 52px; border-radius: 12px !important; font-size: 16px; font-weight: 600; display: flex; align-items: center; justify-content: center; text-align: center !important; padding: 6px 10px !important; background: var(--bg3) !important; color: var(--text-hi) !important; }
.m-sheet-ui .m-btn.pri { background: var(--accent) !important; color: var(--on-accent, #000) !important; }
.m-sheet-ui .m-btn.dmg { background: var(--red) !important; color: #fff !important; }
.m-sheet-ui .m-btn.heal { background: var(--green) !important; color: #fff !important; }
.m-sheet-ui .m-btn:disabled { opacity: .45; }
.m-sheet-ui .m-note { font-size: max(13px,var(--fmin,0px)); color: var(--text2); margin: 10px 0 0; line-height: 1.45; }
.m-sheet-ui .m-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.m-sheet-ui .m-tog { min-height: 48px; padding: 0 14px !important; border-radius: 12px !important; font-size: max(15px,var(--fmin,0px)); font-weight: 500; display: flex; align-items: center; background: var(--bg3) !important; color: var(--text-hi) !important; border: 1px solid var(--border) !important; }
.m-sheet-ui .m-tog.on { background: var(--red) !important; color: #fff !important; border-color: var(--red) !important; }
.m-sheet-ui .m-step { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-radius: 12px; border: 1px solid var(--border2, var(--border)); padding: 8px 8px 8px 14px; margin-top: 12px; }
.m-sheet-ui .m-step button { width: 44px; height: 44px; border-radius: 10px !important; background: var(--bg3) !important; font-size: 22px; display: flex; align-items: center; justify-content: center; color: var(--text-hi) !important; }
.m-sheet-ui .m-ds { border-radius: 12px; border: 1px solid var(--red); background: var(--red-bg, var(--bg3)); padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }
.m-sheet-ui .m-ds-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.m-sheet-ui .m-ds-row button { width: 40px; height: 40px; border-radius: 50% !important; border: 2px solid var(--text-hi) !important; }
.m-sheet-ui .m-ds-row button.on { background: var(--text-hi) !important; }
.m-sheet-ui .m-rest { width: 100%; border-radius: 14px !important; border: 1px solid var(--border2, var(--border)) !important; background: var(--bg3) !important; padding: 14px 16px !important; display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; color: var(--text) !important; }
.m-sheet-ui .m-rest b { font-size: 17px; color: var(--text-hi); }
.m-sheet-ui .m-rest span { font-size: max(14px,var(--fmin,0px)); color: var(--text2); line-height: 1.45; }
`;
  document.head.appendChild(css);

  // ── values for the top bar ──────────────────────────────────────────
  function classLine(c) {
    try {
      const cls = (typeof getAllClasses === 'function' ? getAllClasses() : []).filter(e => e.class);
      const nm = k => (typeof SRD_CLASSES !== 'undefined' && SRD_CLASSES[String(k).toLowerCase()]?.name) || (String(k).charAt(0).toUpperCase() + String(k).slice(1));
      let s = cls.map(e => `${nm(e.class)} ${e.levels?.length || 0}`).join(' / ');
      if (cls.length === 1 && (cls[0].subclass || c.subclass)) s += ' · ' + (cls[0].subclass || c.subclass);
      const race = c.race ? ((typeof SRD_RACES !== 'undefined' && SRD_RACES[c.race]?.name) || c.race) : '';
      return [s, race].filter(Boolean).join(' · ');
    } catch (e) { return ''; }
  }
  // textContent, not innerText: innerText forces the browser to lay the page out on every read
  const txt = id => (($(id)?.textContent) || '').replace(/\s+/g, ' ').replace('−', '-').trim();
  function hpColour(cur, max) { const p = max ? cur / max : 0; return p > .5 ? 'var(--green)' : p > .25 ? 'var(--amber, #a8843a)' : 'var(--red)'; }

  const DICE_BTN = `<button class="m-ib m-dice" onclick="document.getElementById('dr-fab')?.click()" aria-label="Dice roller"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20.5 7.3v9.4L12 21.5 3.5 16.7V7.3z"/><path d="M12 2.5 7.6 10h8.8zM7.6 10 3.5 16.7M16.4 10l4.1 6.7M7.6 10 12 21.5 16.4 10"/></svg></button>`;
  function renderTop() {
    const top = $('m-top'); if (!top) return;
    const c = currentChar;
    if (!c || !hasSheet()) { top._h = ''; document.documentElement.classList.toggle('m-dicetop', !window._previewMode); top.innerHTML = `<div class="m-r1"><div class="m-who"><div class="m-name">${esc(document.querySelector('.page.active')?.id === 'page-dm' ? 'DM panel' : 'Parties')}</div></div><span class="m-sync" id="m-sync"></span>${window._previewMode ? '' : DICE_BTN}</div>`; mirrorSync(); return; }
    const cur = parseInt(c.hp_current, 10) || 0, max = parseInt(c.hp_max, 10) || 0, tmp = parseInt(c.hp_temp, 10) || 0;
    let ac = '';
    try { ac = calcACBreakdown().total; } catch (e) { ac = txt('disp-ac') || c.ac || ''; }
    const SF = window.shpVitals ? shpVitals() : null; if (SF) ac = SF.ac;
    const init = SF ? SF.init : txt('disp-init') || '+0';
    const spRaw = (txt('disp-speed') || String(c.speed || '')).replace(/\s*ft\.?/gi, '').trim();
    const spM = spRaw.match(/^(\d+)\s*(?:\((.*)\))?/);
    const speed = SF ? SF.speed : spM ? spM[1] : spRaw;
    const speedSub = !SF && spM && spM[2] ? spM[2].replace(/\s*\(hover\)/i, '').trim() : '';
    const conds = Array.isArray(c.conditions) ? c.conditions : [];
    const exh = parseInt(c.exhaustion, 10) || 0;
    const chips = [];
    if (cur <= 0 && max > 0) { const ds = c.death_saves || {}; chips.push(`<button class="m-chip" onclick="mOpenHP()">0 HP · death saves ${ds.successes || 0}/${ds.failures || 0}</button>`); }
    conds.forEach(x => chips.push(`<button class="m-chip" onclick="mOpenCond()">${esc(x)}</button>`));
    if (exh > 0) chips.push(`<button class="m-chip soft" onclick="mOpenCond()">Exhaustion ${exh}</button>`);
    const conc = txt('conc-spell-name'); if (nu() && conc && conc !== 'Clear' && conc !== '-') chips.unshift(`<button class="m-chip soft" onclick="uiGo('conc-spell-name')">Concentrating: ${esc(conc)}</button>`);
    if (SF) chips.unshift(`<button class="m-chip soft" onclick="switchPage('forms')">Form: ${esc(SF.name)}</button>`);
    const n = conds.length + (exh > 0 ? 1 : 0);
    const pct = max ? Math.max(0, Math.min(100, Math.round(cur / max * 100))) : 0;
    document.documentElement.classList.toggle('m-dicetop', !window._previewMode);
    if (nu()) {
      let cls = ''; try { const L = getAllClasses().filter(e => e.class); cls = L.map(e => `${SRD_CLASSES[String(e.class).toLowerCase()]?.name || e.class} ${e.levels?.length || 0}`).join(' / '); } catch (e) {}
      let dc = ''; const sw = $('ms-spellcasting-wrap'); if (sw && sw.style.display !== 'none' && !(SF && SF.noCast)) dc = txt('ms-sp-dc');
      const st = (v, l, x = '', sub = '') => `<div class="m-st ${x}"><span class="m-sv">${esc(v)}</span><span class="m-k">${l}${sub ? ' ' + esc(sub) : ''}</span></div>`;
      const h = `<div class="m-r1"><div class="m-who"><div class="m-name">${esc(typeof stripNameMarkup === 'function' ? stripNameMarkup(c.charName || '-') : (c.charName || '-'))}</div><div class="m-line"><span>${esc(cls)}</span>${typeof calCharDateLine === 'function' ? calCharDateLine(c) : ''}</div></div>
        <span class="m-sync" id="m-sync" aria-hidden="true"></span>
        <button class="m-ib" onclick="mOpenCond()" aria-label="Conditions and exhaustion">${svg('alert')}${n ? `<span class="m-badge">${n}</span>` : ''}</button>
        <button class="m-ib" onclick="mOpenRest()" aria-label="Rest">${svg('moon')}</button>${window._previewMode ? '' : DICE_BTN}</div>
      <div class="m-r2"><button class="m-hp" onclick="mOpenHP()" aria-label="Hit points ${cur} of ${max}${tmp ? ', ' + tmp + ' temporary' : ''}. Change hit points">
          <span class="m-hpl"><span class="m-hpv">${cur}</span><span class="m-hpm">/ ${max}<i> HP</i></span>${tmp ? `<span class="m-tmp">+${tmp}</span>` : ''}</span>
          <span class="m-bar"><span style="width:${pct}%;background:${hpColour(cur, max)}"></span></span></button>
        ${st(ac, 'AC')}${st(init, 'Init', 'm-init')}${st(speed, speedSub && speedSub.length <= 7 ? speedSub : 'Speed')}${dc && dc !== '-' ? st(dc, 'DC') : ''}</div>
      ${chips.length ? `<div class="m-chips">${chips.join('')}</div>` : ''}`;
      if (top._h !== h) { top.innerHTML = top._h = h; }
      mirrorSync(); return;
    }
    top._h = '';
    top.innerHTML = `
      <div class="m-r1">
        <div class="m-who"><div class="m-name">${esc(typeof stripNameMarkup === 'function' ? stripNameMarkup(c.charName || '-') : (c.charName || '-'))}</div><div class="m-cls">${esc(classLine(c))}</div>${('')}</div>
        <span class="m-sync" id="m-sync" aria-hidden="true"></span>
        <button class="m-ib" onclick="mOpenCond()" aria-label="Conditions and exhaustion">${svg('alert')}${n ? `<span class="m-badge">${n}</span>` : ''}</button>
        <button class="m-ib" onclick="mOpenRest()" aria-label="Rest">${svg('moon')}</button>
        ${window._previewMode ? '' : DICE_BTN}
      </div>
      <div class="m-r2">
        <button class="m-hp" onclick="mOpenHP()" aria-label="Hit points ${cur} of ${max}. Change hit points">
          <span class="m-hpl"><span class="m-k">HP</span><span class="m-hpv">${cur}</span><span class="m-hpm">/ ${max}</span>${tmp ? `<span class="m-tmp" title="${tmp} temporary hit points">+${tmp}</span>` : ''}</span>
          <span class="m-bar"><span style="width:${pct}%;background:${hpColour(cur, max)}"></span></span>
        </button>
        <div class="m-st"><span class="m-k">AC</span><span class="m-sv">${esc(ac)}</span></div>
        <div class="m-st m-init"><span class="m-k">Init</span><span class="m-sv">${esc(init)}</span></div>
        <div class="m-st" title="${esc(spRaw)} ft"><span class="m-k">Speed</span><span class="m-sv">${esc(speed)}</span>${speedSub ? `<span class="m-ssub">${esc(speedSub)}</span>` : ''}</div>
      </div>
      ${chips.length ? `<div class="m-chips">${chips.join('')}</div>` : ''}`;
    mirrorSync();
  }
  function mirrorSync() {
    const s = $('sync-status'), d = $('m-sync'); if (!s || !d) return;
    d.className = 'm-sync ' + (s.className || ''); d.title = s.textContent || s.title || '';
  }

  // ── bottom bar ──────────────────────────────────────────────────────
  // a character is open when the sheet's own tab bar is in use
  function hasSheet() { const t = $('page-tabs'); return !!currentChar && !!t && t.style.display !== 'none'; }
  function activePage() { return (document.querySelector('#content > .page.active')?.id || '').replace(/^page-/, ''); }
  function renderNav() {
    const nav = $('m-nav'); if (!nav) return;
    const pg = activePage();
    let tabs;
    if (hasSheet()) tabs = [['play', 'Play', "switchPage('quickplay')"], ['spells', 'Spells', "switchPage('m-spells')"], ['bag', 'Bag', "switchPage('m-bag')"], ['char', 'Character', "switchPage('m-char')"], ['more', 'More', "switchPage('m-more')"]];
    else tabs = (Store.dmEnabled ? [['party', 'Parties', 'openPartyOverview()']] : []).concat(typeof isDM !== 'undefined' && isDM ? [['dm', 'DM', 'openDMPanelDirect()']] : []).concat([['more', 'More', "switchPage('m-more')"]]);
    // a Summons / Forms tab only for a character that has a companion, summons or Wild Shape
    const al = hasSheet() ? alliesLabel() : '';
    if (al) { PARENT_NAME['m-allies'] = al; tabs.splice(4, 0, ['allies', al, "switchPage('m-allies')"]); }
    const cur = hasSheet() ? (PAGE_TAB[pg] || PAGE_TAB[SUB_PARENT[pg]] || 'more') : (pg === 'dm' ? 'dm' : pg === 'party-overview' ? 'party' : 'more');
    const sig = tabs.map(t => t[0] + ':' + t[1]).join() + '|' + cur;
    if (nav.dataset.sig === sig) return;
    nav.dataset.sig = sig;
    nav.innerHTML = tabs.map(([k, label, fn]) => `<button class="${k === cur ? 'on' : ''}" onclick="${fn}" ${k === cur ? 'aria-current="page"' : ''}><span class="m-pill">${svg(k)}</span>${label}</button>`).join('');
  }
  function alliesLabel() {
    const sh = id => { const t = $(id); return !!t && t.style.display !== 'none'; };
    if (sh('tab-summon') || sh('tab-companion') || sh('tab-horde')) return 'Summons';
    if (sh('tab-wildshape') || sh('tab-titan') || sh('tab-forms')) return 'Forms';
    return '';
  }
  // the Summons / Forms tab: what's out with you, and the full pages
  function renderAllies() {
    const host = $('page-m-allies'); if (!host) return;
    const sh = id => { const t = $(id); return !!t && t.style.display !== 'none'; };
    const row = (label, sub, fn) => `<button class="m-li" onclick="${fn}"><span class="m-lt"><span class="m-ln">${esc(label)}</span>${sub ? `<span class="m-lm">${esc(sub)}</span>` : ''}</span>${svg('chev', 18, 2)}</button>`;
    const rows = [];
    if (sh('tab-companion')) rows.push(row($('tab-companion').textContent.trim() || 'Companion', 'Statblock, actions and hit points', "switchPage('companion')"));
    if (sh('tab-summon')) rows.push(row('Summons', 'Statblocks and hit points for your summon spells', "switchPage('summon')"));
    if (sh('tab-horde')) rows.push(row('Horde', 'Roll every attack at once; hit points and control timers', "switchPage('horde')"));
    if (sh('tab-titan')) rows.push(row('Titan Forms', 'Behemoth, Leviathan and Insectoid', "switchPage('titan')"));
    if (sh('tab-wildshape') && !nu()) rows.push(row('Wild Shape', 'Beast forms and uses', "switchPage('wildshape')"));
    if (sh('tab-forms')) rows.push(row('Forms', '', "switchPage('forms')"));
    const out = withYou();
    host.innerHTML = (out || `<section class="m-sec2"><div class="m-h2"><h2>With you</h2></div><div class="m-box"><div class="m-empty">Nothing is out with you right now.</div></div></section>`)
      + (rows.length ? `<section class="m-sec2"><div class="m-h2"><h2>${nu() ? 'Creatures and forms' : 'Open'}</h2></div><div class="m-box">${rows.join('')}</div></section>` : '');
  }
  function renderSubhead() {
    const sh = $('m-subhead'); if (!sh) return;
    const pg = activePage();
    // Spells and Bag: the quick list and the full page side by side
    const SEG = [[['m-spells', 'Cast'], ['spells', 'Prepare and learn']], [['m-bag', 'Carried'], ['inventory', 'Add and edit']]].find(g => g.some(x => x[0] === pg));
    sh.classList.toggle('seg', !!(SEG && hasSheet()));
    if (SEG && hasSheet()) { sh.classList.add('on'); sh.innerHTML = `<div class="m-seg" role="group" aria-label="View">${SEG.map(([k, l]) => `<button data-m-view class="${k === pg ? 'on' : ''}" aria-pressed="${k === pg}" onclick="switchPage('${k}')">${l}</button>`).join('')}</div>`; return; }
    const sub = hasSheet() && !PAGE_TAB[pg] && pg;
    sh.classList.toggle('on', !!sub);
    const par = SUB_PARENT[pg] || 'm-more';
    if (sub) sh.innerHTML = `<button onclick="switchPage('${par}')" aria-label="Back to ${PARENT_NAME[par]}">${svg('back', 20, 2)}${PARENT_NAME[par]}</button><span class="m-st-t">${esc(SUB_TITLES[pg] || pg)}</span>`;
  }

  // ── More ────────────────────────────────────────────────────────────
  function renderMore() {
    const host = $('page-m-more'); if (!host) return;
    const row = (label, sub, fn, cls = '') => `<button class="m-row ${cls}" onclick="${fn}"><span class="m-t">${esc(label)}${sub ? `<span class="m-s">${esc(sub)}</span>` : ''}</span>${svg('chev', 18, 2)}</button>`;
    const tabShown = id => { const t = $(id); return t && t.style.display !== 'none'; };
    const secs = [];
    const tile = (k, label, fn) => `<button class="m-pg" onclick="${fn}">${window.uiIcon ? uiIcon(k, 26) : ''}<span>${esc(label)}</span></button>`;
    const pg = [];
    if (nu() && hasSheet()) {
      const go = k => `switchPage('${k}')`;
      const T = [['features', 'Features'], ['feats', 'Feats'], ['background', 'Background']];
      [['tables', 'Tables'], ['companion', 'Companion'], ['summon', 'Summons'], ['horde', 'Horde'], ['titan', 'Titan Forms'], ['wildshape', 'Wild Shape'], ['forms', 'Forms'], ['ship', 'Ship']].forEach(x => { if (tabShown('tab-' + x[0])) T.push(x); });
      pg.push(['Character', T.map(([k, l]) => tile(k, l, go(k)))], ['World', [tile('horde', 'Parties', 'openPartyOverview()'), tile('calendar', 'Calendar', go('calendar')), tile('worldmap', 'World Map', go('worldmap'))]]);
    } else if (hasSheet()) {
      const rows = [row('Features', 'Class, subclass and species features', "switchPage('features')"), row('Feats', '', "switchPage('feats')"), row('Background', 'Story, personality, notes', "switchPage('background')")];
      if (tabShown('tab-tables')) rows.push(row('Tables', '', "switchPage('tables')"));
      if (tabShown('tab-companion')) rows.push(row('Companion', $('tab-companion').textContent.trim(), "switchPage('companion')"));
      if (tabShown('tab-summon')) rows.push(row('Summons', '', "switchPage('summon')"));
      if (tabShown('tab-horde')) rows.push(row('Horde', '', "switchPage('horde')"));
      if (tabShown('tab-titan')) rows.push(row('Titan Forms', '', "switchPage('titan')"));
      if (tabShown('tab-wildshape')) rows.push(row('Wild Shape', '', "switchPage('wildshape')"));
      if (tabShown('tab-forms')) rows.push(row('Forms', '', "switchPage('forms')"));
      if (tabShown('tab-ship')) rows.push(row('Ship', 'Your crew\u2019s ship: posts, hull, weapons, supplies', "switchPage('ship')"));
      secs.push(['Character', rows]);
    }
    const table = [];
    if (typeof isDM !== 'undefined' && isDM) table.push(row('DM panel', '', 'openDMPanelDirect()'));
    const vap = $('view-as-player-btn');
    if (vap && vap.style.display !== 'none') table.push(row(vap.textContent.replace(/[^\w\s]/g, '').trim() || 'View as player', 'Hide DM-only controls', 'toggleViewAsPlayer()'));
    if (window._previewMode) table.unshift(row('Back to Parties', 'Leave this read-only preview', 'exitPreviewMode()'));
    if (table.length) secs.push(['Table', table]);
    const sheet = [];
    if (hasSheet() && !window._previewMode) sheet.push(row('Save now', '', 'saveChar()'));
    if (hasSheet()) sheet.push(row('Change the numbers', 'Saves, skills, AC, uses and more', 'miyNumbers()'));
    if (hasSheet()) sheet.push(row('Export PDF', 'A one-page play summary, or the full sheet', 'exportCharacterPdf()'));
    sheet.push(row('Theme and look', 'Colours, sheet style, text size', 'toggleThemePicker()'), row('Light or dark', '', 'toggleTheme()'));
    secs.push(['Sheet', sheet]);
    const acct = [];
    acct.push(row('Full sheet layout', 'The desktop layout, until you next open the sheet', "mSetLayout('full')"), row('Your characters', 'Back to the home page', 'doLogout()'));
    secs.push(['More', acct]);
    host.innerHTML = pg.map(([t, T]) => `<section class="m-sec"><h2>${esc(t)}</h2><div class="m-pgs">${T.join('')}</div></section>`).join('') + secs.map(([t, rows]) => `<section class="m-sec"><h2>${esc(t)}</h2><div class="m-list">${rows.join('')}</div></section>`).join('');
  }

  // ── sheets the layout opens itself ──────────────────────────────────
  function ensureModal(id) {
    let ov = $(id);
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'modal-overlay hidden'; ov.id = id;
      ov.innerHTML = `<div class="modal-box m-sheet-ui"></div>`;
      document.body.appendChild(ov);
    }
    return ov.querySelector('.modal-box');
  }
  const head = (kick, title, id) => `<div class="m-head"><div>${kick ? `<div class="m-kick">${esc(kick)}</div>` : ''}<h3>${esc(title)}</h3></div><button class="m-x modal-close" onclick="closeModal('${id}')" aria-label="Close">${svg('close', 20, 2)}</button></div>`;

  // ── what's out with you: companion, summons ─────────────────────────
  // Values come from the sheet's own companion and summon code, so the
  // numbers always match the Companion and Summons tabs.
  function companions() {
    try {
      if (typeof getActiveCompanionDef !== 'function' || !getActiveCompanionDef()) return [];
      if (typeof renderCompanionTab === 'function') renderCompanionTab();
      const host = $('page-companion'); if (!host) return [];
      return [...host.querySelectorAll('[id^="chp-"]')].map(el => {
        const p = el.closest('.panel'), hd = p?.querySelector('span > span');
        const acl = p ? [...p.querySelectorAll('div')].find(d => /^armour class$/i.test(d.textContent.trim())) : null;
        const id = el.id.slice(4);
        return { id, name: (hd?.childNodes[0]?.textContent || 'Companion').trim(), sub: (hd?.parentElement?.nextElementSibling?.textContent || '').trim(),
          ac: (acl?.previousElementSibling?.textContent || '').trim(), cur: parseInt(el.textContent, 10) || 0,
          max: parseInt(String(el.nextElementSibling?.textContent || '').replace(/[^\d]/g, ''), 10) || 0,
          tmp: parseInt(currentChar?._companionTempHP?.[id], 10) || 0 };
      }).filter(x => x.max > 0);
    } catch (e) { console.warn('[phone layout] companion', e); return []; }
  }
  function summons() {
    try {
      if (typeof SUMMON_SPELL_DEFS === 'undefined') return [];
      if (typeof migrateSummonStateIfNeeded === 'function') migrateSummonStateIfNeeded();
      return (currentChar?._activeSummons || []).map(key => {
        const d = SUMMON_SPELL_DEFS[key]; if (!d) return null;
        const lv = d.fixedStatBlock ? 1 : (typeof getSummonSlotFor === 'function' ? getSummonSlotFor(key) : 1);
        const form = typeof getSummonFormFor === 'function' ? getSummonFormFor(key) : '';
        const max = typeof d.hp === 'function' ? d.hp(lv, form) : 0;
        const ac = typeof d.ac === 'function' ? d.ac(lv, form) : '';
        const cur = currentChar._summonHP?.[key] ?? max;
        return { key, name: d.creatureName || d.name, sub: [form, d.fixedStatBlock ? '' : `cast at level ${lv}`].filter(Boolean).join(' · '), ac, cur, max };
      }).filter(Boolean);
    } catch (e) { console.warn('[phone layout] summons', e); return []; }
  }

  // ── the HP pad: you, your companion or a summon ─────────────────────
  let amt = '', hpT = { kind: 'me' };
  function hpTarget() {
    const c = currentChar;
    if (hpT.kind === 'comp') { const x = companions().find(v => v.id === hpT.id); if (x) return { ...x, kick: x.name, temp: true }; }
    if (hpT.kind === 'summon') { const x = summons().find(v => v.key === hpT.id); if (x) return { ...x, tmp: 0, kick: x.name, temp: false }; }
    hpT = { kind: 'me' };
    return { cur: parseInt(c.hp_current, 10) || 0, max: parseInt(c.hp_max, 10) || 0, tmp: parseInt(c.hp_temp, 10) || 0, kick: 'Hit points', temp: true, me: true };
  }
  function hpBody() {
    const c = currentChar; if (!c) return '';
    const t = hpTarget(), cur = t.cur, max = t.max, tmp = t.tmp;
    const pct = max ? Math.max(0, Math.min(100, Math.round(cur / max * 100))) : 0;
    let ds = '';
    if (t.me && cur <= 0 && max > 0) {
      const rules = (typeof getDeathSaveRules === 'function') ? getDeathSaveRules(c) : { max: 3 };
      const d = c.death_saves || { successes: 0, failures: 0 };
      const dots = (type, n) => Array.from({ length: rules.max }, (_, i) => `<button class="${i < n ? 'on' : ''}" onclick="mDeathSave('${type}', ${i})" aria-label="${type === 'success' ? 'Success' : 'Failure'} ${i + 1}" aria-pressed="${i < n}"></button>`).join('');
      ds = `<div class="m-ds"><b style="color:var(--text-hi)">Death saves</b>
        <div class="m-ds-row"><span>Successes</span><span style="display:flex;gap:6px">${dots('success', d.successes || 0)}</span></div>
        <div class="m-ds-row"><span>Failures</span><span style="display:flex;gap:6px">${dots('failure', d.failures || 0)}</span></div>
        ${rules.note ? `<div class="m-note">${esc(rules.note)}</div>` : ''}</div>`;
    }
    const n = parseInt(amt, 10) || 0;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(k => `<button onclick="mHPKey('${k}')">${k}</button>`).join('')
      + `<button onclick="mHPKey('C')" aria-label="Clear">C</button><button onclick="mHPKey('0')">0</button><button onclick="mHPKey('D')" aria-label="Delete">⌫</button>`;
    return head(t.kick, 'Damage or heal', 'm-hp-modal') + `
      <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:8px">
        <div><span class="m-big">${cur}</span><span style="font-size:18px;color:var(--text2)"> / ${max}</span></div>
        ${t.temp ? `<div style="font-size:max(14px,var(--fmin,0px));color:var(--text2);text-align:right">Temp HP <b style="font-size:18px;color:var(--accent)">${tmp}</b></div>` : ''}
      </div>
      <span class="m-bar" style="height:8px"><span style="width:${pct}%;background:${hpColour(cur, max)}"></span></span>
      ${ds}
      <div class="m-amt" aria-live="polite">${amt || '-'}</div>
      <div class="m-keys">${keys}</div>
      <div class="m-acts">
        <button class="m-btn dmg" onclick="mHPApply('dmg')" ${n ? '' : 'disabled'}>Damage</button>
        <button class="m-btn heal" onclick="mHPApply('heal')" ${n ? '' : 'disabled'}>Heal</button>
        ${t.temp ? `<button class="m-btn" onclick="mHPApply('temp')" ${n ? '' : 'disabled'}>Temp HP</button>` : ''}
      </div>
      <p class="m-note">Roll your own dice, then type the total.${t.temp ? ' Damage comes off temp HP first.' : ''}</p>`;
  }
  function paintHP() { const b = ensureModal('m-hp-modal'); b.innerHTML = hpBody(); }
  window.mOpenHP = function (kind, id) { if (!currentChar || window._previewMode) return; hpT = kind ? { kind, id } : { kind: 'me' }; amt = ''; paintHP(); openModal('m-hp-modal'); };
  window.mHPKey = function (k) {
    if (k === 'C') amt = ''; else if (k === 'D') amt = amt.slice(0, -1); else if (amt.length < 3) amt = (amt + k).replace(/^0+(?=\d)/, '');
    paintHP();
  };
  window.mHPApply = function (kind) {
    const c = currentChar, n = parseInt(amt, 10) || 0; if (!c || !n) return;
    const t = hpTarget();
    let cur = t.cur, tmp = t.tmp; const max = t.max;
    let msg = '';
    if (kind === 'dmg') { const ft = t.temp ? Math.min(tmp, n) : 0; tmp -= ft; cur = Math.max(0, cur - (n - ft)); msg = `${t.me ? '' : t.name + ': '}Took ${n} damage${ft ? ` (${ft} from temp HP)` : ''}`; }
    else if (kind === 'heal') { const was = cur; cur = Math.min(max, cur + n); msg = `${t.me ? '' : t.name + ': '}Healed ${cur - was} HP`; if (t.me && was <= 0 && cur > 0) c.death_saves = { successes: 0, failures: 0 }; }
    else if (kind === 'temp') { tmp = Math.max(tmp, n); msg = `${t.me ? '' : t.name + ': '}Temp HP ${tmp}`; }
    if (t.me) {
      c.hp_current = cur; c.hp_temp = tmp;
      const a = document.querySelector('[data-key="hp_current"]'); if (a) a.value = cur;
      const b = document.querySelector('[data-key="hp_temp"]'); if (b) b.value = tmp || '';
      try { if (typeof clampCurrentHP === 'function') clampCurrentHP(); } catch (e) {}
      try { if (typeof renderDeathSaves === 'function') renderDeathSaves(); } catch (e) {}
    } else if (hpT.kind === 'comp') {
      c._companionHP = c._companionHP || {}; c._companionHP[hpT.id] = cur;
      c._companionTempHP = c._companionTempHP || {}; c._companionTempHP[hpT.id] = tmp;
      try { if (typeof renderCompanionTab === 'function') renderCompanionTab(); } catch (e) {}
    } else if (hpT.kind === 'summon') {
      c._summonHP = c._summonHP || {}; c._summonHP[hpT.id] = cur;
      try { if (typeof renderSummonTab === 'function') renderSummonTab(); } catch (e) {}
    }
    if (typeof debouncedSave === 'function') debouncedSave();
    try { if (activePage() === 'quickplay' && typeof renderQuickPlay === 'function') renderQuickPlay(); } catch (e) {}
    amt = '';
    if (typeof toast === 'function') toast(msg, 'ok');
    paintHP(); refresh();
  };
  window.mDeathSave = function (type, i) {
    try { toggleDeathSave(type, i); } catch (e) {}
    paintHP(); refresh();
  };

  function condBody() {
    const c = currentChar; if (!c) return '';
    const on = Array.isArray(c.conditions) ? c.conditions : [];
    const list = (typeof CONDITIONS_5E !== 'undefined' ? CONDITIONS_5E : []);
    const exh = parseInt(c.exhaustion, 10) || 0;
    const note = exh > 0 && typeof EXHAUSTION_EFFECTS !== 'undefined' ? EXHAUSTION_EFFECTS[exh] : 'No exhaustion';
    const L = nu() ? list.filter(x => on.includes(x)).concat(list.filter(x => !on.includes(x))) : list;
    return head(nu() ? '' : 'Status', 'Conditions', 'm-cond-modal') +
      `<div class="m-grid2">${L.map(x => `<button class="m-tog ${on.includes(x) ? 'on' : ''}" aria-pressed="${on.includes(x)}" onclick="mToggleCond(${esc(JSON.stringify(x))})">${esc(x)}</button>`).join('')}</div>
      <div class="m-step"><div><div style="font-size:max(15px,var(--fmin,0px));color:var(--text-hi);font-weight:500">Exhaustion</div><div style="font-size:max(13px,var(--fmin,0px));color:var(--text2)">Level ${exh} of 6 · ${esc(note)}</div></div>
        <div style="display:flex;align-items:center;gap:6px"><button onclick="mExh(-1)" aria-label="Lower exhaustion">−</button><b style="width:24px;text-align:center;font-size:20px;color:var(--text-hi)">${exh}</b><button onclick="mExh(1)" aria-label="Raise exhaustion">+</button></div></div>
      <p class="m-note">Tap a condition's name on the Character tab to read what it does.</p>`;
  }
  function paintCond() { ensureModal('m-cond-modal').innerHTML = condBody(); }
  window.mOpenCond = function () { if (!currentChar || window._previewMode) return; paintCond(); openModal('m-cond-modal'); };
  window.mToggleCond = function (x) { try { toggleCondition(x); } catch (e) {} paintCond(); refresh(); };
  window.mExh = function (d) {
    const c = currentChar; if (!c) return;
    c.exhaustion = Math.max(0, Math.min(6, (parseInt(c.exhaustion, 10) || 0) + d));
    try { renderExhaustion(); } catch (e) {}
    try { recalcAll(); } catch (e) { if (typeof debouncedSave === 'function') debouncedSave(); }
    paintCond(); refresh();
  };

  window.mOpenRest = function () {
    if (!currentChar || window._previewMode) return;
    ensureModal('m-rest-modal').innerHTML = head('', 'Take a rest', 'm-rest-modal') + `
      <button class="m-rest" onclick="closeModal('m-rest-modal');mRest('short')"><b>Short Rest</b><span>Uses that come back on a Short Rest come back. You can spend Hit Dice next.</span></button>
      <button class="m-rest" onclick="closeModal('m-rest-modal');mRest('long')"><b>Long Rest</b><span>HP to full and everything that comes back on a Long Rest.</span></button>
      <div class="m-acts"><button class="m-btn" onclick="closeModal('m-rest-modal');mRest('dusk')">Dusk</button><button class="m-btn" onclick="closeModal('m-rest-modal');mRest('dawn')">Dawn</button></div>
      <p class="m-note">Dusk and Dawn bring back things that recharge at that time of day.</p>`;
    openModal('m-rest-modal');
  };
  window.mRest = function (kind) {
    try { if (typeof qpRest === 'function') qpRest(kind); else { const f = { short: 'doShortRest', long: 'doLongRest', dusk: 'doDuskReset', dawn: 'doDawnReset' }[kind]; if (typeof window[f] === 'function') window[f](); } } catch (e) { console.warn(e); }
    setTimeout(refresh, 120);
  };

  window.mSetLayout = function (v) {
    if (v === 'full') { tempFull = small(); if (!small()) setSheetPref('layout', null); }
    else { tempFull = false; setSheetPref('layout', v === 'phone' ? 'phone' : null); }
    const tp = $('theme-picker-panel'); if (tp) tp.classList.add('hidden');
    apply();
    if (tempFull && typeof toast === 'function') toast('Full sheet for now - the phone layout comes back next time you open the sheet. Or: palette button > Layout.', 'ok');
  };
  onSheetPrefsChange(() => { tempFull = false; apply(); });

  // ── turning pop-ups into bottom sheets ──────────────────────────────
  function closeOverlay(ov) {
    if (!ov) return;
    if (ov.classList.contains('modal-overlay') && ov.id) { closeModal(ov.id); return; }
    ov.dispatchEvent(new MouseEvent('click', { bubbles: true }));     // script-built pop-ups close on a backdrop click
  }
  // a window built as a column with one scrolling part keeps that part as its only scroller,
  // as long as what stays put leaves it a decent share of the screen
  function pickLayout(box) {
    const cs = getComputedStyle(box), kids = [...box.children].filter(k => k.offsetHeight && !/absolute|fixed/.test(getComputedStyle(k).position));
    const c = box.querySelector(':scope > .m-pickscroll') || (cs.display === 'flex' && cs.flexDirection === 'column' && kids.find(k => /auto|scroll/.test(k.style.overflowY || k.style.overflow || '')));
    if (!c) return;
    const rest = kids.reduce((n, k) => { if (k === c) return n; const m = getComputedStyle(k); return n + k.offsetHeight + (parseFloat(m.marginTop) || 0) + (parseFloat(m.marginBottom) || 0); }, 0);
    const room = window.innerHeight / (window.sheetZoom ? sheetZoom() : 1) - 20, on = rest < room * .6;
    c.classList.toggle('m-pickscroll', on); box.classList.toggle('m-pick', on);
    if (on) { c.classList.remove('m-unscroll'); if (rest + c.scrollHeight > room) box.classList.add('m-tall'); }
    else box.classList.remove('m-tall');
  }
  // the Save / Cancel row of a window that scrolls
  function stickyFoot(box) {
    if (box.classList.contains('m-pick')) { box.querySelectorAll('.m-sticky-foot').forEach(e => e.classList.remove('m-sticky-foot')); return; }
    if (box.querySelector('.m-sticky-foot')) return;
    let host = box, big;
    for (let i = 0; i < 2; i++) { big = [...host.children].filter(k => k.offsetHeight > 4 && !k.matches('.m-grab,.m-sticky-head')); if (big.length === 1 && big[0].children.length > 1) host = big[0]; else break; }
    const L = big.slice(-3).reverse(), prim = 'button.btn-primary, button.primary, button[style*="background:var(--accent)"]';
    const f = L.find(k => k.offsetHeight <= 84 && (k.matches(prim) || (k.querySelector(prim) && !k.querySelector('input, select, textarea, h2, h3') && [...k.querySelectorAll('button')].length <= 4)));
    if (!f || L.slice(0, L.indexOf(f)).some(k => k.offsetHeight > 40)) return;
    const bg = getComputedStyle(box).backgroundColor; if (bg && !/, 0\)$|transparent/.test(bg)) box.style.setProperty('--m-foot', bg);
    f.classList.add('m-sticky-foot');
  }
  function unscroll(box, quick) {
    pickLayout(box);
    // one scroller per sheet: inner boxes that scroll on their own just grow instead
    box.querySelectorAll(quick ? '[style*="overflow"]' : '*').forEach(el => {
      if (el.classList.contains('m-unscroll') || el.classList.contains('m-pickscroll') || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.closest('table') || (el.id || '').startsWith('fp-list-')) return;
      const cs = getComputedStyle(el);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2) el.classList.add('m-unscroll');
    });
    stickyFoot(box);
  }
  // a feat list opens under its search box: bring the box up so the list has room
  document.addEventListener('focusin', e => { const t = e.target; if (isOn() && t && /^fp-search-/.test(t.id || '')) setTimeout(() => { if (t.isConnected) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); });
  // windows redraw their insides as you use them
  let again = 0;
  document.addEventListener('click', e => {
    if (!isOn()) return; const box = e.target.closest && e.target.closest('.m-sheet-box'); if (!box) return;
    clearTimeout(again); again = setTimeout(() => { if (box.isConnected && box.offsetHeight) unscroll(box, true); }, 80);
  }, true);
  function sheetify(ov) {
    if (!isOn() || !ov) return;
    const kids = [...ov.children].filter(k => k.tagName !== 'SCRIPT' && k.tagName !== 'STYLE');
    const box = kids.find(k => k.classList.contains('modal-box') || k.classList.contains('modal')) || kids[kids.length - 1];
    if (!box) return;
    box.classList.add('m-sheet-box');
    if (!box.querySelector(':scope > .m-grab')) {
      const g = document.createElement('div'); g.className = 'm-grab'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<span></span>';
      box.insertBefore(g, box.firstChild);
      dragToClose(g, box, ov);
    }
    // the header row with the close button stays in view while the sheet scrolls
    const x = box.querySelector('.modal-close');
    if (x) {
      let h = x; while (h.parentElement && h.parentElement !== box) h = h.parentElement;
      if (h !== box && h.parentElement === box && h.offsetHeight < 110 && !h.classList.contains('m-sticky-head')) { h.classList.add('m-sticky-head'); dragToClose(h, box, ov); }
    }
    box.scrollTop = 0;
    unscroll(box);
    setTimeout(() => { if (box.isConnected) unscroll(box); }, 120);
    setTimeout(() => { if (box.isConnected) unscroll(box); }, 600);
  }
  // some windows are shown without going through openModal
  const shown = new MutationObserver(ms => ms.forEach(m => { const o = m.target; if (isOn() && !o.classList.contains('hidden') && !o.querySelector('.m-sheet-box')) { sheetify(o); syncLock(); } }));
  const watchOv = o => shown.observe(o, { attributes: true, attributeFilter: ['class'] });
  document.querySelectorAll('.modal-overlay').forEach(watchOv);
  function dragToClose(handle, box, ov) {
    let y0 = null, dy = 0;
    handle.addEventListener('pointerdown', e => {
      if (!isOn() || box.scrollTop > 0 || e.target.closest('button, input, select, textarea, a, .modal-close, [onclick], [role=button]')) return;   // capturing here would take a mouse click away from them
      y0 = e.clientY; dy = 0; box.style.transition = 'none';
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });
    handle.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); box.style.transform = dy ? `translateY(${dy}px)` : ''; });
    const end = () => {
      if (y0 == null) return; y0 = null;
      box.style.transition = 'transform .18s ease-out';
      if (dy > 90) { box.style.transform = 'translateY(100%)'; setTimeout(() => { box.style.transform = ''; box.style.transition = ''; closeOverlay(ov); }, 170); }
      else { box.style.transform = ''; setTimeout(() => { box.style.transition = ''; }, 200); }
    };
    handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  }
  function syncLock() {
    const open = !!document.querySelector('.modal-overlay:not(.hidden), .m-js-ov, #pdf-choice, #theme-picker-panel:not(.hidden)');
    root.classList.toggle('m-modal-open', isOn() && open);
    const bd = $('m-backdrop');
    if (bd) bd.classList.toggle('on', isOn() && !!document.querySelector('#pdf-choice, #theme-picker-panel:not(.hidden)'));
  }
  const isJsOverlay = el => el instanceof HTMLElement && el.parentElement === document.body && !el.classList.contains('modal-overlay')
    && el.style.position === 'fixed' && /inset:\s*0/.test(el.getAttribute('style') || '') && el.children.length >= 1;
  new MutationObserver(muts => {
    let touched = false;
    muts.forEach(m => {
      m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('modal-overlay')) watchOv(n); if (isJsOverlay(n)) { n.classList.add('m-js-ov'); sheetify(n); } });
      if (m.addedNodes.length || m.removedNodes.length) touched = true;
    });
    if (touched) syncLock();
  }).observe(document.body, { childList: true });

  // ═════════════════════════════════════════════════════════════════
  // STAGE 2: Play, Spells, Bag
  // ═════════════════════════════════════════════════════════════════
  const css2 = document.createElement('style');
  css2.id = 'phone-layout-css-2';
  const PLAY_ORDER = ['qp-c-action', 'qp-c-bonus-action', 'qp-c-reaction', 'qp-c-other-limited-abilities', 'qp-c-spell-slots', 'qp-c-resources', 'qp-c-stored-dice',
    'qp-c-takes-longer', 'qp-c-magic-items', 'qp-c-saving-throws', 'qp-c-ability-checks', 'qp-c-movement-ac'];
  const PLAY_FILTERS = [['all', 'All', null], ['action', 'Action', ['qp-c-action']], ['bonus', 'Bonus', ['qp-c-bonus-action']],
    ['reaction', 'React', ['qp-c-reaction']], ['resources', 'Resources', ['qp-c-resources', 'qp-c-spell-slots', 'qp-c-stored-dice']],
    ['checks', 'Checks', ['qp-c-saving-throws', 'qp-c-ability-checks']]];
  css2.textContent = `
/* shared phone list look */
.m-sec2 { margin: 0 0 20px; font-family: var(--font-ui); }
.m-sec2 > .m-h2 { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0 4px 8px; }
.m-sec2 > .m-h2 h2 { margin: 0; font-size: max(13px,var(--fmin,0px)); letter-spacing: calc(.1em*var(--track,1)); text-transform: var(--caps,uppercase); color: var(--accent); font-weight: 600; }
.m-sec2 > .m-h2 span { font-size: max(12px,var(--fmin,0px)); color: var(--text3); }
.m-box { border-radius: 14px; background: var(--bg2); border: 1px solid var(--border); overflow: hidden; }
.m-li { width: 100%; min-height: 56px; padding: 10px 14px !important; display: flex; align-items: center; gap: 12px; border-top: 1px solid var(--border) !important; color: var(--text) !important; text-align: left; font: inherit; background: none; cursor: pointer; }
.m-box > .m-li:first-child, .m-box > .m-lvl + .m-li { border-top: 0 !important; }
.m-li .m-lt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.m-li .m-ln { font-size: max(15px,var(--fmin,0px)); font-weight: 500; color: var(--text-hi); line-height: 1.25; }
.m-li .m-lm { font-size: max(13px,var(--fmin,0px)); color: var(--text2); line-height: 1.3; }
.m-li .m-lx { font-size: max(13px,var(--fmin,0px)); color: var(--accent); font-weight: 500; line-height: 1.3; }
.m-li .m-tag { flex: none; min-width: 24px; height: 24px; padding: 0 6px; border-radius: 6px; border: 1px solid var(--border2, var(--border)); color: var(--text2); font-size: max(12px,var(--fmin,0px)); font-weight: 600; display: inline-flex; align-items: center; justify-content: center; }
.m-li .m-pill2 { flex: none; font-size: max(12px,var(--fmin,0px)); padding: 3px 8px; border-radius: 8px; background: var(--accent-bg, var(--bg3)); color: var(--accent); font-weight: 600; }
.m-li .m-qty { flex: none; font-size: max(14px,var(--fmin,0px)); color: var(--text2); font-weight: 500; }
.m-lvl { display: flex; align-items: baseline; justify-content: space-between; padding: 8px 14px; background: var(--bg3); font-size: max(12px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); text-transform: var(--caps,uppercase); font-weight: 600; color: var(--text2); border-top: 1px solid var(--border); }
.m-box > .m-lvl:first-child { border-top: 0; }
.m-seg { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; padding: 4px; border-radius: 12px; background: var(--bg2); border: 1px solid var(--border); font-family: var(--font-ui); }
.m-seg button { height: 38px; border-radius: 9px !important; font-size: max(13px,var(--fmin,0px)); font-weight: 600; display: flex; align-items: center; justify-content: center; color: var(--text2) !important; text-align: center !important; background: none; border: 0; cursor: pointer; font-family: inherit; padding: 0 2px !important; }
.m-seg button.on { background: var(--accent) !important; color: var(--on-accent, #000) !important; }
/* narrow phones: let longer labels (Cantrips, Levelled) take the room they need */
@media (max-width: 399px) { .m-seg { grid-auto-columns: auto; } .m-seg button { padding: 0 6px !important; font-size: max(12.5px,var(--fmin,0px)); } }
.m-wide { width: 100%; min-height: 52px; border-radius: 14px !important; border: 1px solid var(--border2, var(--border)) !important; background: var(--bg3) !important; color: var(--text-hi) !important; font: 500 max(15px,var(--fmin,0px)) var(--font-ui); display: flex; align-items: center; justify-content: space-between; padding: 0 16px !important; cursor: pointer; }
.m-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; margin-bottom: 10px; }
.m-tile { border-radius: 12px; border: 1px solid var(--border); background: var(--bg2); padding: 8px 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 56px; text-align: center; }
.m-tile .m-k { font-size: max(11px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); color: var(--text2); font-weight: 600; text-transform: var(--caps,uppercase); }
.m-tile .m-v { font-size: 19px; font-weight: 700; color: var(--text-hi); line-height: 1.15; }
.m-tile .m-v small { font-size: max(13px,var(--fmin,0px)); color: var(--text2); font-weight: 500; }
.m-pips { display: inline-flex; gap: 6px; flex-wrap: wrap; }
.m-pips button { width: 28px; height: 28px; border-radius: 50% !important; border: 2px solid var(--accent) !important; background: transparent !important; padding: 0 !important; cursor: pointer; }
.m-pips button.on { background: var(--accent) !important; }
.m-search { display: flex; align-items: center; gap: 8px; height: 46px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg2); margin: 8px 0; }
.m-search input { flex: 1; min-width: 0; height: 42px; border: 0 !important; background: transparent !important; color: var(--text-hi); font-size: 16px !important; outline: none; box-shadow: none !important; padding: 0 !important; }
.m-sticky { position: sticky; top: -12px; z-index: 15; background: var(--bg); margin: -12px -12px 14px; padding: 12px 12px 10px; border-bottom: 1px solid var(--border); }
.m-empty { padding: 18px 14px; color: var(--text2); font-size: max(14px,var(--fmin,0px)); text-align: center; }

/* Play: what's out with you */
.m-with { border-radius: 14px; background: var(--bg2); border: 1px solid var(--border2, var(--border)); overflow: hidden; margin-bottom: 10px; }
.m-with-top { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 14px !important; min-height: 64px; color: var(--text) !important; }
.m-with-av { flex: none; width: 40px; height: 40px; border-radius: 50%; background: var(--accent-bg, var(--bg3)); border: 1px solid var(--border2, var(--border)); display: flex; align-items: center; justify-content: center; font-weight: 700; color: var(--accent); font-size: 17px; }
.m-with-ac { flex: none; width: 50px; height: 44px; border-radius: 10px; border: 1px solid var(--border); display: flex; flex-direction: column; align-items: center; justify-content: center; }
.m-with-ac .m-k { font-size: max(10px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); color: var(--text2); font-weight: 600; }
.m-with-ac b { font-size: 17px; color: var(--text-hi); line-height: 1; }
.m-with-row { display: flex; border-top: 1px solid var(--border); }
.m-with-row > button { flex: 1; min-width: 0; min-height: 52px; padding: 8px 14px !important; display: flex; flex-direction: column; justify-content: center; gap: 6px; color: var(--text) !important; }
.m-with-row > button + button { flex: none; width: 128px; border-left: 1px solid var(--border) !important; }
.m-with-row .m-hpl { display: flex; align-items: baseline; gap: 6px; }
.m-with-row .m-k { font-size: max(11px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); color: var(--text2); font-weight: 600; text-transform: var(--caps,uppercase); }
.m-with-row b { font-size: 18px; color: var(--text-hi); line-height: 1; }
.m-with-row .m-bar { display: block; height: 6px; border-radius: 3px; background: var(--bg); overflow: hidden; }
.m-with-row .m-bar > span { display: block; height: 100%; border-radius: inherit; }
.m-with-row .m-go { font-size: max(15px,var(--fmin,0px)); font-weight: 600; color: var(--accent); }
#m-play-head { font-family: var(--font-ui); }
#m-play-head .m-seg { margin-bottom: 14px; }
html:not(.m-ui) #m-play-head { display: none !important; }
html.m-ui #m-play-head { position: sticky; top: -12px; z-index: 15; background: var(--bg); margin: -12px -12px 14px; padding: 12px 12px 8px; }
html.m-ui #m-play-head .m-seg { margin-bottom: 0; overflow-x: auto; scrollbar-width: none; }
html.m-ui #m-play-head .m-seg::-webkit-scrollbar { display: none; }
#page-m-allies { font-family: var(--font-ui); }

/* Play: Quick Play as rows */
html.m-ui #qp-body { display: flex; flex-direction: column; gap: 18px; }
html.m-ui #qp-body .qp-cols, html.m-ui #qp-body .qp-side, html.m-ui #qp-body .qp-main, html.m-ui #qp-body .qp-mainA, html.m-ui #qp-body .qp-mainB,
html.m-ui #qp-body .qp-grid3, html.m-ui #qp-body .qp-grid2 { display: contents !important; }
${PLAY_ORDER.map((id, i) => `html.m-ui #${id} { order: ${i + 1}; }`).join('\n')}
${PLAY_FILTERS.filter(f => f[2]).map(([k, , ids]) => `html.m-ui #page-quickplay[data-mf="${k}"] #qp-body .qp-card:not(${ids.map(i => '#' + i).join(',')}) { display: none !important; }`).join('\n')}
html.m-ui #page-quickplay:not([data-mf="all"]) .m-with-sec { display: none; }
html.m-ui #qp-body .qp-card { margin: 0 !important; background: transparent !important; border: 0 !important; box-shadow: none !important; padding: 0 !important; }
html.m-ui #qp-body .qp-h { margin: 0 !important; display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 0 4px 8px !important; min-height: 32px; background: none !important; border: 0 !important; }
html.m-ui #qp-body .qp-ht { font-size: max(13px,var(--fmin,0px)) !important; letter-spacing: calc(.1em*var(--track,1)); text-transform: var(--caps,uppercase); color: var(--accent) !important; font-weight: 600; }
html.m-ui #qp-body .qp-hs { font-size: max(12px,var(--fmin,0px)) !important; color: var(--text3) !important; }
html.m-ui #qp-body .qp-cb { border-radius: 14px; background: var(--bg2) !important; border: 1px solid var(--border) !important; overflow: hidden; padding: 4px 14px 10px !important; }
html.m-ui #qp-body .qp-item { margin: 0 -14px !important; padding: 12px 14px !important; border: 0 !important; border-top: 1px solid var(--border) !important; border-radius: 0 !important; background: none !important; cursor: pointer; }
html.m-ui #qp-body .qp-cb > .qp-item:first-child { border-top: 0 !important; }
html.m-ui #qp-body .qp-item:active { background: var(--bg3) !important; }
/* in the row, the name and preview text open the row's sheet; their links work in the sheet */
html.m-ui #qp-body .qp-item .qp-name .qp-feat, html.m-ui #qp-body .qp-item .qp-text [onclick], html.m-ui #qp-body .qp-item .qp-itemtext [onclick], html.m-ui #qp-body .qp-item [data-glossary-term] { pointer-events: none; }
html.m-ui #qp-body .qp-item .qp-name { font-size: max(15px,var(--fmin,0px)) !important; font-weight: 500; color: var(--text-hi) !important; line-height: 1.3; }
html.m-ui #qp-body .qp-item .qp-text, html.m-ui #qp-body .qp-item .qp-itemtext { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: max(13px,var(--fmin,0px)) !important; color: var(--text2) !important; line-height: 1.4; margin-top: 2px; }
html.m-ui #qp-body .qp-item .qp-itemtext * { display: inline; margin: 0; padding: 0; font-size: inherit !important; }
html.m-ui #qp-body .qp-pip { width: 26px !important; height: 26px !important; }
/* a bigger invisible touch area round each dot, without making the dots bigger */
html.m-ui #qp-body .qp-pip { position: relative; }
html.m-ui #qp-body .qp-pip::after { content: ''; position: absolute; inset: -9px -4px; }
html.m-ui #qp-body .qp-mini { min-width: 40px; min-height: 36px; }
html.m-ui #qp-body .qp-spellsec { margin: 4px -14px 0; border-top: 1px solid var(--border); padding: 4px 14px 0; }
html.m-ui #qp-body .qp-spellsec > summary { min-height: 44px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: max(14px,var(--fmin,0px)); color: var(--text-hi); cursor: pointer; }
html.m-ui #qp-body .qp-table { width: 100%; }
.m-detail .qp-item { padding: 0 !important; margin: 0 !important; border: 0 !important; background: none !important; }
.m-detail .qp-name { font-size: max(13px,var(--fmin,0px)); color: var(--text2); margin-bottom: 10px; }
.m-detail .qp-text, .m-detail .qp-itemtext { font-size: max(15px,var(--fmin,0px)); line-height: 1.55; color: var(--text); }
.m-detail .qp-pips { display: inline-flex; gap: 8px; }
.m-detail .qp-pip { width: 32px; height: 32px; }
`;
  document.head.appendChild(css2);

  const hpBar = (cur, max) => { const pct = max ? Math.max(0, Math.min(100, Math.round(cur / max * 100))) : 0; return `<span class="m-bar"><span style="width:${pct}%;background:${hpColour(cur, max)}"></span></span>`; };
  let playFilter = (() => { try { const v = localStorage.getItem('m_play_filter') || 'all'; return PLAY_FILTERS.some(f => f[0] === v) ? v : (v === 'uses' ? 'resources' : 'all'); } catch (e) { return 'all'; } })();
  window.mPlayFilter = function (k) { playFilter = k; try { localStorage.setItem('m_play_filter', k); } catch (e) {} renderPlayHead(); const c = $('content'); if (c) c.scrollTop = 0; };
  function withYou() {
    if (!hasSheet()) return '';
    const cards = [];
    companions().forEach(x => cards.push(`<div class="m-with">
      <button class="m-with-top" onclick="switchPage('companion')"><span class="m-with-av" aria-hidden="true">${esc(x.name.charAt(0))}</span>
        <span class="m-lt" style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:600;color:var(--text-hi)">${esc(x.name)}</span><span style="font-size:max(13px,var(--fmin,0px));color:var(--text2)">${esc(x.sub || 'Companion')}</span></span>
        ${x.ac ? `<span class="m-with-ac"><span class="m-k">AC</span><b>${esc(x.ac)}</b></span>` : ''}</button>
      <div class="m-with-row"><button onclick="mOpenHP('comp', ${esc(JSON.stringify(x.id))})" aria-label="${esc(x.name)} hit points ${x.cur} of ${x.max}. Change"><span class="m-hpl"><span class="m-k">HP</span><b>${x.cur}</b><span style="font-size:max(13px,var(--fmin,0px));color:var(--text2)">/ ${x.max}${x.tmp ? ` +${x.tmp}` : ''}</span></span>${hpBar(x.cur, x.max)}</button>
        <button onclick="switchPage('companion')"><span class="m-k">Statblock</span><span class="m-go">Open</span></button></div></div>`));
    summons().forEach(x => cards.push(`<div class="m-with">
      <button class="m-with-top" onclick="switchPage('summon')"><span class="m-with-av" aria-hidden="true">${esc(String(x.name).charAt(0))}</span>
        <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:600;color:var(--text-hi)">${esc(x.name)}</span><span style="font-size:max(13px,var(--fmin,0px));color:var(--text2)">${esc(x.sub || 'Summon')}</span></span>
        ${x.ac !== '' ? `<span class="m-with-ac"><span class="m-k">AC</span><b>${esc(x.ac)}</b></span>` : ''}</button>
      <div class="m-with-row"><button onclick="mOpenHP('summon', ${esc(JSON.stringify(x.key))})" aria-label="${esc(x.name)} hit points ${x.cur} of ${x.max}. Change"><span class="m-hpl"><span class="m-k">HP</span><b>${x.cur}</b><span style="font-size:max(13px,var(--fmin,0px));color:var(--text2)">/ ${x.max}</span></span>${hpBar(x.cur, x.max)}</button>
        <button onclick="switchPage('summon')"><span class="m-k">Statblock</span><span class="m-go">Open</span></button></div></div>`));
    const ws = $('tab-wildshape');
    if (ws && ws.style.display !== 'none' && typeof getWildShapeUsesMax === 'function') {
      try {
        const max = getWildShapeUsesMax(), used = parseInt(currentChar._wsUsesUsed, 10) || 0, left = Math.max(0, max - used);
        const known = (currentChar._wsKnownForms || []).length, kmax = typeof getWildShapeKnownFormsMax === 'function' ? getWildShapeKnownFormsMax() : '';
        cards.push(`<div class="m-with">
          <button class="m-with-top" onclick="switchPage('wildshape')"><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:600;color:var(--text-hi)">Wild Shape</span><span style="font-size:max(13px,var(--fmin,0px));color:var(--text2)">${left} of ${max} uses left \u00b7 ${known}${kmax !== '' ? ' of ' + kmax : ''} forms known</span></span>${svg('chev', 18, 2)}</button>
          <div class="m-with-row"><button onclick="mUseWildShape()" ${left ? '' : 'disabled'}><span class="m-k">Bonus action</span><span class="m-go">${left ? 'Use Wild Shape' : 'No uses left'}</span></button>
            <button onclick="switchPage('wildshape')"><span class="m-k">Beasts</span><span class="m-go">Choose</span></button></div></div>`);
      } catch (e) { console.warn('[phone layout] wild shape', e); }
    }
    if (!cards.length) return '';
    return `<section class="m-sec2 m-with-sec"><div class="m-h2"><h2>With you</h2><span>tap to manage</span></div>${cards.join('')}</section>`;
  }
  window.mWithYou = withYou;
  window.mUseWildShape = function () {
    try { if (typeof useWildShape === 'function') useWildShape(); } catch (e) { console.warn(e); }
    renderAllies();
  };
  function renderPlayHead() {
    const page = $('page-quickplay'); if (!page || !isOn() || $('page-m-play')) return;
    let h = $('m-play-head');
    if (!h) { h = document.createElement('div'); h.id = 'm-play-head'; page.insertBefore(h, page.firstChild); }
    page.dataset.mf = playFilter;
    h.innerHTML = `<div class="m-seg" role="group" aria-label="Show">${PLAY_FILTERS.map(([k, l]) => `<button data-m-view class="${k === playFilter ? 'on' : ''}" aria-pressed="${k === playFilter}" onclick="mPlayFilter('${k}')">${l}</button>`).join('')}</div>`;
  }

  // tapping a row opens it as a sheet, at that row, with everything on it
  let detailAt = null;
  function detailFrom(at) {
    const card = $(at.card); if (!card) return null;
    const it = card.querySelectorAll('.qp-item')[at.i]; if (!it) return null;
    return { title: (it.querySelector('.qp-name')?.childNodes[0]?.textContent || it.querySelector('.qp-name')?.textContent || '').trim(), kick: card.querySelector('.qp-ht')?.textContent || '', node: it };
  }
  function paintDetail() {
    const d = detailAt && detailFrom(detailAt); if (!d) return false;
    const b = ensureModal('m-detail-modal'); b.classList.add('m-detail');
    const cl = d.node.cloneNode(true); cl.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    b.innerHTML = head(d.kick, d.title || 'Details', 'm-detail-modal');
    b.appendChild(cl);
    return true;
  }
  document.addEventListener('click', e => {
    if (!isOn()) return;
    const it = e.target.closest && e.target.closest('#qp-body .qp-item'); if (!it) return;
    if (e.target.closest('button, a, input, select, textarea, label, summary, details, .qp-feat, .qp-pip, .qp-mini, [onclick]:not(.qp-item)')) return;
    // the dice roller handles taps on dice, attack bonuses and the like
    if (document.body.classList.contains('dr-on') && e.target.closest('.dr-dice, .dr-satk, .dr-tag, .dr-cell, .dr-abcell, .qp-sm b')) return;
    const card = it.closest('.qp-card'); if (!card) return;
    detailAt = { card: card.id, i: [...card.querySelectorAll('.qp-item')].indexOf(it) };
    if (paintDetail()) openModal('m-detail-modal');
  }, true);

  // ── Spells ──────────────────────────────────────────────────────────
  let spFilter = 'all', spQuery = '';
  const timeLabel = t => { t = String(t || '').trim();
    if (/^1\s*a\b/i.test(t)) return 'Action'; if (/bns|bonus/i.test(t)) return 'Bonus action'; if (/\brea/i.test(t)) return 'Reaction';
    return t.replace(/\bmin\b/, 'minute').replace(/\bh\b/, 'hour'); };
  const rangeLabel = r => String(r || '').replace(/^S:\s*/, 'Self, ').replace(/-ft rad\b/, ' ft radius');
  function renderSpells() {
    const host = $('page-m-spells'); if (!host || !currentChar) return;
    let Q;
    try { Q = window._qpData = _qpBuild(); } catch (e) { host.innerHTML = `<div class="m-empty">Couldn't list the spells: ${esc(e.message)}</div>`; return; }
    // save DC and attack for each casting class, as Quick Play shows them
    let tiles = '';
    try {
      (typeof getAllSpellcastingClasses === 'function' ? getAllSpellcastingClasses() : []).forEach(x => {
        const m = abilityMod(Q.abs[x.ability] ?? 10);
        const nm = x.cls.charAt(0).toUpperCase() + x.cls.slice(1);
        tiles += `<div class="m-tile"><span class="m-k">${esc(nm)} DC</span><span class="m-v">${8 + Q.prof + m + (getSpellDCBonus() || 0)}</span></div><div class="m-tile"><span class="m-k">${esc(nm)} attack</span><span class="m-v">${_qpSign(Q.prof + m + (getSpellAtkBonus() || 0) - spellAtkPenalty())}</span></div>`;
      });
      if (nu()) tiles = `<div class="m-caststrip">${tiles}</div>`;
    } catch (e) {}
    const pips = (label, max, left, fn) => `<span class="m-pips">${[...Array(max)].map((_, i) => `<button class="${i < left ? 'on' : ''}" onclick="${fn(i < left)}" aria-label="${label}: ${i < left ? 'use a slot' : 'get a slot back'}"></button>`).join('')}</span>`;
    const slotRow = (label, sub, max, left, fn) => nu() ? `<div class="m-slot${sub ? ' w' : ''}${left ? '' : ' out'}"><span>${label}${sub}</span>${pips(label, max, left, fn)}</div>` : `<div class="m-li" style="cursor:default"><span class="m-lt"><span class="m-ln">${label}</span><span class="m-lm">${left} of ${max} left${sub}</span></span>
      <span class="m-pips">${[...Array(max)].map((_, i) => `<button class="${i < left ? 'on' : ''}" onclick="${fn(i < left)}" aria-label="${label}: ${i < left ? 'use a slot' : 'get a slot back'}"></button>`).join('')}</span></div>`;
    const slots = [];
    (Q.slots.levels || []).filter(l => l.max).forEach(l => { const left = l.max - (l.used || 0); slots.push(slotRow(`Level ${l.level}`, '', l.max, left, on => `qpSlot(${l.level}, ${on ? 1 : -1}, false)`)); });
    if (Q.slots.warlock?.max) { const w = Q.slots.warlock, left = w.max - (w.used || 0); slots.push(slotRow(`Pact slots \u00b7 level ${w.slotLevel}`, ' \u00b7 back on a Short Rest', w.max, left, on => `qpSlot(${w.slotLevel}, ${on ? 1 : -1}, true)`)); }
    const all = Q.spells.slice().sort((a, b) => a.level - b.level || String(a.name).localeCompare(String(b.name)));
    const keep = s => spFilter === 'all' || (spFilter === 'cantrip' && !s.level) || (spFilter === 'levelled' && s.level > 0) || (spFilter === 'ritual' && (s.ritualOnly || SRD_SPELL_LIST.find(x => x.key === s.key)?.ritual)) || (spFilter === 'conc' && s.conc);
    const list = all.filter(keep);
    let rows = '', lv = null;
    const slotLeft = {}; (Q.slots.levels || []).forEach(l => { if (l.max) slotLeft[l.level] = `${l.max - (l.used || 0)}/${l.max} slots`; });
    list.forEach(s => {
      if (s.level !== lv) { lv = s.level; rows += `<div class="m-lvl" data-lvl="${lv}"><span>${lv ? 'Level ' + lv : 'Cantrips'}</span><span>${lv ? (slotLeft[lv] || '') : 'at will'}</span></div>`; }
      const sp = SRD_SPELL_LIST.find(x => x.key === s.key) || {};
      let math = ''; try { math = (s.stored || s.scroll) ? '' : (_qpSpellMathHtml(s.key, (_qp.up[s.key] > s.level) ? _qp.up[s.key] : (s.pact || s.level)) || ''); } catch (e) {}
      const meta = [timeLabel(sp.time), rangeLabel(sp.range), s.pact ? `cast at ${s.pact}` : '', s.source].filter(Boolean).join(' \u00b7 ');
      const tags = (s.conc ? '<span class="m-tag" title="Concentration">C</span>' : '') + ((s.ritualOnly || sp.ritual) ? '<span class="m-tag" title="Ritual">R</span>' : '');
      const act = (window._previewMode) ? '' : s.scroll ? `<button class="m-tag" style="height:36px;padding:0 10px" onclick="event.stopPropagation();readSpellScroll('${esc(s.scroll.uid)}')">Read</button>`
        : s.stored ? `<button class="m-tag" style="height:36px;padding:0 10px" ${s.stored.canCast ? '' : 'disabled'} onclick="event.stopPropagation();castStoredSpell('${esc(s.stored.uid)}','${esc(s.stored.id)}')">Cast</button>` : '';
      rows += `<button class="m-li" data-name="${esc(String(s.name).toLowerCase())}" onclick="openSpellDetailModal('${esc(s.key)}')"><span class="m-lt"><span class="m-ln">${esc(typeof _qpSpellName === 'function' ? String(_qpSpellName(s)).replace(/<[^>]+>/g, '') : s.name)}</span><span class="m-lm">${esc(meta)}</span>${math ? `<span class="m-lx">${math}</span>` : ''}</span>${tags}${act}</button>`;
    });
    const seg = [['all', 'All'], ['cantrip', 'Cantrips'], ['levelled', 'Levelled'], ['ritual', 'Ritual'], ['conc', 'Conc.']]
      .map(([k, l]) => `<button data-m-view class="${k === spFilter ? 'on' : ''}" aria-pressed="${k === spFilter}" onclick="mSpellFilter('${k}')">${l}</button>`).join('');
    host.innerHTML = `
      ${tiles ? (nu() ? tiles : `<div class="m-tiles">${tiles}</div>`) : ''}
      ${slots.length ? `<section class="m-sec2"><div class="m-h2"><h2>Spell slots</h2><span>tap a dot to use one</span></div><div class="${nu() ? 'm-slots' : 'm-box'}">${slots.join('')}</div></section>` : ''}
      <div class="m-sticky"><div class="m-seg" role="group" aria-label="Show">${seg}</div>
        <div class="m-search">${svg('search', 18, 2)}<label for="m-spell-q" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Search spells</label><input id="m-spell-q" data-m-view-input type="search" placeholder="Search ${all.length} spells" value="${esc(spQuery)}" oninput="mSpellSearch(this.value)" autocomplete="off"></div></div>
      <section class="m-sec2"><div class="m-box" id="m-spell-list">${rows || `<div class="m-empty">${all.length ? 'No spells match.' : 'No spells to cast.'}</div>`}</div></section>
      <button class="m-wide" onclick="switchPage('spells')"><span>All spells: prepare, learn and swap</span>${svg('chev', 18, 2)}</button>`;
    if (spQuery) window.mSpellSearch(spQuery, true);
  }
  window.mSpellFilter = function (k) { spFilter = k; renderSpells(); };
  window.mSpellSearch = function (v, quiet) {
    spQuery = String(v || ''); const q = spQuery.trim().toLowerCase();
    const box = $('m-spell-list'); if (!box) return;
    let lvl = null, any = {};
    box.querySelectorAll('.m-li').forEach(r => { const on = !q || r.dataset.name.includes(q); r.style.display = on ? '' : 'none'; });
    box.querySelectorAll('.m-lvl').forEach(h => { let n = h.nextElementSibling, vis = false; while (n && !n.classList.contains('m-lvl')) { if (n.style.display !== 'none') vis = true; n = n.nextElementSibling; } h.style.display = vis ? '' : 'none'; });
  };

  // ── Bag ─────────────────────────────────────────────────────────────
  function renderBag() {
    const host = $('page-m-bag'); if (!host || !currentChar) return;
    const c = currentChar;
    try { if (typeof ensureWeaponData === 'function') ensureWeaponData(); if (typeof ensureMagicItems === 'function') ensureMagicItems(); } catch (e) {}
    const cur = c.currency || {};
    const nm = it => (typeof getItemDisplayName === 'function' ? getItemDisplayName(it) : (it.customName || it.name || 'Item'));
    const rar = it => { const r = typeof getEffectiveItemRarity === 'function' ? getEffectiveItemRarity(it) : it.rarity; return r ? r.charAt(0).toUpperCase() + r.slice(1) : ''; };
    const row = (name, meta, fn, extra = '') => `<button class="m-li" onclick="${fn}"><span class="m-lt"><span class="m-ln">${esc(name)}</span>${meta ? `<span class="m-lm">${esc(meta)}</span>` : ''}</span>${extra}</button>`;
    const qty = q => (q || 1) > 1 ? `<span class="m-qty">\u00d7${q}</span>` : '';
    const mis = (c.magicItems || []).map((it, i) => ({ it, i }));
    const att = mis.filter(x => x.it.attuned);
    const magicW = new Set(mis.filter(x => x.it.isWeapon).map(x => nm(x.it).toLowerCase().trim()));
    const magicA = new Set(mis.filter(x => x.it.isArmour).map(x => nm(x.it).toLowerCase().trim()));
    const weapons = [], armour = [], magic = [], gear = [];
    (c.weapons || []).forEach((w, i) => { if (w._fromMagicItem || magicW.has(String(w.name || '').toLowerCase().trim())) return;
      weapons.push(row(w.name || 'Weapon', [w.equipped ? '' : 'not equipped', w.weight].filter(Boolean).join(' \u00b7 '), `openWeaponDetail(${i})`, (w.equipped ? '<span class="m-pill2">Equipped</span>' : '') + qty(w.qty))); });
    (c.armorOwned || []).forEach((a, i) => { if (magicA.has(String(a.name || '').toLowerCase().trim())) return;
      armour.push(row(a.name || 'Armour', a.weight || '', `openArmorDetail(${i})`, (a.worn ? '<span class="m-pill2">Worn</span>' : '') + qty(a.qty))); });
    mis.forEach(({ it, i }) => {
      const meta = [rar(it), it.type, it.attunement ? (it.attuned ? 'attuned' : 'needs attunement') : ''].filter(Boolean).join(' \u00b7 ');
      const r = row(nm(it), meta, `openMagicItemDetailModal(currentChar.magicItems[${i}])`, (it.equipped ? '<span class="m-pill2">Equipped</span>' : '') + qty(it.quantity));
      if (it.isWeapon && !it.isAmmo) weapons.push(r); else if (it.isArmour) armour.push(r); else magic.push(r);
    });
    (c.equipment || []).forEach((g, i) => gear.push(row(g.name || 'Item', g.weight || '', `openGearEditModal(${i})`, qty(g.qty))));
    const sec = (t, n, rows) => rows.length ? `<section class="m-sec2"><div class="m-h2"><h2>${t}</h2><span>${n}</span></div><div class="m-box">${rows.join('')}</div></section>` : '';
    const coins = ['pp', 'gp', 'ep', 'sp', 'cp'].map(k => `<div class="m-tile"><span class="m-k">${k}</span><span class="m-v">${(parseInt(cur[k], 10) || 0).toLocaleString('en-GB')}</span></div>`).join('');
    host.innerHTML = `
      <section class="m-sec2"><div class="m-h2"><h2>Coin</h2><span></span></div><div class="m-tiles" style="grid-template-columns:repeat(5,minmax(0,1fr))">${coins}</div></section>
      ${sec('Attuned', `${att.length} attuned`, att.map(({ it, i }) => row(nm(it), [rar(it), it.type].filter(Boolean).join(' \u00b7 '), `openMagicItemDetailModal(currentChar.magicItems[${i}])`)))}
      ${sec('Weapons', weapons.length + '', weapons)}
      ${sec('Armour', armour.length + '', armour)}
      ${sec('Magic items', magic.length + '', magic)}
      ${sec('Gear', gear.length + '', gear)}
      ${!weapons.length && !armour.length && !magic.length && !gear.length ? '<div class="m-empty">Nothing carried yet.</div>' : ''}
      <button class="m-wide" onclick="switchPage('inventory')"><span>Edit inventory: add, equip, weights, containers</span>${svg('chev', 18, 2)}</button>`;
  }
  window.mRenderSpells = renderSpells; window.mRenderBag = renderBag;

  // ═════════════════════════════════════════════════════════════════
  // STAGE 3: Character, Parties, DM panel
  // ═════════════════════════════════════════════════════════════════
  const css3 = document.createElement('style');
  css3.id = 'phone-layout-css-3';
  css3.textContent = `
#m-char-in button, #m-party button, #m-dm button { font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0; cursor: pointer; text-align: left; -webkit-tap-highlight-color: transparent; }
.m-abil { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 10px; }
.m-ab { border-radius: 14px; background: var(--bg2); border: 1px solid var(--border); padding: 10px 4px 8px; display: flex; flex-direction: column; align-items: center; gap: 1px; }
.m-ab .m-k { font-size: max(12px,var(--fmin,0px)); letter-spacing: calc(.1em*var(--track,1)); color: var(--text2); font-weight: 600; }
.m-ab .m-mod { font-size: 26px; font-weight: 700; color: var(--text-hi); line-height: 1.1; }
.m-ab .m-sc { font-size: max(13px,var(--fmin,0px)); color: var(--text3); }
.m-ab .m-sv { margin-top: 4px; font-size: max(12px,var(--fmin,0px)); font-weight: 600; padding: 2px 8px; border-radius: 8px; color: var(--text2); }
.m-ab .m-sv.on { background: var(--accent-bg, var(--bg3)); color: var(--accent); }
.m-skills { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.m-sk { min-height: 46px; padding: 8px 12px; display: flex; align-items: center; gap: 8px; border-top: 1px solid var(--border); }
.m-sk:nth-child(-n+2) { border-top: 0; }
.m-sk:nth-child(even) { border-left: 1px solid var(--border); }
.m-sk .m-dot { flex: none; width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid var(--border2, var(--border)); }
.m-sk .m-dot.p { background: var(--accent); border-color: var(--accent); }
.m-sk .m-dot.x { background: var(--accent); border-color: var(--accent); box-shadow: 0 0 0 2px var(--bg2), 0 0 0 3.5px var(--accent); }
.m-sk .m-skn { flex: 1; min-width: 0; font-size: max(14px,var(--fmin,0px)); color: var(--text); line-height: 1.2; }
.m-sk .m-skn small { font-size: max(11px,var(--fmin,0px)); color: var(--text3); }
.m-sk .m-skv { font-size: max(15px,var(--fmin,0px)); font-weight: 700; color: var(--text-hi); }
.m-dl { display: flex; gap: 12px; align-items: baseline; padding: 12px 14px; border-top: 1px solid var(--border); }
.m-box > .m-dl:first-child { border-top: 0; }
.m-dl dt { flex: none; width: 104px; font-size: max(13px,var(--fmin,0px)); color: var(--text2); }
.m-dl dd { margin: 0; flex: 1; min-width: 0; font-size: max(15px,var(--fmin,0px)); color: var(--text-hi); overflow-wrap: anywhere; }
.m-pc { width: 100%; border-radius: 16px; background: var(--bg2); border: 1px solid var(--border); padding: 12px 14px !important; display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px; color: var(--text) !important; }
.m-pc.me { border-color: var(--border2, var(--accent)); }
.m-pc.dead { opacity: .6; }
.m-pc-r { display: flex; align-items: center; gap: 12px; width: 100%; }
.m-pc-av { flex: none; width: 44px; height: 44px; border-radius: 50%; background: var(--accent-bg, var(--bg3)); border: 1px solid var(--border2, var(--border)); display: flex; align-items: center; justify-content: center; font-weight: 700; color: var(--accent); font-size: 18px; background-size: cover; background-position: center; }
.m-pc-n { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.m-pc-n b { font-size: 17px; color: var(--text-hi); line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-pc-n span { font-size: max(13px,var(--fmin,0px)); color: var(--text2); line-height: 1.3; }
.m-pc-ac { flex: none; width: 52px; height: 44px; border-radius: 10px; border: 1px solid var(--border); display: flex; flex-direction: column; align-items: center; justify-content: center; }
.m-pc-ac span { font-size: max(10px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); color: var(--text2); font-weight: 600; }
.m-pc-ac b { font-size: 17px; color: var(--text-hi); line-height: 1; }
.m-pc-hp { display: flex; align-items: center; gap: 10px; width: 100%; }
.m-pc-hp .m-bar { flex: 1; height: 8px; display: block; border-radius: 4px; background: var(--bg); overflow: hidden; }
.m-pc-hp .m-bar > span { display: block; height: 100%; border-radius: inherit; }
.m-pc-hp b { flex: none; font-size: max(14px,var(--fmin,0px)); color: var(--text-hi); }
.m-pc-hp b small { font-size: max(13px,var(--fmin,0px)); color: var(--text2); font-weight: 400; }
.m-chips2 { display: flex; flex-wrap: wrap; gap: 6px; }
.m-chips2 span { min-height: 26px; padding: 3px 10px; border-radius: 13px; font-size: max(12px,var(--fmin,0px)); font-weight: 600; background: var(--red-bg, var(--bg3)); color: var(--text-hi); border: 1px solid var(--red); display: inline-flex; align-items: center; }
.m-chips2 span.soft { border-color: var(--border2, var(--border)); background: var(--bg3); }
.m-camp { width: 100%; min-height: 52px; border-radius: 12px !important; border: 1px solid var(--border2, var(--border)) !important; background: var(--bg3) !important; padding: 6px 12px !important; display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.m-camp .m-ct { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.m-camp .m-ct span { font-size: max(11px,var(--fmin,0px)); letter-spacing: calc(.08em*var(--track,1)); text-transform: var(--caps,uppercase); color: var(--accent); font-weight: 600; }
.m-camp .m-ct b { font-size: max(15px,var(--fmin,0px)); line-height: 1.25; color: var(--text-hi); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.m-gh { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 14px 4px 8px; }
.m-gh h2 { margin: 0; font-size: max(13px,var(--fmin,0px)); letter-spacing: calc(.1em*var(--track,1)); text-transform: var(--caps,uppercase); font-weight: 600; color: var(--accent); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.m-gh span { flex: none; font-size: max(12px,var(--fmin,0px)); color: var(--text3); }
html.m-ui #page-party-overview:not(.m-full) #party-overview-body { display: none !important; }
html.m-ui #dm-pane-party:not(.m-full) #dm-hp-glance, html.m-ui #dm-pane-party:not(.m-full) #dm-char-list { display: none !important; }
html.m-ui #page-party-overview:not(.m-full) > div > div:first-child p, html.m-ui #page-party-overview:not(.m-full) .po-intro { display: none; }
/* DM panel tabs wrap instead of scrolling sideways */
html.m-ui #dm-content > div:first-child { flex-wrap: wrap !important; overflow: visible !important; gap: 4px !important; border-bottom: 0 !important; }
html.m-ui #dm-content > div:first-child > .dm-tab { flex: 1 1 30%; min-height: 40px; border-radius: 10px !important; border: 1px solid var(--border) !important; }
html.m-ui #dm-content > div:first-child > .dm-tab.active { border-color: var(--accent) !important; }
html.m-ui #page-dm > div { padding: 0 !important; }
`;
  document.head.appendChild(css3);

  // ── Character ───────────────────────────────────────────────────────
  function renderChar() {
    const host = $('m-char-in') || $('page-m-char'); if (!host || !currentChar) return;
    const c = currentChar;
    try { ['renderSavesBlock', 'renderSkillsBlock'].forEach(fn => { if (typeof window[fn] === 'function') window[fn](); }); } catch (e) {}
    const abs = (typeof getAbilities === 'function') ? getAbilities() : (c.abilities || {});
    const sign = n => (n >= 0 ? '+' : '') + n;
    const AB = [['str', 'STR'], ['dex', 'DEX'], ['con', 'CON'], ['int', 'INT'], ['wis', 'WIS'], ['cha', 'CHA']];
    const abil = AB.map(([k, l]) => {
      const sc = abs[k] ?? 10, mod = typeof abilityMod === 'function' ? abilityMod(sc) : Math.floor((sc - 10) / 2);
      const sv = txt('save-val-' + k) || sign(mod), prof = $('save-dot-' + k)?.classList.contains('prof');
      return `<div class="m-ab"><span class="m-k">${l}</span><span class="m-mod">${esc(sign(mod))}</span><span class="m-sc">${esc(sc)}</span><span class="m-sv ${prof ? 'on' : ''}">Save ${esc(sv)}</span></div>`;
    }).join('');
    const skills = (typeof SKILLS !== 'undefined' ? SKILLS : []).slice().sort((a, b) => a.name.localeCompare(b.name)).map(sk => {
      const v = txt('skill-val-' + sk.key);
      const x = $('skill-exp-dot-' + sk.key)?.classList.contains('expert'), p = $('skill-prof-dot-' + sk.key)?.classList.contains('prof');
      return `<div class="m-sk${x || p ? ' pr' : ''}"><span class="m-dot ${x ? 'x' : p ? 'p' : ''}" aria-hidden="true"></span><span class="m-skn">${esc(sk.name)} <small>${esc(String(sk.ability || '').toUpperCase())}</small></span><span class="m-skv">${esc(v)}</span>${x || p ? `<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${x ? 'expertise' : 'proficient'}</span>` : ''}</div>`;
    }).join('');
    let prof = ''; try { prof = sign(getProf()); } catch (e) {}
    const pp = txt('qs-pp');
    // feats: from feat slots and any granted directly
    const seen = new Set(), feats = [];
    const times = {};
    Object.values(c.featSlots || {}).forEach(s => { if (s?.feat) { times[s.feat] = (times[s.feat] || 0) + 1; if (!seen.has(s.feat)) { seen.add(s.feat); feats.push(s.feat); } } });
    (c.feats || []).forEach(f => { const n = f?.name || f; if (n && !seen.has(n)) { seen.add(n); feats.push(n); } });
    const featRows = feats.map(n => `<button class="m-li" onclick="openFeatInfoModal(${esc(JSON.stringify(n))})"><span class="m-lt"><span class="m-ln">${esc(n)}${times[n] > 1 ? ` <small style="color:var(--text2);font-weight:400">×${times[n]}</small>` : ''}</span></span>${svg('chev', 18, 2)}</button>`).join('');
    const race = c.race ? ((typeof SRD_RACES !== 'undefined' && SRD_RACES[c.race]?.name) || c.race) : '';
    const bg = c.background ? ((typeof SRD_BACKGROUNDS !== 'undefined' && SRD_BACKGROUNDS[c.background]?.name) || c.background) : '';
    const langs = String(c.languages || '').split(/\n|,/).map(x => x.trim()).filter(Boolean).map(x => x.charAt(0).toUpperCase() + x.slice(1)).join(', ');
    const about = [['Species', race], ['Background', bg], ['Alignment', c.alignment], ['Languages', langs], ['Tools', String(c.proficiencies || '').replace(/\n/g, ', ')], ['Player', c.playerName]].filter(([, v]) => v);
    host.innerHTML = `
      <div class="m-abil">${abil}</div>
      <div class="m-tiles">${prof ? `<div class="m-tile"><span class="m-k">Proficiency</span><span class="m-v">${esc(prof)}</span></div>` : ''}${pp ? `<div class="m-tile"><span class="m-k">Passive Perception</span><span class="m-v">${esc(pp)}</span></div>` : ''}<div class="m-tile"><span class="m-k">Level</span><span class="m-v">${esc(typeof getLevel === 'function' ? getLevel() : '')}</span></div></div>
      <section class="m-sec2"><div class="m-h2"><h2>Skills</h2><span>${nu() ? 'ringed = expertise' : 'filled = proficient, ringed = expertise'}</span></div><div class="m-box m-skills">${skills}</div></section>
      ${featRows ? `<section class="m-sec2"><div class="m-h2"><h2>Feats</h2><span>tap for the full text</span></div><div class="m-box">${featRows}</div></section>` : ''}
      ${about.length ? `<section class="m-sec2"><div class="m-h2"><h2>About</h2><span></span></div><dl class="m-box" style="margin:0">${about.map(([k, v]) => `<div class="m-dl"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>` : ''}
      <section class="m-sec2"><div class="m-box">
        <button class="m-li" onclick="switchPage('features')"><span class="m-lt"><span class="m-ln">Features &amp; traits</span><span class="m-lm">Class, subclass and species</span></span>${svg('chev', 18, 2)}</button>
        <button class="m-li" onclick="switchPage('background')"><span class="m-lt"><span class="m-ln">Background &amp; story</span><span class="m-lm">Personality, backstory, notes</span></span>${svg('chev', 18, 2)}</button>
      </div></section>
      ${$('m-char-in') ? '' : `<button class="m-wide" onclick="switchPage('main')"><span>Full sheet: edit scores, HP, AC, proficiencies</span>${svg('chev', 18, 2)}</button>`}`;
  }
  window.mRenderChar = renderChar;

  // ── shared: who's in which party ────────────────────────────────────
  // Party Overview and the DM panel already fetch every character and the
  // campaign list; the phone lists reuse what they fetched.
  let lastChars = null, lastCamps = null;
  (function stash() {
    const fac = window.fetchAllCharacters;
    if (typeof fac === 'function') window.fetchAllCharacters = async function () { const r = await fac.apply(this, arguments); lastChars = r; return r; };
    try {
      if (typeof Store !== 'undefined' && typeof Store.getFile === 'function' && !Store.getFile._mStash) {
        const g = Store.getFile;
        Store.getFile = async function (name) { const r = await g.apply(this, arguments); if (name === '_dm.json') lastCamps = r?.content?.campaigns || null; return r; };
        Store.getFile._mStash = true;
      }
    } catch (e) {}
  })();
  const camps = () => lastCamps || ((typeof _dmCampaigns !== 'undefined' && _dmCampaigns && _dmCampaigns.length) ? _dmCampaigns : null) || (typeof DEFAULT_CAMPAIGNS !== 'undefined' ? DEFAULT_CAMPAIGNS : []);
  let campsAsked = false;
  function needCamps(then) {
    if (lastCamps || campsAsked || typeof Store === 'undefined') return;
    campsAsked = true;
    Store.read('_dm.json').then(r => { lastCamps = r?.content?.campaigns || null; then(); }).catch(() => {});
  }
  const groupsOf = chars => { try { return groupCharsByCampaign(chars, camps()); } catch (e) { return [{ id: '', name: 'Characters', chars }]; } };
  const capF = s => s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '';
  const clsOf = c => { const cl = (c.classes || []).filter(e => e.class); if (cl.length) { const s = cl.map(e => `${(typeof SRD_CLASSES !== 'undefined' && SRD_CLASSES[String(e.class).toLowerCase()]?.name) || capF(e.class)} ${e.levels?.length || 0}`).join(' / '); return cl.length === 1 && cl[0].subclass ? s + ' · ' + cl[0].subclass : s; } return `${capF(c.class)} ${c.level || ''}`.trim(); };
  function pcCard(id, c, fn, opts = {}) {
    const cur = parseInt(c.hp_current, 10) || 0, max = parseInt(c.hp_max, 10) || 0;
    const chips = [];
    if (c.deceased) chips.push('<span>Dead</span>');
    else if (cur <= 0 && max > 0) { const ds = c.death_saves || {}; chips.push(`<span>Dying · ${ds.successes || 0}/${ds.failures || 0}</span>`); }
    (c.conditions || []).forEach(x => chips.push(`<span>${esc(x)}</span>`));
    if ((parseInt(c.exhaustion, 10) || 0) > 0) chips.push(`<span class="soft">Exhaustion ${parseInt(c.exhaustion, 10)}</span>`);
    const tok = tokenSrc(c);
    const name = typeof stripNameMarkup === 'function' ? stripNameMarkup(c.charName || id) : (c.charName || id);
    return `<button class="m-pc ${opts.me ? 'me' : ''} ${c.deceased ? 'dead' : ''}" onclick="${fn}">
      <span class="m-pc-r"><span class="m-pc-av" aria-hidden="true" ${tok ? `style="background-image:url('${esc(tok.replace(/'/g, '%27'))}')"` : ''}>${tok ? '' : esc(String(name).charAt(0))}</span>
        <span class="m-pc-n"><b>${esc(name)}${opts.me ? ' <small style="font-size:max(12px,var(--fmin,0px));color:var(--accent)">· You</small>' : ''}</b><span>${esc(clsOf(c))}${c.playerName ? ' · ' + esc(c.playerName) : ''}</span></span>
        ${c.ac ? `<span class="m-pc-ac"><span>AC</span><b>${esc(c.ac)}</b></span>` : ''}</span>
      <span class="m-pc-hp">${hpBar(cur, max)}<b>${cur} <small>/ ${max}</small></b></span>
      ${chips.length ? `<span class="m-chips2">${chips.join('')}</span>` : ''}</button>`;
  }
  const groupHead = (g) => { const cur = g.chars.reduce((s, x) => s + (parseInt(x.char.hp_current, 10) || 0), 0), max = g.chars.reduce((s, x) => s + (parseInt(x.char.hp_max, 10) || 0), 0);
    return `<div class="m-gh"><h2 ${g.color ? `style="color:${esc(g.color)}"` : ''}>${esc(g.name || 'No party')}</h2><span>${g.chars.length} · HP ${max ? Math.round(cur / max * 100) : 0}%</span></div>`; };

  // ── Parties (player view) ───────────────────────────────────────────
  function renderParty() {
    const page = $('page-party-overview'); if (!page || !isOn()) return;
    let h = $('m-party');
    if (!h) { h = document.createElement('div'); h.id = 'm-party'; h.style.fontFamily = 'var(--font-ui)'; page.insertBefore(h, page.firstChild); }
    if (!lastChars) { h.innerHTML = '<div class="m-empty">Loading the parties…</div>'; return; }
    needCamps(renderParty);
    const vis = lastChars.filter(({ char }) => !char.hideFromPartyView);
    let gs = groupsOf(vis).filter(g => g.chars.length);
    const mine = currentChar?._campaign;
    gs.sort((a, b) => (b.id === mine) - (a.id === mine));
    const full = page.classList.contains('m-full');
    h.innerHTML = gs.map(g => groupHead(g) + g.chars.map(({ id, char }) => pcCard(id, char, `previewCharacterSheet('${esc(id)}')`, { me: currentChar && id === currentChar.id && !window._previewMode })).join('')).join('')
      + `<p class="m-note" style="font-size:max(13px,var(--fmin,0px));color:var(--text2);margin:6px 4px 14px">Tap a character to open their sheet, read-only.</p>
      <button class="m-wide" onclick="mPartyFull()"><span>${full ? 'Hide' : 'Show'} full party cards: coin, items, gear</span>${svg('chev', 18, 2)}</button>`;
  }
  window.mPartyFull = function () { const p = $('page-party-overview'); if (p) p.classList.toggle('m-full'); renderParty(); };

  // ── DM panel: Party tab ─────────────────────────────────────────────
  let dmCamp = (() => { try { return localStorage.getItem('m_dm_camp') || ''; } catch (e) { return ''; } })();
  let dmSel = null, dmAmt = '';
  const dmCache = () => (typeof _partyCharCache !== 'undefined' ? _partyCharCache : {}) || {};
  const dmGroups = () => (typeof _dmLastGroups !== 'undefined' && _dmLastGroups) ? _dmLastGroups : (lastChars ? groupsOf(lastChars) : []);
  function renderDm() {
    const pane = $('dm-pane-party'); if (!pane || !isOn()) return;
    let h = $('m-dm');
    if (!h) { h = document.createElement('div'); h.id = 'm-dm'; h.style.fontFamily = 'var(--font-ui)'; const g = $('dm-hp-glance'); pane.insertBefore(h, g || pane.firstChild); }
    const gs = dmGroups().filter(g => g.chars.length);
    if (!gs.length) { h.innerHTML = '<div class="m-empty">Loading the party…</div>'; return; }
    let g = gs.find(x => (x.id || '') === dmCamp) || gs[0]; dmCamp = g.id || '';
    const cache = dmCache();
    const full = pane.classList.contains('m-full');
    h.innerHTML = `<button class="m-camp" onclick="mDmCamps()" aria-label="Campaign: ${esc(g.name)}. Change campaign"><span class="m-ct"><span>Campaign</span><b>${esc(g.name || 'No party')}</b></span>${svg('chev', 18, 2)}</button>
      ${groupHead(g)}
      ${g.chars.map(({ id, char }) => pcCard(id, cache[id] || char, `mDmOpen('${esc(id)}')`)).join('')}
      <button class="m-wide" onclick="mDmFull()" style="margin-top:4px"><span>${full ? 'Hide' : 'Show'} full DM cards: slots, coin, inventory, notes</span>${svg('chev', 18, 2)}</button>`;
  }
  window.mDmFull = function () { const p = $('dm-pane-party'); if (p) p.classList.toggle('m-full'); renderDm(); };
  window.mDmCamps = function () {
    const gs = dmGroups();
    ensureModal('m-dmcamp-modal').innerHTML = head('DM', 'Choose a campaign', 'm-dmcamp-modal') + gs.map(g => `<button class="m-rest" style="flex-direction:row;align-items:center;gap:12px;${(g.id || '') === dmCamp ? 'border-color:var(--accent) !important' : ''}" onclick="mDmPickCamp(${esc(JSON.stringify(g.id || ''))})"><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><b style="font-size:max(15px,var(--fmin,0px))">${esc(g.name || 'No party')}</b><span>${g.chars.length} characters</span></span></button>`).join('');
    openModal('m-dmcamp-modal');
  };
  window.mDmPickCamp = function (id) { dmCamp = id; try { localStorage.setItem('m_dm_camp', id); } catch (e) {} closeModal('m-dmcamp-modal'); renderDm(); };
  function dmChar(id) { return dmCache()[id] || dmGroups().flatMap(g => g.chars).find(x => x.id === id)?.char; }
  function dmBody() {
    const c = dmChar(dmSel); if (!c) return '';
    const cur = parseInt(c.hp_current, 10) || 0, max = parseInt(c.hp_max, 10) || 0;
    const n = parseInt(dmAmt, 10) || 0;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(k => `<button onclick="mDmKey('${k}')">${k}</button>`).join('')
      + `<button onclick="mDmKey('C')" aria-label="Clear">C</button><button onclick="mDmKey('0')">0</button><button onclick="mDmKey('D')" aria-label="Delete">⌫</button>`;
    let ds = '';
    if (cur <= 0 && max > 0 && !c.deceased) {
      const rules = typeof getDeathSaveRules === 'function' ? getDeathSaveRules(c) : { max: 3 }, d = c.death_saves || {};
      const dots = (type, k) => Array.from({ length: rules.max }, (_, i) => `<button class="${i < k ? 'on' : ''}" aria-pressed="${i < k}" aria-label="${type} ${i + 1}" onclick="mDmDeath('${type}', ${i})"></button>`).join('');
      ds = `<div class="m-ds"><b style="color:var(--text-hi)">Death saves</b><div class="m-ds-row"><span>Successes</span><span style="display:flex;gap:6px">${dots('success', d.successes || 0)}</span></div><div class="m-ds-row"><span>Failures</span><span style="display:flex;gap:6px">${dots('failure', d.failures || 0)}</span></div></div>`;
    }
    const on = c.conditions || [], exh = parseInt(c.exhaustion, 10) || 0;
    const list = typeof CONDITIONS_5E !== 'undefined' ? CONDITIONS_5E : [];
    return head(`${clsOf(c)}${c.playerName ? ' · ' + c.playerName : ''}`, typeof stripNameMarkup === 'function' ? stripNameMarkup(c.charName || dmSel) : (c.charName || dmSel), 'm-dmchar-modal') + `
      <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:8px"><div><span class="m-big">${cur}</span><span style="font-size:18px;color:var(--text2)"> / ${max}</span></div>${c.ac ? `<div style="font-size:max(14px,var(--fmin,0px));color:var(--text2)">AC <b style="font-size:18px;color:var(--text-hi)">${esc(c.ac)}</b></div>` : ''}</div>
      ${hpBar(cur, max).replace('class="m-bar"', 'class="m-bar" style="height:8px"')}
      ${ds}
      <div class="m-amt" aria-live="polite">${dmAmt || '-'}</div>
      <div class="m-keys">${keys}</div>
      <div class="m-acts"><button class="m-btn dmg" onclick="mDmHP(-1)" ${n ? '' : 'disabled'}>Damage</button><button class="m-btn heal" onclick="mDmHP(1)" ${n ? '' : 'disabled'}>Heal</button></div>
      <h3 style="font-size:max(13px,var(--fmin,0px));letter-spacing:calc(.1em*var(--track,1));text-transform:var(--caps,uppercase);color:var(--accent);margin:18px 0 8px">Conditions</h3>
      <div class="m-grid2">${list.map(x => `<button class="m-tog ${on.includes(x) ? 'on' : ''}" aria-pressed="${on.includes(x)}" onclick="mDmCond(${esc(JSON.stringify(x))})">${esc(x)}</button>`).join('')}</div>
      <div class="m-step"><div style="font-size:max(15px,var(--fmin,0px));color:var(--text-hi);font-weight:500">Exhaustion</div><div style="display:flex;align-items:center;gap:6px"><button onclick="mDmExh(-1)" aria-label="Lower exhaustion">−</button><b style="width:24px;text-align:center;font-size:20px;color:var(--text-hi)">${exh}</b><button onclick="mDmExh(1)" aria-label="Raise exhaustion">+</button></div></div>
      <div class="m-acts" style="margin-top:16px"><button class="m-btn" onclick="resEditOpen('${esc(dmSel)}')">Feature uses</button><button class="m-btn pri" onclick="closeModal('m-dmchar-modal');dmLoadChar('${esc(dmSel)}')">Open their sheet</button></div>`;
  }
  function paintDm() { ensureModal('m-dmchar-modal').innerHTML = dmBody(); }
  window.mDmOpen = function (id) { dmSel = id; dmAmt = ''; paintDm(); openModal('m-dmchar-modal'); };
  window.mDmKey = function (k) { if (k === 'C') dmAmt = ''; else if (k === 'D') dmAmt = dmAmt.slice(0, -1); else if (dmAmt.length < 3) dmAmt = (dmAmt + k).replace(/^0+(?=\d)/, ''); paintDm(); };
  // the same file writes the DM panel's own controls make
  async function dmWrite(id, change, msg) {
    try {
      const { content: c, sha } = await Store.getFile(id + '.json');
      const m = change(c); if (m === false) return;
      await Store.putFile(id + '.json', c, sha);
      try { broadcastCharUpdate(id, 'hp'); } catch (e) {}
      if (typeof _partyCharCache !== 'undefined' && _partyCharCache) _partyCharCache[id] = c;
      try { if (typeof refreshSingleCharacterCard === 'function') refreshSingleCharacterCard(id, c); } catch (e) {}
      const t = typeof msg === 'function' ? msg(c) : msg; if (t && typeof toast === 'function') toast(t, 'ok');
    } catch (e) { if (typeof toast === 'function') toast('Update failed: ' + e.message, 'error'); }
    if (dmSel === id && !$('m-dmchar-modal')?.classList.contains('hidden')) paintDm();
    renderDm();
  }
  window.mDmHP = function (dir) {
    const val = parseInt(dmAmt, 10) || 0, id = dmSel; if (!val || !id) return; dmAmt = '';
    dmWrite(id, c => { const mx = parseInt(c.hp_max, 10) || 0, cu = parseInt(c.hp_current, 10) || 0; c.hp_current = Math.max(0, Math.min(mx, cu + dir * val)); if (dir > 0 && cu <= 0 && c.hp_current > 0) c.death_saves = { successes: 0, failures: 0 }; },
      c => `${c.charName || id}: HP ${dir > 0 ? '+' : '-'}${val} → ${c.hp_current}/${c.hp_max}`);
  };
  window.mDmDeath = function (type, i) {
    const k = type === 'success' ? 'successes' : 'failures';
    dmWrite(dmSel, c => { c.death_saves = c.death_saves || { successes: 0, failures: 0 }; const mx = (typeof getDeathSaveRules === 'function' ? getDeathSaveRules(c).max : 3); const cu = c.death_saves[k] || 0; c.death_saves[k] = Math.min(mx, cu > i ? i : i + 1); }, '');
  };
  window.mDmCond = function (x) {
    dmWrite(dmSel, c => { c.conditions = c.conditions || []; if (c.conditions.includes(x)) c.conditions = c.conditions.filter(y => y !== x); else c.conditions.push(x); }, c => `${c.charName || dmSel}: ${(c.conditions || []).includes(x) ? x : 'removed ' + x}`);
  };
  window.mDmExh = function (d) {
    dmWrite(dmSel, c => { const v = Math.max(0, Math.min(6, (parseInt(c.exhaustion, 10) || 0) + d)); if (v === (parseInt(c.exhaustion, 10) || 0)) return false; c.exhaustion = v; }, c => `${c.charName || dmSel}: exhaustion ${c.exhaustion}`);
  };
  window.mRenderParty = renderParty; window.mRenderDm = renderDm;
  (function () {
    const al = (name, after) => { const o = window[name]; if (typeof o !== 'function') return; window[name] = async function () { const r = await o.apply(this, arguments); try { if (isOn()) after(); } catch (e) { console.warn('[phone layout]', e); } return r; }; };
    al('loadDMCharList', renderDm);
    al('renderPartyOverview', renderParty);
  })();

  // ═════════════════════════════════════════════════════════════════
  // Dropdowns as a list sheet
  // On phones a tap on any dropdown opens its options as a sheet of big
  // buttons; picking one sets the dropdown and fires its own change code,
  // exactly as choosing it natively would. (Some phones needed a press and
  // hold before the native list would open.)
  // ═════════════════════════════════════════════════════════════════
  const VIEW_SELECTS = '#spell-detail-source-select, #spell-detail-upcast-select';   // the preview lock's own view-only dropdowns
  let pickSel = null, pickAt = 0;
  function selectLabel(sel) {
    const byFor = sel.id && document.querySelector(`label[for="${CSS.escape(sel.id)}"]`);
    let t = (byFor && byFor.textContent) || sel.getAttribute('aria-label') || sel.title || '';
    if (!t) { let p = sel.previousElementSibling; while (p && !t) { if (p.tagName === 'LABEL' || p.classList.contains('field-label')) t = p.textContent; p = p.previousElementSibling; } }
    return String(t || 'Choose').replace(/\s+/g, ' ').trim();
  }
  function openPicker(sel) {
    if (!sel || sel.disabled || sel.multiple || (sel.size || 0) > 1) return false;
    if (window._previewMode && !sel.matches(VIEW_SELECTS)) return false;
    pickSel = sel;
    const box = ensureModal('m-pick-modal'); const ov = $('m-pick-modal');
    let html = head('', selectLabel(sel), 'm-pick-modal') + '<div style="display:flex;flex-direction:column;gap:8px">';
    let i = 0;
    const opt = o => { const idx = i++; const on = o.selected;
      return `<button data-m-view class="m-rest" style="flex-direction:row;align-items:center;gap:12px;margin:0;min-height:52px;padding:10px 14px !important;${on ? 'border-color:var(--accent) !important;background:var(--accent-bg, var(--bg3)) !important' : ''}" ${o.disabled ? 'disabled' : ''} onclick="mPickSet(${idx})" aria-pressed="${on}">
        <span style="flex:1;min-width:0;font-size:max(15px,var(--fmin,0px));color:var(--text-hi);font-weight:${on ? 600 : 500}">${esc(o.textContent.trim() || o.value || '-')}</span>${on ? `<span style="color:var(--accent)">${svg('chev', 18, 2).replace(ICON.chev, '<path d="m5 12 5 5 9-10"/>')}</span>` : ''}</button>`; };
    [...sel.children].forEach(ch => {
      if (ch.tagName === 'OPTGROUP') { html += `<div class="m-kick" style="margin:8px 4px 0">${esc(ch.label || '')}</div>`; [...ch.children].forEach(o => { html += opt(o); }); }
      else if (ch.tagName === 'OPTION') html += opt(ch);
    });
    box.innerHTML = html + '</div>';
    box._opts = [...sel.querySelectorAll('option')];
    document.body.appendChild(ov);                       // above whatever sheet the dropdown is in
    openModal('m-pick-modal', true);
    ov.style.zIndex = '10002';
    return true;
  }
  window.mPickSet = function (i) {
    const sel = pickSel, box = $('m-pick-modal')?.querySelector('.modal-box'); if (!sel || !box) return;
    const o = box._opts[i]; closeModal('m-pick-modal'); pickSel = null;
    if (!o || o.disabled || sel.value === o.value && o.selected) return;
    sel.value = o.value;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const isPickable = t => isOn() && t instanceof HTMLSelectElement && !t.multiple && !((t.size || 0) > 1) && !t.disabled;
  // keep the native list from opening, then open the sheet once per tap
  ['mousedown', 'touchstart'].forEach(type => document.addEventListener(type, e => {
    if (!isPickable(e.target)) return;
    if (window._previewMode && !e.target.matches(VIEW_SELECTS)) return;
    if (e.cancelable) e.preventDefault();
  }, { capture: true, passive: false }));
  ['click', 'touchend'].forEach(type => document.addEventListener(type, e => {
    if (!isPickable(e.target)) return;
    if (e.cancelable) e.preventDefault();
    if (Date.now() - pickAt < 400) return;
    pickAt = Date.now();
    e.target.blur();
    openPicker(e.target);
  }, { capture: true, passive: false }));

  // ═════════════════════════════════════════════════════════════════
  // Read-only previews
  // The preview lock lets through only things that change what is being
  // looked at. The phone layout's own view controls (filters, search, a
  // row opening its sheet) are added to that list; everything that would
  // change the character stays blocked.
  // ═════════════════════════════════════════════════════════════════
  const pvCss = document.createElement('style');
  pvCss.id = 'phone-layout-preview-css';
  pvCss.textContent = `
html.m-ui body.preview-readonly [data-m-view], html.m-ui body.preview-readonly [data-m-view-input],
html.m-ui body.preview-readonly #qp-body .qp-item, html.m-ui body.preview-readonly #qp-body .qp-item .qp-name,
html.m-ui body.preview-readonly #qp-body .qp-item .qp-text, html.m-ui body.preview-readonly #qp-body .qp-item .qp-itemtext { pointer-events: auto !important; cursor: pointer !important; }
html.m-ui body.preview-readonly [data-m-view-input] { cursor: text !important; }`;
  document.head.appendChild(pvCss);
  function patchPreview() {
    const o = window.previewAllowsClick; if (typeof o !== 'function' || o._m) return;
    const f = function (t) {
      if (t instanceof Element && isOn()) {
        if (t.closest('[data-m-view]')) return true;
        if (t.closest('#qp-body .qp-item') && !t.closest('button, input, select, textarea, label, .qp-pip, .qp-mini, [onclick]')) return true;
      }
      return o.apply(this, arguments);
    };
    f._m = true; window.previewAllowsClick = f;
  }
  // the search box: the lock blocks typing in fields, so for this one box
  // the phone layout takes the events first (it only filters the list)
  ['beforeinput', 'input', 'keydown', 'focusin', 'mousedown', 'pointerdown', 'paste', 'cut'].forEach(type => window.addEventListener(type, e => {
    if (!window._previewMode || !(e.target instanceof Element) || !e.target.matches('[data-m-view-input]')) return;
    e.stopImmediatePropagation();
    if (type === 'input' && e.target.id === 'm-spell-q') window.mSpellSearch(e.target.value);
  }, true));

  // ── refresh, throttled to one paint ─────────────────────────────────
  let queued = false;
  function refresh() {
    if (!isOn() || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      try { renderTop(); renderNav(); renderSubhead(); if (activePage() === 'm-more') renderMore(); if (activePage() === 'm-allies') renderAllies(); } catch (e) { console.warn('[phone layout]', e); }
      syncLock();
    });
  }
  window.mRefresh = refresh;

  function build() {
    const app = $('app'), content = $('content'); if (!app || !content || $('m-top')) return;
    const top = document.createElement('div'); top.id = 'm-top';
    app.insertBefore(top, $('preview-banner') || content);
    const nav = document.createElement('nav'); nav.id = 'm-nav'; nav.setAttribute('aria-label', 'Sheet sections');
    app.appendChild(nav);
    const sub = document.createElement('div'); sub.id = 'm-subhead';
    content.insertBefore(sub, content.firstChild);
    ['m-play', 'm-more', 'm-spells', 'm-bag', 'm-char', 'm-allies'].forEach(id => { const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'page-' + id; content.appendChild(pg); });
    const bd = document.createElement('div'); bd.id = 'm-backdrop';
    bd.addEventListener('click', () => { const p = $('pdf-choice'); if (p) p.remove(); const t = $('theme-picker-panel'); if (t && !t.classList.contains('hidden')) t.classList.add('hidden'); syncLock(); });
    document.body.appendChild(bd);
    const ss = $('sync-status'); if (ss) new MutationObserver(mirrorSync).observe(ss, { attributes: true, childList: true, characterData: true, subtree: true });
    const tp = $('theme-picker-panel'); if (tp) new MutationObserver(syncLock).observe(tp, { attributes: true, attributeFilter: ['class'] });
  }

  function setViewport(phone) {
    const m = document.querySelector('meta[name="viewport"]'); if (!m) return;
    // iPhones zoom in when a small text box is tapped and leave the page shifted;
    // maximum-scale stops that there (iOS still allows pinch zoom).
    m.setAttribute('content', 'width=device-width, initial-scale=1.0' + (phone ? ', viewport-fit=cover' : '') + (phone && isIOS ? ', maximum-scale=1' : ''));
  }
  function apply() {
    patchPreview();
    const on = wantPhone();
    const was = isOn();
    root.classList.toggle('m-ui', on);
    setViewport(on);
    if (on) {
      build();
      const pg = activePage();
      // the theme picker lives in the hidden top bar: on phones it opens over the page instead
      const tp = $('theme-picker-panel'); if (tp && tp.parentElement !== document.body) { tp._home = tp.parentElement; document.body.appendChild(tp); }
      if (!was && hasSheet() && (pg === 'main' || pg === 'quickplay' || !pg)) switchPage('quickplay');
    } else if (was) {
      const tp = $('theme-picker-panel'); if (tp && tp._home) tp._home.appendChild(tp);
      const back = { 'm-play': 'main', 'm-more': 'main', 'm-spells': 'spells', 'm-bag': 'inventory', 'm-char': 'main', 'm-allies': 'main' }[activePage()]; if (back) switchPage(back);
      const mf = $('page-quickplay'); if (mf) delete mf.dataset.mf;
      const ph = $('m-play-head'); if (ph) ph.remove();   // the phone Play bar has no use in the full layout
      try { if (typeof applyQuickPlayTab === 'function') applyQuickPlayTab(false); } catch (e) {}
      root.classList.remove('m-modal-open');
    }
    if (on) refresh();
    try { paintLayoutRow(); } catch (e) {}
  }
  window.applyPhoneLayout = apply;
  setTimeout(patchPreview, 0);                     // the preview lock is defined after this script

  // ── hooks into the sheet ────────────────────────────────────────────
  const wrap = (name, after, before) => { const o = window[name]; if (typeof o !== 'function') return; window[name] = function () { if (before && before.apply(this, arguments) === false) return; const r = o.apply(this, arguments); try { after && after.apply(this, arguments); } catch (e) { console.warn('[phone layout]', e); } return r; }; };
  wrap('switchPage', page => {
    if (!isOn()) return;
    if (page === 'm-more') renderMore();
    if (page === 'm-allies') renderAllies();
    if (page === 'm-spells') renderSpells();
    if (page === 'm-bag') renderBag();
    if (page === 'm-char') renderChar();
    if (page === 'party-overview') renderParty();
    if (page === 'dm') setTimeout(renderDm, 0);
    if (page === 'quickplay') renderPlayHead();
    const c = $('content'); if (c) c.scrollLeft = 0;
    refresh();
  });
  wrap('openModal', id => { const el = $(id); if (el) sheetify(el); syncLock(); });
  wrap('closeModal', () => { syncLock(); refresh(); });
  // leaving a read-only preview goes back to Parties, where it was opened from
  wrap('exitPreviewMode', () => { if (isOn() && typeof openPartyOverview === 'function') setTimeout(() => openPartyOverview(), 60); });
  // a character opens on Play, unless the sheet has already gone somewhere on purpose (back to Parties after a preview)
  wrap('enterApp', () => setTimeout(() => { apply(); if (isOn() && hasSheet() && ['main', 'quickplay', 'm-play', ''].includes(activePage())) switchPage('m-play'); refresh(); }, 30));
  wrap('renderQuickPlay', () => { if (!isOn()) return; renderPlayHead(); if (detailAt && !$('m-detail-modal')?.classList.contains('hidden')) paintDetail(); });
  wrap('qpSlot', () => { if (isOn() && activePage() === 'm-spells') renderSpells(); });
  ['renderMagicItemsPanel', 'renderUnifiedInventory', 'updateCurrencyTotal'].forEach(fn => wrap(fn, () => { if (isOn() && activePage() === 'm-bag') setTimeout(renderBag, 0); }));
  ['renderSummonTab', 'renderWildShapeList', 'useWildShape', 'resetWildShapeUses'].forEach(fn => wrap(fn, () => { if (isOn() && activePage() === 'm-allies') setTimeout(renderAllies, 0); }));
  wrap('closeModal', id => { if (!isOn()) return; if (activePage() === 'm-bag') setTimeout(renderBag, 0); if (activePage() === 'm-spells' && id !== 'spell-detail-modal') setTimeout(renderSpells, 0); });
  ['debouncedSave', 'autoSave', 'renderConditions', 'renderExhaustion', 'recalcAll', 'updateCharSummary', 'renderQuickPlay', 'handleRemoteCharUpdate', 'toggleViewAsPlayer'].forEach(fn => wrap(fn, refresh));
  // Quick Play is the Play tab for everyone in the phone layout
  const origQPT = window.applyQuickPlayTab;
  if (typeof origQPT === 'function') window.applyQuickPlayTab = function (onOpen) {
    if (!isOn()) return origQPT.apply(this, arguments);
    if (onOpen && hasSheet()) switchPage('quickplay');
  };
  // the full layout can be switched back to phone from the palette panel
  function paintLayoutRow() {
    const row = $('sheet-layout-row'); if (!row) return;
    const cur = small() && tempFull ? 'full' : pref();
    const opts = [['auto', 'Automatic'], ['phone', 'Phone everywhere']].concat(small() ? [['full', 'Full sheet for now']] : []);
    row.innerHTML = `<span style="flex-basis:100%">Layout ${currentChar ? 'for this sheet' : 'on this device'}</span>` +
      opts.map(([v, l]) => `<button class="tbtn${v === cur ? ' on' : ''}" data-layout="${v}" onclick="mSetLayout('${v}')">${l}</button>`).join('') +
      `<span style="flex-basis:100%;font-size:max(10px,var(--fmin,0px));color:var(--text3)">Automatic: the phone layout on a phone, the full sheet on a bigger screen.</span>`;
  }
  wrap('renderThemePicker', () => {
    const panel = $('theme-picker-panel'); if (!panel) return;
    if (!$('sheet-layout-row')) {
      const row = document.createElement('div'); row.id = 'sheet-layout-row';
      row.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px solid var(--border);font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text2)';
      panel.appendChild(row);
    }
    paintLayoutRow();
  });
  document.addEventListener('click', () => { if (isOn()) setTimeout(refresh, 0); }, true);
  document.addEventListener('change', () => { if (isOn()) setTimeout(refresh, 0); }, true);
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (wantPhone() !== isOn()) apply(); }, 150); });
  apply();
})();
