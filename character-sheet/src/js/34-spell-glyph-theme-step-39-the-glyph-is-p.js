
// ═══════════════════════════════════════════════════════════
// SPELL GLYPH THEME (step 39): the glyph is painted from the active theme.
// SpellGlyph still decides the shape; this layer re-colours it:
//  - plate, rings, grid, dots and labels come from the theme's own colours
//  - the eight school colours keep their hue but take the theme's brightness
//    (deeper on light themes so white/yellow schools stay readable)
//  - the thick translucent halo strokes become a real soft glow
// It also gives the spell window a cleaner glyph panel (plate, caption, two
// compact pickers with ◀ ▶ instead of nineteen buttons).
// ═══════════════════════════════════════════════════════════
const _SG_SCHOOL = { Evocation: '#FF2600', Conjuration: '#0080FF', Divination: '#FFF800', Abjuration: '#F0F0F0', Enchantment: '#6DFF61', Transmutation: '#FF9500', Illusion: '#ED00FF', Necromancy: '#54A173' };
const _SG_PLATE = { '#332a47': 'ring', '#5e5270': 'dot', '#463a64': 'dot2', '#3a3a5a': 'grid', '#4a4a6a': 'grid', '#252540': 'grid2', '#2a2a48': 'grid2', '#222236': 'grid2', '#1e1e32': 'grid2', '#1e1e38': 'grid2',
  '#12122a': 'disc', '#141428': 'disc', '#131325': 'disc', '#161628': 'disc2', '#111122': 'disc2', '#0f0f22': 'disc3', '#0f0f1e': 'disc3', '#888': 'label', '#aaa': 'label2' };
let _sgCtx = null;
function _sgRGB(c) {
  if (!_sgCtx) _sgCtx = document.createElement('canvas').getContext('2d');
  _sgCtx.fillStyle = '#000'; _sgCtx.fillStyle = String(c || '#000');
  const v = _sgCtx.fillStyle;
  if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
  const m = v.match(/[\d.]+/g) || [0, 0, 0]; return m.slice(0, 3).map(Number);
}
const _sgHex = rgb => '#' + rgb.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const _sgMix = (a, b, t) => _sgHex(_sgRGB(a).map((x, i) => x + (_sgRGB(b)[i] - x) * t));
const _sgLum = c => { const [r, g, b] = _sgRGB(c).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
function _sgHSL(c) {
  let [r, g, b] = _sgRGB(c).map(x => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
function _sgFromHSL(h, s, l) {
  h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return _sgHex([r, g, b].map(v => (v + m) * 255));
}
function _sgVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
// The palette for the current theme (worked out once per theme)
let _sgPalCache = null;
function _sgPalette() {
  const bg = _sgVar('--bg') || '#111', bg2 = _sgVar('--bg2') || bg, bg3 = _sgVar('--bg3') || bg2, border = _sgVar('--border') || '#444', border2 = _sgVar('--border2') || border;
  const accent = _sgVar('--accent') || '#8a6', text = _sgVar('--text') || '#ccc', text3 = _sgVar('--text3') || '#999', font = _sgVar('--font-ui') || 'sans-serif';
  const sig = [bg, bg2, bg3, border, border2, accent, text, text3, font].join('|');
  if (_sgPalCache && _sgPalCache.sig === sig) return _sgPalCache;
  const light = _sgLum(bg) > 0.35;
  const [ah] = _sgHSL(accent);
  const school = {};
  Object.entries(_SG_SCHOOL).forEach(([k, hex]) => {
    let [h, s] = _sgHSL(hex);
    const d = ((ah - h + 540) % 360) - 180; h += d * 0.10;            // a nudge toward the theme's hue
    if (s < 0.15) { school[k] = light ? _sgMix(_sgMix('#55575e', accent, 0.25), '#000', 0.05) : _sgMix('#eef0f4', accent, 0.18); return; }   // Abjuration
    school[k] = light ? _sgFromHSL(h, Math.min(0.78, Math.max(0.55, s)), 0.40) : _sgFromHSL(h, Math.min(0.92, Math.max(0.62, s)), 0.62);
  });
  const P = light ? {
    disc: _sgMix(bg2, accent, 0.04), disc2: _sgMix(bg2, accent, 0.08), disc3: _sgMix(bg2, accent, 0.12), discEdge: _sgMix(bg3, accent, 0.10),
    ring: _sgMix(bg3, accent, 0.12), grid: _sgMix(border, bg2, 0.25), grid2: _sgMix(border, bg2, 0.55),
    dot: _sgMix(border2, bg2, 0.15), dot2: _sgMix(border2, bg2, 0.35), label: text3, label2: _sgMix(text3, text, 0.4), node: _sgMix(text3, bg2, 0.55),
  } : {
    disc: _sgMix(bg, '#000', 0.25), disc2: _sgMix(bg, '#000', 0.15), disc3: _sgMix(bg, '#000', 0.35), discEdge: _sgMix(bg2, accent, 0.10),
    ring: _sgMix(bg3, accent, 0.14), grid: _sgMix(border, bg, 0.30), grid2: _sgMix(border, bg, 0.60),
    dot: _sgMix(border2, bg3, 0.20), dot2: _sgMix(border, bg3, 0.30), label: text3, label2: _sgMix(text3, text, 0.4), node: _sgMix(text, bg, 0.65),
  };
  _sgPalCache = Object.assign(P, { sig, light, school, accent, bg2, font: font.replace(/"/g, "'") });
  return _sgPalCache;
}
let _sgN = 0;
function _sgThemeSvg(svg) {
  if (!svg || typeof svg !== 'string') return svg;
  const P = _sgPalette(); const id = 'sg' + (++_sgN);
  // plate colours and labels
  let s = svg.replace(/(fill|stroke)="(#[0-9a-fA-F]{3,6})"/g, (m, a, hex) => {
    const k = _SG_PLATE[hex.toLowerCase()]; if (!k) return m;
    if (a === 'fill' && /^disc/.test(k)) return `fill="url(#${id}-${k})"`;
    return `${a}="${P[k]}"`;
  });
  s = s.replace(/#ffffff33/gi, P.node + (P.light ? '66' : '44'));
  s = s.replace(/font-family="Jost,sans-serif"/g, `font-family="${P.font}"`);
  // school colours (with or without an alpha suffix)
  const map = {}; Object.entries(_SG_SCHOOL).forEach(([k, hex]) => { map[hex.toLowerCase()] = P.school[k]; });
  s = s.replace(/#(FF2600|0080FF|FFF800|F0F0F0|6DFF61|FF9500|ED00FF|54A173)(?![0-9a-fA-F]{3}\b)/gi, m => map[m.toLowerCase()] || m);
  // soft glow instead of thick translucent halo strokes; a gentle bloom on the lines themselves
  const schoolHexes = Object.values(P.school).map(x => x.toLowerCase());
  s = s.replace(/<(path|line|circle|polygon)\b([^>]*?)(\/?)>/g, (m, tag, attrs, close) => {
    const st = (attrs.match(/stroke="(#[0-9a-fA-F]{6})/) || [])[1]; const fl = (attrs.match(/fill="(#[0-9a-fA-F]{6})/) || [])[1];
    const isSchool = c => c && schoolHexes.includes(c.toLowerCase());
    if (!isSchool(st) && !isSchool(fl)) return m;
    const sw = parseFloat((attrs.match(/stroke-width="([\d.]+)"/) || [])[1] || '0'); const op = parseFloat((attrs.match(/opacity="([\d.]+)"/) || [])[1] || '1');
    if (isSchool(st) && sw >= 6 && op <= 0.5) {
      const nop = Math.min(P.light ? 0.35 : 0.65, op * (P.light ? 1.4 : 2.4));
      return `<${tag}${attrs.replace(/opacity="[\d.]+"/, `opacity="${nop.toFixed(2)}"`)} filter="url(#${id}-halo)"${close}>`;
    }
    if (isSchool(st) && sw > 0 && sw < 6 && op >= 0.7) return `<${tag}${attrs.replace(/stroke-width="([\d.]+)"/, (x, w) => `stroke-width="${(parseFloat(w) * 1.25).toFixed(2)}"`)} filter="url(#${id}-bloom)"${close}>`;
    if ((tag === 'path' || tag === 'polygon') && isSchool(fl) && !st && op >= 0.7 && !/fill="#[0-9a-fA-F]{8}"/.test(attrs)) return `<${tag}${attrs} filter="url(#${id}-bloom)"${close}>`;
    if (tag === 'circle' && isSchool(fl) && !/fill="#[0-9a-fA-F]{8}"/.test(attrs)) return `<${tag}${attrs} filter="url(#${id}-bloom)"${close}>`;
    return m;
  });
  const grad = (k, c) => `<radialGradient id="${id}-${k}" cx="50%" cy="46%" r="60%"><stop offset="0%" stop-color="${P.light ? _sgMix(c, '#fff', 0.5) : _sgMix(c, P.bg2, 0.35)}"/><stop offset="78%" stop-color="${c}"/><stop offset="100%" stop-color="${P.discEdge}"/></radialGradient>`;
  const defs = `<defs>${grad('disc', P.disc)}${grad('disc2', P.disc2)}${grad('disc3', P.disc3)}`
    + `<filter id="${id}-halo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${P.light ? 3 : 5}"/></filter>`
    + `<filter id="${id}-bloom" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceGraphic" stdDeviation="${P.light ? 1.2 : 2.2}" result="b"/><feComponentTransfer in="b" result="bb"><feFuncA type="linear" slope="${P.light ? 0.45 : 0.9}"/></feComponentTransfer><feMerge><feMergeNode in="bb"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  s = s.replace(/(<svg\b[^>]*>)/, `$1${defs}`);
  return s;
}
(function () {
  if (typeof SpellGlyph === 'undefined' || typeof SpellGlyph.render !== 'function') return;
  const _r = SpellGlyph.render;
  try { SpellGlyph.render = function () { return _sgThemeSvg(_r.apply(this, arguments)); }; } catch (e) {}
})();

// ── the glyph panel in the spell window ──
function _sgSchoolOf(sp) { return (sp && sp.school) || ''; }
(function () {
  if (typeof renderSpellDetailGlyph !== 'function') return;
  const _orig = renderSpellDetailGlyph;
  renderSpellDetailGlyph = function (sp, style, format) {
    _orig.apply(this, arguments);
    try {
      const col = document.getElementById('spell-detail-glyph-col'), g = document.getElementById('spell-detail-glyph');
      const fmtEl = document.getElementById('spell-detail-fmt-btns'), stEl = document.getElementById('spell-detail-style-btns');
      if (!col || !g || col.style.display === 'none') return;
      const P = _sgPalette(); const sc = P.school[_sgSchoolOf(sp)] || P.accent;
      col.classList.add('sg-col');
      g.className = 'sg-plate' + (P.light ? ' sg-light' : '');
      g.style.setProperty('--sg-school', sc);
      const lvl = sp.level ? `Level ${sp.level}` : 'Cantrip';
      let cap = document.getElementById('sg-caption');
      if (!cap) { cap = document.createElement('div'); cap.id = 'sg-caption'; g.insertAdjacentElement('afterend', cap); }
      cap.className = 'sg-caption';
      cap.innerHTML = `<span class="sg-dot" style="background:${sc}"></span>${(sp.school || '').replace(/</g, '&lt;')} · ${lvl}${sp.ritual ? ' · Ritual' : ''}${sp.conc ? ' · Concentration' : ''}`;
      const F = SpellGlyph.FORMATS, S = SpellGlyph.STYLES;
      const step = (arr, cur, d) => arr[(arr.indexOf(cur) + d + arr.length) % arr.length];
      const picker = (label, arr, labels, cur, go) => `<div class="sg-pick"><span class="sg-pick-label">${label}</span>`
        + `<button type="button" class="sg-arrow" title="Previous" onclick="${go(step(arr, cur, -1))}">‹</button>`
        + `<select class="sg-select" onchange="${go('__V__').replace("'__V__'", 'this.value')}">${arr.map(x => `<option value="${x}" ${x === cur ? 'selected' : ''}>${labels[x]}</option>`).join('')}</select>`
        + `<button type="button" class="sg-arrow" title="Next" onclick="${go(step(arr, cur, 1))}">›</button></div>`;
      const fmtGo = v => `setSpellGlyphPrefs('${style}','${v}')`, stGo = v => `setSpellGlyphPrefs('${v}','${format}')`;
      fmtEl.innerHTML = picker('Render', F, SpellGlyph.FORMAT_LABELS, format, fmtGo);
      stEl.innerHTML = picker('Lines', S, SpellGlyph.STYLE_LABELS, style, stGo);
      fmtEl.className = 'sg-pickrow'; stEl.className = 'sg-pickrow';
      [fmtEl, stEl].forEach(el => { const lab = el.previousElementSibling; if (lab && !lab.id && /Style$/i.test(lab.textContent.trim())) lab.style.display = 'none'; });
    } catch (e) {}
  };
  window.renderSpellDetailGlyph = renderSpellDetailGlyph;
})();
// re-draw an open glyph when the theme changes
(function () {
  const redraw = () => { try { const m = document.getElementById('spell-detail-modal'); if (!m || m.classList.contains('hidden') || typeof _spellDetailKey === 'undefined') return;
    const sp = PHB_SPELL_LIST.find(s => s.key === _spellDetailKey); if (!sp) return; const p = resolveSpellGlyphPrefs(); renderSpellDetailGlyph(sp, p.style, p.format); } catch (e) {} };
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'data-custom-theme'] });
})();
