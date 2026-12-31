// ═══════════════════════════════════════════════════════════════════════
// POLYMORPH, TRUE POLYMORPH, SHAPECHANGE (step 116, 27 Dec 2026)
// Cast from the Forms tab (or the spell's window): spends the slot, starts Concentration, opens the creature chooser with
// only the forms that spell allows, and gives the form's Hit Points as Temporary Hit Points.
//   polymorph        a Beast, CR up to the target's level or CR; the whole stat block replaces yours; ends at 0 Temp HP
//   true_polymorph   any creature, CR up to the target's level or CR (an object: CR 9 or lower); whole stat block; no speech or spells
//   shapechange      any creature but a Construct or Undead, CR up to your level; you keep Int, Wis, Cha, proficiencies and
//                    spellcasting; change again with a Magic action (no new Temp HP)
// While you're in a form its card is on the main sheet, and the header shows its AC, Initiative, Speed and passive Perception.
// The form ends with Concentration, at 0 Hit Points, on a Long Rest, or at 0 Temp HP for Polymorph, and its Temp HP go with it.
// currentChar._shape: your form (with its stat block, so it opens without a download). currentChar._shapeOthers: others you changed.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const SP = {
    polymorph: { name: 'Polymorph', lv: 4, ok: e => e.t === 'beast', what: 'a Beast', others: true, noTempEnds: true, noCast: true },
    true_polymorph: { name: 'True Polymorph', lv: 9, ok: () => true, what: 'any creature', others: true, object: true, perm: true, noCast: true },
    shapechange: { name: 'Shapechange', lv: 9, ok: e => !/construct|undead/.test(e.t || ''), what: 'any creature but a Construct or Undead', keep: true, change: true }
  };
  const KEYS = Object.keys(SP), AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'], ABN = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'], FULL = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
  const mod = v => Math.floor(((parseInt(v, 10) || 10) - 10) / 2), sg = n => (n >= 0 ? '+' : '') + n, say = (t, k) => { if (typeof toast === 'function') toast(t, k || 'ok'); };
  const crNum = c => { const f = String(c ?? '').match(/^(\d+)\/(\d+)$/); return f ? f[1] / f[2] : parseFloat(c); };
  const C = () => (typeof currentChar !== 'undefined' ? currentChar : null), mine = () => C() && C()._shape || null, others = () => (C() && C()._shapeOthers) || [];
  // an item that turns you into one set form (Cloak of the Bat) has its own card on the Forms tab: it isn't a Polymorph into any Beast
  const can = k => { const c = C(), all = c && c.magicItems; try { if (k !== 'polymorph' || !all || !all.some(i => getPolymorphFormDef(i))) return canCastSpellFromAnywhere(k); c.magicItems = all.filter(i => !getPolymorphFormDef(i)); return canCastSpellFromAnywhere(k); } catch (e) { return false; } finally { if (all) c.magicItems = all; } };
  const castable = () => KEYS.filter(can);
  const save = () => { if (typeof debouncedSave === 'function') debouncedSave(); };
  const an = n => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n;
  let busy = false, force = false;

  // ── numbers: the form's stat block, with what the spell lets you keep ──
  function numbers(S) {
    const sb = S.sb, keep = SP[S.spell].keep && !S.other, own = keep ? getAbilities() : null, pb = getProf(), sp = (keep && C().save_profs) || {}, sk = (keep && C().skill_profs) || {}, se = (keep && C().skill_expert) || {};
    const fm = AB.map((_, i) => mod((sb.stats || [])[i])), scores = AB.map((a, i) => keep && i > 2 ? own[a] ?? 10 : (sb.stats || [])[i] ?? 10), m = scores.map(mod);
    const flat = L => Object.assign({}, ...(L || [])), ps = flat(sb.saves), pk = flat(sb.skillsaves);
    const saves = AB.map((a, i) => { const its = ps[FULL[i]] != null ? +ps[FULL[i]] - fm[i] + m[i] : m[i], my = sp[a] ? m[i] + pb : -99; return { v: Math.max(its, my), prof: ps[FULL[i]] != null || !!sp[a] }; });
    const skills = SKILLS.map(k => { const i = AB.indexOf(k.ability), nm = k.name.toLowerCase(), its = pk[nm] != null ? +pk[nm] - fm[i] + m[i] : null, my = sk[k.key] || se[k.key] ? m[i] + pb * (se[k.key] ? 2 : 1) : null; return its == null && my == null ? null : { name: k.name, key: k.key, v: Math.max(its ?? -99, my ?? -99) }; }).filter(Boolean);
    const perc = skills.find(k => /^perception$/i.test(k.name)), printed = /passive perception\s*(\d+)/i.exec(sb.senses || ''), pp = keep || !printed ? 10 + (perc ? perc.v : m[4]) : +printed[1];
    const init = (/^[+-]\d+/.exec(String(sb.initiative_text || '')) || [sg(m[1])])[0];
    return { scores, m, saves, skills, pp, init, ac: parseInt(sb.ac, 10) || sb.ac || 10, speed: String(sb.speed || ''), walk: (/^\s*(\d+)/.exec(sb.speed || '') || [0, '0'])[1], keep };
  }
  // text of a stat block entry: attack rolls to click, and spell links
  function rich(t) {
    const keepIt = [], put = h => { keepIt.push(h); return `\u27e6${keepIt.length - 1}\u27e7`; };
    t = String(t || '').replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (x, path, shown) => { const n = path.split('/').pop(), sp = SRD_SPELL_LIST.find(s => s.name.toLowerCase() === n.toLowerCase()); return put(sp ? `<a class="shp-sp" role="button" tabindex="0" onclick="openSpellDetailModal('${esc(sp.key)}',this.textContent)">${esc(shown || n)}</a>` : esc(shown || n)); });
    t = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    t = t.replace(/((?:Melee or Ranged|Melee|Ranged)(?: Weapon| Spell)? Attack(?: Roll)?:\s*)([+-]\d+)( to hit)?/gi, (x, a, b, c) => put(crAtk(+b, `${a}${b}${c || ''}`)));
    let h = typeof formatFeatDescHtml === 'function' ? formatFeatDescHtml(t) : t; try { h = linkifyGlossaryTerms(h); } catch (e) {}
    const one = /^<div style="">([\s\S]*)<\/div>$/.exec(h); if (one && !/<div/.test(one[1])) h = one[1];
    return h.replace(/\u27e6(\d+)\u27e7/g, (x, i) => keepIt[+i]);
  }
  function card(S, ctrl) {
    const sb = S.sb, N = numbers(S), D = SP[S.spell], list = (t, L, intro) => (L && L.length) ? `<div class="crc-h">${t}</div>${intro ? `<div class="crc-entry">${rich(intro)}</div>` : ''}${L.map(e => `<div class="crc-entry">${e.name ? `<strong>${esc(e.name)}.</strong> ` : ''}${rich(e.desc)}</div>`).join('')}` : '';
    const prop = (l, v) => v ? `<strong>${l}</strong> ${esc(v)}<br>` : '', senses = String(sb.senses || '').replace(/passive perception\s*\d+/i, `passive Perception ${N.pp}`);
    return `<div class="panel crc shp-card" data-shape="${esc(S.k)}"><div class="crc-body">
      <div class="crc-head"><div><div class="crc-name">${esc(S.name)}</div><div class="crc-sub">${esc([sb.size, String(sb.type || '').replace(/^./, c => c.toUpperCase())].filter(Boolean).join(' '))} · CR ${esc(S.cr)}</div></div><div class="crc-ctrl">${ctrl || ''}</div></div>
      <div class="crc-vitals"><div class="crc-tile"><div class="crc-v">${esc(N.ac)}</div><div class="crc-k">AC</div></div><div class="crc-tile"><div class="crc-v"><span class="dr-tag" data-kind="check" data-name="Initiative" data-bonus="${parseInt(N.init, 10) || 0}" title="Roll Initiative">${esc(N.init)}</span></div><div class="crc-k">Init</div></div>
        <div class="crc-tile"><div class="crc-v">${esc(S.tmp)}</div><div class="crc-k">Form's HP</div></div><div class="crc-tile"><div class="crc-v">${esc(N.walk)} ft</div><div class="crc-k">Speed</div></div></div>
      <div class="crc-abil">${N.scores.map((v, i) => `<div><div class="crc-ab">${ABN[i]}${N.keep && i > 2 ? ' <span title="Your own score">(yours)</span>' : ''}</div><div class="crc-sc">${esc(v)}</div><div class="crc-md">${crChk(N.m[i], ABN[i])}</div><div class="crc-svl">Save <b class="${N.saves[i].prof ? 'prof' : ''}">${crSave(N.saves[i].v, ABN[i])}</b></div></div>`).join('')}</div>
      <div class="crc-props">${prop('Speed', N.speed)}${N.skills.length ? `<strong>Skills</strong> ${N.skills.map(k => `${esc(k.name)} <span class="dr-tag" data-kind="check" data-name="${esc(k.name)}" data-bonus="${k.v}" title="Roll ${esc(k.name)}">${sg(k.v)}</span>`).join(', ')}<br>` : ''}${prop('Vulnerabilities', sb.damage_vulnerabilities)}${prop('Resistances', sb.damage_resistances)}${prop('Immunities', [sb.damage_immunities, sb.condition_immunities].filter(Boolean).join('; '))}${prop('Senses', senses)}${prop('Languages', S.other || !N.keep ? sb.languages : `${sb.languages || '-'} (you can still speak as yourself)`)}</div>
      ${list('Traits', (sb.traits || []).filter(t => !/^challenge in lair$/i.test(t.name || '')))}${list('Actions', sb.actions)}${list('Bonus Actions', sb.bonus_actions)}${list('Reactions', sb.reactions)}${list('Legendary Actions', sb.legendary_actions, sb.legendary_description)}${list('Mythic Actions', sb.mythic_actions, sb.mythic_description)}
    </div></div>`;
  }
  const rules = S => S.spell === 'shapechange'
    ? ['You keep your Hit Points, creature type, personality, Intelligence, Wisdom, Charisma, proficiencies and spellcasting.', 'Magic action: change into another form. That gives no new Temporary Hit Points.', 'You choose whether your equipment drops or changes to fit the form.', 'Losing the Temporary Hit Points doesn\'t end the spell.']
    : [`You keep your Hit Points, Hit Point Dice, alignment and personality${S.spell === 'polymorph' ? ', and your creature type' : ''}. Everything else is the form's.`, 'You can\'t speak or cast spells, and your gear melds into the form: you get nothing from it.', S.spell === 'polymorph' ? 'The spell ends if you have no Temporary Hit Points left.' : S.perm ? 'It lasts until dispelled.' : 'Losing the Temporary Hit Points doesn\'t end the spell. If Concentration is kept for the full hour, it lasts until dispelled.'];

  // ── taking and leaving a form ──
  const limitOf = (spell, to, n) => to === 'object' ? 9 : to === 'other' ? n : Math.max(1, getLevel());
  function setTemp(n) { if (typeof _sfxSetHP === 'function') _sfxSetHP(null, n); else { C().hp_temp = n; const t = $('hp-temp'); if (t) t.value = n; } }
  function dropTemp(S) { const t = parseInt(C().hp_temp, 10) || 0; if (S.took && t && t <= S.tmp) setTemp(0); }     // what's left of the spell's Temp HP goes with it; a bigger amount from elsewhere stays
  function endConc(key) { if (C()._concentrating && C()._concentrating.key === key) { busy = true; try { clearConcentration(); } finally { busy = false; } } }
  function shpEnd(id, why) {
    const c = C(); if (!c || window._previewMode) return;
    if (id && id !== 'me') { const o = others().find(x => x.id === id); if (!o) return; c._shapeOthers = others().filter(x => x !== o); if (o.conc && why !== 'conc') endConc(o.spell); say(`${o.who} is back to normal`); }
    else { const S = mine(); if (!S) return; delete c._shape; dropTemp(S); if (S.conc && why !== 'conc') endConc(S.spell); say(why === 'temp' ? `${SP[S.spell].name} ends: no Temporary Hit Points left` : why === 'zero' ? `${SP[S.spell].name} ends: you dropped to 0 Hit Points` : `${SP[S.spell].name} ends: you're back to normal`); }
    save(); draw();
  }
  function shpKeep(id) {     // True Polymorph held for the whole hour
    const S = id === 'me' ? mine() : others().find(x => x.id === id); if (!S || !SP[S.spell].perm) return; S.perm = true; const was = S.conc; S.conc = false; if (was) endConc(S.spell); save(); draw(); say('It now lasts until dispelled. Concentration is over.');
  }
  // started by Concentration ending or moving to another spell
  function concOver() { const c = C(); if (!c || busy) return; const S = mine(); if (S && S.conc) shpEnd('me', 'conc'); others().filter(o => o.conc).forEach(o => shpEnd(o.id, 'conc')); }
  function check() {
    const c = C(), S = mine(); if (!c || !S || busy || window._previewMode) return; busy = true; let why = '';
    try { const cur = parseInt(c.hp_current, 10), tmp = parseInt(c.hp_temp, 10) || 0; if (SP[S.spell].noTempEnds && S.took && !tmp) why = 'temp'; else if (S.conc && c.hp_max && cur <= 0) why = 'zero'; } finally { busy = false; }
    if (why) shpEnd('me', why);
  }
  async function take(e, o) {     // e: the creature's list row; o: { spell, to, who, limit, pay, change, by }
    const c = C(), D = SP[o.spell]; say(`Getting ${e.n}…`);
    if (!_vBeastFull(e)) await _vBeastBook(e.f); const F = _vBeastFull(e); if (C() !== c) return; if (!F || !F.sb || !F.sb.stats) { say('That creature\'s stat block could not be loaded. Nothing was spent.', 'error'); return; }
    const sb = {}; ['size', 'type', 'ac', 'hp', 'hit_dice', 'speed', 'stats', 'saves', 'skillsaves', 'damage_vulnerabilities', 'damage_resistances', 'damage_immunities', 'condition_immunities', 'senses', 'languages', 'initiative_text', 'traits', 'actions', 'bonus_actions', 'reactions', 'legendary_actions', 'legendary_description', 'mythic_actions', 'mythic_description'].forEach(k => { const v = F.sb[k]; if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) sb[k] = v; });
    const S = { spell: o.spell, k: e.k, name: e.n, cr: String(e.cr ?? '?'), sb: JSON.parse(JSON.stringify(sb)), tmp: parseInt(sb.hp, 10) || 0, at: Date.now() };
    if (o.change) { const was = mine(); if (!was) return; Object.assign(was, { k: S.k, name: S.name, cr: S.cr, sb: S.sb }); save(); draw(); say(`You are now ${an(S.name)}. No new Temporary Hit Points.`); return; }
    const own = !o.by; if (own && o.pay && o.pay !== 'free' && !_sfxSpendSlot(+o.pay)) { say(`No level ${o.pay} slot left`, 'error'); return; }
    if (own) {     // one Concentration at a time: this ends the last one, and any form it held
      if (c._concentrating) concOver(); try { Object.values(_sfxState()).forEach(s => { if (s && s.on && s.conc) s.on = false; }); } catch (x) {}
      busy = true; try { setConcentrationSpell(o.spell, D.name); } finally { busy = false; } S.conc = true;
    }
    if (o.to === 'other' || o.to === 'object') { S.other = true; S.id = 'o' + Date.now().toString(36); S.who = o.who || (o.to === 'object' ? 'An object' : 'Someone'); S.object = o.to === 'object'; S.left = S.tmp; c._shapeOthers = others().concat(S); }
    else { if (mine()) { dropTemp(mine()); delete c._shape; } c._wsForm = null; c._titanForm = null; const had = parseInt(c.hp_temp, 10) || 0; S.took = S.tmp >= had; if (S.took) setTemp(S.tmp); if (o.by) S.by = true; c._shape = S; }
    save(); try { renderSpellSlots(); renderKnownSpells(); renderActiveEffects(); } catch (x) {} draw();
    say(S.other ? `${S.who}: ${S.name}` : `You are ${an(S.name)}: ${S.took ? S.tmp + ' Temporary Hit Points' : 'you keep your higher Temporary Hit Points'}`);
  }
  function choose(o) {
    const D = SP[o.spell], lim = limitOf(o.spell, o.to, o.limit), txt = lim < 1 ? ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[lim] || '0' : lim;
    vaultPick({ tab: 'bestiary', all: true, title: `${D.name}: ${D.what}, CR ${txt} or lower`, keep: r => { const n = crNum(r.d.cr); return n >= 0 && n <= lim && +r.d.hp > 0 && !r.d.npc && D.ok(r.d); }, label: () => o.change ? 'Change into this' : o.to === 'other' ? `Turn ${o.who} into this` : o.to === 'object' ? 'Turn the object into this' : 'Take this form', act: r => { take(r.d, o); } });
  }
  function shpGo(key, by) {
    if (!C() || window._previewMode) return; const g = s => $('shp-' + s + '-' + key), to = by ? 'me' : g('to')?.value || 'me', o = { spell: key, to, by, pay: by ? 'free' : g('pay')?.value || 'free' };
    if (to === 'other') { o.who = (g('who')?.value || '').trim() || 'Someone'; const f = String(g('lim')?.value || '').trim(); o.limit = crNum(f); if (!(o.limit >= 0)) { say('Type the target\'s level or Challenge Rating first', 'warn'); g('lim')?.focus(); return; } }
    if (to === 'object') o.who = (g('who')?.value || '').trim() || 'An object';
    try { closeModal('spell-detail-modal'); } catch (e) {} choose(o);
  }
  const shpChange = () => { if (mine() && SP[mine().spell].change) choose({ spell: mine().spell, to: 'me', change: true }); };
  function shpLeft(id, v) { const o = others().find(x => x.id === id); if (!o) return; o.left = Math.max(0, Math.min(9999, parseInt(v, 10) || 0)); if (!o.left && (o.object || SP[o.spell].noTempEnds)) { shpEnd(id); return; } save(); const el = $('shp-l-' + id); if (el && el.value !== String(o.left)) el.value = o.left; }
  function shpTo(key) { const v = $('shp-to-' + key).value; $('shp-x-' + key).hidden = v === 'me'; $('shp-lw-' + key).hidden = v !== 'other'; }

  // ── the parts on the page ──
  const btn = (t, f, main) => `<button type="button" class="${main ? 'btn-primary' : 'tbtn'} shp-b" onclick="${f}">${t}</button>`;
  function castBox(key) {
    const D = SP[key], ss = computeSpellSlotsForChar(C()), lv = (ss.levels || []).filter(l => l.level >= D.lv && l.max > l.used).map(l => l.level); if (ss.warlock && ss.warlock.slotLevel >= D.lv && ss.warlock.max > ss.warlock.used && !lv.includes(ss.warlock.slotLevel)) lv.push(ss.warlock.slotLevel); lv.sort((a, b) => a - b);
    const know = can(key), conc = C()._concentrating;
    return `<div class="shp-cast"><div class="shp-t"><b>${D.name}</b><span>${key === 'shapechange' ? `Any creature but a Construct or Undead, CR ${getLevel()} or lower` : key === 'polymorph' ? 'A Beast, CR up to the target\'s level or CR' : 'Any creature, CR up to the target\'s level or CR'}</span></div>
      ${know ? `<div class="shp-r">${D.others ? `<label>Target <select id="shp-to-${key}" onchange="shpTo('${key}')"><option value="me">Me</option><option value="other">Someone else</option>${D.object ? '<option value="object">An object</option>' : ''}</select></label>` : ''}<label>Cast with <select id="shp-pay-${key}">${lv.map(l => `<option value="${l}">Level ${l} slot</option>`).join('')}<option value="free">No slot (item, feature, scroll)</option></select></label></div>
        ${D.others ? `<div class="shp-r" id="shp-x-${key}" hidden><label>Name <input id="shp-who-${key}" type="text" maxlength="40" placeholder="Who or what"></label><label id="shp-lw-${key}">Level or CR <input id="shp-lim-${key}" type="text" inputmode="text" maxlength="4" size="4" placeholder="5"></label></div>` : ''}` : ''}
      <div class="shp-r">${know ? btn('Cast and choose a form', `shpGo('${key}')`, true) : ''}${D.others ? btn('Someone cast it on me', `shpGo('${key}',true)`) : ''}</div>${know && conc ? `<div class="shp-n">Casting this ends your Concentration on ${esc(conc.name || 'another spell')}.</div>` : ''}</div>`;
  }
  function formHead(S) { const D = SP[S.spell]; return `<div class="shp-t"><b>You are ${esc(an(S.name))}</b><span>${D.name}${S.conc ? ' · Concentration, up to 1 hour' : S.perm ? ' · until dispelled' : S.by ? ' · cast by someone else' : ''}</span></div>`; }
  const ctrls = (S, id) => (id === 'me' && SP[S.spell].change ? btn('Change form', 'shpChange()') : '') + (SP[S.spell].perm && !S.perm && !S.object ? btn('It lasted the hour', `shpKeep('${id}')`) : '') + btn('End', `shpEnd('${id}')`);
  function formsHtml() {
    const S = mine(), list = castable(); let h = '';
    if (S) h += `<section class="shp-sec">${formHead(S)}<ul class="shp-l">${rules(S).map(r => `<li>${r}</li>`).join('')}</ul>${card(S, ctrls(S, 'me'))}</section>`;
    others().forEach(o => { h += `<section class="shp-sec"><div class="shp-t"><b>${esc(o.who)} is ${esc(an(o.name))}</b><span>${SP[o.spell].name}${o.conc ? ' · you\'re concentrating' : o.perm ? ' · until dispelled' : ''}</span></div>
      <div class="shp-r"><label>${o.object ? 'Hit Points' : 'Temporary Hit Points'} <input type="number" min="0" inputmode="numeric" id="shp-l-${o.id}" value="${o.left}" onchange="shpLeft('${o.id}',this.value)"></label><span class="shp-n">of ${o.tmp}</span></div><details class="cm-form"><summary><b>Stat block</b></summary>${card(o, '')}</details><div class="shp-r">${ctrls(o, o.id)}</div></section>`; });
    if (list.length) h += `<section class="shp-sec"><div class="shp-t"><b>Transformation spells</b></div>${list.map(castBox).join('')}</section>`;
    return h;
  }
  let openMain = true;
  function place() {     // your form on the page the sheet is played from
    const S = mine(); let h = $('shp-main');
    if (!S) { if (h) h.remove(); } else {
      if (!h) { h = document.createElement('div'); h.id = 'shp-main'; }
      const ph = document.documentElement.classList.contains('m-ui'), to = (ph && document.querySelector('#page-m-play .m-view[data-v="fight"]')) || document.querySelector('#page-main.ui-on .ui-m') || document.querySelector('#page-main .main-mid') || $('page-main');
      if (to && h.parentElement !== to) to.prepend(h);
      const html = `<details${openMain ? ' open' : ''}><summary>${formHead(S)}</summary><p class="shp-n">Use this card while you're in the form. Its attacks are also at the top of Attacks &amp; Weapons. The scores, saves and skills elsewhere on the sheet are your normal ones.</p>${card(S, ctrls(S, 'me'))}</details>`;
      if (h._h !== html) { h.innerHTML = h._h = html; h.firstElementChild.ontoggle = e => { openMain = e.target.open; h._h = ''; }; }
    }
    const no = S && SP[S.spell].noCast; document.querySelectorAll('.shp-nocast').forEach(e => e.remove());
    if (no) ['page-spells', 'page-m-spells'].forEach(id => { const p = $(id); if (p) p.insertAdjacentHTML('afterbegin', `<div class="shp-nocast">You're ${esc(an(S.name))}: you can't cast spells in this form.</div>`); });
  }
  function draw() {
    if (!C()) return;
    try { updateFormsTabVisibility(); } catch (e) {} force = true; try { if ($('page-forms')?.classList.contains('active')) renderFormsTab(); } catch (e) {} finally { force = false; }
    try { place(); } catch (e) { console.warn('[forms]', e); } try { recalcAll(); } catch (e) {} try { window.shpHead?.(); window.mRefresh?.(); } catch (e) {}
  }
  const vit = () => { const S = mine(); if (!S || !S.sb) return null; try { const N = numbers(S); return { name: S.name, ac: String(N.ac), init: N.init, speed: N.walk, pp: String(N.pp), noCast: !!SP[S.spell].noCast }; } catch (e) { return null; } };

  // ── joining in with the rest of the sheet ──
  { const _u = updateFormsTabVisibility; window.updateFormsTabVisibility = updateFormsTabVisibility = function () { const t = $('tab-forms'), want = C() && (getOwnedFormItems().length || mine() || others().length || castable().length); if (!want) return _u.apply(this, arguments); if (t) t.style.display = ''; }; }
  { const _r = renderFormsTab; window.renderFormsTab = renderFormsTab = function () {
      const o = _r.apply(this, arguments), L = $('forms-list'); if (!L || !C()) return o; let b = $('shp-box'); if (!b) { b = document.createElement('div'); b.id = 'shp-box'; L.before(b); const i = L.parentElement.children[1]; if (i && i !== b) i.textContent = 'Forms you take with a spell or an item. Wild Shape has its own tab.'; }
      if (force || !(b.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName))) b.innerHTML = formsHtml(); L.style.display = getOwnedFormItems().length ? '' : 'none'; return o; }; }
  { const _s = updateSummonTabVisibility; window.updateSummonTabVisibility = updateSummonTabVisibility = function () { const o = _s.apply(this, arguments); try { updateFormsTabVisibility(); } catch (e) {} return o; }; }
  { const _c = clearConcentration; window.clearConcentration = clearConcentration = function () { const had = !!(C() && C()._concentrating), o = _c.apply(this, arguments); if (had && !busy) concOver(); return o; }; }
  { const _k = setConcentrationSpell; window.setConcentrationSpell = setConcentrationSpell = function () { if (!busy) concOver(); return _k.apply(this, arguments); }; }
  { const _d = debouncedSave; window.debouncedSave = debouncedSave = function () { const o = _d.apply(this, arguments); check(); return o; }; }
  { const _l = doLongRest; window.doLongRest = doLongRest = function () { const c = C(), o = _l.apply(this, arguments); if (c && c === C() && !window._previewMode) { const S = mine(); if (S && !S.perm) shpEnd('me'); others().filter(x => !x.perm).forEach(x => shpEnd(x.id)); } return o; }; }
  { const _e = enterApp; window.enterApp = enterApp = function () { const o = _e.apply(this, arguments); openMain = true; [60, 900].forEach(t => setTimeout(() => { try { updateFormsTabVisibility(); place(); window.shpHead?.(); } catch (e) {} }, t)); return o; }; }
  if (window.uiApply) { const _a = window.uiApply; window.uiApply = function () { const o = _a.apply(this, arguments); try { place(); } catch (e) {} return o; }; }
  if (typeof cmCollect === 'function') { const _m = cmCollect; window.cmCollect = cmCollect = function () { const o = _m.apply(this, arguments); try { const S = mine(); if (S) { const d = document.createElement('div'); d.innerHTML = card(S, ''); o.creatures.unshift(crModel(d.firstElementChild, SP[S.spell].name)); } } catch (e) { console.warn('[forms] pdf', e); } return o; }; }
  { const _b = renderSpellDetailBody; window.renderSpellDetailBody = renderSpellDetailBody = function (sp) { const o = _b.apply(this, arguments); try { const el = $('spell-detail-body'); if (el && sp && SP[sp.key] && C() && !window._previewMode) { const d = document.createElement('div'); d.className = 'shp-sec'; const S = mine(); d.innerHTML = S && S.spell === sp.key ? `${formHead(S)}<div class="shp-r">${ctrls(S, 'me')}</div>` : castBox(sp.key); $('shp-box') && ($('shp-box').innerHTML = ''); el.prepend(d); } } catch (e) { console.warn('[forms]', e); } return o; }; }
  { const _c2 = closeModal; window.closeModal = closeModal = function (id) { const o = _c2.apply(this, arguments); if (id === 'spell-detail-modal' && $('page-forms')?.classList.contains('active')) try { $('spell-detail-body').innerHTML = ''; renderFormsTab(); } catch (e) {} return o; }; }
  const st = document.createElement('style'); st.textContent = `.shp-sec{margin:0 0 18px;font-family:var(--font-ui)}.shp-t{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline;margin:0 0 8px}.shp-t b{font-size:16px;font-weight:600;color:var(--text-hi,var(--text))}.shp-t span,.shp-n{font-size:max(13px,var(--fmin,0px));color:var(--text2);line-height:1.45}.shp-n{margin:4px 0 8px}
.shp-cast{padding:14px;margin:0 0 10px;border:1px solid var(--border);border-radius:12px;background:var(--bg2)}.shp-r{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:0 0 10px}.shp-r[hidden],.shp-r label[hidden]{display:none}.shp-r:last-child{margin-bottom:0}.shp-r label{display:inline-flex;align-items:center;gap:8px;font-size:max(13px,var(--fmin,0px));color:var(--text2)}
.shp-r :is(select,input){min-height:36px;box-sizing:border-box;padding:4px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg3);color:var(--text);font:500 max(14px,var(--fmin,0px))/1.2 var(--font-ui);max-width:100%}.shp-r input[type=number]{width:84px}.shp-b{min-height:38px;padding:6px 14px!important;font:600 max(14px,var(--fmin,0px))/1.2 var(--font-ui)!important;letter-spacing:0!important;text-transform:none!important;border-radius:9px!important;width:auto!important}
.shp-l{margin:0 0 10px;padding-left:20px;font-size:max(14px,var(--fmin,0px));line-height:1.5;color:var(--text2)}.shp-card .crc-ctrl{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}.shp-card .crc-ab span{font-size:max(10px,var(--fmin,0px));color:var(--accent)}.shp-card :is(.crc-entry,.crc-props){font-size:max(14px,var(--fmin,0px));line-height:1.5}.shp-card .crc-entry>div{display:block;margin-top:4px}.shp-sp{color:var(--accent);cursor:pointer;text-decoration:underline dotted}
#shp-main{margin:0 0 14px}#shp-main>details{border:1px solid var(--accent);border-radius:12px;padding:12px 14px;background:var(--accent-bg)}#shp-main summary{cursor:pointer;list-style:none;display:flex;gap:10px;align-items:flex-start}#shp-main summary::-webkit-details-marker{display:none}#shp-main summary::after{content:'';flex:none;width:8px;height:8px;margin:6px 4px 0 auto;border:solid var(--text2);border-width:0 2px 2px 0;transform:rotate(45deg)}#shp-main details[open]>summary::after{transform:rotate(-135deg);margin-top:10px}#shp-main summary .shp-t{margin:0}#shp-main .shp-card{margin:0}
.shp-nocast{margin:0 0 12px;padding:10px 14px;border:1px solid var(--amber,var(--accent));border-radius:10px;font:500 max(14px,var(--fmin,0px))/1.4 var(--font-ui);color:var(--text);background:var(--bg2)}
html.m-ui .shp-r :is(select,input){min-height:44px;font-size:16px}html.m-ui .shp-b{min-height:44px}@media (max-width:480px){.shp-r label{flex:1 1 100%;justify-content:space-between}.shp-r label :is(select,input:not([type=number])){flex:1;min-width:0;max-width:65%}}`; document.head.appendChild(st);
  Object.assign(window, { shpGo, shpEnd, shpKeep, shpChange, shpLeft, shpTo, shpVitals: vit, shpDraw: draw, shpCardHTML: () => mine() ? card(mine(), '') : '' });
})();
