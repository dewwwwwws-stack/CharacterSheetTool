// ═══════════════════════════════════════════════════════════════════════
// ITEM TRACKERS SAY WHAT THE ITEM DOES (step 119, 28 Dec 2026)
// A tracker that comes from a magic item opens with the item's own text under its one-line summary (tables, dice and all).
// Long item texts start folded, unless the summary is empty or only points at the item.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const SEE = /\s*(?:[\u2014\u2013-]+|\(|\.)?\s*see (?:the )?item(?:'s)? description[^.)]*[.)]?\s*/i, flat = s => String(s || '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
  const itemOf = id => { const c = currentChar, r = id && (c?.customResources || []).find(x => x.id === id), L = c?.magicItems || []; return (r && (L.find(i => i._uid && i._uid === r._fromMagicItem) || L.find(i => i._resourceId === id))) || null; };
  const _o = openResourceDetail;
  window.openResourceDetail = openResourceDetail = function (name, desc, meta, customId, jumpName, spellKey) {
    const it = !spellKey && itemOf(customId), full = it ? getEffectiveItemDesc(it) : '';
    if (!full) return _o.apply(this, arguments);
    const a = [...arguments], points = SEE.test(desc || ''); let sum = String(desc || '').replace(SEE, '. ').replace(/^[.\s]+|\s+$/g, '').replace(/\.\.$/, '.');
    if (sum && flat(full).includes(flat(sum)) && sum.length > full.length * .5) sum = '';   // the summary is most of the item's own text: once is enough
    a[1] = sum || ' '; const r = _o.apply(this, a), body = document.getElementById('resource-detail-body');
    try {
      if (!sum) body.textContent = '';
      const d = document.createElement('details'), s = document.createElement('summary'), t = document.createElement('div'), h = renderItemMarkdown(full);
      d.className = 'rit'; d.open = !sum || points || full.length <= 1800; s.textContent = getItemDisplayName(it); t.className = 'rit-t'; t.innerHTML = typeof linkifyGlossaryTerms === 'function' ? linkifyGlossaryTerms(h) : h;
      d.append(s, t); body.appendChild(d);
    } catch (e) { console.warn('item tracker text', e.message); }
    return r;
  };
  const st = document.createElement('style'); st.textContent = `.rit{margin-top:12px;padding-top:10px;border-top:1px solid var(--border)}#resource-detail-body>.rit:first-child{margin-top:0;padding-top:0;border-top:0}.rit>summary{cursor:pointer;font:600 max(14px,var(--fmin,0px))/1.4 var(--font-ui);color:var(--text);padding:4px 0}.rit-t{font-family:var(--font-body);font-size:max(13px,var(--fmin,0px));line-height:1.6;color:var(--text2);overflow-x:auto}`; document.head.appendChild(st);
})();
