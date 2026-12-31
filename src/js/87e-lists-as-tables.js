// ═══════════════════════════════════════════════════════════════════════
// LISTS AS TABLES (31 Dec 2026)
// is shown, the list becomes a table: one row for each number, links and dice kept, and rollable when the text names a die with that many sides.
// Only new text on the page is looked at, once.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const QUICK = /(?:^|[\s(\u2022;,:.\-\u2013\u2014])\(?1(?:\s?[\-\u2013]\s?\d+)?(?:[:.)])\s[\s\S]{2,}[\s(\u2022;,]\(?2(?:\s?[\-\u2013]\s?\d+)?[:.)]\s|[\s(]1\s?[\-\u2013]\s?\d+[:.]\s/;
  const SKIP = 'table,textarea,input,select,button,summary,svg,script,style,[contenteditable],.vt-card,.sb-row,.sp-known-row,.attack-row,.toast-msg,#dr-panel,#dr-card,#dr-log,.lt-done';
  const BLOCK = 'p,li,dd,blockquote,div,section,details,td';
  // the numbers in order from 1, all written the same way; null when it isn't a list
  function marks(t) {
    const re = /(^|[\s(\u2022;,])(\(?)(\d{1,3})(?:\s?[\-\u2013]\s?(\d{1,3}))?([:.)])(?=\s)/g, all = []; let m;
    while ((m = re.exec(t))) { all.push({ at: m.index + m[1].length, end: re.lastIndex, a: +m[3], b: +(m[4] || m[3]), s: m[2] + m[5] }); re.lastIndex = m.index + Math.max(1, m[0].length - 1); }
    for (let i = 0; i < all.length; i++) { if (all[i].a !== 1 || all[i].s === '.' && /\d\s*$/.test(t.slice(0, all[i].at)) || all[i].s === ')' ) continue; const L = [all[i]]; for (let k = i + 1; k < all.length; k++) if (all[k].s === all[i].s && all[k].a === L[L.length - 1].b + 1 && all[k].b >= all[k].a && all[k].at - L[L.length - 1].end > 1) L.push(all[k]); if (L.length >= 3) return L; }
    return null;
  }
  function tableOf(box) {
    if (box.classList.contains('lt-done') || box.closest(SKIP) || box.querySelector('table,p,ul,ol,div,textarea,input,select')) return;
    const W = document.createTreeWalker(box, 5), parts = []; let t = ''; while (W.nextNode()) { const n = W.currentNode; if (n.nodeType === 1) { if (n.tagName === 'BR') t += '\n'; continue; } parts.push([n, t.length]); t += n.nodeValue; }
    if (!QUICK.test(t)) return; const L = marks(t); if (!L) return;
    const stop = (() => { const i = t.indexOf('\n\n', L[L.length - 1].end); return i < 0 ? t.length : i; })(), point = at => { for (let i = parts.length - 1; i >= 0; i--) if (parts[i][1] <= at) return [parts[i][0], Math.min(at - parts[i][1], parts[i][0].nodeValue.length)]; return [parts[0][0], 0]; };
    const cells = L.map((x, i) => [x.end, i + 1 < L.length ? L[i + 1].at : stop]).map(([a, b]) => { const r = document.createRange(); r.setStart(...point(a)); r.setEnd(...point(b)); return r.cloneContents(); });
    const lead = document.createRange(); lead.selectNodeContents(box); lead.setEnd(...point(L[0].at)); const head = lead.cloneContents(), after = document.createRange(); after.selectNodeContents(box); after.setStart(...point(stop)); const rest = stop < t.length ? after.cloneContents() : null;
    const intro = t.slice(0, L[0].at), top = L[L.length - 1].b, die = (/\bd(4|6|8|10|12|20|100)s?\b/i.exec(intro.slice(-260)) || [])[1];
    const first = n => { let x = n; while (x && x.nodeType !== 3) x = x.firstChild; return x; }, lastText = n => { const w = document.createTreeWalker(n, 4); let x = null; while (w.nextNode()) if (w.currentNode.nodeValue.trim()) x = w.currentNode; return x; };
    const trim = f => { while (f.lastChild && (f.lastChild.nodeName === 'BR' || f.lastChild.nodeType === 3 && !f.lastChild.nodeValue.trim())) f.lastChild.remove(); while (f.firstChild && (f.firstChild.nodeName === 'BR' || f.firstChild.nodeType === 3 && !f.firstChild.nodeValue.trim())) f.firstChild.remove(); };
    const word = (/([A-Z][a-z]+)\s$/.exec(intro) || [])[1], heads = word && cells.slice(0, -1).every(f => new RegExp(word + '\\s*$').test(f.textContent)) ? word : '', drop = f => { const l = lastText(f); if (l) l.nodeValue = l.nodeValue.replace(new RegExp('\\s*[-\u2022]?\\s*' + heads + '\\s*$'), ''); };
    if (heads) { cells.slice(0, -1).forEach(drop); drop(head); }
    const tb = document.createElement('tbody'); cells.forEach((f, i) => {
      trim(f); let l = lastText(f); if (l) l.nodeValue = l.nodeValue.replace(/\s*[;,\u2022]?\s*(?:\b(?:and|or))?\s*$/, i + 1 < L.length ? '' : m => m.replace(/[;,\u2022]?\s*(and|or)?\s*$/, '')); trim(f);
      // "Dazing Ray (what it does)" and "Hypnotic Gaze. What it does": the name stands out
      const a = first(f), whole = f.textContent, n = /^\s*([A-Z][\w'\u2019\- ]{2,34}?)(?: \(([\s\S]+)\)\.?$|(\.|:) \S)/.exec(whole);
      if (n && a && n[1].split(' ').length <= 5) { l = lastText(f); if (n[2] && l) l.nodeValue = l.nodeValue.replace(/\)\.?\s*$/, '');
        const cut = whole.indexOf(n[1]) + n[1].length, w = document.createTreeWalker(f, 4), R = document.createRange(); let seen = 0, x, ok = false; while ((x = w.nextNode())) { if (seen + x.nodeValue.length >= cut) { R.setStart(f, 0); R.setEnd(x, cut - seen); ok = true; break; } seen += x.nodeValue.length; }
        if (ok) { R.deleteContents(); f.querySelectorAll('span,a').forEach(q => { if (!q.textContent) q.remove(); }); const s = document.createElement('strong'); s.textContent = n[1] + '.'; f.insertBefore(s, f.firstChild); const w2 = document.createTreeWalker(f, 4); while ((x = w2.nextNode())) if (!s.contains(x) && x.nodeValue) { x.nodeValue = x.nodeValue.replace(/^(?:\s*\(|[.:])\s*/, ' ').replace(/^ ([a-z])/, (_, c) => ' ' + c.toUpperCase()); break; } } }
      const tr = document.createElement('tr'), c1 = document.createElement('td'), c2 = document.createElement('td'); c1.textContent = L[i].a === L[i].b ? L[i].a : L[i].a + '\u2013' + L[i].b; c2.appendChild(f); tr.append(c1, c2); tb.appendChild(tr); });
    const wrap = document.createElement('div'); wrap.className = 'md-table-wrap lt-wrap'; wrap.innerHTML = `<table><thead><tr><th>${heads || (die && +die === top ? '1d' + die : '#')}</th><th>Result</th></tr></thead></table>`; wrap.firstChild.appendChild(tb);
    const e = lastText(head); if (e) e.nodeValue = e.nodeValue.replace(/\s*[-\u2013\u2014:(]*\s*$/, /[.!?]\s*$/.test(e.nodeValue) ? '' : ':'); trim(head);
    box.classList.add('lt-done'); box.replaceChildren(head, wrap); if (rest) { trim(rest); box.appendChild(rest); }
  }
  let bag = new Set(), timer = 0;
  function run() { timer = 0; const S = bag; bag = new Set(); const seen = new Set(); for (const r of S) { if (!r.isConnected || !QUICK.test(r.textContent)) continue; const w = document.createTreeWalker(r, 4, { acceptNode: n => /\b1\b/.test(n.nodeValue) ? 1 : 3 }); while (w.nextNode()) { const b = w.currentNode.parentElement && w.currentNode.parentElement.closest(BLOCK); if (b && b !== document.body && !seen.has(b)) seen.add(b); } }
    for (const b of seen) try { tableOf(b); } catch (e) { console.warn('[lists as tables]', e); } mo.takeRecords(); }
  const mo = new MutationObserver(M => { for (const m of M) for (const n of m.addedNodes) { const e = n.nodeType === 1 ? n : n.parentElement; if (e && !(n.nodeType === 1 && /^(SCRIPT|STYLE|CANVAS|svg)$/i.test(n.nodeName))) bag.add(n.nodeType === 1 ? n : e); } if (bag.size && !timer) timer = setTimeout(run, 60); });
  mo.observe(document.body, { childList: true, subtree: true }); bag.add(document.body); timer = setTimeout(run, 60);
  const st = document.createElement('style'); st.textContent = `.lt-wrap{overflow-x:auto;margin:8px 0}.lt-wrap table{width:100%;border-collapse:collapse}.lt-wrap :is(th,td){border:1px solid var(--border);padding:6px 10px;text-align:left;vertical-align:top;font-weight:400;line-height:1.5}.lt-wrap th{font-weight:600;color:var(--text2);background:var(--bg3)}.lt-wrap :is(th,td):first-child{width:1%;white-space:nowrap;text-align:center}
/* a big rollable number keeps its dotted line off the label below it */
.crc-tile :is(.dr-tag,.dr-dice){border-bottom:0!important}`; document.head.appendChild(st);
})();
