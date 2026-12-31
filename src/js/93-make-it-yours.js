// ═══════════════════════════════════════════════════════════════════════
// MAKE IT YOURS (31 Dec 2026)
// Everything the sheet works out can be changed by hand, for this character only:
//   currentChar.mine.num  { save_dex: { add: 1 }, ac: { set: 18 } }      any number: something extra, or a fixed value
//   currentChar.mine.atk  { 'fire bolt': {...} }                          an attack the sheet lists: name, to hit, DC, damage, notes, hidden
//   currentChar.mine.own  [{ id, name, ... }]                             attacks of your own
//   currentChar.mine.res  { id: { add: 1, rec: 'short' } }                uses of a feature
//   currentChar.mine.txt  { 'feat:Alert': '...' }                         the wording of a feature, feat or spell
//   currentChar.mine.feat [{ id, name, from, text }]                      features of your own
//   weapon.ov / weapon.wov                                                the same for one weapon, and its type, properties and mastery
// What the sheet worked out is always kept beside it, so "Back to normal" is one tap away.
// ═══════════════════════════════════════════════════════════════════════
const MakeItYours = (() => {
  'use strict';
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'], ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const C = () => (typeof currentChar !== 'undefined' ? currentChar : null), sg = n => (n < 0 ? '-' : '+') + Math.abs(n), int = v => { const n = parseInt(String(v ?? '').replace('\u2212', '-'), 10); return Number.isFinite(n) ? n : null; };
  const M = () => { const c = C(); if (!c) return {}; if (!c.mine || typeof c.mine !== 'object') c.mine = {}; return c.mine; }, look = k => (C()?.mine || {})[k];
  const part = (k, list) => { const m = M(); if (!m[k]) m[k] = list ? [] : {}; return m[k]; };
  let raw = false; const seen = {};           // seen: what the sheet itself worked out, by key

  // ── numbers ──
  function num(key, auto) { seen[key] = auto; const e = raw ? null : look('num')?.[key]; if (!e) return auto; return int(e.set) != null ? int(e.set) : (Number(auto) || 0) + (int(e.add) || 0); }
  const changed = key => { const e = look('num')?.[key]; return !!e && (int(e.set) != null || !!int(e.add)); };
  function cell(id, key, signed) {
    const el = $(id); if (!el) return; const t = el.textContent.trim(), auto = int((/[+\-\u2212]?\d+/.exec(t) || [])[0]); if (auto == null) return;
    const v = num(key, auto); if (!changed(key)) return;
    el.textContent = t.replace(/[+\-\u2212]?\d+/, signed ? sg(v) : String(v)); el.classList.add('mx-on'); el.title = `${el.title ? el.title + ' \u00b7 ' : ''}Changed by you: ${signed ? sg(v) : v}`;
  }
  const after = (name, fn) => { const o = window[name]; if (typeof o !== 'function') return; const f = function () { const r = o.apply(this, arguments); try { const x = fn(r, arguments); if (x !== undefined) return x; } catch (e) { console.warn('[yours]', name, e); } return r; }; return f; };
  { const f = after('getProf', r => C() ? num('prof', r) : r); if (f) window.getProf = getProf = f; }
  { const f = after('calcAC', r => num('ac', r)); if (f) window.calcAC = calcAC = f; }
  { const f = after('calcACBreakdown', r => { if (!r || !C()) return; const v = num('ac', r.total); return changed('ac') ? { ...r, total: v, formula: `${r.formula} \u00b7 Changed by you: ${v}` } : r; }); if (f) window.calcACBreakdown = calcACBreakdown = f; }
  { const f = after('_sfxSpeed', r => num('speed', r)); if (f) window._sfxSpeed = _sfxSpeed = f; }
  { const f = after('calcConcentrationSave', r => { if (!r || !C()) return; const e = look('num')?.save_con, v = num('conc', int(e?.set) != null ? r.total : r.total + (raw ? 0 : int(e?.add) || 0)); return { ...r, total: v, totalStr: sg(v) }; }); if (f) window.calcConcentrationSave = calcConcentrationSave = f; }
  { const f = after('renderSavesBlock', () => AB.forEach(a => cell('save-val-' + a, 'save_' + a, true))); if (f) window.renderSavesBlock = renderSavesBlock = f; }
  { const f = after('renderSkillsBlock', () => SKILLS.forEach(s => cell('skill-val-' + s.key, 'skill_' + s.key, true))); if (f) window.renderSkillsBlock = renderSkillsBlock = f; }
  { const f = after('recalcQuickStats', () => {
      ['qs-init', 'disp-init'].forEach(i => cell(i, 'init', true));
      // a change to Perception reaches passive Perception too, unless that has its own
      const pp = $('qs-pp'), e = look('num')?.skill_perception; if (pp && e && !changed('pp') && seen.skill_perception != null) { const d = num('skill_perception', seen.skill_perception) - seen.skill_perception; if (d) pp.textContent = (int(pp.textContent) || 0) + d; }
      cell('qs-pp', 'pp'); cell('qs-carry', 'carry'); }); if (f) window.recalcQuickStats = recalcQuickStats = f; }
  const spellAb = () => { try { return getPrimarySpellcasting()?.ability || null; } catch (e) { return null; } }, mod = a => { const k = a === 'spell' ? spellAb() : a; return k ? abilityMod(getAbilities()[k] ?? 10) : 0; };
  for (const [fn, key, base] of [['getSpellDCBonus', 'sdc', 8], ['getSpellAtkBonus', 'satk', 0]]) {
    const f = after(fn, r => { if (!C()) return; const now = base + getProf() + mod('spell') + (r || 0); return (r || 0) + num(key, now) - now; }); if (!f) continue;
    window[fn] = f; if (fn === 'getSpellDCBonus') getSpellDCBonus = f; else getSpellAtkBonus = f;
  }
  // Advantage given by hand
  const adv = (key, L) => look('num')?.[key]?.adv && Array.isArray(L) ? [...L, 'set by you'] : L;
  { const f = after('getSkillAdvantageSources', (r, a) => adv('skill_' + a[0], r)); if (f) window.getSkillAdvantageSources = getSkillAdvantageSources = f; }
  { const f = after('getSaveAdvantageSources', (r, a) => adv('save_' + a[0], r)); if (f) window.getSaveAdvantageSources = getSaveAdvantageSources = f; }

  // ── uses of a feature ──
  const REC = [['', 'Usual rest'], ['short', 'Short Rest'], ['long', 'Long Rest'], ['long1', 'Long Rest, 1 on a Short'], ['dawn', 'Dawn'], ['none', 'By hand only']], res = id => raw ? null : look('res')?.[id];
  const rmax = (id, n) => { const e = res(id), v = Number(n) || 0; return e && int(e.add) && v > 0 ? Math.max(1, v + int(e.add)) : n; };
  const rrec = d => { const e = res(d?.id); if (!e?.rec) return d; const o = { ...d, recovery: e.rec === 'long1' ? 'long' : e.rec, partialShortRest: e.rec === 'long1' }; delete o.srFrom; return o; };
  { const f = after('getResourceMax', (r, a) => rmax(a[0]?.id, r)); if (f) window.getResourceMax = getResourceMax = f; }
  { const f = after('getWildShapeUsesMax', r => rmax('wild_shape', r)); if (f) window.getWildShapeUsesMax = getWildShapeUsesMax = f; }
  { const f = after('buildAllResourceDefs', r => r.map(rrec)); if (f) window.buildAllResourceDefs = buildAllResourceDefs = f; }
  { const o = renderResourceEntry; window.renderResourceEntry = renderResourceEntry = function (d, ...x) { return o.call(this, rrec(d), ...x); }; }
  { const f = after('renderResourceTracker', () => { (window._pdfResourceRows || []).forEach((r, i, L) => { const e = res(r.id); if (e?.rec) L[i] = { ...r, recovery: e.rec === 'long1' ? 'long' : e.rec }; }); }); if (f) window.renderResourceTracker = renderResourceTracker = f; }
  function uses() {
    raw = true; try { const had = new Set(), out = []; buildAllResourceDefs().forEach(d => { if (!d || ['display', 'modal-button', 'toggle'].includes(d.type) || d.isCustom) return; const lv = d._resClass ? getClassLevelCount(d._resClass) : getLevel(), n = String(d.name || d.label || d.id);
      if (lv < (d.minLevel || 1) && d.minLevel !== 0) return; const mx = Number(getResourceMax(d, lv, getProf())) || 0; if (mx <= 0 || mx > 99 || had.has(n)) return; had.add(n); out.push({ id: d.id, name: n, max: mx, linked: !!d.linkedField }); }); return out; } catch (e) { return []; } finally { raw = false; }
  }

  // ── one attack ──
  // r: { name, kind: 'hit'|'save'|'none', save, num: { m: 'auto'|'calc'|'set', ab, pb, v, add }, dmg: { m: 'auto'|'set', t, ab }, plus, sub, note, hide }
  const DICE = /\d+d\d+/i;
  function flat(t, n) {      // "2d6+1 Fire" and 3 -> "2d6+4 Fire"; "5 Fire" and 3 -> "8 Fire"
    t = String(t || '').trim(); if (!n) return t; if (!t) return String(n);
    if (DICE.test(t)) return t.replace(/(\d+d\d+)(?:\s*([+\-\u2212])\s*(\d+)(?!\d*\s*d\d))?/i, (m, d, s, b) => { const v = (b ? (s === '+' ? +b : -b) : 0) + n; return d + (v ? sg(v) : ''); });
    return /^-?\d+/.test(t) ? t.replace(/^-?\d+/, x => Math.max(0, +x + n)) : `${t} ${sg(n)}`;
  }
  const join = (t, p) => { p = String(p || '').trim(); if (!p) return t; return /^[+\-\u2212]?\s*\d+$/.test(p) ? flat(t, int(p.replace(/\s/g, ''))) : `${t}${t ? ' + ' : ''}${p.replace(/^\+\s*/, '')}`; };
  const pen = () => { try { return exhaustionD20Penalty() || 0; } catch (e) { return 0; } };
  // auto: { kind, n, dmg }, what the sheet has
  function work(r, auto = {}) {
    const kind = r.kind || auto.kind || 'hit', N = r.num || {}, own = N.m === 'calc' || ((N.m || 'auto') === 'auto' && (auto.n == null || auto.kind !== kind)); let n = null;
    if (kind !== 'none') n = N.m === 'set' && int(N.v) != null ? int(N.v) : (own ? (kind === 'save' ? 8 : 0) + mod(N.ab || (spellAb() ? 'spell' : 'str')) + (N.pb === false ? 0 : getProf()) - (kind === 'hit' ? pen() : 0) : auto.n) + (int(N.add) || 0);
    const D = r.dmg || {}; let dmg = D.m === 'set' || D.t && D.m !== 'auto' ? flat(D.t, D.ab ? mod(D.ab) : 0) : auto.dmg || ''; dmg = join(dmg, r.plus);
    return { kind, n, dmg, save: r.save || auto.save || 'dex' };
  }
  const says = w => [w.kind === 'hit' ? `${sg(w.n)} to hit` : w.kind === 'save' ? `DC ${w.n} ${ABN[w.save] || ''} save` : '', w.dmg ? `${w.dmg}${/damage/i.test(w.dmg) ? '' : ' damage'}` : ''].filter(Boolean).join(', ') || 'No roll';
  const used = r => !!r && !!(r.name || r.kind || r.plus || r.sub || r.note || r.hide || r.dmg?.m === 'set' || r.num && (r.num.m && r.num.m !== 'auto' || int(r.num.add)));

  // weapons go through the sheet's own sum, so Quick Play, the PDF and the dice agree with it
  const split = t => { const m = /(\d+)d(\d+)(?:\s*([+\-\u2212])\s*(\d+)(?!\d*\s*d\d))?\s*([A-Za-z]+)?/.exec(String(t || '')); return m ? { count: +m[1], die: +m[2], flat: m[4] ? (m[3] === '+' ? +m[4] : -m[4]) : 0, type: m[5] || '', rest: String(t).slice(m.index + m[0].length).trim() } : null; };
  { const o = calcWeaponAttack; window.calcWeaponAttack = calcWeaponAttack = function (entry) {
      const W = entry?.wov; let r, i = -2, was;
      if (W) { i = entry.weaponKey ? SRD_WEAPONS.findIndex(w => w.key === entry.weaponKey) : -1; was = SRD_WEAPONS[i];
        const base = was || { key: entry.weaponKey ?? null, name: entry.name || 'Weapon', type: 'Simple', list: 'melee', damage: { count: 1, die: 4, type: '' }, properties: [] };
        const now = { ...base, ...Object.fromEntries(Object.entries({ list: W.list, range: W.range, properties: W.props, mastery: W.mastery, versatile_die: W.vd }).filter(([, v]) => v !== undefined && v !== null)) };
        if (W.range !== undefined && W.range !== null) delete now.thrown_range; if (i >= 0) SRD_WEAPONS[i] = now; else SRD_WEAPONS.push(now); }
      try { r = o.apply(this, arguments); } finally { if (W) { if (i >= 0) SRD_WEAPONS[i] = was; else SRD_WEAPONS.pop(); } }
      if (W?.mastery && !entry.weaponKey && r) (r.notes = r.notes || []).unshift('Mastery: ' + W.mastery[0].toUpperCase() + W.mastery.slice(1));
      const v = entry?.ov; if (!r || raw || !used(v)) return r;
      const auto = r.saveDC ? { kind: 'save', n: r.saveDC, dmg: r.dmgStr } : { kind: 'hit', n: r.atkBonus, dmg: r.dmgStr }, x = work(v, auto);
      if (x.kind === 'save') { r.saveDC = x.n; if (v.kind) r.saveLabel = x.save.toUpperCase() + ' Save'; r.saveBreakdown = `Changed by you: DC ${x.n}`; } else { delete r.saveDC; if (v.kind) delete r.saveLabel; r.atkBonus = x.n ?? r.atkBonus; }
      if (x.dmg !== r.dmgStr) { r.dmgStr = x.dmg; const p = split(x.dmg); if (p) { r.dmgCount = p.count; r.dmgDie = p.die; if (p.type) r.dmgType = p.type.toLowerCase(); r.dmgBonus = p.flat - (r.abilMod || 0) - (entry.damageBonus || 0); r._rest = p.rest; } }
      r._mine = true; return r;
    }; }
  { const f = after('buildWeaponAttackBreakdown', (r, a) => a[1]?._mine ? `${r.replace(/ = [+\-\u2212]?\d+ to hit$/, '')} \u00b7 Changed by you: ${sg(a[1].atkBonus)} to hit` : r); if (f) window.buildWeaponAttackBreakdown = buildWeaponAttackBreakdown = f; }
  { const f = after('buildWeaponDamageBreakdown', (r, a) => a[1]?._mine ? `Changed by you: ${a[1].dmgStr}` : r); if (f) window.buildWeaponDamageBreakdown = buildWeaponDamageBreakdown = f; }
  // Quick Play writes a weapon's dice itself: anything after the first dice goes along
  if (typeof _qpFormula === 'function') { const f = after('_qpFormula', (r, a) => { const e = C()?.weapons?.[a[0]?.idx]; if (!e?.ov) return r; const t = calcWeaponAttack(e)._rest; return t ? `${r} ${t}` : r; }); if (f) window._qpFormula = _qpFormula = f; }

  // ── the attack list ──
  const lab = (st, re) => re.test(st.parentElement?.querySelector('.attack-stat-label')?.textContent || st.nextElementSibling?.textContent || '');
  function rowsOf(body) { const n = {}; return [...body.querySelectorAll('.attack-name')].filter(e => !e.closest('.fa-row,.mx-own')).map(nameEl => {
    const row = nameEl.closest('.attack-row') || nameEl.parentElement.parentElement, nm = nameEl.textContent.trim(), b = row.querySelector('button[onclick*="openWeaponEdit("]'); let key = nm.toLowerCase(); n[key] = (n[key] || 0) + 1; if (n[key] > 1) key += '#' + n[key];
    return { row, nameEl, nm, key, weapon: b ? int(/openWeaponEdit\((\d+)/.exec(b.getAttribute('onclick'))[1]) : null }; }); }
  function read(row) {      // what the sheet's row says
    const st = [...row.querySelectorAll('.attack-stat')], h = st.find(s => lab(s, /to hit/i)), d = st.find(s => /^\s*DC\s*\d/.test(s.textContent)), g = st.filter(s => lab(s, /dam|dmg|at lv/i)).pop(), sv = /\b(STR|DEX|CON|INT|WIS|CHA)\b[^\n]{0,6} ?Save/i.exec(row.textContent);
    const v = (h || d) && int((/[+\-\u2212]?\d+/.exec((h || d).textContent) || [])[0]);
    return { kind: d ? 'save' : h ? 'hit' : 'none', n: v ?? null, save: sv ? sv[1].toLowerCase() : 'dex', dmg: g && g.textContent.trim() !== '-' ? g.textContent.trim() : '', el: h || d, dEl: g, all: st };
  }
  const autos = {};
  const pencil = (key, nm) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mx-ed'; b.title = `Change ${nm}`; b.setAttribute('aria-label', b.title); b.onclick = e => { e.stopPropagation(); e.preventDefault(); edit(key); }; return b; };
  function dress(x) {
    const a = read(x.row), r = look('atk')?.[x.key]; autos[x.key] = { kind: a.kind, n: a.n, save: a.save, dmg: a.dmg, name: x.nm, sub: x.row.querySelector('.attack-sub')?.textContent.replace(/\s+/g, ' ').trim() || '' }; x.nameEl.dataset.was = x.nm;
    const sub = x.row.querySelector('.attack-sub');
    if (used(r)) {
      const w = work(r, a); if (r.hide) { const box = x.row.parentElement.id === 'attacks-panel-body' ? x.row : x.row; box.style.display = 'none'; box.dataset.hid = '1'; box.classList.add('mx-hid'); return x; }
      if (r.name) x.nameEl.textContent = r.name;
      const slot = a.el || a.all.find(s => s !== a.dEl);
      if (slot && (r.kind || used({ num: r.num }))) { const l = slot.parentElement.querySelector('.attack-stat-label'); slot.textContent = w.kind === 'none' ? '-' : w.kind === 'save' ? 'DC ' + w.n : a.kind === 'hit' ? slot.textContent.replace(/[+\-\u2212]?\d+/, sg(w.n)) : sg(w.n); if (l && w.kind !== a.kind) l.textContent = w.kind === 'save' ? 'DC' : w.kind === 'hit' ? 'To Hit' : '\u00a0'; slot.parentElement.title = 'Changed by you'; slot.classList.add('mx-on'); }
      if (a.dEl && w.dmg !== a.dmg) { a.all.filter(s => lab(s, /unhurt/i)).forEach(s => { if (r.dmg?.m === 'set') { s.nextElementSibling?.remove(); s.remove(); } else s.textContent = join(s.textContent.trim(), r.plus); }); a.dEl.textContent = w.dmg || '-'; a.dEl.parentElement.title = 'Changed by you'; a.dEl.classList.add('mx-on'); }
      if (sub) sub.classList.add('mx-sub');      // the words "spell attack" would still roll the number the sheet had
      if (sub && r.sub) sub.textContent = r.sub; else if (sub && r.kind === 'save' && !/save/i.test(sub.textContent)) sub.append(` \u00b7 ${w.save.toUpperCase()} Save`);
      if (r.note) { const n = document.createElement('div'); n.className = 'mx-note'; n.textContent = r.note; (sub || x.nameEl).after(n); }
    }
    if (sub) sub.append(pencil(x.key, x.nameEl.textContent.trim()));
    return x;
  }
  function ownRow(r) {
    const w = work(r), el = document.createElement('div'); el.className = 'attack-row mx-own'; el.style.cssText = 'background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);display:grid;grid-template-columns:minmax(120px,auto) 1fr auto auto;gap:0 8px;align-items:center;padding:5px 8px;margin-bottom:3px;cursor:pointer';
    el.title = 'Click to change'; el.onclick = e => { if (!e.target.closest('.attack-stat,button')) edit('own:' + r.id); };
    el.innerHTML = `<div><div class="attack-name">${esc(r.name || 'Attack')}</div><div class="attack-sub">${esc([r.sub, w.kind === 'save' ? w.save.toUpperCase() + ' Save' : ''].filter(Boolean).join(' \u00b7 '))}</div></div>
      <div class="attack-row-desc" style="font-family:var(--font-body);font-size:max(11px,var(--fmin,0px));color:var(--text2);padding:0 12px;line-height:1.4">${esc(r.note || '')}</div>
      ${w.kind === 'none' ? '<div></div>' : `<div style="text-align:center"><div class="attack-stat">${w.kind === 'save' ? 'DC ' + w.n : sg(w.n)}</div><div class="attack-stat-label">${w.kind === 'save' ? 'DC' : 'To Hit'}</div></div>`}
      ${w.dmg ? `<div style="text-align:center"><div class="attack-stat" style="font-size:max(11px,var(--fmin,0px))">${esc(w.dmg)}</div><div class="attack-stat-label">Damage</div></div>` : '<div></div>'}`;
    el.querySelector('.attack-sub').append(pencil('own:' + r.id, r.name)); return el;
  }
  { const f = after('renderAttacksPanel', () => {
      const body = $('attacks-panel-body'); if (!body || !C()) return; for (const k in autos) delete autos[k];
      const L = rowsOf(body).filter(x => x.weapon == null).map(dress), hid = L.filter(x => x.row.classList.contains('mx-hid')); rowsOf(body).forEach(x => { if (x.weapon != null) { const n = C().weapons[x.weapon]?.ov?.note; if (n) { const d = document.createElement('div'); d.className = 'mx-note'; d.textContent = n; x.row.querySelector('.attack-sub')?.after(d); } } });
      const add = body.querySelector('.add-row-btn'), own = look('own') || []; if (!add) return;
      if (own.length) { [...body.children].filter(e => /^No weapons equipped/.test(e.textContent)).forEach(e => e.remove()); own.forEach(r => body.insertBefore(ownRow(r), add)); }
      if (hid.length) { const h = document.createElement('div'); h.className = 'mx-hidden'; h.append('Hidden: '); hid.forEach((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.nm; b.title = 'Show it again'; b.onclick = () => { const r = part('atk')[x.key]; delete r.hide; if (!used(r)) delete part('atk')[x.key]; done(); }; if (i) h.append(', '); h.append(b); }); body.insertBefore(h, add); }
      const b = document.createElement('button'); b.className = 'add-row-btn mx-add'; b.type = 'button'; b.textContent = '+ Add your own attack'; b.style.cssText = 'margin-top:6px;width:100%'; b.onclick = () => edit('own:'); add.after(b);
    }); if (f) window.renderAttacksPanel = renderAttacksPanel = f; }
  // Quick Play lists the attacks from here; a renamed cantrip is still that cantrip
  if (typeof cmCantripRows === 'function') { const o = cmCantripRows; window.cmCantripRows = cmCantripRows = function () { const L = o.apply(this, arguments), back = {}; document.querySelectorAll('#attacks-panel-body .attack-name[data-was]').forEach(e => { back[e.textContent.trim()] = e.dataset.was; });
      const hid = new Set([...document.querySelectorAll('#attacks-panel-body .mx-hid .attack-name')].map(e => e.textContent.trim()));
      const out = L.filter(r => !hid.has(r.name)).map(r => { const sp = !r.key && back[r.name] !== r.name && SRD_SPELL_LIST.find(x => x.name === back[r.name]); return sp ? { ...r, key: sp.key, range: sp.range || '', desc: sp.desc || '' } : r; });
      (look('own') || []).forEach(r => { const w = work(r), m = /^(.*?)\s+([A-Z][a-z]+)$/i.exec(w.dmg); out.push({ name: r.name || 'Attack', key: '', sub: [r.sub, w.kind === 'save' ? w.save.toUpperCase() + ' Save' : ''].filter(Boolean).join(' \u00b7 '), range: '', hit: w.kind === 'save' ? 'DC ' + w.n : w.kind === 'hit' ? sg(w.n) : '-', dc: w.kind === 'save', dmg: m ? m[1] : w.dmg, alt: '', type: m ? m[2] : '', desc: r.note || '' }); });
      return out; }; }
  // the PDF and the summary
  { const f = after('pdfCollectCharacter', D => { if (!D?.attacks) return D; D.attacks = D.attacks.map(a => { const k = a.name.toLowerCase(), r = look('atk')?.[k]; if (!used(r)) return a; if (r.hide) return null; const w = work(r, autos[k] || {}), p = split(w.dmg); return { ...a, name: r.name || a.name, hit: w.kind === 'save' ? 'DC ' + w.n : w.kind === 'hit' ? sg(w.n) : '-', dmg: w.dmg.replace(/\s+[A-Za-z]+$/, '') || a.dmg, type: p?.type || a.type, notes: r.note || a.notes }; }).filter(Boolean);
      (look('own') || []).forEach(r => { const w = work(r), p = split(w.dmg); D.attacks.push({ name: r.name || 'Attack', ability: '', range: r.sub || '', prof: true, hit: w.kind === 'save' ? 'DC ' + w.n : w.kind === 'hit' ? sg(w.n) : '-', dmg: p && !p.rest ? w.dmg.replace(/\s+[A-Za-z]+$/, '') : w.dmg, type: p && !p.rest ? p.type : '', notes: [w.kind === 'save' ? w.save.toUpperCase() + ' save' : '', r.note].filter(Boolean).join('; ') }); }); return D; }); if (f) window.pdfCollectCharacter = pdfCollectCharacter = f; }

  // ── windows ──
  const st = document.createElement('style'); st.textContent = `.mx-ed{border:0;background:none;color:var(--text3);cursor:pointer;padding:0 6px;margin-left:2px;font:inherit;line-height:1.2;border-radius:6px}.mx-ed::before{content:"\\270E"}.mx-ed:hover,.mx-ed:focus-visible{color:var(--text);background:color-mix(in srgb,var(--text) 10%,transparent)}
#attacks-panel-body .mx-hid{display:none!important}.mx-on{color:var(--blue)!important}.mx-note{font-family:var(--font-body);font-size:max(11px,var(--fmin,0px));color:var(--text2);margin-top:2px;white-space:pre-wrap}.mx-hidden{font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3);margin:8px 0 2px}.mx-hidden button{border:0;background:none;color:var(--text2);text-decoration:underline;cursor:pointer;font:inherit;padding:2px}
.mx-f{display:grid;gap:14px;font-family:var(--font-ui)}.mx-f p{margin:0;color:var(--text2);font-size:max(12px,var(--fmin,0px));line-height:1.45}.mx-f label.mx-l{display:grid;gap:4px;font-size:max(12px,var(--fmin,0px));color:var(--text2);min-width:0}.mx-f :is(input:not([type=checkbox]),select,textarea){width:100%;box-sizing:border-box;min-height:38px;background:var(--bg2);color:var(--text);border:1px solid var(--border2,var(--border));border-radius:var(--radius,6px);padding:6px 10px;font:inherit;font-size:max(13px,var(--fmin,0px))}.mx-f textarea{min-height:70px;resize:vertical}
.mx-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end}.mx-f fieldset{border:0;border-top:1px solid var(--border);margin:0;padding:12px 0 0;display:grid;gap:10px;min-width:0}.mx-f legend{float:left;width:100%;padding:0;font-weight:600;color:var(--text);font-size:max(13px,var(--fmin,0px))}.mx-f label.mx-c{display:flex;gap:8px;align-items:center;min-height:38px;font-size:max(13px,var(--fmin,0px));color:var(--text2);cursor:pointer}
.mx-now{background:var(--bg3);border-radius:var(--radius,6px);padding:10px 12px;color:var(--text);font-size:max(14px,var(--fmin,0px))}.mx-now b{font-weight:600}.mx-now small{display:block;color:var(--text3);font-size:max(12px,var(--fmin,0px));margin-top:2px}.mx-b{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.mx-b .btn-primary{width:auto;margin:0;padding:9px 22px}.mx-b .sp{flex:1}
.mx-t{width:100%;border-collapse:collapse;font-size:max(13px,var(--fmin,0px))}.mx-t th{font-weight:500;color:var(--text3);text-align:left;padding:4px 6px;font-size:max(12px,var(--fmin,0px))}.mx-t td{padding:4px 6px;border-top:1px solid var(--border);color:var(--text)}.mx-t td.n{color:var(--text2);white-space:nowrap}.mx-t td.i{width:86px}.mx-t td.a{width:44px;text-align:center}.mx-t td.w{width:170px}.mx-f .mx-t input:not([type=checkbox]),.mx-f .mx-t select{min-height:34px;padding:4px 8px;text-align:center}.mx-t tr.on td:first-child{color:var(--blue)}
.mx-props{display:flex;flex-wrap:wrap;gap:2px 16px}.mx-win .modal-box{max-width:620px;max-height:calc(90vh / var(--zoom,1));overflow-y:auto}.mx-tools{display:flex;gap:4px;margin-left:auto}@media(max-width:560px){.mx-t td.i{width:66px}.mx-t td.w{width:120px}.mx-t td,.mx-t th{padding:4px 3px}}`;
  document.head.appendChild(st);
  function win(id, title, html) { let m = $(id); if (!m) { m = document.createElement('div'); m.id = id; m.className = 'modal-overlay hidden mx-win'; document.body.appendChild(m); } m.innerHTML = `<div class="modal-box"><div class="modal-title"><span>${esc(title)}</span><button type="button" class="modal-close" aria-label="Close" onclick="closeModal('${id}')">\u2715</button></div>${html}</div>`; openModal(id, true); return m; }
  function done(msg) { try { recalcAll(); } catch (e) { console.warn('[yours]', e); } try { renderSpellStats(); } catch (e) {} try { window.shpHead?.(); window.mRefresh?.(); } catch (e) {} try { if (window._qpOpen?.()) renderQuickPlay(); } catch (e) {} debouncedSave(); if (msg) toast(msg, 'ok'); }
  const opt = (L, v) => L.map(([k, t]) => `<option value="${esc(k)}"${String(v ?? '') === String(k) ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const abil = first => [...(first ? [['', first]] : []), ...(spellAb() ? [['spell', `Spellcasting (${ABN[spellAb()]})`]] : []), ...AB.map(a => [a, ABN[a]])];

  // the fields for how an attack rolls; `auto` is what the sheet has, null for an attack of your own
  function fields(r, auto) {
    const N = r.num || {}, D = r.dmg || {}, kind = r.kind || auto?.kind || 'hit', word = kind === 'save' ? 'Save DC' : 'To hit', has = auto && auto.kind === kind && auto.n != null, m = N.m === 'set' || N.m === 'calc' ? N.m : has ? 'auto' : 'calc', v = has ? (kind === 'save' ? 'DC ' + auto.n : sg(auto.n)) : '';
    return `<fieldset><legend>How it works</legend><div class="mx-r"><label class="mx-l">What happens<select data-k="kind">${opt([['hit', 'You roll to hit'], ['save', 'The target makes a save'], ['none', 'No roll, it just works']], kind)}</select></label>${kind === 'save' ? `<label class="mx-l">Which save<select data-k="save">${opt(AB.map(a => [a, ABN[a]]), r.save || auto?.save || 'dex')}</select></label>` : ''}</div>
      ${kind === 'none' ? '' : `<div class="mx-r"><label class="mx-l">${word}<select data-k="num.m">${opt([...(has ? [['auto', `As the sheet has it (${v})`]] : []), ['calc', 'From an ability I pick'], ['set', 'A number I type']], m)}</select></label>
      ${m === 'set' ? `<label class="mx-l">${word}<input type="number" data-k="num.v" value="${esc(N.v ?? (has ? auto.n : ''))}"></label>` : ''}${m === 'calc' ? `<label class="mx-l">Ability<select data-k="num.ab">${opt(abil(), N.ab || (spellAb() ? 'spell' : 'str'))}</select></label>` : ''}${m === 'set' ? '' : `<label class="mx-l">Extra (+ or \u2212)<input type="number" data-k="num.add" placeholder="0" value="${esc(N.add || '')}"></label>`}</div>${m === 'calc' ? `<label class="mx-c"><input type="checkbox" data-k="num.pb"${N.pb === false ? '' : ' checked'}> Add your Proficiency Bonus (+${getProf()})</label>` : ''}`}</fieldset>
      <fieldset><legend>Damage</legend><div class="mx-r">${auto ? `<label class="mx-l">Damage<select data-k="dmg.m">${opt([['auto', auto.dmg ? `As the sheet has it (${auto.dmg})` : 'None'], ['set', 'My own dice']], D.m || 'auto')}</select></label>` : ''}
      ${!auto || D.m === 'set' ? `<label class="mx-l">Dice and type<input data-k="dmg.t" placeholder="2d6 fire" value="${esc(D.t || '')}"></label><label class="mx-l">Add a modifier<select data-k="dmg.ab">${opt(abil('None'), D.ab)}</select></label>` : ''}<label class="mx-l">Extra damage<input data-k="plus" placeholder="2 or 1d6 cold" value="${esc(r.plus || '')}"></label></div></fieldset>`;
  }
  const put = (o, path, v) => { const [a, b] = path.split('.'); if (b) { o[a] = o[a] || {}; o[a][b] = v; } else o[a] = v; };
  const grab = el => el.type === 'checkbox' ? el.checked : el.value;
  let E = null;       // the open editor: { key, r, auto, own }
  function edit(key, start) {
    const own = key.startsWith('own:'), id = key.slice(4), src = own ? (look('own') || []).find(x => x.id === id) : look('atk')?.[key];
    E = { key, own, isNew: own && !src, auto: own ? null : autos[key] || {}, r: JSON.parse(JSON.stringify(src || start || {})) }; paint(true);
  }
  function paint(fresh) {
    const { r, auto, own } = E, body = `<div class="mx-f"><div class="mx-now" role="status"></div><div class="mx-r"><label class="mx-l">Name<input data-k="name" maxlength="80" placeholder="${esc(auto?.name || 'Dragon\u2019s breath')}" value="${esc(r.name || (own ? '' : auto.name) || '')}"></label><label class="mx-l">Range and action<input data-k="sub" maxlength="120" placeholder="Bonus Action, 60 ft" value="${esc(r.sub || (own ? '' : auto.sub) || '')}"></label></div>
      ${fields(r, auto)}<label class="mx-l">Notes<textarea data-k="note" maxlength="2000">${esc(r.note || '')}</textarea></label>
      <div class="mx-b"><button type="button" class="btn-primary" data-a="save">Save</button>${own ? (E.isNew ? '' : '<button type="button" class="tbtn" data-a="del" style="color:var(--red)">Delete</button>') : `${used(look('atk')?.[E.key]) ? '<button type="button" class="tbtn" data-a="reset">Back to normal</button>' : ''}<button type="button" class="tbtn" data-a="hide">Hide from the list</button>`}</div></div>`;
    const m = fresh ? win('mx-attack', own ? (E.isNew ? 'Your own attack' : 'Change your attack') : `Change ${auto.name || 'attack'}`, body) : $('mx-attack'); if (!fresh) m.querySelector('.mx-f').outerHTML = body;
    say(); m.oninput = m.onchange = ev => { const k = ev.target.dataset.k; if (!k) return; put(E.r, k, grab(ev.target)); if (ev.type === 'change' && /^(kind|num\.m|dmg\.m)$/.test(k)) { paint(); m.querySelector(`[data-k="${k}"]`)?.focus(); } else say(); };
    m.onclick = ev => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a) act(a); };
  }
  function say() { const w = work(E.r, E.auto || {}), n = $('mx-attack').querySelector('.mx-now'), a = E.auto, h = `<b>${esc(E.r.name || a?.name || 'New attack')}:</b> ${esc(says(w))}${a && says(w) !== says(work({}, a)) ? `<small>Normally ${esc(says(work({}, a)))}</small>` : ''}`; if (n._h !== h) { n._h = h; n.innerHTML = h; } }
  function tidy(r, auto) {      // only what differs from the sheet is kept
    const o = JSON.parse(JSON.stringify(r)); if (auto) { if ((o.name || '').trim() === auto.name) delete o.name; if ((o.sub || '').trim() === auto.sub) delete o.sub; if (o.kind === auto.kind) delete o.kind; if (o.dmg?.m !== 'set') delete o.dmg; if (o.num && !used({ num: o.num })) delete o.num; if (o.save && !o.kind && o.save === auto.save) delete o.save; }
    for (const k of ['name', 'sub', 'note', 'plus']) { if (typeof o[k] === 'string') o[k] = o[k].trim(); if (!o[k]) delete o[k]; } return o;
  }
  function act(a) {
    const nm = E.r.name || E.auto?.name || 'Attack';
    if (E.own) { const L = part('own', true), id = E.key.slice(4), i = L.findIndex(x => x.id === id);
      if (a === 'del') { if (!confirm(`Delete ${nm}?`)) return; L.splice(i, 1); } else { const r = tidy(E.r); if (!r.name) { toast('Give it a name first', 'warn'); $('mx-attack').querySelector('[data-k=name]').focus(); return; } r.id = id || 'a' + Date.now().toString(36); if (i >= 0) L[i] = r; else L.push(r); } }
    else { const L = part('atk'); if (a === 'reset') delete L[E.key]; else { const r = tidy(E.r, E.auto); if (a === 'hide') r.hide = true; if (used(r)) L[E.key] = r; else delete L[E.key]; } }
    closeModal('mx-attack'); done(a === 'reset' ? `${E.auto.name} is back to normal` : a === 'hide' ? `${nm} is hidden. Bring it back from the end of the attack list.` : a === 'del' ? `${nm} deleted` : `${nm} saved`);
  }

  // ── the weapon window: the same fields, and what kind of weapon it is ──
  const cap = s => String(s).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()); let W = null;
  const PROPS = ['finesse', 'light', 'heavy', 'reach', 'thrown', 'two_handed', 'versatile', 'loading', 'ammunition'], MAST = ['cleave', 'graze', 'nick', 'push', 'sap', 'slow', 'topple', 'vex'];
  function draft(noOv) { const v = i => $(i)?.value, e = { weaponKey: v('wm-weapon-key') || null, name: v('wm-name'), attackBonus: int(v('wm-attack-bonus')) || 0, damageBonus: int(v('wm-damage-bonus')) || 0, damageLines: _wmDamageLinesAutoFilled ? null : _wmDamageLines.filter(l => l.count && l.die), abilityOverride: v('wm-ability-override') || null, proficient: $('wm-proficient').checked, unarmedSource: int(v('wm-unarmed-source')) || 0, wov: wov(), versatileMode: W.e?.versatileMode, pactWeapon: W.e?.pactWeapon };
    if (e.damageLines && !e.damageLines.length) e.damageLines = null; if (!noOv) e.ov = W.r; return e; }
  const base = () => SRD_WEAPONS.find(w => w.key === $('wm-weapon-key').value) || null;
  function wov() { const w = W.w, b = base(), o = {}; if (!w) return undefined; if (w.list && w.list !== (b ? (b.list === 'melee' ? 'melee' : 'ranged') : 'melee')) o.list = w.list; if (w.range != null && w.range !== (b?.range || '')) o.range = w.range; if (w.props && [...w.props].sort().join() !== [...(b?.properties || [])].sort().join()) o.props = w.props; if (w.mastery != null && w.mastery !== (b?.mastery || '')) o.mastery = w.mastery; if (w.props?.includes('versatile') && !b?.versatile_die) o.vd = 10; return Object.keys(o).length ? o : undefined; }
  function wpaint(full) {
    const host = $('mx-weapon'); if (!host || !W) return; let auto = { kind: 'hit', n: 0, dmg: '' }, now = ''; const b = base(), w = W.w || {}, open = host.querySelector('details')?.open || !!wov();
    try { const c = calcWeaponAttack(draft(true)); auto = c.saveDC ? { kind: 'save', n: c.saveDC, dmg: c.dmgStr } : { kind: 'hit', n: c.atkBonus, dmg: c.dmgStr }; now = says(work(W.r, auto)); } catch (e) {} W.auto = auto;
    const top = `<b>This weapon:</b> ${esc(now)}${now !== says(work({}, auto)) ? `<small>Normally ${esc(says(work({}, auto)))}</small>` : ''}`;
    // only what changed is redrawn: a redraw under the pointer would swallow the tap
    if (!full && host.firstChild) { const n = host.querySelector('.mx-now'); if (n._h !== top) { n._h = top; n.innerHTML = top; } const a = host.querySelector('[data-k="num.m"] option[value=auto]'), d = host.querySelector('[data-k="dmg.m"] option[value=auto]'); if (a) a.textContent = `As the sheet has it (${auto.kind === 'save' ? 'DC ' + auto.n : sg(auto.n)})`; if (d) d.textContent = `As the sheet has it (${auto.dmg})`; return; }
    host.innerHTML = `<div class="mx-f"><div class="mx-now">${top}</div>${fields(W.r, auto)}
      <details${open ? ' open' : ''}><summary style="cursor:pointer;min-height:32px">Weapon type, range, properties and mastery</summary><fieldset style="margin-top:8px"><div class="mx-r"><label class="mx-l">Type<select data-w="list">${opt([['melee', 'Melee'], ['ranged', 'Ranged']], w.list || (b && b.list !== 'melee' ? 'ranged' : 'melee'))}</select></label><label class="mx-l">Range<input data-w="range" placeholder="5 ft" value="${esc(w.range ?? b?.range ?? '')}"></label><label class="mx-l">Mastery<select data-w="mastery">${opt([['', 'None'], ...MAST.map(m => [m, cap(m)])], w.mastery ?? b?.mastery ?? '')}</select></label></div>
      <div class="mx-props">${PROPS.map(p => `<label class="mx-c"><input type="checkbox" data-p="${p}"${(w.props || b?.properties || []).includes(p) ? ' checked' : ''}> ${cap(p)}</label>`).join('')}</div></fieldset></details><div class="mx-b"><button type="button" class="tbtn" data-a="wreset">Undo my changes to this weapon</button></div></div>`; host.querySelector('.mx-now')._h = top;
  }
  function wopen(e) {
    const m = $('weapon-edit-modal'); if (!m) return; let host = $('mx-weapon');
    if (!host) { host = document.createElement('div'); host.id = 'mx-weapon'; $('wm-damage-lines-list').parentElement.after(host);
      m.addEventListener('input', ev => { const t = ev.target; if (W && t.dataset.k && t.tagName !== 'SELECT') put(W.r, t.dataset.k, grab(t)); });
      m.addEventListener('change', ev => { const t = ev.target; if (!W) return; if (t.dataset.k) put(W.r, t.dataset.k, grab(t)); else if (t.dataset.w) (W.w = W.w || {})[t.dataset.w] = t.value; else if (t.dataset.p) (W.w = W.w || {}).props = [...host.querySelectorAll('[data-p]')].filter(x => x.checked).map(x => x.dataset.p); else if (t.id === 'wm-weapon-key') W.w = null; const all = t.id === 'wm-weapon-key' || /^(kind|num\.m|dmg\.m)$/.test(t.dataset.k || ''); setTimeout(() => wpaint(all), 0); });
      m.addEventListener('click', ev => { if (ev.target.closest('[data-a=wreset]')) { W.r = {}; W.w = null; wpaint(true); } else if (ev.target.closest('#weapon-edit-modal button,#weapon-edit-modal [onclick*="removeWeaponDamageLine"]') && !ev.target.closest('.btn-primary')) setTimeout(() => wpaint(), 0); }); }
    W = { e, r: JSON.parse(JSON.stringify(e?.ov || {})), w: e?.wov ? { list: e.wov.list, range: e.wov.range, props: e.wov.props, mastery: e.wov.mastery } : null }; if (W.r.note) delete W.r.note; host.innerHTML = ""; wpaint(true);
  }
  { const f = after('openWeaponEdit', (r, a) => { wopen(C()?.weapons?.[a[0]]); }); if (f) window.openWeaponEdit = openWeaponEdit = f; }
  { const f = after('openAddWeapon', () => { wopen(null); }); if (f) window.openAddWeapon = openAddWeapon = f; }
  { const o = applyWeaponModal; window.applyWeaponModal = applyWeaponModal = async function () {
      const c = C(), at = _weaponEditIdx, was = at != null ? c?.weapons?.[at] : null, n = c?.weapons?.length || 0, r = W ? tidy(W.r, W.auto) : null, w = W ? wov() : undefined, out = await o.apply(this, arguments), e = at != null ? c.weapons[at] : c.weapons.length > n ? c.weapons[n] : null;
      if (!e || e === was) return out; if (r && used(r)) e.ov = r; else delete e.ov; if (w) e.wov = w; else delete e.wov;
      if (was) for (const k in was) if (!(k in e) && k !== 'ov' && k !== 'wov') e[k] = was[k];          // what the window doesn't show stays with the weapon
      done(); return out; }; }

  // ── the numbers window ──
  function numbers(at) {
    const c = C(); if (!c) return; try { recalcAll(); renderSpellStats(); } catch (e) {} const e = look('num') || {}, R = look('res') || {}, S = v => v == null ? '' : sg(v);
    const row = (k, n, v, a) => `<tr data-n="${k}"${e[k] ? ' class="on"' : ''}><td>${esc(n)}</td><td class="n">${esc(v)}</td><td class="i"><input type="number" data-f="add" aria-label="${esc(n)}: extra" placeholder="0" value="${esc(e[k]?.add ?? '')}"></td><td class="i"><input type="number" data-f="set" aria-label="${esc(n)}: set to" value="${esc(e[k]?.set ?? '')}"></td>${a === undefined ? '' : `<td class="a">${a ? `<input type="checkbox" data-f="adv" aria-label="${esc(n)}: Advantage"${e[k]?.adv ? ' checked' : ''}>` : ''}</td>`}</tr>`;
    const table = (id, t, L, a) => `<fieldset id="mx-${id}"><legend>${t}</legend><table class="mx-t"><thead><tr><th></th><th>Normal</th><th>Extra</th><th>Set to</th>${a ? '<th title="Advantage">Adv.</th>' : ''}</tr></thead><tbody>${L.join('')}</tbody></table></fieldset>`;
    const cast = !!spellAb(), U = uses();
    const m = win('mx-numbers', 'Change the numbers', `<div class="mx-f"><p>Leave a box empty to let the sheet work it out. \u201cExtra\u201d is added on top and keeps growing with your level. \u201cSet to\u201d replaces the number.</p>
      ${table('main', 'Main numbers', [row('ac', 'Armor Class', seen.ac), row('init', 'Initiative', S(seen.init)), row('speed', 'Speed', seen.speed), row('prof', 'Proficiency Bonus', S(seen.prof)), row('pp', 'Passive Perception', seen.pp), row('carry', 'Carrying capacity (lb)', seen.carry), ...(cast ? [row('sdc', 'Spell save DC', seen.sdc), row('satk', 'Spell attack', S(seen.satk))] : [])])}
      ${table('saves', 'Saving throws', [...AB.map(a => row('save_' + a, ABN[a], S(seen['save_' + a]), true)), row('conc', 'Concentration', S(seen.conc), false)], true)}
      ${table('skills', 'Skills', SKILLS.map(s => row('skill_' + s.key, s.name, S(seen['skill_' + s.key]), true)), true)}
      ${U.length ? `<fieldset id="mx-uses"><legend>Uses of your features</legend><table class="mx-t"><thead><tr><th></th><th>Normal</th><th>Extra</th><th>Comes back</th></tr></thead><tbody>${U.map(u => `<tr data-u="${esc(u.id)}"${R[u.id] ? ' class="on"' : ''}><td>${esc(u.name)}</td><td class="n">${u.max}</td><td class="i"><input type="number" data-f="add" aria-label="${esc(u.name)}: extra uses" placeholder="0" value="${esc(R[u.id]?.add ?? '')}"></td><td class="w">${u.linked ? '' : `<select data-f="rec" aria-label="${esc(u.name)}: comes back">${opt(REC, R[u.id]?.rec || '')}</select>`}</td></tr>`).join('')}</tbody></table></fieldset>` : ''}
      <p>Ability scores and Hit Point maximum can be typed straight onto the sheet. Spell slots have their own window: <button type="button" class="tbtn" data-a="slots">Change spell slots</button></p>
      <div class="mx-b"><button type="button" class="btn-primary" data-a="save">Save</button><button type="button" class="tbtn" data-a="clear">Clear every change here</button></div></div>`);
    m.onclick = ev => { const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'slots') { closeModal('mx-numbers'); openSlotOverrideModal(); return; }
      if (a === 'clear') { m.querySelectorAll('.mx-t input').forEach(i => { if (i.type === 'checkbox') i.checked = false; else i.value = ''; }); m.querySelectorAll('.mx-t select').forEach(s => { s.value = ''; }); toast('Cleared. Press Save to keep it that way.', 'info'); return; }
      const o = {}, q = {}; m.querySelectorAll('tr[data-n],tr[data-u]').forEach(tr => { const g = f => tr.querySelector(`[data-f=${f}]`), r = {}; const ad = int(g('add')?.value), se = int(g('set')?.value); if (ad) r.add = ad; if (se != null) r.set = se; if (g('adv')?.checked) r.adv = true; if (g('rec')?.value) r.rec = g('rec').value; if (Object.keys(r).length) (tr.dataset.n ? o : q)[tr.dataset.n || tr.dataset.u] = r; });
      const mm = M(); mm.num = o; mm.res = q; closeModal('mx-numbers'); done('Numbers saved'); };
    if (at) setTimeout(() => $('mx-' + at)?.scrollIntoView({ block: 'start' }), 60);
  }
  // a pencil on the boxes these numbers belong to, and a line in the menus
  function hook(id, at, what) { const p = $(id)?.closest('.panel'), t = p?.querySelector('.panel-title'); if (!t || t.querySelector('.mx-ed')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'mx-ed'; b.title = `Change ${what}`; b.setAttribute('aria-label', b.title); b.onclick = e => { e.stopPropagation(); numbers(at); };
    const last = t.querySelector('button'); if (last) last.before(b); else t.append(b); }
  hook('saves-block', 'saves', 'your saving throws'); hook('skills-block', 'skills', 'your skills'); hook('resource-tracker-body', 'uses', 'how many uses you have');
  { const t = $('ms-spellcasting-wrap')?.querySelector('.panel-title'); if (t && !t.querySelector('.mx-ed')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mx-ed'; b.title = 'Change your spell DC and attack'; b.setAttribute('aria-label', b.title); b.onclick = e => { e.stopPropagation(); numbers('main'); }; t.append(b); } }
  { const m = $('tb-more-menu'); if (m) { const b = document.createElement('button'); b.className = 'tbtn'; b.setAttribute('role', 'menuitem'); b.textContent = '\u270E Change the numbers'; b.onclick = () => { tbMoreClose(); numbers(); }; m.prepend(b); } }

  // ── wording, for this character ──
  const OK = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'P', 'UL', 'OL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'DIV', 'SPAN', 'H3', 'H4', 'HR']), tidyText = new Map();
  function clean(t) {       // a character file can come from someone else: plain formatting only
    t = String(t); if (!/<[a-z!\/]/i.test(t)) return t; if (tidyText.has(t)) return tidyText.get(t);
    const d = new DOMParser().parseFromString(t, 'text/html'); [...d.body.querySelectorAll('*')].forEach(e => { if (!OK.has(e.tagName)) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|MATH|TEMPLATE)$/i.test(e.tagName)) e.remove(); else e.replaceWith(...e.childNodes); return; } [...e.attributes].forEach(a => { if (a.name !== 'colspan' && a.name !== 'rowspan') e.removeAttribute(a.name); }); });
    const o = d.body.innerHTML; tidyText.set(t, o); return o;
  }
  const mineText = k => { const t = look('txt')?.[k]; return typeof t === 'string' && t.trim() ? clean(t) : null; };
  { const o = getEffectiveText; window.getEffectiveText = getEffectiveText = function (k) { const t = k && !raw ? mineText(k) : null; return t != null ? t : o.apply(this, arguments); }; }
  let tKey = null;
  window.openTextOverrideModal = openTextOverrideModal = function (k, label, text) { if (!C()) return; tKey = k; $('tov-modal-title').textContent = label || 'Change the wording'; $('tov-textarea').value = text || ''; $('tov-reset-btn').style.display = mineText(k) != null ? '' : 'none'; $('tov-status').textContent = ''; openModal('text-override-modal', true); };
  function words(msg) { closeModal('text-override-modal'); try { populateFeaturesTab(); } catch (e) {} try { if (_spellDetailKey) { const sp = SRD_SPELL_LIST.find(s => s.key === _spellDetailKey); if (sp) renderSpellDetailBody(sp, getSpellDetailCurrentLevel(sp)); } } catch (e) {} done(msg); }
  window.saveTextOverride = saveTextOverride = async () => { if (!tKey) return; const t = $('tov-textarea').value; if (t.trim()) part('txt')[tKey] = t; else delete part('txt')[tKey]; words('Wording saved for this character'); };
  window.resetTextOverride = resetTextOverride = async () => { if (!tKey) return; delete part('txt')[tKey]; words('Back to the original wording'); };

  // ── features of your own ──
  function feature(id) {
    const L = part('feat', true), f = L.find(x => x.id === id) || {}, m = win('mx-feature', f.id ? 'Change your feature' : 'Your own feature', `<div class="mx-f"><label class="mx-l">Name<input id="mxf-name" maxlength="80" value="${esc(f.name || '')}"></label><label class="mx-l">Where it comes from<input id="mxf-from" maxlength="80" placeholder="A gift, training, a homebrew class" value="${esc(f.from || '')}"></label><label class="mx-l">What it does<textarea id="mxf-text" style="min-height:150px" maxlength="8000">${esc(f.text || '')}</textarea></label>
      <p>If it has limited uses, add a counter with \u201cAdd Custom Resource\u201d on the main sheet. If it is an attack, use \u201cAdd your own attack\u201d.</p><div class="mx-b"><button type="button" class="btn-primary" data-a="save">Save</button>${f.id ? '<button type="button" class="tbtn" data-a="del" style="color:var(--red)">Delete</button>' : ''}</div></div>`);
    m.onclick = ev => { const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return; const i = L.findIndex(x => x.id === f.id);
      if (a === 'del') { if (!confirm(`Delete ${f.name}?`)) return; L.splice(i, 1); } else { const o = { id: f.id || 'f' + Date.now().toString(36), name: $('mxf-name').value.trim(), from: $('mxf-from').value.trim(), text: $('mxf-text').value.trim() }; if (!o.name) { toast('Give it a name first', 'warn'); $('mxf-name').focus(); return; } if (i >= 0) L[i] = o; else L.push(o); }
      closeModal('mx-feature'); try { populateFeaturesTab(); } catch (e) {} done(a === 'del' ? 'Feature deleted' : 'Feature saved'); };
  }
  { const f = after('populateFeaturesTab', () => {
      const el = $('feat-unified-list'); if (!el || !C()) return; const L = look('feat') || []; let box = $('mx-features'); if (!box) { box = document.createElement('div'); box.id = 'mx-features'; el.before(box); }
      box.innerHTML = L.map(x => `<div class="panel" style="margin-bottom:8px"><div class="panel-title" style="gap:8px"><span>${esc(x.name)}</span><span style="color:var(--text3);font-weight:400">${esc(x.from || 'Your own')}</span><button type="button" class="mx-ed" data-id="${esc(x.id)}" title="Change ${esc(x.name)}" aria-label="Change ${esc(x.name)}"></button></div><div style="font-family:var(--font-body);line-height:1.55;color:var(--text2);white-space:pre-wrap">${esc(x.text)}</div></div>`).join('') + '<button type="button" class="add-row-btn" style="width:100%;margin:0 0 12px" data-id="">+ Add your own feature</button>';
      box.onclick = ev => { const b = ev.target.closest('[data-id]'); if (b) feature(b.dataset.id); };
      if (Array.isArray(window._pdfFeatureEntries)) L.forEach(x => window._pdfFeatureEntries.push({ name: x.name, text: x.text || '', sourceType: 'Class', meta: x.from || 'Your own', kind: '' }));
    }); if (f) window.populateFeaturesTab = populateFeaturesTab = f; }

  // ── a spell on the attack list ──
  { const f = after('renderSpellDetailBody', (r, a) => {
      const sp = a[0], b = $('spell-detail-body'); if (!sp || !b || !C()) return; const t = String(sp.descFull || sp.desc || ''), sv = /\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i.exec(t), at = /spell attack/i.test(t), dm = /(\d+d\d+(?:\s*\+\s*\d+)?)\s+(\w+)\s+damage/i.exec(t); if (!sv && !at && !dm) return;
      const d = document.createElement('div'); d.style.cssText = 'margin-top:14px'; const x = document.createElement('button'); x.type = 'button'; x.className = 'tbtn'; x.textContent = '+ Add to my attacks'; x.title = 'Put this spell on your attack list, with numbers you can change';
      x.onclick = () => { closeModal('spell-detail-modal'); edit('own:', { name: sp.name, sub: [sp.range, sp.level ? 'Level ' + sp.level : 'Cantrip'].filter(Boolean).join(', '), kind: at ? 'hit' : sv ? 'save' : 'none', save: sv ? sv[1].slice(0, 3).toLowerCase() : 'dex', num: { m: 'calc', ab: spellAb() ? 'spell' : 'int' }, dmg: { m: 'set', t: dm ? `${dm[1]} ${dm[2]}` : '' } }); }; d.append(x); b.append(d);
    }); if (f) window.renderSpellDetailBody = renderSpellDetailBody = f; }

  window.miyNumbers = numbers;
  return { edit, numbers, feature, work, flat, join, clean };
})();
