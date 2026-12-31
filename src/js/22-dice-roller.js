// ═══════════════════════════════════════════════════════════════════════
// DICE ROLLER - optional digital dice
// Nothing here changes the character: it only rolls and shows the result.
// Type a roll (8d6, 2d20kh1+5, 4d6dl1, d%), tap a quick die, or click a
// value on the sheet (skills, saves, checks, initiative, To Hit, Damage,
// dice in spell / feature text). A natural 20 on an attack roll is a
// Critical Hit and a natural 1 a miss; crit range from Champion and the like
// widens attack rolls with weapons and Unarmed Strikes only. Critical Hit
// damage rolls the damage dice twice; the modifier is added once.
// Rolls are shared with the DM: a broadcast for the live log and a row in
// table, live rolls still arrive and the DM's browser keeps what it saw.
// Players can switch the whole thing off (it is per device).
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
  const lsJson = (k, d) => { try { const v = JSON.parse(ls(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const sign = n => (n >= 0 ? '+' : '−') + Math.abs(n);
  function rnd(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return 1 + (a[0] % n); }
  const CC = () => (typeof currentChar !== 'undefined' ? currentChar : null);
  const SID = () => (typeof _REALTIME_SESSION_ID !== 'undefined' ? _REALTIME_SESSION_ID : '');
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  const TABLE = 'rolls', TOPIC = 'dice-rolls';
  const LS_ON = 'dice_roller', LS_MODE = 'dice_mode', LS_OUT = 'dice_outbox', LS_DMLOG = 'dice_dm_log', LS_DMCAMP = 'dice_dm_camp', LS_DOCK = 'dice_dm_dock';
  const histKey = () => 'dice_hist_' + (onDmPage() ? 'dm' : (CC()?.id || 'none'));

  // ── rolling ──────────────────────────────────────────────────────────
  function parseRoll(src) {
    const s = String(src || '').toLowerCase().replace(/−/g, '-').replace(/\s+/g, '');
    if (!s) return null;
    const re = /([+-]?)(?:(\d*)d(\d+|%)(?:(kh|kl|dh|dl)(\d+))?(?:(!)(\d*))?|(\d+))/gy;
    const terms = []; let m, at = 0;
    while (at < s.length && (m = re.exec(s))) {
      if (m.index !== at || !m[0]) return null;
      at = re.lastIndex;
      const sg = m[1] === '-' ? -1 : 1;
      if (m[8] != null) terms.push({ sign: sg, flat: parseInt(m[8], 10) });
      else {
        const n = m[2] ? parseInt(m[2], 10) : 1, die = m[3] === '%' ? 100 : parseInt(m[3], 10);
        if (!n || n > 1000 || !die || die > 1000) return null;
        terms.push({ sign: sg, n, die, keep: m[4] || null, k: m[5] ? parseInt(m[5], 10) : null, boom: m[6] && die > 1 ? (m[7] ? Math.min(100, parseInt(m[7], 10)) : 100) : 0 });
      }
    }
    return at === s.length && terms.length ? terms : null;
  }
  const termText = t => t.flat != null ? String(t.flat) : `${t.n}d${t.die === 100 ? '%' : t.die}${t.keep ? t.keep + t.k : ''}${t.boom ? ' exploding' : ''}`;
  const exprText = terms => terms.map((t, i) => (i === 0 ? (t.sign < 0 ? '-' : '') : (t.sign < 0 ? '-' : '+')) + termText(t)).join('');

  // o: { test, kind, label, critMin, adv:'adv'|'dis', crunchy, min }
  function runRoll(expr, o) {
    o = o || {};
    const terms = parseRoll(expr); if (!terms) return null;
    // advantage / disadvantage on a d20 test: the first single d20 becomes 2d20 keep one
    if (o.test && o.adv) { const t = terms.find(t => t.die === 20 && t.n === 1 && !t.keep); if (t) { t.n = 2; t.keep = o.adv === 'adv' ? 'kh' : 'kl'; t.k = 1; } }
    const dice = []; let total = 0, flat = 0, maxed = 0;
    terms.forEach((t, ti) => {
      if (t.flat != null) { total += t.sign * t.flat; flat += t.sign * t.flat; return; }
      const vals = Array.from({ length: o.crunchy ? t.n * 2 : t.n }, () => rnd(t.die));   // a Critical Hit rolls the damage dice twice
      const order = vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
      const keep = new Set(vals.map((_, i) => i));
      if (t.keep && t.k) {
        const drop = t.keep === 'kh' ? order.slice(0, Math.max(0, t.n - t.k)) : t.keep === 'kl' ? order.slice(Math.min(t.k, t.n)) : t.keep === 'dl' ? order.slice(0, t.k) : order.slice(Math.max(0, t.n - t.k));
        drop.forEach(([, i]) => keep.delete(i));
      }
      vals.forEach((v, i) => { const kept = keep.has(i); dice.push({ v, die: t.die, kept, term: ti, neg: t.sign < 0 }); });
      // exploding dice: every die showing its highest number adds another, up to the most allowed (each batch is a wave, thrown after the last)
      if (t.boom) { let left = t.boom, hot = vals.filter((v, i) => keep.has(i) && v === t.die).length, wave = 1;
        while (hot > 0 && left > 0) { const n = Math.min(hot, left); left -= n; hot = 0; for (let i = 0; i < n; i++) { const v = rnd(t.die); if (v === t.die) hot++; dice.push({ v, die: t.die, kept: true, term: 50 + ti, neg: t.sign < 0, extra: true, wave }); } wave++; } }
    });
    // Reliable Talent and the like: a kept d20 below the minimum counts as the minimum
    let natural = null, minned = false;
    const d20 = dice.find(d => d.die === 20 && d.kept);
    if (o.test && d20) { natural = d20.v; if (o.min && d20.v < o.min) { d20.counts = o.min; minned = true; } }
    dice.forEach(d => { if (d.kept) total += (d.neg ? -1 : 1) * (d.counts ?? d.v); });
    let crit = null;
    if (o.test && d20 && !minned && o.kind === 'attack') crit = d20.v >= (o.critMin || 20) ? 'success' : d20.v === 1 ? 'fail' : null;   // only attack rolls crit
    return { id: uuid(), expr: exprText(terms) + (o.crunchy ? ' crit' : ''), base: expr, terms, label: o.label || exprText(terms), kind: o.kind || (o.test ? 'check' : 'damage'),
      total, dice, flat, maxed, crit, natural, test: !!o.test, adv: o.adv || null, critMin: o.critMin || 20, min: o.min || 0, minned, crunchy: !!o.crunchy, at: Date.now(), opt: o };
  }
  // a die showing its highest face is shown green, its lowest (1) red - on any die
  const hiLo = d => { const top = d.die === 100 ? 100 : d.die; return d.v === top ? 'hi' : d.v === 1 ? 'lo' : ''; };
  function fmtDetail(r, html) {
    const groups = {};
    r.dice.forEach(d => { if (d.term >= 100) return; (groups[d.term] = groups[d.term] || []).push(d); });
    const parts = [];
    if (r.maxed) parts.push(r.maxed + ' max');
    Object.values(groups).forEach(g => {
      const val = d => { if (!html) return String(d.v); const c = hiLo(d); return c ? `<span class="dr-${c}">${d.v}</span>` : String(d.v); };
      const shown = g.slice(0, 16).map(d => d.kept ? (d.counts != null ? d.counts + ' (rolled ' + val(d) + ')' : val(d)) : '(' + val(d) + ')');
      const txt = g.length > 1 ? '[' + shown.join(', ') + (g.length > 16 ? ', …' : '') + ']' : shown[0];
      parts.push((g[0].neg ? '− ' : '') + (g[0].extra ? 'extra ' : '') + txt);
    });
    let t = parts.join(' + ').replace(/\+ −/g, '−');
    if (r.flat) t += (r.flat > 0 ? ' + ' : ' − ') + Math.abs(r.flat);
    if (r.other != null) t += ' · other roll ' + r.other;
    return t;
  }

  // ── state ────────────────────────────────────────────────────────────
  // Settings belong to the open sheet (sheetPref), or to the device when no sheet is open.
  const P = k => (typeof sheetPref === 'function' ? sheetPref(k) : ls(({ diceOn: LS_ON, diceMode: LS_MODE, diceStyle: 'dice_style', diceWhere: 'dice_where', diceColour: 'dice_colour' })[k])) ?? null;
  const setP = (k, v) => { if (typeof setSheetPref === 'function') setSheetPref(k, v); };
  const S = { on: true, mode: 'normal', last: null, open: false, err: '', count: 1, anim: 'a', style: '3d', where: 'sheet', colour: 'red', size: 'm', sound: 'off', setOpen: false };
  // on/off, Adv/Dis, flat or 3D, where the dice roll, their colour
  function loadPrefs() {
    S.on = P('diceOn') !== 'off'; S.mode = ['normal', 'adv', 'dis'].includes(P('diceMode')) ? P('diceMode') : 'normal';
    S.style = P('diceStyle') === 'flat' ? 'flat' : '3d'; S.where = P('diceWhere') === 'panel' ? 'panel' : 'sheet'; S.colour = P('diceColour') || 'red'; S.size = ['s', 'm', 'l'].includes(P('diceSize')) ? P('diceSize') : 'm'; S.sound = P('diceSound') === 'off' ? 'off' : 'on';
  }
  loadPrefs();
  const is3d = () => S.style === '3d' && typeof window.Dice3D !== 'undefined';
  const isOn = () => S.on;
  const onDmPage = () => !!($('page-dm')?.classList.contains('active') && (typeof _realIsDM !== 'undefined' && _realIsDM));
  const phone = () => document.documentElement.classList.contains('m-ui');
  function history() { return lsJson(histKey(), []); }
  function pushHistory(r) {
    const h = history(); h.unshift({ expr: r.base, label: r.label, total: r.total, crit: r.crit, kind: r.kind, opt: slimOpt(r.opt), at: r.at });
    ls(histKey(), JSON.stringify(h.slice(0, 40)));
  }
  const slimOpt = o => { const x = Object.assign({}, o || {}); delete x.adv; return x; };

  // ── sharing ──────────────────────────────────────────────────────────
  const hasSb = () => typeof SUPABASE_URL === 'string' && !!SUPABASE_URL;   // group mode only
  const hdrs = extra => Object.assign({ 'Content-Type': 'application/json' }, Store.keyHeaders(), extra || {});
  let noTable = false;
  function sharer() {
    if (window._previewMode) return null;
    if (onDmPage()) return { who: 'DM', char_id: null, campaign: dmCamp() === '*' ? '' : dmCamp(), dm: true };
    const c = CC(); if (!c || !c.id) return null;
    const name = typeof stripNameMarkup === 'function' ? stripNameMarkup(c.charName || c.id) : (c.charName || c.id);
    return { who: name, char_id: c.id, campaign: c._campaign || '', dm: false };
  }
  function rowOf(r, s) {
    return { id: r.id, campaign: s.campaign || '', char_id: s.char_id, who: s.who, label: String(r.label + (r.tableHit ? ' \u2192 ' + r.tableHit : r.leap ? ' \u2192 leaps' : '')).slice(0, 200), expr: String(r.expr).slice(0, 120),
      kind: r.kind, total: r.total, detail: fmtDetail(r).slice(0, 400), crit: r.crit, at: new Date(r.at).toISOString() };
  }
  async function insertRow(row) {
    if (!hasSb() || noTable) return false;
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, { method: 'POST', headers: hdrs({ Prefer: 'return=minimal' }), body: JSON.stringify(row) });
      if (res.ok || res.status === 409) return true;
      const body = await res.text().catch(() => '');
      if (res.status === 404 || /PGRST205|42P01|does not exist|schema cache/i.test(body)) { noTable = true; dmRender(); return 'notable'; }
      return false;
    } catch (e) { return false; }
  }
  async function broadcastRow(row) {
    if (!hasSb()) return;
    try { await fetch(`${SUPABASE_URL}/realtime/v1/api/broadcast`, { method: 'POST', headers: hdrs(), body: JSON.stringify({ messages: [{ topic: TOPIC, event: 'roll', payload: Object.assign({ from: SID() }, row) }] }) }); } catch (e) {}
  }
  async function share(r) {
    const s = sharer(); if (!s) return;
    const row = rowOf(r, s);
    if (s.dm) dmAdd([row], true);
    broadcastRow(row);
    const ok = await insertRow(row);
    if (ok === false) { const out = lsJson(LS_OUT, []); out.push(row); ls(LS_OUT, JSON.stringify(out.slice(-100))); }
  }
  // rolls that couldn't be saved (offline, a blip) are sent again later
  let flushing = false;
  async function flushOutbox() {
    if (flushing || noTable) return; const out = lsJson(LS_OUT, []); if (!out.length) return;
    flushing = true;
    const left = [];
    for (const row of out) { const ok = await insertRow(row); if (ok === false) left.push(row); }
    ls(LS_OUT, left.length ? JSON.stringify(left) : null);
    flushing = false;
  }
  window.addEventListener('online', () => { flushOutbox(); dmCatchUp(); });
  setInterval(flushOutbox, 45000);

  // ── what a click on the sheet rolls ──────────────────────────────────
  const ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const num = t => { const m = /([+\-−]?\s*\d+)/.exec(String(t || '')); return m ? parseInt(m[1].replace(/−/, '-').replace(/\s/g, ''), 10) : 0; };
  const cleanName = el => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('span, small, sup').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  function advFrom(el) {
    // badges and hover text on the row say whether something grants Advantage / Disadvantage
    if (!el) return { adv: null, note: '' };
    const txt = [...el.querySelectorAll('span, [title]')].map(x => x.textContent).join(' ') + ' ' + [el, ...el.querySelectorAll('[title]')].map(x => x.getAttribute && (x.getAttribute('title') || '')).join(' ');
    const a = /\bADV\b|\bAdv\.|\bAdvantage -/.test(txt), d = /\bDISADV\b|\bDisadvantage -/.test(txt);
    const auto = /AUTO-FAIL|Auto-fails/.test(txt);
    return { adv: a && !d ? 'adv' : d && !a ? 'dis' : null, note: auto ? 'Auto-fails (a condition)' : '' };
  }
  function champCrit() {
    try {
      const f = (getAllClasses() || []).find(e => _clsIs(String(e.class || '').toLowerCase(), 'fighter'));
      const lv = f?.levels?.length || 0;
      if (lv >= 3 && /champion/i.test(f.subclass || '')) return lv >= 15 ? 18 : 19;
    } catch (e) {}
    return 20;
  }
  function spellAtkBonus() {
    try {
      const sc = getPrimarySpellcasting(); const ab = sc?.ability; if (!ab) return null;
      return abilityMod(getAbilities()[ab]) + getProf() + (getSpellAtkBonus() || 0) - (exhaustionD20Penalty() || 0);
    } catch (e) { return null; }
  }
  const DICE_RE = /(\d+)d(\d+)((?:\s*[+\-−]\s*\d+(?![\dd]))?)/g;
  function firstDice(text) { DICE_RE.lastIndex = 0; const all = [...String(text || '').matchAll(DICE_RE)].map(m => (m[1] + 'd' + m[2] + (m[3] || '').replace(/\s/g, '').replace(/−/, '-'))); return all; }
  function dmgExprFrom(text) {
    // "1d8 + 5 Force", "2d6+3 Slashing + 1d6 Fire" -> 1d8+5 / 2d6+3+1d6
    const t = String(text || '').replace(/−/g, '-');
    const parts = [...t.matchAll(/(\d+d\d+)|([+-])\s*(\d+)(?!\s*d)\b/g)];
    let out = ''; parts.forEach(m => { if (m[1]) out += (out ? '+' : '') + m[1]; else out += m[2] + m[3]; });
    return parseRoll(out) && /d/.test(out) ? out : null;
  }

  function resolve(t) {
    // hit dice: one die plus Constitution
    let el = t.closest('#hd-rows .dr-dice');
    if (el) { const m = /d(\d+)/.exec(el.dataset.expr); let con = 0; try { con = abilityMod(getAbilities().con); } catch (e) {} return { expr: '1d' + m[1] + (con ? sign(con).replace('−', '-') : ''), opt: { kind: 'other', label: 'Hit Die (d' + m[1] + ')' } }; }
    // stat-block grids
    el = t.closest('.dr-cell');
    if (el) {
      const row = el.parentElement?.parentElement;
      const nm = (row?.firstElementChild?.querySelector('span, div')?.textContent || row?.firstElementChild?.textContent || '').trim().split('\n')[0].slice(0, 40) || 'Attack';
      const who = creatureName(row || el, nm);
      const dcell = row?.querySelector('.dr-cell[data-kind="dmg"]'), dmg = dcell ? dmgExprFrom(dcell.textContent) : null;
      if (el.dataset.kind === 'atk') { if (!/[+\-−]?\d/.test(el.textContent) || /^DC/i.test(el.textContent.trim())) return null; return { expr: '1d20' + sign(num(el.textContent)).replace('−', '-'), opt: { test: true, kind: 'attack', label: withWho(who, nm + ' attack'), critMin: 20 }, dmg: dmg ? { expr: dmg, label: withWho(who, nm + ' damage') } : null }; }
      return dmg ? { expr: dmg, opt: { kind: 'damage', label: withWho(who, nm + ' damage') } } : null;
    }
    el = t.closest('.dr-abcell');
    if (el) { const k = el.dataset.ab, v = num([...el.children].pop()?.textContent); return { expr: '1d20' + sign(v).replace('−', '-'), opt: { test: true, kind: 'check', label: withWho(creatureName(el), ABN[k] + ' check') } }; }
    // Quick Play spell line: "+8 to hit"
    el = t.closest('.qp-item .qp-sm b');
    if (el && /^[+\-\u2212]\d+ to hit$/.test(el.textContent.trim())) {
      const it = el.closest('.qp-item'), nm = it.querySelector('.qp-name');
      const name = (nm?.querySelector('.qp-spell, .qp-feat')?.textContent || cleanName(nm) || 'Spell').trim();
      const d = it.querySelector('.dr-dice');
      return { expr: '1d20' + sign(num(el.textContent)).replace('\u2212', '-'), opt: { test: true, kind: 'attack', label: name + ' attack', critMin: 20 }, dmg: d ? { expr: d.dataset.expr, label: name + ' damage' } : null };
    }
    el = t.closest('.dr-tag');
    if (el) {
      const who = creatureName(el), b = num(el.dataset.bonus);
      if (el.dataset.kind === 'atk') {
        const blk = el.closest('div, p, li') || el.parentElement;
        // a stat-block action name ("Bite.") just before it
        const nmEl = blk.querySelector('strong, b, em'); const nm = nmEl && (nmEl.compareDocumentPosition(el) & 4) && /\.\s*$/.test(nmEl.textContent) ? nmEl.textContent.replace(/[.:]\s*$/, '').trim() : '';
        const d = [...blk.querySelectorAll('.dr-dice')].find(x => el.compareDocumentPosition(x) & 4);
        // a caster summary ("save DC 15 · +7 to hit") is the spell attack, not one spell's
        const generic = !nm && (el.closest('.qp-name .qp-dim') || /save DC|spell/i.test(blk.textContent));
        const base = nm || (generic ? '' : labelFor({ parentElement: el }));
        const lab = withWho(who, base ? base.replace(/\s+attack$/i, '') + ' attack' : (generic ? 'Spell attack' : 'Attack roll'));
        return { expr: '1d20' + sign(b).replace('−', '-'), opt: { test: true, kind: 'attack', label: lab, critMin: 20 }, dmg: d ? { expr: d.dataset.expr, label: lab.replace(/ attack$/, ' damage') } : null };
      }
      const nm = el.dataset.name, full = ({ str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' })[nm.slice(0, 3).toLowerCase()];
      return { expr: '1d20' + sign(b).replace('−', '-'), opt: { test: true, kind: el.dataset.kind, label: withWho(who, el.dataset.kind === 'save' ? full + ' saving throw' : nm + ' check') } };
    }
    // Concentration and spell attack values
    el = t.closest('#ms-conc-save-bonus, #sp-conc-save-bonus');
    if (el) { let adv = null; try { adv = calcConcentrationSave().advantage ? 'adv' : null; } catch (e) {} return { expr: '1d20' + sign(num(el.textContent)).replace('−', '-'), opt: { test: true, kind: 'save', label: 'Concentration save', rowAdv: adv } }; }
    el = t.closest('#ms-sp-atk, #sp-atk, #page-m-spells .m-tile');
    if (el && (el.id || /attack/i.test(el.textContent)) && /[+\-−]\d/.test(el.textContent)) { const v = el.id ? el.textContent : el.querySelector('.m-v')?.textContent; return { expr: '1d20' + sign(num(v)).replace('−', '-'), opt: { test: true, kind: 'attack', label: 'Spell attack', critMin: 20, rowAdv: /\(Adv\)/.test(el.textContent) ? 'adv' : null } }; }
    // tool checks
    el = t.closest('#tool-profs-summary .skill-row');
    if (el && t.closest('.skill-name, .skill-val')) { const v = el.querySelector('.skill-val'); return { expr: '1d20' + sign(num(v?.textContent)).replace('−', '-'), opt: { test: true, kind: 'check', label: cleanName(el.querySelector('.skill-name')) + ' check', rowAdv: advFrom(el).adv } }; }
    // dice written in text (a dice table's heading rolls on the table)
    el = t.closest('.dr-dice[data-table]');
    if (el) { const tr = tableRoll(el); if (tr) return tr; }
    el = t.closest('.dr-dice');
    if (el) return { expr: el.dataset.expr, opt: { kind: el.dataset.kind || 'damage', label: el.dataset.label || el.dataset.expr } };
    el = t.closest('.dr-satk');
    if (el) {
      const b = num(el.dataset.bonus ?? el.textContent);
      const scope = el.closest('#spell-detail-modal') ? $('spell-detail-body') : (el.closest('.qp-item, .dr-scope') || el.parentElement);
      const d = scope?.querySelector('.dr-dice'), name = el.dataset.label || 'Spell';
      let dx = d ? d.dataset.expr : null;
      // a cantrip's damage includes what the sheet adds (Agonizing Blast and the like), as Quick Play shows it
      try {
        const sp = (typeof SRD_SPELL_LIST !== 'undefined' ? SRD_SPELL_LIST : []).find(x => x.name === name);
        if (sp && !sp.level && typeof _qpSpellMathHtml === 'function') { const f = firstDice(String(_qpSpellMathHtml(sp.key) || '').replace(/<[^>]+>/g, ' '))[0]; if (f) dx = f; }
      } catch (e) {}
      return { expr: '1d20' + sign(b).replace('−', '-'), opt: { test: true, kind: 'attack', label: name + ' attack', critMin: 20 }, dmg: dx ? { expr: dx, label: name + ' damage' } : null };
    }
    // saving throws
    el = t.closest('#saves-block .save-row');
    if (el && t.closest('.save-name, .save-val')) {
      const v = el.querySelector('.save-val'); if (!v) return null;
      const key = (v.id || '').replace('save-val-', '');
      const label = key === 'conc' ? 'Concentration save' : (ABN[key] || cleanName(el.querySelector('.save-name'))) + ' saving throw';
      const a = advFrom(el);
      return { expr: '1d20' + sign(num(v.textContent)).replace('−', '-'), opt: { test: true, kind: 'save', label, rowAdv: a.adv, note: a.note } };
    }
    // skills
    el = t.closest('#skills-block .skill-row');
    if (el && t.closest('.skill-name, .skill-val, .skill-ability')) {
      const v = el.querySelector('.skill-val'); if (!v) return null;
      const a = advFrom(el);
      const key = (v.id || '').replace('skill-val-', '');
      return { expr: '1d20' + sign(num(v.textContent)).replace('−', '-'), opt: Object.assign({ test: true, kind: 'check', label: cleanName(el.querySelector('.skill-name')) + ' check', rowAdv: a.adv, note: a.note, guidance: true }, qpSkillExtras(key)) };
    }
    // ability checks
    el = t.closest('.ability-row');
    if (el && t.closest('.ability-mod, .ability-label')) {
      const m = el.querySelector('.ability-mod'); const key = (m?.id || '').replace('mod-', '');
      return { expr: '1d20' + sign(num(m?.textContent) - (exhaustionD20Penalty() || 0)).replace('−', '-'), opt: { test: true, kind: 'check', label: (ABN[key] || cleanName(el.querySelector('.ability-label'))) + ' check', guidance: true } };
    }
    // initiative
    if (t.closest(':is(#m-top,#ui-band) .m-init')) { const d = document.getElementById('disp-init'); const a = advFrom(d?.parentElement); return { expr: '1d20' + sign(num(t.closest('.m-init').querySelector('.m-sv')?.textContent)).replace('−', '-'), opt: { test: true, kind: 'check', label: 'Initiative', rowAdv: a.adv } }; }
    el = t.closest('#disp-init, #qs-init');
    if (el) { const a = advFrom(el.parentElement); return { expr: '1d20' + sign(num(el.textContent)).replace('−', '-'), opt: { test: true, kind: 'check', label: 'Initiative', rowAdv: a.adv } }; }
    // attacks panel
    el = t.closest('.attack-stat');
    if (el) {
      const row = el.closest('.attack-row') || el.parentElement?.parentElement, lab = el.parentElement?.querySelector('.attack-stat-label')?.textContent || '';
      const name = cleanName(row.querySelector('.attack-name')) || 'Attack';
      const cells = [...row.querySelectorAll('.attack-stat')];
      // a weapon has a To Hit; a form's natural weapons and unarmed strikes aren't weapons
      const wsrc = /unarmed/i.test(name) ? 'unarmed' : row.classList.contains('fa-row') || !cells.some(c => /to hit/i.test(c.parentElement?.querySelector('.attack-stat-label')?.textContent || '')) ? 'other' : 'weapon';
      const dmgCell = cells.find(c => /dam|dmg|at lv/i.test(c.parentElement?.querySelector('.attack-stat-label')?.textContent || ''));
      const dmg = dmgCell ? dmgExprFrom(dmgCell.textContent) : null;
      if (/to hit/i.test(lab)) {
        if (!/[+\-−]?\d/.test(el.textContent)) return null;
        const isSpell = !!row.querySelector('.attack-type-badge.cantrip') || /spell attack/i.test(row.textContent);
        return { expr: '1d20' + sign(num(el.textContent)).replace('−', '-'), opt: { test: true, kind: 'attack', label: name + ' attack', critMin: isSpell ? 20 : champCrit(), rowAdv: /\(Adv\)/.test(el.textContent) ? 'adv' : null }, dmg: dmg ? { expr: dmg, label: name + ' damage', src: isSpell ? 'spell' : wsrc, pierce: /pierc/i.test(dmgCell.textContent) } : null };
      }
      const e = dmgExprFrom(el.textContent);
      if (e) return { expr: e, opt: { kind: 'damage', label: name + ' damage', src: row.querySelector('.attack-type-badge.cantrip') ? 'spell' : wsrc, pierce: /pierc/i.test(el.textContent) } };
      return null;
    }
    // Quick Play weapons table
    el = t.closest('#qp-body td[data-label]');
    if (el && el.closest('tr')) {
      const tr = el.closest('tr'), Q = window._qpData || {};
      const name = tr.querySelector('.qp-feat')?.textContent.trim() || 'Weapon';
      const dmg = dmgExprFrom((t.closest('td[data-label="Damage"] .qp-num') || tr.querySelector('td[data-label="Damage"] .qp-num'))?.textContent);
      const lab = el.dataset.label, wk = { src: /unarmed/i.test(name) ? 'unarmed' : 'weapon', pierce: /pierc/i.test(tr.textContent) };
      if (lab === 'To hit') return { expr: '1d20' + sign(num(el.textContent)).replace('−', '-'), opt: { test: true, kind: 'attack', label: name + ' attack', critMin: Q.critMin || champCrit() }, dmg: dmg ? { expr: dmg, label: name + ' damage', ...wk } : null };
      if (lab === 'Damage' && dmg) return { expr: dmg, opt: { kind: 'damage', label: name + ' damage', ...wk } };
      if (lab === 'Crit' && dmg) return { expr: dmg, opt: { kind: 'damage', label: name + ' damage (crit)', crunchy: true, ...wk } };
      return null;
    }
    // Quick Play checks and saves
    el = t.closest('#qp-body .qp-chip');
    if (el && !el.closest('.qp-spstat')) {
      const txt = el.textContent.replace(/\s+/g, ' ').trim();
      const sv = /^(STR|DEX|CON|INT|WIS|CHA) ([+\-−]?\d+)/.exec(txt);
      const a = advFrom(el);
      if (sv && !el.classList.contains('qp-ab')) return { expr: '1d20' + sign(num(sv[2])).replace('−', '-'), opt: { test: true, kind: 'save', label: ABN[sv[1].toLowerCase()] + ' saving throw', rowAdv: a.adv } };
      const ck = /^([A-Za-z' ]+?) ([+\-−]?\d+)/.exec(txt);
      if (ck && el.closest('.qp-checkrow')) {
        const extra = el.querySelector('.qp-x'); const add = extra && /^\+(\d+d\d+)/.exec(extra.textContent.trim());
        const mn = el.querySelector('.qp-xm'); const min = mn ? num(mn.textContent) : 0;
        return { expr: '1d20' + sign(num(ck[2])).replace('−', '-') + (add ? '+' + add[1] : ''), opt: { test: true, kind: 'check', label: ck[1].trim() + ' check', rowAdv: a.adv, min, guidance: true } };
      }
      return null;
    }
    el = t.closest('#qp-body .qp-stat');
    if (el && /initiative/i.test(el.querySelector('.qp-sl')?.textContent || '') && t.closest('.qp-big')) return { expr: '1d20' + sign(num(el.querySelector('.qp-big').textContent)).replace('−', '-'), opt: { test: true, kind: 'check', label: 'Initiative', rowAdv: /advantage/i.test(el.textContent) ? 'adv' : null } };
    // phone layout: Character tab
    el = t.closest('#page-m-char .m-ab');
    if (el) {
      const k = el.querySelector('.m-k')?.textContent.trim().toLowerCase();
      if (t.closest('.m-sv')) return { expr: '1d20' + sign(num(el.querySelector('.m-sv').textContent)).replace('−', '-'), opt: { test: true, kind: 'save', label: (ABN[k] || k) + ' saving throw', rowAdv: advFrom($('save-val-' + k)?.closest('.save-row')).adv } };
      return { expr: '1d20' + sign(num(el.querySelector('.m-mod')?.textContent)).replace('−', '-'), opt: { test: true, kind: 'check', label: (ABN[k] || k) + ' check', guidance: true } };
    }
    el = t.closest('#page-m-char .m-sk');
    if (el) {
      const n = cleanName(el.querySelector('.m-skn'));
      const sk = (typeof SKILLS !== 'undefined' ? SKILLS : []).find(s => s.name === n);
      const src = sk ? $('skill-val-' + sk.key)?.closest('.skill-row') : null;
      return { expr: '1d20' + sign(num(el.querySelector('.m-skv')?.textContent)).replace('−', '-'), opt: Object.assign({ test: true, kind: 'check', label: n + ' check', rowAdv: advFrom(src).adv, guidance: true }, sk ? qpSkillExtras(sk.key) : {}) };
    }
    return null;
  }
  function qpSkillExtras(key) {
    // Reliable Talent: proficient skill checks count a d20 of 9 or lower as 10
    try {
      const rog = (getAllClasses() || []).find(e => String(e.class || '').toLowerCase() === 'rogue');
      const p = CC()?.skill_profs?.[key] || CC()?.skill_expert?.[key];
      if ((rog?.levels?.length || 0) >= 7 && p) return { min: 10 };
    } catch (e) {}
    return {};
  }
  const ROLL_SEL = '.dr-dice, .dr-satk, .dr-tag, .dr-cell, .dr-abcell, #hd-rows .dr-dice, #ms-conc-save-bonus, #sp-conc-save-bonus, #ms-sp-atk, #sp-atk, #page-m-spells .m-tile, #tool-profs-summary .skill-row .skill-name, #tool-profs-summary .skill-row .skill-val, .attack-stat, .qp-item b, #saves-block .save-row .save-name, #saves-block .save-row .save-val, #skills-block .skill-row .skill-name, #skills-block .skill-row .skill-val, #skills-block .skill-row .skill-ability, .ability-row .ability-mod, .ability-row .ability-label, #disp-init, #qs-init, :is(#m-top,#ui-band) .m-init, .attack-row .attack-stat, #qp-body td[data-label] .qp-num, #qp-body .qp-checkrow .qp-chip, #qp-body .qp-chip, #qp-body .qp-stat .qp-big, #page-m-char .m-ab, #page-m-char .m-sk';

  function onSheetClick(e) {
    if (window._previewMode) return;
    if (!S.on) { offHint(e.target); return; }
    const t = e.target; if (!(t instanceof Element)) return;
    if (t.closest('#dr-panel, #dr-fab, #dr-log, button, input, select, textarea, a, .prof-dot, .ability-stepper')) return;
    if (!t.closest(ROLL_SEL)) return;
    const R = resolve(t); if (!R || !R.expr) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const o = Object.assign({}, R.opt, { dmg: R.dmg || null });
    if (o.test) {
      let adv = e.shiftKey ? 'adv' : (e.ctrlKey || e.metaKey || e.altKey) ? 'dis' : null;
      if (!adv) adv = S.mode !== 'normal' ? S.mode : o.rowAdv || null;
      if (S.mode !== 'normal' && o.rowAdv && o.rowAdv !== S.mode) adv = null;     // one of each cancels out
      o.adv = adv;
    }
    roll(R.expr, o);
  }
  window.addEventListener('click', onSheetClick, true);

  // ── dice in text: wrap NdM (+K) so it can be clicked ─────────────────
  const SCAN_ROOTS = '#page-main.active, #page-m-play.active, #page-m-char.active, #page-quickplay.active, #page-spells.active, #page-features.active, #page-feats.active, #page-inventory.active, #page-companion.active, #page-summon.active, #page-wildshape.active, #page-titan.active, #page-forms.active, #spell-detail-body, #qp-body .qp-text, #qp-body .qp-sm, #qp-body .qp-upbox, #qp-body .qp-full, #qp-body .qp-itemtext, #m-detail-modal, .modal-overlay:not(.hidden) .modal-box, .item-detail-overlay:not(.hidden)';
  const SKIP = 'script, style, .mx-f, .mx-sub, .mx-own .attack-sub, textarea, input, select, option, button, .dr-dice, .dr-satk, [contenteditable]:not([contenteditable="false"]), svg, .modal-title, h1, h2, h3, .attack-stat, #qp-body td[data-label], label, .qp-chip, .qp-stat, .skill-row, .save-row, .ability-row, .dr-cell, .dr-abcell, .dr-tag, .sp-browser-name, .sp-name, .feat-card-name, .inv-row-name';
  function labelFor(node) {
    const el = node.parentElement;
    if (el?.closest('#spell-detail-modal')) return ($('spell-detail-title')?.textContent || '').trim();
    const it = el?.closest('.qp-item'); if (it) { const nm = it.querySelector('.qp-name'); return (nm?.querySelector('.qp-spell, .qp-feat')?.textContent || cleanName(nm) || '').trim(); }
    // a table cell: its column heading ("Sneak Attack" in a progression table)
    const td = el?.closest('td');
    if (td && !td.closest('#qp-body')) {
      const tbl = td.closest('table'), idx = [...td.parentElement.children].indexOf(td);
      const th = tbl?.querySelector('thead tr')?.children[idx] || tbl?.querySelector('tr')?.children[idx];
      if (th && th !== td) { const t = th.textContent.trim(); if (t && !/^\d+$/.test(t)) return t.slice(0, 60); }
    }
    // a row on the Spells / Features / Inventory pages: the nearest name above the text
    for (let a = el, i = 0; a && i < 8 && !a.classList?.contains('page'); a = a.parentElement, i++) {
      const nm = a.querySelector?.('.feat-pill-badge, .sp-name, .sp-browser-name, .feat-card-name, .inv-row-name, .resource-name, .attack-name');
      if (nm) return cleanName(nm).slice(0, 60) || nm.textContent.trim().slice(0, 60);
    }
    const box = el?.closest('.modal-box, .item-detail-overlay, #m-detail-modal');
    const h = box?.querySelector('.modal-title, h2, h3, [id$="-title"]');
    return h ? h.textContent.replace('✕', '').trim().slice(0, 60) : '';
  }
  function wrapIn(root) {
    if (!root || root.dataset.drBusy) return;
    try { markDiceTables(root); } catch (e) {}
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (!n.nodeValue || !/\dd\d|spell attack|[+\-−]\s?\d/i.test(n.nodeValue) || n.parentElement?.closest(SKIP)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    if (!nodes.length && !root.querySelector('.dr-dice:not([data-trail])')) return;
    root.dataset.drBusy = '1';
    nodes.forEach(n => {
      const s = n.nodeValue, label = labelFor(n);
      const re = TEXT_RE(); re.lastIndex = 0;
      const block = (n.parentElement?.closest('div, p, li, td, dd') || n.parentElement)?.textContent.trim() || '';
      const skillCtx = /^Skills?\b/i.test(block), saveCtx = /^(Saving Throws|Saves)\b/i.test(block);
      let m, last = 0, frag = null, made = false;
      while ((m = re.exec(s))) {
        frag = frag || document.createDocumentFragment();
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        const sp = document.createElement('span');
        if (m[5] || m[6] || m[11]) {
          const b = num(m[5] || m[6] || m[11]);
          sp.className = 'dr-tag'; sp.dataset.kind = 'atk'; sp.dataset.bonus = b; sp.title = `Roll the attack (1d20${sign(b)})`;
        } else if (m[7] || m[9]) {
          if ((m[7] && !skillCtx) || (m[9] && !saveCtx)) { frag.appendChild(document.createTextNode(m[0])); last = re.lastIndex; continue; }
          sp.className = 'dr-tag'; sp.dataset.kind = m[7] ? 'check' : 'save'; sp.dataset.name = m[7] || m[9]; sp.dataset.bonus = num(m[8] || m[10]);
          sp.title = 'Roll ' + (m[7] || m[9]);
        } else if (m[4]) {
          const b = spellAtkBonus();
          if (b == null) { frag.appendChild(document.createTextNode(m[0])); last = re.lastIndex; continue; }
          sp.className = 'dr-satk'; sp.dataset.bonus = b; sp.dataset.label = label; sp.title = `Roll the spell attack (1d20${sign(b)})`;
        } else {
          sp.className = 'dr-dice'; sp.dataset.expr = m[1] + 'd' + m[2] + (m[3] || '').replace(/\s/g, '').replace(/−/, '-');
          sp.dataset.label = label; sp.title = 'Roll ' + sp.dataset.expr;
        }
        sp.textContent = m[0]; frag.appendChild(sp); made = true; last = re.lastIndex;
      }
      if (!made) return;      // nothing rollable in it: leave the text alone, or the page would seem to change on every look
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
    // the sheet often shows a modifier as its own highlighted piece right after the dice
    root.querySelectorAll('.dr-dice:not([data-trail])').forEach(sp => {
      sp.dataset.trail = '1';
      if (/[+\-]\d+$/.test(sp.dataset.expr)) return;
      const tw2 = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let last = sp.lastChild; while (last && last.lastChild) last = last.lastChild;
      if (!last) return;
      tw2.currentNode = last;
      let txt = '';
      while (txt.length < 40 && tw2.nextNode()) { if (tw2.currentNode.parentElement?.closest('.dr-dice')) break; txt += tw2.currentNode.nodeValue; }
      const m = /^\s*([+\-\u2212])\s*(\d+)(?![\dd])(?!\s*d\d)/.exec(txt);
      if (m) { sp.dataset.expr += (m[1] === '+' ? '+' : '-') + m[2]; sp.title = 'Roll ' + sp.dataset.expr; return; }
      if (/^\s*(?:\+|plus)\s*your spellcasting ability modifier/i.test(txt)) {
        try { const ab = getPrimarySpellcasting()?.ability; if (ab) { const mod = abilityMod(getAbilities()[ab]); sp.dataset.expr += (mod >= 0 ? '+' : '-') + Math.abs(mod); sp.title = 'Roll ' + sp.dataset.expr; } } catch (e) {}
      }
    });
    delete root.dataset.drBusy;
  }
  // ── dice tables: "1d8 | Effect" with rows "1", "2-3"… ────────────────
  function _dtRange(s, die) {
    s = String(s || '').replace(/[\u2012-\u2015\u2212]/g, '-').replace(/\s+/g, '').replace(/\*/g, '');
    const big = v => (v === '00' || v === '000') && die >= 100 ? die : parseInt(v, 10);
    let m = /^(\d+)$/.exec(s); if (m) { const v = big(m[1]); return [v, v]; }
    m = /^(\d+)-(\d+)$/.exec(s); if (m) { const a = big(m[1]); let b = big(m[2]); if (b === 0 && die >= 100) b = die; return b >= a ? [a, b] : null; }
    m = /^(\d+)\+$/.exec(s); if (m) return [parseInt(m[1], 10), Infinity];
    return null;
  }
  function markDiceTables(root) {
    const tbls = root.matches && root.matches('table') ? [root] : [...root.querySelectorAll('table:not([data-drt])')];
    tbls.forEach(tb => {
      if (tb.dataset.drt) return; tb.dataset.drt = '0';
      const th = tb.querySelector('thead tr > th:first-child'); if (!th) return;
      const hm = /^\s*(\d*)\s*d\s*(\d+|%)\s*$/i.exec(th.textContent); if (!hm) return;
      const n = parseInt(hm[1] || '1', 10), die = hm[2] === '%' ? 100 : parseInt(hm[2], 10);
      const rows = [...tb.querySelectorAll('tbody tr')]; if (rows.length < 2) return;
      if (!rows.every(tr => tr.cells.length > 1 && _dtRange(tr.cells[0].textContent, die * n))) return;
      tb.dataset.drt = '1';
      const expr = n + 'd' + die;
      let sp = th.querySelector('.dr-dice');
      if (!sp) { sp = document.createElement('span'); sp.className = 'dr-dice'; sp.textContent = th.textContent.trim(); th.textContent = ''; th.appendChild(sp); }
      sp.dataset.expr = expr; sp.dataset.table = '1'; sp.dataset.trail = '1';
      sp.title = 'Roll ' + expr + ' on this table';
    });
  }
  // the table's name: a heading just above it, else the first words of the paragraph above ("Ominous Will."), else the feat / spell name
  function _dtName(tb, sp) {
    const wrap = tb.closest('.md-table-wrap') || tb;
    let n = wrap; for (let i = 0; n && !n.previousElementSibling && i < 3; i++) n = n.parentElement;   // each block can sit in its own box
    const prev = n && n.previousElementSibling;
    const h = prev && (prev.classList.contains('md-h') ? prev : prev.querySelector('.md-h'));
    if (h && h.textContent.trim() === prev.textContent.trim()) return h.textContent.trim().slice(0, 60);
    const txt = prev ? prev.textContent.trim() : '';
    const m = /^([^.:!?]{2,40})[.:]/.exec(txt);
    if (m && m[1].split(/\s+/).length <= 5) return m[1].trim();
    return labelFor({ parentElement: sp }) || 'Table';
  }
  function tableRoll(sp) {
    const tb = sp.closest('table'); if (!tb) return null;
    const die = (+sp.dataset.expr.split('d')[0] || 1) * (+sp.dataset.expr.split('d')[1] || 0);
    const rows = [...tb.querySelectorAll('tbody tr')].map(tr => ({ tr, r: _dtRange(tr.cells[0].textContent, die), text: [...tr.cells].slice(1).map(c => c.textContent.trim()).filter(Boolean).join(' \u2014 ') }));
    const name = _dtName(tb, sp);
    return { expr: sp.dataset.expr, opt: { kind: 'other', label: name + ' (' + sp.dataset.expr + ')', table: { rows, tb } } };
  }
  function tableResult(r, o) {
    const t = o.table; if (!t) return;
    const hit = t.rows.find(x => x.r && r.total >= x.r[0] && r.total <= x.r[1]);
    r.tableHit = hit ? hit.text : 'No row for ' + r.total + ' on this table';
    r.opt = Object.assign({}, r.opt || o, { note: '\u2192 ' + r.tableHit, table: null });
    const light = () => {
      if (r.pending) { setTimeout(light, 150); return; }
      t.tb.querySelectorAll('tr.dr-tblhit').forEach(x => x.classList.remove('dr-tblhit'));
      if (hit) { hit.tr.classList.add('dr-tblhit'); try { hit.tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    };
    light();
  }
  function spellPill() {
    const m = $('spell-detail-modal'), meta = $('spell-detail-meta'), body = $('spell-detail-body');
    if (!m || m.classList.contains('hidden') || !meta || !body || meta.querySelector('.dr-satk')) return;
    if (!/\b(ranged|melee) spell attack/i.test(body.textContent)) return;
    const b = spellAtkBonus(); if (b == null) return;
    const sp = document.createElement('span');
    sp.className = 'meta-pill dr-satk'; sp.dataset.bonus = b; sp.dataset.label = ($('spell-detail-title')?.textContent || 'Spell').trim();
    sp.title = 'Roll the spell attack'; sp.textContent = '\uD83C\uDFB2 Attack ' + sign(b);
    meta.appendChild(sp);
  }
  const SKN = 'Acrobatics|Animal Handling|Arcana|Athletics|Deception|History|Insight|Intimidation|Investigation|Medicine|Nature|Perception|Performance|Persuasion|Religion|Sleight of Hand|Stealth|Survival';
  const ABS_RE = 'Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|Str|Dex|Con|Int|Wis|Cha';
  // dice | spell attack | "Melee Attack Roll: +5" | "+5 to hit" | "Stealth +5" (Skills line) | "Dex +3" (Saves line)
  const TEXT_RE = () => new RegExp(`(\\d+)d(\\d+)((?:\\s*[+\\-−]\\s*\\d+(?![\\dd%]))?)|\\b(ranged|melee) spell attack\\b|\\b(?:Melee|Ranged)(?: Weapon| Spell)? Attack(?: Roll)?:\\s*([+\\-−]\\d+)|([+\\-−]\\d+) to hit\\b|\\b(${SKN}) ([+\\-−]\\d+)|\\b(${ABS_RE}) ([+\\-−]\\d+)\\b|\\bSpell Atk(?:ack)?:?\\s*([+\\-−]\\d+)`, 'gi');
  function decorate(root) {
    root.querySelectorAll('div, span, strong, b').forEach(lab => {
      if (lab.children.length || lab.classList.contains('attack-stat-label') || lab.closest(SKIP_DEC)) return;
      const t = lab.textContent.trim();
      if (/^(ATK|To Hit|DMG|Damage|Bonus Dmg)$/i.test(t)) {
        const cell = lab.parentElement; if (!cell || cell.children.length > 4) return;
        const kind = /^(ATK|To Hit)$/i.test(t) ? 'atk' : 'dmg';
        [...cell.children].forEach(v => {
          const vt = v.textContent.trim();
          if (v === lab || v.classList.contains('dr-cell') || vt.length > 40) return;
          if (kind === 'atk' ? !/^[+\-−]\d+/.test(vt) : !/\d+d\d+/.test(vt)) return;      // only real rolls: a bonus, or damage with dice
          v.classList.add('dr-cell'); v.dataset.kind = kind;
        });
      } else if (/^[+\-−]\d+$/.test(t) && /Spell Atk(?:ack)?:?\s*$/i.test(lab.previousSibling?.nodeValue || '')) {
        // "Spell Atk: <strong>+8</strong>" in a summon's header
        lab.classList.add('dr-tag'); lab.dataset.kind = 'atk'; lab.dataset.bonus = num(t); lab.title = 'Roll the spell attack';
      } else if (/^(STR|DEX|CON|INT|WIS|CHA)$/.test(t)) {
        const cell = lab.parentElement; if (!cell || cell.classList.contains('dr-abcell') || cell.children.length > 3) return;
        if (/^(STR|DEX|CON|INT|WIS|CHA)\s*\d+\s*[+\-−]\d+$/.test(cell.textContent.replace(/\s+/g, ' ').trim())) { cell.classList.add('dr-abcell'); cell.dataset.ab = t.toLowerCase(); }
      }
    });
  }
  // creature stat blocks live on these pages and in pop-ups
  const CREATURE = '#page-companion, #page-summon, #page-wildshape, #page-forms, #m-detail-modal, .item-detail-overlay';
  const CREATURE_IN = '.modal-box';
  const SKIP_DEC = '#spell-detail-modal, .attack-row, .ability-row, #page-dm, #dr-panel, #dr-log, .skill-row, .save-row';
  function creatureName(el, skip) {
    if (!el.closest(CREATURE + ', ' + CREATURE_IN) || el.closest('#spell-detail-modal')) return '';
    // a creature card (summons, familiars, wild shapes): its own name
    const card = el.closest('.crc');
    const cn = card && card.querySelector('.crc-name');
    if (cn) { const n = String(cn.innerText || cn.textContent || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || ''; if (n && n !== skip) return n.slice(0, 60); }
    if (el.closest('#page-companion')) { try { const d = getActiveCompanionDef(); if (d?.name) return d.name; } catch (e) {} }
    for (let a = el.parentElement, i = 0; a && i < 10 && !a.classList?.contains('page') && a !== document.body; a = a.parentElement, i++) {
      const lines = (a.innerText || '').split('\n').map(x => x.trim()).filter(Boolean), first = lines[0] || '';
      if (first !== skip && lines.length > 3 && /^[A-Z][A-Za-z' ,()\-]{1,38}$/.test(first) && !/^(Attacks?|Actions?|Traits?|Reactions?|Skills?|Saves?|Saving Throws|Bonus Actions?|STR|DEX|CON|INT|WIS|CHA|ATK|DMG|To Hit|Damage|Summoned Creatures|Familiar|Wild Shape|Known Forms)\b/i.test(first)) return first;
    }
    return '';
  }
  const withWho = (who, txt) => who ? who + ': ' + txt : txt;
  let scanT = null;
  function scanSoon() {
    if (!S.on || scanT) return;
    scanT = setTimeout(() => { scanT = null; if (!S.on) return; if (window.Dice3D && Dice3D.busy()) { scanSoon(); return; }      // not while dice are moving
      document.querySelectorAll(SCAN_ROOTS).forEach(r => { wrapIn(r); if (r.matches(CREATURE)) decorate(r); else r.querySelectorAll(CREATURE_IN).forEach(decorate); }); spellPill(); mo.takeRecords(); }, 120);      // what the scan itself changed is not a reason to scan again
  }
  const mo = new MutationObserver(muts => {
    if (!S.on) return;
    for (const m of muts) {
      const t = m.target;
      if (m.type === 'attributes' ? !t.matches('.page, .modal-overlay, .modal-box, #m-detail-modal, .item-detail-overlay') : !m.addedNodes.length) continue;      // a new page or window, or new content
      if (t instanceof Element && (t.closest('#dr-panel, #dr-log, #dr-fab, #dr-card, #toast, #sync-status'))) continue;
      scanSoon(); return;
    }
  });
  function unwrapAll() { document.querySelectorAll('.dr-dice, .dr-satk, .dr-tag').forEach(sp => sp.replaceWith(document.createTextNode(sp.textContent))); document.querySelectorAll('.dr-cell, .dr-abcell').forEach(e => e.classList.remove('dr-cell', 'dr-abcell')); }

  // ── the roller panel ─────────────────────────────────────────────────
  const DIE_PTS = { 4: '20,4 37,34 3,34', 6: '5,5 35,5 35,35 5,35', 8: '20,2 38,20 20,38 2,20', 10: '20,2 37,16 20,38 3,16', 12: '20,2 38,15 31,37 9,37 2,15', 20: '20,2 36,11 36,29 20,38 4,29 4,11', 100: '20,2 37,16 20,38 3,16' };
  const ICON = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2.5 20.5 7.4v9.2L12 21.5 3.5 16.6V7.4z"/><path d="M12 2.5 7.5 15h9z"/><path d="M3.5 7.4 7.5 15M20.5 7.4 16.5 15M7.5 15 12 21.5 16.5 15"/></svg>';
  const css = `
#dr-fab{position:fixed;right:18px;bottom:18px;z-index:9990;width:52px;height:52px;border-radius:50%;border:1px solid var(--accent);background:var(--panel,var(--bg2));color:var(--accent);display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}
#dr-fab:hover{background:var(--bg3)}
#dr-fab:focus-visible,#dr-panel :focus-visible,#dr-log :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
html.m-ui #dr-fab{bottom:calc(84px + env(safe-area-inset-bottom,0px));right:14px;width:50px;height:50px}
html.m-ui.m-modal-open #dr-fab{display:none}
#dr-panel{position:fixed;right:18px;bottom:80px;z-index:10050;width:360px;max-width:calc(100vw - 24px);max-height:calc(100vh - 110px);display:flex;flex-direction:column;background:var(--panel,var(--bg2));color:var(--text);border:1px solid var(--border);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.45);font-family:var(--font-ui);overflow:hidden}
#dr-panel[hidden],#dr-back[hidden],#dr-log[hidden]{display:none!important}
#dr-back{position:fixed;inset:0;z-index:10049;background:rgba(0,0,0,.45)}
html.m-ui #dr-panel{left:0;right:0;bottom:0;width:auto;max-width:none;max-height:88vh;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}
#dr-panel .dr-hd{flex:none;display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border)}
#dr-panel .dr-hd b{flex:1;font-size:max(14px,var(--fmin,0px));letter-spacing:calc(.5px*var(--track,1))}
#dr-panel button{font-family:var(--font-ui);cursor:pointer}
.dr-clr{height:30px;padding:0 10px;border-radius:15px;border:1px solid var(--border);background:none;color:var(--text2);font-size:max(11px,var(--fmin,0px));font-weight:600}
.dr-clr:hover{color:var(--red);border-color:var(--red)}
.dr-x{width:36px;height:36px;border-radius:50%;border:0;background:none;color:var(--text2);font-size:18px}
.dr-seg{display:inline-grid;grid-auto-flow:column;gap:2px;padding:2px;border-radius:9px;background:var(--bg3);border:1px solid var(--border)}
.dr-set .row .dr-maxbox{display:flex;align-items:center;gap:8px;letter-spacing:0;text-transform:none}.dr-maxbox .dr-seg{flex:1;grid-auto-columns:1fr}.dr-maxbox .dr-seg button{padding:0 6px;white-space:nowrap}#dr-max{-moz-appearance:textfield;appearance:textfield;flex:none}#dr-max::-webkit-inner-spin-button,#dr-max::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}#dr-max{width:72px;height:36px;box-sizing:border-box;padding:0 8px;border:1px solid var(--border);border-radius:9px;background:var(--bg3);color:var(--text);font:600 16px/1 var(--font-ui);text-align:center}#dr-max:focus{border-color:var(--accent);outline:none}
.dr-seg button{min-width:44px;height:30px;border:0;border-radius:7px;background:none;color:var(--text2);font-size:max(12px,var(--fmin,0px));font-weight:600}
.dr-seg button[aria-pressed="true"]{background:var(--accent);color:var(--bg,#000)}
.dr-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;display:flex;flex-direction:column;gap:10px}
.dr-res{border:1px solid var(--border);border-radius:12px;background:var(--bg3);padding:10px 12px}
.dr-res.crit-s{border-color:var(--accent)} .dr-res.crit-f{border-color:var(--red)}
.dr-lab{font-size:max(12px,var(--fmin,0px));color:var(--text2);overflow-wrap:anywhere}
.dr-tray{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0 4px;min-height:34px}
.dr-die{position:relative;width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;animation:drTumA .55s cubic-bezier(.2,.8,.2,1) both}
.dr-tray.b .dr-die{animation-name:drTumB}
.dr-die svg{position:absolute;inset:0}
.dr-die b{position:relative;font-size:max(12px,var(--fmin,0px));font-family:var(--font-label,var(--font-ui));color:var(--text)}
.dr-die.off{opacity:.38} .dr-die.off b{text-decoration:line-through}
.dr-die.dr-hi polygon{stroke:#34c759;stroke-width:2.4} .dr-die.dr-lo polygon{stroke:#ff4d4f;stroke-width:2.4}
.dr-die.dr-hi b{color:#34c759} .dr-die.dr-lo b{color:#ff4d4f}
.dr-hi{color:#34c759;font-weight:700} .dr-lo{color:#ff4d4f;font-weight:700}
@keyframes drTumA{from{transform:rotate(-200deg) scale(.4);opacity:0}to{transform:none;opacity:1}}
@keyframes drTumB{from{transform:rotate(200deg) scale(.4);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion: reduce){.dr-die{animation:none!important}}
.dr-tot{display:flex;align-items:baseline;gap:10px}
.dr-tot b{font-size:34px;line-height:1.1;font-family:var(--font-label,var(--font-ui))}
.dr-det{font-size:max(12px,var(--fmin,0px));color:var(--text3);overflow-wrap:anywhere}
.dr-crit{margin-top:6px;font-size:max(12px,var(--fmin,0px));font-weight:700;letter-spacing:calc(.4px*var(--track,1));padding:4px 8px;border-radius:7px;display:inline-block}
.dr-crit.s{background:color-mix(in srgb,var(--accent) 22%,transparent);color:var(--accent)} .dr-crit.f{background:color-mix(in srgb,var(--red) 22%,transparent);color:var(--red)}
.dr-note{font-size:max(11px,var(--fmin,0px));color:var(--gold);margin-top:4px}
#dr-hot{position:fixed;inset:0;z-index:10053;pointer-events:none}#dr-hot button{position:absolute;pointer-events:auto;border:2px solid var(--accent);border-radius:50%;background:none;cursor:pointer;padding:0;box-shadow:0 0 0 2px rgba(0,0,0,.45),0 0 14px var(--accent)}#dr-hot button.top{border-style:dashed;border-color:var(--text2);box-shadow:0 0 0 2px rgba(0,0,0,.45);animation:none!important}#dr-hot button:hover{background:rgba(255,255,255,.14)}#dr-hot button:focus-visible{outline:3px solid var(--text);outline-offset:2px}
@media (prefers-reduced-motion:no-preference){#dr-hot button{animation:drRing 1.5s ease-in-out infinite}}@keyframes drRing{50%{box-shadow:0 0 0 2px rgba(0,0,0,.45),0 0 4px var(--accent)}}
.dr-rr{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:8px}.dr-rr button{min-height:36px;border-radius:18px;border:1px solid var(--border);background:var(--bg2);color:var(--text);font-size:max(12px,var(--fmin,0px));font-weight:600;padding:4px 14px;cursor:pointer}.dr-rr button[aria-pressed=true]{border-color:var(--accent);background:var(--accent-bg);color:var(--accent)}.dr-rr i{font-style:normal;font-weight:400;color:var(--text2)}.dr-rrt{font-size:max(13px,var(--fmin,0px));font-weight:600;color:var(--accent);margin-top:8px}.dr-die.rr{cursor:pointer;border-radius:50%;box-shadow:0 0 0 2px var(--accent)}
.dr-note.dr-sp{font-size:max(13px,var(--fmin,0px));line-height:1.45;color:var(--text);margin-top:8px}.dr-note.dr-sp.hot{padding:6px 8px;border-left:2px solid var(--accent);background:var(--bg3, rgba(127,127,127,.08));border-radius:4px}
.dr-note.dr-tblres{font-size:max(13px,var(--fmin,0px));color:var(--text);line-height:1.45;margin-top:8px;padding:6px 8px;border-left:2px solid var(--accent);background:var(--bg3, rgba(127,127,127,.08));border-radius:4px;text-align:left;max-width:320px}
tr.dr-tblhit > td{background:color-mix(in srgb, var(--accent) 18%, transparent);transition:background .3s}
table[data-drt="1"] thead th:first-child .dr-dice{cursor:pointer}
.dr-fol{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.dr-fol button{flex:1 1 40%;min-height:36px;border-radius:9px;border:1px solid var(--border);background:var(--bg2);color:var(--text);font-size:max(12px,var(--fmin,0px));font-weight:600;padding:4px 8px}
.dr-fol button.hot{border-color:var(--accent);color:var(--accent)}
.dr-fol .done{flex:1 1 40%;min-height:36px;border-radius:9px;border:1px dashed var(--border);color:var(--text3);font-size:max(12px,var(--fmin,0px));display:flex;align-items:center;justify-content:center}
.dr-quick{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.dr-quick button{height:40px;border-radius:9px;border:1px solid var(--border);background:var(--bg3);color:var(--text);font-size:max(12px,var(--fmin,0px));font-weight:600}
.dr-row{display:flex;gap:6px;align-items:center}
.dr-row input{flex:1;min-width:0;height:38px;border-radius:9px;border:1px solid var(--border);background:var(--bg3);color:var(--text);padding:0 10px;font-size:max(14px,var(--fmin,0px));font-family:var(--font-ui)}
.dr-row .dr-go{height:38px;padding:0 14px;border-radius:9px;border:1px solid var(--accent);background:var(--accent);color:var(--bg,#000);font-weight:700;font-size:max(13px,var(--fmin,0px))}
.dr-step{display:inline-flex;align-items:center;gap:2px;font-size:max(12px,var(--fmin,0px));color:var(--text2)}
.dr-step button{width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:var(--text);font-size:max(14px,var(--fmin,0px))}
.dr-err{font-size:max(12px,var(--fmin,0px));color:var(--red);white-space:pre-line}
.dr-help{font-size:max(12px,var(--fmin,0px));color:var(--text2);white-space:pre-line;line-height:1.5}
.dr-hist{display:flex;flex-direction:column;gap:3px}
.dr-hist button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:0;border-radius:8px;background:none;color:var(--text);padding:6px 6px;font-size:max(12px,var(--fmin,0px))}
.dr-hist button:hover{background:var(--bg3)}
.dr-hist .l{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .dr-hist .l small{color:var(--text3)}
.dr-hist .t{font-weight:700;font-size:max(14px,var(--fmin,0px));min-width:28px;text-align:right}
.dr-hist .t.s{color:var(--accent)} .dr-hist .t.f{color:var(--red)}
.dr-h{font-size:max(10px,var(--fmin,0px));letter-spacing:calc(1.2px*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3)}
.dr-tray3d{position:relative;height:190px;margin:8px 0 4px;border-radius:10px;background:radial-gradient(ellipse at 50% 38%,color-mix(in srgb,var(--bg2) 80%,#000),color-mix(in srgb,var(--bg) 65%,#000) 78%);box-shadow:inset 0 6px 16px rgba(0,0,0,.6),inset 0 0 0 1px rgba(0,0,0,.45)}
.dr-set{border:1px solid var(--border);border-radius:10px;padding:0 10px}
.dr-set summary{cursor:pointer;padding:8px 0;font-size:max(12px,var(--fmin,0px));color:var(--text2);font-weight:600;list-style:none}
.dr-set summary::-webkit-details-marker{display:none}
.dr-set summary::after{content:' ▾';color:var(--text3)}
.dr-set[open] summary::after{content:' ▴'}
.dr-set .row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 0 10px}
.dr-set .row>span{flex:1 1 100%;font-size:max(10px,var(--fmin,0px));letter-spacing:calc(1px*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3)}
.dr-sets{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px;margin:8px 0 10px}
.dr-setb{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border-radius:10px;border:1px solid transparent;background:none;color:var(--text2);font-size:max(12px,var(--fmin,0px));cursor:pointer}
.dr-setb:hover{background:var(--bg3)}.dr-setb img{width:52px;height:52px}.dr-setb i{width:34px;height:34px;margin:9px;border-radius:50%}
.dr-setb[aria-pressed="true"]{border-color:var(--accent);background:var(--bg3);color:var(--text)}
.dr-sw{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px 0 6px;border-radius:15px;border:1px solid var(--border);background:none;color:var(--text2);font-size:max(12px,var(--fmin,0px))}
.dr-sw i{width:16px;height:16px;border-radius:50%;border:1px solid rgba(255,255,255,.25)}
.dr-sw[aria-pressed="true"]{border-color:var(--accent);color:var(--accent)}
#dr-card{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:10052;width:max-content;min-width:min(300px,calc(100vw - 24px));max-width:calc(100vw - 24px);background:var(--panel,var(--bg2));color:var(--text);border:1px solid var(--border);border-radius:14px;padding:12px 16px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5);font-family:var(--font-ui);cursor:pointer}
#dr-card[hidden]{display:none!important}
#dr-fab[hidden]{display:none!important}
#dr-ask{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:10053;width:max-content;max-width:min(360px,calc(100vw - 24px));background:var(--panel,var(--bg2));color:var(--text);border:1px solid var(--accent);border-radius:14px;padding:12px 16px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5);font-family:var(--font-ui);font-size:max(13px,var(--fmin,0px));line-height:1.4}
#dr-ask[hidden]{display:none!important}
#dr-ask .s{font-size:max(11px,var(--fmin,0px));color:var(--text3);margin-top:3px}
#dr-ask .b{display:flex;justify-content:center;gap:8px;margin-top:10px}
#dr-ask button{min-height:34px;padding:0 14px;border-radius:17px;border:1px solid var(--border);background:none;color:var(--text2);font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));cursor:pointer}
#dr-ask button.y{border-color:var(--accent);color:var(--accent);font-weight:600}
#dr-card.crit-s{border-color:var(--accent)} #dr-card.crit-f{border-color:var(--red)}
#dr-card .l{font-size:max(13px,var(--fmin,0px));color:var(--text2)} #dr-card .t{font-size:40px;font-weight:700;line-height:1.1;font-family:var(--font-label,var(--font-ui))} #dr-card .d{font-size:max(12px,var(--fmin,0px));color:var(--text3);overflow-wrap:anywhere}
#dr-card.wait .dr-fol,#dr-card.wait .dr-rr,#dr-card.wait .dr-rrt,#dr-card.wait .d,#dr-card.wait .dr-crit,#dr-card.wait .dr-note{opacity:.35;pointer-events:none}
#dr-card .x{font-size:max(11px,var(--fmin,0px));color:var(--text3);margin-top:6px}
#dr-card .dr-fol{justify-content:center}
.dr-ft{flex:none;display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:1px solid var(--border);font-size:max(11px,var(--fmin,0px));color:var(--text3)}
.dr-ft span{flex:1}
.dr-ft button{border:1px solid var(--border);background:none;color:var(--text2);border-radius:14px;padding:4px 10px;font-size:max(11px,var(--fmin,0px))}
body:not(.dr-off) .dr-dice,body:not(.dr-off) .dr-satk,body:not(.dr-off) .dr-tag{color:var(--accent);border-bottom:1px dotted currentColor;cursor:pointer}
body:not(.dr-off) .dr-dice:hover,body:not(.dr-off) .dr-satk:hover,body:not(.dr-off) .dr-tag:hover{background:color-mix(in srgb,var(--accent) 15%,transparent)}
body.dr-on #saves-block .save-name,body.dr-on #saves-block .save-val,body.dr-on #skills-block .skill-name,body.dr-on #skills-block .skill-val,body.dr-on .ability-row .ability-mod,body.dr-on #disp-init,body.dr-on #qs-init,body.dr-on :is(#m-top,#ui-band) .m-init,body.dr-on .attack-row .attack-stat,body.dr-on #qp-body td[data-label] .qp-num,body.dr-on #qp-body .qp-checkrow .qp-chip,body.dr-on #qp-body .qp-chips .qp-chip,body.dr-on #qp-body .qp-sm b,body.dr-on #page-m-char .m-ab,body.dr-on #page-m-char .m-sk{cursor:pointer!important}
body.dr-on #saves-block .save-row:hover .save-val,body.dr-on #skills-block .skill-row:hover .skill-val,body.dr-on .ability-row:hover .ability-mod,body.dr-on #disp-init:hover,body.dr-on #qs-init:hover,body.dr-on .attack-row .attack-stat:hover,body.dr-on #qp-body td[data-label] .qp-num:hover{color:var(--accent)!important}
body.dr-on #saves-block .save-row:hover .save-val,body.dr-on #skills-block .skill-row:hover .skill-val,body.dr-on .ability-row:hover .ability-mod,body.dr-on #disp-init:hover,body.dr-on #qs-init:hover,body.dr-on .attack-row .attack-stat:hover,body.dr-on #qp-body td[data-label] .qp-num:hover,body.dr-on .dr-cell:hover,body.dr-on .dr-abcell:hover,body.dr-on #ms-conc-save-bonus:hover,body.dr-on #sp-conc-save-bonus:hover,body.dr-on #ms-sp-atk:hover,body.dr-on #sp-atk:hover,body.dr-on #tool-profs-summary .skill-row:hover .skill-val{text-decoration:underline dotted;text-underline-offset:3px}
body.dr-on .dr-cell,body.dr-on .dr-abcell,body.dr-on #ms-conc-save-bonus,body.dr-on #sp-conc-save-bonus,body.dr-on #ms-sp-atk,body.dr-on #sp-atk,body.dr-on #page-m-spells .m-tile,body.dr-on #tool-profs-summary .skill-name,body.dr-on #tool-profs-summary .skill-val{cursor:pointer!important}
body.preview-readonly #dr-fab,body.preview-readonly #dr-panel{display:none!important}
/* DM log */
#dr-log{position:fixed;right:12px;top:12px;bottom:12px;width:360px;z-index:9980;display:flex;flex-direction:column;background:var(--panel,var(--bg2));color:var(--text);border:1px solid var(--border);border-radius:14px;box-shadow:0 10px 32px rgba(0,0,0,.4);font-family:var(--font-ui);overflow:hidden}
body.dr-dock #page-dm>div{padding-right:384px!important;max-width:none!important}
body.dr-dock #dr-fab{right:392px}
body.dr-dock #dr-panel{right:392px}
html.m-ui body.dr-logopen #dr-fab{display:none}
html.m-ui #dr-log{left:0;right:0;top:0;bottom:0;width:auto;border-radius:0;z-index:10040;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
#dr-log .lh{flex:none;padding:10px 12px;border-bottom:1px solid var(--border);display:flex;flex-direction:column;gap:8px}
#dr-log .lh1{display:flex;align-items:center;gap:8px}
#dr-log .lh1 b{flex:1;font-size:max(14px,var(--fmin,0px));white-space:nowrap}
#dr-log select{height:32px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:var(--text);font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));padding:0 8px;min-width:0;flex:1}
#dr-log .pill{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:13px;border:1px solid var(--border);font-size:max(11px,var(--fmin,0px));font-weight:600;color:var(--text2);white-space:nowrap}
#dr-log .pill i{width:7px;height:7px;border-radius:50%;background:var(--text3)}
#dr-log .pill.live{border-color:var(--accent);color:var(--accent)} #dr-log .pill.live i{background:var(--accent);animation:drPulse 1.4s infinite}
#dr-log .pill.warn{border-color:var(--gold);color:var(--gold)} #dr-log .pill.warn i{background:var(--gold)}
@keyframes drPulse{50%{opacity:.3}}
#dr-log .flt{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;padding:2px;border-radius:9px;background:var(--bg3);border:1px solid var(--border)}
#dr-log .flt button{height:28px;border:0;border-radius:7px;background:none;color:var(--text2);font-size:max(11px,var(--fmin,0px));font-weight:600;cursor:pointer;font-family:var(--font-ui)}
#dr-log .flt button[aria-pressed="true"]{background:var(--accent);color:var(--bg,#000)}
#dr-log .lb{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px;display:flex;flex-direction:column;gap:5px}
#dr-log .e{display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:10px;background:var(--bg3);border:1px solid var(--border)}
#dr-log .e.s{border-color:var(--accent)} #dr-log .e.f{border-color:var(--red)}
#dr-log .e.new{animation:drNew 1.6s ease-out}
@keyframes drNew{from{background:color-mix(in srgb,var(--accent) 25%,var(--bg3))}}
#dr-log .av{flex:none;width:30px;height:30px;border-radius:50%;border:1px solid var(--border);background:var(--bg2) center/cover;display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--accent);font-size:max(13px,var(--fmin,0px))}
#dr-log .av.dm{color:var(--gold)}
#dr-log .tx{flex:1;min-width:0;display:flex;flex-direction:column}
#dr-log .tx b{font-size:max(13px,var(--fmin,0px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis} #dr-log .tx b span{font-weight:400;color:var(--text2)}
#dr-log .tx small{font-size:max(11px,var(--fmin,0px));color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dr-log .tot{flex:none;min-width:30px;text-align:right;font-size:18px;font-weight:700;font-family:var(--font-label,var(--font-ui))}
#dr-log .e.s .tot{color:var(--accent)} #dr-log .e.f .tot{color:var(--red)}
#dr-log .nb{flex:none;font-size:max(9px,var(--fmin,0px));font-weight:700;padding:2px 5px;border-radius:5px}
#dr-log .e.s .nb{background:color-mix(in srgb,var(--accent) 22%,transparent);color:var(--accent)} #dr-log .e.f .nb{background:color-mix(in srgb,var(--red) 22%,transparent);color:var(--red)}
#dr-log .day{font-size:max(10px,var(--fmin,0px));letter-spacing:calc(1px*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3);padding:6px 4px 2px}
#dr-log .msg{font-size:max(12px,var(--fmin,0px));color:var(--text2);padding:10px;text-align:center;line-height:1.45}
#dr-log .warnbox{margin:8px 8px 0;padding:8px 10px;border-radius:9px;border:1px solid var(--gold);font-size:max(11px,var(--fmin,0px));color:var(--text2);line-height:1.45}
#dr-log .lf{flex:none;display:flex;gap:6px;padding:8px;border-top:1px solid var(--border)}
#dr-log .lf button,#dr-log .lh1 button{height:30px;padding:0 10px;border-radius:15px;border:1px solid var(--border);background:none;color:var(--text2);font-size:max(11px,var(--fmin,0px));font-weight:600;cursor:pointer;font-family:var(--font-ui)}
#dr-log .lf button.danger{color:var(--red)}
.dr-ks-last{font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));color:var(--text3);margin-top:3px}
.dr-ks-last b{color:var(--text2);font-weight:600} .dr-ks-last .s{color:var(--accent)} .dr-ks-last .f{color:var(--red)}
#dm-tab-rolls[aria-pressed="true"]{color:var(--accent)!important;border-bottom-color:var(--accent)!important}
`;
  function ensureUi() {
    if ($('dr-panel')) return;
    const st = document.createElement('style'); st.id = 'dr-css'; st.textContent = css; document.head.appendChild(st);
    const fab = document.createElement('button');
    fab.id = 'dr-fab'; fab.type = 'button'; fab.title = 'Dice roller'; fab.setAttribute('aria-label', 'Dice roller'); fab.innerHTML = ICON;
    fab.onclick = () => ($('dr-panel') && !$('dr-panel').hidden ? close() : open());
    const back = document.createElement('div'); back.id = 'dr-back'; back.hidden = true; back.onclick = () => close();
    const p = document.createElement('section');
    p.id = 'dr-panel'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Dice roller');
    const card = document.createElement('div'); card.id = 'dr-card'; card.hidden = true; card.setAttribute('role', 'status'); card.setAttribute('aria-live', 'polite');
    card.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.fol) { followUp(b.dataset.fol); return; } if (b && b.dataset.rr) { rrPick(b.dataset.rr); return; } if (b && b.dataset.act === 'openroller') { hideCard(); open(); return; } hideCard(); if (window.Dice3D) Dice3D.clear(); });
    document.body.append(fab, back, p, card);
    p.addEventListener('click', panelClick);
    // Escape closes the roller (or dismisses the result card) wherever the focus is
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (askOpen()) { hideAsk(); return; }
      if (S.open) { close(); fab.focus(); } else if (!card.hidden) { hideCard(); if (window.Dice3D) Dice3D.fade(); }
    });
    p.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.die) { e.preventDefault(); rrTap([+e.target.dataset.die]); return; }
      if (e.key === 'Enter' && e.target.id === 'dr-expr') { e.preventDefault(); typed(e.target.value); }
    });
    p.addEventListener('input', e => { if (e.target.id === 'dr-expr') S.typed = e.target.value; });
    p.addEventListener('change', e => { if (e.target.id !== 'dr-max') return; const was = Dice3D.own; Dice3D.setOwn(Number(e.target.value) > 0 ? e.target.value : was); renderInPlace(); });
    p.addEventListener('keydown', e => { if (e.target.id === 'dr-max' && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); e.target.blur(); } });
  }
  function open() { ensureUi(); S.open = true; render(); $('dr-panel').hidden = false; $('dr-back').hidden = !phone(); }
  function close() { S.open = false; const p = $('dr-panel'); if (p) p.hidden = true; const b = $('dr-back'); if (b) b.hidden = true; if (is3d() && S.where === 'panel') Dice3D.clear(); }
  // the tray the 3D dice roll in: one element, moved into each fresh render of the panel
  let trayEl = null;
  const tray = () => { if (!trayEl) { trayEl = document.createElement('div'); trayEl.className = 'dr-tray3d'; trayEl.setAttribute('aria-hidden', 'true'); } return trayEl; };
  let cardT = 0, diceT = 0;
  function hideCard() { const c = $('dr-card'); if (c) c.hidden = true; clearTimeout(cardT); hotClear(); }
  function showCard(r) {
    const c = $('dr-card'); if (!c) return;
    const critTxt = critText(r), fol = follow(r).filter(f => !f.done).map(f => `<button type="button" data-fol="${f.k}" class="${f.hot ? 'hot' : ''}">${esc(f.t)}</button>`).join('');
    c.className = r.crit === 'success' ? 'crit-s' : r.crit === 'fail' ? 'crit-f' : '';
    c.innerHTML = `<div class="l">${esc(r.label)}${r.adv ? ' \u00b7 ' + (r.adv === 'adv' ? 'Advantage' : 'Disadvantage') : ''}</div><div class="t">${r.total}</div><div class="d">${esc(r.expr)} \u00b7 ${fmtDetail(r, true)}</div>
      ${r.tableHit ? `<div class="dr-note dr-tblres">${esc('\u2192 ' + r.tableHit)}</div>` : ''}${r.elvenNote ? `<div class="dr-note">${esc(r.elvenNote)}</div>` : ''}${r.spNote ? `<div class="dr-note dr-sp${r.spHot ? ' hot' : ''}">${esc(r.spNote)}</div>` : ''}
      ${critTxt ? `<div class="dr-crit ${r.crit === 'success' ? 's' : 'f'}" style="margin-top:6px">${critTxt}</div>` : ''}${unthrown(r) ? `<div class="d">${unthrown(r)} more dice not thrown — all are in the total</div>` : ''}${rrHtml(r)}${fol ? `<div class="dr-fol">${fol}</div>` : ''}
      <div class="x">Tap to dismiss \u00b7 <button type="button" data-act="openroller" style="border:0;background:none;color:var(--accent);font:inherit;cursor:pointer;padding:0">Open the roller</button></div>`;
    c.hidden = false; clearTimeout(cardT);
    cardT = setTimeout(() => { hideCard(); if (is3d() && S.where === 'sheet') Dice3D.fade(); }, armed(r) ? 20000 : r.leap || slotRolls(r).length ? 12000 : rrSrcs(r).length ? 6500 : 4000);
  }
  // how many dice were left off the table (the number shown depends on the device; d% counts as two)
  function unthrown(r) { return is3d() && r.left3d || 0; }
  function critText(r) {
    return r.crit === 'success' ? (r.kind === 'attack' ? (r.natural === 20 ? 'Natural 20 \u2014 critical hit!' : `Natural ${r.natural} \u2014 critical hit (crit on ${r.critMin}\u201320)`) : 'Natural 20 \u2014 critical success!')
      : r.crit === 'fail' ? (r.kind === 'attack' ? 'Natural 1 \u2014 critical miss' : 'Natural 1 \u2014 critical failure') : '';
  }

  const HELP = 'Type a roll and press Enter:\n8d6 · 1d8+3 · 2d20kh1+5 (advantage) · 2d20kl1 (disadvantage)\n4d6dl1 (drop lowest) · d% · 1d8+2d6+4\n2d6! (exploding: a 6 rolls another) · 2d6!3 (3 extra dice at most)\n\nOn the sheet: click a skill, save, ability, Initiative, To Hit or Damage value, or any dice in spell and feature text.\nShift-click rolls with Advantage, Ctrl-click with Disadvantage.\nA natural 20 is a critical success and a natural 1 a critical failure on every d20 roll.';

  function render() {
    const p = $('dr-panel'); if (!p || !S.open) return;
    const r = S.last;
    const shareTo = sharer();
    const seg = (k, t) => `<button type="button" data-mode="${k}" aria-pressed="${S.mode === k}">${t}</button>`;
    let res = '';
    if (r) {
      const MAXD = 24, shown = r.dice.slice(0, MAXD);
      const ar = armed(r); if (ar) keyDice(r);
      const tray = shown.map(d => `<span ${ar && ar.can(d) ? `role="button" tabindex="0" data-die="${d.key}" aria-label="Reroll the d${d.die} showing ${d.v}"` : ''} class="dr-die ${ar && ar.can(d) ? 'rr' : ''} ${d.kept ? '' : 'off'} ${hiLo(d) ? 'dr-' + hiLo(d) : ''}" title="d${d.die === 100 ? '%' : d.die}${d.kept ? '' : ' (not counted)'}" style="animation-delay:${reduced() ? 0 : Math.min(i0(d, r) * 22, 300)}ms"><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><polygon points="${DIE_PTS[d.die] || DIE_PTS[6]}" fill="var(--bg2)" stroke="var(--text3)" stroke-width="1.6" stroke-linejoin="round"/></svg><b>${d.v}</b></span>`).join('');
      const more = r.dice.length > MAXD ? `<span class="dr-det" style="align-self:center">+${r.dice.length - MAXD} more</span>` : '';
      const critTxt = r.pending ? '' : critText(r);
      const in3d = is3d() && S.where === 'panel';
      const fol = r.pending ? '' : follow(r).map(f => f.done ? `<span class="done">${esc(f.t)}</span>` : `<button type="button" data-fol="${f.k}" class="${f.hot ? 'hot' : ''}">${esc(f.t)}</button>`).join('');
      res = `<div class="dr-res ${r.crit === 'success' ? 'crit-s' : r.crit === 'fail' ? 'crit-f' : ''}" aria-live="polite">
        <div class="dr-lab">${esc(r.label)}${r.adv ? ` · <b>${r.adv === 'adv' ? 'Advantage' : 'Disadvantage'}</b>` : ''}</div>
        ${in3d ? `<div class="dr-tray3d-slot"></div>${unthrown(r) ? `<div class="dr-det">${unthrown(r)} more dice not thrown \u2014 all are in the total</div>` : ''}` : `<div class="dr-tray ${S.anim}">${tray}${more}</div>${unthrown(r) ? `<div class="dr-det">${unthrown(r)} more dice not thrown \u2014 all are in the total</div>` : ''}`}
        <div class="dr-tot"><b>${r.pending ? '\u2026' : r.total}</b><span class="dr-det">${r.pending ? 'Rolling\u2026' : esc(r.expr) + ' \u00b7 ' + fmtDetail(r, true)}</span></div>
        ${critTxt ? `<div class="dr-crit ${r.crit === 'success' ? 's' : 'f'}">${critTxt}</div>` : ''}
        ${!r.pending && r.elvenNote ? `<div class="dr-note">${esc(r.elvenNote)}</div>` : ''}
        ${!r.pending && r.spNote ? `<div class="dr-note dr-sp${r.spHot ? ' hot' : ''}">${esc(r.spNote)}</div>` : ''}
        ${!r.pending && r.minned ? `<div class="dr-note">Reliable Talent: the d20 (${r.natural}) counts as ${r.min}.</div>` : ''}
        ${r.opt?.note && !(r.tableHit && r.pending) ? `<div class="dr-note${r.tableHit ? ' dr-tblres' : ''}">${esc(r.opt.note)}</div>` : ''}
        ${r.pending ? '' : rrHtml(r)}
        ${fol ? `<div class="dr-fol">${fol}</div>` : ''}
      </div>`;
    } else res = `<div class="dr-help">${esc(HELP)}</div>`;
    const hist = history().slice(0, 10).map((h, i) => `<button type="button" data-hist="${i}" title="Roll again"><span class="l">${esc(h.label)} <small>${esc(h.expr)}</small></span><span class="t ${h.crit === 'success' ? 's' : h.crit === 'fail' ? 'f' : ''}">${h.total}</span></button>`).join('');
    const dmLog = onDmPage() ? `<button type="button" data-act="log">Party roll log</button>` : '';
    p.innerHTML = `
      <div class="dr-hd"><b>Dice</b><span class="dr-h" style="letter-spacing:calc(.6px*var(--track,1))">d20</span><span class="dr-seg" role="group" aria-label="Advantage on d20 rolls">${seg('normal', 'Normal')}${seg('adv', 'Adv')}${seg('dis', 'Dis')}</span>${r || hist ? `<button type="button" class="dr-clr" data-act="clear" title="Clear the result and your recent rolls on this device">Clear</button>` : ''}<button type="button" class="dr-x" data-act="close" aria-label="Close">✕</button></div>
      <div class="dr-body">
        ${res}
        ${S.err ? `<div class="dr-err">${esc(S.err)}</div>` : ''}
        <div class="dr-row"><span class="dr-step" aria-label="Number of dice"><button type="button" data-act="cnt-" aria-label="Fewer dice">−</button><b style="min-width:22px;text-align:center" aria-live="polite">${S.count}</b><button type="button" data-act="cnt+" aria-label="More dice">+</button></span><span class="dr-h" style="flex:1">${S.count > 1 ? 'dice per tap' : 'die per tap'}</span></div>
        <div class="dr-quick">${[4, 6, 8, 10, 12, 20, 100].map(d => `<button type="button" data-q="${d}" aria-label="Roll ${S.count}d${d === 100 ? '%' : d}">d${d === 100 ? '%' : d}</button>`).join('')}</div>
        <div class="dr-row"><input id="dr-expr" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="8d6, 1d20+5 or /help" value="${esc(S.typed || '')}" aria-label="Type a roll"><button type="button" class="dr-go" data-act="go">Roll</button></div>
        ${hist ? `<div><div class="dr-h" style="margin-bottom:4px">Recent · tap to roll again</div><div class="dr-hist">${hist}</div></div>` : ''}
        ${settingsHtml()}
      </div>
      <div class="dr-ft"><span>${shareTo ? 'Rolls stay on this device' : (window._previewMode ? 'Preview — not shared' : 'Not shared')}</span>${dmLog}<button type="button" data-act="off" title="${(typeof currentChar !== 'undefined' && currentChar) ? 'Turn the dice roller off for this sheet' : 'Turn the dice roller off on this device'}">Turn off</button></div>`;
    placeTray();
    const det = p.querySelector('.dr-set'); if (det) det.addEventListener('toggle', () => { S.setOpen = det.open; const g = det.open && det.querySelector('.dr-sets'); if (g && !g.querySelector('img')) g.innerHTML = setsHtml(); });
  }
  function i0(d, r) { return r.dice.indexOf(d); }
  // the dice sets, each shown as it really looks (drawn when the settings are first opened)
  const setsHtml = () => Object.entries(window.DiceGL ? DiceGL.sets : {}).map(([k, d]) => { const pic = S.setOpen ? Dice3D.thumb(k) : '';
    return `<button type="button" class="dr-setb" data-set="colour" data-v="${k}" aria-pressed="${S.colour === k}">${pic ? `<img src="${pic}" alt="">` : `<i style="background:${d.a || 'var(--accent)'}"></i>`}<span>${d.name}</span></button>`; }).join('');
  // redraw without losing the place in the settings
  function renderInPlace() { const el = () => { let n = $('dr-panel')?.querySelector('.dr-set'); while (n && !(n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY))) n = n.parentElement; return n; }; const a = el(), y = a ? a.scrollTop : 0; render(); const b = el(); if (b) b.scrollTop = y; }
  // how many dice are shown at once: worked out for this device, or the player's own number (on this device only)
  function maxHtml() {
    if (!window.Dice3D) return ''; const own = Dice3D.own, auto = Dice3D.auto;
    return `<div class="row"><span>Most dice shown</span><span class="dr-maxbox"><span class="dr-seg" role="group" aria-label="Most dice shown at once"><button type="button" data-max="auto" aria-pressed="${!own}">Auto</button><button type="button" data-max="own" aria-pressed="${!!own}">My number</button></span>${own ? `<input id="dr-max" type="number" inputmode="numeric" min="1" max="${Dice3D.ownTop}" value="${own}" aria-label="My number of dice, 1 to ${Dice3D.ownTop}">` : ''}</span></div>
      <div class="dr-det" style="margin:2px 0 8px">${own ? `Your number, on this device only (1 to ${Dice3D.ownTop}). Auto would be ${auto}.${own > auto ? ' Big throws may be small, slow to start or jerky.' : ''}` : `Auto picks ${auto} for this device.`} Any more still count in the total.</div>`;
  }
  function settingsHtml() {
    const segB = (k, v, t) => `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${t}</button>`;
    const sw = (v, t, c) => `<button type="button" class="dr-sw" data-set="colour" data-v="${v}" aria-pressed="${S.colour === v}"><i style="background:${c}"></i>${t}</button>`;
    return `<details class="dr-set" ${S.setOpen ? 'open' : ''}><summary>Dice settings</summary>
      <div class="row"><span>Dice</span><span class="dr-seg" role="group" aria-label="Dice style">${segB('style', 'flat', 'Flat')}${segB('style', '3d', '3D')}</span></div>
      ${S.style === '3d' ? `<div class="row"><span>Roll them</span><span class="dr-seg" role="group" aria-label="Where 3D dice roll">${segB('where', 'panel', 'In the roller')}${segB('where', 'sheet', 'Across the sheet')}</span></div>
      <div class="row"><span>Size</span><span class="dr-seg" role="group" aria-label="Dice size">${segB('size', 's', 'Small')}${segB('size', 'm', 'Medium')}${segB('size', 'l', 'Large')}</span></div>
      ${maxHtml()}
      <div class="row"><span>Sound</span><span class="dr-seg" role="group" aria-label="Dice sound">${segB('sound', 'off', 'Off')}${segB('sound', 'on', 'On')}</span></div>
      <div class="dr-sets" role="group" aria-label="Dice set">${setsHtml()}</div>` : ''}
    </details>`;
  }
  // after each render, put the 3D tray back in its slot and redraw the dice in it
  function placeTray() {
    const slot = $('dr-panel')?.querySelector('.dr-tray3d-slot'); if (!slot) return;
    slot.replaceWith(tray());
    if (window.Dice3D) Dice3D.redraw();
  }

  function follow(r) {
    const out = [];
    if (r.test) {
      if (!r.adv && !r.twiceD20) { out.push({ k: 'addAdv', t: 'Had Advantage' }); out.push({ k: 'addDis', t: 'Had Disadvantage' }); }
      if (r.kind === 'attack' && r.opt?.dmg) {
        out.push({ k: 'dmg', t: 'Roll damage ' + r.opt.dmg.expr, hot: r.crit !== 'success' && r.crit !== 'fail' });
        out.push({ k: 'crit', t: 'Crit damage', hot: r.crit === 'success' });
        slotRolls(r).forEach(x => out.push({ k: 'slot' + x.L, t: `Level ${x.L} slot: ${x.expr}${r.crit === 'success' ? ' crit' : ''}` }));
      }
      if (r.opt?.guidance) out.push(r.guided ? { t: 'Guidance added', done: true } : { k: 'guide', t: '+1d4 Guidance' });
      if (elvenOk(r)) out.push(r.elven ? { t: 'Elven Accuracy used', done: true } : { k: 'elven', t: 'Elven Accuracy: reroll the lower d20' });
    } else if (r.leap) out.push({ k: 'leap', t: `Leap: attack the next target`, hot: true });
    if (!r.test && !r.twice && !r.tableHit) out.push({ k: 'twice', t: 'Roll twice, keep higher' });
    return out;
  }
  // Elven Accuracy: with Advantage on an attack roll (Dex, Int, Wis or Cha), reroll one of the d20s once.
  // Offered on attack rolls and on plain d20 rolls from the roller, not on checks and saves.
  function hasElvenAccuracy() { try { return !onDmPage() && !!CC() && typeof _qpHasFeat === 'function' && _qpHasFeat('Elven Accuracy'); } catch (e) { return false; } }
  function elvenOk(r) {
    if (!r || !r.test || r.pending || r.adv !== 'adv' || !hasElvenAccuracy()) return false;
    if (!(r.kind === 'attack' || r.kind === 'other' || r.label === r.base)) return false;
    return r.dice.filter(d => d.die === 20 && d.term < 99).length >= 2;
  }
  function elvenReroll(r) {
    const d20s = r.dice.filter(d => d.die === 20 && d.term < 99 && !d.elvenOld);
    if (d20s.length < 2) return;
    const lo = d20s.reduce((a, b) => (b.v < a.v ? b : a)), hi = d20s.find(d => d !== lo) || d20s[0];
    const oldKept = d20s.find(d => d.kept) || hi;
    const v3 = rnd(20);
    const nd = { v: v3, die: 20, kept: v3 > hi.v, term: lo.term, neg: false, elvenNew: true };
    const dice = r.dice.map(x => x === lo ? Object.assign({}, x, { kept: false, elvenOld: true }) : x === hi ? Object.assign({}, x, { kept: !(v3 > hi.v) }) : x);
    dice.splice(r.dice.indexOf(lo) + 1, 0, nd);
    const kept = Math.max(hi.v, v3);
    let counts = kept, minned = false;
    if (r.min && kept < r.min) { counts = r.min; minned = true; }
    const keptDie = dice.find(x => x.die === 20 && x.kept && x.term < 99); if (keptDie) { if (minned) keptDie.counts = r.min; else delete keptDie.counts; }
    const total = r.total - (oldKept.counts ?? oldKept.v) + counts;
    const crit = minned ? null : kept >= (r.kind === 'attack' ? r.critMin : 20) ? 'success' : kept === 1 ? 'fail' : null;
    finish(Object.assign({}, r, { id: uuid(), dice, total, natural: kept, minned, crit, elven: true, elvenNote: `Elven Accuracy: rerolled the ${lo.v} and got ${v3}.`,
      label: r.label + ' + Elven Accuracy', expr: r.expr.replace(/^2d20kh1/, '3d20 (Elven Accuracy)'), at: Date.now() }), true, [nd]);
  }
  function panelClick(e) {
    const dd = e.target.closest('[data-die]'); if (dd) { rrTap([+dd.dataset.die]); return; }
    const rb = e.target.closest('[data-rr]'); if (rb) { rrPick(rb.dataset.rr); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mode) { S.mode = b.dataset.mode; setP('diceMode', S.mode === 'normal' ? null : S.mode); render(); return; }
    if (b.dataset.q) { const d = b.dataset.q; S.err = ''; roll(S.count + 'd' + (d === '100' ? '%' : d), { kind: 'other', test: d === '20' && S.count === 1, adv: d === '20' && S.count === 1 && S.mode !== 'normal' ? S.mode : null, label: S.count + 'd' + (d === '100' ? '%' : d) }); return; }
    if (b.dataset.hist) { const h = history()[+b.dataset.hist]; if (h) { const o = Object.assign({}, h.opt || {}); if (o.test && S.mode !== 'normal') o.adv = S.mode; roll(h.expr, o); } return; }
    if (b.dataset.fol) { followUp(b.dataset.fol); return; }
    if (b.dataset.max) { Dice3D.setOwn(b.dataset.max === 'own' ? Dice3D.own || Dice3D.auto : 0); renderInPlace(); if (b.dataset.max === 'own') { const i = $('dr-max'); if (i) { i.focus({ preventScroll: true }); i.select(); } } return; }
    if (b.dataset.set) {
      const k = b.dataset.set, v = b.dataset.v; S[k] = v; setP({ style: 'diceStyle', where: 'diceWhere', size: 'diceSize', sound: 'diceSound' }[k] || 'diceColour', v);
      if (window.Dice3D) Dice3D.clear(); hideCard();
      render();
      // show the choice straight away
      if (k !== 'style' || v === '3d') roll('1d20', { test: true, kind: 'other', label: k === 'colour' ? 'Dice set' : k === 'size' ? 'Dice size' : k === 'sound' ? 'Dice sound' : k === 'where' ? (v === 'panel' ? 'In the roller' : 'Across the sheet') : '3D dice' });
      return;
    }
    const a = b.dataset.act;
    if (a === 'close') close();
    else if (a === 'go') typed($('dr-expr')?.value);
    else if (a === 'cnt-') { S.count = Math.max(1, S.count - 1); render(); }
    else if (a === 'cnt+') { S.count = Math.min(20, S.count + 1); render(); }
    else if (a === 'off') askOff();
    else if (a === 'clear') { ls(histKey(), null); S.last = null; S.err = ''; S.typed = ''; if (window.Dice3D) Dice3D.clear(); hideCard(); render(); $('dr-expr')?.focus(); }
    else if (a === 'log') { close(); dmToggle(true); }
  }
  const cantRead = v => (String(v || '').match(/\d+(?=\s*d)/gi) || []).some(n => +n > 1000) ? 'That\u2019s too many: up to 1,000 of one kind of die at a time.' : 'That\u2019s not a roll I can read. Type /help for examples.';
  function typed(v) {
    v = String(v || '').trim(); S.typed = v;
    if (!v) return;
    if (/^\/?help$/i.test(v)) { S.last = null; S.err = ''; render(); return; }
    const t = parseRoll(v);
    if (!t) { S.err = cantRead(v); render(); return; }
    const single20 = t.length >= 1 && t.filter(x => x.die === 20).length === 1 && t.find(x => x.die === 20).n === 1;
    S.err = '';
    roll(v, { kind: single20 ? 'check' : 'other', test: single20 || t.some(x => x.die === 20 && x.keep), adv: single20 && S.mode !== 'normal' ? S.mode : null, label: v });
  }
  function followUp(k) {
    const r = S.last; if (!r) return;
    if (k === 'dmg' || k === 'crit') { const d = r.opt.dmg; roll(d.expr, { kind: 'damage', label: d.label + (k === 'crit' ? ' (crit)' : ''), crunchy: k === 'crit', atk: r.flat, atkAdv: r.opt.rowAdv || null, src: d.src, pierce: d.pierce }); return; }
    if (/^slot\d$/.test(k)) { const x = slotRolls(r).find(x => 'slot' + x.L === k), c = r.crit === 'success'; if (x) roll(x.expr, { kind: 'damage', label: r.opt.dmg.label + (c ? ' (crit)' : ''), crunchy: c, atk: r.flat, atkAdv: r.opt.rowAdv || null }); return; }
    if (k === 'leap') { const l = r.leap; if (!l) return; const nm = `${l.name} (leap ${l.n})`, a = S.mode !== 'normal' ? S.mode : l.adv;
      roll('1d20' + sign(l.atk).replace('\u2212', '-'), { test: true, kind: 'attack', label: nm + ' attack', critMin: 20, rowAdv: l.adv, adv: a, dmg: { expr: l.expr, label: nm + ' damage' } }); return; }
    if (k === 'twice') {      // the first roll stays; a second set is thrown beside it and the higher total counts
      const r2 = runRoll(r.base, Object.assign({}, r.opt, { twice: true })); if (!r2) return; const up = r2.total > r.total, hi = up ? r2 : r, off = d => { d.kept = false; d.term = 100 + d.term; return d; };
      const old = r.dice.map(d => up ? off(Object.assign({}, d)) : Object.assign({}, d)), more = r2.dice.map(d => up ? d : off(d));
      const n = Object.assign({}, r, hi, { id: uuid(), opt: Object.assign({}, r.opt, { twice: true }), twice: true, other: (up ? r : r2).total, dice: up ? more.concat(old) : old.concat(more), label: r.label + ' (rolled twice, kept the higher)', at: Date.now() });
      if (!n.table) spellNotes(n); finish(n, true, more); return;
    }
    if (k === 'addAdv' || k === 'addDis') {
      // roll the second d20 now and keep the higher / lower one
      const d = r.dice.find(x => x.die === 20 && x.kept); if (!d) return;
      const v2 = rnd(20), keepNew = k === 'addAdv' ? v2 > d.v : v2 < d.v;
      const nd = { v: v2, die: 20, kept: keepNew, term: d.term, neg: false };
      const idx = r.dice.indexOf(d), dice = r.dice.map(x => x === d ? Object.assign({}, x, { kept: !keepNew }) : x); dice.splice(idx + 1, 0, nd);
      const kept = keepNew ? v2 : d.v;
      let natural = kept, minned = false, counts = kept;
      if (r.min && kept < r.min) { counts = r.min; minned = true; }
      const keptDie = dice.find(x => x.die === 20 && x.kept); if (minned) keptDie.counts = r.min; else delete keptDie.counts;
      const total = r.total - (d.counts ?? d.v) + counts;
      const crit = minned || r.kind !== 'attack' ? null : kept >= r.critMin ? 'success' : kept === 1 ? 'fail' : null;
      finish(Object.assign({}, r, { id: uuid(), dice, total, natural, minned, crit, adv: k === 'addAdv' ? 'adv' : 'dis', twiceD20: true, at: Date.now(), expr: r.expr.replace(/^1d20/, '2d20' + (k === 'addAdv' ? 'kh1' : 'kl1')) }), true, [nd]);
      return;
    }
    if (k === 'elven') { if (!r.elven) elvenReroll(r); return; }
    if (k === 'guide') {
      if (r.guided) return;
      const x = runRoll('1d4');
      const four = x.dice.map(d => Object.assign({}, d, { term: 99 }));
      finish(Object.assign({}, r, { id: uuid(), guided: true, total: r.total + x.total, dice: r.dice.concat(four), expr: r.expr + '+1d4', label: r.label + ' + Guidance', at: Date.now() }), true, four);
    }
  }

  // ── picking dice up and rolling them again ───────────────────────────
  // Empowered Spell, Seeking Spell, Heroic Inspiration, Piercer: switched on from the result, then the dice themselves are tapped.
  // Savage Attacker and the like roll a whole set again; Healer and Tavern Brawler reroll every 1.
  const LS_EMP = 'dice_empowered';
  const bareName = l => String(l || '').replace(/ \(rolled twice.*$/, '').replace(/ \(crit\)/g, '').replace(/ \(leap \d+\)/, '').replace(/ (damage|attack)$/i, '').trim().toLowerCase();
  function spellRow(r) { try { const n = bareName(r.label); return SRD_SPELL_LIST.find(s => s.name.toLowerCase() === n) || null; } catch (e) { return null; } }
  function points() { try { const d = SRD_CLASS_RESOURCES.sorcerer.find(x => x.id === 'sorcery_points'), lv = getClassLevelCount('sorcerer'); if (!lv) return { left: 0, max: 0 }; const max = getResourceMax(d, lv, getProf()); return { max, left: max - (parseInt((CC().resources || {}).sorcery_points) || 0) }; } catch (e) { return { left: 0, max: 0 }; } }
  const hasMeta = n => [].concat((CC().class_choices || {}).metamagic || []).some(m => String(m && m.name || m).toLowerCase() === n.toLowerCase());
  // what this roll can be rerolled with: { k, name, n: how many dice, left, cost, can(die), act }
  function rrSrcs(r) {
    if (!r || r.tableHit || onDmPage() || !CC() || window._previewMode || /^Hit points, level/.test(r.label)) return [];
    const out = [], used = r.rr || {}, live = d => d.term < 99 && !d.elvenOld;
    const add = (k, name, n, cost, can, o) => {
      const u = used[k] || 0; if (u ? u >= n : cost > points().left && cost) return;
      const ok = d => live(d) && d.rr !== k && can(d); if (!r.dice.some(ok)) return;
      out.push(Object.assign({ k, name, n, left: n - u, cost: u ? 0 : cost, can: ok }, o));
    };
    try {
      const sp = spellRow(r), src = r.opt.src, spell = src === 'spell' || (!!sp && !src), feat = n => typeof _qpHasFeat === 'function' && _qpHasFeat(n);
      const heals = !!sp && /regains?[^.]{0,60}hit points/i.test(sp.descFull || '') && !/ damage/i.test(sp.descFull || '');
      if (!r.test && r.kind === 'damage') {
        const low = d => d.kept, one = d => d.kept && d.v === 1 && !d.rr1;      // any die, even one on its highest number: it could still make a pair
        if (spell && !heals && hasMeta('Empowered Spell')) add('emp', 'Empowered Spell', Math.max(1, abilityMod(getAbilities().cha)), 1, low);
        if (r.opt.pierce && feat('Piercer')) add('pierce', 'Piercer', 1, 0, low);
        const again = src !== 'weapon' || r.twice ? '' : feat('Savage Attacker') ? 'Savage Attacker' : feat('Zhentarim Ruffian') ? 'Zhentarim Ruffian' : '';
        if (again && !used.pierce && !used.insp) add('savage', again, 1, 0, d => d.term === 0 && !d.extra && d.kept, { act: 'again', note: again[0] === 'Z' ? 'Opportunity Attack: weapon dice again' : 'weapon dice again, keep the higher' });
        if (src === 'unarmed' && feat('Tavern Brawler')) add('ones', 'Tavern Brawler', 99, 0, one, { act: 'ones', note: 'reroll 1s' });
        if (heals && feat('Healer')) add('ones', 'Healer', 99, 0, one, { act: 'ones', note: 'reroll 1s' });
      } else if (r.kind === 'attack' && (spell || /^spell attack$/i.test(r.label)) && hasMeta('Seeking Spell')) add('seek', 'Seeking Spell', 1, 1, d => d.die === 20 && d.kept && d.v !== 20, { note: 'if it missed' });
      if ((parseInt((CC().resources || {}).heroic_inspiration) || 0) === 0 && (CC().customResources || []).some(x => x.id === 'heroic_inspiration')) add('insp', 'Heroic Inspiration', 1, 0, d => !(d.die === 20 && d.v === 20));
    } catch (e) { console.warn('[dice] rerolls', e); }
    return out;
  }
  // the one that is switched on. Empowered stays on from roll to roll until it is switched off
  function armed(r) { if (!r || r.pending) return null; const k = r.arm === undefined && ls(LS_EMP) === 'on' ? 'emp' : r.arm; return k && rrSrcs(r).find(s => !s.act && s.k === k) || null; }
  function rrHtml(r) {
    const L = rrSrcs(r), a = armed(r); if (!L.length && !r.rrNote) return '';
    return `${r.rrNote ? `<div class="dr-note dr-sp">${esc(r.rrNote)}</div>` : ''}${a ? `<div class="dr-rrt">Tap ${a.left === 1 ? 'a die' : `up to ${a.left} dice`} to reroll</div>` : ''}${L.length ? `<div class="dr-rr">${L.map(s => `<button type="button" data-rr="${s.k}" ${s.act ? '' : `aria-pressed="${!!(a && a.k === s.k)}"`}>${esc(s.name)}${s.cost ? ` <i>${s.cost} point</i>` : ''}${s.note ? ` <i>${esc(s.note)}</i>` : ''}</button>`).join('')}</div>` : ''}`;
  }
  const keyDice = r => r.dice.forEach(d => { if (!d.key) d.key = ++dieKey; });
  function rrPick(k) {
    const r = S.last, s = rrSrcs(r).find(x => x.k === k); if (!r || r.pending || !s) return; keyDice(r);
    if (s.act === 'ones') { rrTap(r.dice.filter(s.can).map(d => d.key), s); return; }
    if (s.act === 'again') { rrAgain(r, s); return; }
    const was = armed(r), on = !(was && was.k === k); r.arm = on ? k : null; if (k === 'emp') ls(LS_EMP, on ? 'on' : null);
    // the dice may have cleared away already: put them back where they can be tapped
    if (on && is3d() && (!Dice3D.result().length || Dice3D.fading())) { rrThrow(r, r.dice.map(d => Object.assign({}, d, { wave: 0 })), { instant: true }); return; }
    rrShow(r);
  }
  function rrShow(r) {
    if (S.open || !is3d() || S.where === 'panel') { open(); render(); } else showCard(r);
    clearTimeout(diceT); if (is3d() && S.where === 'sheet' && !armed(r)) diceT = setTimeout(() => { if (S.last === r && !Dice3D.busy() && !armed(r)) Dice3D.fade(); }, 2500);
    setTimeout(() => hotDraw(r), 0);
  }
  function rrThrow(r, dice, o) {
    if (!is3d()) { rrShow(r); return; }
    r.pending = true; hotClear(); clearTimeout(diceT); clearTimeout(cardT); { const c = $('dr-card'), t = c && !c.hidden && c.querySelector('.t'); if (t) { t.textContent = '\u2026'; c.classList.add('wait'); } } const done = () => { r.pending = false; if (S.last === r) rrShow(r); };
    try {
      const waves = [...new Set(dice.map(d => d.wave || 0))].sort((a, b) => a - b), panel = S.where === 'panel'; if (panel) open(); else if (S.open) render();
      const base = { onCount: () => {}, colour: S.colour, sound: S.sound === 'on', size: { s: .78, m: 1, l: 1.3 }[S.size] || 1, tray: panel ? tray() : null, bounds: panel ? undefined : Object.assign({ top: tableTop(r), bottom: phone() ? 92 : 8 }, sideBounds()) };
      const go = i => Dice3D.throw(dice.filter(d => (d.wave || 0) === waves[i]), Object.assign({}, base, o, i ? { keep: true, drop: null } : {}, { onLanded: () => { if (S.last !== r) { r.pending = false; return; } if (i + 1 < waves.length) setTimeout(() => S.last === r ? go(i + 1) : (r.pending = false), reduced() ? 0 : 260); else done(); } }));
      go(0);
    } catch (e) { console.warn('[dice] reroll', e); done(); }
  }
  // the total, criticals and spell notes again from the dice as they are now
  function recount(r) {
    [...new Set(r.dice.filter(d => d.term < 50).map(d => d.term))].forEach(ti => {
      const t = r.terms[ti], D = r.dice.filter(d => d.term === ti && !d.elvenOld), m = t && t.keep || (D[0].die === 20 && r.adv ? (r.adv === 'adv' ? 'kh' : 'kl') : null); if (!m || D.length < 2) return;
      const k = t && t.keep ? (t.keep[0] === 'k' ? t.k : Math.max(0, D.length - t.k)) : 1, up = m === 'kh' || m === 'dl';
      D.slice().sort((a, b) => up ? b.v - a.v : a.v - b.v).forEach((d, i) => { d.kept = i < k; if (!d.kept) delete d.counts; });
    });
    const d20 = r.dice.find(d => d.die === 20 && d.kept && d.term < 99);
    if (r.test && d20) { r.natural = d20.v; r.minned = !!(r.min && d20.v < r.min); if (r.minned) d20.counts = r.min; else delete d20.counts; r.crit = r.minned ? null : d20.v >= (r.kind === 'attack' ? r.critMin : 20) ? 'success' : d20.v === 1 ? 'fail' : null; }
    r.total = r.flat + r.maxed + r.dice.reduce((n, d) => n + (d.kept ? (d.neg ? -1 : 1) * (d.counts ?? d.v) : 0), 0);
    delete r.spNote; delete r.spHot; delete r.leap; spellNotes(r);
  }
  const copyRoll = r => Object.assign({}, r, { dice: r.dice.map(d => Object.assign({}, d)), rr: Object.assign({}, r.rr), at: Date.now() });
  function rrKeep(r) { S.last = r; const h = history(); if (h[0]) { h[0] = { expr: r.base, label: r.label, total: r.total, crit: r.crit, kind: r.kind, opt: slimOpt(r.opt), at: r.at }; ls(histKey(), JSON.stringify(h)); } rrLater(r); }
  function rrTap(keys, act) {
    const r0 = S.last; if (!r0 || r0.pending) return; const s = act || armed(r0); if (!s) return;
    const r = copyRoll(r0), hit = r.dice.filter(d => keys.includes(d.key) && s.can(d)).slice(0, act ? 99 : 1); if (!hit.length) return;
    // the first die pays for it
    if (!r.rr[s.k]) { if (s.cost) { const p = points(); if (p.left < s.cost) return; adjustResource('sorcery_points', -s.cost, p.max); } else if (s.k === 'insp') adjustResource('heroic_inspiration', -1, 1); }
    const first = !r.rr[s.k]; r.rr[s.k] = (r.rr[s.k] || 0) + hit.length; const drop = [], fresh = [], said = [];
    hit.forEach(d => {
      const old = d.v; drop.push(d.key); d.v = rnd(d.die); d.key = ++dieKey; d.rr = s.k; if (act) d.rr1 = true; delete d.counts; said.push(`${old} → ${d.v}`); fresh.push(Object.assign({}, d, { wave: 0 }));
      // a reroll onto the highest number explodes too, up to the same most
      const ti = d.extra ? d.term - 50 : d.term, t = r.terms[ti]; if (!t || !t.boom || d.v !== d.die) return;
      let left = t.boom - r.dice.filter(x => x.extra && x.term === 50 + ti).length, w = 1;
      while (left-- > 0) { const v = rnd(d.die), nd = { v, die: d.die, kept: true, term: 50 + ti, neg: d.neg, extra: true, wave: w++, key: ++dieKey }; r.dice.push(nd); fresh.push(nd); if (v !== d.die) break; }
    });
    r.rrNote = (r0.rrNote ? r0.rrNote + (first ? '. ' : ', ') : '') + (first ? s.name + ': ' : '') + said.join(', ');
    recount(r); rrKeep(r); rrThrow(r, fresh.map(d => { const now = r.dice.find(x => x.key === d.key); return Object.assign({}, d, { kept: now.kept }); }), { keep: true, drop, dim: r.dice.filter(d => !d.kept).map(d => d.key) });
  }
  // the weapon's dice a second time, keeping the better set
  function rrAgain(r0, s) {
    const r = copyRoll(r0), A = r.dice.filter(d => d.term === 0 && !d.extra && d.kept), B = A.map(d => ({ v: rnd(d.die), die: d.die, kept: true, term: 0, neg: d.neg, key: ++dieKey }));
    const sum = L => L.reduce((n, d) => n + d.v, 0), a = sum(A), b = sum(B); (b > a ? A : B).forEach(d => { d.kept = false; }); r.dice.splice(r.dice.indexOf(A[A.length - 1]) + 1, 0, ...B); r.rr.savage = 1;
    r.rrNote = (r0.rrNote ? r0.rrNote + '. ' : '') + `${s.name}: ${a} and ${b}, kept the ${Math.max(a, b)}`; recount(r); rrKeep(r);
    rrThrow(r, B, { keep: true, dim: r.dice.filter(d => !d.kept).map(d => d.key) });
  }
  // one line in the party log for all the rerolls of a roll, a moment after the last one
  let rrT = 0, rrR = null;
  function rrLater(r) { rrR = r; clearTimeout(rrT); rrT = setTimeout(rrFlush, 4000); }
  function rrFlush() { clearTimeout(rrT); const r = rrR; rrR = null; if (r) share(Object.assign({}, r, { id: uuid(), label: `${r.label} (${r.rrNote})` })); }
  window.addEventListener('pagehide', () => rrFlush());
  // rings over the dice that can be tapped
  let hotEl = null, hotR = 0;
  function hotClear() { if (hotEl) hotEl.innerHTML = ''; }
  function hotDraw(r) {
    hotClear(); const a = S.last === r && is3d() && armed(r); if (!a || Dice3D.busy() || (S.where === 'panel' && !S.open)) return;
    if (!hotEl) {
      hotEl = document.createElement('div'); hotEl.id = 'dr-hot'; document.body.appendChild(hotEl);
      hotEl.addEventListener('click', e => { const b = e.target.closest('[data-die]'); if (b) { e.preventDefault(); e.stopPropagation(); rrTap([+b.dataset.die]); } });
      const again = () => { if (hotEl.firstChild) { cancelAnimationFrame(hotR); hotR = requestAnimationFrame(() => hotDraw(S.last)); } };
      window.addEventListener('resize', again); document.addEventListener('scroll', () => { if (S.where === 'panel') again(); }, true);
    }
    const box = S.where === 'panel' ? tray().getBoundingClientRect() : null, by = new Map(); Dice3D.result().forEach(x => { if (!by.has(x.key)) by.set(x.key, []); by.get(x.key).push(x); });
    hotEl.innerHTML = r.dice.filter(d => a.can(d) && by.has(d.key)).flatMap(d => by.get(d.key).map(x => {
      const R = Math.max(22, x.r * 1.12); if (box && (x.y < box.top || x.y > box.bottom)) return '';
      return `<button type="button" data-die="${d.key}" ${d.v === d.die ? 'class="top"' : ''} aria-label="Reroll the d${d.die} showing ${d.v}" style="left:${x.x - R}px;top:${x.y - R}px;width:${2 * R}px;height:${2 * R}px"></button>`; })).join('');
  }

  // ── spells whose dice do something ───────────────────────────────────
  // Sorcerous Burst (8s) and Soul Reap (6s): the highest number rolls another die, up to the spellcasting modifier.
  // Chromatic Orb and Chaos Bolt: matching d8s leap to another target. The orb leaps up to the slot's level, read from the number of d8s.
  const CHAOS = ['', 'Acid', 'Cold', 'Fire', 'Force', 'Lightning', 'Poison', 'Psychic', 'Thunder'];
  const SPD = { 'sorcerous burst': { name: 'Sorcerous Burst', boom: 8 }, 'soul reap': { name: 'Soul Reap', boom: 6, at: 3, slot: L => (L + 3) + 'd6' },
    'chromatic orb': { name: 'Chromatic Orb', leap: 1, at: 1, slot: L => (L + 2) + 'd8' }, 'chaos bolt': { name: 'Chaos Bolt', leap: 1, at: 1, base: '2d8+1d6', slot: L => `2d8+${L}d6` } };
  const spellOf = label => { const m = /\b(sorcerous burst|soul reap|chromatic orb|chaos bolt)\b/i.exec(String(label || '')); return m ? SPD[m[1].toLowerCase()] : null; };
  const leapOf = label => +((/\(leap (\d+)\)/.exec(String(label || '')) || [])[1] || 0);
  function castMod(name) {
    try { if (onDmPage() || !CC()) return null; const sp = SRD_SPELL_LIST.find(s => s.name === name), S0 = CC().spells || {}, k = [...(S0.known || []), ...(S0.spellbook || [])].find(s => sp && s.key === sp.key);
      const ab = (k && k.cls && getClassData(k.cls)?.spellcasting?.ability) || getPrimarySpellcasting()?.ability; return ab ? abilityMod(getAbilities()[ab]) : null; } catch (e) { return null; }
  }
  function spellExpr(expr, o) {
    if (o.test || o.table) return expr; const s = spellOf(o.label); if (!s) return expr; const e = String(expr).replace(/\s+/g, '');
    if (s.boom && !e.includes('!')) { const mod = castMod(s.name); return mod != null && mod < 1 ? expr : e.replace(new RegExp('(\\d+d' + s.boom + ')(?!\\d)'), '$1!' + (mod == null ? '' : mod)); }
    if (s.base && /^2d8(?!\+\d*d6)/.test(e)) return e.replace('2d8', s.base);   // the two halves of the damage are written separately
    return expr;
  }
  const spellAttackDmg = d => { const s = spellOf(d.label); return s && s.base && !/^2d8\+/.test(d.expr) ? s.base : d.expr; };
  // an attack with one of these: its damage from each higher slot the character has
  function slotRolls(r) {
    const s = spellOf(r.label); if (!s || !s.slot || leapOf(r.label) || onDmPage()) return [];
    try { const x = computeSpellSlotsForChar(CC()) || {}; let top = 0; (x.levels || []).forEach((n, i) => { if ((typeof n === 'object' && n ? n.max ?? n.total : n) > 0) top = Math.max(top, typeof n === 'object' && n && n.level || i + 1); }); if (x.warlock) top = Math.max(top, x.warlock.level || x.warlock.slotLevel || 0);
      return Array.from({ length: Math.max(0, Math.min(9, top) - s.at) }, (_, i) => ({ L: s.at + 1 + i, expr: s.slot(s.at + 1 + i) })); } catch (e) { return []; }
  }
  function spellNotes(r) {
    if (r.test) return; const s = spellOf(r.label), t = r.terms.find(t => t.boom);
    if (t) { const n = r.dice.filter(d => d.extra && d.kept && d.term < 99).length; if (n) { r.spNote = `Exploded: ${n} extra d${t.die}${n >= t.boom ? ', the most allowed' : ''}.`; r.spHot = true; } }
    if (!s || !s.leap) return;
    const d8 = r.dice.filter(d => d.die === 8 && d.kept && d.term < 50).map(d => d.v), ds = s.base ? d8.slice(0, 2) : d8; if (ds.length < (s.base ? 2 : 3)) return;
    const twin = ds.find((v, i) => ds.indexOf(v) !== i), n = leapOf(r.label) + 1, max = s.base ? Infinity : d8.length - 2;
    const type = s.base ? (twin ? CHAOS[twin] : `${CHAOS[ds[0]]} or ${CHAOS[ds[1]]}, your choice`) + ' damage.' : '';
    if (!twin) { r.spNote = type; return; }
    if (n > max) { r.spNote = `Two ${twin}s, but the orb has no leaps left${max === 1 ? '. It needs a level 2 or higher slot to leap again' : ''}.`; return; }
    r.leap = { name: s.name, n, expr: r.base, atk: r.opt.atk ?? spellAtkBonus() ?? 0, adv: r.opt.atkAdv || null }; r.spHot = true;
    r.spNote = `${type}${type ? ' ' : ''}Two ${twin}s: it leaps to a new target within 30 feet${s.base ? '' : ` (leap ${n} of ${max})`}. Nobody can be hit twice by the same casting.`;
  }

  // roll an expression with options, show it, keep it, share it
  function roll(expr, o) {
    o = Object.assign({}, o); expr = spellExpr(expr, o); if (o.dmg) o.dmg = Object.assign({}, o.dmg, { expr: spellAttackDmg(o.dmg) });
    let r = runRoll(expr, o);
    if (!r) { S.err = cantRead(expr); open(); render(); return null; }
    if (o.twice) {
      const r2 = runRoll(expr, o), hi = r2.total > r.total ? r2 : r, lo = hi === r ? r2 : r;
      r = Object.assign({}, hi, { twice: true, other: lo.total, dice: hi.dice.concat(lo.dice.map(d => Object.assign({}, d, { kept: false, term: 100 + d.term }))), label: (o.label || expr) + ' (rolled twice, kept the higher)' });
    }
    if (o.table) tableResult(r, o); else spellNotes(r);
    finish(r, false);
    return r;
  }
  // add: dice that join a result already on the table (a second d20 for Advantage, Guidance's d4). Only these are thrown, beside the ones lying there
  function finish(r, replace, add) {
    rrFlush(); hotClear();
    S.last = r; S.anim = S.anim === 'a' ? 'b' : 'a';
    if (!replace) pushHistory(r);
    else { const h = history(); if (h[0]) { h[0] = { expr: r.base, label: r.label, total: r.total, crit: r.crit, kind: r.kind, opt: slimOpt(r.opt), at: r.at }; ls(histKey(), JSON.stringify(h)); } }
    share(r);
    if (!is3d()) { open(); return; }
    // 3D: throw the dice, then show the result once they have stopped
    if (add && add.length) { keyDice(r); rrThrow(r, add, { keep: true, dim: r.dice.filter(d => !d.kept).map(d => d.key) }); return; }
    r.pending = true; hideCard();
    try { throw3d(r); }
    catch (e) {
      // the 3D dice couldn't be shown here: give the result straight away instead
      console.warn('[dice] 3D dice failed, showing the result without them', e);
      r.pending = false; try { window.Dice3D && Dice3D.clear(); } catch (e2) {}
      if (S.where === 'panel' || S.open) { open(); render(); } else showCard(r);
    }
  }
  let dieKey = 0;
  // dice that can be tapped stay clear of the result card, which is taller when it offers rerolls
  const tableTop = r => { const low = phone() ? 250 : 190; return rrSrcs(r).length ? Math.max(low, Math.min(phone() ? 350 : 330, innerHeight - 380)) : low; };
  function throw3d(r) {
    keyDice(r);
    // the d20 that made it a critical success or failure lights up
    const nat = d => r.crit && d.die === 20 && d.kept && (r.crit === 'fail' ? d.v === 1 : d.v === (r.natural || 20)), dice = r.dice.map(d => nat(d) ? Object.assign({}, d, { crit: r.crit }) : d);
    const look = { onCount: k => { r.left3d = k; }, colour: S.colour, sound: S.sound === 'on', size: { s: .78, m: 1, l: 1.3 }[S.size] || 1 };
    // exploding dice: the first throw lands, then each extra batch is thrown in beside it
    const waves = [...new Set(dice.map(d => d.wave || 0))].sort((a, b) => a - b);
    if (waves.length > 1) {
      const go = (i, throwIt, done) => throwIt(dice.filter(d => (d.wave || 0) === waves[i]), i > 0, () => { if (S.last !== r) { r.pending = false; return; } if (i + 1 < waves.length) setTimeout(() => S.last === r ? go(i + 1, throwIt, done) : (r.pending = false), reduced() ? 0 : 260); else done(); });
      look.waves = go;
    }
    const fling = (o, done) => look.waves ? look.waves(0, (d, keep, next) => Dice3D.throw(d, Object.assign({}, o, { keep, onLanded: next })), done) : Dice3D.throw(dice, Object.assign({}, o, { onLanded: done }));
    const rings = () => setTimeout(() => hotDraw(r), 0);
    if (S.where === 'panel') {
      open();
      // a deeper tray for a big handful
      const many = dice.reduce((n, d) => n + (d.die === 100 ? 2 : 1), 0); tray().style.height = many > 40 ? Math.min(420, Math.round(innerHeight * .45)) + 'px' : many > 14 ? '280px' : many > 8 ? '230px' : '';
      fling({ tray: tray(), ...look }, () => { r.pending = false; if (S.last === r) { render(); rings(); } });
    } else {
      if (S.open) render();
      fling({ tray: null, ...look, bounds: Object.assign({ top: tableTop(r), bottom: phone() ? 92 : 8 }, sideBounds()) },
        () => { r.pending = false; if (S.last !== r) return; if (!S.open) showCard(r); if (S.open) render(); rings(); clearTimeout(diceT); diceT = setTimeout(() => { if (S.last === r && !Dice3D.busy() && !armed(r)) Dice3D.fade(); }, 1500); });
    }
  }
  // keep thrown dice off the open roller and the docked party log on wide screens
  function sideBounds() {
    if (phone()) return {};
    let edge = innerWidth;
    [S.open && $('dr-panel'), D.open && $('dr-log')].forEach(el => { if (!el || el.hidden) return; const b = el.getBoundingClientRect(); if (b.width && b.width < innerWidth * 0.6 && b.left > innerWidth * 0.35) edge = Math.min(edge, b.left); });
    return edge < innerWidth && edge > 420 ? { right: innerWidth - edge + 12 } : {};
  }
  window.diceRoll = (expr, opt) => roll(expr, opt);
  window.diceLook = () => ({ is3d: S.on && is3d(), colour: S.colour, sound: S.sound === 'on' });   // for other windows that throw dice in a tray of their own (the stat roller)
  // a result worked out elsewhere (the Horde tab's mass attacks and saves), posted to the party log like any roll
  window.diceShareResult = function (o) {
    o = o || {}; const at = Date.now(), id = uuid(), kind = o.kind || 'other', total = Math.round(Number(o.total) || 0);
    try { const h = history(); h.unshift({ expr: o.expr || '', label: o.label || '', total, crit: null, kind, opt: {}, at }); ls(histKey(), JSON.stringify(h.slice(0, 40))); } catch (e) {}
    const s = sharer(); if (!s) return;
    const row = { id, campaign: s.campaign || '', char_id: s.char_id, who: s.who, label: String(o.label || '').slice(0, 200), expr: String(o.expr || '').slice(0, 120),
      kind, total, detail: String(o.detail || '').slice(0, 400), crit: null, at: new Date(at).toISOString() };
    if (s.dm) dmAdd([row], true);
    broadcastRow(row);
    insertRow(row).then(ok => { if (ok === false) { const out = lsJson(LS_OUT, []); out.push(row); ls(LS_OUT, JSON.stringify(out.slice(-100))); } });
  };

  // ── on / off ─────────────────────────────────────────────────────────
  function setOn(v) {
    S.on = !!v; setP('diceOn', v ? null : 'off'); hideAsk();
    apply();
    if (!v) { close(); hideCard(); if (window.Dice3D) Dice3D.clear(); try { toast((typeof currentChar !== 'undefined' && currentChar ? 'Dice roller off for this sheet.' : 'Dice roller off on this device.') + ' Switch it back on from the theme menu.', 'ok'); } catch (e) {} }
  }
  window.setDiceRoller = setOn;

  // ── a small question box: confirm turning off, or offer to turn back on ──
  let askT = 0;
  const askOpen = () => { const a = $('dr-ask'); return !!(a && !a.hidden); };
  function hideAsk() { const a = $('dr-ask'); if (a) a.hidden = true; clearTimeout(askT); }
  function ask(msg, sub, yes, no, onYes, ms) {
    let a = $('dr-ask');
    if (!a) {
      a = document.createElement('div'); a.id = 'dr-ask'; a.setAttribute('role', 'alertdialog'); a.hidden = true; document.body.appendChild(a);
      a.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const f = a._yes; hideAsk(); if (b.classList.contains('y') && f) f(); });
    }
    a._yes = onYes;
    a.innerHTML = `<div>${esc(msg)}</div>${sub ? `<div class="s">${esc(sub)}</div>` : ''}<div class="b"><button type="button" class="y">${esc(yes)}</button><button type="button" class="n">${esc(no)}</button></div>`;
    a.hidden = false; clearTimeout(askT);
    if (ms) askT = setTimeout(hideAsk, ms);
    try { a.querySelector('.y').focus({ preventScroll: true }); } catch (e) {}
  }
  const sheetOpen = () => typeof currentChar !== 'undefined' && !!currentChar;
  function askOff() {
    if (!S.on) return;
    ask(sheetOpen() ? 'Turn the dice roller off for this sheet?' : 'Turn the dice roller off on this device?',
      'Clicking numbers won’t roll dice until it’s switched back on from the theme menu.', 'Turn off', 'Keep it on', () => setOn(false));
  }
  window.diceAskOff = askOff;
  // clicking something rollable while the roller is off: offer to turn it back on, once per sheet per visit
  const hinted = new Set();
  function offHint(t) {
    if (!(t instanceof Element) || !t.closest(ROLL_SEL)) return;
    if (t.closest('#dr-panel, #dr-fab, #dr-log, #dr-ask, button, input, select, textarea, a, .prof-dot, .ability-stepper')) return;
    const key = sheetOpen() ? 'c:' + (currentChar.id || '') : 'device';
    if (hinted.has(key)) return; hinted.add(key);
    ask(sheetOpen() ? 'The dice roller is off for this sheet.' : 'The dice roller is off on this device.',
      'Turn it on to roll by clicking.', 'Turn it on', 'Not now', () => setOn(true), 9000);
  }
  function apply() {
    ensureUi();
    document.body.classList.toggle('dr-on', S.on);
    document.body.classList.toggle('dr-off', !S.on);
    $('dr-fab').hidden = !S.on || !!window._previewMode;
    if (S.on) { mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); scanSoon(); }
    else { mo.disconnect(); unwrapAll(); }
    themeRow();
  }
  // a row in the theme menu to switch the roller on or off
  function themeRow() {
    const panel = $('theme-picker-panel'); if (!panel) return;
    let row = $('dr-theme-row');
    if (!row) {
      row = document.createElement('div'); row.id = 'dr-theme-row';
      row.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border);font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--text2)';
      panel.appendChild(row);
    }
    row.innerHTML = `<span style="flex:1;letter-spacing:calc(.5px*var(--track,1));text-transform:var(--caps,uppercase)">Dice roller</span>
      <button class="tbtn" style="font-size:max(10px,var(--fmin,0px));padding:3px 9px;${S.on ? 'color:var(--accent);border-color:var(--accent)' : ''}" onclick="setDiceRoller(true)">On</button>
      <button class="tbtn" style="font-size:max(10px,var(--fmin,0px));padding:3px 9px;${!S.on ? 'color:var(--accent);border-color:var(--accent)' : ''}" onclick="${S.on ? 'diceAskOff()' : ''}">Off</button>`;
    row.title = (typeof currentChar !== 'undefined' && currentChar) ? 'For this sheet only' : 'On this device';
  }

  // ═════════════════════════════════════════════════════════════════════
  // DM: live roll log with saved history
  // ═════════════════════════════════════════════════════════════════════
  const D = { rows: lsJson(LS_DMLOG, []), open: false, filter: 'all', conn: 'off', fresh: new Set(), more: true, ch: null, polled: 0, loading: false };
  function dmCamp() { return ls(LS_DMCAMP) ?? (typeof _dmKeyStatsPartyId !== 'undefined' && _dmKeyStatsPartyId !== undefined ? (_dmKeyStatsPartyId || '') : '*'); }
  function setDmCamp(v) { ls(LS_DMCAMP, v); D.more = true; dmRender(); dmFetch('replace'); }
  const campaigns = () => (typeof _dmCampaigns !== 'undefined' && _dmCampaigns?.length) ? _dmCampaigns : [];
  function saveDm() { D.rows.sort((a, b) => (b.at > a.at ? 1 : -1)); D.rows = D.rows.slice(0, 600); ls(LS_DMLOG, JSON.stringify(D.rows)); }
  function dmAdd(rows, isNew) {
    let changed = false;
    const have = new Set(D.rows.map(r => r.id));
    rows.forEach(r => { if (!r || !r.id || have.has(r.id)) return; const x = Object.assign({}, r); delete x.from; D.rows.push(x); have.add(r.id); changed = true; if (isNew) D.fresh.add(r.id); });
    if (changed) { saveDm(); dmRender(); ksRender(); }
  }
  async function dmFetch(mode) {
    // mode: 'replace' (latest page), 'older', 'since'
    if (!hasSb() || noTable) return;
    const c = dmCamp();
    let q = `${SUPABASE_URL}/rest/v1/${TABLE}?select=*&order=at.desc&limit=${mode === 'since' ? 200 : 60}`;
    if (c !== '*') q += '&campaign=eq.' + encodeURIComponent(c);
    const mine = D.rows.filter(r => c === '*' || (r.campaign || '') === c);
    if (mode === 'older' && mine.length) q += '&at=lt.' + encodeURIComponent(mine[mine.length - 1].at);
    if (mode === 'since' && mine.length) q += '&at=gt.' + encodeURIComponent(mine[0].at);
    D.loading = true; dmRender();
    try {
      const res = await fetch(q, { headers: hdrs() });
      const body = await res.text();
      if (!res.ok) { if (res.status === 404 || /PGRST205|42P01|does not exist|schema cache/i.test(body)) noTable = true; D.loading = false; dmRender(); return; }
      const rows = JSON.parse(body || '[]');
      if (mode === 'older' && rows.length < 60) D.more = false;
      if (mode === 'replace' && rows.length < 60) D.more = false;
      D.polled = Date.now();
      D.loading = false;
      dmAdd(rows, false); dmRender();
    } catch (e) { D.loading = false; dmRender(); }
  }
  function dmCatchUp() { if (dmActive()) dmFetch('since'); }
  const dmActive = () => !!((typeof _realIsDM !== 'undefined' && _realIsDM) && $('dm-content') && $('dm-content').style.display !== 'none');
  let dmStarted = false;
  function dmStart() {
    if (!dmActive()) return;
    dmAddButton();
    if (dmStarted) return;
    dmStarted = true;
    dmFetch('replace');
    dmPrune();
    // live: a WebSocket channel; when it drops, fetch whatever was missed
    const sb = typeof getSupabaseClient === 'function' ? getSupabaseClient() : null;
    if (sb) {
      try {
        D.ch = sb.channel(TOPIC);
        D.ch.on('broadcast', { event: 'roll' }, m => { const p = m.payload; if (p && p.from !== SID()) dmAdd([p], true); });
        D.ch.subscribe(status => {
          const was = D.conn;
          D.conn = status === 'SUBSCRIBED' ? 'live' : (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') ? 'down' : D.conn;
          if (D.conn === 'live' && was !== 'live' && was !== 'off') dmFetch('since');
          dmRender();
        });
      } catch (e) { D.conn = 'down'; }
    } else D.conn = 'down';
    // safety net: every 20 s while the DM panel is open, pick up anything missed
    setInterval(() => { if (dmActive() && !document.hidden && (D.conn !== 'live' || Date.now() - D.polled > 60000)) dmFetch('since'); }, 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) dmCatchUp(); });
    if (ls(LS_DOCK) === '1' && !phone()) dmToggle(true);
  }
  async function dmPrune() {
    // keep the table small: drop rolls older than 120 days
    if (!hasSb() || noTable) return;
    const cut = new Date(Date.now() - 120 * 864e5).toISOString();
    try { await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?at=lt.${encodeURIComponent(cut)}`, { method: 'DELETE', headers: hdrs({ Prefer: 'return=minimal' }) }); } catch (e) {}
  }
  function dmAddButton() {
    if ($('dm-tab-rolls')) return;
    const strip = $('dm-tab-party')?.parentElement; if (!strip) return;
    const b = document.createElement('button');
    b.id = 'dm-tab-rolls'; b.className = 'dm-tab'; b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.style.cssText = 'padding:8px 14px;font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));font-weight:600;letter-spacing:calc(.5px*var(--track,1));text-transform:var(--caps,uppercase);border:none;border-bottom:2px solid transparent;background:none;color:var(--text3);cursor:pointer;white-space:nowrap;margin-left:auto';
    b.textContent = '🎲 Rolls';
    b.onclick = () => dmToggle();
    strip.appendChild(b);
  }
  function dmToggle(force) {
    D.open = force === undefined ? !D.open : !!force;
    let el = $('dr-log');
    if (!el) {
      el = document.createElement('aside'); el.id = 'dr-log'; el.setAttribute('aria-label', 'Party roll log'); el.hidden = true;
      document.body.appendChild(el);
      el.addEventListener('click', dmClick);
      el.addEventListener('change', e => { if (e.target.id === 'dr-log-camp') setDmCamp(e.target.value); });
      el.addEventListener('keydown', e => { if (e.key === 'Escape') dmToggle(false); });
    }
    el.hidden = !D.open;
    const dock = D.open && !phone() && window.innerWidth >= 1180;
    document.body.classList.toggle('dr-dock', dock);
    document.body.classList.toggle('dr-logopen', D.open);
    dmPlace();
    if (!phone()) ls(LS_DOCK, D.open ? '1' : null);
    $('dm-tab-rolls')?.setAttribute('aria-pressed', String(D.open));
    if (D.open) { dmRender(); dmFetch(D.rows.length ? 'since' : 'replace'); }
  }
  // sit below the sheet's top bar rather than over it
  function dmPlace() {
    const el = $('dr-log'); if (!el) return;
    if (phone()) { el.style.top = ''; return; }
    const top = Math.round($('content')?.getBoundingClientRect().top || 0);
    el.style.top = (top > 0 && top < 200 ? top + 8 : 12) + 'px';
  }
  window.dmToggleRollLog = dmToggle;
  window.addEventListener('resize', () => { if (D.open) { document.body.classList.toggle('dr-dock', !phone() && window.innerWidth >= 1180); dmPlace(); } });
  function dmClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { D.filter = b.dataset.f; dmRender(); return; }
    const a = b.dataset.act;
    if (a === 'close') dmToggle(false);
    else if (a === 'older') dmFetch('older');
    else if (a === 'roll') { open(); }
    else if (a === 'sql') { try { navigator.clipboard.writeText(SETUP_SQL); toast('Setup SQL copied', 'ok'); } catch (err) { prompt('Copy this SQL into Supabase:', SETUP_SQL); } }
    else if (a === 'clear') dmClear();
  }
  async function dmClear() {
    const c = dmCamp(), name = c === '*' ? 'every campaign' : c === '' ? 'Unassigned' : (campaigns().find(x => x.id === c)?.name || c);
    if (!confirm(`Delete the saved roll history for ${name}? This can't be undone.`)) return;
    D.rows = D.rows.filter(r => !(c === '*' || (r.campaign || '') === c)); saveDm(); dmRender(); ksRender();
    if (hasSb() && !noTable) { try { await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?${c === '*' ? 'id=not.is.null' : 'campaign=eq.' + encodeURIComponent(c)}`, { method: 'DELETE', headers: hdrs({ Prefer: 'return=minimal' }) }); } catch (err) {} }
  }
  const KIND = { check: 'check', save: 'save', attack: 'attack', damage: 'damage' };
  function ago(iso) {
    const t = new Date(iso).getTime(), s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 10) return 'just now'; if (s < 60) return s + 's ago'; if (s < 3600) return Math.round(s / 60) + ' min ago';
    const d = new Date(t); return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  const dayOf = iso => { const d = new Date(iso), n = new Date(); const same = d.toDateString() === n.toDateString(); const y = new Date(n.getTime() - 864e5).toDateString() === d.toDateString(); return same ? 'Today' : y ? 'Yesterday' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
  function tokenOf(charId) { try { const f = (typeof _allCharFiles !== 'undefined' && _allCharFiles || []).concat((typeof _dmLastGroups !== 'undefined' && _dmLastGroups || []).flatMap(g => g.chars || [])).find(x => x.id === charId); return String(f?.char?.tokenUrl || '').trim(); } catch (e) { return ''; } }
  function dmRender() {
    const el = $('dr-log'); if (!el || el.hidden) return;
    const c = dmCamp();
    const keep = el.querySelector('.lb')?.scrollTop || 0;
    const opts = [['*', 'All campaigns']].concat(campaigns().map(x => [x.id, x.name])).concat([['', 'Unassigned']]);
    if (!opts.some(o => o[0] === c)) opts.splice(1, 0, [c, 'This campaign']);
    const flt = [['all', 'All'], ['check', 'Checks'], ['attack', 'Attacks'], ['damage', 'Damage'], ['dm', 'DM']];
    const rows = D.rows.filter(r => (c === '*' || (r.campaign || '') === c)).filter(r => D.filter === 'all' ? true : D.filter === 'dm' ? r.who === 'DM' && !r.char_id : D.filter === 'check' ? (r.kind === 'check' || r.kind === 'save') : r.kind === D.filter);
    let lastDay = '', list = '';
    rows.slice(0, 300).forEach(r => {
      const day = dayOf(r.at); if (day !== lastDay) { list += `<div class="day">${esc(day)}</div>`; lastDay = day; }
      const dm = r.who === 'DM' && !r.char_id, tok = dm ? '' : tokenOf(r.char_id);
      list += `<div class="e ${r.crit === 'success' ? 's' : r.crit === 'fail' ? 'f' : ''} ${D.fresh.has(r.id) ? 'new' : ''}">
        <span class="av ${dm ? 'dm' : ''}" aria-hidden="true" ${tok ? `style="background-image:url('${esc(tok.replace(/'/g, '%27'))}')"` : ''}>${tok ? '' : esc(String(r.who || '?').charAt(0))}</span>
        <span class="tx"><b>${esc(r.who)} <span>· ${esc(r.label)}</span></b><small>${esc(r.expr)} · ${esc(r.detail)} · ${esc(ago(r.at))}</small></span>
        ${r.crit ? `<span class="nb">${r.crit === 'success' ? 'CRIT' : 'NAT 1'}</span>` : ''}<span class="tot">${esc(r.total)}</span></div>`;
    });
    D.fresh.clear();
    const conn = !hasSb() ? ['warn', 'Offline'] : D.conn === 'live' ? ['live', 'Live'] : D.conn === 'down' ? ['warn', 'Every 20s'] : ['', 'Connecting…'];
    el.innerHTML = `
      <div class="lh">
        <div class="lh1"><b>Party rolls</b><span class="pill ${conn[0]}" title="${conn[0] === 'live' ? 'New rolls arrive as they happen' : 'Live connection unavailable: checking for new rolls every 20 seconds'}"><i></i>${conn[1]}</span><button type="button" data-act="roll" title="Open the dice roller">Roll</button><button type="button" data-act="close" aria-label="Close the roll log">✕</button></div>
        <div class="lh1"><select id="dr-log-camp" aria-label="Campaign">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === c ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
        <div class="flt" role="group" aria-label="Show">${flt.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${D.filter === k}">${t}</button>`).join('')}</div>
      </div>
      ${noTable ? `<div class="warnbox"><b style="color:var(--gold)">History isn't being saved yet.</b> Live rolls still arrive, and this browser keeps what it has seen. To keep the full history, run the setup SQL once in Supabase (SQL Editor). <button type="button" data-act="sql" style="margin-top:6px;height:28px;padding:0 10px;border-radius:14px;border:1px solid var(--gold);background:none;color:var(--gold);font-size:max(11px,var(--fmin,0px));font-weight:600;cursor:pointer">Copy setup SQL</button></div>` : ''}
      <div class="lb" aria-live="polite">${list || `<div class="msg">${D.loading ? 'Loading rolls…' : 'No rolls yet. Players’ rolls appear here as they make them.'}</div>`}</div>
      <div class="lf">${!noTable && hasSb() && D.more ? `<button type="button" data-act="older">${D.loading ? 'Loading…' : 'Load older'}</button>` : ''}<span style="flex:1"></span><button type="button" class="danger" data-act="clear">Clear history</button></div>`;
    const lb = el.querySelector('.lb'); if (lb) lb.scrollTop = keep;
  }
  // Key Stats: each character's latest roll under their card
  function ksRender() {
    document.querySelectorAll('.dr-ks-last').forEach(el => {
      const id = el.dataset.charId, r = D.rows.find(x => x.char_id === id);
      el.innerHTML = r ? `LAST ROLL <b>${esc(r.label)}</b> <span class="${r.crit === 'success' ? 's' : r.crit === 'fail' ? 'f' : ''}" style="font-weight:700">${esc(r.total)}${r.crit === 'success' ? ' (crit)' : r.crit === 'fail' ? ' (nat 1)' : ''}</span> · ${esc(ago(r.at))}` : '';
    });
  }
  setInterval(() => { if (D.open) { const lb = $('dr-log')?.querySelector('.lb'); if (lb && lb.scrollTop < 40) dmRender(); } ksRender(); }, 30000);

  const SETUP_SQL = `-- Dice roller: roll history (run once in Supabase > SQL Editor)
create table if not exists public.rolls (
  id uuid primary key,
  campaign text not null default '',
  char_id text,
  who text not null,
  label text,
  expr text,
  kind text,
  total integer,
  detail text,
  crit text,
  at timestamptz not null default now()
);
create index if not exists rolls_campaign_at on public.rolls (campaign, at desc);
alter table public.rolls enable row level security;
drop policy if exists "rolls read" on public.rolls;
drop policy if exists "rolls add" on public.rolls;
drop policy if exists "rolls remove" on public.rolls;
create policy "rolls read" on public.rolls for select to anon using (true);
create policy "rolls add" on public.rolls for insert to anon with check (true);
create policy "rolls remove" on public.rolls for delete to anon using (true);`;
  window.DICE_SETUP_SQL = SETUP_SQL;

  // ── hooks into the sheet ─────────────────────────────────────────────
  function wrap(name, after) {
    const f = window[name]; if (typeof f !== 'function' || f._dr) return;
    const w = function () { const r = f.apply(this, arguments); try { if (r && typeof r.then === 'function') r.then(() => after(), () => after()); else after(); } catch (e) {} return r; };
    w._dr = true; window[name] = w;
  }
  wrap('loadDMCharList', () => { dmStart(); dmRender(); ksRender(); });
  wrap('verifyDMPin', () => { dmStart(); });
  wrap('switchDMTab', () => { dmStart(); setTimeout(ksRender, 0); });
  wrap('switchDMKeyStatsParty', () => { const id = typeof _dmKeyStatsPartyId !== 'undefined' ? (_dmKeyStatsPartyId || '') : '*'; if (ls(LS_DMCAMP) !== id) setDmCamp(id); ksRender(); });
  wrap('renderDMKeyStats', () => ksRender());
  wrap('switchPage', () => { if (S.open) render(); if (D.open && !$('page-dm')?.classList.contains('active')) dmToggle(false); });
  wrap('previewCharacterSheet', () => { close(); apply(); });
  wrap('exitPreviewMode', () => apply());
  wrap('toggleThemePicker', () => themeRow());
  // the 3D dice are got ready a few seconds after a sheet opens, once it has gone quiet
  let warmT = 0; const warmDice = () => { clearTimeout(warmT); warmT = setTimeout(() => { if (S.on && is3d() && typeof currentChar !== 'undefined' && currentChar && Dice3D.warm) Dice3D.warm(S.colour); }, 2500); };
  wrap('enterApp', () => { if (S.open) render(); flushOutbox(); warmDice(); });

  function boot() { apply(); flushOutbox(); }
  // a different sheet (or none) is open: its own dice settings
  if (typeof onSheetPrefsChange === 'function') onSheetPrefsChange(() => {
    const wasOn = S.on; loadPrefs(); hideAsk();
    if (!S.on && wasOn) { close(); hideCard(); if (window.Dice3D) Dice3D.clear(); }
    if (document.body) apply();
    if (S.open) render();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
