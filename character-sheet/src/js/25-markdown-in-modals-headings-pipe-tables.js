
// ═══════════════════════════════════════════════════════════════════════
// MARKDOWN IN MODALS - headings, pipe tables, lists, rules and quotes in
// item / feature / feat / spell text (pasted homebrew, DM edits, catalog
// text). Used by renderItemMarkdown (item, valuables, gear and spell
// description modals) and formatFeatDescHtml (feature, feat, invocation and
// class info modals and cards).
//   mdInline(s, esc)          **bold**, *italic*, ***both***, _italic_, ~~strike~~, `code`, [text](https://link)
//   mdTableHtml(lines, inl)   a pipe table; |:--:| / |--:| set the column alignment
//   mdHeadingHtml(n, text, inl)
//   mdBlocksToHtml(text)      the whole renderer (escapes HTML)
//   mdExtractBlocks(text, out) for formatFeatDescHtml: swaps real tables
//                              (with a |---| row) and # headings for tokens,
//                              so its "|" paragraph splitting leaves them alone
// ═══════════════════════════════════════════════════════════════════════
const _mdEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function mdInline(s, esc) {
  let t = esc === false ? String(s) : _mdEsc(s);
  const codes = [];
  t = t.replace(/`([^`\n]+)`/g, (m, c) => { codes.push(c); return '\u0002' + (codes.length - 1) + '\u0002'; });
  t = t
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, (m, txt, url) => `<a href="${url.replace(/"/g, '%22')}" target="_blank" rel="noopener" style="color:var(--accent)">${txt}</a>`)
    .replace(/\*\*\*([^*\n]+)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/(^|[^A-Za-z0-9_])_([^_\n]+)_(?![A-Za-z0-9_])/g, '$1<em>$2</em>')
    .replace(/~~([^~\n]+)~~/g, '<s>$1</s>');
  return t.replace(/\u0002(\d+)\u0002/g, (m, i) => `<code style="font-family:monospace;font-size:.92em;background:var(--bg3);padding:0 3px;border-radius:3px">${codes[+i]}</code>`);
}
const _mdIsTableLine = l => /^\s*\|/.test(l);
const _mdIsSep = l => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l) && l.includes('-');
const _mdCells = l => {
  const t = l.trim().replace(/^\|/, '').replace(/\|$/, '');
  // a "\|" inside a cell is a literal pipe
  return t.split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
};
function mdTableHtml(lines, inl) {
  inl = inl || (s => mdInline(s));
  const rows = lines.map(_mdCells);
  const sepAt = lines.findIndex(_mdIsSep);
  let align = [];
  if (sepAt >= 0) align = rows[sepAt].map(c => /^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : 'left');
  const data = rows.filter((r, i) => i !== sepAt && !_mdIsSep(lines[i]));
  if (!data.length) return '';
  const hasHead = sepAt !== 0; // a separator first means no header row
  const head = hasHead ? data[0] : null;
  const body = hasHead ? data.slice(1) : data;
  const cols = Math.max(...data.map(r => r.length));
  const pad = r => r.concat(Array(Math.max(0, cols - r.length)).fill(''));
  const plain = s => (s || '').replace(/[*_`~]/g, '');
  const short = i => (!head || plain(head[i]).length <= 14) && body.every(r => plain(r[i]).length <= 10);
  const st = i => `text-align:${align[i] || 'left'};${short(i) ? 'white-space:nowrap;width:1%;' : ''}`;
  return `<div class="md-table-wrap" style="overflow-x:auto;margin:8px 0"><table style="width:100%;border-collapse:collapse;font-size:12px">`
    + (head ? `<thead><tr>${pad(head).map((h, i) => `<th style="${st(i)}padding:4px 8px;border-bottom:1px solid var(--border);color:var(--text3);font-family:var(--font-ui);font-size:10px;text-transform:uppercase;letter-spacing:.4px;vertical-align:bottom">${inl(h)}</th>`).join('')}</tr></thead>` : '')
    + `<tbody>${body.map(r => `<tr>${pad(r).map((c, i) => `<td style="${st(i)}padding:4px 8px;border-bottom:1px solid var(--border2);vertical-align:top">${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function mdHeadingHtml(n, text, inl) {
  inl = inl || (s => mdInline(s));
  const size = [0, 17, 15, 14, 13, 12, 11][n] || 12;
  const caps = n >= 4 ? 'text-transform:uppercase;letter-spacing:.6px;' : '';
  const font = n <= 3 ? 'var(--font-head, var(--font-ui))' : 'var(--font-ui)';
  return `<div class="md-h md-h${n}" role="heading" aria-level="${Math.min(6, n + 1)}" style="font-family:${font};font-size:${size}px;font-weight:700;color:${n <= 4 ? 'var(--text)' : 'var(--text2)'};${caps}margin:12px 0 4px;line-height:1.3">${inl(text)}</div>`;
}
const _mdHead = l => l.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
const _mdUl = l => l.match(/^\s*[-*+•]\s+(.*)$/);
const _mdOl = l => l.match(/^\s*(\d+)[.)]\s+(.*)$/);
const _mdHr = l => /^\s*([-*_])(\s*\1){2,}\s*$/.test(l);
const _mdQuote = l => l.match(/^\s*>\s?(.*)$/);
function mdBlocksToHtml(text, opts) {
  if (!text) return '';
  opts = opts || {};
  const esc = opts.escape !== false;
  const inl = s => mdInline(s, esc);
  const pStyle = opts.pStyle || 'margin:0 0 10px';
  const blocks = String(text).replace(/\r\n?/g, '\n').split(/\n\s*\n/);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').filter(l => l.trim());
    let i = 0, para = [];
    const flush = () => { if (para.length) { out.push(`<p style="${pStyle}">${para.map(inl).join('<br>')}</p>`); para = []; } };
    while (i < lines.length) {
      const l = lines[i];
      let m;
      if ((m = _mdHead(l))) { flush(); out.push(mdHeadingHtml(m[1].length, m[2], inl)); i++; continue; }
      if (_mdIsTableLine(l)) {
        let j = i; while (j < lines.length && _mdIsTableLine(lines[j])) j++;
        const run = lines.slice(i, j);
        // a lone "| ..." line inside a paragraph stays text unless it's the whole block
        if (run.length >= 2 || lines.length === 1) { flush(); out.push(mdTableHtml(run, inl)); i = j; continue; }
      }
      if (_mdHr(l)) { flush(); out.push('<hr style="border:0;border-top:1px solid var(--border);margin:10px 0">'); i++; continue; }
      if (_mdUl(l) || _mdOl(l)) {
        flush();
        const ordered = !_mdUl(l);
        const items = [];
        while (i < lines.length) {
          const um = _mdUl(lines[i]), om = _mdOl(lines[i]);
          if (ordered ? om : um) { items.push(ordered ? om[2] : um[1]); i++; }
          else if (items.length && /^\s{2,}\S/.test(lines[i]) && !um && !om) { items[items.length - 1] += '<br>' + lines[i].trim(); i++; }
          else break;
        }
        const start = ordered ? +(_mdOl(l)[1]) : 1;
        const tag = ordered ? 'ol' : 'ul';
        out.push(`<${tag}${ordered && start !== 1 ? ` start="${start}"` : ''} style="margin:4px 0 8px 20px;padding:0">${items.map(t => `<li style="margin-bottom:2px">${t.split('<br>').map(inl).join('<br>')}</li>`).join('')}</${tag}>`);
        continue;
      }
      if ((m = _mdQuote(l))) {
        flush();
        const q = [];
        while (i < lines.length && (m = _mdQuote(lines[i]))) { q.push(m[1]); i++; }
        out.push(`<blockquote style="margin:6px 0 10px;padding:4px 10px;border-left:3px solid var(--border);color:var(--text2)">${q.map(inl).join('<br>')}</blockquote>`);
        continue;
      }
      para.push(l); i++;
    }
    flush();
  }
  return out.join('');
}
// formatFeatDescHtml splits text on newlines AND "|" (old data uses "|" as a
// paragraph break), so real markdown tables and headings are rendered first
// and stood in for by tokens it passes through untouched.
function mdExtractBlocks(text, store) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], h = _mdHead(l);
    if (h) { store.push(mdHeadingHtml(h[1].length, h[2], s => mdInline(s, false))); out.push('\u0001MD' + (store.length - 1) + '\u0001'); continue; }
    // only a real table: 2+ "|" lines with a |---| row, so old "a | b" text is unchanged
    if (/^\s*\|/.test(l)) {
      let j = i; while (j < lines.length && /^\s*\|/.test(lines[j])) j++;
      const run = lines.slice(i, j);
      if (run.length >= 2 && run.some(_mdIsSep)) {
        store.push(mdTableHtml(run, s => mdInline(s, false)));
        out.push('\u0001MD' + (store.length - 1) + '\u0001');
        i = j - 1; continue;
      }
    }
    out.push(l);
  }
  return out.join('\n');
}
