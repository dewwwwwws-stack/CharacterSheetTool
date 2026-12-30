// ═══════════════════════════════════════════════════════════
// Spells tab, coloured from the active theme. Drawn as an <img> so a long list
// stays light; cached per spell and theme.
// ═══════════════════════════════════════════════════════════
const _sgThumbCache = new Map();
// The thumbnail follows the glyph layout and line style the character uses for its spells
// (its own choice, else the DM's default for its class, else Arcane / Skilled)
function _sgThumbPrefs() {
  try { if (typeof resolveSpellGlyphPrefs === 'function') return resolveSpellGlyphPrefs(); } catch (e) {}
  return { style: 'skilled', format: 'arcane' };
}
// Speed: a full glyph is a big SVG with blur filters - painting dozens of them on every list redraw lags.
// Each thumbnail is drawn once into a small bitmap (2x for sharp screens) and the bitmap is reused, also
// across visits (browser storage, best effort). Until its bitmap is ready a row shows an empty space.
const _SG_PX = 52, _SG_STORE = 'sgThumbs.v4';   // v4: earlier thumbnails were squashed (glyph SVGs had no size, so Chrome drew them at 300x150)
let _sgStore = null;
try { ['sgThumbs.v2', 'sgThumbs.v3'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
function _sgStoreGet() {
  if (_sgStore) return _sgStore;
  try { _sgStore = JSON.parse(localStorage.getItem(_SG_STORE) || '{}') || {}; } catch (e) { _sgStore = {}; }
  return _sgStore;
}
let _sgStoreTimer = null;
function _sgStoreSave() {
  clearTimeout(_sgStoreTimer);
  _sgStoreTimer = setTimeout(() => {
    try {
      const st = _sgStoreGet(), keys = Object.keys(st);
      let size = 0; for (const k of keys.slice().reverse()) { size += k.length + String(st[k]).length; if (size > 1.2e6) delete st[k]; }   // keep it small: the newest ones
      localStorage.setItem(_SG_STORE, JSON.stringify(st));
    } catch (e) {}
  }, 800);
}
const _sgPending = new Map();
function _sgRaster(ck, svg) {
  if (_sgPending.has(ck)) return;
  _sgPending.set(ck, true);
  const im = new Image();
  // the glyph SVGs carry only a square viewBox: without a width and height a browser sizes the image at 300x150
  // and drawing that onto the square canvas squashes the glyph to half its width
  if (!/<svg[^>]*\swidth=/.test(svg)) svg = svg.replace(/<svg\b/, `<svg width="${_SG_PX * 4}" height="${_SG_PX * 4}"`);
  const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const put = (url, keep) => {
    _sgThumbCache.set(ck, url); if (keep) { _sgStoreGet()[ck] = url; _sgStoreSave(); }
    document.querySelectorAll('img.sp-glyph-thumb[data-sgk]').forEach(el => { if (el.dataset.sgk === ck) el.src = url; });
  };
  im.onload = () => {
    // which is slower to paint but always matches the chosen layout
    try {
      const c = document.createElement('canvas'); c.width = c.height = _SG_PX;
      c.getContext('2d').drawImage(im, 0, 0, _SG_PX, _SG_PX);
      put(c.toDataURL('image/png'), true);
    } catch (e) { put(svgUrl, false); }
    _sgPending.delete(ck);
  };
  im.onerror = () => { _sgPending.delete(ck); put(svgUrl, false); };
  im.src = svgUrl;
}
const _SG_BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
let _sgMemo = null;
function _sgThumbHtml(key) {
  try {
    if (typeof SpellGlyph === 'undefined' || typeof _sgPalette !== 'function') return '';
    // theme colours and glyph choice are read once per list redraw, not once per row
    const now = performance.now();
    if (!_sgMemo || now - _sgMemo.t > 300) _sgMemo = { t: now, P: _sgPalette(), G: _sgThumbPrefs() };
    const P = _sgMemo.P, G = _sgMemo.G, ck = key + '|' + P.sig + '|' + G.style + '|' + G.format;
    let url = _sgThumbCache.get(ck);
    if (url === undefined) {
      const st = _sgStoreGet()[ck];
      if (st) { url = st; _sgThumbCache.set(ck, st); }
    }
    if (url === undefined) {
      const sp = SRD_SPELL_LIST.find(s => s.key === key);
      let svg = sp && (SpellGlyph.thumbOf ? SpellGlyph.thumbOf(sp, G.style, G.format) : SpellGlyph.thumb(sp));
      if (!svg) { _sgThumbCache.set(ck, ''); return ''; }
      svg = typeof _sgThemeSvg === 'function' ? _sgThemeSvg(svg) : svg;
      _sgRaster(ck, svg);
      url = _SG_BLANK;
    }
    if (!url) return '';
    return `<img class="sp-glyph-thumb" alt="" aria-hidden="true" data-sgk="${ck.replace(/"/g, '&quot;')}" src="${url}">`;
  } catch (e) { return ''; }
}
window._sgThumbHtml = _sgThumbHtml;
// re-colour the list when the theme changes
(function () {
  let last = '';
  new MutationObserver(() => { try { const s = _sgPalette().sig; if (s !== last) { last = s; _sgMemo = null; if (document.querySelector('.sp-glyph-thumb') && typeof renderKnownSpells === 'function') renderKnownSpells(); } } catch (e) {} })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'data-custom-theme'] });
})();

// a new layout or line style (or the DM's class default arriving) redraws the list's thumbnails
(function () {
  const redraw = () => { try { if (document.querySelector('.sp-glyph-thumb') && typeof renderKnownSpells === 'function') renderKnownSpells(); } catch (e) {} };
  if (typeof setSpellGlyphPrefs === 'function') {
    const _o = setSpellGlyphPrefs;
    setSpellGlyphPrefs = function () { const r = _o.apply(this, arguments); _sgMemo = null; redraw(); return r; };
    window.setSpellGlyphPrefs = setSpellGlyphPrefs;
  }
  if (typeof ensureDMGlyphDefaultsLoaded === 'function') {
    const _e = ensureDMGlyphDefaultsLoaded;
    ensureDMGlyphDefaultsLoaded = async function () {
      const before = JSON.stringify(_sgThumbPrefs());
      const r = await _e.apply(this, arguments);
      if (JSON.stringify(_sgThumbPrefs()) !== before) { _sgMemo = null; redraw(); }
      return r;
    };
    window.ensureDMGlyphDefaultsLoaded = ensureDMGlyphDefaultsLoaded;
  }
  // the DM's per-class defaults are otherwise only fetched when a spell window opens
  setTimeout(() => { try { if (typeof ensureDMGlyphDefaultsLoaded === 'function') ensureDMGlyphDefaultsLoaded(); } catch (e) {} }, 3000);
})();
