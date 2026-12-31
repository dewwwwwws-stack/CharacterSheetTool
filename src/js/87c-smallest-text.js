// ═══════════════════════════════════════════════════════════════════════
// SMALLEST TEXT
// Every fixed text size in the sheet is built as max(size, var(--fmin)), so
// one number is the smallest any text gets. 16px unless this device's
// settings say otherwise. Drawings keep their own sizes.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const DEF = 16, OPTS = [[16, '16 px'], [14, '14 px'], [12, '12 px'], [0, 'Compact']];
  SHEET_PREF_DEVICE_KEYS.minText = 'sheet_min_text';
  const st = document.createElement('style');
  st.textContent = `:root { --fmin: 16px; }
svg { --fmin: 0px; }
.big-text { --caps: none; --track: .2; }
#fmin-row { display:flex; align-items:center; gap:6px; margin-bottom:10px; padding-bottom:10px; border-bottom:1px solid var(--border); font-family:var(--font-ui); font-size:max(12px,var(--fmin,0px)); color:var(--text2); }
#fmin-row select { min-height:32px; padding:2px 8px; border:1px solid var(--border2); border-radius:var(--radius,8px); }
/* room for the larger text in the tightest rows */
@container sheet (min-width:821px) { html.big-text body #page-spells .sp-known-row { grid-template-columns:16px 84px minmax(0,1.1fr) minmax(0,1.6fr) auto auto auto !important; } }
html.big-text body #page-spells .sp-known-row > .sp-level-badge { flex-basis:80px !important; }
html.big-text:not(.m-ui) #theme-picker-panel { width:min(320px, calc(100vw / var(--zoom, 1) - 24px)) !important; }
#toast { width:max-content; max-width:min(560px, calc(100vw / var(--zoom, 1) - 24px)); }
.toast-msg { white-space:normal; }
/* a spell's text gets its own line under the numbers instead of a narrow column between them */
html.big-text:not(.m-ui) .attack-row[title^="Click to view spell"]:has(> :nth-child(5)) { grid-template-columns:minmax(0,1fr) auto auto auto !important; }
html.big-text:not(.m-ui) .attack-row[title^="Click to view spell"]:has(> :nth-child(5)) > :nth-child(2) { grid-column:1 / -1; order:9; padding:6px 0 0 !important; }
html.big-text.m-ui .sp-known-row .sp-tags { flex-wrap:wrap; max-width:100%; }
html.big-text.m-ui .sp-known-row .sp-tag { white-space:normal; }
/* a dice result on a short window: wider and lower, so the dice stay in view */
@media (max-height:760px) and (min-width:821px) { html.big-text #dr-card { min-width:min(560px, calc(100vw - 24px)); padding:8px 16px; line-height:1.3; } html.big-text #dr-card .t { font-size:32px; } html.big-text #dr-card .x { margin-top:2px; } }
/* ability scores: the score is a plain number between a quiet − and +, with no boxes; what a bonus adds goes under it */
.ability-row { display:grid !important; grid-template-columns:44px minmax(0,1fr) auto !important; column-gap:8px; align-items:center; }
.ability-row .ability-stepper { display:flex; flex-direction:row; align-items:center; gap:2px; justify-self:center; }
.ability-row .ability-stepper button { width:28px; height:28px; border:0; border-radius:50%; background:none; color:var(--text3); font:400 20px/1 var(--font-ui); display:grid; place-items:center; padding:0; }
.ability-row .ability-stepper button:hover, .ability-row .ability-stepper button:focus-visible { background:color-mix(in srgb,var(--text) 10%,transparent); color:var(--text); }
.ability-row .ability-stepper .ability-input { width:40px; padding:2px 0; border:0; border-radius:6px; background:none; font-size:20px; }
.ability-row .ability-stepper .ability-input:is(:hover,:focus) { background:color-mix(in srgb,var(--text) 8%,transparent); }
body .ability-row .ability-mod { border-bottom:0 !important; text-decoration:none !important; background:none; }
.ability-bonus { grid-column:2; justify-self:center; margin-top:-2px; line-height:1.2; color:var(--text3) !important; }
@media (pointer:coarse) { .ability-row .ability-stepper button { width:40px; height:40px; } }
html.big-text .sg-pick { grid-template-columns:auto 28px minmax(0,1fr) 28px; column-gap:6px; } html.big-text .sg-pick-label { min-width:64px; letter-spacing:0; text-transform:none; }
/* Plain has no accent colour of its own, so in running text the links would look like the words around them: rules terms are blue, anything you can roll is amber */
html:is([data-theme="plain-dark"],[data-theme="plain-light"]) :is([onclick*="openGlossaryTermModal"],[onclick*="openConditionInfoModal"],[onclick*="openSpellDetailModal"]):is(span,a,b,strong):not(button,.qp-feat,.sp-name,.attack-name) { color:var(--blue) !important; text-decoration-color:color-mix(in srgb,var(--blue) 45%,transparent) !important; }
html:is([data-theme="plain-dark"],[data-theme="plain-light"]) body:not(.dr-off) :is(.dr-dice,.dr-satk,.dr-tag) { color:var(--amber) !important; border-bottom-color:color-mix(in srgb,var(--amber) 55%,transparent); }
/* the dice roller's top row: the Advantage switch keeps its words whole; the small "d20" gives way first */
html.big-text:not(.m-ui) #dr-panel { width:min(410px, calc(100vw - 24px)); }
html.big-text #dr-panel .dr-hd { gap:8px; } html.big-text #dr-panel .dr-hd > .dr-h { display:none; } html.big-text #dr-panel .dr-hd .dr-seg { flex:1 0 auto; grid-auto-columns:auto; } html.big-text #dr-panel .dr-hd .dr-seg button { min-width:0; padding:0 10px; white-space:nowrap; }
html.big-text #dr-theme-row { flex-wrap:wrap; } html.big-text #dr-theme-row .tbtn { padding-left:8px; padding-right:8px; } html.big-text #lp-spells-box span:has(> .vt-tag) { flex-wrap:wrap; }
html.big-text .ability-label { width:auto; }
/* windows: a plain dark veil instead of a blurred sheet behind them. The blur was worked out again for every frame that moved in front of it (dice, scrolling) */
.modal-overlay { backdrop-filter:none !important; -webkit-backdrop-filter:none !important; background:rgba(0,0,0,.76) !important; }
/* six buttons along the bottom of a phone: the words get as much room as they need */
html.big-text #m-nav { grid-auto-columns:auto; justify-content:space-between; padding-left:8px; padding-right:8px; }
html.big-text #m-nav button { padding-left:0; padding-right:0; letter-spacing:-.02em; min-width:52px; }
html.big-text body .tbtn { max-width:100%; flex-shrink:0; }
html.big-text body div:has(> #cur-size-override) { flex-wrap:wrap; }`;
  document.head.appendChild(st);
  const read = () => { const v = sheetPref('minText'), n = v == null || v === '' ? DEF : parseFloat(v); return OPTS.some(o => o[0] === n) ? n : DEF; };
  // a window made for small text gets wider as the text does, so it doesn't turn into a tall column
  function widen(root) { const big = document.documentElement.classList.contains('big-text'); (root || document).querySelectorAll('.modal-box[style*="max-width"]').forEach(b => { const n = +(b.dataset.w0 || parseFloat(b.style.maxWidth)); if (!n || !/px$/.test(b.style.maxWidth) && !b.dataset.w0) return; b.dataset.w0 = n; b.style.maxWidth = (big && n < 900 ? Math.min(940, Math.round(n * 1.25)) : n) + 'px'; }); }
  { const o = window.openModal; if (typeof o === 'function') window.openModal = openModal = function () { const r = o.apply(this, arguments); widen(); return r; }; }
  function apply() {
    const n = read(), root = document.documentElement; root.style.setProperty('--fmin', n + 'px'); root.classList.toggle('big-text', n >= 14); widen();
    const s = document.getElementById('fmin-sel'); if (s) s.value = String(n);
  }
  window.setMinText = v => { const n = parseFloat(v); setSheetPref('minText', n === DEF ? null : n); apply(); try { window.dispatchEvent(new Event('resize')); } catch (e) {} };
  const after = document.getElementById('sheet-zoom-row');
  if (after) { const row = document.createElement('div'); row.id = 'fmin-row'; row.innerHTML = `<label for="fmin-sel" style="flex:1">Smallest text</label><select id="fmin-sel" onchange="setMinText(this.value)">${OPTS.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select>`; after.after(row); }
  onSheetPrefsChange(apply); apply();
})();
