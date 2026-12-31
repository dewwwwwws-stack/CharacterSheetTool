// ═══════════════════════════════════════════════════════════════════════
// QUICK PLAY LOOK (experiment) - the Quick Play tab's visual style on every tab
// Styling only: nothing here changes what the sheet does, what it saves or
// how anything is laid out in the page's structure. Every rule sits under
// body.qp-look, so the old look is one class away.
//   - Players can switch it off themselves (palette button > Sheet style).
//   - To make Classic the default again: change SHEET_LOOK_DEFAULT below.
//   - To remove the experiment entirely: delete this one <script> block.
// ═══════════════════════════════════════════════════════════════════════
const SHEET_LOOK_DEFAULT = 'new';   // 'new' (the 2027 redesign, step 95), 'square' (Quick Play look, squared), 'qp' (Quick Play look, rounded) or 'classic'
function getSheetLook() { const v = sheetPref('look'); return ['new', 'classic', 'qp', 'square'].includes(v) ? v : SHEET_LOOK_DEFAULT; }
function applySheetLook() {
  // phones have one layout, in the New style; the older styles are for bigger screens
  const ph = document.documentElement.classList.contains('m-ui'), lk = ph ? 'new' : getSheetLook();
  document.body.classList.toggle('qp-look', lk !== 'classic');
  document.body.classList.toggle('qp-square', lk === 'square');
  document.body.classList.toggle('ui-new', lk === 'new');
  try { if (window.uiApply) uiApply(); } catch (e) { console.warn('[new look]', e); }
  document.querySelectorAll('#sheet-look-row [data-look]').forEach(b => b.classList.toggle('on', b.dataset.look === getSheetLook()));
  try { if (typeof qpPinBar === 'function') qpPinBar(); } catch (e) {}
}
onSheetPrefsChange(applySheetLook);
function setSheetLook(v) { setSheetPref('look', ['new', 'classic', 'qp', 'square'].includes(v) ? v : SHEET_LOOK_DEFAULT); applySheetLook();
  try { if (typeof populateFeaturesTab === 'function' && currentChar) populateFeaturesTab(); } catch (e) {} }
// Features tab, Quick Play look only: each class progression table folds
// away behind a one-line summary of the character's current level, so the
// features themselves are not pushed a screen and a half down the page.
// Purely presentational - the table inside is the sheet's own, untouched.
function qpLookFoldProgression() {
  if (!document.body.classList.contains('qp-look')) return;
  const page = document.getElementById('page-features'); if (!page) return;
  let open = {}; try { open = JSON.parse(sheetPref('progOpen') || '{}') || {}; } catch (e) {}
  page.querySelectorAll('.panel div[style="margin:8px 0"]').forEach(block => {
    // casters' tables sit inside a sideways-scrolling wrapper, so look for the table at any depth
    const table = block.querySelector('table'); const head = block.firstElementChild;
    if (!table || !head || head === table || head.contains(table) || block.querySelector(':scope > details')) return;
    const title = head.textContent.trim(); const key = title.toLowerCase();
    // the current level's row is the one the sheet outlines
    const cur = [...table.querySelectorAll('tr')].find(tr => /accent/.test(tr.getAttribute('style') || '') || [...tr.children].some(td => /accent/.test(td.getAttribute('style') || '') && /border|outline/.test(td.getAttribute('style') || '')));
    const cells = cur ? [...cur.children].map(td => td.textContent.replace(/\s+/g, ' ').trim()) : [];
    // the Features column, wherever this class's table puts it (casters have slot columns after it)
    const fi = [...table.querySelectorAll('th')].findIndex(th => /^features$/i.test(th.textContent.trim()));
    const feat = (cells[fi >= 0 ? fi : cells.length - 1] || '').replace(/^[-\u2014]$/, '');
    const now = cells.length ? ('level ' + cells[0] + (feat ? ' \u00b7 ' + feat : '')) : '';
    const det = document.createElement('details'); det.className = 'qp-prog'; det.open = !!open[key];
    const sum = document.createElement('summary');
    sum.innerHTML = `<span class="qp-prog-t"></span><span class="qp-prog-n"></span>`;
    sum.querySelector('.qp-prog-t').textContent = title; sum.querySelector('.qp-prog-n').textContent = now;
    det.appendChild(sum);
    while (head.nextSibling) det.appendChild(head.nextSibling);
    head.style.display = 'none'; block.appendChild(det);
    det.addEventListener('toggle', () => { try { const o = JSON.parse(sheetPref('progOpen') || '{}') || {}; if (!!o[key] === det.open) return; if (det.open) o[key] = 1; else delete o[key]; setSheetPref('progOpen', Object.keys(o).length ? JSON.stringify(o) : null); } catch (e) {} });
  });
}
window.qpLookFoldProgression = qpLookFoldProgression;
window.applySheetLook = applySheetLook; window.setSheetLook = setSheetLook;
(function () {
  const css = `
/* cards */
body.qp-look #content{font-family:var(--font-ui);font-size:max(13px,var(--fmin,0px))}
body.qp-look .panel{border-radius:var(--radius,8px);padding:12px 14px;box-shadow:none}
body.qp-look .panel-title{font-family:var(--font-label);font-size:max(13px,var(--fmin,0px));font-weight:500;letter-spacing:calc(.1em*var(--track,1));color:var(--accent);border-bottom:none;padding-bottom:0;margin-bottom:10px}
body.qp-look .panel-title .tbtn{letter-spacing:calc(.3px*var(--track,1))}
/* small labels, like the Quick Play stat captions */
body.qp-look .field-label,body.qp-look .stat-label{font-family:var(--font-label);font-weight:500;text-transform:var(--caps,uppercase);color:var(--text3)}
body.qp-look .field-label{margin-bottom:4px}
/* fields: soft tiles instead of outlined boxes */
/* a visible edge on every field: a borderless tile disappears wherever the surface behind it is the same shade (the login card, for one) */
body.qp-look .info-input,body.qp-look .choice-select,body.qp-look .field-select{background:var(--bg3);border:1px solid var(--border2,var(--border));border-radius:var(--radius,8px);font-size:max(14px,var(--fmin,0px))}
body.qp-look .info-input:focus,body.qp-look .choice-select:focus,body.qp-look .field-select:focus{border-color:var(--accent);outline:none}
/* buttons and pills */
body.qp-look .tbtn{border-radius:14px}
body.qp-look .meta-pill,body.qp-look .choice-pill{padding:3px 9px;border-radius:12px;background:var(--bg3);border:1px solid transparent;color:var(--text2);font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));text-transform:none}
body.qp-look .choice-pill.selected,body.qp-look .choice-pill.active{color:var(--text);border-color:var(--accent)}
/* tab strip: the Quick Play jump bar */
body.qp-look #page-tabs{gap:6px;padding:8px 12px;align-items:center;border-bottom:none;box-shadow:0 6px 10px -8px rgba(0,0,0,.6)}
body.qp-look .page-tab{padding:6px 12px;min-height:0;border-radius:14px;border:1px solid transparent;background:var(--bg3);color:var(--text2);font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));font-weight:400;letter-spacing:0;text-transform:none}
body.qp-look .page-tab.active{color:var(--text);border-color:var(--accent);font-weight:700}
/* headline numbers */
body.qp-look .stat-badge{font-family:var(--font-title);font-size:26px !important;font-weight:700;line-height:1.1;background:none;border:none;box-shadow:none;min-width:0 !important;height:auto;padding:0}
body.qp-look #hp-max,body.qp-look #hp-current,body.qp-look #hp-temp{font-family:var(--font-title);font-weight:700}
/* rows: hairlines between items rather than a box round each one */
body.qp-look .magic-item-row,body.qp-look .feat-card,body.qp-look .feat-slot-row{background:transparent;border:none;border-bottom:1px solid var(--border);border-radius:0;padding:10px 0;margin-bottom:0}
body.qp-look .magic-item-row:last-child,body.qp-look .feat-card:last-child,body.qp-look .feat-slot-row:last-child{border-bottom:none}
body.qp-look .sp-known-row{background:transparent;border:none;border-bottom:1px solid var(--border);border-radius:0;min-height:34px}
body.qp-look .sp-known-row:hover,body.qp-look .magic-item-row:hover{background:var(--bg3)}
/* the level / school badge grew with the text-size floor and no longer fitted its 24px column, so it ran into the spell's name: give it a real column and some air */
body.qp-look .sp-known-row{grid-template-columns:16px 44px minmax(0,1fr) minmax(0,2fr) auto auto auto;gap:0 10px}
body.qp-look .sp-level-badge{min-width:44px;line-height:1.2}
body.qp-look .sp-name{font-family:var(--font-ui);font-size:max(14px,var(--fmin,0px));font-weight:700;padding-left:2px}
body.qp-look .sp-spellbook-row{font-weight:700;font-size:max(13px,var(--fmin,0px))}
@container sheet (max-width:820px) {
  /* phones: the one-line summary had about 70px and the name about 40px - drop the summary (tap the row for the full spell) and give the name the room */
  body.qp-look .sp-known-row{grid-template-columns:14px 42px minmax(0,1fr) auto auto auto;gap:0 6px;padding-left:2px;padding-right:2px}
  body.qp-look .sp-known-row .sp-short-desc{display:none}
  body.qp-look .sp-level-badge{min-width:42px}
}
@container sheet (max-width:820px) {
  /* phones: a row with a source tag ("Book of Shadows", "The Genie") or an
     "at will" tag left the name a couple of pixels, so it vanished. The row
     flows instead: the name keeps room for itself, and tags that don't fit
     beside it move to a second line under the name. */
  .sp-known-row{display:flex;flex-wrap:wrap;align-items:center;column-gap:6px;row-gap:4px}
  .sp-known-row > .sp-pip{flex:0 0 auto}
  .sp-known-row > .sp-level-badge{flex:0 0 42px;min-width:42px}
  .sp-known-row > .sp-name{flex:1 1 8em;min-width:8em}
  .sp-known-row > .sp-short-desc{display:none}
  .sp-known-row > .sp-tags,.sp-known-row > .sp-tag{flex:0 0 auto}
  .sp-known-row > .sp-tags{display:flex;flex-wrap:wrap;gap:3px}
  .sp-known-row > :last-child:empty{display:none}
}
body.qp-look .inv-row{background:transparent;border:none;border-bottom:1px solid var(--border);border-radius:0}
body.qp-look .inv-row:hover{background:var(--bg3)}
/* ability scores: tiles, like the Quick Play stat boxes */
body.qp-look .ability-row{background:var(--bg3);border:none;border-radius:var(--radius,8px);margin-bottom:6px}
/* spell levels: the same full-width bar Quick Play uses */
body.qp-look .sp-level-group-hdr{font-family:var(--font-label);font-size:max(13px,var(--fmin,0px));font-weight:700;letter-spacing:calc(.08em*var(--track,1));text-transform:var(--caps,uppercase);color:var(--accent);margin:16px 0 6px;padding:8px 12px;background:var(--bg3);border:none;border-left:5px solid var(--accent);border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
/* pop-ups */
body.qp-look .modal-box{border-radius:var(--radius,8px)}
body.qp-look .modal-title{font-size:max(13px,var(--fmin,0px));letter-spacing:calc(.1em*var(--track,1));color:var(--accent);border-bottom:1px solid var(--border)}
/* ── Main sheet: rows, counters and pills in the Quick Play idiom ── */
body.qp-look .main-grid,body.qp-look .main-left,body.qp-look .main-right{gap:12px}
/* saves and skills: chips, with proficient ones outlined (as on Quick Play) */
body.qp-look .save-row,body.qp-look .skill-row{padding:6px 10px;margin:4px 0;border:1px solid transparent;border-bottom:1px solid transparent;border-radius:12px;background:var(--bg3);font-size:max(13px,var(--fmin,0px))}
body.qp-look .save-row:has(.prof-dot.prof),body.qp-look .skill-row:has(.prof-dot.prof),body.qp-look .skill-row:has(.expert-dot.expert){border-color:var(--accent);color:var(--text)}
body.qp-look .skill-name,body.qp-look .save-name{font-family:var(--font-ui);font-size:max(13px,var(--fmin,0px))}
body.qp-look .skill-val,body.qp-look .save-val{font-family:var(--font-title);font-size:max(15px,var(--fmin,0px));font-weight:700}
body.qp-look .skill-ability{font-family:var(--font-label);font-size:max(9px,var(--fmin,0px));letter-spacing:calc(.08em*var(--track,1));color:var(--text3)}
/* ability scores */
body.qp-look .ability-row{padding:6px 8px}
body.qp-look .ability-input{font-family:var(--font-title);font-weight:700;background:var(--bg2);border:1px solid var(--border2,var(--border))}
body.qp-look .ability-mod{font-family:var(--font-title);font-size:16px;background:none;color:var(--accent)}
body.qp-look .ability-label{font-family:var(--font-label);font-size:max(10px,var(--fmin,0px));letter-spacing:calc(.08em*var(--track,1));color:var(--text3)}
/* quick stats */
body.qp-look .qs-row{padding:7px 0}
body.qp-look .qs-label{font-family:var(--font-ui);font-size:max(13px,var(--fmin,0px));color:var(--text2)}
body.qp-look .qs-val{font-family:var(--font-title);font-size:max(15px,var(--fmin,0px));font-weight:700}
/* resources: item name in bold, big count, pill badge */
body.qp-look .resource-entry{padding:10px 0}
body.qp-look .resource-name{font-family:var(--font-ui);font-size:max(14px,var(--fmin,0px));font-weight:700;letter-spacing:0;text-transform:none}
body.qp-look .resource-recovery{border-radius:10px;padding:2px 8px}
body.qp-look .resource-counter-val{font-family:var(--font-title);font-size:24px}
body.qp-look .resource-counter-btn{border-radius:50%}
/* attacks: one line per weapon, hairline between */
body.qp-look .attack-row{background:transparent !important;border:none !important;border-bottom:1px solid var(--border) !important;border-radius:0 !important;padding:10px 0 !important}
body.qp-look .attack-name{font-family:var(--font-ui);font-size:max(14px,var(--fmin,0px));font-weight:700}
body.qp-look .attack-sub{font-size:max(11px,var(--fmin,0px));color:var(--text3)}
body.qp-look .attack-stat{font-family:var(--font-title);font-size:max(15px,var(--fmin,0px));font-weight:700}
body.qp-look .attack-stat-label{font-family:var(--font-label);font-size:max(9px,var(--fmin,0px));letter-spacing:calc(.08em*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3);font-weight:400}
/* pills and pips */
body.qp-look .condition-pill,body.qp-look .resist-pill{padding:4px 10px;border-radius:12px;font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px))}
body.qp-look .exh-pip{width:26px;height:26px;border-radius:50%;font-size:max(11px,var(--fmin,0px))}
body.qp-look .spell-stat-box{background:var(--bg3);border:none;border-radius:var(--radius,8px)}
body.qp-look .spell-stat-label{font-family:var(--font-label);font-size:max(9px,var(--fmin,0px));letter-spacing:calc(.08em*var(--track,1));color:var(--text3)}
body.qp-look .spell-stat-val{font-family:var(--font-title);font-weight:700}
body.qp-look .choice-label,body.qp-look .cc-summary-label{font-family:var(--font-label);font-size:max(10px,var(--fmin,0px));letter-spacing:calc(.08em*var(--track,1))}
/* ── Features tab ── */
body.qp-look #page-features > div{max-width:1050px !important}
/* level headings: the full-width bar Quick Play uses for spell levels */
body.qp-look .feat-unified-header{margin:20px -14px 4px;padding:8px 14px;background:var(--bg3);border:none;border-left:5px solid var(--accent);border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
body.qp-look .feat-unified-header:first-child{margin-top:8px;padding-top:8px}
body.qp-look .feat-unified-level{font-family:var(--font-label);font-size:max(13px,var(--fmin,0px));font-weight:700;letter-spacing:calc(.08em*var(--track,1));color:var(--accent)}
/* each feature: a bold name and readable text, not a coloured pill */
body.qp-look .feat-pill-item{padding:12px 0}
body.qp-look .feat-pill-badge{padding:0;border:none;background:none;border-radius:0;font-family:var(--font-ui);font-size:max(15px,var(--fmin,0px));font-weight:700;color:var(--text);line-height:1.3}
body.qp-look .feat-pill-source{font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3)}
body.qp-look .feat-pill-usage{background:var(--accent);color:var(--on-accent,var(--bg));border-radius:10px;padding:1px 8px;font-size:max(11px,var(--fmin,0px))}
body.qp-look .feat-pill-desc{font-family:var(--font-ui);font-size:max(13px,var(--fmin,0px));line-height:1.6;color:var(--text2);margin-top:4px;max-width:78ch}
body.qp-look .feat-pill-desc table{font-size:max(12px,var(--fmin,0px))}
details.qp-prog > summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;font-family:var(--font-label);font-size:max(12px,var(--fmin,0px));letter-spacing:calc(.1em*var(--track,1));text-transform:var(--caps,uppercase);color:var(--accent);padding:2px 0}
details.qp-prog > summary::-webkit-details-marker{display:none}
details.qp-prog > summary::before{content:'\\25B8';display:inline-block;margin-right:2px;transition:transform .15s}details.qp-prog[open] > summary::before{transform:rotate(90deg)}
details.qp-prog .qp-prog-n{font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));letter-spacing:0;text-transform:none;color:var(--text2)}
details.qp-prog[open] > summary{margin-bottom:8px}
/* progression tables: a quiet inset block with room to read */
body.qp-look #page-features .panel > div[style="margin:8px 0"],body.qp-look #page-features .panel div[style="margin:8px 0"]{background:var(--bg3);border-radius:var(--radius,8px);padding:10px 14px;margin:10px 0 !important}
body.qp-look #page-features div[style*="font-size:max(9px"][style*="text-transform:var(--caps,uppercase)"]{font-family:var(--font-label) !important;font-size:max(12px,var(--fmin,0px)) !important;letter-spacing:calc(.1em*var(--track,1)) !important;margin-bottom:8px !important}
body.qp-look #page-features .panel table{font-family:var(--font-ui) !important;font-size:max(12px,var(--fmin,0px)) !important}
body.qp-look #page-features .panel table th{font-family:var(--font-label);font-size:max(9px,var(--fmin,0px));font-weight:500;letter-spacing:calc(.08em*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3);padding:4px 6px}
body.qp-look #page-features .panel table td{padding:5px 6px;border-top:1px solid var(--border)}
@container sheet (max-width:820px) {
  body.qp-look .feat-unified-header{margin-left:-12px;margin-right:-12px;padding-left:12px;padding-right:12px}
  body.qp-look .feat-pill-desc{font-size:max(14px,var(--fmin,0px))}
  body.qp-look .skill-row,body.qp-look .save-row{padding:8px 10px}
}
/* ── DM panel ── most of it is styled inline, so these rules match on those inline styles */
body.qp-look #page-dm > div{max-width:1200px !important}
body.qp-look #page-dm [style*="letter-spacing:calc(1.5px*var(--track,1))"][style*="text-transform:var(--caps,uppercase)"]{font-family:var(--font-label) !important;font-size:max(13px,var(--fmin,0px)) !important;letter-spacing:calc(.1em*var(--track,1)) !important;color:var(--accent) !important}
body.qp-look #dm-content > div:first-child{border-bottom:none !important;gap:6px !important;margin-bottom:12px !important;padding:2px 0 8px;box-shadow:0 6px 10px -8px rgba(0,0,0,.6)}
body.qp-look .dm-tab{padding:6px 12px !important;border:1px solid transparent !important;border-radius:14px !important;background:var(--bg3) !important;color:var(--text2) !important;font-family:var(--font-ui) !important;font-size:max(12px,var(--fmin,0px)) !important;font-weight:400 !important;letter-spacing:0 !important;text-transform:none !important}
body.qp-look .dm-tab[style*="color: var(--accent)"],body.qp-look .dm-tab[style*="color:var(--accent)"]{border-color:var(--accent) !important;color:var(--text) !important;font-weight:700 !important}
body.qp-look #page-dm [id^="dm-char-card-"]{border-radius:var(--radius,8px) !important;box-shadow:none !important;padding:12px 14px !important}
body.qp-look #page-dm [id^="dm-char-card-"] [style*="border:1px solid var(--border)"]:not([style*="border-radius:50%"]):not(input):not(select):not(textarea){background:rgba(0,0,0,.2) !important;border-color:transparent !important;border-radius:var(--radius,8px) !important}
body.qp-look #page-dm [id^="dm-char-card-"] :is(input:not([type="checkbox"]),select,textarea){background:rgba(0,0,0,.25) !important;border:1px solid var(--border) !important;border-radius:var(--radius,8px) !important}
body.qp-look #page-dm [id^="dm-glance-"]{border-radius:var(--radius,8px) !important;background:var(--bg3) !important;padding-top:6px !important;padding-bottom:6px !important}
body.qp-look #dm-key-stats > *{border-radius:var(--radius,8px) !important;box-shadow:none !important}
body.qp-look #page-dm .sp-browser-row{background:transparent;border:none;border-bottom:1px solid var(--border);border-radius:0}
body.qp-look #page-dm .sp-browser-row:hover{background:var(--bg3)}
body.qp-look #page-dm .spell-search-input,body.qp-look #page-dm .spell-filter-sel{background:var(--bg3);border:1px solid var(--border2,var(--border));border-radius:var(--radius,8px);font-size:max(14px,var(--fmin,0px))}
@container sheet (max-width:820px) { body.qp-look .dm-tab{padding:8px 12px !important;font-size:max(13px,var(--fmin,0px)) !important} }
/* ══ Readability ══ a floor under text size, calmer small capitals, and
   text columns that don't run too wide. Measured before this pass: about
   half the Main sheet's text and over two thirds of the Spells and
   Inventory tabs' was under 11px, on phones as well as desktop. */
/* labels and captions: 11px, with less letter-spacing so they stay compact */
body.qp-look :is(.field-label,.stat-label,.qp-sl,.spell-stat-label,.attack-stat-label,.skill-ability,.ability-label,.cc-summary-label,.currency-sub,
  .resource-counter-label,.slot-level-label,.slot-level-count,.feat-source-legend-item,.qp-hs,.qp-lvl-s,.qp-spsub,.feat-slot-badge,.feat-summary-pill,
  .attune-btn,.add-row-btn,.feat-choice-btn,.resource-recovery,.sp-level-badge,.choice-label){font-size:max(11px,var(--fmin,0px));letter-spacing:calc(.05em*var(--track,1))}
body.qp-look .qp-table th,body.qp-look #page-features .panel table th{font-size:max(11px,var(--fmin,0px));letter-spacing:calc(.05em*var(--track,1))}
/* secondary text: 12px */
body.qp-look :is(.sp-browser-school,.sp-add-btn,.sp-short-desc,.qp-dim,.feat-pill-source,.attack-sub,.feat-slot-label,.qp-xm,.qp-spmode,.feat-pill-usage,.currency-label,.choice-desc,.qs-sub){font-size:max(12px,var(--fmin,0px))}
body.qp-look .tbtn{font-size:max(11px,var(--fmin,0px))}
/* tags squeezed into rows: 10px is the smallest anything gets */
body.qp-look :is(.sp-tag,.sp-school-abbr,.attack-type-badge,.mc-primary-label){font-size:max(10px,var(--fmin,0px))}
body.qp-look .ability-stepper button{font-size:max(10px,var(--fmin,0px))}
/* text sized inline in the page's own markup */
body.qp-look #content :is([style*="font-size:max(7px"],[style*="font-size: max(7px"],[style*="font-size:max(8px"],[style*="font-size: max(8px"],[style*="font-size:max(9px"],[style*="font-size: max(9px"],[style*="font-size:max(10px"],[style*="font-size: max(10px"]):not(.inv-row *){font-size:max(11px,var(--fmin,0px)) !important}
body.qp-look #content :is([style*="font-size:max(11px"],[style*="font-size: max(11px"]):not(.inv-row *){font-size:max(12px,var(--fmin,0px)) !important}
/* inventory rows are packed tight (badge, tick, weight, count, buttons): only lift their very smallest text, and only on wide screens */
@container sheet (min-width:821px) { body.qp-look .inv-row :is([style*="font-size:max(7px"],[style*="font-size: max(7px"],[style*="font-size:max(8px"],[style*="font-size: max(8px"]){font-size:max(10px,var(--fmin,0px)) !important} }
body.qp-look .modal-box :is([style*="font-size:max(8px"],[style*="font-size: max(8px"],[style*="font-size:max(9px"],[style*="font-size: max(9px"],[style*="font-size:max(10px"],[style*="font-size: max(10px"]){font-size:max(11px,var(--fmin,0px)) !important}
/* body text: comfortable leading and a sensible line length */
body.qp-look :is(.qp-text,.qp-full,.qp-itemtext,.qp-note,.feat-pill-desc,.choice-desc){line-height:1.6}
body.qp-look :is(.qp-text,.qp-full,.qp-itemtext,.qp-note,.qp-other,.qp-upbox){max-width:82ch}
body.qp-look #page-inventory .panel > div[style*="font-size"]{max-width:82ch}
body.qp-look .sp-short-desc{color:var(--text2)}
@container sheet (max-width:820px) {
  /* phones: one step larger again */
  body.qp-look :is(.field-label,.stat-label,.qp-sl,.spell-stat-label,.attack-stat-label,.skill-ability,.ability-label,.cc-summary-label,.currency-sub,
    .resource-counter-label,.slot-level-label,.slot-level-count,.feat-source-legend-item,.qp-hs,.qp-lvl-s,.qp-spsub,.feat-slot-badge,.feat-summary-pill,
    .attune-btn,.add-row-btn,.feat-choice-btn,.resource-recovery,.sp-level-badge,.choice-label){font-size:max(12px,var(--fmin,0px))}
  body.qp-look :is(.sp-browser-school,.sp-add-btn,.sp-short-desc,.qp-dim,.feat-pill-source,.attack-sub,.feat-slot-label,.qp-xm,.qp-spmode,.feat-pill-usage,.currency-label,.choice-desc,.qs-sub){font-size:max(13px,var(--fmin,0px))}
  body.qp-look :is(.sp-tag,.sp-school-abbr,.attack-type-badge,.mc-primary-label){font-size:max(11px,var(--fmin,0px))}
  body.qp-look #content :is([style*="font-size:max(7px"],[style*="font-size: max(7px"],[style*="font-size:max(8px"],[style*="font-size: max(8px"],[style*="font-size:max(9px"],[style*="font-size: max(9px"],[style*="font-size:max(10px"],[style*="font-size: max(10px"]):not(.inv-row *){font-size:max(12px,var(--fmin,0px)) !important}
  body.qp-look #content :is([style*="font-size:max(11px"],[style*="font-size: max(11px"]):not(.inv-row *){font-size:max(13px,var(--fmin,0px)) !important}
}

/* ══ Square variant ══ every pill, chip, card and pop-up as a crisp box.
   One corner size everywhere, and a header band on cards and pop-ups. */
body.qp-square{--radius:3px;--radius-lg:3px;--qsq:3px}
/* anything that was pill- or circle-shaped */
body.qp-square :is(.tbtn,.page-tab,.dm-tab,.meta-pill,.choice-pill,.condition-pill,.resist-pill,.resource-recovery,.resource-counter-btn,.exh-pip,.slot-pip,.sp-tag,.btn-primary,.btn-sm,
  .save-row,.skill-row,.ability-row,.feat-pill-usage,.active-effect-btn,.theme-swatch-btn,
  .qp-chip,.qp-badge,.qp-fxb,.qp-pip,.qp-mini,.qp-upsel,.qp-stat,.qp-result,.qp-calc,.qp-upbox,.qp-itemnote,.qp-card,.panel,.modal-box,
  .info-input,.choice-select,.field-select,.spell-search-input,.spell-filter-sel,.stat-badge){border-radius:var(--qsq) !important}
body.qp-square .qp-bar a,body.qp-square .qp-bar span,body.qp-square .qp-spmode span,body.qp-square #sheet-look-row button{border-radius:var(--qsq) !important}
body.qp-square #page-dm [id^="dm-char-card-"],body.qp-square #page-dm [id^="dm-glance-"],body.qp-square #dm-key-stats > *,
body.qp-square #page-dm [id^="dm-char-card-"] :is(input,select,textarea,div,span,button):not([style*="border-radius:50%"]){border-radius:var(--qsq) !important}
body.qp-square #ss-store-overlay > div,body.qp-square #mg-create-overlay > div,body.qp-square #sim-create-overlay > div,body.qp-square #pdf-choice,body.qp-square #theme-picker-panel{border-radius:var(--qsq) !important}
/* tabs: flat boxes; the open one is filled */
body.qp-square .page-tab,body.qp-square .dm-tab{border:1px solid var(--border) !important;background:var(--bg2) !important}
body.qp-square .page-tab.active,body.qp-square .dm-tab[style*="color: var(--accent)"],body.qp-square .dm-tab[style*="color:var(--accent)"]{background:var(--accent) !important;border-color:var(--accent) !important;color:var(--on-accent,var(--bg)) !important}
body.qp-square .qp-bar a,body.qp-square .qp-bar span{border:1px solid var(--border)}
/* chips: thin outline so each reads as a tile */
body.qp-square :is(.qp-chip,.save-row,.skill-row,.meta-pill,.choice-pill,.condition-pill){border:1px solid var(--border)}
body.qp-square .qp-chip.prof,body.qp-square .save-row:has(.prof-dot.prof),body.qp-square .skill-row:has(.prof-dot.prof),body.qp-square .skill-row:has(.expert-dot.expert){border-color:var(--accent);box-shadow:inset 3px 0 0 var(--accent)}
body.qp-square .qp-pip,body.qp-square .exh-pip,body.qp-square .slot-pip{border-radius:2px !important}
/* cards: a header band with an accent edge, the same device as the level bars */
body.qp-square .panel{padding:0 14px 12px}
body.qp-square .panel-title{margin:0 -14px 12px;padding:9px 14px;background:var(--bg3);border-bottom:1px solid var(--border);border-left:4px solid var(--accent);min-height:38px}
body.qp-square .qp-card{padding:0 14px 12px}
body.qp-square .qp-h{margin:0 -14px 10px;padding:9px 14px;background:var(--bg3);border-bottom:1px solid var(--border);border-left:4px solid var(--accent)}
body.qp-square .qp-card.qp-shut{padding-bottom:0}body.qp-square .qp-card.qp-shut > .qp-h{margin-bottom:0;border-bottom:none}
body.qp-square .qp-lvl{border-left-width:4px}
body.qp-square #page-features .panel > div[style="margin:8px 0"],body.qp-square #page-features .panel div[style="margin:8px 0"]{border:1px solid var(--border)}
/* pop-ups: square, with the same header band and a boxed close button */
body.qp-square .modal-box{border:1px solid var(--border2,var(--border));box-shadow:0 18px 50px rgba(0,0,0,.55)}
body.qp-square .modal-title{margin-bottom:16px;padding:10px 12px;background:var(--bg3);border:1px solid var(--border);border-left:4px solid var(--accent);color:var(--text);font-size:max(13px,var(--fmin,0px));letter-spacing:calc(.1em*var(--track,1))}
body.qp-square .modal-close{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:1px solid var(--border);border-radius:var(--qsq);background:var(--bg2);flex-shrink:0}
body.qp-square .modal-close:hover{border-color:var(--red)}
@container sheet (max-width:820px) {
  body.qp-square .panel{padding:0 12px 12px}body.qp-square .panel-title{margin:0 -12px 12px;padding:10px 12px}
  body.qp-square .qp-card{padding:0 12px 12px}body.qp-square .qp-h{margin:0 -12px 10px;padding:10px 12px}
}
/* the Sheet style switch itself */
#sheet-look-row{border-top:1px solid var(--border);margin-top:10px;padding-top:8px}
#sheet-look-row .lbl{font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));letter-spacing:calc(.5px*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3);margin-bottom:6px}
#sheet-look-row .opts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#sheet-look-row button{min-height:32px;padding:5px 8px;border:1px solid var(--border);border-radius:14px;background:var(--bg3);color:var(--text2);font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));cursor:pointer}
#sheet-look-row button.on{border-color:var(--accent);color:var(--accent);font-weight:700}
@container sheet (max-width:820px) {
  body.qp-look #content{font-size:max(14px,var(--fmin,0px))}
  body.qp-look .panel{padding:12px}
  body.qp-look .page-tab{padding:8px 12px;font-size:max(13px,var(--fmin,0px))}
}`;
  const st = document.createElement('style'); st.id = 'qp-look-css'; st.textContent = css; document.head.appendChild(st);
  const panel = document.getElementById('theme-picker-panel');
  if (panel && !document.getElementById('sheet-look-row')) {
    const row = document.createElement('div'); row.id = 'sheet-look-row';
    row.innerHTML = `<div class="lbl">Sheet style</div><div class="opts"><button data-look="new" onclick="setSheetLook('new')">New</button><button data-look="square" onclick="setSheetLook('square')">Square</button><button data-look="qp" onclick="setSheetLook('qp')">Rounded</button><button data-look="classic" onclick="setSheetLook('classic')">Classic</button></div>`;
    panel.appendChild(row);
  }
  // fold the progression tables whenever the Features tab is (re)built
  const _pf = window.populateFeaturesTab;
  if (typeof _pf === 'function' && !_pf._qpLook) {
    const w = function () { const r = _pf.apply(this, arguments); try { qpLookFoldProgression(); } catch (e) { console.warn('[look] progression fold', e.message); } return r; };
    w._qpLook = true; window.populateFeaturesTab = w;
  }
  applySheetLook();
})();
