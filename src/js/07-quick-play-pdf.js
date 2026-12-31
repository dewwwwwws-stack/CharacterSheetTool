// ═══════════════════════════════════════════════════════════════════════
// QUICK PLAY PDF - the Quick Play page as a printable / fillable A4 sheet
// (white background), laid out like the approved mock-up:
//   front: header, stats + HP box, death saves, (spell slots), saves,
//          skills, Action (weapon table with/without Sneak Attack and crits)
//   back:  Bonus Action, Reaction, other limited abilities, notes & HP tally
// Content is read from the rendered Quick Play page, so the PDF always
// matches what the player sees there. Tick boxes and HP boxes are real form
// fields: tick them on paper or on a tablet. Used uses start ticked.
// ═══════════════════════════════════════════════════════════════════════
const QPP = { W: 595.28, H: 841.89, M: 28 };

function _qppText(el) {
  if (!el) return '';
  const c = el.cloneNode(true);
  c.querySelectorAll('li').forEach(li => { li.insertAdjacentText('afterbegin', ' \u2022 '); });
  c.querySelectorAll('br').forEach(br => br.replaceWith(' '));
  return (c.textContent || '').replace(/\s+/g, ' ').trim();
}

// read one Quick Play card into { items: [...], spells: [...], other: '' }
function _qppCard(id) {
  const card = document.getElementById('qp-c-' + id); if (!card) return null;
  const out = { items: [], spells: [], other: '' };
  const readItem = it => {
    const nm = it.querySelector('.qp-name');
    const label = (nm?.firstChild?.textContent || '').trim();
    const pipsEl = nm?.querySelector('.qp-pips');
    let uses = null;
    if (pipsEl) {
      const btns = [...pipsEl.querySelectorAll('.qp-pip')];
      const onclick = (pipsEl.querySelector('[onclick]')?.getAttribute('onclick') || '');
      const id = (onclick.match(/qpUse\('([^']+)'/) || [])[1] || label;
      if (btns.length) uses = { id, max: btns.length, left: btns.filter(b => b.classList.contains('on')).length };
      else { const m = pipsEl.textContent.match(/(\d+)\s*\/\s*(\d+)/); if (m) uses = { id, max: +m[2], left: +m[1], pool: true }; }
    }
    const dims = [...(nm?.querySelectorAll(':scope > .qp-dim') || [])].map(d => d.textContent.trim());
    const meta = dims.join(' ').replace(/^\d+\/\d+\s*\u00b7?\s*/, '').replace(/\d+\/\d+\s*\u00b7\s*/, '').trim();
    const spk = ((it.querySelector('[onclick*="openSpellDetailModal"]')?.getAttribute('onclick') || '').match(/openSpellDetailModal\('([^']*)'/) || [])[1] || '';
    return { name: label, meta, text: _qppText(it.querySelector('.qp-text')), uses, key: spk };
  };
  card.querySelectorAll('.qp-item').forEach(it => {
    if (it.closest('.qp-spellsec')) return;
    out.items.push(readItem(it));
  });
  const sec = card.querySelector('.qp-spellsec');
  if (sec) {
    let lv = '';
    [...sec.children].forEach(ch => {
      if (ch.classList.contains('qp-lvl')) lv = (ch.querySelector('.qp-lvl-n')?.textContent || ch.textContent).trim();
      else if (ch.classList.contains('qp-spstat')) out.spellStat = _qppText(ch);
      else if (ch.classList.contains('qp-item')) { const s = readItem(ch); s.level = lv; out.spells.push(s); }
    });
  }
  out.other = _qppText(card.querySelector('.qp-other'));
  return out;
}

// The sheet's own colours for the themed export, in the light or dark
// version of the theme in use (whichever the player picks to export), read
// from a hidden element so the sheet on screen doesn't change.
function _qppThemeColours(rgb, mode) {
  const dark = mode === 'dark';
  const root = document.documentElement;
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden';
  if (root.dataset.customTheme === '1' && typeof deriveCustomTheme === 'function') {
    const seeds = { ...(currentChar?.customThemeSeeds || (typeof _defaultCustomThemeSeeds === 'function' ? _defaultCustomThemeSeeds() : {})) };
    if (!!seeds.isDark !== dark && typeof _CUSTOM_THEME_MODE_DEFAULTS !== 'undefined') {
      const md = dark ? _CUSTOM_THEME_MODE_DEFAULTS.dark : _CUSTOM_THEME_MODE_DEFAULTS.light;
      Object.assign(seeds, { bg: md.bg, panel: md.panel, text: md.text, isDark: dark });
      probe.setAttribute('data-theme', dark ? 'default-dark' : 'default-light');
      for (const [k, v] of Object.entries(deriveCustomTheme(seeds))) probe.style.setProperty(k, v);
    }
  } else {
    const key = (typeof _migrateThemeKey === 'function' ? _migrateThemeKey(root.getAttribute('data-theme')) : root.getAttribute('data-theme')) || 'default-light';
    probe.setAttribute('data-theme', `${key.replace(/-(dark|light)$/, '')}-${dark ? 'dark' : 'light'}`);
  }
  document.body.appendChild(probe);
  const read = (v, fallback) => {
    probe.style.color = `var(${v}, ${fallback})`;
    const m = getComputedStyle(probe).color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
    return m ? rgb(+m[1] / 255, +m[2] / 255, +m[3] / 255) : null;
  };
  const out = {
    bg: read('--bg', '#ffffff'), text: read('--text', '#000000'), muted: read('--text3', '#737373'),
    line: read('--border2', 'var(--border, #d9d9e0)'), accent: read('--accent', '#6b4d9e'),
  };
  probe.remove();
  return Object.values(out).every(Boolean) ? out : null;
}

async function exportQuickPlayPdf(opts) {
  if (!currentChar) return;
  opts = opts || {};
  const btn = document.getElementById('pdf-export-btn'); if (btn) btn.disabled = true;
  try {
    toast('Building the play summary...');
    const L = await pdfLoadLib();
    renderQuickPlay();                                     // fresh numbers, read below
    const Q = window._qpData, c = currentChar;
    const doc = await L.PDFDocument.create();
    const F = await doc.embedFont(L.StandardFonts.Helvetica), B = await doc.embedFont(L.StandardFonts.HelveticaBold);
    const form = doc.getForm();
    const { rgb } = L;
    let ACC = rgb(.42, .30, .62), GREY = rgb(.45, .45, .45), LIGHT = rgb(.85, .85, .88), BLACK = rgb(0, 0, 0), WHITE = rgb(1, 1, 1);
    // Fields (tick boxes, HP boxes) keep a white face and black ink in both
    // looks, so what is written or ticked in them always shows.
    const FIELD_INK = rgb(0, 0, 0);
    let PAGE_BG = null;
    if (opts.theme) {
      const T = _qppThemeColours(rgb, opts.theme === 'dark' ? 'dark' : 'light');
      if (T) { PAGE_BG = T.bg; BLACK = T.text; GREY = T.muted; LIGHT = T.line; ACC = T.accent; }
    }
    const { W, H, M } = QPP;
    let page, y, pageNo = 0, fieldN = 0;
    const pages = [];

    // ── text helpers (Helvetica only knows Western characters) ──
    const okCache = new Map();
    const MAP = { '\u2212': '-', '\u2192': '->', '\u2264': '<=', '\u2265': '>=', '\u2605': '*', '\u25cf': '\u2022', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ' };
    const safe = t => [...String(t ?? '')].map(ch => {
      if (MAP[ch] !== undefined) ch = MAP[ch];
      if (!okCache.has(ch)) { try { F.encodeText(ch); okCache.set(ch, true); } catch (e) { okCache.set(ch, false); } }
      return okCache.get(ch) ? ch : '';
    }).join('');
    const w = (t, size, f = F) => f.widthOfTextAtSize(safe(t), size);
    const wrap = (t, size, width, f = F) => {
      const out = []; let line = '';
      safe(t).split(' ').forEach(word => { const tt = line ? line + ' ' + word : word; if (w(tt, size, f) <= width || !line) line = tt; else { out.push(line); line = word; } });
      if (line) out.push(line); return out;
    };
    const text = (x, yy, t, size = 8, f = F, color = BLACK) => { const s = safe(t); if (s) page.drawText(s, { x, y: yy, size, font: f, color }); return w(s, size, f); };
    const textR = (xr, yy, t, size = 8, f = F, color = BLACK) => text(xr - w(t, size, f), yy, t, size, f, color);
    const para = (x, yy, t, width, size = 7.5, f = F, color = BLACK, lead) => { lead = lead || size * 1.25; wrap(t, size, width, f).forEach(ln => { ensure(lead); text(x, yy = y, ln, size, f, color); y -= lead; }); return y; };
    const line = (x1, y1, x2, y2, color = LIGHT, th = .6) => page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, color, thickness: th });
    const rect = (x, yy, ww, hh, color = GREY, th = .7) => page.drawRectangle({ x, y: yy, width: ww, height: hh, borderColor: color, borderWidth: th });
    const footer = () => text(M, M - 14, `Play summary \u00b7 ${c.charName || ''} \u00b7 page ${pageNo}`, 6.5, F, GREY);
    const newPage = () => {
      if (page) footer();
      page = doc.addPage([W, H]); pages.push(page); pageNo++; y = H - M - 10;
      if (PAGE_BG) page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAGE_BG });
    };
    const ensure = need => { if (y - need < M + 6) newPage(); };
    const ticks = (x, yy, n, checkedN, base, size = 8) => {
      for (let i = 0; i < n; i++) {
        const cb = form.createCheckBox(`${base}_${fieldN++}`);
        cb.addToPage(page, { x: x + i * (size + 3), y: yy, width: size, height: size, borderColor: GREY, borderWidth: .7, backgroundColor: WHITE });
        if (i < checkedN) cb.check();
      }
      return x + n * (size + 3);
    };
    const tfield = (name, x, yy, ww, hh, value, size = 11) => {
      const tf = form.createTextField(`${name}_${fieldN++}`);
      if (value !== undefined && value !== null && value !== '') tf.setText(safe(value));
      tf.addToPage(page, { x, y: yy, width: ww, height: hh, borderColor: GREY, borderWidth: .5, backgroundColor: WHITE, textColor: FIELD_INK, font: F });
      tf.setFontSize(size);
    };
    // links from a spell's name to its full description at the back
    const LINKS = [], DEST = {};
    const linkSpell = (key, name, x, yy, size) => { const k = key || ((SRD_SPELL_LIST.find(p => p.name === name) || {}).key); if (k) LINKS.push({ page, x, y: yy - 2, w: w(name, size, B), h: size + 3, key: k }); };
    // keep a block on one page: if it would fit on a fresh page but not in the room left, start a new page
    const FULL = () => H - 2 * M - 24;
    const keep = h => { if (h <= FULL()) ensure(h); else ensure(Math.min(h, 90)); };
    const hParas = (t, width, size = 7.3) => String(t || '').split(/\n+/).map(p => p.trim()).filter(Boolean).reduce((n, p) => n + wrap(p, size, width).length * size * 1.25 + 1.5, 0);
    const hRich = (name, body, width, size = 7.3) => wrap((name ? name + '. ' : '') + body, size, width).length * size * 1.27;
    const section = (title, sub, next) => {
      ensure(16 + (next ? Math.min(next, FULL() - 16) : 24));
      text(M, y, title.toUpperCase(), 10, B, ACC);
      if (sub) textR(W - M, y, sub, 7, F, GREY);
      line(M, y - 4, W - M, y - 4, ACC, 1); y -= 16;
    };
    // name line + uses boxes + note, then the text below it
    const item = (it, base) => {
      const lines = wrap(it.text, 7.5, W - 2 * M);
      keep(14 + lines.length * 9.4);
      let x = M + text(M, y, it.name, 8.5, B) + 6;
      if (it.uses && !it.uses.pool) { x = ticks(x, y - 1.5, it.uses.max, it.uses.max - it.uses.left, base) + 4; }
      if (it.uses && it.uses.pool) { x += text(x, y, `${it.uses.left} / ${it.uses.max}  used: `, 7, F, GREY); tfield(base, x, y - 3, 34, 11, '', 8); x += 40; }
      if (it.meta) text(x, y, it.meta, 6.8, F, GREY);
      y -= 10;
      lines.forEach(ln => { ensure(9.4); text(M, y, ln, 7.5); y -= 9.4; });
      y -= 4;
    };
    const spellLines = (spells, base, stat) => {
      if (!spells.length) return;
      keep(11 + Math.max(11, wrap(spells[0].text, 7.2, W - M - (M + 235)).length * 9)); const _sx = M + text(M, y, 'SPELLS', 7, B, GREY) + 8;
      if (stat) text(_sx, y, stat, 7, F, GREY);
      y -= 11;
      const descX = M + 235, descW = W - M - descX;
      spells.forEach(s => {
        const dl = wrap(s.text, 7.2, descW);
        ensure(Math.max(11, dl.length * 9));
        linkSpell(s.key, s.name, M, y, 8);
        let x = M + text(M, y, s.name, 8, B, ACC) + 5;
        const lvl = (s.level || '').replace(/^Level /, 'level ').replace(/^Cantrips$/, 'cantrip');
        const meta = [lvl, ...String(s.meta || '').replace(/back on a Long Rest/gi, 'per Long Rest').replace(/back on a Short Rest/gi, 'per Short Rest')
          .split('\u00b7').map(t => t.trim()).filter(t => t && !/^(level|cantrip)\b/i.test(t) && !/^at will$/i.test(t) && !/^version$/i.test(t))]
          .map(t => t.replace(/^Concentration$/i, 'Conc.')).slice(0, 3).join(' \u00b7 ');
        if (meta) { const mm = meta.length > 46 ? meta.slice(0, 44) + '...' : meta; x += text(x, y, mm, 6.6, F, GREY) + 4; }
        if (s.uses && x < descX - 30) { x = ticks(x, y - 1.5, s.uses.max, s.uses.max - s.uses.left, base) + 2; }
        let yy = y; dl.forEach(ln => { text(descX, yy, ln, 7.2); yy -= 9; });
        y = Math.min(y - 11, yy - 2);
      });
      y -= 2;
    };

    newPage();
    // ── header ──
    const cx = M + 24, cy = H - M - 24;
    if (c.tokenUrl) {
      try {
        const r = await fetch(c.tokenUrl); const bytes = new Uint8Array(await r.arrayBuffer());
        const img = await (window.pdfEmbedAnyImage ? pdfEmbedAnyImage(doc, bytes) : doc.embedJpg(bytes));
        const k = 0.5523 * 24, op = L;
        page.pushOperators(op.pushGraphicsState(), op.moveTo(cx + 24, cy), op.appendBezierCurve(cx + 24, cy + k, cx + k, cy + 24, cx, cy + 24),
          op.appendBezierCurve(cx - k, cy + 24, cx - 24, cy + k, cx - 24, cy), op.appendBezierCurve(cx - 24, cy - k, cx - k, cy - 24, cx, cy - 24),
          op.appendBezierCurve(cx + k, cy - 24, cx + 24, cy - k, cx + 24, cy), op.closePath(), op.clip(), op.endPath());
        const s = Math.max(48 / img.width, 48 / img.height);
        page.drawImage(img, { x: cx - img.width * s / 2, y: cy - img.height * s / 2, width: img.width * s, height: img.height * s });
        page.pushOperators(op.popGraphicsState());
      } catch (e) { /* no token image available offline */ }
    }
    page.drawCircle({ x: cx, y: cy, size: 24, borderColor: ACC, borderWidth: 1.5 });
    const classLine = (c.classes || []).map(x => `${x.class.charAt(0).toUpperCase() + x.class.slice(1)} ${x.levels?.length || 0}${x.subclass ? ' (' + x.subclass + ')' : ''}`).join(' / ');
    const species = (() => { try { const r = getRaceData(c.race)?.name || c.race; const sr = c.subrace ? (getSubraceData(c.race, c.subrace)?.name || c.subrace) : ''; return sr ? `${r} (${sr})` : r; } catch (e) { return c.race || ''; } })();
    text(M + 58, H - M - 16, c.charName || '', 18, B);
    text(M + 58, H - M - 30, [classLine, species, c.playerName ? 'Player: ' + c.playerName : ''].filter(Boolean).join(' \u00b7 '), 8, F, GREY);
    y = H - M - 60;
    const init = (document.getElementById('disp-init')?.innerText || '').trim();
    const speed = (document.getElementById('disp-speed')?.innerText || c.speed || '').toString().trim();
    const pp = (document.getElementById('qs-pp')?.innerText || '').trim();
    const stats = [['ARMOR CLASS', String(calcACBreakdown().total)], ['SPEED', /ft/.test(speed) ? speed : speed + ' ft'],
      ['INITIATIVE', init + (Q.champion ? ' (Adv.)' : '')], ['PROF. BONUS', _qpSign(getProf())], ['PASSIVE PERC.', pp]];
    let bx = M; const bw = (W - 2 * M - 170 - 4 * 6) / 5;
    stats.forEach(([lab, v]) => { rect(bx, y - 34, bw, 40); text(bx + 5, y - 2, lab, 6, F, GREY); text(bx + 5, y - 24, v, v.length > 9 ? 11 : 14, B); bx += bw + 6; });
    const hx = W - M - 164; rect(hx, y - 34, 164, 40);
    text(hx + 5, y - 2, `HIT POINTS  (max ${c.hp_max})`, 6, F, GREY); text(hx + 5, y - 14, 'Current', 6, F, GREY); text(hx + 92, y - 14, 'Temp', 6, F, GREY);
    // both boxes start empty: the sheet is meant to be printed and filled in by hand (the maximum is in the heading)
    tfield('hp_current', hx + 5, y - 31, 80, 15, ''); tfield('hp_temp', hx + 92, y - 31, 66, 15, '');
    y -= 48;
    const ds = c.death_saves || c.deathSaves || {};
    text(M, y, 'DEATH SAVES   successes', 7, F, GREY); ticks(M + 90, y - 1.5, 3, ds.successes || 0, 'ds_s');
    text(M + 130, y, 'failures', 7, F, GREY); ticks(M + 162, y - 1.5, 3, ds.failures || 0, 'ds_f');
    const hi = Q.res.heroic_inspiration;
    if (hi) { text(M + 215, y, 'HEROIC INSPIRATION', 7, F, GREY); const ex = ticks(M + 300, y - 1.5, hi.max, Math.max(0, hi.max - (hi.used || 0)), 'hi'); text(ex + 2, y, 'ticked = you have it', 6, F, GREY); }
    textR(W - M, y, 'Use boxes: tick one each time you use it', 6, F, GREY);
    y -= 16;

    // ── spell slots (casters) ──
    const ss = Q.slots || { levels: [] };
    const slotLv = (ss.levels || []).filter(l => l.max);
    if (slotLv.length || ss.warlock?.max) {
      section('Spell slots', 'tick a box when you use one');
      let x = M;
      try {
        const sc = getAllSpellcastingClasses();
        const dc = sc.map(s => { const m = abilityMod(Q.abs[s.ability] ?? 10); return `${s.cls.charAt(0).toUpperCase() + s.cls.slice(1)}: save DC ${8 + Q.prof + m + (getSpellDCBonus() || 0)}, ${_qpSign(Q.prof + m + (getSpellAtkBonus() || 0))} to hit`; }).join('   ');
        if (dc) { text(M, y, dc, 8, B); y -= 13; }
      } catch (e) {}
      const slots = slotLv.map(l => [`Level ${l.level}`, l.max, l.used || 0]);
      if (ss.warlock?.max) slots.push([`Pact (L${ss.warlock.slotLevel})`, ss.warlock.max, ss.warlock.used || 0]);
      slots.forEach(([lab, max, used]) => {
        const need = w(lab, 7.5, B) + 6 + max * 11 + 16;
        if (x + need > W - M) { x = M; y -= 14; }
        x += text(x, y, lab, 7.5, B) + 5; x = ticks(x, y - 1.5, max, used, 'slot') + 14;
      });
      y -= 18;
    }

    // ── saves & checks ──
    section('Abilities, saving throws & ability checks', 'score  modifier  save (highlighted = proficient)   filled dot = proficient   two dots = expertise');
    const AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
    const sw = (W - 2 * M - 5 * 5) / 6; let sx = M;
    const KS = (typeof _qpKeyStats === 'function' ? (() => { try { return _qpKeyStats(); } catch (e) { return null; } })() : null);
    const QX = (typeof _qpCheckExtras === 'function' && window._qpData) ? _qpCheckExtras(window._qpData) : { skills: {}, saves: {} };
    AB.forEach(k => {
      const v = (document.getElementById('save-val-' + k)?.innerText || '').replace('\u2212', '-');
      const p = document.getElementById('save-dot-' + k)?.classList.contains('prof');
      const tag = QX.saves[k]?.tag;
      // the ability itself (score and modifier) above its saving throw
      const ab = KS && KS.abilities.find(a => a.key === k);
      if (ab) {
        rect(sx, y - 30, sw, 36, LIGHT); text(sx + 5, y - 2, ab.name.toUpperCase(), 6, F, GREY);
        text(sx + 5, y - 19, String(ab.score), 16, B); textR(sx + sw - 5, y - 17, _qpSign(ab.mod), 12, B, ACC);
        rect(sx, y - 46, sw, 14, p ? ACC : LIGHT); text(sx + 5, y - 41.5, 'save', 6.5, F, GREY);
        if (tag) text(sx + 26, y - 41.5, tag, 5.2, B, ACC);
        textR(sx + sw - 5, y - 41.5, v, 8.5, B);
      } else {
        rect(sx, y - 12, sw, 18, p ? ACC : LIGHT); text(sx + 5, y - 6, `${k.toUpperCase()} save`, 7, F, GREY);
        if (tag) text(sx + 5, y - 11.5, tag, 5.2, B, ACC);
        textR(sx + sw - 5, y - 6, v, 9, B);
      }
      sx += sw + 5;
    });
    y -= KS ? 56 : 26;
    const SK = (typeof SKILLS !== 'undefined' ? SKILLS : []);
    const colw = (W - 2 * M) / 3, rows = Math.ceil(SK.length / 3);
    SK.forEach((sk, i) => {
      const col = Math.floor(i / rows), row = i % rows, x = M + col * colw, yy = y - row * 11;
      const v = (document.getElementById('skill-val-' + sk.key)?.innerText || '').replace('\u2212', '-');
      const p = document.getElementById('skill-prof-dot-' + sk.key)?.classList.contains('prof');
      const ex = document.getElementById('skill-exp-dot-' + sk.key)?.classList.contains('expert');
      page.drawCircle({ x: x + 3, y: yy + 2.6, size: 2.4, borderColor: p || ex ? BLACK : GREY, borderWidth: .6, color: p || ex ? BLACK : undefined });
      if (ex) page.drawCircle({ x: x + 9, y: yy + 2.6, size: 2.4, borderColor: BLACK, borderWidth: .6, color: BLACK });
      text(x + (ex ? 15 : 9), yy, sk.name, 7.5, p || ex ? B : F, p || ex ? BLACK : GREY);
      // value, then anything that rides on this skill: a bonus die, Advantage, Reliable Talent's minimum
      const xr = QX.skills[sk.key] || {};
      const extra = [xr.dice ? '+' + xr.dice : '', xr.adv ? 'Adv.' : ''].filter(Boolean).join(' ');
      const minT = xr.min ? 'min ' + xr.min : '';
      let rx = x + colw - 14;
      if (minT) { textR(rx, yy, minT, 5.8, F, GREY); rx -= F.widthOfTextAtSize(minT, 5.8) + 4; }
      if (extra) { textR(rx, yy, extra, 7.5, B, ACC); rx -= B.widthOfTextAtSize(extra, 7.5) + 3; }
      textR(rx, yy, v, 7.5, p || ex ? B : F, p || ex ? BLACK : GREY);
    });
    y -= rows * 11 + 2;
    const notes = [...document.querySelectorAll('#qp-c-saving-throws .qp-note, #qp-c-ability-checks .qp-note')].map(_qppText).filter(Boolean).join('   ');
    if (notes) { para(M, y, notes, W - 2 * M, 6.8, F, GREY); y -= 6; }

    // ── key stats: proficiency, passives, spell DC, hit dice, senses, defences, training, languages ──
    if (KS) {
      const _slotsShown = ((Q.slots || {}).levels || []).some(l => l.max) || !!(Q.slots && Q.slots.warlock && Q.slots.warlock.max);
      const kl = _qpKeyLines(KS).filter(([l]) => l !== 'Proficiency' && !(_slotsShown && / spells$/.test(l)));   // proficiency is in the header boxes, spell DCs above the slots
      if (kl.length) {
        ensure(14 + kl.length * 9.5); y -= 2; line(M, y + 8, W - M, y + 8, LIGHT);
        const lw = 70;
        kl.forEach(([l, v]) => {
          if (l === 'Hit Dice' && KS.hitDice.length) {   // tick boxes for spent Hit Dice
            ensure(11); text(M, y, 'HIT DICE', 6.5, B, GREY); let hx2 = M + lw;
            KS.hitDice.forEach(h => { hx2 += text(hx2, y, `${h.die}${KS.hitDice.length > 1 ? ' ' + h.cls : ''}`, 7.5, B) + 4; hx2 = ticks(hx2, y - 1.5, Math.min(h.total, 20), h.used, 'hd', 7) + 10; });
            text(hx2, y, 'tick = spent', 6, F, GREY); y -= 11; return;
          }
          ensure(10); text(M, y, l.toUpperCase(), 6.5, B, GREY);
          const ls = wrap(v, 7.5, W - 2 * M - lw); ls.forEach((ln, i) => { if (i) ensure(9.4); text(M + lw, y, ln, 7.5); y -= 9.4; });
        });
        y -= 4;
      }
    }

    // cantrip attacks under the weapons, as on Main Sheet > Attacks
    const _cantripRowsPdf = (cols, withSA) => {
      let rows = []; try { rows = cmCantripRows(); } catch (e) {}
      if (!rows.length) return;
      if (!cols) { cols = [['CANTRIP', 0], ['RANGE \u00b7 TYPE', 120], ['TO HIT', 260], ['DAMAGE', 320], ['CRIT', 430]]; ensure(30); cols.forEach(([t, dx]) => text(M + dx, y, t, 6, B, GREY)); y -= 4; line(M, y, W - M, y); y -= 11; }
      rows.forEach(r => {
        ensure(14);
        const crit = r.dc ? '-' : cmCantripCrit(r.dmg);
        const vals = withSA ? [r.name, `cantrip \u00b7 ${r.range || r.sub}`, r.hit, `${r.alt ? r.alt + ' or ' : ''}${r.dmg} ${r.type}`.trim(), '-', crit, '-'] : [r.name, `cantrip \u00b7 ${r.range || r.sub}`, r.hit, `${r.alt ? r.alt + ' or ' : ''}${r.dmg} ${r.type}`.trim(), crit];
        cols.forEach(([t, dx], k) => {
          const isCrit = /CRIT/.test(t), bold = k === 0 || t === 'TO HIT';
          let v = String(vals[k] ?? ''); const maxW = (cols[k + 1] ? cols[k + 1][1] : W - 2 * M) - dx - 4;
          while (v.length > 3 && w(v, 8, bold ? B : F) > maxW) v = v.slice(0, -2);
          if (k === 0) linkSpell(r.key, v, M + dx, y, 8);
          text(M + dx, y, v, 8, bold ? B : F, k === 0 ? ACC : isCrit ? ACC : BLACK);
        });
        y -= 3; line(M, y, W - M, y); y -= 10;
      });
    };
    // ── action ──
    const act = _qppCard('action');
    section('Action', 'one each turn');
    if (act) {
      const atk = act.items.find(i => i.name === 'Attack');
      if (atk) { para(M, y, atk.text + ' Crits: the big number is every die at its maximum plus your modifier - then roll the dice shown and add them.', W - 2 * M, 7.5); y -= 4; }
      if (!Q.weapons.length) _cantripRowsPdf(null, false);
      if (Q.weapons.length) {
        const keepS = _qp.sneak, keepC = _qp.cunning; _qp.cunning = 0;
        const withSA = !!Q.sneakDice;
        const cols = withSA
          ? [['WEAPON', 0], ['RANGE \u00b7 MASTERY', 92], ['TO HIT', 190], ['DAMAGE', 232], ['+ SNEAK ATTACK', 298], ['CRIT', 380], ['CRIT + SNEAK', 452]]
          : [['WEAPON', 0], ['RANGE \u00b7 MASTERY', 120], ['TO HIT', 260], ['DAMAGE', 320], ['CRIT', 430]];
        ensure(30);
        cols.forEach(([t, dx]) => text(M + dx, y, t, 6, B, GREY)); y -= 4; line(M, y, W - M, y); y -= 11;
        Q.weapons.forEach(wp => {
          ensure(14);
          _qp.sneak = false; const dmg = _qpFormula(wp, Q, false), crit = _qpFormula(wp, Q, true);
          _qp.sneak = true; const dmgS = _qpFormula(wp, Q, false), critS = _qpFormula(wp, Q, true);
          const range = [wp.range, wp.mastery ? wp.mastery.charAt(0).toUpperCase() + wp.mastery.slice(1) : ''].filter(Boolean).join(' \u00b7 ');
          const vals = withSA ? [wp.name, range, _qpSign(wp.hit), dmg, dmgS, crit, critS] : [wp.name, range, _qpSign(wp.hit), dmg, crit];
          cols.forEach(([t, dx], k) => {
            const isCrit = /CRIT/.test(t), bold = k === 0 || t === 'TO HIT' || t === 'CRIT + SNEAK' || (!withSA && t === 'CRIT');
            let v = vals[k]; const maxW = (cols[k + 1] ? cols[k + 1][1] : W - 2 * M) - dx - 4;
            while (v.length > 3 && w(v, 8, bold ? B : F) > maxW) v = v.slice(0, -2);
            text(M + dx, y, v, 8, bold ? B : F, isCrit ? ACC : BLACK);
          });
          y -= 3; line(M, y, W - M, y); y -= 10;
        });
        _qp.sneak = keepS; _qp.cunning = keepC;
        _cantripRowsPdf(cols, withSA);
        const wnote = [Q.weapons.every(x => /piercing/i.test(x.type)) ? 'All piercing.' : '', Q.piercer ? 'Piercer: once per turn reroll one damage die; crits include its extra weapon die.' : ''].filter(Boolean).join(' ');
        if (wnote) { text(M, y, wnote, 6.8, F, GREY); y -= 14; }
      }
      act.items.filter(i => i.name !== 'Attack').forEach(i => item(i, 'act'));
      if (act.other) { para(M, y, act.other, W - 2 * M, 7, F, GREY); y -= 4; }
      spellLines(act.spells, 'sp', act.spellStat);
    }

    // ── back: bonus action, reaction, the rest ──
    newPage();
    [['bonus-action', 'Bonus Action', 'one each turn'], ['reaction', 'Reaction', 'one each round'], ['takes-longer', 'Takes longer', 'more than one action, or ritual only'],
     ['other-limited-abilities', 'Other limited abilities', '']].forEach(([id, title, sub]) => {
      const cd = _qppCard(id); if (!cd) return;
      if (id === 'other-limited-abilities') cd.items = cd.items.filter(i => !/^heroic inspiration$/i.test(i.name));
      if (!cd.items.length && !cd.spells.length) return;
      section(title, sub);
      cd.items.filter(i => !/^heroic inspiration$/i.test(i.name)).forEach(i => item(i, id));   // already in the header
      spellLines(cd.spells, id + '_sp', cd.spellStat);
      y -= 6;
    });
    // stored dice (Portent / Diviner's dice): boxes to write the rolls in
    const sr = c._storedRolls || {};
    const pc = typeof getPortentDieCount === 'function' ? getPortentDieCount() : 0;
    if ((pc)) {
      section('Stored dice', '');
      let x = M;
      if (pc) { x += text(x, y, 'Portent', 8.5, B) + 6; (sr.portent || []).slice(0, pc).concat(Array(Math.max(0, pc - (sr.portent || []).length)).fill({})).forEach(d => { tfield('portent', x, y - 4, 26, 14, d?.value ?? '', 9); x += 32; }); x += 10; }
      y -= 22;
    }
    // ── Wild Shape, Titan Forms, companions and summons: one stat block each ──
    let CM = null; try { CM = typeof cmCollect === 'function' ? cmCollect() : null; } catch (e) { console.warn('[quick play pdf] creatures', e); }
    const richPara = (x, name, body, width, size = 7.3) => {
      const lead = size * 1.27, nm = name ? name.replace(/\.$/, '') + '. ' : '';
      const words = safe(body).split(' '); let first = true, ln = '';
      const flush = () => { ensure(lead); let xx = x; if (first && nm) xx += text(x, y, nm.trim(), size, B) + size * 0.3; text(xx, y, ln, size); y -= lead; first = false; ln = ''; };
      words.forEach(wd => { const avail = width - (first && nm ? w(nm, size, B) : 0); const tt = ln ? ln + ' ' + wd : wd; if (w(tt, size) <= avail || !ln) ln = tt; else { flush(); ln = wd; } });
      if (ln || (first && nm)) flush();
    };
    const crH = m => { const ww = W - 2 * M; let h = 13 + 11 + (m.hp && m.hp.note ? 9 : 0) + (m.speedBoost ? 9 : 0) + (m.abil.length ? 11 : 0);
      m.props.forEach(([k, v]) => h += hRich(k, v, ww, 7)); m.notes.forEach(n => h += wrap(n, 6.8, ww).length * 6.8 * 1.25);
      m.sections.forEach(sc => { if (!sc.entries.length) return; h += 9; sc.entries.forEach(e => h += hRich(e.name, e.text, ww)); });
      return h + 13; };
    const crBlock = (m, base, opts) => {
      opts = opts || {};
      keep(crH(m));
      // name, what it is
      let x = M + text(M, y, m.name, 10, B) + 6;
      text(x, y + 0.5, [m.sub, m.tag && !opts.noTag ? m.tag : ''].filter(Boolean).join(' · '), 7, F, GREY);
      y -= 13;
      // vitals: AC, HP (box to write in), initiative, speed
      x = M;
      const lab = (t, v) => { x += text(x, y, t, 6.3, F, GREY) + 3; x += text(x, y, v, 8.5, B) + 10; };
      if (m.ac) lab('AC', m.ac + (m.acNote ? ' (' + m.acNote + ')' : ''));
      if (m.hp && m.hp.max != null) { x += text(x, y, 'HP', 6.3, F, GREY) + 3; tfield(base + '_hp', x, y - 3, 30, 11, '', 8); x += 33; x += text(x, y, `/ ${m.hp.max}`, 8.5, B) + 10; }
      else if (m.hp && m.hp.temp) lab('TEMP HP', m.hp.temp);
      if (m.init) lab('INIT', m.init);
      if (m.speed) { const sp = safe(m.speed); x += text(x, y, 'SPEED', 6.3, F, GREY) + 3; const room = W - M - x; let v = sp; while (v.length > 6 && w(v, 8) > room) v = v.slice(0, -2);
        const wm = m.speedBoost && /^(\d+\s*ft\.?)/.exec(v);
        if (wm) { x += text(x, y, wm[1], 8, B, ACC); text(x, y, v.slice(wm[1].length) + (v !== sp ? '...' : ''), 8, F); } else text(x, y, v + (v !== sp ? '...' : ''), 8, F); }
      y -= 11;
      if (m.hp && m.hp.note) { text(M, y, safe(m.hp.note).slice(0, 140), 6.5, F, GREY); y -= 9; }
      if (m.speedBoost) { text(M, y, `Speed includes ${m.speedBoost} (you keep your feats in this form)`, 6.5, F, ACC); y -= 9; }
      // abilities: score, modifier, save
      if (m.abil.length) {
        const cw = (W - 2 * M) / 6;
        m.abil.forEach((a, i) => { const ax = M + i * cw; text(ax, y, a.ab, 6.3, B, GREY); text(ax + 18, y, `${a.score} (${a.mod})`, 7.8, B);
          if (a.save && a.save !== a.mod) text(ax + 18 + w(`${a.score} (${a.mod})`, 7.8, B) + 4, y, `save ${a.save}`, 6.3, a.saveProf ? B : F, a.saveProf ? ACC : GREY); });
        y -= 11;
      }
      m.props.forEach(([k, v]) => richPara(M, k, v, W - 2 * M, 7));
      m.notes.forEach(n => { para(M, y, n, W - 2 * M, 6.8, F, GREY); });
      m.sections.forEach(s => {
        if (!s.entries.length) return;
        ensure(20); text(M, y, s.h.toUpperCase(), 6.5, B, ACC); y -= 9;
        s.entries.forEach(e => richPara(M, e.name, e.text, W - 2 * M));
      });
      y -= 5; ensure(6); line(M, y + 2, W - M, y + 2, LIGHT); y -= 8;
    };
    if (CM && CM.wild) {
      const Wd = CM.wild;
      section('Wild Shape', `${Wd.temp} temporary HP each time · max CR ${_cmCRText(Wd.maxCR)}`, 13 + Wd.rules.length * 20);
      let x = M + text(M, y, 'Uses', 8.5, B) + 6; x = ticks(x, y - 1.5, Wd.max, Wd.used, 'ws') + 6; text(x, y, 'tick one each time you use it · one back on a Short Rest, all on a Long Rest', 6.5, F, GREY); y -= 13;
      Wd.rules.forEach(r => { const t = r.replace(/<[^>]+>/g, ''); ensure(10); text(M, y, '•', 7.3); para(M + 8, y, t, W - 2 * M - 8, 7.3); });
      y -= 4;
      [...(CM.titan || []), ...Wd.forms].forEach((m, i) => crBlock(m, 'wsf' + i, { noTag: m.tag === 'Wild Shape' }));
      if (!Wd.forms.length && !(CM.titan || []).length) { text(M, y, 'No forms chosen yet (Wild Shape tab).', 7.5, F, GREY); y -= 12; }
    }
    if (CM && CM.creatures.length) {
      section('Companions & summons', 'write current HP in the box', crH(CM.creatures[0]));
      CM.creatures.forEach((m, i) => crBlock(m, 'cr' + i));
    }
    // notes & HP tally fill whatever room is left on the last page
    if (y > M + 70) {
      section('Notes & HP tally', '');
      for (let yy = y; yy > M + 6; yy -= 16) line(M, yy, W - M, yy);
    }
    // ══ the rest of the character, for the DM: choices, feats, traits, features, gear, spells ══
    let D = null; try { D = pdfCollectCharacter(); } catch (e) { console.warn('[quick play pdf] details', e); }
    // paragraphs keep their line breaks
    const paras = (t, x, width, size = 7.3, color = BLACK) => String(t || '').split(/\n+/).map(p => p.trim()).filter(Boolean).forEach(p => { para(x, y, p, width, size, F, color); y -= 1.5; });
    const entryH = (body) => 10.5 + hParas(body, W - 2 * M) + 4;
    const entry = (name, meta, body) => {
      keep(entryH(body));
      let x = M + text(M, y, name, 8.5, B) + 6; if (meta) text(x, y, meta, 6.8, F, GREY); y -= 10.5;
      paras(body, M, W - 2 * M); y -= 4;
    };
    if (D) {
      newPage();
      text(M, y, 'CHARACTER DETAILS', 13, B, ACC); textR(W - M, y + 1, 'everything else a DM needs, in full', 7, F, GREY); y -= 8; line(M, y, W - M, y, ACC, 1.2); y -= 16;
      const I = D.identity || {};
      [['Class', I.classLine], ['Species', I.species], ['Background', I.background], ['Alignment', I.alignment], ['Size', I.size], ['Languages', (D.languages || []).join(', ')], ['Tools', (D.tools || []).join(', ')]]
        .filter(([, v]) => v).forEach(([k, v]) => { ensure(11); const x = M + text(M, y, k, 7.5, B, GREY) + 6; para(x, y, v, W - M - x, 7.5); });
      y -= 6;
      // class choices (fighting style, invocations, subclass picks...)
      const choices = [];
      try {
        const cc = currentChar.class_choices || {};
        getAllClasses().forEach(e => {
          const cls = String(e.class || '').toLowerCase().trim(), sub = e.subclass || '', lv = (e.levels || []).length || getLevel();
          if (!cls) return;
          const defs = [...(SRD_CLASS_CHOICES[cls] || []).filter(d => d.minLevel <= lv && d.type !== 'subclass-select' && !(d.requireSubclass && !sub.toLowerCase().includes(d.requireSubclass.toLowerCase()))), ...getSubclassChoiceDefs(cls, sub, lv)];
          const seen = new Set();
          const subs = getAllClasses().map(x => String(x.subclass || '').toLowerCase());
          const optLabel = (d, o) => { const op = (d.options || []).find(x => x && typeof x === 'object' && (x.value === o || x.id === o || x.v === o)); return op ? (op.label || op.name || o) : (typeof o === 'object' && o ? (o.name || o.label || '') : o); };
          defs.forEach(d => { if (!d.id || seen.has(d.id)) return; seen.add(d.id);
            if (/button/.test(d.type || '')) return;
            if (d.showIfSubclass && !subs.some(x => x.includes(String(d.showIfSubclass).toLowerCase()))) return;
            if (d.showIf) { const cv = cc[d.showIf.id];
              if (d.showIf.includesAny) { const arr = Array.isArray(cv) ? cv : []; if (!d.showIf.includesAny.some(v => arr.some(a => (typeof a === 'string' ? a : a.name || '').includes(v)))) return; }
              else if (cv !== d.showIf.value) return; }
            const v = cc[d.id]; const vs = Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' && !v.name ? Object.values(v).filter(Boolean) : v ? [v] : []);
            const val = vs.map(o => optLabel(d, o)).filter(Boolean).map(x => String(x).charAt(0).toUpperCase() + String(x).slice(1).replace(/_/g, ' ')).join(', ');
            const desc = val && d.optionDescs ? vs.map(o => d.optionDescs[o] || d.optionDescs[optLabel(d, o)]).filter(x => typeof x === 'string').join(' ') : '';
            choices.push({ label: String(d.label || d.id).replace(/\s*\(.*?choose.*?\)\s*$/i, ''), val: val || 'not chosen yet', desc: typeof desc === 'string' ? desc : '' }); });
        });
      } catch (e) { console.warn('[quick play pdf] choices', e); }
      if (choices.length) {
        section('Class choices', '', 12 * Math.min(choices.length, 4));
        choices.forEach(ch => { ensure(12); const x = M + text(M, y, ch.label + ':', 7.8, B) + 5; para(x, y, ch.val, W - M - x, 7.8, ch.val === 'not chosen yet' ? F : B, ch.val === 'not chosen yet' ? GREY : ACC);
          if (ch.desc) { paras(ch.desc, M + 10, W - 2 * M - 10, 7, GREY); } y -= 2; });
      }
      if ((D.feats || []).length) { section('Feats', `${D.feats.length}`, entryH(D.feats[0].text)); D.feats.forEach(f => entry(f.name, [f.sourceType, f.meta].filter(Boolean).join(' · '), f.text)); }
      if ((D.racial || []).length) { section('Species traits', I.species || '', entryH(D.racial[0].text)); D.racial.forEach(f => entry(f.name, f.meta && f.meta !== f.name ? f.meta : '', f.text)); }
      const bgF = (D.features || []).filter(f => /background/i.test(f.sourceType || '') && !/feat/i.test(f.sourceType || ''));
      const N = D.notes || {};
      if (bgF.length || I.background || N.traits || N.ideals || N.bonds || N.flaws || N.backstory) {
        section('Background', I.background || '');
        bgF.forEach(f => entry(f.name, f.meta, f.text));
        [['Personality traits', N.traits], ['Ideals', N.ideals], ['Bonds', N.bonds], ['Flaws', N.flaws], ['Appearance', N.appearance], ['Allies & organizations', N.allies], ['Enemies', N.enemies], ['Backstory', N.backstory]]
          .filter(([, v]) => v && String(v).trim()).forEach(([k, v]) => entry(k, '', v));
      }
      if ((D.classFeatures || []).length) { section('Class & subclass features', I.classLine || '', entryH(D.classFeatures[0].text)); D.classFeatures.forEach(f => entry(f.name, f.meta, f.text)); }
      const other = (D.features || []).filter(f => !(D.racial || []).includes(f) && !(D.classFeatures || []).includes(f) && !(D.feats || []).includes(f) && !bgF.includes(f));
      if (other.length) { section('Other features', '', entryH(other[0].text)); other.forEach(f => entry(f.name, [f.sourceType, f.meta].filter(Boolean).join(' · '), f.text)); }
      // equipment
      const mi = D.magicItems || [], gear = D.gear || [], co = D.coins || {};
      if (mi.length || gear.length) {
        section('Equipment', D.carry ? `carrying ${D.carry.carried} of ${D.carry.capacity}` : '');
        mi.forEach(m => entry(m.name || m, [m.rarity, m.type, m.attuned ? 'attuned' : ''].filter(Boolean).join(' · '), m.desc || m.text || ''));
        if (gear.length) { ensure(12); para(M, y, gear.map(g => (g.qty > 1 ? g.qty + ' ' : '') + g.name).join(', '), W - 2 * M, 7.5); y -= 3; }
        const coins = ['pp', 'gp', 'ep', 'sp', 'cp'].filter(k => co[k]).map(k => `${co[k]} ${k}`).join(', ');
        if (coins) { ensure(11); text(M, y, 'Coins: ' + coins, 7.5, B); y -= 12; }
      }
      // spells: one list, every source together; names jump to the full text
      const rows = [], seenS = new Set();
      (D.spellGroups || []).forEach(g => g.rows.forEach(r => { if (seenS.has(r.key)) return; seenS.add(r.key); rows.push(Object.assign({}, r, { cls: g.cls })); }));
      if (rows.length) {
        const sc = (D.spellClasses || []).map(x => `${x.cls.charAt(0).toUpperCase() + x.cls.slice(1)}: save DC ${x.dc}, ${x.atk >= 0 ? '+' : ''}${x.atk} to hit (${String(x.ability).toUpperCase()})`).join(' · ');
        { const lv0 = Math.min(...Object.keys(rows.reduce((o, r) => (o[r.level] = 1, o), {})).map(Number));
          section('Spells', 'tap a name for its full description', 12 + 21 + rows.filter(r => r.level === lv0).length * 11.5 + 4); }
        if (sc) { text(M, y, sc, 7.3, B); y -= 12; }
        const LVN = ['Cantrips', 'Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Level 6', 'Level 7', 'Level 8', 'Level 9'];
        const cols = [['NAME', 0], ['SCHOOL', 128], ['TIME', 162], ['RANGE', 205], ['COMP.', 262], ['DURATION', 300], ['NOTES', 372]];
        const byLv = {}; rows.forEach(r => (byLv[r.level] = byLv[r.level] || []).push(r));
        const grpH = lv => 21 + byLv[lv].length * 11.5 + 4;
        Object.keys(byLv).map(Number).sort((a, b) => a - b).forEach(lv => {
          keep(grpH(lv)); text(M, y, (LVN[lv] || 'Level ' + lv).toUpperCase(), 7.5, B, ACC); y -= 9;
          cols.forEach(([t, dx]) => text(M + dx, y, t, 5.8, B, GREY)); y -= 3; line(M, y, W - M, y); y -= 9;
          byLv[lv].sort((a, b) => a.name.localeCompare(b.name)).forEach(r => {
            ensure(11);
            const notes = [({ P: 'prepared', A: 'always prepared', S: 'species', T: 'feat', I: 'item', F: 'invocation', R: 'ritual book', B: 'book' })[r.mark] || '', r.ritual ? 'Ritual' : '', r.via || '', r.save ? 'Save: ' + r.save : ''].filter(Boolean).join(' \u00b7 ');
            const vals = [r.name, r.school, r.time, r.range, r.comp, r.dur, notes];
            cols.forEach(([t, dx], k) => { let v = String(vals[k] || ''); const maxW = (cols[k + 1] ? cols[k + 1][1] : W - 2 * M) - dx - 3; const f = k === 0 ? B : F, sz = k === 0 ? 7.6 : 6.8;
              while (v.length > 3 && w(v, sz, f) > maxW) v = v.slice(0, -2);
              if (k === 0) linkSpell(r.key, v, M, y, sz);
              text(M + dx, y, v, sz, f, k === 0 ? ACC : BLACK); });
            y -= 3; line(M, y, W - M, y, LIGHT, .4); y -= 8.5;
          });
          y -= 4;
        });
        // full descriptions
        section('Spell descriptions', `${rows.length} spells`, 10 + 9 + hParas((rows.slice().sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))[0] || {}).descFull || '', W - 2 * M) + 6);
        const spH = r => 10 + 9 + hParas(r.descFull || r.desc, W - 2 * M) + 6;
        rows.slice().sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)).forEach(r => {
          keep(spH(r));
          DEST[r.key] = { page, y: y + 10 };
          let x = M + text(M, y, r.name, 9, B, ACC) + 6;
          text(x, y, [r.level ? 'Level ' + r.level : 'Cantrip', r.school, r.ritual ? 'Ritual' : ''].filter(Boolean).join(' · '), 6.8, F, GREY); y -= 10;
          const _full = t => String(t || '').replace(/^1 a$/, '1 action').replace(/\bbns\b/, 'bonus action').replace(/\brea\b/, 'reaction').replace(/^Inst\.?$/, 'Instantaneous').replace(/^Conc,\s*/, 'Concentration, ').replace(/\bmin\b/, 'minute').replace(/^S:/, 'Self, ');
          para(M, y, [r.time && 'Casting time: ' + _full(r.time), r.range && 'Range: ' + _full(r.range), r.comp && 'Components: ' + r.comp, r.dur && 'Duration: ' + _full(r.dur), r.via].filter(Boolean).join('   '), W - 2 * M, 6.8, F, GREY);
          paras(r.descFull || r.desc, M, W - 2 * M, 7.3); y -= 6;
        });
      }
    }
    // spell names -> their description (internal links)
    try {
      LINKS.forEach(l => {
        const d = DEST[l.key]; if (!d) return;
        const ctx = doc.context;
        const annot = ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: [l.x, l.y, l.x + l.w, l.y + l.h], Border: [0, 0, 0],
          Dest: [d.page.ref, L.PDFName.of('XYZ'), L.PDFNull, d.y, L.PDFNull] }));
        let annots = l.page.node.lookup(L.PDFName.of('Annots'));
        if (!annots) { annots = ctx.obj([]); l.page.node.set(L.PDFName.of('Annots'), annots); }
        annots.push(annot);
      });
    } catch (e) { console.warn('[quick play pdf] links', e); }
    footer();
    pages.forEach((pg, i) => pg.drawText(`of ${pages.length}`, { x: M + w(`Play summary \u00b7 ${c.charName || ''} \u00b7 page ${i + 1}`, 6.5) + 3, y: M - 14, size: 6.5, font: F, color: GREY }));
    form.updateFieldAppearances(F);
    doc.setTitle(`${c.charName || 'Character'} - Play summary`);
    const out = await doc.save();
    window._qpPdfLast = out;
    pdfDownload(out, `${(c.charName || 'character').replace(/[^\w\- ]+/g, '').trim() || 'character'} - Play summary.pdf`);
    toast('Play summary ready');
  } catch (e) {
    console.error('[quick play pdf]', e);
    toast('Play summary failed: ' + e.message, 'error');
  } finally { if (btn) btn.disabled = false; }
}
window.exportQuickPlayPdf = exportQuickPlayPdf;

// The PDF button: characters with Quick Play enabled get a choice.
(function () {
  const full = window.exportCharacterPdf;
  if (typeof full !== 'function') return;
  window.exportCharacterPdf = function () {
    if (!currentChar) return full.apply(this, arguments);
    const old = document.getElementById('pdf-choice'); if (old) { old.remove(); return; }
    const btn = document.getElementById('pdf-export-btn');
    const r = btn ? btn.getBoundingClientRect() : { left: 20, bottom: 60 };
    const m = document.createElement('div'); m.id = 'pdf-choice';
    m.style.cssText = `position:fixed;z-index:10000;top:${r.bottom / (window.sheetZoom ? sheetZoom() : 1) + 6}px;left:${Math.max(8, Math.min(r.left, window.innerWidth - 230 * (window.sheetZoom ? sheetZoom() : 1)) / (window.sheetZoom ? sheetZoom() : 1))}px;width:220px;background:var(--bg2);border:1px solid var(--border);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.5);padding:6px;display:flex;flex-direction:column;gap:4px`;
    const opt = (label, sub, fn) => { const b = document.createElement('button'); b.className = 'tbtn'; b.style.cssText = 'text-align:left;padding:8px 10px;line-height:1.3';
      b.innerHTML = `${label}<div style="font-size:max(9px,var(--fmin,0px));color:var(--text3);text-transform:none;letter-spacing:0">${sub}</div>`; b.onclick = () => { m.remove(); fn(); }; return b; };
    m.appendChild(opt('Play summary', 'A4, white - best for printing, fillable', () => exportQuickPlayPdf()));
    m.appendChild(opt('Play summary - theme, light', 'A4, your theme\'s light colours, fillable', () => exportQuickPlayPdf({ theme: 'light' })));
    m.appendChild(opt('Play summary - theme, dark', 'A4, your theme\'s dark colours - for screens, uses a lot of ink', () => exportQuickPlayPdf({ theme: 'dark' })));
    m.appendChild(opt('Full character sheet', 'every page, every detail', () => full()));
    document.body.appendChild(m);
    setTimeout(() => document.addEventListener('click', function off(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', off); } }), 0);
  };
})();
