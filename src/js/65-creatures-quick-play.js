// Forms a content module can add (none are built in)
function _ttForms() { return []; }
function titanTabWanted() { return _ttForms().length > 0; }
function renderTitanFormBlock() { return ''; }
// ═══════════════════════════════════════════════════════════════════════
// CREATURES IN QUICK PLAY AND THE PDFs (step 84, 7 Dec 2026)
// Wild Shape forms, Titan Forms, familiars / companions, summons, magen and a
// simulacrum, the same way everywhere:
//  - Every creature is drawn as a creature card (the Summon / Companion look).
//    Companion, summon and magen cards come straight from their tabs, so the
//    numbers match what the player sees there (HP formulas, Primal Bond...).
//    Wild Shape forms get a card here with the 2024 rules applied: the beast's
//    Str/Dex/Con, your Int/Wis/Cha, your saving throw and skill proficiencies,
//    temporary HP equal to your Druid level (three times it in Circle of the
//    Moon, with AC 13 + Wis at least).
//  - crModel(card) reads any creature card into one plain stat block, which
//    the Quick Play PDF and the full PDF both print.
//  - Quick Play gets a Wild Shape card (uses, the rules, each known form) and
//    a Companions & Summons card (the creature cards themselves, with their HP).
// ═══════════════════════════════════════════════════════════════════════
const _cmE = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const _cmSign = n => (n >= 0 ? '+' : '') + n;
const _cmMod = v => Math.floor(((parseInt(v, 10) || 10) - 10) / 2);
const _CM_AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'], _CM_ABN = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

const _cmCRText = v => ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[+v] || String(v);
window._cmCRText = _cmCRText;
// ── Wild Shape: what applies to every form ──
function cmWildInfo() {
  if (!currentChar || typeof getWildShapeUsesMax !== 'function') return null;
  const max = getWildShapeUsesMax(); if (!max) return null;
  const lv = (typeof getClassLevelCount === 'function' ? getClassLevelCount('druid') : 0) || 0;
  const moon = typeof isMoonDruid === 'function' && isMoonDruid();
  const used = parseInt(currentChar._wsUsesUsed, 10) || 0;
  const temp = moon ? 3 * lv : lv;
  const rules = ed14() ? [
    `Action${moon ? ' or bonus action' : ''}: take the form of a beast you have seen before, for up to ${Math.max(1, Math.floor(lv / 2))} hour${Math.floor(lv / 2) > 1 ? 's' : ''}. ${lv >= 20 ? 'No limit on uses.' : 'Both uses come back on a Short or Long Rest.'}`,
    `Highest CR: ${_cmCRText(getWildShapeMaxCR())}${lv < 4 ? ', with no flying or swimming speed' : lv < 8 ? ', with no flying speed' : ''}.`,
    'You take on the beast\'s Hit Points. When it drops to 0 you return to your own form, and any damage left over carries over to you.',
    'You use the beast\'s statistics and keep your alignment, personality, and Intelligence, Wisdom and Charisma scores. You also keep your skill and saving throw proficiencies.',
    lv >= 18 ? 'Beast Spells: you can cast many of your druid spells in any shape.' : 'You can\'t cast spells, but you keep concentrating on one you already cast.'
  ] : [
    `Bonus Action: take a form you know for up to ${Math.max(1, Math.floor(lv / 2))} hour${Math.floor(lv / 2) > 1 ? 's' : ''}. You get one use back on a Short Rest and all of them on a Long Rest.`,
    `You keep your own Hit Points and gain <b>${temp} Temporary Hit Points</b>${moon ? ' (three times your Druid level, Circle Forms)' : ' (your Druid level)'}.`,
    'You use the form\'s Strength, Dexterity and Constitution and keep your own Intelligence, Wisdom and Charisma, your skill and saving throw proficiencies, class features, languages and feats. You can\'t cast spells, but concentration isn\'t broken.',
    moon ? 'Circle Forms: your AC is 13 + your Wisdom modifier if that is higher than the form\'s.' : '',
    'Leave the form early as a Bonus Action. You also leave it if you have the Incapacitated condition or die.'
  ].filter(Boolean);
  return { max, used, left: Math.max(0, max - used), maxCR: getWildShapeMaxCR(), lv, moon, temp, rules,
    known: (currentChar._wsKnownForms || []).map(k => WILD_SHAPE_BEASTS.find(b => b.key === k)).filter(Boolean),
    knownMax: typeof getWildShapeKnownFormsMax === 'function' ? getWildShapeKnownFormsMax() : null };
}
window.cmWildInfo = cmWildInfo;

// a Wild Shape form as a creature card, with your own numbers where the rules say so
function cmWildCardHTML(b, W, opts) {
  opts = opts || {};
  W = W || cmWildInfo() || { temp: 0, moon: false };
  if (ed14()) W = Object.assign({}, W, { temp: parseInt(b.hp, 10) || 0 });   // 2014: the beast's own Hit Points, kept as Temporary HP
  const abs = getAbilities(), pb = getProf();
  const bs = b.scores || [10, 10, 10, 10, 10, 10];
  const sc = [bs[0], bs[1], bs[2], abs.int ?? 10, abs.wis ?? 10, abs.cha ?? 10];
  const md = sc.map(_cmMod);
  const sp = currentChar.save_profs || {}, skp = currentChar.skill_profs || {}, ske = currentChar.skill_expert || {};
  const abil = sc.map((v, i) => { const sv = md[i] + (sp[_CM_AB[i]] ? pb : 0);
    return `<div><div class="crc-ab">${_CM_ABN[i]}</div><div class="crc-sc">${v}</div><div class="crc-md">${crChk(md[i], _CM_ABN[i])}</div><div class="crc-svl">Save <b class="${sp[_CM_AB[i]] ? 'prof' : ''}">${crSave(sv, _CM_ABN[i])}</b></div></div>`; }).join('');
  // skills: the better of the form's own and yours (your proficiency, the form's scores)
  const skills = (typeof SKILLS !== 'undefined' ? SKILLS : []).map(s => {
    const i = _CM_AB.indexOf(s.ability), mine = skp[s.key] || ske[s.key] ? md[i] + pb * (ske[s.key] ? 2 : 1) : null;
    const its = b.skills && b.skills[s.key] !== undefined ? +b.skills[s.key] : null;
    if (mine === null && its === null) return null;
    return `${s.name} ${_cmSign(Math.max(mine ?? -99, its ?? -99))}`;
  }).filter(Boolean);
  const ac = W.moon ? Math.max(+b.ac || 0, 13 + md[4]) : b.ac;
  const acNote = W.moon && 13 + md[4] > (+b.ac || 0) ? '<span class="crc-vn">13 + Wis</span>' : '';
  const bpb = b.proficiencyBonus || 2;
  const atk = a => {
    const m = a.ability === 2 ? _cmMod(bs[1]) : _cmMod(bs[0]), bonus = a.hit ?? m + bpb;
    const dice = String(a.dmg || '').replace(/^(\d+d\d+)/, `$1${m ? _cmSign(m) : ''}`);
    const range = String(a.range || '').replace(/^Melee\s*\(?/i, '').replace(/\)$/, '');
    const ranged = /^Ranged/i.test(a.range || '');
    return `<div class="crc-entry"><strong>${_cmE(a.name)}.</strong> ${crAtk(bonus, `${ranged ? 'Ranged' : 'Melee'} Attack Roll: ${_cmSign(bonus)}`)}, ${ranged ? 'range' : 'reach'} ${_cmE(range.replace(/^Ranged\s*\(?/i, '') || '5 ft')}. <em>Hit:</em> ${a.condition ? _cmE(a.condition) : _cmE(dice) + ' damage'}.${a.desc ? ' ' + _cmE(a.desc) : ''}</div>`;
  };
  const entry = t => `<div class="crc-entry"><strong>${_cmE(t.name)}.</strong> ${_cmE(t.desc)}</div>`;
  const multi = (b.actions || []).filter(t => /^multiattack/i.test(t.name)), acts = (b.actions || []).filter(t => !/^multiattack/i.test(t.name));
  const flyBlocked = /fly/i.test(b.speed || '') && typeof canWildShapeFly === 'function' && !canWildShapeFly();
  const active = currentChar._wsForm === b.key;
  const ctrl = opts.controls === false ? '' : active
    ? `<button class="tbtn" onclick="cmWildLeave()">Leave form</button>`
    : `<button class="btn-primary" ${W.left <= 0 || flyBlocked ? 'disabled' : ''} title="${flyBlocked ? 'Flying forms need Druid level 8' : W.left <= 0 ? 'No Wild Shape uses left' : 'Spend one Wild Shape use'}" onclick="cmWildAssume('${_cmE(b.key)}')">Assume form</button>`;
  return `<div class="panel crc cm-wild${active ? ' tt-on' : ''}" data-wild="${_cmE(b.key)}">
    <div class="crc-body">
      <div class="crc-head"><div><div class="crc-name">${_cmE(b.name)}${active ? ' <span class="tt-badge">Current form</span>' : ''}</div>
        <div class="crc-sub">${_cmE(b.size)} Beast · CR ${_cmE(typeof crFraction === 'function' ? crFraction(b) : b.cr)}${flyBlocked ? ' · flying forms from Druid level 8' : ''}</div></div>
        <div class="crc-ctrl">${ctrl}</div></div>
      <div class="crc-vitals">
        <div class="crc-tile"><div class="crc-v">${_cmE(ac)}${acNote}</div><div class="crc-k">AC</div></div>
        <div class="crc-tile" title="Initiative (Dexterity modifier)"><div class="crc-v">${crInitRoll(bs[1])}</div><div class="crc-k">Init</div></div>
        <div class="crc-tile"><div class="crc-v">+${W.temp}</div><div class="crc-k">Temp HP</div></div>
        <div class="crc-tile"><div class="crc-v">${cmSpeedHTML(String(b.speed || '').split(',')[0])}</div><div class="crc-k">Speed</div></div>
      </div>
      <div class="crc-abil">${abil}</div>
      <div class="crc-props">
        <strong>Speed</strong> ${b.speed ? cmSpeedHTML(b.speed) : '-'}<br>
        ${skills.length ? `<strong>Skills</strong> ${_cmE(skills.join(', '))}<br>` : ''}
        <strong>Senses</strong> ${_cmE(b.senses || '-')}<br>
        <strong>Hit Points</strong> ${ed14() ? `the beast's ${W.temp}, kept as Temporary HP. At 0 the form ends and any extra damage carries over to you` : `your own, plus ${W.temp} temporary`}
      </div>
      ${(b.traits || []).length ? `<div class="crc-h">Traits</div>${b.traits.map(entry).join('')}` : ''}
      ${(b.attacks || []).length || (b.actions || []).length ? `<div class="crc-h">Actions</div>${multi.map(entry).join('')}${(b.attacks || []).map(atk).join('')}${acts.map(entry).join('')}` : ''}
    </div></div>`;
}
window.cmWildCardHTML = cmWildCardHTML;
function cmWildAssume(k) {
  if (!currentChar || window._previewMode) return;
  const W = cmWildInfo(); if (!W || W.left <= 0) { toast && toast('No Wild Shape uses left', 'error'); return; }
  currentChar._wsUsesUsed = W.used + 1; currentChar._wsForm = k; currentChar._titanForm = null;
  // Temp HP doesn't stack: the higher amount stays (as when a Titan Form is assumed)
  const _b = ed14() ? WILD_SHAPE_BEASTS.find(x => x.key === k) : null, had = parseInt(currentChar.hp_temp) || 0, now = _b ? parseInt(_b.hp, 10) || 0 : Math.max(had, W.temp); currentChar.hp_temp = now;
  document.querySelectorAll('[data-key="hp_temp"]').forEach(e => { e.value = now; }); { const box = document.getElementById('hp-temp'); if (box) box.value = now; }
  if (typeof debouncedSave === 'function') debouncedSave();
  try { renderResourceTracker(); } catch (e) {}
  _cmRefresh(true);
  const b = WILD_SHAPE_BEASTS.find(x => x.key === k);
  if (typeof toast === 'function') toast(`${b ? b.name : 'Wild Shape'}: ${now} Temp HP${had > W.temp ? ' (you already had more)' : ''}`, 'ok');
}
function cmWildLeave() { if (!currentChar) return; currentChar._wsForm = null; if (typeof debouncedSave === 'function') debouncedSave(); _cmRefresh(true); }
window.cmWildAssume = cmWildAssume; window.cmWildLeave = cmWildLeave;


// ── speed bonuses you keep in Wild Shape / Titan Form (Speedy and other feats: your Speed, i.e. walking) ──
function cmSpeedBoost() {
  if (!currentChar) return null;
  const total = parseInt(currentChar._featSpeedBonus, 10) || 0; if (!total) return null;
  const parts = []; let counted = 0;
  try { if (typeof _qpHasFeat === 'function' && _qpHasFeat('Speedy')) { parts.push('+10 ft Speedy'); counted += 10; } } catch (e) {}
  try { (typeof _feOwnedDefs === 'function' ? _feOwnedDefs() : []).forEach(o => { if (o.def && o.def.speed) { parts.push(`+${o.def.speed} ft ${(SRD_FEATS[o.key] || {}).name || o.name || o.key}`); counted += o.def.speed; } }); } catch (e) {}
  if (counted < total) parts.push(`+${total - counted} ft (feats)`);
  return { total, label: parts.join(', ') };
}
function cmSpeedHTML(speed, esc) {
  esc = esc || _cmE;
  const s = String(speed ?? ''), bst = cmSpeedBoost();
  const m = /^(\s*)(\d+)(\s*ft\.?)/i.exec(s);
  if (!bst || !m) return esc(s);
  return `${m[1]}<span class="cm-boost" title="${esc(bst.label)} (you keep your feats in this form)">${+m[2] + bst.total}${esc(m[3])}</span>${esc(s.slice(m[0].length))}`;
}
function cmSpeedText(speed) {
  const s = String(speed ?? ''), bst = cmSpeedBoost(), m = /^(\s*)(\d+)(\s*ft\.?)/i.exec(s);
  return bst && m ? m[1] + (+m[2] + bst.total) + m[3] + s.slice(m[0].length) : s;
}
window.cmSpeedBoost = cmSpeedBoost; window.cmSpeedHTML = cmSpeedHTML; window.cmSpeedText = cmSpeedText;

// ── cantrip attacks, as Main Sheet > Attacks shows them ──
function cmCantripRows() {
  if (!currentChar) return [];
  try { renderAttacksPanel(); } catch (e) {}
  const body = document.getElementById('attacks-panel-body'); if (!body) return [];
  const rows = [];
  body.querySelectorAll('.attack-row').forEach(r => {
    if (!r.querySelector('.attack-type-badge.cantrip')) return;
    const name = _cmTxt(r.querySelector('.attack-name')), sub = _cmTxt(r.querySelector('.attack-sub'));
    let hit = '', dmg = '', alt = '';
    r.querySelectorAll('.attack-stat').forEach(st => { const lab = _cmTxt(st.nextElementSibling).toUpperCase(), v = _cmTxt(st);
      if (/TO HIT|^DC$/.test(lab)) hit = v; else if (/UNHURT/.test(lab)) alt = v.replace(/\s+[A-Za-z]+$/, ''); else if (/DAMAGE|EFFECT|HEAL/.test(lab)) dmg = v; });
    const sp = SRD_SPELL_LIST.find(x => x.name === name) || {};
    const dm = /^(.*?)\s+([A-Z][a-z]+(?:\/[A-Z][a-z]+)*)$/.exec(dmg);
    rows.push({ name, key: sp.key || '', sub, range: sp.range || '', hit, dc: /^DC/.test(hit), dmg: dm ? dm[1] : dmg, alt, type: dm ? dm[2] : '', desc: sp.desc || '' });
  });
  return rows;
}
window.cmCantripRows = cmCantripRows;
// crit for a cantrip attack: every die at its maximum, then roll them again
function cmCantripCrit(dmg) {
  const m = /^(\d+)d(\d+)\s*(?:([+\-])\s*(\d+))?/.exec(String(dmg).replace(/\s+/g, ' ').replace(/ ?([+\-]) ?/g, '$1').replace(/^(\d+d\d+)([+\-])/, '$1 $2'));
  const mm = /^(\d+)d(\d+)(?:\s*([+\-])\s*(\d+))?/.exec(String(dmg).replace(/\s+/g, ''));
  if (!mm) return '';
  const max = +mm[1] * +mm[2] + (mm[3] ? (mm[3] === '-' ? -1 : 1) * +mm[4] : 0);
  return `${max} + ${mm[1]}d${mm[2]}`;
}
window.cmCantripCrit = cmCantripCrit;

// ── the creature cards from the Companion and Summon tabs ──
function _cmRenderTabs() {
  const run = n => { try { if (typeof window[n] === 'function') window[n](); } catch (e) { console.warn('[creatures]', n, e); } };
  const out = { companion: false, summons: false };
  if (typeof getActiveCompanionDef === 'function' && getActiveCompanionDef()) { run('renderCompanionTab'); out.companion = true; }
  const magen = typeof getMagenList === 'function' ? getMagenList().length : 0;
  if ((currentChar._activeSummons || []).length || magen) { run('renderSummonTab'); out.summons = true; }
  return out;
}
// the cards as HTML (for Quick Play): ids taken off so the tabs keep theirs
function cmCreatureCardsHTML() {
  if (!currentChar) return [];
  const t = _cmRenderTabs(), out = [];
  const take = (sel, tag) => document.querySelectorAll(sel).forEach(el => {
    const c = el.cloneNode(true);
    c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); c.removeAttribute('id');
    c.querySelectorAll('details').forEach(d => d.removeAttribute('open'));
    c.classList.add('cm-card'); c.dataset.cmTag = tag;
    out.push({ tag, html: c.outerHTML, name: (el.querySelector('.crc-name')?.textContent || '').trim() });
  });
  if (t.companion) take('#page-companion .crc', 'Companion');
  if (t.summons) { take('#summon-stat-block > .crc', 'Summon'); take('#summon-stat-block #summon-magen-block .crc', 'Magen'); }
  return out;
}
window.cmCreatureCardsHTML = cmCreatureCardsHTML;

// ── reading a creature card into one plain stat block ──
const _cmTxt = el => (el ? (el.innerText || el.textContent || '') : '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
function crModel(card, tag) {
  const body = card.querySelector('.crc-body') || card;
  const m = { tag: tag || card.dataset.cmTag || '', name: '', sub: '', ac: '', acNote: '', init: '', hp: null, speed: '', abil: [], props: [], notes: [], sections: [] };
  const nameEl = body.querySelector('.crc-name');
  if (nameEl) { const c = nameEl.cloneNode(true); c.querySelectorAll('.tt-badge').forEach(x => x.remove()); m.name = _cmTxt(c); }
  m.sub = _cmTxt(body.querySelector('.crc-sub'));
  body.querySelectorAll('.crc-vitals > .crc-tile').forEach(tile => {
    const kids = [...tile.children].filter(x => !x.matches('.crc-hpctl, button, input'));
    const vEl = tile.querySelector('.crc-v') || kids[0], kEl = tile.querySelector('.crc-k') || kids[1];
    const k = _cmTxt(kEl).toUpperCase(), vClone = vEl ? vEl.cloneNode(true) : null;
    const vn = vClone && vClone.querySelector('.crc-vn'); const vnote = vn ? _cmTxt(vn) : ''; if (vn) vn.remove();
    const v = _cmTxt(vClone);
    const rest = kids.filter(x => x !== vEl && x !== kEl).map(_cmTxt).filter(t => t && !/^(\+ Heal|− Dmg|⟳)/.test(t));
    if (/^(AC|ARMOU?R CLASS)/.test(k)) { m.ac = v.replace(/\s+/g, ' '); m.acNote = vnote; }
    else if (/^INIT/.test(k)) m.init = v;
    else if (/HP|HIT POINTS/.test(k) || /^\d+\s*\/\s*\d+$/.test(v.replace(/\s+/g, ' ')) || tile.querySelector('[onclick*="HPDelta"], [onclick*="HPChange"]')) {
      const kn = /HP|HIT POINTS/.test(k) ? '' : _cmTxt(kEl);
      const hm = /(\d+)\s*\/\s*(\d+)/.exec(v.replace(/\n/g, ' '));
      const tmpIn = tile.querySelector('input[onchange*="TempHP"], input[oninput*="TempHP"]');
      m.hp = hm ? { cur: +hm[1], max: +hm[2] } : { text: v };
      if (/TEMP/.test(k)) m.hp = { temp: v };
      m.hp.note = [kn, ...rest].filter(t => t && !/^TEMP HP/i.test(t) && !/^(\+ Heal|− Dmg|⟳)/.test(t)).join(' ');
      if (tmpIn && +tmpIn.value) m.hp.tempNow = +tmpIn.value;
    } else if (/SPEED/.test(k)) { if (!m.speed) m.speed = v; }
    else if (v) m.props.push([kEl ? _cmTxt(kEl) : '', v]);
  });
  body.querySelectorAll('.crc-abil > div').forEach((d, i) => {
    const ab = _cmTxt(d.querySelector('.crc-ab')) || _cmTxt(d.children[0]);
    const score = _cmTxt(d.querySelector('.crc-sc')) || _cmTxt(d.children[1]);
    const mod = _cmTxt(d.querySelector('.crc-md')) || _cmTxt(d.children[2]);
    const sv = d.querySelector('.crc-svl'); const save = sv ? _cmTxt(sv).replace(/^Save\s*/i, '') : '';
    m.abil.push({ ab: (ab || _CM_ABN[i] || '').toUpperCase(), score, mod, save, saveProf: !!(sv && sv.querySelector('b.prof')) });
  });
  const bo = body.querySelector('.cm-boost'); if (bo) m.speedBoost = (bo.getAttribute('title') || '').replace(/\s*\(you keep.*$/, '');
  let sec = null;
  [...body.children].forEach(el => {
    if (el.matches('.crc-head, .crc-vitals, .crc-abil, details, .crc-art, .crc-addimg, script, style')) return;
    if (el.matches('.crc-h')) { sec = { h: _cmTxt(el), entries: [] }; m.sections.push(sec); return; }
    if (el.matches('.crc-entry, .crc-atk')) {
      const st = el.querySelector('strong'); const nm = st ? _cmTxt(st).replace(/[.:]\s*$/, '') : '';
      const c = el.cloneNode(true); const s2 = c.querySelector('strong'); if (s2) s2.remove();
      const e = { name: nm, text: _cmTxt(c).replace(/^[.:]\s*/, '') };
      if (!sec) { sec = { h: 'Traits', entries: [] }; m.sections.push(sec); }
      sec.entries.push(e); return;
    }
    if (el.matches('.crc-props')) {
      el.innerHTML.split(/<br\s*\/?>/i).forEach(part => { const d = document.createElement('div'); d.innerHTML = part; const st = d.querySelector('strong');
        const k = st ? _cmTxt(st).replace(/:$/, '') : ''; if (st) st.remove(); const v = _cmTxt(d).replace(/^:\s*/, '');
        if (!k && !v) return; if (/^speed$/i.test(k)) m.speed = v; else m.props.push([k, v]); });
      return;
    }
    const t = _cmTxt(el); if (!t) return;
    // "Speed: 40 ft · Darkvision 60 ft" on the companion cards
    const sp = /^Speed:\s*([^·]+)(?:·\s*([\s\S]+))?$/i.exec(t);
    if (sp) { m.speed = sp[1].trim(); if (sp[2]) m.props.push(['Senses', sp[2].trim()]); return; }
    const lm = /^(Languages|Senses|Skills|Speed|Damage Resistances|Resistances|Damage Immunities|Immunities|Condition Immunities|Saving Throws)\s*:\s*([\s\S]+)$/i.exec(t);
    if (lm) { if (/^speed$/i.test(lm[1])) m.speed = lm[2]; else m.props.push([lm[1], lm[2]]); return; }
    m.notes.push(t);
  });
  m.attacks = [];
  m.sections.forEach(s => s.entries.forEach(e => {
    const t = e.text.replace(/−/g, '-');
    const a = /(Melee|Ranged)(?: or Ranged)?(?: Weapon| Spell)? Attack(?: Roll)?:\s*([+-]\s*\d+)(?: to hit)?/i.exec(t);
    if (!a) return;
    const rm = /\b(reach|range)\s+([^.,;]+)/i.exec(t.slice(a.index + a[0].length));
    const hi = t.search(/\bHit:/i);
    let dmg = '', type = '', notes = '';
    if (hi >= 0) {
      const h = t.slice(hi + 4).trim();
      const dm = /^(?:\d+\s*\()?\s*([\dd+\-\s]+?)\s*\)?\s+([A-Za-z][A-Za-z./]*(?:\s+or\s+[A-Za-z./]+)?)\s+damage\.?\s*([\s\S]*)$/i.exec(h);
      if (dm) { dmg = dm[1].replace(/\s+/g, ''); type = dm[2]; notes = dm[3].trim(); }
      else { const dd = /^([\dd+\-\s]+)/.exec(h); dmg = dd ? dd[1].replace(/\s+/g, '') : ''; notes = (dd ? h.slice(dd[0].length) : h).trim(); }
    }
    m.attacks.push({ name: e.name, bonus: a[2].replace(/\s+/g, ''), range: rm ? `${/reach/i.test(rm[1]) ? 'Melee' : 'Ranged'} ${rm[2].trim()}` : a[1], dmg, type, notes, entry: e });
  }));
  return m;
}
window.crModel = crModel;
function _cmModelsFromHTML(list) {
  const box = document.createElement('div');
  return list.map(x => { box.innerHTML = x.html; const el = box.firstElementChild; return el ? crModel(el, x.tag) : null; }).filter(Boolean);
}
// everything printable: { wild: info + forms, titan: [...], creatures: [...] }
function cmCollect() {
  const W = cmWildInfo();
  const out = { wild: null, titan: [], creatures: [] };
  if (W) {
    out.wild = Object.assign({}, W, { forms: _cmModelsFromHTML(W.known.map(b => ({ tag: 'Wild Shape', html: cmWildCardHTML(b, W, { controls: false }) }))) });
    out.wild.forms.forEach((f, i) => { f.flyBlocked = /flying forms/.test(f.sub); f.key = W.known[i].key; f.cr = typeof crFraction === 'function' ? crFraction(W.known[i]) : W.known[i].cr; });
  }
  try { if (typeof titanTabWanted === 'function' && titanTabWanted() && typeof _ttForms === 'function')
    out.titan = _cmModelsFromHTML(_ttForms().map(b => ({ tag: 'Titan Form', html: renderTitanFormBlock(b) }))); } catch (e) { console.warn('[creatures] titan', e); }
  try { out.creatures = _cmModelsFromHTML(cmCreatureCardsHTML()); } catch (e) { console.warn('[creatures]', e); }
  const s = currentChar._simulacrumCreature;
  if (s) {
    const sc = s.scores || {};
    out.creatures.push({ tag: 'Simulacrum', name: `${s.name} (Simulacrum)`, sub: [s.size, s.type].filter(Boolean).join(' '), ac: String(s.ac ?? ''), init: _cmSign(_cmMod(sc.dex)),
      hp: { cur: s.hpCur ?? s.hpMax, max: s.hpMax, note: 'HP only restored by repair (100 GP per HP)' }, speed: s.speed || '',
      abil: _CM_AB.map((k, i) => ({ ab: _CM_ABN[i], score: String(sc[k] ?? 10), mod: _cmSign(_cmMod(sc[k])), save: '' })),
      props: [['Senses', s.senses || ''], ['Languages', s.languages || '']].filter(p => p[1]), notes: [`Simulacrum of a creature with ${s.originalHp} HP. It can't rest or gain levels.`],
      sections: (s.traits || []).length ? [{ h: 'Traits', entries: s.traits.map(t => typeof t === 'string' ? { name: '', text: t } : { name: t.name, text: t.desc || t.text || '' }) }] : [], attacks: [] });
  }
  return out;
}
window.cmCollect = cmCollect;
// a stat block as plain text (for the PDF notes pages)
function cmModelText(m) {
  const L = [];
  L.push([m.sub, m.tag].filter(Boolean).join(' · '));
  L.push([m.ac ? `AC ${m.ac}${m.acNote ? ' (' + m.acNote + ')' : ''}` : '', m.hp ? (m.hp.max != null ? `HP ${m.hp.cur} / ${m.hp.max}${m.hp.note ? ' (' + m.hp.note + ')' : ''}` : m.hp.temp ? `Temp HP ${m.hp.temp}` : m.hp.text ? 'HP ' + m.hp.text : '') : '',
    m.init ? `Initiative ${m.init}` : '', m.speed ? `Speed ${m.speed}${m.speedBoost ? ' (' + m.speedBoost + ')' : ''}` : ''].filter(Boolean).join(' · '));
  if (m.abil.length) L.push(m.abil.map(a => `${a.ab} ${a.score} (${a.mod})${a.save && a.save !== a.mod ? ' save ' + a.save : ''}`).join('  '));
  m.props.forEach(([k, v]) => L.push(k ? `${k}: ${v}` : v));
  m.notes.forEach(n => L.push(n));
  m.sections.forEach(s => { L.push(s.h.toUpperCase()); s.entries.forEach(e => L.push(e.name ? `${e.name}. ${e.text}` : e.text)); });
  return L.filter(Boolean).join('\n');
}
window.cmModelText = cmModelText;

// ── Quick Play ──
function _cmQpCards() {
  const W = cmWildInfo();
  const titan = (() => { try { return typeof titanTabWanted === 'function' && titanTabWanted() ? _ttForms() : []; } catch (e) { return []; } })();
  const creatures = (() => { try { return cmCreatureCardsHTML(); } catch (e) { console.warn('[creatures]', e); return []; } })();
  const shut = typeof _qpShut === 'function' ? _qpShut() : {};
  const card = (title, sub, inner) => { const slug = String(title).toLowerCase().replace(/[^a-z]+/g, '-');
    return `<div class="qp-card cm-qp${shut[slug] ? ' qp-shut' : ''}" id="qp-c-${slug}"><div class="qp-h" onclick="qpToggleCard('${slug}')" title="Tap to fold or unfold"><span class="qp-ht">${title}</span>${sub ? `<span class="qp-hs">${sub}</span>` : ''}</div><div class="qp-cb">${inner}</div></div>`; };
  let html = '', nav = [];
  if (W) {
    const row = (window._pdfResourceRows || []).find(r => r && r.linkedField === '_wsUsesUsed');
    let pips = '';
    if (row) { pips = '<span class="qp-pips">'; for (let i = 0; i < W.max; i++) pips += `<button class="qp-pip${i < W.left ? ' on' : ''}" onclick="qpUse('${row.id}', ${i < W.left ? 1 : -1})" title="${i < W.left ? 'Tap to use one' : 'Tap to get one back'}"></button>`; pips += `</span><span class="qp-dim"> ${W.left}/${W.max} · one back on a Short Rest, all on a Long Rest</span>`; }
    const cur = currentChar._wsForm && W.known.find(b => b.key === currentChar._wsForm);
    const curT = currentChar._titanForm && titan.find(b => b.key === currentChar._titanForm);
    const forms = W.known.filter(b => b !== cur).map(b => {
      const a = (b.attacks || [])[0], m = a ? (a.ability === 2 ? _cmMod((b.scores || [])[1]) : _cmMod((b.scores || [])[0])) : 0;
      const sum = [`AC ${W.moon ? Math.max(+b.ac || 0, 13 + abilityMod(getAbilities().wis)) : b.ac}`, cmSpeedText(String(b.speed || '').split(',').slice(0, 2).join(',')), a ? `${a.name} ${_cmSign(a.hit ?? m + (b.proficiencyBonus || 2))}, ${String(a.dmg || '').replace(/^(\d+d\d+)/, `$1${m ? _cmSign(m) : ''}`)}` : ''].filter(Boolean).join(' · ');
      return `<details class="cm-form"><summary><b>${_cmE(b.name)}</b> <span class="qp-dim">CR ${_cmE(typeof crFraction === 'function' ? crFraction(b) : b.cr)} · ${_cmE(sum)}</span></summary>${cmWildCardHTML(b, W)}</details>`;
    }).join('');
    const tforms = titan.filter(b => b !== curT).map(b => `<details class="cm-form"><summary><b>${_cmE(b.name.replace(/^Titan Form:\s*/, ''))}</b> <span class="qp-dim">Titan Form · AC ${_cmE(b.ac)} · ${_cmE(cmSpeedText(String(b.speed || '').split(',')[0]))}</span></summary>${renderTitanFormBlock(b)}</details>`).join('');
    const inner = `<div class="qp-item"><div class="qp-name">Wild Shape ${pips}</div><div class="qp-text"><ul class="cm-rules">${W.rules.map(r => `<li>${r}</li>`).join('')}</ul></div></div>
      ${cur ? cmWildCardHTML(cur, W) : ''}${curT ? renderTitanFormBlock(curT) : ''}
      ${tforms ? `<div class="cm-sub">Titan Forms</div>${tforms}` : ''}
      ${W.known.length ? `<div class="cm-sub">Forms you know${W.knownMax ? ` (${W.known.length}/${W.knownMax})` : ''} · max CR ${_cmE(_cmCRText(W.maxCR))}</div>${forms || '<div class="qp-dim">All shown above.</div>'}`
        : `<div class="qp-dim">No forms chosen yet: pick them on the Wild Shape tab.</div>`}`;
    html += card('Wild Shape', cur ? `in ${_cmE(cur.name)} form` : curT ? `in ${_cmE(curT.name.replace(/^Titan Form:\s*/, ''))}` : `${W.left}/${W.max} uses · +${W.temp} temp HP`, inner);
    nav.push(['wild-shape', 'Wild Shape']);
  }
  if (creatures.length) {
    html += card('Companions & Summons', creatures.length === 1 ? creatures[0].tag : `${creatures.length} creatures`, `<div class="cm-grid">${creatures.map(c => `<div class="cm-wrap"><div class="cm-tag">${_cmE(c.tag)}</div>${c.html}</div>`).join('')}</div>`);
    nav.push(['companions-summons', 'Creatures']);
  }
  return { html, nav };
}
{ const _rqp = renderQuickPlay; renderQuickPlay = function () {
    const out = _rqp.apply(this, arguments);
    try {
      const body = document.getElementById('qp-body'); if (!body || !currentChar) return out;
      const { html, nav } = _cmQpCards(); if (!html) { _cmQpCantrips(body); return out; }
      const host = body.querySelector('.qp-mainB') || body.querySelector('.qp-main') || body;
      host.insertAdjacentHTML('beforeend', html);
      _cmQpCantrips(body);
      const bar = body.querySelector('.qp-bar');
      if (bar) { const anchor = [...bar.querySelectorAll('a')].find(a => /qpJump\('saving-throws'\)/.test(a.getAttribute('onclick') || ''));
        nav.forEach(([id, t]) => { const a = document.createElement('a'); a.href = '#'; a.setAttribute('onclick', `return qpJump('${id}')`); a.textContent = t; bar.insertBefore(a, anchor || null); }); }
    } catch (e) { console.warn('[creatures] quick play', e); }
    return out; };
  window.renderQuickPlay = renderQuickPlay; }

// cantrip attacks in the Action card's weapon table, as on Main Sheet > Attacks
function _cmQpCantrips(body) {
  const card = body.querySelector('#qp-c-action'); if (!card || card.querySelector('.cm-cantrip')) return;
  const rows = cmCantripRows(); if (!rows.length) return;
  const tr = rows.map(r => `<tr class="cm-cantrip">
      <td><b class="qp-feat" onclick="openSpellDetailModal('${_cmE(r.key)}','${_cmE(r.name).replace(/'/g, "\\'")}')">${_cmE(r.name)}</b><div class="qp-dim">cantrip \u00b7 ${_cmE(r.sub)}${r.range ? ' \u00b7 ' + _cmE(r.range) : ''}</div></td>
      <td data-label="To hit"><span class="qp-num">${_cmE(r.hit)}</span></td>
      <td data-label="Damage">${r.alt ? `<span class="qp-num">${_cmE(r.alt)}</span><div class="qp-dim">unhurt target</div>` : ''}<span class="qp-num">${_cmE(r.dmg)}</span><div class="qp-dim">${_cmE(r.type)}${r.alt ? ', hurt target' : ''}</div></td>
      <td data-label="Crit"><span class="qp-num qp-critlink">${r.dc ? '-' : _cmE(cmCantripCrit(r.dmg))}</span></td></tr>`).join('');
  let tbl = card.querySelector('table.qp-table');
  if (tbl) tbl.insertAdjacentHTML('beforeend', tr);
  else { const first = card.querySelector('.qp-item'); const html = `<table class="qp-table"><tr><th>Cantrip</th><th>To hit</th><th>Damage</th><th>Crit</th></tr>${tr}</table>`;
    if (first) first.insertAdjacentHTML('afterend', html); else card.querySelector('.qp-cb')?.insertAdjacentHTML('afterbegin', html); }
}

// Quick Play redraws after a creature's HP, slot or form changes, wherever it was changed
let _cmRT = 0;
// the forms you know, at the top of the Wild Shape tab, each with its button to take it
function cmWildPanelHTML() {
  const W = cmWildInfo(); if (!W) return '';
  const cur = currentChar._wsForm && WILD_SHAPE_BEASTS.find(b => b.key === currentChar._wsForm);
  const row = b => { const a = (b.attacks || [])[0], m = a ? _cmMod((b.scores || [])[a.ability === 2 ? 1 : 0]) : 0, ac = W.moon ? Math.max(+b.ac || 0, 13 + abilityMod(getAbilities().wis)) : b.ac;
    const no = W.left <= 0 || (/fly/i.test(b.speed || '') && !canWildShapeFly());
    return `<div class="cm-pick"><details class="cm-form"><summary><b>${_cmE(b.name)}</b> <span class="qp-dim">CR ${_cmE(crFraction(b))} · AC ${_cmE(ac)}${a ? ` · ${_cmE(a.name)} ${_cmSign(a.hit ?? m + (b.proficiencyBonus || 2))}` : ''}</span></summary>${cmWildCardHTML(b, W, { controls: false })}</details><button class="btn-primary" ${no ? 'disabled' : ''} title="${W.left <= 0 ? 'No Wild Shape uses left' : 'Spend one Wild Shape use'}" onclick="cmWildAssume('${b.key}')">Take form</button></div>`; };
  const rest = W.known.filter(b => b !== cur);
  return `<div class="panel cm-wsp"><div class="panel-title">${cur ? 'Your form' : 'Take a form'}</div>
    ${cur ? cmWildCardHTML(cur, W) : ''}
    ${W.known.length ? `${cur && rest.length ? '<div class="cm-sub">Change to</div>' : ''}${rest.map(row).join('')}` : '<div class="qp-dim">Tick the forms you know in the list below. They then appear here, ready to use.</div>'}
    <details class="cm-form"><summary>How Wild Shape works for you · +${W.temp} Temp HP</summary><ul class="cm-rules" style="padding:0 10px 8px 26px">${W.rules.map(r => `<li>${r}</li>`).join('')}</ul></details></div>`;
}
{ const _r = renderWildShapeList; renderWildShapeList = function () {
    const out = _r.apply(this, arguments);
    try { const c = document.getElementById('ws-list'); if (c && currentChar) { let h = document.getElementById('cm-wsp'); if (!h) { h = document.createElement('div'); h.id = 'cm-wsp'; const wrap = document.querySelector('#page-wildshape > div'); wrap.insertBefore(h, wrap.children[1] || null); }
      const open = [...h.querySelectorAll('details[open] > summary b')].map(e => e.textContent); h.innerHTML = cmWildPanelHTML(); h.querySelectorAll('details').forEach(d => { const b = d.querySelector(':scope > summary b'); if (b && open.includes(b.textContent)) d.open = true; }); } } catch (e) { console.warn('[wild shape]', e); }
    return out; };
  window.renderWildShapeList = renderWildShapeList; }
function _cmRefresh(now) {
  const onQP = window._qpOpen?.();
  if (now) { try { renderWildShapeList(); } catch (e) {} try { if (typeof renderTitanTab === 'function') renderTitanTab(); } catch (e) {} }
  if (!onQP) return;
  clearTimeout(_cmRT);
  _cmRT = setTimeout(() => {
    const a = document.activeElement; if (a && a.closest && a.closest('#qp-body') && a.matches('input, select, textarea')) { _cmRT = setTimeout(() => _cmRefresh(true), 900); return; }
    const y = window.scrollY; try { renderQuickPlay(); } catch (e) {} window.scrollTo(0, y);
  }, now ? 0 : 350);
}
['summonHPChange', 'summonHPSet', 'onSummonCardSlotChange', 'onSummonCardFormChange', 'removeActiveSummon', 'confirmHPDelta', 'resetCompanionHP', 'setCompanionTempHP',
 'setMagenHP', 'titanAssume', 'titanLeave', 'useWildShape', 'resetWildShapeUses', 'toggleKnownWildShape'].forEach(n => {
  const f = window[n]; if (typeof f !== 'function' || f._cm) return;
  const w = function () { const r = f.apply(this, arguments); try { _cmRefresh(false); } catch (e) {} return r; };
  w._cm = true; window[n] = w;   // a top-level function's name is the window property, so callers get this one
});
// leaving a Titan Form or a rest also ends the beast form
{ const _tl = window.titanAssume; if (typeof _tl === 'function') window.titanAssume = function () { if (currentChar) currentChar._wsForm = null; return _tl.apply(this, arguments); }; }

(function () { const st = document.createElement('style'); st.textContent = `
.cm-qp .crc{margin:8px 0 10px;box-shadow:none}
.cm-qp .crc-art{display:none!important}.cm-qp .crc-addimg{display:none}
.cm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:10px}
.cm-wrap .crc{margin-top:2px}
.cm-tag{font-family:var(--font-label);font-size:max(10px,var(--fmin,0px));font-weight:600;letter-spacing:calc(.8px*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3)}
.cm-sub{font-family:var(--font-label);font-size:max(10px,var(--fmin,0px));font-weight:600;letter-spacing:calc(.8px*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text3);margin:12px 0 4px}
.cm-form{border:1px solid var(--border);border-radius:var(--radius);margin:4px 0;background:var(--bg2)}
.cm-form>summary{cursor:pointer;padding:7px 10px;font-size:max(12.5px,var(--fmin,0px));list-style:none}
.cm-form>summary::-webkit-details-marker{display:none}
.cm-form>summary::before{content:'▸ ';color:var(--text3)}.cm-form[open]>summary::before{content:'▾ '}
.cm-form>.crc{margin:0 6px 6px}
.cm-boost{color:var(--accent);font-weight:600;text-decoration:underline dotted;cursor:help}
.cm-wsp{margin-bottom:14px}.cm-pick{display:flex;gap:8px;align-items:flex-start}.cm-pick>.cm-form{flex:1;min-width:0}.cm-pick>.btn-primary{flex:none;width:auto;margin:4px 0;padding:7px 12px;font-size:max(12px,var(--fmin,0px))}.cm-pick>.btn-primary:disabled{opacity:.45}
.cm-rules{margin:2px 0 0;padding-left:18px}.cm-rules li{margin:2px 0}
`; document.head.appendChild(st); })();


// ═══ Ioun Stone of Mastery: +1 Proficiency Bonus while it orbits your head (attuned) ═══
// The other Ioun Stones already work through their versions' item effects (scoreInc, ac, initAdv...);
// Mastery's "Proficiency Bonus increases by 1" had nothing to hook into.
{ const add = function () {
  try {
    const def = typeof getMagicItemDef === 'function' ? getMagicItemDef('ioun_stone') : null;
    const v = def && (def.versions || []).find(x => /mastery/i.test(x.id || x.name));
    if (v) v.fx = Object.assign({}, v.fx || {}, { p: Object.assign({}, (v.fx || {}).p || {}, { prof: 1 }) });
  } catch (e) { console.warn('[ioun]', e); }
};
  if (typeof _dmgItemsLoaded !== 'undefined' && !_dmgItemsLoaded) _dmgAfterFill.push(add); else add(); }
function cmItemProfBonus() {
  try { return (typeof _ifxPassive === 'function' ? _ifxPassive('prof') : []).reduce((t, [v]) => t + (parseInt(v, 10) || 0), 0); } catch (e) { return 0; }
}
{ const _gp = getProf; getProf = function () { return _gp.apply(this, arguments) + (currentChar ? cmItemProfBonus() : 0); };
  window.getProf = getProf; }
// the item's effect in words ("Proficiency Bonus +1") in its window
{ const _fs = typeof itemFxSummary === 'function' ? itemFxSummary : null;
  if (_fs) { itemFxSummary = function (p) { const L = _fs.apply(this, arguments) || []; try { if (p && p.prof) L.unshift(`Proficiency Bonus +${p.prof}`); } catch (e) {} return L; }; window.itemFxSummary = itemFxSummary; } }

// ═══ after any recalculation, refresh what the page in view shows from it ═══
// (the Main Sheet's spell save DC / attack mirror, creature tabs that use your
// scores, Quick Play) - before, a new Wisdom only showed there after a page change
let _cmRecalcBusy = false;
{ const _ra = recalcAll; recalcAll = function () {
    const out = _ra.apply(this, arguments);
    if (_cmRecalcBusy || !currentChar) return out;
    _cmRecalcBusy = true;
    try {
      try { if (typeof renderSpellStats === 'function') renderSpellStats(); } catch (e) {}
      const act = document.querySelector('.page.active')?.id || '';
      const run = n => { try { if (typeof window[n] === 'function') window[n](); } catch (e) {} };
      if (act === 'page-wildshape') run('renderWildShapeList');
      else if (act === 'page-titan') run('renderTitanTab');
      else if (act === 'page-companion') run('renderCompanionTab');
      else if (act === 'page-summon') run('renderSummonTab');
      if (window._qpOpen?.()) _cmRefresh(false);
    } finally { _cmRecalcBusy = false; }
    return out; };
  window.recalcAll = recalcAll; }

// ═══ WILD RESURGENCE AND NATURE MAGICIAN: trading Wild Shape uses and spell slots (27 Dec 2026) ═══
// Wild Resurgence (Druid 5): with no uses left, a slot of any level gives one use (once on each of your turns, no rest limit);
// one use gives a level 1 slot (once per Long Rest). Nature Magician (Druid 20): any number of uses become one slot, two
// levels each (once per Long Rest). Slots beyond your normal number sit with Font of Magic's and go on a Long Rest.
let _wtLast = null;
const _wtKeys = ['spell_slots_used', '_fontOfMagicBonusSlots', '_wsUsesUsed', 'resources'];
function _wtState() {
  const c = currentChar, lv = getClassLevelCount('druid') || 0, max = getWildShapeUsesMax(), left = Math.max(0, max - (parseInt(c._wsUsesUsed, 10) || 0));
  const ss = computeSpellSlotsForChar(c), slots = (ss.levels || []).map(l => ({ level: l.level, left: l.max - l.used, pact: false })).concat(ss.warlock ? [{ level: ss.warlock.slotLevel, left: ss.warlock.max - ss.warlock.used, pact: true }] : []);
  const done = id => (parseInt((c.resources || {})[id], 10) || 0) >= 1;
  return { lv, max, left, slots, usedWR: done('wild_resurgence'), usedNM: done('nature_magician') };
}
// older saves hold a count of used slots instead of one mark per slot
function _wtMarks(level, n) { const u = currentChar.spell_slots_used = currentChar.spell_slots_used || {}, k = i => `slot_${level}_${i}`, c = parseInt(u[`slot_${level}`], 10) || 0; if (c && ![...Array(n).keys()].some(i => u[k(i)])) for (let i = 0; i < Math.min(c, n); i++) u[k(i)] = true; delete u[`slot_${level}`]; return { u, k }; }
function _wtGiveSlot(level) {
  const L = (computeSpellSlotsForChar(currentChar).levels || []).find(l => l.level === level), n = L ? L.max : 0, { u, k } = _wtMarks(level, n);
  for (let i = n - 1; i >= 0; i--) if (u[k(i)]) { u[k(i)] = false; return; }
  const b = currentChar._fontOfMagicBonusSlots = currentChar._fontOfMagicBonusSlots || {}; b[level] = (parseInt(b[level], 10) || 0) + 1;
}
function _wtTakeSlot(level, pact) {
  const ss = computeSpellSlotsForChar(currentChar);
  if (pact) { const n = ss.warlock ? ss.warlock.max : 0, u = currentChar.spell_slots_used = currentChar.spell_slots_used || {}; for (let i = 0; i < n; i++) if (!u[`pact_slot_${i}`]) { u[`pact_slot_${i}`] = true; return true; } return false; }
  const L = (ss.levels || []).find(l => l.level === level), n = L ? L.max : 0, { u, k } = _wtMarks(level, n);
  for (let i = 0; i < n; i++) if (!u[k(i)]) { u[k(i)] = true; return true; }
  return false;
}
function _wtDone(msg) {
  if (typeof debouncedSave === 'function') debouncedSave();
  for (const f of ['renderSpellSlots', 'renderKnownSpells', 'renderResourceTracker', 'renderWildShapeList', 'renderTitanTab']) { try { if (typeof window[f] === 'function') window[f](); } catch (e) { console.warn('[wild trade]', f, e); } }
  try { _cmRefresh(true); } catch (e) {}
  wildTradeDraw(); if (msg && typeof toast === 'function') toast(msg, 'ok');
}
function _wtKeep() { _wtLast = JSON.stringify(Object.fromEntries(_wtKeys.map(k => [k, currentChar[k]]))); }
function wildTradeSlotToUse(level, pact) {
  if (!currentChar || window._previewMode) return; const S = _wtState(); if (S.lv < 5 || S.left > 0) return;
  _wtKeep(); if (!_wtTakeSlot(level, pact)) { _wtLast = null; return; }
  currentChar._wsUsesUsed = Math.max(0, S.max - 1); _wtDone(`Level ${level} slot spent: 1 Wild Shape use back`);
}
function wildTradeUseToSlot() {
  if (!currentChar || window._previewMode) return; const S = _wtState(); if (S.lv < 5 || !S.left || S.usedWR) return;
  _wtKeep(); currentChar._wsUsesUsed = S.max - S.left + 1; (currentChar.resources = currentChar.resources || {}).wild_resurgence = 1; _wtGiveSlot(1); _wtDone('1 Wild Shape use spent: level 1 slot gained');
}
function wildTradeMagician(n) {
  if (!currentChar || window._previewMode) return; const S = _wtState(); if (S.lv < 20 || S.usedNM || n < 1 || n > S.left || n > 4) return;
  _wtKeep(); currentChar._wsUsesUsed = S.max - S.left + n; (currentChar.resources = currentChar.resources || {}).nature_magician = 1; _wtGiveSlot(n * 2); _wtDone(`${n} Wild Shape use${n > 1 ? 's' : ''} spent: level ${n * 2} slot gained`);
}
function wildTradeUndo() { if (!currentChar || !_wtLast) return; const o = JSON.parse(_wtLast); _wtLast = null; _wtKeys.forEach(k => { if (o[k] === undefined) delete currentChar[k]; else currentChar[k] = o[k]; }); _wtDone('Undone'); }
function wildTradeDraw() {
  const el = document.getElementById('wild-trade-body'); if (!el || !currentChar) return; const S = _wtState();
  const btn = (t, f, off) => `<button type="button" class="tbtn" style="font-size:max(13px,var(--fmin,0px));min-height:40px;padding:6px 12px${off ? ';opacity:.4;cursor:not-allowed' : ''}" ${off ? 'disabled' : `onclick="${f}"`}>${t}</button>`;
  const part = (title, limit, note, inner) => `<section style="padding:12px 0;border-top:1px solid var(--border)"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="font-size:max(15px,var(--fmin,0px));color:var(--text)">${title}</b><span style="font-size:max(12px,var(--fmin,0px));color:var(--text2)">${limit}</span></div><p style="font-size:max(13px,var(--fmin,0px));line-height:1.45;color:var(--text2);margin:4px 0 8px">${note}</p><div style="display:flex;flex-wrap:wrap;gap:6px">${inner}</div></section>`;
  const have = S.slots.filter(l => l.left > 0);
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:12px"><span style="font-size:max(15px,var(--fmin,0px));color:var(--text)">Wild Shape uses: <b>${S.left}</b> of ${S.max}</span>${_wtLast ? btn('Undo last', 'wildTradeUndo()') : ''}</div>`
    + part('Slot → Wild Shape use', 'Once on each of your turns', S.left ? 'Wild Resurgence. Only when you have no uses left: spend those first.' : 'Wild Resurgence. A slot of any level gives one use, so spend your lowest.',
      have.length ? have.map(l => btn(`${l.pact ? 'Pact slot, level' : 'Level'} ${l.level} (${l.left} left)`, `wildTradeSlotToUse(${l.level},${l.pact})`, S.left > 0)).join('') : '<span style="font-size:max(13px,var(--fmin,0px));color:var(--text2)">No spell slots left.</span>')
    + part('Wild Shape use → level 1 slot', S.usedWR ? 'Used until a Long Rest' : 'Once per Long Rest', 'Wild Resurgence.', btn('Spend 1 use, gain a level 1 slot', 'wildTradeUseToSlot()', S.usedWR || !S.left))
    + (S.lv >= 20 ? part('Wild Shape uses → one bigger slot', S.usedNM ? 'Used until a Long Rest' : 'Once per Long Rest', 'Nature Magician. Each use adds two spell levels.', [1, 2, 3, 4].filter(n => n <= S.max).map(n => btn(`${n} use${n > 1 ? 's' : ''} → level ${n * 2}`, `wildTradeMagician(${n})`, S.usedNM || n > S.left)).join('')) : '')
    + '<p style="font-size:max(12px,var(--fmin,0px));color:var(--text2);margin:4px 0 0">No action needed for any of these. Slots you gain beyond your normal number last until a Long Rest.</p>';
}
function openWildTrade() { if (!currentChar || (getClassLevelCount('druid') || 0) < 5) return; _wtLast = null; wildTradeDraw(); openModal('wild-trade-modal'); }
Object.assign(window, { openWildTrade, wildTradeDraw, wildTradeSlotToUse, wildTradeUseToSlot, wildTradeMagician, wildTradeUndo });
