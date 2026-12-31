// ═══════════════════════════════════════════════════════════════════════
// SPELL GLYPHS, ON OR OFF
// The drawn glyphs are an extra, so they start off. The choice is kept on
// this device; which glyph style a character uses is still saved with them.
// ═══════════════════════════════════════════════════════════════════════
const GlyphSetting = (() => {
  const KEY = 'spell_glyphs_on'; let on = false;
  try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}
  const mark = () => document.documentElement.classList.toggle('no-glyphs', !on);
  const st = document.createElement('style');
  st.textContent = 'html.no-glyphs #spell-detail-glyph-col { display: none !important; }\n'
    + '#sp-glyph-mode{display:flex;align-items:center;gap:4px;margin:2px 0 8px;font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3)}'
    + '#sp-glyph-mode .opt{cursor:pointer;padding:3px 10px;border:1px solid var(--border);border-radius:var(--radius,6px);color:var(--text2);min-height:24px;display:inline-flex;align-items:center}'
    + '#sp-glyph-mode .opt.on{border-color:var(--accent);color:var(--accent);background:var(--accent-bg)}html.m-ui #sp-glyph-mode .opt{padding:7px 12px}';
  document.head.appendChild(st); mark();

  { const _t = _sgThumbHtml; _sgThumbHtml = function () { return on ? _t.apply(this, arguments) : ''; }; window._sgThumbHtml = _sgThumbHtml; }
  { const _d = renderSpellDetailGlyph; renderSpellDetailGlyph = function () { return on ? _d.apply(this, arguments) : undefined; }; window.renderSpellDetailGlyph = renderSpellDetailGlyph; }
  // in the Library a spell shows its school's symbol instead
  { const _i = _vIcon; _vIcon = function (r, size) { return !on && r && r.gl && !r.thumb ? schoolSigilSVG(r.gl.school, Math.round(size * .62)) : _i.apply(this, arguments); }; }

  function set(v) {
    on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} mark(); label();
    try { if (typeof _vGlyphReset === 'function') _vGlyphReset(); } catch (e) {}
    try { if (currentChar) renderKnownSpells(); } catch (e) {}
    try { if (on && _spellDetailKey) { const sp = SRD_SPELL_LIST.find(s => s.key === _spellDetailKey), p = resolveSpellGlyphPrefs(); if (sp) renderSpellDetailGlyph(sp, p.style, p.format); } } catch (e) {}
  }
  let btn = null;
  function label() {
    if (btn) { btn.textContent = 'Spell glyphs: ' + (on ? 'on' : 'off'); btn.setAttribute('aria-checked', String(on)); }
    const s = document.getElementById('sp-glyph-mode'); if (s) s.querySelectorAll('.opt').forEach(o => { const y = (o.dataset.g === '1') === on; o.classList.toggle('on', y); o.setAttribute('aria-pressed', String(y)); });
  }
  const m = document.getElementById('tb-more-menu');
  if (m) { btn = document.createElement('button'); btn.className = 'tbtn'; btn.setAttribute('role', 'menuitemcheckbox'); btn.title = 'Show a drawn glyph for each spell'; btn.onclick = () => { tbMoreClose(); set(!on); toast('Spell glyphs are ' + (on ? 'on' : 'off'), 'ok'); }; const last = m.querySelector('.danger'); last ? last.before(btn) : m.append(btn); }
  // next to "Spell text" on the Spells page
  { const _k = renderKnownSpells; renderKnownSpells = function () { const r = _k.apply(this, arguments); try {
      const bar = document.getElementById('sp-text-mode'); if (bar && !document.getElementById('sp-glyph-mode')) {
        const d = document.createElement('div'); d.id = 'sp-glyph-mode'; d.innerHTML = 'Glyphs: <span class="opt" role="button" tabindex="0" data-g="1">On</span><span class="opt" role="button" tabindex="0" data-g="0">Off</span>';
        d.addEventListener('click', e => { const o = e.target.closest('[data-g]'); if (o) set(o.dataset.g === '1'); });
        d.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.g) { e.preventDefault(); set(e.target.dataset.g === '1'); } });
        bar.after(d); }
      label(); } catch (e) {} return r; }; window.renderKnownSpells = renderKnownSpells; }
  label();
  return { set, on: () => on };
})();
window.GlyphSetting = GlyphSetting;
