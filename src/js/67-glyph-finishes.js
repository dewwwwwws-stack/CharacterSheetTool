// ═══════════════════════════════════════════════════════════════════════
// GLYPH FINISHES (step 90)
// A third picker in the spell window, "Finish", next to Render and Lines.
// It dresses any Render/Lines combination:
//  - Gilded Tome: tooled leather plates, the school icon raised in polished
//    gold, gold lines with a drop shadow
//  - Astral Chart: a night sky with stars, the school icon as a glowing
//    outline, silver-white lines
// Saved per character with the other glyph choices (spellGlyphPrefs.finish).
// ═══════════════════════════════════════════════════════════════════════
const SG_FINISHES = ['none', 'gilded', 'astral'];
const SG_FINISH_LABELS = { none: 'Standard', gilded: 'Gilded Tome', astral: 'Astral Chart' };
let _sgFinishNow = 'none', _sgFinN = 0;

let _sgFinishHold = null;   // the finish to keep while Render or Lines is being changed
// with no character open (the DM browsing the Vault), the three choices are remembered in this browser instead
const _SG_NOCHAR = 'sgPrefs.noChar';
function _sgNoChar() { try { return JSON.parse(localStorage.getItem(_SG_NOCHAR) || '{}') || {}; } catch (e) { return {}; } }
function _sgNoCharSet(o) { try { localStorage.setItem(_SG_NOCHAR, JSON.stringify(Object.assign(_sgNoChar(), o))); } catch (e) {} }
function _sgFinishPref() {
  if (_sgFinishHold) return _sgFinishHold;
  const p = currentChar ? currentChar.spellGlyphPrefs : _sgNoChar();
  return p && SG_FINISHES.includes(p.finish) ? p.finish : 'none';
}
function setSpellGlyphFinish(f) {
  if (!SG_FINISHES.includes(f)) return;
  if (!currentChar) { _sgNoCharSet({ finish: f }); if (_spellDetailKey) { const sp = SRD_SPELL_LIST.find(s => s.key === _spellDetailKey); const p2 = resolveSpellGlyphPrefs(); if (sp) renderSpellDetailGlyph(sp, p2.style, p2.format); } try { _vGlyphReset(); } catch (e) {} return; }
  const pr = typeof resolveSpellGlyphPrefs === 'function' ? resolveSpellGlyphPrefs() : { style: 'skilled', format: 'arcane' };
  currentChar.spellGlyphPrefs = Object.assign({ style: pr.style, format: pr.format }, currentChar.spellGlyphPrefs || {}, { finish: f });
  if (typeof debouncedSave === 'function') debouncedSave();
  if (_spellDetailKey) { const sp = SRD_SPELL_LIST.find(s => s.key === _spellDetailKey); const p2 = resolveSpellGlyphPrefs(); if (sp) renderSpellDetailGlyph(sp, p2.style, p2.format); }
}
window.setSpellGlyphFinish = setSpellGlyphFinish;
// changing Render or Lines keeps the finish
// (the original replaces spellGlyphPrefs with just style and format and redraws straight away, so the finish is
// held for that redraw and written back afterwards)
{ const _r = resolveSpellGlyphPrefs; resolveSpellGlyphPrefs = function () {
    if (!currentChar) { const n = _sgNoChar(); if (n.style && n.format) return { style: n.style, format: n.format, source: 'browser' }; }
    return _r.apply(this, arguments); };
  window.resolveSpellGlyphPrefs = resolveSpellGlyphPrefs; }
{ const _o = setSpellGlyphPrefs; setSpellGlyphPrefs = function (style, format) {
    if (!currentChar) { _sgNoCharSet({ style, format }); if (_spellDetailKey) { const sp = SRD_SPELL_LIST.find(s => s.key === _spellDetailKey); if (sp) renderSpellDetailGlyph(sp, style, format); } try { _vGlyphReset(); } catch (e) {} return; }
    const f = _sgFinishPref();
    _sgFinishHold = f;
    try { _o.apply(this, arguments); } finally { _sgFinishHold = null; }
    try { if (currentChar && currentChar.spellGlyphPrefs && f !== 'none') currentChar.spellGlyphPrefs.finish = f; if (typeof debouncedSave === 'function') debouncedSave(); } catch (e) {}
  };
  window.setSpellGlyphPrefs = setSpellGlyphPrefs; }

// ── the finishes ──
// Each finish: defs(id, schoolColour), plate layers (fill + optional texture filter, clipped to the
// glyph's own plates), how the school icon is drawn, a filter for the lines, and an optional rim.
const _cut = (id, dark, op, hiDx, hi, hiOp, extra) => `<filter id="${id}-icon" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
  <feFlood flood-color="${dark}" flood-opacity="${op}"/><feComposite in2="SourceAlpha" operator="in" result="d"/>
  <feOffset in="SourceAlpha" dx="${-hiDx}" dy="${-hiDx}" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/><feFlood flood-color="#000" flood-opacity=".7"/><feComposite in2="e" operator="in" result="sh"/>
  <feOffset in="SourceAlpha" dx="${hiDx}" dy="${hiDx}" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="e2"/><feFlood flood-color="${hi}" flood-opacity="${hiOp}"/><feComposite in2="e2" operator="in" result="hi"/>
  ${extra || ''}<feMerge>${extra ? '<feMergeNode in="gl"/>' : ''}<feMergeNode in="d"/><feMergeNode in="sh"/><feMergeNode in="hi"/></feMerge></filter>`;
const _lines = (id, m, glow, shadow) => `<filter id="${id}-lines" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feColorMatrix ${m === 'sat' ? 'type="saturate" values=".55"' : `values="${m}"`} result="c"/>`
  + (glow ? `<feGaussianBlur in="c" stdDeviation="${glow}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="c"/></feMerge>` : shadow ? `<feDropShadow in="c" dx="1" dy="2" stdDeviation="1.5" flood-color="${shadow}" flood-opacity=".75"/>` : '') + `</filter>`;
const _tex = (id, name, turb, matrix) => `<filter id="${id}-${name}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${turb}<feColorMatrix values="${matrix}" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in"/></filter>`;
const _metal = (id, gradId, shadow) => `<filter id="${id}-white"><feFlood flood-color="#fff"/><feComposite in2="SourceAlpha" operator="in"/></filter>
  <filter id="${id}-icon" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b"/><feSpecularLighting in="b" surfaceScale="6" specularConstant="1" specularExponent="20" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="sh"/><feComposite in="SourceGraphic" in2="sh" operator="arithmetic" k2="1" k3=".75"/><feDropShadow dx="4" dy="5" stdDeviation="3" flood-color="${shadow}" flood-opacity=".8"/></filter>`;
const _metalIcon = gradKey => (id, href, x, y, s) => `<mask id="${id}-im" maskUnits="userSpaceOnUse"><image href="${href}" x="${x}" y="${y}" width="${s}" height="${s}" filter="url(#${id}-white)"/></mask><g filter="url(#${id}-icon)"><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="url(#${id}-${gradKey})" mask="url(#${id}-im)"/></g>`;
const _plainIcon = (id, href, x, y, s) => `<image href="${href}" x="${x}" y="${y}" width="${s}" height="${s}" filter="url(#${id}-icon)"/>`;
const _rg = (id, name, cx, cy, r, stops) => `<radialGradient id="${id}-${name}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
const _rings = (specs) => (id, cx, cy, r) => specs.map(([f, c, w, o, d]) => `<circle cx="${cx}" cy="${cy}" r="${(r * f).toFixed(1)}" fill="none" stroke="${String(c).replace('ID', id)}" stroke-width="${(r * w).toFixed(2)}"${o != null ? ` stroke-opacity="${o}"` : ''}${d ? ` stroke-dasharray="${d}"` : ''}/>`).join('');

const _SGF = {
  gilded: { label: 'Gilded Tome',
    defs: id => `<filter id="${id}-tex" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="4" seed="7" result="n"/><feDiffuseLighting in="n" surfaceScale="3" lighting-color="#7a4429" result="l"><feDistantLight azimuth="235" elevation="55"/></feDiffuseLighting><feComposite in="l" in2="SourceAlpha" operator="in"/></filter>
      <linearGradient id="${id}-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b5"/><stop offset=".35" stop-color="#d9a93c"/><stop offset=".6" stop-color="#8a5c12"/><stop offset=".85" stop-color="#f0cf6e"/><stop offset="1" stop-color="#7a4f10"/></linearGradient>
      ${_metal(id, 'gold', '#1a0b03')}${_lines(id, '.4 .4 .3 0 .25  .33 .33 .25 0 .16  .1 .1 .1 0 .02  0 0 0 1 0', 0, '#000')}`,
    plates: [{ fill: '#4a2416', filter: 'tex' }], icon: _metalIcon('gold'),
    ring: _rings([[1.045, 'url(#ID-gold)', .028], [.995, 'url(#ID-gold)', .007]]) },
  astral: { label: 'Astral Chart',
    defs: id => `${_rg(id, 'sky', '50%', '45%', '60%', [[0, '#1b2556'], [.7, '#0a0f2a'], [1, '#04060f']])}
      <filter id="${id}-tex" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".75" seed="21" result="n"/><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 18 -13.2" result="st"/><feComposite in="st" in2="SourceAlpha" operator="in" result="s2"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s2"/></feMerge></filter>
      <filter id="${id}-icon" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="erode" radius="5" result="e"/><feComposite in="SourceAlpha" in2="e" operator="out" result="edge"/><feFlood flood-color="#cfe0ff"/><feComposite in2="edge" operator="in" result="line"/><feFlood flood-color="#6d86ff" flood-opacity=".22"/><feComposite in2="SourceAlpha" operator="in" result="fillc"/><feGaussianBlur in="line" stdDeviation="6" result="gl"/><feMerge><feMergeNode in="fillc"/><feMergeNode in="gl"/><feMergeNode in="line"/></feMerge></filter>
      ${_lines(id, '.3 .3 .3 0 .45  .3 .3 .3 0 .5  .3 .3 .3 0 .6  0 0 0 1 0', 5)}`,
    plates: [{ fill: 'url(#ID-sky)', filter: 'tex' }], icon: _plainIcon,
    ring: _rings([[1.035, '#9fb3ff', .005, .7], [.985, '#9fb3ff', .003, .8, '1 12']]) },
  obsidian: { label: 'Obsidian',
    defs: id => `${_rg(id, 'pl', '38%', '30%', '80%', [[0, '#2a2730'], [.55, '#121016'], [1, '#070609']])}<linearGradient id="${id}-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <filter id="${id}-icon" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feFlood flood-color="#000" flood-opacity=".55"/><feComposite in2="SourceAlpha" operator="in" result="d"/><feOffset in="SourceAlpha" dx="-3" dy="-3" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/><feFlood flood-color="#d9b06a" flood-opacity=".55"/><feComposite in2="e" operator="in" result="lip"/><feMerge><feMergeNode in="d"/><feMergeNode in="lip"/></feMerge></filter>
      ${_lines(id, '.35 .35 .25 0 .32  .28 .28 .2 0 .22  .12 .12 .1 0 .1  0 0 0 1 0', 3)}`,
    plates: [{ fill: 'url(#ID-pl)' }, { fill: 'url(#ID-sheen)' }], icon: _plainIcon,
    ring: _rings([[1.05, '#d9b06a', .005, .55]]) },
  bronze: { label: 'Verdigris Bronze',
    defs: id => `${_rg(id, 'pl', '45%', '40%', '72%', [[0, '#5a4832'], [.8, '#4b3c29'], [1, '#3a3b30']])}${_rg(id, 'pat', '50%', '50%', '50%', [[.72, '#4d8a7a', 0], [1, '#4d8a7a', .42]])}
      ${_cut(id, '#1a140d', .75, 3, '#e0b98a', .45)}${_lines(id, '.3 .3 .25 0 .42  .25 .25 .2 0 .3  .2 .2 .15 0 .2  0 0 0 1 0')}`,
    plates: [{ fill: 'url(#ID-pl)' }, { fill: 'url(#ID-pat)' }], icon: _plainIcon,
    ring: _rings([[1.05, '#b08a5a', .012], [1.025, '#1e1912', .005]]) },
  vellum: { label: 'Ink & Vellum',
    defs: id => `${_rg(id, 'pl', '50%', '45%', '65%', [[0, '#f3ead6'], [.8, '#e7dbbf'], [1, '#d6c6a2']])}
      ${_tex(id, 'fib', '<feTurbulence type="fractalNoise" baseFrequency=".004 .03" numOctaves="2" seed="5"/>', '0 0 0 0 .45  0 0 0 0 .36  0 0 0 0 .22  0 0 0 .2 -.07')}
      <filter id="${id}-icon" x="-10%" y="-10%" width="120%" height="120%"><feFlood flood-color="#1f2a44" flood-opacity=".13"/><feComposite in2="SourceAlpha" operator="in"/></filter>
      ${_lines(id, '0 0 0 0 .13  0 0 0 0 .12  0 0 0 0 .14  0 0 0 1 0')}`,
    plates: [{ fill: 'url(#ID-pl)' }, { fill: '#000', filter: 'fib' }], icon: _plainIcon,
    ring: _rings([[1.05, '#2a2420', .006], [1.03, '#2a2420', .0025]]) },
  slate: { label: 'Runed Slate',
    defs: (id, c) => `${_rg(id, 'pl', '45%', '38%', '75%', [[0, '#3a4048'], [.7, '#23272d'], [1, '#16181c']])}
      ${_cut(id, '#0b0c0e', .7, 3, '#9aa6b4', .35, `<feFlood flood-color="${c}" flood-opacity=".18"/><feComposite in2="SourceAlpha" operator="in" result="g0"/><feGaussianBlur in="g0" stdDeviation="10" result="gl"/>`)}
      ${_lines(id, 'sat', 3)}`,
    plates: [{ fill: 'url(#ID-pl)' }], icon: _plainIcon,
    ring: _rings([[1.05, '#5b6470', .007], [1.068, '#0c0d10', .022]]) },
  jade: { label: 'Carved Jade',
    defs: id => `${_rg(id, 'pl', '40%', '35%', '75%', [[0, '#4f7d66'], [.55, '#2c5544'], [1, '#16302a']])}
      ${_cut(id, '#0f2119', .6, 3, '#bfe3cf', .4)}${_lines(id, '.3 .3 .3 0 .55  .3 .3 .3 0 .52  .25 .25 .25 0 .38  0 0 0 1 0')}`,
    plates: [{ fill: 'url(#ID-pl)' }], icon: _plainIcon,
    ring: _rings([[1.05, '#c9a961', .009], [1.03, '#c9a961', .0025, .5]]) },
  pewter: { label: 'Moonlit Pewter',
    defs: id => `${_rg(id, 'pl', '50%', '40%', '70%', [[0, '#6c7280'], [.6, '#434854'], [1, '#262a33']])}<linearGradient id="${id}-sv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".5" stop-color="#a9b0bd"/><stop offset="1" stop-color="#e3e7ee"/></linearGradient>
      ${_metal(id, 'sv', '#0b0d12')}${_lines(id, '.3 .3 .3 0 .5  .3 .3 .3 0 .52  .3 .3 .3 0 .58  0 0 0 1 0', 0, '#000')}`,
    plates: [{ fill: 'url(#ID-pl)' }], icon: _metalIcon('sv'),
    ring: _rings([[1.045, 'url(#ID-sv)', .02]]) },
  granite: { label: 'Weathered Granite',
    defs: id => `${_rg(id, 'pl', '42%', '36%', '75%', [[0, '#8a857d'], [.65, '#5f5b55'], [1, '#3b3935']])}
      ${_tex(id, 'spk', '<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="1" seed="3"/>', '0 0 0 0 .12  0 0 0 0 .11  0 0 0 0 .1  0 0 0 3.2 -1.85')}
      ${_tex(id, 'spk2', '<feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="1" seed="11"/>', '0 0 0 0 .9  0 0 0 0 .88  0 0 0 0 .84  0 0 0 2.2 -1.4')}
      ${_cut(id, '#2a2825', .75, 3, '#d8d2c6', .45)}${_lines(id, '.25 .25 .25 0 .62  .25 .25 .25 0 .6  .25 .25 .25 0 .56  0 0 0 1 0', 0, '#1a1815')}`,
    plates: [{ fill: 'url(#ID-pl)' }, { fill: '#000', filter: 'spk' }, { fill: '#000', filter: 'spk2' }], icon: _plainIcon,
    ring: _rings([[1.05, '#2b2926', .026], [1.035, '#a49d92', .0035, .5]]) },
  runestone: { label: 'Mossy Runestone',
    defs: id => `${_rg(id, 'pl', '45%', '38%', '72%', [[0, '#6d7170'], [.65, '#4a4f4d'], [1, '#2c312e']])}${_rg(id, 'moss', '50%', '50%', '50%', [[.62, '#5f7a3e', 0], [.9, '#5f7a3e', .45], [1, '#3f5428', .75]])}
      <filter id="${id}-mossn" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 3 -1.2" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
      ${_cut(id, '#151816', .7, 3, '#c7cfc6', .35, '<feFlood flood-color="#bfe08a" flood-opacity=".22"/><feComposite in2="SourceAlpha" operator="in" result="g0"/><feGaussianBlur in="g0" stdDeviation="9" result="gl"/>')}
      ${_lines(id, '.25 .25 .25 0 .6  .25 .25 .25 0 .68  .2 .2 .2 0 .5  0 0 0 1 0', 2.5)}`,
    plates: [{ fill: 'url(#ID-pl)' }, { fill: 'url(#ID-moss)', filter: 'mossn' }], icon: _plainIcon,
    ring: _rings([[1.05, '#252a27', .026]]) },
  heartwood: { label: 'Heartwood',
    defs: id => `${_rg(id, 'pl', '50%', '50%', '60%', [[0, '#7a5230'], [.7, '#5a3a20'], [1, '#3a2413']])}
      <radialGradient id="${id}-rings" cx="50.4%" cy="49.6%" r="7%" spreadMethod="repeat"><stop offset="0" stop-color="#2e1b0c" stop-opacity="0"/><stop offset=".82" stop-color="#2e1b0c" stop-opacity="0"/><stop offset=".9" stop-color="#2e1b0c" stop-opacity=".32"/><stop offset="1" stop-color="#2e1b0c" stop-opacity="0"/></radialGradient>
      <filter id="${id}-wobble" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004" numOctaves="2" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26" result="dsp"/><feComposite in="dsp" in2="SourceAlpha" operator="in"/></filter>
      <filter id="${id}-icon" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feFlood flood-color="#e8c98f" flood-opacity=".85"/><feComposite in2="SourceAlpha" operator="in" result="inlay"/><feOffset in="SourceAlpha" dx="2" dy="2" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/><feFlood flood-color="#2a1709" flood-opacity=".7"/><feComposite in2="e" operator="in" result="sh"/><feMerge><feMergeNode in="inlay"/><feMergeNode in="sh"/></feMerge></filter>
      ${_lines(id, '.2 .25 .1 0 .42  .25 .3 .12 0 .55  .1 .12 .05 0 .22  0 0 0 1 0', 0, '#1c1006')}`,
    plates: [{ fill: 'url(#ID-pl)' }, { fill: 'url(#ID-rings)', filter: 'wobble' }], icon: _plainIcon,
    ring: _rings([[1.05, '#2a1a0c', .034], [1.028, '#c9a36a', .0035, .6]]) },
  grove: { label: 'Deep Grove',
    defs: id => `${_rg(id, 'pl', '50%', '42%', '70%', [[0, '#2f4a35'], [.65, '#1c2f22'], [1, '#0e1912']])}
      ${_tex(id, 'leaf', '<feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="14"/>', '0 0 0 0 .55  0 0 0 0 .75  0 0 0 0 .4  0 0 0 .35 -.2')}
      <filter id="${id}-icon" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feFlood flood-color="#d9e8a8" flood-opacity=".75"/><feComposite in2="SourceAlpha" operator="in" result="c"/><feGaussianBlur in="c" stdDeviation="12" result="gl"/><feFlood flood-color="#0c140e" flood-opacity=".5"/><feComposite in2="SourceAlpha" operator="in" result="d"/><feMerge><feMergeNode in="gl"/><feMergeNode in="d"/></feMerge></filter>
      ${_lines(id, '.2 .2 .2 0 .62  .2 .2 .2 0 .74  .15 .15 .15 0 .48  0 0 0 1 0', 3)}`,
    plates: [{ fill: 'url(#ID-pl)' }, { fill: '#000', filter: 'leaf' }], icon: _plainIcon,
    ring: _rings([[1.045, '#a9b87a', .005, .55], [1.025, '#a9b87a', .0025, .3, '2 10']]) }
};
SG_FINISHES.length = 0; SG_FINISHES.push('none', ...Object.keys(_SGF));
Object.entries(_SGF).forEach(([k, v]) => { SG_FINISH_LABELS[k] = v.label; });

// dress a rendered glyph in a finish
function _sgApplyFinish(svg, school, fin, fmt) {
  const F = _SGF[fin]; if (!F || typeof svg !== 'string' || !svg.startsWith('<svg')) return svg;
  const id = 'sgf' + (++_sgFinN);
  const color = (typeof getSpellSchoolColor === 'function' ? getSpellSchoolColor(school) : '#888');
  let s = svg.replace(/<filter id="ssg\d+"[\s\S]*?<\/filter>/g, '').replace(/<image data-school-sigil[^>]*\/>/g, '').replace(/<g data-school-sigil[\s\S]*?<\/g>/g, '');
  const re = /<(circle|ellipse|rect|polygon)\b[^>]*fill="(?:url\(#[^)]*disc\d?\)|#[0-9a-fA-F]{6})"[^>]*\/?>(?:<\/\1>)?/g;
  const firstDisc = s.search(/fill="url\(#[^)]*disc\d?\)"/);
  // the outer plate drawn before the gradient plates: a big solid circle, or a big solid polygon (Glyphic, Pact)
  const bigSolid = t => { if (/^<circle/.test(t)) return (+((/\br="([\d.]+)"/.exec(t) || [])[1] || 0)) > 200;
    if (/^<polygon/.test(t)) { const xs = ((/points="([^"]+)"/.exec(t) || [])[1] || '').trim().split(/\s+/).map(q => +q.split(',')[0]); return xs.length > 2 && Math.max(...xs) - Math.min(...xs) > 400; } return false; };
  let plates = [...s.matchAll(re)].filter(m => /disc\d?\)/.test(m[0]) || (firstDisc > 0 && m.index < firstDisc && bigSolid(m[0]))).map(m => m[0]);
  let lines = s; plates.forEach(t => { lines = lines.replace(t, t.replace(/fill="[^"]*"/, 'fill="none"')); });
  // no plate at all (Divine): lay one under the grid of dots
  if (!plates.length) { const dots = [...s.matchAll(/<circle\b[^>]*\bcx="(-?[\d.]+)"[^>]*\bcy="(-?[\d.]+)"/g)].map(m => [+m[1], +m[2]]);
    if (dots.length >= 4) { const xs = dots.map(d => d[0]), ys = dots.map(d => d[1]), pad = 45;
      plates = [`<rect x="${Math.min(...xs) - pad}" y="${Math.min(...ys) - pad}" width="${Math.max(...xs) - Math.min(...xs) + 2 * pad}" height="${Math.max(...ys) - Math.min(...ys) + 2 * pad}" rx="24" fill="#000"/>`]; } }
  const shape = t => t.replace(/\sfilter="[^"]*"/, '').replace(/\sstroke="[^"]*"/, ' stroke="none"').replace(/\sstroke-width="[^"]*"/, '');
  const plateLayer = F.plates.map(L => plates.map(t => {
    const fill = String(L.fill).replace('ID', id);
    return shape(t).replace(/fill="[^"]*"/, `fill="${fill}"`).replace(/(\/?>)$/, `${L.filter ? ` filter="url(#${id}-${L.filter})"` : ''}${L.opacity != null ? ` opacity="${L.opacity}"` : ''}$1`);
  }).join('')).join('');
  let icon = '', ring = '';
  try {
    const probe = _sgSigilLayer(svg.replace(/<filter id="ssg\d+"[\s\S]*?<\/filter>/g, '').replace(/<image data-school-sigil[^>]*\/>/g, ''), school, fmt);
    const m = /<image data-school-sigil[^>]*\bx="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)"/.exec(probe);
    const href = typeof SCHOOL_ICON_IMG !== 'undefined' && SCHOOL_ICON_IMG[school];
    if (m && href) icon = F.icon(id, href, +m[1], +m[2], +m[3]);
    const c0 = plates[0] || '';
    if (F.ring && /^<circle/.test(c0)) { const cx = +(/cx="([-\d.]+)"/.exec(c0) || [])[1], cy = +(/cy="([-\d.]+)"/.exec(c0) || [])[1], r = +(/\br="([\d.]+)"/.exec(c0) || [])[1]; if (r > 200) ring = F.ring(id, cx, cy, r); }
  } catch (e) {}
  const body = lines.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const head = /^<svg[^>]*>/.exec(s)[0];
  let defs = F.defs(id, color), bodyLines = body, nodes = '';
  // the school nodes keep a share of their own school colour (window._sgNodeTint, 0 = none, 1 = full colour)
  const tint = typeof window._sgNodeTint === 'number' ? window._sgNodeTint : 0.45;
  if (tint > 0) {
    const mm = new RegExp(`<filter id="${id}-lines"[^>]*>\\s*<feColorMatrix ([^>]*?)\\/?>`).exec(defs);
    if (mm) {
      defs += `<filter id="${id}-nodes" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feColorMatrix ${mm[1].replace(/\sresult="[^"]*"/, '')} result="c"/><feComposite in="c" in2="SourceGraphic" operator="arithmetic" k2="${(1 - tint).toFixed(2)}" k3="${tint.toFixed(2)}"/></filter>`;
      // small circles drawn in a school's colour are its nodes; they move above the lines with their own filter
      const small = t => { if (/^<circle/.test(t)) { const r = +((/\br="([\d.]+)"/.exec(t) || [])[1] || 0); return r > 0 && r < 30; }
        const pts = ((/points="([^"]+)"/.exec(t) || [])[1] || '').trim().split(/\s+/).map(q => q.split(',').map(Number)); if (pts.length < 3) return false;
        const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); return Math.max(...xs) - Math.min(...xs) < 40 && Math.max(...ys) - Math.min(...ys) < 40; };
      const isNode = t => small(t) && /\bstroke="#[0-9a-fA-F]{6}/.test(t);
      // a node's school colour is its ring (stroke); fill it with that colour so the tint shows (round dots, or Glyphic's diamonds)
      bodyLines = body.replace(/<(?:circle|polygon)\b[^>]*\/>/g, t => { if (!isNode(t)) return t;
        const sc = (/\bstroke="(#[0-9a-fA-F]{6})/.exec(t) || [])[1];
        nodes += sc ? t.replace(/\bfill="[^"]*"/, `fill="${sc}"`) : t; return ''; });
    }
  }
  return `${head}<defs>${defs}</defs>${plateLayer}${icon}<g filter="url(#${id}-lines)">${bodyLines}</g>${nodes ? `<g filter="url(#${id}-nodes)">${nodes}</g>` : ''}${ring}</svg>`;
}
{ const _r = SpellGlyph.render; SpellGlyph.render = function (sp, style, fmt) {
    const out = _r.apply(this, arguments);
    try { return _sgFinishNow !== 'none' && sp && sp.school ? _sgApplyFinish(out, sp.school, _sgFinishNow, fmt) : out; } catch (e) { return out; } }; }

// ── the Finish picker in the spell window ──
{ const _o = renderSpellDetailGlyph; renderSpellDetailGlyph = function (sp, style, format) {
    _sgFinishNow = _sgFinishPref();
    try { _o.apply(this, arguments); } finally { _sgFinishNow = 'none'; }
    try {
      const st = document.getElementById('spell-detail-style-btns'); if (!st || !st.classList.contains('sg-pickrow')) return;
      let row = document.getElementById('sg-finish-row');
      if (!row) { row = document.createElement('div'); row.id = 'sg-finish-row'; row.className = 'sg-pickrow'; st.insertAdjacentElement('afterend', row); }
      const cur = _sgFinishPref(), step = d => SG_FINISHES[(SG_FINISHES.indexOf(cur) + d + SG_FINISHES.length) % SG_FINISHES.length];
      row.innerHTML = `<div class="sg-pick"><span class="sg-pick-label">Finish</span><button type="button" class="sg-arrow" title="Previous" onclick="setSpellGlyphFinish('${step(-1)}')">‹</button>`
        + `<select class="sg-select" onchange="setSpellGlyphFinish(this.value)">${SG_FINISHES.map(f => `<option value="${f}" ${f === cur ? 'selected' : ''}>${SG_FINISH_LABELS[f]}</option>`).join('')}</select>`
        + `<button type="button" class="sg-arrow" title="Next" onclick="setSpellGlyphFinish('${step(1)}')">›</button></div>`;
      const g = document.getElementById('spell-detail-glyph'); if (g) g.classList.toggle('sg-finished', cur !== 'none');
    } catch (e) {}
  };
  window.renderSpellDetailGlyph = renderSpellDetailGlyph; }

// the Vault's spell cards use the chosen finish as well
function _vGlyphReset() { try { Object.keys(_vGlyphCache).forEach(k => delete _vGlyphCache[k]); if (typeof _V !== 'undefined' && _V.tab === 'spells' && typeof vaultDraw === 'function') vaultDraw('keep'); } catch (e) {} }
{ const _v = _vSpellSvg; _vSpellSvg = function (d) {
    const f = _sgFinishPref(), p = resolveSpellGlyphPrefs(), k = d.key + '|' + p.style + '|' + p.format + '|' + f;
    if (f === 'none') return _v.apply(this, arguments);
    if (k in _vGlyphCache) return _vGlyphCache[k];
    _sgFinishNow = f; try { return (_vGlyphCache[k] = SpellGlyph.render(d, p.style, p.format) || ''); } catch (e) { return ''; } finally { _sgFinishNow = 'none'; } };
  window._vSpellSvg = _vSpellSvg; }
{ const _s = setSpellGlyphFinish; setSpellGlyphFinish = function () { const r = _s.apply(this, arguments); try { _vGlyphReset(); } catch (e) {} return r; }; window.setSpellGlyphFinish = setSpellGlyphFinish; }
