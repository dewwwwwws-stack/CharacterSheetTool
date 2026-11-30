
// ═══════════════════════════════════════════════════════════════════════
// PREVIEW GUARD - read-only enforcement for Party Overview sheet previews
// While window._previewMode is set, a capture-phase guard decides every
// click / key / form event before any handler on the sheet can see it:
// only "look, don't touch" actions get through (opening detail and info
// modals, switching tabs, closing things, expanding sections). Anything
// not on the allow-list is dropped. The CSS below only makes the allowed
// things hoverable; the guard is the actual enforcement, and Store.putFile
// refuses character writes during a preview as a final backstop.
// ═══════════════════════════════════════════════════════════════════════
const PV_VIEW_FNS = new Set([
  // detail / info modals
  'openSpellDetailModal', 'openMagicItemDetailModal', 'openInventoryItemDetailModal', 'openWeaponDetail', 'openArmorDetail',
  'openTreasureDetailModal', 'openToolDetailModal', 'openClassFeatureInfoModal', 'openFeatInfoModal', 'openRaceInfoModal',
  'openBackgroundInfoModal', 'openCurrentRaceInfo', 'openInvocationInfoModal', 'openConditionInfoModal', 'openWeaponMasteryInfoModal',
  'openMutationDetailModal', 'openResourceDetail', 'openGlossaryBrowser', 'openGlossaryTermModal',
  // plain gear has no separate viewer: its edit window opens, with every field and button inert
  'openGearEditModal',
  // navigation, expanding, closing
  'qpJump', 'qpOpenRule', 'qpToggleCard', 'qpSpellTextMode', 'spCastAt', 'closeModal', 'switchPage', 'jumpToFeatureByName', 'scrollToAndOpenSpellbook',
  'toggleProfPanelExpanded', 'toggleSkilledToolsExpanded', 'toggleSpellbook', 'toggleFullClassSpellList',
  // top bar: things that belong to the viewer, not the previewed character
  'exitPreviewMode', 'openPartyOverview', 'toggleTheme', 'toggleThemePicker', 'doLogout', 'exportCharacterPdf',
]);
// form controls that only change what is being looked at
const PV_VIEW_CONTROLS = '#spell-detail-source-select, #spell-detail-upcast-select';
// containers that are always usable
const PV_OPEN_AREAS = '.modal-close, #preview-banner, #page-tabs, #theme-picker-panel, #pdf-choice';

function _pvCodeAllowed(code) {
  let c = String(code || '').trim();
  if (!c) return false;
  if (/^if\s*\(\s*event\.target\s*===\s*this\s*\)\s*closeModal\(['"][\w-]+['"]\)\s*;?$/.test(c)) return true;
  c = c.replace(/^return\s+/, '');
  // every call made at statement level must be a view function
  const calls = [...c.matchAll(/(?:^|;)\s*(?:return\s+)?([A-Za-z_$][\w$.]*)\s*\(/g)].map(m => m[1]);
  if (!calls.length) return false;
  return calls.every(n => n === 'event.stopPropagation' || n === 'event.preventDefault' || PV_VIEW_FNS.has(n));
}
function previewAllowsClick(t) {
  if (!(t instanceof Element)) return true;
  if (t.closest(PV_OPEN_AREAS)) return true;
  if (t.classList.contains('modal-overlay')) return true;                 // backdrop click closes the modal
  for (let el = t; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.matches(PV_VIEW_CONTROLS)) return true;
    if (el.hasAttribute('onclick')) return _pvCodeAllowed(el.getAttribute('onclick'));
    if (el.matches('button, input, select, textarea, label, option, [contenteditable=""], [contenteditable="true"], .sp-pip')) return false;
    if (el.dataset && el.dataset.ttClick) return _pvCodeAllowed(el.dataset.ttClick);
    if (el.hasAttribute('data-glossary-term') || (el.dataset && el.dataset.glossaryWired)) return true;
    if (el.matches('summary, .sp-known-row, .sp-spellbook-row, .magic-item-row')) return true;
    if (el.tagName === 'A' && /^https?:/i.test(el.getAttribute('href') || '')) return true;
  }
  return false;
}
window.previewAllowsClick = previewAllowsClick;

(function () {
  const on = () => !!window._previewMode;
  const stop = e => { e.stopImmediatePropagation(); e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
  const isField = t => t instanceof Element && t.matches('input, select, textarea, [contenteditable=""], [contenteditable="true"]');
  // clicks (mouse, touch, and Enter / Space on a focused button all arrive as click)
  ['click', 'dblclick', 'auxclick', 'contextmenu'].forEach(type => window.addEventListener(type, e => {
    if (!on()) return;
    if (type === 'contextmenu') { if (isField(e.target)) stop(e); return; }
    if (!previewAllowsClick(e.target)) stop(e);
  }, true));
  // opening a dropdown or focusing a field with the pointer
  ['mousedown', 'pointerdown'].forEach(type => window.addEventListener(type, e => {
    if (!on() || !isField(e.target) || e.target.matches(PV_VIEW_CONTROLS)) return;
    stop(e);
  }, true));
  // typing, pasting, dropping, changing a value
  ['beforeinput', 'input', 'change', 'paste', 'cut', 'drop', 'dragstart', 'submit', 'reset'].forEach(type => window.addEventListener(type, e => {
    if (!on()) return;
    const t = e.target;
    if (t instanceof Element && t.matches(PV_VIEW_CONTROLS)) return;
    if (type === 'dragstart' || type === 'drop' || type === 'submit' || type === 'reset' || isField(t)) stop(e);
  }, true));
  window.addEventListener('keydown', e => {
    if (!on() || !isField(e.target) || e.target.matches(PV_VIEW_CONTROLS)) return;
    if (e.key === 'Tab' || e.key === 'Escape') return;
    stop(e);
  }, true);
  // a field can still be reached with Tab: drop focus rather than leave a caret in it
  window.addEventListener('focusin', e => {
    if (!on() || !isField(e.target) || e.target.matches(PV_VIEW_CONTROLS)) return;
    try { e.target.blur(); } catch (err) {}
  }, true);

  // final backstop: no character file is written while a preview is open
  if (typeof Store !== 'undefined' && typeof Store.putFile === 'function' && !Store.putFile._pvGuard) {
    const orig = Store.putFile;
    Store.putFile = function (filename) {
      if (window._previewMode && !String(filename || '').startsWith('_')) {
        return Promise.reject(new Error('Read-only preview - nothing can be saved from here'));
      }
      return orig.apply(this, arguments);
    };
    Store.putFile._pvGuard = true;
  }

  // CSS: let the allowed view actions receive the pointer (the sheet's own
  // preview rules switch pointer events off for everything in a page or modal)
  const fnSel = scope => [...PV_VIEW_FNS].map(f => `body.preview-readonly ${scope} [onclick*="${f}("]`).join(',\n');
  const css = `
${fnSel('.page')},
${fnSel('.modal-overlay')},
body.preview-readonly .page [data-glossary-term], body.preview-readonly .modal-overlay [data-glossary-term],
body.preview-readonly .page [data-tt-click*="jumpToFeatureByName("],
body.preview-readonly .page summary, body.preview-readonly .modal-overlay summary {
  pointer-events: auto !important; cursor: pointer !important;
}
/* the spell and item cards stay fully readable, but their fields don't take the pointer */
body.preview-readonly #spell-detail-modal :is(input, textarea, select):not(#spell-detail-source-select):not(#spell-detail-upcast-select),
body.preview-readonly #magic-item-detail-modal :is(input, textarea, select) {
  pointer-events: none !important;
}
/* action buttons inside those two cards: visibly off, not just inert */
body.preview-readonly #spell-detail-modal button:not(.modal-close),
body.preview-readonly #magic-item-detail-modal button:not(.modal-close) {
  opacity: .45 !important; cursor: not-allowed !important;
}`;
  const st = document.createElement('style'); st.id = 'preview-guard-css'; st.textContent = css;
  document.head.appendChild(st);
})();
