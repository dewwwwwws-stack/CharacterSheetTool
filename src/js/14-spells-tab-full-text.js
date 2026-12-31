// ═══════════════════════════════════════════════════════════════════════
// SPELLS TAB FULL TEXT
// The Quick Play "Spell text: Full / Short" switch, on the Spells tab's
// spell list. Full shows each spell's complete rules text under its row
// (same text pipeline as the spell pop-up and Quick Play). Remembered on
// the sheet (sheetPref 'spSpellText'); Short (the one-line summary) is the default.
// In Full mode a levelled spell whose text changes with a higher slot gets
// picking one redraws the text with that level's numbers (as in the spell
// pop-up). Not saved - it starts at the spell's own level.
// Each level heading (Cantrips, 1st Level...) folds its spells away, like
// Quick Play's level bars; which ones are folded is remembered on the
// sheet (sheetPref 'spFolded').
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const st = document.createElement('style');
  st.textContent = `
#sp-text-mode{display:flex;align-items:center;gap:4px;margin:2px 0 8px;font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3)}
#sp-text-mode span.opt{cursor:pointer;padding:3px 10px;border:1px solid var(--border);border-radius:var(--radius,6px);color:var(--text2);min-height:24px;display:inline-flex;align-items:center}
#sp-text-mode span.opt.on{border-color:var(--accent);color:var(--accent);background:var(--accent-bg)}
#sp-known-body.sp-full .sp-short-desc{visibility:hidden}
.sp-full-text{padding:2px 14px 12px var(--sp-text-indent,70px);margin-bottom:4px;border-bottom:1px solid var(--border);font-family:var(--font-body,var(--font-ui));font-size:max(13px,var(--fmin,0px));line-height:1.55;color:var(--text2)}
.sp-full-text > *{max-width:80ch}
.sp-full-text table{font-size:max(12px,var(--fmin,0px))}
@container sheet (max-width: 820px){ .sp-full-text{padding-left:12px} }
#sp-known-body .sp-level-group-hdr{cursor:pointer;user-select:none;display:flex;align-items:center;gap:8px}
#sp-known-body .sp-level-group-hdr::before{content:'\\25BE';font-size:max(.9em,var(--fmin,0px));opacity:.8;width:1em}
#sp-known-body .sp-level-group-hdr.sp-folded::before{content:'\\25B8'}
#sp-known-body .sp-fold-hide{display:none !important}
.sp-castat{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 8px;font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3)}
.sp-castat button{font:inherit;font-size:max(11px,var(--fmin,0px));min-height:26px;padding:2px 9px;border:1px solid var(--border);border-radius:var(--radius,6px);background:transparent;color:var(--text2);cursor:pointer}
.sp-castat button.on{border-color:var(--accent);color:var(--accent);background:var(--accent-bg)}`;
  document.head.appendChild(st);
  // both remembered on the sheet (sheetPref 'spSpellText' / 'spFolded')
  const mode = () => sheetPref('spSpellText') === 'full' ? 'full' : 'short';
  const folded = () => { try { return JSON.parse(sheetPref('spFolded') || '{}') || {}; } catch (e) { return {}; } };
  // everything after a level heading, up to the next heading, belongs to it
  function groupOf(hdr) { const out = []; let n = hdr.nextElementSibling; while (n && !n.classList.contains('sp-level-group-hdr')) { out.push(n); n = n.nextElementSibling; } return out; }
  function applyFolds(body) {
    const f = folded();
    body.querySelectorAll('.sp-level-group-hdr').forEach(h => {
      const label = (h.dataset.lvl = h.dataset.lvl || h.firstChild?.textContent?.trim() || h.textContent.trim());
      const shut = !!f[label];
      h.classList.toggle('sp-folded', shut);
      h.title = shut ? 'Show these spells' : 'Fold these spells away';
      h.setAttribute('role', 'button'); h.setAttribute('aria-expanded', shut ? 'false' : 'true');
      const kids = groupOf(h);
      kids.forEach(k => k.classList.toggle('sp-fold-hide', shut));
      h.onclick = () => { const g = folded(); if (g[label]) delete g[label]; else g[label] = true; setSheetPref('spFolded', Object.keys(g).length ? JSON.stringify(g) : null); applyFolds(body); };
    });
  }
  const castAt = {};   // spell key -> chosen slot level (this page only)
  let pactAt = {};     // spell key -> Pact Magic level it is cast at (Warlock spells), rebuilt each draw
  function readPact() {
    pactAt = {};
    try {
      (buildKnownSpellRows() || []).forEach(r => {
        const sp = SRD_SPELL_LIST.find(x => x.key === r.key);
        const lv = typeof getPactCastLevel === 'function' ? getPactCastLevel(r, sp) : 0;
        if (lv) pactAt[r.key] = lv;
      });
    } catch (e) {}
  }
  function slotLevels() {
    try {
      const ss = computeSpellSlotsForChar(currentChar);
      const l = (ss.levels || []).filter(x => x.max > 0).map(x => x.level);
      if (ss.warlock?.max && ss.warlock.slotLevel) l.push(ss.warlock.slotLevel);
      return [...new Set(l)].sort((a, b) => a - b);
    } catch (e) { return []; }
  }
  function castBar(key, levels) {
    const sp = (typeof SRD_SPELL_LIST !== 'undefined' ? SRD_SPELL_LIST : []).find(x => x.key === key);
    if (!sp || !sp.level) return '';
    if (!/Using a Higher-Level Spell Slot|At Higher Levels/i.test(String(sp.descFull || sp.desc || ''))) return '';
    const opts = levels.filter(l => l >= sp.level);
    const pact = pactAt[key] || 0;
    // a Warlock spell can only be cast with the slots there are: no "own level" button when that isn't one of them
    const all = pact ? opts : [...new Set([sp.level, ...opts])];
    if (pact && all.length < 2) return `<div class="sp-castat">Cast at level ${pact} (Pact Magic)</div>`;
    if (!all.some(l => l > sp.level)) return '';
    const cur = castAt[key] && all.includes(castAt[key]) ? castAt[key] : (pact || sp.level);
    return `<div class="sp-castat" onclick="event.stopPropagation()">Cast at: ${all.map(l => `<button type="button" class="${l === cur ? 'on' : ''}" onclick="spCastAt('${key}', ${l})">level ${l}${l === pact ? ' (Pact Magic)' : ''}</button>`).join('')}</div>`;
  }
  function fillText(d, key, levels) {
    const sp = (typeof SRD_SPELL_LIST !== 'undefined' ? SRD_SPELL_LIST : []).find(x => x.key === key);
    const lvl = (sp && castAt[key] > sp.level) ? castAt[key] : (pactAt[key] || 0);
    const html = (typeof _qpSpellFullHtml === 'function') ? _qpSpellFullHtml(key, lvl) : fullHtml(key);
    d.innerHTML = castBar(key, levels) + html;
  }
  window.spCastAt = function (key, lvl) {
    castAt[key] = lvl;
    const row = document.querySelector(`#sp-known-body [data-sp-key="${key}"]`);
    const d = row?.nextElementSibling;
    if (d?.classList.contains('sp-full-text')) fillText(d, key, slotLevels());
  };
  function fullHtml(key) {
    if (typeof _qpSpellFullHtml === 'function') return _qpSpellFullHtml(key, 0);
    const sp = (typeof SRD_SPELL_LIST !== 'undefined' ? SRD_SPELL_LIST : []).find(x => x.key === key);
    return sp ? String(sp.descFull || sp.desc || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\n/g, '<br>') : '';
  }
  function decorate() {
    const body = document.getElementById('sp-known-body'); if (!body) return;
    const m = mode();
    let bar = document.getElementById('sp-text-mode');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'sp-text-mode';
      body.parentNode.insertBefore(bar, body);
    }
    bar.innerHTML = `Spell text: <span class="opt ${m === 'full' ? 'on' : ''}" onclick="spSpellTextMode('full')">Full</span><span class="opt ${m === 'short' ? 'on' : ''}" onclick="spSpellTextMode('short')">Short</span>`;
    body.querySelectorAll('.sp-full-text').forEach(e => e.remove());
    body.classList.toggle('sp-full', m === 'full');
    if (m === 'full') {
      const levels = slotLevels();
      readPact();
      body.querySelectorAll('[data-sp-key]').forEach(row => {
        if (!fullHtml(row.dataset.spKey)) return;
        const d = document.createElement('div'); d.className = 'sp-full-text';
        fillText(d, row.dataset.spKey, levels);
        row.after(d);
      });
      // line the text up with the spell names
      requestAnimationFrame(() => { try {
        const row = body.querySelector('[data-sp-key]'), nm = row?.querySelector('.sp-name');
        const x = nm && row ? Math.round((nm.getBoundingClientRect().left - row.getBoundingClientRect().left) / (typeof sheetZoom === 'function' ? sheetZoom() : 1)) : 0;
        if (x > 20 && x < 260) body.style.setProperty('--sp-text-indent', x + 'px');
      } catch (e) {} });
    }
    applyFolds(body);
  }
  window.spSpellTextMode = function (m) { setSheetPref('spSpellText', m === 'full' ? 'full' : null); decorate(); };
  const orig = window.renderKnownSpells;
  if (typeof orig === 'function') {
    renderKnownSpells = window.renderKnownSpells = function () { const r = orig.apply(this, arguments); try { decorate(); } catch (e) {} return r; };
  }
})();
