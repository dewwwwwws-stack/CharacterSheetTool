// ═══════════════════════════════════════════════════════════════════════
// 5e AND 5.5e. Every character follows one set of rules: currentChar.ruleset '2014' is 5e (SRD 5.1), anything else is 5.5e (SRD 5.2).
// When a 5e character is open, the sheet's own tables (classes, subclasses, species, backgrounds, feats, spells, items, conditions,
// rules...) hold the 2014 versions, under the same class and subclass keys, so everything built on them works for both.
// The few rules that live in code ask ed14() (01-core.js). The 2014 data is data/data-srd14.b64, unpacked the first time it is needed.
// ═══════════════════════════════════════════════════════════════════════
const Edition = (() => {
  let D = null, cur = '2024', T = null; const ORIG = new Map();
  const lc = v => String(v || '').toLowerCase().trim(), esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const data = () => { if (D) return D; const bin = atob(document.getElementById('data-srd14').textContent.trim()), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return D = JSON.parse(new TextDecoder().decode(_inflateRaw(a))); };
  const get = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const up = (steps, top) => Array.from({ length: 21 }, (_, l) => { let v = 0; for (const [at, n] of steps) if (l >= at) v = n; return v; });   // [[level, value], ...] → a table by level
  const R = (id, name, recovery, steps, more) => Object.assign({ id, name, recovery, maxByLevel: up(steps), desc: '' }, more || {});
  const lvl = l => up([[1, 0]]).map((_, i) => i >= (l || 1) ? i : 0);
  const ALL = ['bard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'];
  const DRAGON = ['Black (Acid)', 'Blue (Lightning)', 'Brass (Fire)', 'Bronze (Lightning)', 'Copper (Acid)', 'Gold (Fire)', 'Green (Poison)', 'Red (Fire)', 'Silver (Cold)', 'White (Cold)'];
  const FOES = ['Aberrations', 'Beasts', 'Celestials', 'Constructs', 'Dragons', 'Elementals', 'Fey', 'Fiends', 'Giants', 'Monstrosities', 'Oozes', 'Plants', 'Undead', 'Two humanoid races'];
  const LAND = ['Arctic', 'Coast', 'Desert', 'Forest', 'Grassland', 'Mountain', 'Swamp'];

  // ── the 2014 value of each table ──
  function tables() {
    if (T) return T; const d = data(), C = d.classes, desc = (c, n) => ((C[c].features.find(f => f.name === n) || {}).desc) || '', sub = (k, n) => ((d.subs[k].features.find(f => f.name === n) || {}).desc) || '';
    const drop = (id, label, minLevel, options, text, more) => Object.assign({ id, label, minLevel, type: 'dropdown', options, desc: text, wires: ['display'] }, more || {});
    const exp = (id, label, minLevel, cls) => ({ id, label, minLevel, type: 'skill-select-expert', count: 2, pool: 'all_proficient', desc: desc(cls, 'Expertise'), wires: [] });
    const style = (id, cls, minLevel, L, more) => drop(id, id === 'fighting_style_champion' ? 'Additional Fighting Style' : 'Fighting Style', minLevel, L, desc(cls, 'Fighting Style'), more);
    const FS = Object.keys(d.fs), weapons = SRD_WEAPONS.filter(w => !w.unarmed && w.list === 'melee' && /simple|martial/i.test(w.type) && w.key !== 'staff').map(w => w.name);
    const secrets = (id, label, minLevel, more) => Object.assign({ id, label, minLevel, type: 'magical-secrets', sourceLists: ALL, desc: desc('bard', 'Magical Secrets'), wires: ['display'] }, more);
    const choices = {
      barbarian: [], cleric: [], monk: [], wizard: [
        { id: 'spell_mastery_1st', label: 'Spell Mastery - 1st Level Spell', minLevel: 18, type: 'magical-secrets', count: 1, sourceLists: ['wizard'], levelFilter: [1], desc: desc('wizard', 'Spell Mastery'), wires: ['display'] },
        { id: 'spell_mastery_2nd', label: 'Spell Mastery - 2nd Level Spell', minLevel: 18, type: 'magical-secrets', count: 1, sourceLists: ['wizard'], levelFilter: [2], desc: desc('wizard', 'Spell Mastery'), wires: ['display'] },
        { id: 'signature_spells', label: 'Signature Spells', minLevel: 20, type: 'magical-secrets', count: 2, sourceLists: ['wizard'], levelFilter: [3], desc: desc('wizard', 'Signature Spells'), wires: ['display'] }],
      bard: [exp('expertise_1', 'Expertise (Level 3)', 3, 'bard'), exp('expertise_2', 'Expertise (Level 10)', 10, 'bard'), secrets('magical_secrets', 'Magical Secrets', 10, { forClass: 'bard', countByLevel: up([[10, 2], [14, 4], [18, 6]]) })],
      druid: [drop('circle_of_the_land_type', 'Circle of the Land - Land', 2, LAND, sub('druid/land', 'Circle Spells'), { showIfSubclass: 'Circle of the Land' })],
      fighter: [style('fighting_style', 'fighter', 1, FS), style('fighting_style_champion', 'fighter', 10, FS, { showIfSubclass: 'Champion' })],
      paladin: [style('fighting_style_paladin', 'paladin', 2, ['Defense', 'Dueling', 'Great Weapon Fighting', 'Protection'])],
      ranger: [style('fighting_style_ranger', 'ranger', 2, ['Archery', 'Defense', 'Dueling', 'Two-Weapon Fighting']),
        ...[[1, 'favored_enemy'], [6, 'favored_enemy_2'], [14, 'favored_enemy_3']].map(([l, id]) => drop(id, `Favored Enemy (Level ${l})`, l, FOES, desc('ranger', 'Favored Enemy'))),
        ...[[1, 'natural_explorer'], [6, 'natural_explorer_2'], [10, 'natural_explorer_3']].map(([l, id]) => drop(id, `Natural Explorer (Level ${l})`, l, [...LAND, 'Underdark'], desc('ranger', 'Natural Explorer')))],
      rogue: [exp('expertise_rogue_1', 'Expertise (Level 1)', 1, 'rogue'), exp('expertise_rogue_2', 'Expertise (Level 6)', 6, 'rogue')],
      sorcerer: [{ id: 'metamagic', label: 'Metamagic Options', minLevel: 3, type: 'multi-select', countByLevel: up([[3, 2], [10, 3], [17, 4]]), options: d.meta.map(m => m.name), desc: desc('sorcerer', 'Metamagic'), wires: ['display'] }],
      warlock: [{ id: 'eldritch_invocations', label: 'Eldritch Invocations', minLevel: 2, type: 'invocation-select', countByLevel: up([[2, 2], [5, 3], [7, 4], [9, 5], [12, 6], [15, 7], [18, 8]]), wires: ['extra_attack', 'display'] },
        { id: 'pact_boon', label: 'Pact Boon', minLevel: 3, type: 'dropdown', options: Object.keys(d.pick.pact), desc: desc('warlock', 'Pact Boon') + ' | ' + Object.entries(d.pick.pact).map(([n, t]) => n + '. ' + t).join(' | '), wires: ['display'] },
        drop('pact_weapon_type', 'Pact Weapon', 3, weapons, d.pick.pact['Pact of the Blade'], { showIf: { id: 'pact_boon', equals: 'Pact of the Blade' } }),
        drop('fiendish_resilience_type', 'Fiendish Resilience - Damage Type', 10, ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'], sub('warlock/the fiend', 'Fiendish Resilience'), { showIfSubclass: 'The Fiend' })],
    };
    const old = ORIG.get('SRD_CLASS_RESOURCES') || SRD_CLASS_RESOURCES, keep = (c, id) => (old[c] || []).find(r => r.id === id), osup = ORIG.get('SUPPLEMENTAL_CLASS_RESOURCES') || SUPPLEMENTAL_CLASS_RESOURCES;
    const F = (id, name, ab, min, rec, more) => Object.assign({ id, name, type: 'formula', maxFormula: `Math.max(1,${ab}_mod)`, recovery: rec, minLevel: min, desc: '' }, more || {});
    const resources = {
      barbarian: [R('rage', 'Rage', 'long', [[1, 2], [3, 3], [6, 4], [12, 5], [17, 6], [20, 99]], { desc: desc('barbarian', 'Rage') })],
      bard: [F('bardic_inspiration', 'Bardic Inspiration', 'cha', 1, 'long', { srFrom: { cls: 'bard', all: 5 }, desc: desc('bard', 'Bardic Inspiration') })],
      cleric: [R('channel_divinity', 'Channel Divinity', 'short', [[2, 1], [6, 2], [18, 3]], { featureName: 'Channel Divinity (1/rest)' })],
      druid: [R('wild_shape', 'Wild Shape', 'short', [[2, 2], [20, 99]], { linkedField: '_wsUsesUsed', desc: desc('druid', 'Wild Shape') })],
      fighter: [R('second_wind', 'Second Wind', 'short', [[1, 1]]), R('action_surge', 'Action Surge', 'short', [[2, 1], [17, 2]], { featureName: 'Action Surge (1 use)' }), R('indomitable', 'Indomitable', 'long', [[9, 1], [13, 2], [17, 3]], { featureName: 'Indomitable (1 use)' })],
      monk: [Object.assign(R('focus_points', 'Ki Points', 'short', []), { maxByLevel: lvl(2), featureName: 'Ki' })],
      paladin: [Object.assign({ id: 'divine_sense', name: 'Divine Sense', type: 'formula', maxFormula: 'Math.max(1,1+cha_mod)', recovery: 'long', desc: '' }), Object.assign({}, keep('paladin', 'lay_on_hands'), { desc: desc('paladin', 'Lay on Hands'), featureName: 'Lay on Hands' }), R('channel_divinity_pal', 'Channel Divinity', 'short', [[3, 1]]), F('cleansing_touch', 'Cleansing Touch', 'cha', 14, 'long')],
      ranger: [], rogue: [R('stroke_of_luck', 'Stroke of Luck', 'short', [[20, 1]])],
      sorcerer: [Object.assign(R('sorcery_points', 'Sorcery Points', 'long', []), { maxByLevel: lvl(2), featureName: 'Font of Magic' }), keep('sorcerer', 'font_of_magic')].filter(Boolean),
      warlock: [R('eldritch_master', 'Eldritch Master', 'long', [[20, 1]])],
      wizard: [R('signature_spells_free', 'Signature Spells', 'short', [[20, 2]]), keep('wizard', 'arcane_recovery')].filter(Boolean),
    };
    const sup = { cleric: [R('divine_intervention', 'Divine Intervention', 'long', [[10, 1]])], warlock: (osup.warlock || []).filter(r => /^mystic_arcanum/.test(r.id)).map(r => Object.assign({}, r, { featureName: `Mystic Arcanum (${r.id.slice(-1)}th level)` })) };
    const subres = {
      'druid/land': [{ id: 'sc_land_recovery', name: 'Natural Recovery', _max: 1, recovery: 'long rest', minLevel: 2 }], 'monk/open hand': [{ id: 'sc_openhand_wholeness', name: 'Wholeness of Body', _max: 1, recovery: 'long rest', minLevel: 6 }],
      'paladin/devotion': [{ id: 'sc_devotion_nimbus', name: 'Holy Nimbus', _max: 1, recovery: 'long rest', minLevel: 20 }], 'warlock/the fiend': [{ id: 'sc_fiend_luck', name: "Dark One's Own Luck", _max: 1, recovery: 'short rest', minLevel: 6 }, { id: 'sc_fiend_hurl', name: 'Hurl Through Hell', _max: 1, recovery: 'long rest', minLevel: 14 }],
    };
    const S = (...w) => ({ simple: true, martial: false, specific: w }), only = (...w) => ({ simple: false, martial: false, specific: w }), M = { simple: true, martial: true, specific: [] };
    const BR = ['hand_crossbow', 'longsword', 'rapier', 'shortsword'], WZ = ['dagger', 'dart', 'sling', 'quarterstaff', 'light_crossbow'], DR = ['club', 'dagger', 'dart', 'javelin', 'mace', 'quarterstaff', 'scimitar', 'sickle', 'sling', 'spear'];
    const nm = k => (SRD_WEAPONS.find(w => w.key === k) || { name: k }).name, G = (armor, weapons) => ({ armor, weapons }), L = 'Light Armor', Md = 'Medium Armor', H = 'Heavy Armor', Sh = 'Shields', SW = 'Simple Weapons', MW = 'Martial Weapons';
    const A = (l, m, h, s) => Object.assign({}, l && { light: true }, m && { medium: true }, h && { heavy: true }, s && { shield: true });
    const row = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v, k)]));
    const slotT = ORIG.get('SPELL_SLOT_TABLES') || SPELL_SLOT_TABLES, noFirst = t => Object.assign({}, t, { note: '', rows: t.rows.map(r => r[0] === 1 ? [1, ...r.slice(1).map(() => 0)] : r) });
    const wl = Object.assign({}, slotT.warlock, { columns: slotT.warlock.columns.map(c => c.key === 'prepared' ? Object.assign({}, c, { label: 'Known' }) : c), rows: slotT.warlock.rows.map((r, i) => Object.assign({}, r, { invocations: choices.warlock[0].countByLevel[i + 1] || '—', prepared: C.warlock.spellcasting.spellsKnown[i] })) });
    const scale = ORIG.get('CLASS_SCALING_TABLES') || CLASS_SCALING_TABLES, die = l => l >= 17 ? '1d10' : l >= 11 ? '1d8' : l >= 5 ? '1d6' : '1d4';
    const mk = (t, fn, cols) => t && Object.assign({}, t, { columns: cols ? t.columns.map(c => cols[c.key] ? Object.assign({}, c, { label: cols[c.key] }) : c) : t.columns, rows: t.rows.map(r => Object.assign({}, r, fn(r))) });
    const fx = JSON.parse(JSON.stringify(SRD_WEAPONS)).filter(w => !['musket', 'pistol'].includes(w.key)).map(w => { delete w.mastery; if (w.key === 'trident') { w.damage = Object.assign({}, w.damage, { die: 6 }); if (w.versatile && w.versatile.die) w.versatile.die = 8; } if (w.key === 'war_pick') { delete w.versatile; w.properties = (w.properties || []).filter(p => !/versatile/i.test(typeof p === 'string' ? p : p.name)); } return w; });
    const cd = {}; for (const [k, u] of Object.entries(d.up)) if (u.cantrip) cd[k] = (ORIG.get('CANTRIP_DAMAGE') || get('CANTRIP_DAMAGE') || {})[k];
    const su = {}; for (const [k, u] of Object.entries(d.up)) { su[k] = Object.assign({}, u); delete su[k].beams; }
    const bone = f => Object.assign({}, f), ex = ['', 'Disadvantage on ability checks', 'Also: Speed halved', 'Also: Disadvantage on attack rolls and saving throws', 'Also: Hit Point maximum halved', 'Also: Speed reduced to 0', '☠ Dead (Exhaustion 6)'];
    // the 2014 beasts in the short form Wild Shape reads; the sheet adds the ability modifier to the damage itself
    const beasts = d.creatures.filter(e => e.t === 'beast' && !/swarm/i.test(e.n)).map(e => { const b = e.sb, st = b.stats, md = v => Math.floor((v - 10) / 2), n = { '1/8': .125, '1/4': .25, '1/2': .5 }[e.cr] ?? +e.cr, pb = n >= 5 ? 3 : 2;
      const attacks = [], actions = [], cap = x => x.charAt(0).toUpperCase() + x.slice(1), sk = {}; (b.skillsaves || []).forEach(o => Object.entries(o).forEach(([k, v]) => { sk[k.toLowerCase().replace(/ /g, '_')] = parseInt(v, 10); }));
      for (const x of b.actions || []) { const m = /([+-]\d+) to hit/.exec(x.desc), h = m && /Hit:\s*(?:(\d+)\s*(?:\((\d+d\d+)[^)]*\))?)\s+(\w+) damage/i.exec(x.desc); if (!h) { actions.push({ name: x.name, desc: x.desc }); continue; }
        const hit = +m[1] - pb, rng = /range (\d+(?:\/\d+)?)/.exec(x.desc), reach = /reach (\d+)/.exec(x.desc), bm = /\(\d+d\d+\s*([+-])\s*(\d+)\)/.exec(h[0]), bon = bm ? (bm[1] === '-' ? -bm[2] : +bm[2]) : /\(\d+d\d+\)/.test(h[0]) ? 0 : null, rest = x.desc.slice(h.index + h[0].length).replace(/^[\s.,;]+(and |plus )?/, ''), type = cap(h[3]);
        attacks.push(Object.assign({ name: x.name, hit: +m[1], ability: (bon === null ? hit === md(st[0]) : bon === md(st[0])) ? 1 : 2, range: reach ? `Melee (${reach[1]} ft)` : `Ranged (${rng ? rng[1] : 5} ft)`, dmg: `${h[2] || Math.max(1, h[1] - (h[1] > 1 ? md(st[hit === md(st[0]) ? 0 : 1]) : 0))} ${type}`, dmgType: type }, rest ? { desc: cap(rest) } : {})); }
      return { key: e.k.split('|')[0], name: e.n, cr: e.cr, crNum: n, size: e.sz, type: 'general', ac: parseInt(b.ac, 10), hp: b.hp, speed: String(b.speed).replace(/ft\./g, 'ft'), scores: st, skills: sk, senses: String(b.senses || '').replace(/,?\s*passive Perception \d+/i, '').replace(/ft\./g, 'ft'), proficiencyBonus: pb, attacks, traits: b.traits || [], actions }; }).sort((x, y) => x.crNum - y.crNum || x.name.localeCompare(y.name));
    T = {
      WILD_SHAPE_BEASTS: beasts,
      SRD_CLASSES: C, SRD_SUBCLASSES: d.subs, SRD_BACKGROUNDS: d.backgrounds, SRD_FEATS: d.feats, SRD_FEATS_FULL: d.feats, SRD_SPELL_LIST: d.spells, SRD_INVOCATIONS: d.inv, SRD_METAMAGIC: d.meta, SRD_WEAPONS: fx, CONDITION_INFO: Object.assign({}, ORIG.get('CONDITION_INFO') || CONDITION_INFO, d.cond),
      RULES_GLOSSARY: d.glossary, SRD_CLASS_CHOICES: choices, SRD_CLASS_RESOURCES: resources, SUPPLEMENTAL_CLASS_RESOURCES: sup, SRD_SUBCLASS_RESOURCES: subres, SUPPLEMENTAL_SUBCLASS_RESOURCES: { 'wizard/evoker': (ORIG.get('SUPPLEMENTAL_SUBCLASS_RESOURCES') || SUPPLEMENTAL_SUBCLASS_RESOURCES)['wizard/evoker'] || [] },
      CLASS_CAPSTONE_ABILITY: { barbarian: [20, ['str', 'con'], 'Primal Champion'] }, CLASS_SKILL_POOLS: row(d.info, v => v.skillPool), CLASS_SKILL_COUNTS: row(d.info, v => v.skillCount),
      CLASS_WEAPON_PROFS: { barbarian: M, bard: S(...BR), cleric: S(), druid: only(...DR), fighter: M, monk: S('shortsword'), paladin: M, ranger: M, rogue: S(...BR), sorcerer: only(...WZ), warlock: S(), wizard: only(...WZ) },
      CLASS_WEAPON_ARMOR_GRANTS: { barbarian: G([L, Md, Sh], [SW, MW]), bard: G([L], [SW, ...BR.map(nm)]), cleric: G([L, Md, Sh], [SW]), druid: G([L, Md, Sh], DR.map(nm)), fighter: G([L, Md, H, Sh], [SW, MW]), monk: G([], [SW, 'Shortsword']), paladin: G([L, Md, H, Sh], [SW, MW]), ranger: G([L, Md, Sh], [SW, MW]), rogue: G([L], [SW, ...BR.map(nm)]), sorcerer: G([], WZ.map(nm)), warlock: G([L], [SW]), wizard: G([], WZ.map(nm)) },
      CLASS_ARMOR_TRAINING: { barbarian: A(1, 1, 0, 1), bard: A(1), cleric: A(1, 1, 0, 1), druid: A(1, 1, 0, 1), fighter: A(1, 1, 1, 1), paladin: A(1, 1, 1, 1), ranger: A(1, 1, 0, 1), rogue: A(1), warlock: A(1) },
      MULTICLASS_PROFICIENCIES: { barbarian: { weapon: M, armor: A(0, 0, 0, 1) }, bard: { skillCount: 1, skillPool: 'any', toolChoice: { count: 1, categories: ['Musical Instruments'] }, armor: A(1) }, cleric: { armor: A(1, 1, 0, 1) }, druid: { armor: A(1, 1, 0, 1) }, fighter: { weapon: M, armor: A(1, 1, 0, 1) }, monk: { weapon: S('shortsword') }, paladin: { weapon: M, armor: A(1, 1, 0, 1) },
        ranger: { skillCount: 1, skillPool: d.info.ranger.skillPool, weapon: M, armor: A(1, 1, 0, 1) }, rogue: { skillCount: 1, skillPool: d.info.rogue.skillPool, tools: ["Thieves' Tools"], armor: A(1) }, sorcerer: {}, warlock: { weapon: S(), armor: A(1) }, wizard: {} },
      CLASS_STARTING_EQUIPMENT: row(KIT, v => ({ picks: v.picks, fixed: v.fixed, choices: [{ label: 'A', items: [], gold: 0 }] })),
      CLASS_LANGUAGE_GRANTS: { druid: ['Druidic'], rogue: ["Thieves' Cant"] }, CLASS_LANGUAGE_CHOICES: {}, FEATURE_GRANTED_SPELLS: [],
      SUBCLASS_FIXED_GRANTS: { monk: ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(save => ({ lv: 14, save })), rogue: [{ lv: 15, save: 'wis' }] },
      SUBCLASS_CONDITION_IMMUNITY_TABLE: { 'druid/land': { minLevel: 10, conds: ['Poisoned'] }, 'paladin/devotion': { minLevel: 7, conds: ['Charmed'] } }, CLASS_SENSE_TABLE: { blindsight: { rogue: { minLevel: 14, ft: 10, stacks: false } }, telepathy: {} },
      SPELL_SLOT_TABLES: Object.assign({}, slotT, { paladin: noFirst(slotT.paladin), ranger: noFirst(slotT.ranger), warlock: wl }), CLASS_SCALING_TABLES: Object.assign({}, scale, { monk: mk(scale.monk, r => ({ ma: die(r.level) }), { fp: 'Ki Points' }), barbarian: mk(scale.barbarian, r => ({ rages: r.level >= 20 ? 'Unlimited' : up([[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]])[r.level] })) }),
      MONK_MARTIAL_DIE: up([[1, 4], [5, 6], [11, 8], [17, 10]]), EXHAUSTION_EFFECTS: ex, SPELL_UPCAST: su, CANTRIP_DAMAGE: Object.fromEntries(Object.entries(cd).filter(x => x[1])), FIGHTING_STYLE_DESCS: Object.assign({}, ORIG.get('FIGHTING_STYLE_DESCS') || FIGHTING_STYLE_DESCS, d.fs),
      FEAT_ENGINE: {}, FEAT_EXTRA_CHOICES: {}, FEAT_ASI_CHOICES: {}, FEAT_RESISTANCE_CHOICES: {}, ORIGIN_FEATS: [], SPECIES_TEXT: {}, SUBCLASS_INLINE_TABLES: {},
      ACTIVE_EFFECT_DEFS: (() => { const o = Object.assign({}, ORIG.get('ACTIVE_EFFECT_DEFS') || ACTIVE_EFFECT_DEFS); delete o.innate_sorcery; if (o.dragon_wings) o.dragon_wings = Object.assign({}, o.dragon_wings, { subclasses: ['draconic bloodline'], minLevel: 14, flySpeed: 30, desc: 'A flying speed equal to your speed, until you dismiss the wings' }); if (o.rage) o.rage = Object.assign({}, o.rage, { desc: desc('barbarian', 'Rage').split(' | ').slice(0, 5).join(' ') }); return o; })(),
      SRD_FEATURE_FX: [{ key: 'second_story_work', name: 'Second-Story Work', cls: 'rogue', sub: 'thief', lv: 3, f: { climb: 'walk', lines: ['Climbing costs no extra movement; a running jump covers more ground by your Dexterity modifier in feet'] } }, { key: 'radiant_strikes', name: 'Improved Divine Smite', cls: 'paladin', lv: 11, f: { wDice: [1, 8, 'Radiant'], melee: true } },
        { key: 'aura_of_devotion', name: 'Aura of Devotion', cls: 'paladin', sub: 'devotion', lv: 7, f: { condImm: ['charmed'], lines: ["You and friendly creatures within 10 ft can't be charmed"] } }, { key: 'aura_of_courage', name: 'Aura of Courage', cls: 'paladin', lv: 10, f: { condImm: ['frightened'], lines: ["You and friendly creatures within 10 ft can't be frightened"] } },
        { key: 'purity_of_body', name: 'Purity of Body', cls: 'monk', lv: 10, f: { condImm: ['poisoned'], lines: ['Immune to disease and poison'] } }, { key: 'mindless_rage', name: 'Mindless Rage', cls: 'barbarian', sub: 'berserker', lv: 6, when: () => isEffectActive('rage'), f: { condImm: ['charmed', 'frightened'], lines: ["While raging: can't be charmed or frightened"] } }].map(bone),
      SRD_FEATURE_TOGGLES: [{ key: 'empty_body', name: 'Empty Body', cls: 'monk', lv: 18, cost: '4 ki points · 1 minute', f: () => ({ resistAllExcept: ['Force'], lines: ['Invisible, and resistance to all damage except force'] }) },
        { key: 'sacred_weapon', name: 'Sacred Weapon', cls: 'paladin', sub: 'devotion', lv: 3, cost: 'Channel Divinity · 1 minute', f: () => ({ wAtk: Math.max(1, abilityMod(getAbilities().cha)), melee: true, lines: ['One weapon: + your Charisma modifier to hit (minimum +1); it counts as magical', 'It sheds bright light 20 ft, dim light 20 ft more'] }) }],
      SRD_FEATURE_INFO: [{ name: 'Brutal Critical', cls: 'barbarian', lv: 9, text: () => { const l = getClassLevelCount('barbarian'), n = l >= 17 ? 3 : l >= 13 ? 2 : 1; return `A critical hit with a melee attack rolls ${n} extra weapon damage ${n > 1 ? 'dice' : 'die'}`; } },
        { name: 'Preserve Life', cls: 'cleric', sub: 'life', lv: 2, text: () => `Channel Divinity: restore ${5 * getClassLevelCount('cleric')} hit points, divided among creatures within 30 ft (each up to half its maximum)` },
        { name: 'Destroy Undead', cls: 'cleric', lv: 5, text: () => { const l = getClassLevelCount('cleric'); return `Turn Undead destroys undead of CR ${l >= 17 ? 4 : l >= 14 ? 3 : l >= 11 ? 2 : l >= 8 ? 1 : '1/2'} or lower that fail the save`; } },
        { name: 'Divine Smite', cls: 'paladin', lv: 2, text: () => 'On a melee weapon hit, spend a spell slot: 2d8 radiant for a 1st-level slot, +1d8 for each level above (5d8 at most), +1d8 against an undead or fiend' },
        { name: 'Aura of Protection', cls: 'paladin', lv: 6, text: () => `You and friendly creatures within ${getClassLevelCount('paladin') >= 18 ? 30 : 10} ft add +${Math.max(1, abilityMod(getAbilities().cha))} to saving throws` },
        { name: 'Song of Rest', cls: 'bard', lv: 2, text: () => { const l = getClassLevelCount('bard'); return `Allies who spend Hit Dice in a short rest you play through regain an extra 1d${l >= 17 ? 12 : l >= 13 ? 10 : l >= 9 ? 8 : 6} hit points`; } }],
    };
    return T;
  }

  // starting equipment: the fixed things, and one pick from each row ('*simple' = any simple weapon, '*melee' = any simple melee, '*martial', '*martialmelee')
  const I = s => s.split('+').map(x => { const m = x.trim().match(/^(\d+)\s+(.+)$/); return m ? { name: m[2], qty: +m[1] } : { name: x.trim(), qty: 1 }; }), PK = (...o) => o, pack = (...n) => n.map(x => x + "'s Pack");
  const KIT = {
    barbarian: { fixed: "Explorer's Pack+4 Javelin", picks: [PK('Greataxe', '*martialmelee'), PK('2 Handaxe', '*simple')] },
    bard: { fixed: 'Leather Armor+Dagger', picks: [PK('Rapier', 'Longsword', '*simple'), PK("Diplomat's Pack", "Entertainer's Pack"), PK('Lute', 'Musical Instrument (choice)')] },
    cleric: { fixed: 'Shield+Holy Symbol', picks: [PK('Mace', 'Warhammer'), PK('Scale Mail', 'Leather Armor', 'Chain Mail'), PK('Light Crossbow+20 Crossbow Bolt', '*simple'), pack('Priest', 'Explorer')] },
    druid: { fixed: "Leather Armor+Explorer's Pack+Druidic Focus (Sprig of Mistletoe)", picks: [PK('Shield', '*simple'), PK('Scimitar', '*melee')] },
    fighter: { fixed: '', picks: [PK('Chain Mail', 'Leather Armor+Longbow+20 Arrow'), PK('*martial+Shield', '*martial+*martial'), PK('Light Crossbow+20 Crossbow Bolt', '2 Handaxe'), pack('Dungeoneer', 'Explorer')] },
    monk: { fixed: '10 Dart', picks: [PK('Shortsword', '*simple'), pack('Dungeoneer', 'Explorer')] },
    paladin: { fixed: 'Chain Mail+Holy Symbol', picks: [PK('*martial+Shield', '*martial+*martial'), PK('5 Javelin', '*melee'), pack('Priest', 'Explorer')] },
    ranger: { fixed: 'Longbow+20 Arrow', picks: [PK('Scale Mail', 'Leather Armor'), PK('2 Shortsword', '*melee+*melee'), pack('Dungeoneer', 'Explorer')] },
    rogue: { fixed: "Leather Armor+2 Dagger+Thieves' Tools", picks: [PK('Rapier', 'Shortsword'), PK('Shortbow+Quiver+20 Arrow', 'Shortsword'), pack('Burglar', 'Dungeoneer', 'Explorer')] },
    sorcerer: { fixed: '2 Dagger', picks: [PK('Light Crossbow+20 Crossbow Bolt', '*simple'), PK('Component Pouch', 'Arcane Focus (Crystal)'), pack('Dungeoneer', 'Explorer')] },
    warlock: { fixed: 'Leather Armor+2 Dagger', picks: [PK('Light Crossbow+20 Crossbow Bolt', '*simple'), PK('Component Pouch', 'Arcane Focus (Orb)'), pack('Scholar', 'Dungeoneer'), PK('*simple')] },
    wizard: { fixed: 'Spellbook', picks: [PK('Quarterstaff', 'Dagger'), PK('Component Pouch', 'Arcane Focus (Crystal)'), pack('Scholar', 'Explorer')] },
  };
  const ANY = { simple: ['any simple weapon', w => /simple/i.test(w.type)], melee: ['any simple melee weapon', w => /simple/i.test(w.type) && w.list === 'melee'], martial: ['any martial weapon', w => /martial/i.test(w.type)], martialmelee: ['any martial melee weapon', w => /martial/i.test(w.type) && w.list === 'melee'] };

  // ── swapping ──
  const put = (t, v) => { if (Array.isArray(t)) { t.length = 0; for (const x of v) t.push(x); } else if (t instanceof Set) { t.clear(); for (const x of v) t.add(x); } else { for (const k of Object.keys(t)) delete t[k]; Object.assign(t, v); } };
  const copy = t => Array.isArray(t) ? t.slice() : t instanceof Set ? new Set(t) : Object.assign({}, t);
  const RACES = ['SRD_RACES', 'RACIAL_RESOURCES', 'RACIAL_BONUS_SPELLS', 'RACE_SKILL_POOLS'];
  function wireRaces() {
    const d = data(); put(SRD_RACES, JSON.parse(JSON.stringify(d.races))); for (const n of RACES.slice(1)) put(get(n), {});
    for (const [k, m] of d.mech) window._spWireSpecies(k, JSON.parse(JSON.stringify(m)), true);
    const he = SRD_RACES.r14_half_elf, AB = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom' }; he._mech.choices = [1, 2].map(i => ({ id: 'r14_asi' + i, label: `Ability score +1 (${i} of 2)`, notSameAs: 'r14_asi' + (3 - i), options: Object.entries(AB).map(([v, label]) => ({ v, label })) }));
    SRD_RACES.r14_elf._mech.choices = [{ id: 'r14_cantrip', label: 'High Elf cantrip', note: 'if you are a high elf', options: [{ v: 'wizard', label: 'A wizard cantrip', pickSpell: { level: 0, cls: 'wizard', label: 'Choose a wizard cantrip' } }] }]; SRD_RACES.r14_elf.spellAbility = 'INT'; SRD_RACES.r14_elf.spellAbilityFixed = true;
    for (const r of Object.values(SRD_RACES)) { r.sizeOptions = [r.size]; r.languages = r._mech.languagesText; for (const s of Object.values(r.subraces || {})) if (s._features) s.features = s._features; }
  }
  const items14 = () => { const L = SRD_MAGIC_ITEMS; if (!ORIG.has('SRD_MAGIC_ITEMS')) ORIG.set('SRD_MAGIC_ITEMS', L.slice()); put(L, data().items.map(x => Object.assign({}, x))); };
  const items24 = () => { if (ORIG.has('SRD_MAGIC_ITEMS')) put(SRD_MAGIC_ITEMS, ORIG.get('SRD_MAGIC_ITEMS')); };
  // called by the content module whenever everything added has been taken out: the sheet's own tables are then the right edition's
  window._edBase = function () {
    const want = ed14() ? '2014' : '2024'; if (want === cur) return;
    if (want === '2014') {
      T = null; const X = tables(); for (const n of Object.keys(X).concat(RACES, 'SLOTS_HALF')) { const t = get(n); if (t && !ORIG.has(n)) ORIG.set(n, copy(t)); }
      for (const [n, v] of Object.entries(X)) { const t = get(n); if (t) put(t, v); } wireRaces(); SLOTS_HALF[1] = [];
      if (_dmgItemsLoaded) items14(); else _dmgAfterFill.push(() => { if (cur === '2014') items14(); });
    } else { for (const [n, v] of ORIG) if (n !== 'SRD_MAGIC_ITEMS') { const t = get(n); if (t) put(t, v); } items24(); }
    cur = want; creatures();
  };

  // creatures: a 5e character sees the 2014 ones, a 5.5e character the 2024 ones and those that only exist in 2014
  let seen14 = null;
  function creatures() {
    if (!_VB.list) return; const own = new Set(_VB.list.map(e => e.k));
    if (cur === '2014' && !seen14) { seen14 = data().creatures.filter(e => !own.has(e.k)); }
    const inIt = _VB.books.srd14; if (cur === '2014' && !inIt && seen14.length) creaturesAdd(seen14, 'srd14'); else if (cur !== '2014' && inIt) { delete _VB.books.srd14; _VB.list = _VB.list.filter(e => e.f !== 'srd14'); }
    for (const e of _VB.list) if (/\|srd52$/.test(e.k)) e._edOff = cur === '2014'; try { _V.rows = {}; } catch (e) {}
  }
  { const _f = _vBeastFill; _vBeastFill = function () { const first = !_VB.list; _f.apply(this, arguments); if (first) creatures(); }; window._vBeastFill = _vBeastFill; }

  // added books: a 5e character leaves out the ones written for the 2024 rules, unless asked for
  const NEW = new Set("PHB'24 DMG'24 MM'25 FRAiF FRHoF EFA RHW AU AUD ABH NF LFL WoW ICC HotB SAC'25 FFotR WttHC".split(' '));
  // The 2014 Player's Handbook (and Xanathar's and Tasha's) had spells that are only filed under the 2024 one here. With a Player's Handbook module on,
  // a 5e character gets those too, in their 2024 wording, and the spell says so.
  const NEW24 = new Set('sorcerous_burst starry_wisp divine_smite shining_smite befuddlement elementalism arcane_vigor fount_of_moonlight jallarzis_storm_of_radiance tashas_bubbling_cauldron yolandes_regal_presence power_word_fortify'.split(' '));
  const SAID = 'This is the 2024 wording. The 2014 version can differ.';
  window._edAfter = (books, add) => {
    if (!ed14() || currentChar.ruleMix || !books.some(b => b.on && (b.id === "PHB'24" || b.id === "PHB'14"))) return;
    const P = books.find(b => b.id === "PHB'24" && b.on), had = new Set(SRD_SPELL_LIST.flatMap(x => [x.key, lc(x.name)])), twin = /^(melf|bigby|tenser|leomund|otiluke|evard|nystul|drawmij|mordenkainen|otto|rary|tasha)s_/;
    const L = (ORIG.get('SRD_SPELL_LIST') || []).map(x => [x, x.source]).concat(P ? P.rows.filter(r => r.kind === 'spell').map(r => [r.e, r.e.source]) : []);
    for (const [x] of L) if (!NEW24.has(x.key) && !had.has(x.key) && !had.has(lc(x.name)) && !twin.test(x.key)) add('spell', Object.assign({}, x, { _b: x._b || "PHB'24", descFull: `${x.descFull || x.desc || ''}\n\n${SAID}` }));
  };
  window._edBook = b => !ed14() || !b.native || !!currentChar.ruleMix || !(NEW.has(b.id) || /^(XUA|BndD|DrDe)/.test(b.id));
  function sync(redraw) { const was = cur; if ((ed14() ? '2014' : '2024') !== cur) Content.apply(redraw); return was !== cur; }
  { const _e = enterApp; enterApp = function () { let mix = null; try { mix = currentChar && ed14() ? !!currentChar.ruleMix : null; if (!sync(false) && mix !== lastMix && (mix !== null || lastMix !== null)) Content.apply(false); lastMix = mix; } catch (e) { console.error('[edition]', e); } const r = _e.apply(this, arguments); setTimeout(badge, 0); return r; }; window.enterApp = enterApp; }
  let lastMix = null;

  // ── ability scores from the race ──
  const AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'], ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  function raceBonus(c) {   // { fixed, choose: null or [amounts] } for the race and subrace
    const r = SRD_RACES[lc(c.race)]; if (!r) return null; const s = r.subraces && r.subraces[lc(c.subrace)], fixed = {}, add = o => { for (const [k, v] of Object.entries(o || {})) if (AB.includes(k)) fixed[k] = (fixed[k] || 0) + v; };
    if (r._asi14) { add(r._asi14.fixed); if (s && s._asi14) add(s._asi14.fixed); if (r._asi14.choose) ['r14_asi1', 'r14_asi2'].forEach(i => { const a = (c.speciesChoices || {})[i]; if (a) add({ [a]: 1 }); }); return { fixed, choose: null }; }
    const w = r._asi2014 || (s && s._asi2014); if (w) { add(w.fixed); if (s && s._asi2014 && s._asi2014 !== w) add(s._asi2014.fixed); return { fixed, choose: w.choose ? Array(w.choose.count || 1).fill(w.choose.amount || 1) : null }; }
    const t = String(r.scorestxt || r.asiNote || ''); for (const m of t.matchAll(/\+(\d)\s+(STR|DEX|CON|INT|WIS|CHA)\b/g)) add({ [m[2].toLowerCase()]: +m[1] });
    return Object.keys(fixed).length ? { fixed, choose: null } : { fixed, choose: [2, 1] };   // nothing written down for it: +2 and +1 of your choice
  }
  function applyRace(redraw) {
    const c = currentChar; if (!ed14() || !c) return; const b = c.race ? raceBonus(c) : null, L = {}; if (c.race && !b) return;   // its book isn't in: keep what is there
    if (b) { for (const [k, v] of Object.entries(b.fixed)) L[k] = v; if (b.choose) { const P = c.race14Picks && c.race14Picks.race === lc(c.race) ? c.race14Picks.p : []; b.choose.forEach((n, i) => { if (P[i]) L[P[i]] = (L[P[i]] || 0) + n; }); } }
    ensureLayers(); const now = c.abilityLayers.background || {}; if (AB.every(a => (+now[a] || 0) === (L[a] || 0))) return; setLayer('background', L);
    if (redraw !== false) try { renderAbilityBlock(); recalcAll(); updateCharSummary(); } catch (e) {}
  }
  for (const n of ['onRaceChange', 'onSubraceChange', 'onSpeciesChoiceChange']) { const _o = window[n]; if (typeof _o === 'function') window[n] = function () { const r = _o.apply(this, arguments); try { applyRace(); drawPicks(); } catch (e) { console.error('[edition]', e); } return r; }; }
  // the hoisted names the sheet's own code calls
  onRaceChange = window.onRaceChange; onSubraceChange = window.onSubraceChange; onSpeciesChoiceChange = window.onSpeciesChoiceChange;
  function drawPicks() {
    let box = document.getElementById('ed14-picks'); const at = document.getElementById('ci-species-choices'), b = ed14() && currentChar.race ? raceBonus(currentChar) : null; if (!at) return; if (!b) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'ed14-picks'; at.after(box); box.addEventListener('change', e => { const c = currentChar, i = +e.target.dataset.i; if (!c.race14Picks || c.race14Picks.race !== lc(c.race)) c.race14Picks = { race: lc(c.race), p: [] }; c.race14Picks.p[i] = e.target.value; applyRace(); drawPicks(); debouncedSave(); }); }
    const P = currentChar.race14Picks && currentChar.race14Picks.race === lc(currentChar.race) ? currentChar.race14Picks.p : [], L = currentChar.abilityLayers?.background || {}, txt = AB.filter(a => +L[a]).map(a => `${ABN[a]} +${L[a]}`).join(', ');
    box.innerHTML = `<div style="font-size:max(13px,var(--fmin,0px));color:var(--text2);margin:6px 0">${txt ? `From your race: <b style="color:var(--text)">${txt}</b>` : 'Choose your race’s ability score increases.'}</div>` + (b.choose || []).map((n, i) => `<label class="field-label" for="ed14-p${i}">+${n} to</label><select class="info-input" id="ed14-p${i}" data-i="${i}" style="width:100%;margin-bottom:8px;font-size:16px${P[i] ? '' : ';border-color:var(--amber)'}"><option value="">- Choose -</option>${AB.filter(a => a === P[i] || !P.includes(a)).map(a => `<option value="${a}"${P[i] === a ? ' selected' : ''}>${ABN[a]}</option>`).join('')}</select>`).join('');
  }
  { const _r = renderSpeciesChoices; renderSpeciesChoices = function () { const r = _r.apply(this, arguments); try { drawPicks(); } catch (e) {} return r; }; window.renderSpeciesChoices = renderSpeciesChoices; }

  // ── Exhaustion's Disadvantage ──
  const exh = () => ed14() ? parseInt(currentChar.exhaustion, 10) || 0 : 0;
  for (const [n, at] of [['getConditionCheckEffect', 1], ['getConditionSaveEffect', 3]]) { const _o = window[n]; if (typeof _o !== 'function') continue; const f = function () { const r = _o.apply(this, arguments); if (exh() >= at && r) return Object.assign({}, r, { disadvantage: true, sources: [...(r.sources || []), 'Exhaustion'] }); return r; }; window[n] = f; (0, eval)(`${n} = window.${n}`); }

  // ── choices that come from a subclass (null: the usual ones) ──
  window._ed14SubDefs = (cls, sub, level) => {
    const d = data(), text = o => Object.entries(o).map(([n, t]) => n + '. ' + t).join(' | '), dd = (id, label, minLevel, o, more) => Object.assign({ id, label, minLevel, type: 'dropdown', options: Object.keys(o), desc: 'Choose one. | ' + text(o), wires: ['display'] }, more || {}), out = [];
    if (cls === 'ranger' && sub === 'hunter') { for (const [l, x] of [[3, dd('hunters_prey', "Hunter's Prey", 3, d.pick.prey)], [7, dd('defensive_tactics', 'Defensive Tactics', 7, d.pick.tactics)], [11, dd('hunter_multiattack', 'Multiattack', 11, d.pick.multi)], [15, dd('superior_hunters_defense', "Superior Hunter's Defense", 15, d.pick.superior)]]) if (level >= l) out.push(x); return out; }
    if (cls === 'bard' && sub === 'college of lore') { if (level >= 3) out.push({ id: 'lore_bonus_skills', label: 'Bonus Proficiencies', minLevel: 3, type: 'skill-select', count: 3, desc: 'You gain proficiency with three skills of your choice.', wires: ['skill_prof'] }); if (level >= 6) out.push({ id: 'magical_discoveries', label: 'Additional Magical Secrets', minLevel: 6, type: 'magical-secrets', count: 2, sourceLists: ALL, desc: (d.subs['bard/lore'].features.find(f => /Additional/.test(f.name)) || {}).desc || '', wires: ['display'] }); return out; }
    if (cls === 'sorcerer' && sub === 'draconic bloodline') { out.push({ id: 'draconic_ancestor', label: 'Dragon Ancestor', minLevel: 1, type: 'dropdown', options: DRAGON, desc: d.subs['sorcerer/draconic'].features[0].desc, wires: ['display'] }); return out; }
    if (cls === 'cleric' && sub === 'life domain' || cls === 'wizard' && sub === 'school of evocation') return out;
    return null;
  };
  // the ancestor's damage type is what Elemental Affinity adds to; Pact Boon counts as the pact the invocations look for
  { const _g = getSpellOneRollBonuses; getSpellOneRollBonuses = function () { const c = currentChar; if (!ed14() || !c) return _g.apply(this, arguments); const cc = c.class_choices || (c.class_choices = {}), had = cc.draconic_affinity, t = /\((\w+)\)/.exec(cc.draconic_ancestor || ''); if (t) cc.draconic_affinity = t[1]; try { return _g.apply(this, arguments); } finally { if (t) { if (had === undefined) delete cc.draconic_affinity; else cc.draconic_affinity = had; } } }; window.getSpellOneRollBonuses = getSpellOneRollBonuses; }
  // Eldritch Blast fires more beams as you level
  { const _q = _qpSpellMath; _qpSpellMath = function (sp, lv) { const o = _q.apply(this, arguments); if (o && ed14() && sp && sp.key === 'eldritch_blast' && lv >= 5) o.count = { n: lv >= 17 ? 4 : lv >= 11 ? 3 : 2, noun: 'beams' }; return o; }; window._qpSpellMath = _qpSpellMath; }

  // ── starting equipment, one row at a time ──
  const EQ = () => { const c = currentChar; return c._eq14 && c._eq14.cls === lc(c.classes?.[0]?.class) ? c._eq14 : (c._eq14 = { cls: lc(c.classes?.[0]?.class), pick: [], w: {} }); };
  const label = o => o.split('+').map(x => x[0] === '*' ? ANY[x.slice(1)][0] : (m => m ? `${m[1]}× ${m[2]}` : x)(x.match(/^(\d+)\s+(.+)$/))).join(' and ');
  { const _r = renderClassEquipmentChoice; renderClassEquipmentChoice = function (cls, id) {
      const box = document.getElementById(id), K = KIT[cls]; if (!ed14() || !K) return _r.apply(this, arguments); if (!box) return; const e = EQ(), done = currentChar._clsEquipChoice?.clsKey === cls;
      box.style.cssText = 'margin-bottom:16px;padding:12px;background:var(--bg3);border-radius:var(--radius);border:1px solid var(--border)';
      const ws = f => SRD_WEAPONS.filter(w => !w.unarmed && w.key !== 'staff' && w.key !== 'net' && f(w)).map(w => w.name).sort();
      box.innerHTML = `<div style="font-size:max(13px,var(--fmin,0px));font-weight:600;color:var(--text);margin-bottom:8px">Class equipment</div>${K.fixed ? `<p style="font-size:max(13px,var(--fmin,0px));color:var(--text2);margin:0 0 10px">You start with ${esc(I(K.fixed).map(i => (i.qty > 1 ? i.qty + '× ' : '') + i.name).join(', '))}.</p>` : ''}` + K.picks.map((row, i) => `<fieldset style="border:0;padding:0;margin:0 0 10px"><legend style="font-size:max(12px,var(--fmin,0px));color:var(--text3);padding:0;margin-bottom:4px">${row.length > 1 ? 'Choose one' : 'Also'}</legend><div style="display:flex;flex-wrap:wrap;gap:6px">${row.map((o, j) => { const on = (e.pick[i] || 0) === j; return `<button type="button" class="tbtn" aria-pressed="${on}" data-r="${i}" data-o="${j}" style="min-height:40px;font-size:max(13px,var(--fmin,0px));white-space:normal;text-align:left${on ? ';border-color:var(--accent);color:var(--accent)' : ''}">${esc(label(o))}</button>`; }).join('')}</div>${row[e.pick[i] || 0].split('+').map((x, k) => x[0] === '*' ? `<select class="info-input" aria-label="${esc(ANY[x.slice(1)][0])}" data-w="${i}.${k}" style="width:100%;margin-top:6px;font-size:16px">${ws(ANY[x.slice(1)][1]).map(n => `<option${e.w[i + '.' + k] === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : '').join('')}</fieldset>`).join('') + `<button type="button" class="btn-primary" data-go style="width:100%">${done ? 'Swap for these' : 'Add to inventory'}</button>${done ? '<p style="font-size:max(12px,var(--fmin,0px));color:var(--text3);margin:6px 0 0">Your class equipment is in your inventory.</p>' : ''}`;
      box.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.o) { e.pick[+b.dataset.r] = +b.dataset.o; return renderClassEquipmentChoice(cls, id); } if ('go' in b.dataset) {
        let L = K.fixed ? I(K.fixed) : []; K.picks.forEach((row, i) => row[e.pick[i] || 0].split('+').forEach((x, k) => { L = L.concat(x[0] === '*' ? [{ name: (box.querySelector(`[data-w="${i}.${k}"]`) || {}).value || e.w[i + '.' + k], qty: 1 }] : I(x)); }));
        if (done) undoClassEquipmentChoice(); CLASS_STARTING_EQUIPMENT[cls].choices[0].items = L.filter(x => x.name); applyClassEquipmentChoice(cls, 'A', id); renderClassEquipmentChoice(cls, id); } };
      box.onchange = ev => { const s = ev.target; if (s.dataset.w) e.w[s.dataset.w] = s.value; };
    }; window.renderClassEquipmentChoice = renderClassEquipmentChoice; }

  // ── choosing the rules ──
  async function set(ed, mix) {
    const c = currentChar; if (!c || window._previewMode) return; const was = c.ruleset === '2014' ? '2014' : '2024'; if (mix !== undefined) { if (mix) c.ruleMix = true; else delete c.ruleMix; }
    if (ed === '2014') c.ruleset = '2014'; else delete c.ruleset;
    if (was !== ed) { ensureLayers(); setLayer('background', {}); delete c._bgASIMethod; c.race = ''; c.subrace = ''; delete c.speciesChoices; c.background = ''; delete c.race14Picks; c._raceSpells = null; for (const e of c.classes || []) if (e.subclass && !getSubclassKey(e.class, e.subclass)) e.subclass = ''; for (const id of ['bg-background']) { const x = document.getElementById(id); if (x) { x.value = ''; x.setAttribute('data-bgval', ''); } } }
    Content.apply(false); lastMix = ed14() ? !!c.ruleMix : null; if (was !== ed) for (const e of c.classes || []) { const k = e.subclass && getSubclassKey(e.class, e.subclass), s = k && SRD_SUBCLASSES[k]; if (e.subclass) e.subclass = s ? s.name : ''; } debouncedSave();
    const wiz = typeof _qsActive !== 'undefined' && _qsActive; enterApp(); if (wiz) { openModal('quick-start-modal'); renderQuickStartStep(); }
  }
  const has = c => !!(c.race || c.background || (c.classes || []).some(e => e && e.class));
  const pills = () => { const c = currentChar, on = ed14(); const b = (v, t, s) => `<button type="button" role="radio" aria-checked="${on === (v === '2014')}" data-ed="${v}" style="flex:1;min-width:130px;min-height:60px;text-align:left;padding:10px 12px;border-radius:var(--radius);cursor:pointer;font:inherit;background:var(--bg3);color:var(--text);border:1.5px solid ${on === (v === '2014') ? 'var(--accent)' : 'var(--border)'}"><b style="display:block;font-size:max(15px,var(--fmin,0px))">${t}</b><span style="font-size:max(12.5px,var(--fmin,0px));color:var(--text2)">${s}</span></button>`; return `<div role="radiogroup" aria-label="Rules" style="display:flex;flex-wrap:wrap;gap:8px">${b('2024', '5.5e', 'The 2024 rules')}${b('2014', '5e', 'The 2014 rules')}</div>`; };
  const mixRow = () => ed14() && Content.books().some(b => b.native && b.on) ? `<label style="display:flex;gap:10px;align-items:center;margin-top:12px;font-size:max(13.5px,var(--fmin,0px));color:var(--text2);min-height:40px;cursor:pointer"><input type="checkbox" data-mix ${currentChar.ruleMix ? 'checked' : ''} style="width:18px;height:18px"> Also use my added books that were written for the 2024 rules</label>` : '';
  function wire(root, done) {
    root.addEventListener('click', e => { const b = e.target.closest('[data-ed]'); if (!b) return; const v = b.dataset.ed; if ((v === '2014') === ed14()) return;
      if (has(currentChar) && !root.dataset.sure) { root.dataset.sure = v; const w = root.querySelector('[data-warn]'); if (w) { w.innerHTML = `<p style="font-size:max(13.5px,var(--fmin,0px));color:var(--text2);margin:12px 0 8px">Changing to ${v === '2014' ? '5e' : '5.5e'} keeps the name, class, level, scores and items. The race and background are cleared, because the two editions have different ones, and spells or feats that only exist in the old edition stay by name without their text.</p><button type="button" class="btn-primary" data-ed="${v}">Change to ${v === '2014' ? '5e' : '5.5e'}</button> <button type="button" class="tbtn" data-stay>Keep ${ed14() ? '5e' : '5.5e'}</button>`; return; } }
      delete root.dataset.sure; set(v).then(() => done && done()); });
    root.addEventListener('click', e => { if (e.target.closest('[data-stay]')) { delete root.dataset.sure; root.querySelector('[data-warn]').innerHTML = ''; } });
    root.addEventListener('change', e => { if (e.target.matches('[data-mix]')) set(currentChar.ruleset === '2014' ? '2014' : '2024', e.target.checked).then(() => done && done()); });
  }
  // in Quick Start, on the first step
  { const _q = renderQuickStartStep; renderQuickStartStep = function () { const r = _q.apply(this, arguments); try { if (QS_STEPS[_qsStepIndex] === 'identity') { const b = document.getElementById('qs-step-body'), d = document.createElement('div'); d.style.marginTop = '14px'; d.innerHTML = `<div class="field-label" style="margin-bottom:6px">Rules</div>${pills()}${mixRow()}<div data-warn></div>`; b.append(d); wire(d); d.addEventListener('click', () => { const n = document.getElementById('qs-char-name'), p = document.getElementById('qs-player-name'); if (n && n.value.trim()) currentChar.charName = stripNameMarkup(n.value).trim(); if (p) currentChar.playerName = stripNameMarkup(p.value).trim(); const x = document.getElementById('ci-name'); if (x && n && n.value.trim()) x.value = currentChar.charName; }, true); } } catch (e) { console.error('[edition]', e); } return r; }; window.renderQuickStartStep = renderQuickStartStep; }
  // and any time from the sheet
  const M = document.createElement('div'); M.id = 'edition-modal'; M.className = 'modal-overlay hidden'; M.innerHTML = '<div class="modal-box" style="max-width:480px"><div class="modal-title">Rules for this character<span class="modal-close" role="button" tabindex="0" aria-label="Close">✕</span></div><div id="edition-body"></div></div>'; document.body.append(M);
  M.querySelector('.modal-close').onclick = () => closeModal('edition-modal'); M.querySelector('.modal-close').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeModal('edition-modal'); } };
  const drawM = () => { const b = document.getElementById('edition-body'); b.innerHTML = `${pills()}${mixRow()}<div data-warn></div>`; }; wire(document.getElementById('edition-body'), () => { drawM(); toast(`This character now uses the ${ed14() ? '5e (2014)' : '5.5e (2024)'} rules`, 'ok'); });
  function show() { if (!currentChar) return; delete document.getElementById('edition-body').dataset.sure; drawM(); openModal('edition-modal'); }
  function badge() { try { const at = document.getElementById('ci-race-wrap') || document.getElementById('ci-race'); let b = document.getElementById('ed-badge'); if (!b && at) { const f = at.closest('.info-field') || at.parentElement; b = document.createElement('div'); b.id = 'ed-badge'; b.style.cssText = 'margin:0 0 10px'; f.before(b); b.addEventListener('click', () => show()); } if (b) b.innerHTML = `<button type="button" class="tbtn" style="min-height:36px;font-size:max(13px,var(--fmin,0px))" ${window._previewMode ? 'disabled' : ''}>Rules: <b>${ed14() ? '5e (2014)' : '5.5e (2024)'}</b></button>`; } catch (e) {} }
  { const m = document.getElementById('tb-more-menu'); if (m) { const b = document.createElement('button'); b.className = 'tbtn'; b.setAttribute('role', 'menuitem'); b.textContent = '5e / 5.5e rules'; b.onclick = () => { tbMoreClose(); show(); }; const f = m.children[1]; f ? f.after(b) : m.append(b); } }
  return { set, show, applyRace, cur: () => cur, data };
})();
window.Edition = Edition;
