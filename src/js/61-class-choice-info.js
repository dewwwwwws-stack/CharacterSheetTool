// ═══════════════════════════════════════════════════════════
// CLASS CHOICES SAY WHAT THEY DO + QUICK PLAY KEY STATS (step 79, 30 Nov 2026)
// 1. Every option in the Class Choices panel that the sheet has text for gets an ⓘ: metamagic, maneuvers,
//    invocations, psionic disciplines, arcane shots, runes, tattoos, fighting styles, aspects, skills, weapons,
//    spells... Tapping it opens what the option does (even for options you can't pick yet, so you can compare).
//    hit dice, senses, languages, proficiencies, resistances, conditions) - and the same on the Quick Play PDF.
// ═══════════════════════════════════════════════════════════
const _CC = { defs: {} };
const _ccClean = s => String(s == null ? '' : s).replace(/\s*\([^)]*\)\s*$/, '').replace(/\s*[✓★🔒]\s*$/u, '').trim();
const _ccLc = s => _ccClean(s).toLowerCase();
const _ccEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// short, plain descriptions of what each skill covers
const SKILL_BLURBS = {
  acrobatics: 'Keeping your balance and footing: tumbling, flips, narrow ledges, icy ground, slipping out of a grapple.',
  animal_handling: 'Calming, controlling or reading an animal: steadying a mount, keeping a beast calm, sensing its intentions.',
  arcana: 'Knowing about magic: spells, magic items, eldritch symbols, magical traditions and the planes of existence.',
  athletics: 'Raw physical effort: climbing, jumping, swimming, and shoving or grappling a creature.',
  deception: 'Convincingly hiding the truth: lying, misleading, disguises and bluffing.',
  history: 'Recalling past events, people, wars, ancient civilisations and lost kingdoms.',
  insight: 'Reading a creature: spotting a lie, guessing its mood or what it will do next.',
  intimidation: 'Influencing someone with threats, hostile actions or an imposing presence.',
  investigation: 'Finding clues and working out how things fit together: searching for hidden objects, spotting a trap mechanism, deducing.',
  medicine: 'Stabilising a dying companion and recognising illness, wounds and what caused them.',
  nature: 'Knowing about terrain, plants, animals, weather and natural cycles.',
  perception: 'Noticing things with your senses: hearing, spotting a hidden creature, being aware of your surroundings.',
  performance: 'Entertaining an audience with music, dance, acting or storytelling.',
  persuasion: 'Influencing someone with tact, good nature or reasonable argument.',
  religion: 'Knowing about deities, rites, prayers, religious orders, holy symbols and cults.',
  sleight_of_hand: 'Manual trickery: pickpocketing, planting something on someone, palming or concealing an object.',
  stealth: 'Moving unseen and unheard: hiding, sneaking past guards, slipping away.',
  survival: 'Tracking, hunting, finding your way in the wild, predicting the weather and avoiding natural hazards.',
};
// the option's own paragraph from the choice's text ("Bear. While your Rage is active...")
function _ccFromDesc(def, name) {
  const text = String(def.desc || '').replace(/\s*\|\s*/g, '\n'); const nm = _ccClean(name); if (!text || !nm) return '';
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const head = s => new RegExp(`(?:^|\\n|[.!?:]\\s+)(?:\\*\\*)?${esc(s)}(?:\\s*\\([^)]*\\))?(?:\\*\\*)?\\s*[.:]\\s+`, 'i');
  const m = head(nm).exec(text); if (!m) return '';
  const start = m.index + m[0].length;
  const others = (def.options || []).map(o => _ccClean(typeof o === 'string' ? o : (o.label || o.name || o.value))).filter(o => o && o.toLowerCase() !== nm.toLowerCase());
  let end = text.length;
  others.forEach(o => { const r = head(o); r.lastIndex = 0; const mm = r.exec(text.slice(start)); if (mm) end = Math.min(end, start + mm.index + (mm[0].match(/^[.!?:]/) ? 1 : 0)); });
  const out = text.slice(start, end).trim();
  return out.length > 2500 ? out.slice(0, 2497) + '...' : out;
}
// what an option is: { title, meta, text } or { open() } for things that have their own window
function ccOptionInfo(defId, opt) {
  const def = _CC.defs[defId] || {};
  if (opt && typeof opt === 'object' && opt.desc) return { title: opt.label || opt.name || opt.value, text: opt.desc, meta: def.label || '' };
  const name = typeof opt === 'string' ? opt : (opt && (opt.label || opt.name || opt.value)) || '';
  const n = _ccLc(name); if (!n) return null;
  const R = (text, meta, title) => text ? { title: title || _ccClean(name), text: String(text), meta: meta || '' } : null;
  const inDict = D => D && Object.keys(D).find(k => _ccLc(k) === n);
  let k, x;
  if (def.optionDescs && (k = inDict(def.optionDescs)) && def.optionDescs[k]) return R(def.optionDescs[k], def.label);
  if (typeof SRD_METAMAGIC !== 'undefined' && (x = SRD_METAMAGIC.find(m => _ccLc(m.clean || m.name) === n))) return R(x.desc, 'Metamagic' + (x.cost != null && x.cost !== '' ? ` · ${x.cost} Sorcery Point${String(x.cost) === '1' ? '' : 's'}` : ''));
  if (typeof SRD_MANEUVERS !== 'undefined' && (x = SRD_MANEUVERS.find(m => _ccLc(m.clean || m.name) === n))) return R(x.desc, 'Maneuver · uses a Superiority Die');
  if (typeof SRD_INVOCATIONS !== 'undefined' && (x = SRD_INVOCATIONS.find(i => _ccLc(i.clean || i.name) === n))) return { open: () => openInvocationInfoModal(x.clean || x.name) };
  if (typeof ARCANE_SHOT_DESCS !== 'undefined' && (k = inDict(ARCANE_SHOT_DESCS))) return R(ARCANE_SHOT_DESCS[k], 'Arcane Shot');
  if (typeof DISCIPLINE_DESCS !== 'undefined' && (k = inDict(DISCIPLINE_DESCS))) return R(DISCIPLINE_DESCS[k], 'Psionic Discipline');
  if (window.RUNE_EXTRA && (k = inDict(window.RUNE_EXTRA))) return R(window.RUNE_EXTRA[k].desc, 'Rune');
  if (typeof FIGHTING_STYLE_DESCS !== 'undefined' && (k = inDict(FIGHTING_STYLE_DESCS))) return R(FIGHTING_STYLE_DESCS[k], 'Fighting Style');
  const own = _ccFromDesc(def, name); if (own) return R(own, def.label);
  try { const f = typeof findFeatCatalogEntry === 'function' ? findFeatCatalogEntry(_ccClean(name)) : null; if (f && f.desc) return { open: () => openFeatInfoModal(f.name || _ccClean(name)) }; } catch (e) {}
  const sk = (typeof SKILLS !== 'undefined' ? SKILLS : []).find(s => s.name.toLowerCase() === n);
  if (sk) return R(SKILL_BLURBS[sk.key], `Skill · uses ${({ str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' })[sk.ability]}`);
  if (typeof SRD_WEAPONS !== 'undefined' && (x = SRD_WEAPONS.find(w => String(w.name).toLowerCase() === n))) return { open: () => openWeaponMasteryInfoModal(x.name) };
  if (typeof SRD_SPELL_LIST !== 'undefined' && (x = SRD_SPELL_LIST.find(s => String(s.name).toLowerCase() === n))) return { open: () => openSpellDetailModal(x.key, x.name) };
  if (typeof SRD_GEAR !== 'undefined' && (x = SRD_GEAR.find(g => String(g.name).toLowerCase() === n && (g.desc || g.text)))) return R(x.desc || x.text, x.category || 'Equipment');
  return null;
}
function openChoiceOptionInfo(defId, opt) {
  const i = ccOptionInfo(defId, opt); if (!i) return;
  if (i.open) { i.open(); return; }
  const t = document.getElementById('feat-info-title'), b = document.getElementById('feat-info-body'); if (!t || !b) return;
  t.textContent = i.title;
  b.innerHTML = `${i.meta ? `<div style="font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--accent);margin-bottom:8px">${_ccEsc(i.meta)}</div>` : ''}<div style="font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));color:var(--text2);line-height:1.6">${typeof formatFeatureDescHtml === 'function' ? formatFeatureDescHtml(i.text) : _ccEsc(i.text)}</div>`;
  if (typeof linkifyGlossaryTerms === 'function') { try { b.innerHTML = linkifyGlossaryTerms(b.innerHTML, i.title); } catch (e) {} }
  openModal('feat-info-modal', true);
}
const _ccInfoBtn = (defId, opt) => { const s = document.createElement('span'); s.className = 'cc-i'; s.textContent = 'ⓘ'; s.title = 'What it does'; s.setAttribute('role', 'button'); s.tabIndex = 0;
  s.dataset.d = defId; s.dataset.o = opt; s.onclick = e => { e.stopPropagation(); e.preventDefault(); openChoiceOptionInfo(s.dataset.d, s.dataset.o); };
  s.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') s.onclick(e); }; return s; };
const _ccArg = (src, fn, i) => { const at = String(src || '').indexOf(fn + '('); if (at < 0) return null;
  const args = []; String(src).slice(at + fn.length + 1).replace(/'((?:\\'|[^'])*)'/g, (_, a) => { args.push(a.replace(/\\'/g, "'")); return ''; }); return args[i] ?? null; };
function _ccDecorate(el, def) {
  if (!el || !def || !def.id) return; _CC.defs[def.id] = def;
  // pills (metamagic, maneuvers, runes, tattoos, skills...)
  el.querySelectorAll('.choice-pill[onclick]').forEach(p => { if (p.querySelector('.cc-i')) return;
    const oc = p.getAttribute('onclick'); const opt = /toggleChoicePill/.test(oc) ? _ccArg(oc, 'toggleChoicePill', 1) : null; if (!opt) return;
    if (ccOptionInfo(def.id, opt)) p.appendChild(_ccInfoBtn(def.id, opt)); });
  // chosen-option chips with a remove ×: arcane shots, disciplines
  el.querySelectorAll('[onclick^="toggleArcaneShotOption("],[onclick^="toggleDiscipline("]').forEach(x => {
    const opt = _ccArg(x.getAttribute('onclick'), /^toggleArcane/.test(x.getAttribute('onclick')) ? 'toggleArcaneShotOption' : 'toggleDiscipline', 0);
    if (!opt || x.parentElement.querySelector('.cc-i') || !ccOptionInfo(def.id, opt)) return; x.parentElement.insertBefore(_ccInfoBtn(def.id, opt), x); });
  // dropdowns: an ⓘ for the chosen option and every option's text underneath
  const sel = el.querySelector('select');
  if (sel && Array.isArray(def.options) && def.options.length && def.options.length <= 40 && !el.querySelector('.cc-opts')) {
    const rows = def.options.map(o => { const v = typeof o === 'string' ? o : (o.label || o.name || o.value); const i = ccOptionInfo(def.id, o); return i ? { v, o, i } : null; }).filter(Boolean);
    if (rows.length) {
      const d = document.createElement('details'); d.className = 'cc-opts';
      d.innerHTML = `<summary>What ${rows.length === def.options.length ? 'each option does' : 'the options do'}</summary>` + rows.map(r => `<div class="cc-opt${String(sel.value) === String(typeof r.o === 'string' ? r.o : r.o.value) ? ' on' : ''}"><b>${_ccEsc(_ccClean(r.v) || r.v)}</b>${r.i.text ? ` <span>${_ccEsc(r.i.text.length > 600 ? r.i.text.slice(0, 597) + '...' : r.i.text)}</span>` : ` <a data-d="${_ccEsc(def.id)}" data-o="${_ccEsc(r.v)}" onclick="openChoiceOptionInfo(this.dataset.d,this.dataset.o)">Show</a>`}</div>`).join('');
      sel.insertAdjacentElement('afterend', d);
      const cur = () => def.options.find(o => String(typeof o === 'string' ? o : o.value) === String(sel.value));
      const b = _ccInfoBtn(def.id, ''); b.style.marginLeft = '6px'; b.onclick = e => { e.stopPropagation(); const o = cur(); if (o) openChoiceOptionInfo(def.id, typeof o === 'string' ? o : (o.label || o.value)); else d.open = true; };
      const lab = el.querySelector('.choice-label, label'); if (lab && !lab.querySelector('.cc-i')) lab.appendChild(b);
    }
  }
}
{ const _r = renderChoiceDef; renderChoiceDef = function (def) { const el = _r.apply(this, arguments); try { _ccDecorate(el, def); } catch (e) { console.warn('[class choice info]', e); } return el; }; window.renderChoiceDef = renderChoiceDef; }
{ const st = document.createElement('style'); st.textContent = `.cc-i{display:inline-block;margin-left:5px;font-size:max(11px,var(--fmin,0px));line-height:1;color:var(--accent);cursor:pointer;opacity:.85;pointer-events:auto}
.cc-i:hover{opacity:1;transform:scale(1.15)}.choice-pill.disabled .cc-i{pointer-events:auto;opacity:1}
.cc-opts{margin-top:6px;font-family:var(--font-body);font-size:max(12px,var(--fmin,0px));color:var(--text2)}.cc-opts summary{cursor:pointer;font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));color:var(--accent);letter-spacing:calc(.3px*var(--track,1))}
.cc-opt{padding:5px 0;border-bottom:1px solid var(--border);line-height:1.45}.cc-opt.on b{color:var(--accent)}.cc-opt a{color:var(--accent);cursor:pointer;text-decoration:underline}
.qp-abil{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:8px}@media (max-width:520px){.qp-abil{grid-template-columns:repeat(3,1fr)}}
.qp-abt{border:1px solid var(--border);border-radius:8px;padding:6px 4px;text-align:center;background:var(--bg3)}.qp-abt.prof{border-color:var(--accent)}
.qp-abt .qp-abn{font-family:var(--font-ui);font-size:max(9px,var(--fmin,0px));letter-spacing:calc(.8px*var(--track,1));color:var(--text3)}.qp-abt .qp-abs{font-size:20px;font-weight:700;color:var(--text-hi,var(--text));line-height:1.15}
.qp-abt .qp-abm{font-size:max(12px,var(--fmin,0px));font-weight:600;color:var(--accent)}.qp-abt .qp-abv{font-size:max(10px,var(--fmin,0px));color:var(--text3)}
.qp-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:max(12px,var(--fmin,0px));line-height:1.4}.qp-kv dt{color:var(--text3);font-family:var(--font-ui);font-size:max(10px,var(--fmin,0px));letter-spacing:calc(.4px*var(--track,1));text-transform:var(--caps,uppercase);padding-top:2px}.qp-kv dd{margin:0;color:var(--text)}`; document.head.appendChild(st); }
Object.assign(window, { ccOptionInfo, openChoiceOptionInfo });

// ── 2. Quick Play: abilities & key stats ───────────────────────────────
function _qpKeyStats() {
  const c = currentChar; if (!c) return null;
  const Q = window._qpData || {}, abs = Q.abs || (typeof getAbilities === 'function' ? getAbilities() : {}), prof = typeof getProf === 'function' ? getProf() : 2;
  const NAME = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const num = id => (document.getElementById(id)?.innerText || '').replace('−', '-').trim();
  const abilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(k => ({ key: k, name: NAME[k], score: abs[k] ?? 10, mod: abilityMod(abs[k] ?? 10),
    save: num('save-val-' + k) || _qpSign(abilityMod(abs[k] ?? 10)), saveProf: !!document.getElementById('save-dot-' + k)?.classList.contains('prof') }));
  const sk = k => parseInt(num('skill-val-' + k) || '0', 10) || 0;
  const passives = { perception: num('qs-pp') || String(10 + sk('perception')), insight: String(10 + sk('insight')), investigation: String(10 + sk('investigation')) };
  const hitDice = (c.classes || []).filter(e => e && e.class).map(e => { const cls = String(e.class).toLowerCase(), total = e.levels?.length || 0, used = (c.hd_used_by_class || {})[cls] || 0;
    return { cls: (SRD_CLASSES[cls] || {}).name || cls, die: 'd' + ((typeof getClassData === 'function' && getClassData(cls)?.die) || 8), total, used: Math.min(used, total), left: Math.max(0, total - used) }; });
  let casters = []; try { casters = getAllSpellcastingClasses().map(s => { const m = abilityMod(abs[s.ability] ?? 10);
    return { name: (SRD_CLASSES[s.cls] || {}).name || s.cls, ability: String(s.ability || '').toUpperCase(), dc: 8 + prof + m + (getSpellDCBonus() || 0), atk: prof + m + (getSpellAtkBonus() || 0) - spellAtkPenalty() }; }); } catch (e) {}
  const lines = id => (document.getElementById(id)?.innerText || '').split('\n').map(s => s.trim()).filter(Boolean);
  const senses = lines('senses-box').join(' · ');
  const rows = id => { const el = document.getElementById(id); if (!el || !el.querySelector('.skill-row')) return null; return typeof _atRows === 'function' ? _atRows(id) : [...el.querySelectorAll('.skill-row .skill-name')].map(x => x.textContent.trim()).filter(Boolean); };
  const languages = rows('lang-profs-summary') || lines('lang-profs-summary').filter(l => !/^none selected/i.test(l));
  const tools = rows('tool-profs-summary') || (() => { const L = lines('tool-profs-summary'), out = []; for (let i = 0; i < L.length; i++) { if (/^(STR|DEX|CON|INT|WIS|CHA)$/.test(L[i]) || /^[+−-]\d+$/.test(L[i]) || /\(owned\)/i.test(L[i])) continue; out.push(L[i]); } return out; })();
  const w = c.weaponArmorProfs || {};
  const armor = [w.light_armor && 'Light', w.medium_armor && 'Medium', w.heavy_armor && 'Heavy', w.shields && 'Shields'].filter(Boolean);
  const weapons = [(w.simple_weapons || w.simple_melee_weapons) && 'Simple', w.martial_weapons && 'Martial', ...(c.customWeaponArmorProfs || [])].filter(Boolean);
  const ds = c.damageStates || {}, cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const res = Object.keys(ds).filter(k => ds[k] && ds[k] !== 'immune' && ds[k] !== 'vulnerable').map(cap), imm = Object.keys(ds).filter(k => ds[k] === 'immune').map(cap), vul = Object.keys(ds).filter(k => ds[k] === 'vulnerable').map(cap);
  const condImm = (c.conditionImmunities || []).map(x => cap(typeof x === 'string' ? x : x.name || ''));
  const conds = [...(c.conditions || []), ...(c.customConditions || [])].map(x => cap(typeof x === 'string' ? x : (x.name || ''))).filter(Boolean);
  return { abilities, prof, passives, hitDice, casters, senses, languages, tools, armor, weapons, res, imm, vul, condImm, conds, exhaustion: c.exhaustion || 0,
    size: c.sizeCurrentOverride || c.sizeOverride || '' };
}
// the lines both the page and the PDF show, in order
function _qpKeyLines(K) {
  const out = [];
  out.push(['Proficiency', _qpSign(K.prof)]);
  out.push(['Passive', `Perception ${K.passives.perception} · Insight ${K.passives.insight} · Investigation ${K.passives.investigation}`]);
  K.casters.forEach(s => out.push([`${s.name} spells`, `save DC ${s.dc} · ${_qpSign(s.atk)} to hit (${s.ability})`]));
  if (K.hitDice.length) out.push(['Hit Dice', K.hitDice.map(h => `${h.left}/${h.total} ${h.die}${K.hitDice.length > 1 ? ' (' + h.cls + ')' : ''}`).join(' · ')]);
  if (K.senses) out.push(['Senses', K.senses]);
  if (K.res.length || K.imm.length || K.vul.length || K.condImm.length) out.push(['Defences', [K.res.length && 'Resist ' + K.res.join(', '), K.imm.length && 'Immune ' + K.imm.join(', '), K.condImm.length && 'Immune to ' + K.condImm.join(', '), K.vul.length && 'Vulnerable ' + K.vul.join(', ')].filter(Boolean).join(' · ')]);
  if (K.conds.length || K.exhaustion) out.push(['Conditions', [...K.conds, K.exhaustion ? `Exhaustion ${K.exhaustion} (−${2 * K.exhaustion} to d20 tests, −${5 * K.exhaustion} ft speed)` : ''].filter(Boolean).join(' · ')]);
  if (K.armor.length || K.weapons.length) out.push(['Training', [K.armor.length && 'Armour: ' + K.armor.join(', '), K.weapons.length && 'Weapons: ' + K.weapons.join(', ')].filter(Boolean).join(' · ')]);
  if (K.tools.length) out.push(['Tools', K.tools.join(', ')]);
  if (K.languages.length) out.push(['Languages', K.languages.join(', ')]);
  return out;
}
function _qpKeyCardHtml() {
  const K = _qpKeyStats(); if (!K) return '';
  const slug = 'abilities-key-stats', shut = typeof _qpShut === 'function' && !!_qpShut()[slug];
  const tiles = K.abilities.map(a => `<div class="qp-abt${a.saveProf ? ' prof' : ''}" title="${_qpE(a.name)}: score ${a.score}, modifier ${_qpSign(a.mod)}, saving throw ${_qpE(a.save)}${a.saveProf ? ' (proficient)' : ''}"><div class="qp-abn">${a.key.toUpperCase()}</div><div class="qp-abs">${a.score}</div><div class="qp-abm">${_qpSign(a.mod)}</div><div class="qp-abv">save ${_qpE(a.save)}${a.saveProf ? ' ●' : ''}</div></div>`).join('');
  const kv = _qpKeyLines(K).map(([l, v]) => `<dt>${_qpE(l)}</dt><dd>${_qpE(v)}</dd>`).join('');
  return `<div class="qp-card${shut ? ' qp-shut' : ''}" id="qp-c-${slug}"><div class="qp-h" onclick="qpToggleCard('${slug}')" title="Tap to fold or unfold"><span class="qp-ht">Abilities &amp; Key Stats</span><span class="qp-hs">score · modifier · save (● proficient)</span></div><div class="qp-cb"><div class="qp-abil">${tiles}</div><dl class="qp-kv">${kv}</dl></div></div>`;
}
{ const _r = renderQuickPlay; renderQuickPlay = function () { const x = _r.apply(this, arguments);
    try { const body = document.getElementById('qp-body'), side = body && body.querySelector('.qp-side'); if (side && !document.getElementById('qp-c-abilities-key-stats')) {
        side.insertAdjacentHTML('afterbegin', _qpKeyCardHtml());
        const bar = body.querySelector('.qp-bar'); if (bar && !bar.querySelector('[data-qp="stats"]')) bar.insertAdjacentHTML('afterbegin', `<a href="#" data-qp="stats" onclick="return qpJump('abilities-key-stats')">Stats</a>`); } } catch (e) { console.warn('[quick play stats]', e); }
    return x; }; window.renderQuickPlay = renderQuickPlay; }
Object.assign(window, { _qpKeyStats, _qpKeyLines });
