// ═══════════════════════════════════════════════════════════════════════
// SPELL WINDOW ON iPHONE (step 91)
// iPhone Safari could keep painting the previous glyph after Render, Lines or
// Finish changed (the page is scaled with CSS zoom, and Safari does not always
// repaint an inline SVG that is swapped in place). The drawing is now put in
// as a brand-new element each time and its box is re-laid out.
// ═══════════════════════════════════════════════════════════════════════
{ const _o = renderSpellDetailGlyph; renderSpellDetailGlyph = function () {
    const r = _o.apply(this, arguments);
    try {
      const g = document.getElementById('spell-detail-glyph'); if (!g) return r;
      const old = g.querySelector('svg'); if (old) { const fresh = old.cloneNode(true); old.replaceWith(fresh); }
      g.style.display = 'none'; void g.offsetHeight; g.style.display = '';
    } catch (e) {}
    return r; };
  window.renderSpellDetailGlyph = renderSpellDetailGlyph; }
