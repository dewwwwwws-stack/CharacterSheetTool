// ═══════════════════════════════════════════════════════════════════════
// SCHOOL SIGILS (step 89)
// One original line sigil per school of magic, drawn in a 100×100 box:
//  - faintly behind every spell glyph (spell window, lists, thumbnails, PDFs)
//  - next to the school name wherever the sheet writes it (spell window pill,
//    the Spells tab level badge, attack rows, the school legend)
// ═══════════════════════════════════════════════════════════════════════
const SCHOOL_SIGILS = {
  // a warding shield with a barred cross
  Abjuration: '<path d="M50 8 L84 20 L80 56 Q74 80 50 93 Q26 80 20 56 L16 20 Z"/><path d="M50 28 V76 M33 46 H67"/>',
  // a gate ring with something rising through it
  Conjuration: '<ellipse cx="50" cy="70" rx="32" ry="13"/><path d="M50 74 V12 M36 26 L50 12 L64 26"/><path d="M30 46 Q50 38 70 46"/>',
  // an open eye under three rays
  Divination: '<path d="M10 56 Q50 22 90 56 Q50 90 10 56 Z"/><circle cx="50" cy="56" r="11"/><path d="M50 8 V20 M28 14 L34 25 M72 14 L66 25"/>',
  // a widening spiral
  Enchantment: '<path d="M50 50 m-5 0 a5 5 0 1 1 10 0 a10 10 0 1 1 -20 0 a15 15 0 1 1 30 0 a20 20 0 1 1 -40 0 a25 25 0 1 1 50 0 a30 30 0 1 1 -60 0"/>',
  // a burst of long and short rays around a core
  Evocation: '<circle cx="50" cy="50" r="11"/><path d="M50 8 V30 M50 70 V92 M8 50 H30 M70 50 H92 M22 22 L35 35 M65 65 L78 78 M78 22 L65 35 M35 65 L22 78"/>',
  // a crescent with its own faint double
  Illusion: '<path d="M60 10 A40 40 0 1 0 60 90 A31 31 0 1 1 60 10 Z"/><path d="M72 22 A30 30 0 0 1 72 78" stroke-dasharray="5 7"/>',
  // a skull
  Necromancy: '<path d="M28 60 Q18 16 50 12 Q82 16 72 60 L66 64 V80 H34 V64 Z"/><circle cx="39" cy="44" r="7"/><circle cx="61" cy="44" r="7"/><path d="M45 80 V70 M55 80 V70 M50 54 L46 62 H54 Z"/>',
  // two arrows chasing each other around a triangle
  Transmutation: '<path d="M22 40 A30 30 0 0 1 76 34"/><path d="M68 26 L77 35 L65 40"/><path d="M78 60 A30 30 0 0 1 24 66"/><path d="M32 74 L23 65 L35 60"/><path d="M50 36 L65 62 H35 Z"/>'
};
function schoolSigilInner(school) { return SCHOOL_SIGILS[school] || ''; }
// an inline icon for text: inherits the text colour unless one is given
function schoolSigilSVG(school, size, color) {
  const s = size || 12;
  const img = typeof SCHOOL_ICON_IMG !== 'undefined' && SCHOOL_ICON_IMG[school];
  if (img) return `<span class="school-sigil" aria-hidden="true" style="display:inline-block;flex-shrink:0;width:${s}px;height:${s}px;vertical-align:-2px;background:${color || 'currentColor'};-webkit-mask:url(${img}) center/contain no-repeat;mask:url(${img}) center/contain no-repeat"></span>`;
  const p = SCHOOL_SIGILS[school]; if (!p) return '';
  return `<svg class="school-sigil" viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true" style="flex-shrink:0;vertical-align:-2px;overflow:visible" fill="none" stroke="${color || 'currentColor'}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}
window.schoolSigilSVG = schoolSigilSVG;

// ── behind the glyph ──
// The sigil goes just above the glyph's background (its disc, panel or plate) and below the lines.
let _sgSigilN = 0;
// Layouts whose drawing area is not the middle of their panel: centre on the grid the lines are drawn on
const _SG_GRID_CENTRE = {
  linear: { cx: 500, cy: 565 },   // the columns below the school header strip (rows 215–915)
  divine: { cx: 400, cy: 500 }    // the rule lines run x 35–765, y 50–950
};
function _sgSigilLayer(svg, school, fmt) {
  const img = typeof SCHOOL_ICON_IMG !== 'undefined' && SCHOOL_ICON_IMG[school];
  const p = SCHOOL_SIGILS[school]; if ((!p && !img) || typeof svg !== 'string' || !svg.startsWith('<svg') || svg.includes('data-school-sigil')) return svg;
  const color = (typeof _SC !== 'undefined' && _SC[school]) || (typeof getSpellSchoolColor === 'function' ? getSpellSchoolColor(school) : '#888');
  // the background shapes: anything filled with the glyph's disc gradients or the thumbnail plate
  const re = /<(circle|ellipse|rect|polygon)\b[^>]*fill="(?:url\(#[^)]*disc\d?\)|PLATEDISC)"[^>]*\/?>(?:<\/\1>)?/g;
  const bg = [...svg.matchAll(re)];
  let cx, cy, r, at;
  const num = (s, a) => { const m = new RegExp(`\\b${a}="(-?[\\d.]+)"`).exec(s); return m ? +m[1] : null; };
  if (bg.length) {
    const first = bg[0][0];
    if (/^<(circle|ellipse)/.test(first)) { cx = num(first, 'cx'); cy = num(first, 'cy'); r = num(first, 'r') || Math.min(num(first, 'rx') || 0, num(first, 'ry') || 0); }
    else if (/^<rect/.test(first)) { const x = num(first, 'x'), y = num(first, 'y'), w = num(first, 'width'), h = num(first, 'height'); cx = x + w / 2; cy = y + h / 2; r = Math.min(w, h) / 2; }
    else { const pts = (/points="([^"]+)"/.exec(first) || [])[1].trim().split(/\s+/).map(q => q.split(',').map(Number)); cx = pts.reduce((a, q) => a + q[0], 0) / pts.length; cy = pts.reduce((a, q) => a + q[1], 0) / pts.length; r = pts.reduce((a, q) => a + Math.hypot(q[0] - cx, q[1] - cy), 0) / pts.length; }
    // Venn: two discs side by side - centre between them
    if (bg.length >= 2 && /^<circle/.test(bg[1][0]) && /^<circle/.test(first) && Math.abs(num(bg[1][0], 'cy') - cy) < 1 && Math.abs(num(bg[1][0], 'cx') - cx) > 100) { cx = (cx + num(bg[1][0], 'cx')) / 2; r = r * 0.95; }
    // after the last background shape that comes before the first line of the drawing
    // on top of every background layer (Pact and Glyphic stack inner plates on the outer one), but not
    // above a small inner hub (Planar, Spiral), which is drawn over the lines
    const big = bg.filter(m => { const t = m[0]; if (/^<circle/.test(t)) return (num(t, 'r') || 0) >= r * 0.5; return true; });
    const last = big.length ? big[big.length - 1] : bg[0];
    at = last.index + last[0].length;
  } else {
    const vb = (/viewBox="([^"]+)"/.exec(svg) || [])[1]; if (!vb) return svg;
    const [x, y, w, h] = vb.split(/[\s,]+/).map(Number); cx = x + w / 2; cy = y + h / 2; r = Math.min(w, h) * 0.36;
    // no plate (Divine): centre on the grid of dots the drawing is laid out on
    const dots = [...svg.matchAll(/<circle\b[^>]*\bcx="(-?[\d.]+)"[^>]*\bcy="(-?[\d.]+)"/g)].map(m => [+m[1], +m[2]]);
    if (dots.length >= 4) { const xs = dots.map(d => d[0]), ys = dots.map(d => d[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; r = Math.min(x1 - x0, y1 - y0) / 2 || r; }
    at = svg.indexOf('</defs>') >= 0 ? svg.indexOf('</defs>') + 7 : svg.indexOf('>') + 1;
  }
  const gc = fmt && _SG_GRID_CENTRE[fmt]; if (gc) { cx = gc.cx; cy = gc.cy; }
  if (!(r > 0)) return svg;
  if (img) {   // the supplied icon, tinted with the school colour
    const size = r * 1.1, id = 'ssg' + (++_sgSigilN);
    const g = `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feFlood flood-color="${color}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`
      + `<image data-school-sigil="${school}" href="${img}" x="${(cx - size / 2).toFixed(1)}" y="${(cy - size / 2).toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" preserveAspectRatio="xMidYMid meet" filter="url(#${id})" opacity="0.34"/>`;
    return svg.slice(0, at) + g + svg.slice(at);
  }
  const size = r * 1.15, k = size / 100;
  const g = `<g data-school-sigil="${school}" transform="translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${k.toFixed(4)})" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.16">${p}</g>`;
  return svg.slice(0, at) + g + svg.slice(at);
}
(function () {
  if (typeof SpellGlyph === 'undefined') return;
  const wrap = name => { const f = SpellGlyph[name]; if (typeof f !== 'function') return;
    SpellGlyph[name] = function (sp, style, fmt) { const out = f.apply(this, arguments); try { return sp && sp.school ? _sgSigilLayer(out, sp.school, fmt) : out; } catch (e) { return out; } }; };
  ['render', 'thumb', 'thumbOf'].forEach(wrap);
})();

// ── the school legend on the Spells tab ──
{ const _o = typeof renderSpellSchoolLegend === 'function' ? renderSpellSchoolLegend : null;
  if (_o) { renderSpellSchoolLegend = function () {
      const el = document.getElementById('sp-school-legend'); const fresh = el && !el.childElementCount;
      const r = _o.apply(this, arguments);
      try { if (fresh && el) el.innerHTML = Object.entries(SPELL_SCHOOL_COLORS).map(([school, color]) =>
        `<span style="display:flex;align-items:center;gap:5px;color:var(--text2)">${schoolSigilSVG(school, 13, color)}${school}</span>`).join(''); } catch (e) {}
      return r; };
    window.renderSpellSchoolLegend = renderSpellSchoolLegend; } }
