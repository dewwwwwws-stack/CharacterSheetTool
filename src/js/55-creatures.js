// ═══════════════════════════════════════════════════════════════════════
// CREATURES: every SRD creature, in the Library and for Wild Shape, Polymorph, familiars and summons
// Data: data/data-srd-creatures.b64, made by tools/creatures.py. Unpacked the first time something needs it.
// A content module adds its own with creaturesAdd([{ k, n, cr, t, sz, al, a, s, sb }]).
// ═══════════════════════════════════════════════════════════════════════
const _VB = { idx: { files: {}, counts: {} }, books: {}, list: null, loading: false, err: null, vis: {}, want: 0, got: 0 };
// the list row of a full entry
function _vBeastRow(e, f) { const sb = e.sb || {}; return Object.assign({}, e, { sb: undefined, ac: sb.ac, hp: sb.hp, sp: String(sb.speed || '').slice(0, 60) || undefined, st: sb.subtype || undefined, f,
  x: ((sb.legendary_actions && sb.legendary_actions.length ? 'L' : '') + ((sb.actions || []).concat(sb.traits || []).some(t => /spellcasting/i.test(t.name || '')) ? 'S' : '') + (/fly/i.test(String(sb.speed || '')) ? 'F' : '')) || undefined }); }
function _vBeastFull(e) { _vBeastFill(); const B = _VB.books[e.f]; return B ? (B._byK || (B._byK = new Map(B.map(x => [x.k, x])))).get(e.k) || null : null; }
function _vBeastBook() { _vBeastFill(); return Promise.resolve(); }
function creaturesAdd(L, file) { _vBeastFill(); const f = file || 'module' + Object.keys(_VB.books).length; _VB.books[f] = L; const ks = new Set(L.map(e => e.k)); _VB.list = _VB.list.filter(e => !ks.has(e.k)).concat(L.map(e => _vBeastRow(e, f))); L.forEach(e => { _VB.idx.counts[e.a] = (_VB.idx.counts[e.a] || 0) + 1; }); if (_V.rows) delete _V.rows.bestiary; }
window.creaturesAdd = creaturesAdd;
function _vBeastFill() {
  if (_VB.list) return; _VB.list = [];
  try { const bin = atob(document.getElementById('data-srd-creatures').textContent.trim()), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    creaturesAdd(JSON.parse(new TextDecoder().decode(_inflateRaw(a))), 'srd'); } catch (e) { console.error('Creatures could not be read', e); _VB.err = 'The creature list could not be read.'; }
}
async function _vBeastLoad() { _vBeastFill(); }
const _vCrNum = c => { const t = String(c == null ? '' : c); if (!t || t === 'Unknown') return null; const f = t.match(/^(\d+)\/(\d+)$/); const v = f ? f[1] / f[2] : parseFloat(t); return Number.isNaN(v) ? null : v; };
const _V_CRBAND = [['CR 0 – 1/4', 0, 0.25], ['CR 1/2 – 1', 0.5, 1], ['CR 2 – 4', 2, 4], ['CR 5 – 10', 5, 10], ['CR 11 – 16', 11, 16], ['CR 17+', 17, 99]];
const _vCrBand = n => n == null ? 'CR unknown' : (_V_CRBAND.find(([, a, b]) => n >= a && n <= b) || ['CR unknown'])[0];
const _vTokUrl = tk => /^(https?:|data:)/.test(tk || '') ? tk : '';
// What the open character can use (players' Creatures page, and a filter for the DM)
function _vCharCreatureCtx() {
  if (typeof currentChar === 'undefined' || !currentChar) return null;
  const has = n => { const sp = SRD_SPELL_LIST.find(s => s.name.toLowerCase() === String(n).toLowerCase()); return sp && canCastSpellFromAnywhere(sp.key); };
  let chain = false; try { chain = parseInvocations().some(e => /Pact of the Chain/.test(e.name)); } catch (e) {}
  const dl = typeof getClassLevelCount === 'function' ? getClassLevelCount('druid') : 0;
  const moon = dl && (currentChar.classes || []).some(c => c.class === 'druid' && /moon/i.test(c.subclass || ''));
  const wsCr = dl >= 8 ? 1 : dl >= 4 ? 0.5 : dl >= 2 ? 0.25 : -1;
  const items = new Set([...(currentChar.magicItems || []), ...(currentChar.equipment || [])].map(x => _vItemKey(x && x.name)).filter(Boolean));
  const subs = (currentChar.classes || []).map(c => [String(c.class || '').toLowerCase(), String(c.subclass || '').toLowerCase()]);
  return { fam: has('Find Familiar') || chain, chain, has, dl, wsCr: moon ? Math.max(wsCr, Math.floor(dl / 3)) : wsCr, wsFly: dl >= 8, items, subs };
}
const _vItemKey = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const _V_CLASS_SUM = { 'steel defender': ['artificer', /battle ?smith/], 'beast of the land': ['ranger', /beast ?master/], 'beast of the sea': ['ranger', /beast ?master/], 'beast of the sky': ['ranger', /beast ?master/],
  'dancing item': ['bard', /dance/], 'wildfire spirit': ['druid', /wildfire/], 'drake companion': ['ranger', /drakewarden/], 'hound of ill omen': ['sorcerer', /shadow/] };
const _V_CHAIN = ['imp', 'pseudodragon', 'quasit', 'skeleton', 'slaad tadpole', 'sphinx of wonder', 'sprite', 'venomous snake'];
function _vWhyCan(e, c) {
  const out = []; if (!c) return out;
  if (c.fam && (e.fam || (c.chain && _V_CHAIN.includes(e.n.toLowerCase())))) out.push('Familiar');
  if ((e.sum && c.has(e.sum)) || (e.ss || []).some(n => c.has(n))) out.push('Summoned by your spell');
  if (c.items && c.items.size && (e.si || []).some(n => c.items.has(_vItemKey(n)))) out.push('From your item');
  { const cs = _V_CLASS_SUM[String(e.n || '').toLowerCase()]; if (cs && (c.subs || []).some(([k, sb]) => k === cs[0] && cs[1].test(sb))) out.push('Your class feature'); }
  if (c.wsCr >= 0 && e.t === 'beast' && _vCrNum(e.cr) != null && _vCrNum(e.cr) <= c.wsCr && (c.wsFly || !/F/.test(e.x || ''))) out.push('Wild Shape');
  return out;
}
function _vStatblock(sb) {
  const mod = v => { const m = Math.floor((v - 10) / 2); return (m >= 0 ? '+' : '') + m; };
  const ab = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  const lst = L => (L || []).map(o => Object.entries(o).map(([k, v]) => _vCap(k) + ' ' + (v >= 0 ? '+' : '') + v).join('')).join(', ');
  const line = (l, v) => v != null && v !== '' && !(Array.isArray(v) && !v.length) ? `<div class="vt-sbl"><b>${l}</b> ${_itE(String(Array.isArray(v) ? v.join(', ') : v).replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1'))}</div>` : '';
  const sect = (title, L, intro) => (L && L.length) ? `<div class="vt-sbh">${title}</div>${intro ? `<p class="vt-sbi">${_itE(intro)}</p>` : ''}` + L.map(x => `<div class="vt-sbe">${_vSbText((x.name ? `${x.name}. ` : '') + (x.desc || ''))}</div>`).join('') : '';
  return `<div class="vt-sb">${line('Armor Class', sb.ac + (sb.ac_class ? ` (${sb.ac_class})` : ''))}${line('Hit Points', sb.hp + (sb.hit_dice ? ` (${sb.hit_dice})` : ''))}${line('Speed', sb.speed)}${line('Initiative', sb.initiative_text)}
    ${sb.stats ? `<div class="vt-sbab">${sb.stats.map((v, i) => `<div><b>${ab[i]}</b><span>${v} (${mod(v)})</span></div>`).join('')}</div>` : ''}
    ${line('Saving Throws', lst(sb.saves))}${line('Skills', lst(sb.skillsaves))}${line('Vulnerabilities', sb.damage_vulnerabilities)}${line('Resistances', sb.damage_resistances)}${line('Immunities', [sb.damage_immunities, sb.condition_immunities].filter(Boolean).join('; '))}
    ${line('Senses', sb.senses)}${line('Languages', sb.languages)}${line('Challenge', sb.cr)}${line('Habitat', sb.habitat)}
    ${sect('Traits', sb.traits)}${sect('Actions', sb.actions)}${sect('Bonus Actions', sb.bonus_actions)}${sect('Reactions', sb.reactions)}${sect('Legendary Actions', sb.legendary_actions, sb.legendary_description)}${sect('Mythic Actions', sb.mythic_actions, sb.mythic_description)}</div>`;
}
function _vSbText(t) {   // statblock text: the sheet's formatter and rules links; [[Tools/Spells/X|Y]] become links that open the spell here
  const L = [];
  t = String(t || '').replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (m, path, shown) => { L.push([path.split('/').pop(), shown || path.split('/').pop()]); return `\u27e6${L.length - 1}\u27e7`; });
  return _vText(t).replace(/\u27e6(\d+)\u27e7/g, (m, i) => { const [n, shown] = L[+i]; const sp = SRD_SPELL_LIST.find(s => s.name.toLowerCase() === n.toLowerCase());
    return sp ? `<a class="vt-wl" data-k="${_itE(sp.key)}" onclick="vaultPeek('spells',this.dataset.k)">${_itE(shown)}</a>` : _itE(shown); });
}
const VAULT_BEAST = {
  title: 'Creatures', noun: 'creatures', async: true,
  ready() { return !_VB.loading && !!_VB.idx; },
  rows() {
    if (!_VB.loading && !_VB.err && (!_VB.idx || !_VB.list)) _vBeastLoad();
    const L = (_VB.list || []).filter(e => !e._edOff && !vaultExtraBrew(e.a) || !!(_vaultSources && _vaultSources.approved && _vaultSources.approved[e.a])), keys = new Set(L.map(e => e.k)), ok = a => isDM || ((!_vaultSources || !_vaultSources.approved || !!_vaultSources.approved[a]) && vaultKindOk(a, 'creature'));
    const byKey = new Map(L.map(e => [e.k, e])), ctx = _vCharCreatureCtx(), out = [];
    for (const e of L) {
      if (!ok(e.a)) continue;
      if (e.rp && keys.has(e.rp) && ok((byKey.get(e.rp) || {}).a)) continue;   // the newest printing wins (among books in use)
      const why = _vWhyCan(e, ctx), shown = !!(_VB.vis || {})[e.k];
      const crn = _vCrNum(e.cr), x = e.x || '';
      out.push({ d: e, key: e.k, name: e.n, group: _vCrBand(crn), glyph: '🐉', col: _vHue(e.t), pic: _vTokUrl(e.tk),
        f: { src: [e.a], cr: [_vCrBand(crn)], type: [_vCap(e.t || 'unknown')], size: String(e.sz || '').split(' or '), env: (e.env || []).map(_vCap),
          has: [e.fam ? 'Can be a familiar' : null, e.sum || e.ss ? 'Summoned by a spell' : null, e.si ? 'From a magic item' : null, x.includes('L') ? 'Legendary actions' : null, x.includes('F') ? 'Flying' : null,
            x.includes('S') ? 'Spellcasting' : null, e.npc ? 'NPC' : null].filter(Boolean),
          why: why.length ? why : isDM && shown ? ['Shown to players by you'] : [], pv: shown ? ['Players can see'] : ['DM only'] },
        search: (e.n + ' ' + (e.t || '') + ' ' + (e.st || '')).toLowerCase(), body: () => { const F = _vBeastFull(e), sb = (F && F.sb) || {}; return (sb.traits || []).concat(sb.actions || []).map(x => x.name + ' ' + x.desc).join(' '); }, crn });
    }
    return out;
  },
  groups: [..._V_CRBAND.map(x => x[0]), 'CR unknown'], groupColour: g => ['#57ab5a', '#4fb8a8', '#5b8def', '#e0b341', '#f0883e', '#e5534b', '#8b949e'][[..._V_CRBAND.map(x => x[0]), 'CR unknown'].indexOf(g)] || 'var(--accent)',
  groupNote: () => _VB.loading ? `loading… ${_VB.got}/${_VB.want}` : '',
  facets: [{ id: 'why', label: 'For this character', values: ['Familiar', 'Summoned by your spell', 'From your item', 'Your class feature', 'Wild Shape'] }, _vSrcFacet, { id: 'cr', label: 'Challenge', values: [..._V_CRBAND.map(x => x[0]), 'CR unknown'] },
    { id: 'type', label: 'Type', dot: v => _vHue(v.toLowerCase()) }, { id: 'size', label: 'Size', values: ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'] }, { id: 'env', label: 'Habitat' },
    { id: 'has', label: 'Has', values: ['Can be a familiar', 'Summoned by a spell', 'From a magic item', 'Legendary actions', 'Spellcasting', 'Flying', 'NPC'], every: true }],
  empty() { return 'No creatures match.'; },
  card(r) { const e = r.d;
    return _vCardShell(r, '🐉', r.col, `${e.sz || ''} ${e.t || ''} · CR ${e.cr == null ? '?' : e.cr} · ${e.a}`.trim(), `<div class="vt-sum vt-mono">AC ${_itE(e.ac)} · HP ${_itE(e.hp)} · ${_itE(e.sp || '')}</div>`,
      r.f.why.filter(w => w !== 'Shown to players by you').map(w => _vTag(w, 'vt-have')).join('') + (isDM && r.f.pv[0] === 'Players can see' ? _vTag('Players can see', 'vt-ch') : '') + (e.fam ? _vTag('Familiar') : '') + (/L/.test(e.x || '') ? _vTag('Legendary', 'vt-att') : ''), (e.al || '').slice(0, 24)); },
  detail(r) { const e = r.d, F = _vBeastFull(e), sb = (F && F.sb) || null; if (!sb && e.f) _vBeastBook(e.f);
    return _vHead(r, '🐉', r.col, `${e.sz || ''} ${e.t || ''}${e.st ? ' (' + e.st + ')' : ''}, ${e.al || ''} · ${vaultSourceName(e.a)}`) +
      `<div class="vt-pills"><span class="vt-pill">CR ${_itE(e.cr == null ? '?' : e.cr)}</span>${r.f.why.map(w => `<span class="vt-pill vt-have">${_itE(w)}</span>`).join('')}</div>
      <div class="vt-dbody" style="border-top:1px solid var(--border)">${r.pic ? `<img class="vt-big vt-token" loading="lazy" src="${_itE(r.pic)}" onerror="this.remove()">` : ''}${sb ? _vStatblock(sb) : `<p style="color:var(--text3)">${_VB.books[e.f] ? 'No statblock found.' : 'Loading the statblock…'}</p>`}</div>`; },
};
VAULT_LIB.bestiary = VAULT_BEAST;
