// ═══════════════════════════════════════════════════════════════════════
// SHEET ZOOM
// A per-device size setting (localStorage 'sheet_zoom'), in the palette menu.
// Scales the whole sheet like browser zoom. Viewport units in the sheet's
// CSS are written as calc(Nvh / var(--zoom, 1)) so they stay screen-sized,
// and code that places things from screen coordinates divides by sheetZoom().
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const KEY = 'sheet_zoom', STEPS = [0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75], MIN_W = 360;
  const root = document.documentElement;
  const st = document.createElement('style');
  st.textContent = `html { zoom: var(--zoom, 1); }
body { container: sheet / inline-size; }
/* narrow-window gaps that zooming in makes easy to reach */
.tab-grid-2col { grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
.tab-grid-2col > * { min-width: 0; }
.spell-stats-row { grid-template-columns: repeat(auto-fit, minmax(72px, 1fr)); }
.main-grid > *, .spells-layout > * { min-width: 0; }
.feat-row-top { flex-wrap: wrap; row-gap: 4px; }
/* glossary links inside filled badges take the badge's text colour (they were accent-on-accent) */
.feat-pill-usage span { color: inherit !important; }
@container sheet (max-width: 600px) { .inv-row .item-thumb { width: 24px !important; height: 24px !important; padding: 1px !important; } }
.feat-row-top > div:first-child { min-width: 140px; }
#companion-blocks { grid-template-columns: repeat(auto-fit, minmax(min(380px, 100%), 1fr)) !important; }
@container sheet (max-width: 700px) { .tab-grid-2col { grid-template-columns: minmax(0,1fr); } }
#sheet-zoom-row { display:flex; align-items:center; gap:6px; margin-bottom:10px; padding-bottom:10px; border-bottom:1px solid var(--border); font-family:var(--font-ui); font-size:max(11px,var(--fmin,0px)); color:var(--text2); }
#sheet-zoom-row button { min-width:34px; min-height:32px; font-size:max(14px,var(--fmin,0px)); }
#sheet-zoom-row #sheet-zoom-val { min-width:44px; text-align:center; font-weight:700; color:var(--text); }`;
  document.head.appendChild(st);
  let want = 1, cur = 1;
  const readWant = () => { const v = parseFloat(sheetPref('zoom')); want = (v >= 0.5 && v <= 2) ? v : 1; };
  readWant();
  // never let the sheet get narrower (in its own units) than the smallest phone layout
  const cap = () => Math.max(1, Math.floor((window.innerWidth / MIN_W) * 100) / 100);
  window.sheetZoom = () => cur;
  function apply() {
    const z = Math.min(want, want > 1 ? cap() : want);
    if (z !== cur || !root.style.getPropertyValue('--zoom')) {
      cur = z; root.style.setProperty('--zoom', String(z));
      try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    }
    const v = document.getElementById('sheet-zoom-val');
    if (v) { v.textContent = Math.round(cur * 100) + '%'; v.title = cur < want ? 'Limited to ' + Math.round(cur * 100) + '% on a screen this narrow' : ''; }
  }
  window.setSheetZoom = function (z) { want = Math.max(STEPS[0], Math.min(STEPS[STEPS.length - 1], z)); setSheetPref('zoom', want === 1 ? null : want); apply(); };
  onSheetPrefsChange(() => { readWant(); apply(); });
  window.stepSheetZoom = function (dir) {
    const base = cur, i = STEPS.findIndex(s => s >= base - 0.001);
    const at = i < 0 ? STEPS.length - 1 : i;
    const next = dir > 0 ? STEPS.find(s => s > base + 0.001) : [...STEPS].reverse().find(s => s < base - 0.001);
    if (next == null) return;
    if (dir > 0 && cur < want) return;           // already at this screen's limit
    window.setSheetZoom(next);
  };
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(apply, 120); });
  const panel = document.getElementById('theme-picker-panel');
  if (panel && !document.getElementById('sheet-zoom-row')) {
    const row = document.createElement('div'); row.id = 'sheet-zoom-row';
    row.innerHTML = `<span style="flex:1;text-transform:var(--caps,uppercase);letter-spacing:calc(.5px*var(--track,1));font-size:max(10px,var(--fmin,0px))">Size</span>
      <button class="tbtn" onclick="stepSheetZoom(-1)" title="Smaller" aria-label="Smaller">&minus;</button>
      <span id="sheet-zoom-val">100%</span>
      <button class="tbtn" onclick="stepSheetZoom(1)" title="Larger" aria-label="Larger">+</button>
      <button class="tbtn" onclick="setSheetZoom(1)" title="Back to 100%" style="font-size:max(10px,var(--fmin,0px))">Reset</button>`;
    panel.insertBefore(row, panel.firstChild);
  }
  apply();
})();
