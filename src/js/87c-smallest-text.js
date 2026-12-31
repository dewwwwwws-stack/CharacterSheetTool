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
/* six buttons along the bottom of a phone: the words get as much room as they need */
html.big-text #m-nav { grid-auto-columns:minmax(min-content,1fr); }
html.big-text #m-nav button { padding-left:0; padding-right:0; letter-spacing:-.02em; }
html.big-text #m-nav:has(> button:nth-child(6)) button { font-size:max(14px,var(--fmin,0px)); }
html.big-text body .tbtn { max-width:100%; flex-shrink:0; }
html.big-text body div:has(> #cur-size-override) { flex-wrap:wrap; }`;
  document.head.appendChild(st);
  const read = () => { const v = sheetPref('minText'), n = v == null || v === '' ? DEF : parseFloat(v); return OPTS.some(o => o[0] === n) ? n : DEF; };
  function apply() {
    const n = read(), root = document.documentElement; root.style.setProperty('--fmin', n + 'px'); root.classList.toggle('big-text', n >= 14);
    const s = document.getElementById('fmin-sel'); if (s) s.value = String(n);
  }
  window.setMinText = v => { const n = parseFloat(v); setSheetPref('minText', n === DEF ? null : n); apply(); try { window.dispatchEvent(new Event('resize')); } catch (e) {} };
  const after = document.getElementById('sheet-zoom-row');
  if (after) { const row = document.createElement('div'); row.id = 'fmin-row'; row.innerHTML = `<label for="fmin-sel" style="flex:1">Smallest text</label><select id="fmin-sel" onchange="setMinText(this.value)">${OPTS.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select>`; after.after(row); }
  onSheetPrefsChange(apply); apply();
})();
