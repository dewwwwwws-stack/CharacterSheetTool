// ═══════════════════════════════════════════════════════════════════════
// FORM ATTACKS (step 121, 29 Dec 2026)
// The attacks of the form you're in stand at the top of Attacks & Weapons: Titan Forms, Wild Shape, Shapechange / Polymorph.
// Out of a form, one of yours can be picked there to look at (nothing is spent). The rows are read from the form's own
// card, so the numbers here and on the card are always the same ones.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const C = () => (typeof currentChar !== 'undefined' ? currentChar : null);
  const beast = k => WILD_SHAPE_BEASTS.find(b => b.key === k);
  const titans = () => { try { return titanTabWanted() ? _ttForms() : []; } catch (e) { return []; } };
  const wild = () => { try { return (getWildShapeUsesMax() || 0) > 0 && typeof cmWildInfo === 'function' && cmWildInfo(); } catch (e) { return null; } };
  const short = f => f.name.replace(/^Titan Form:\s*/, '');

  // the form you're in: { id, name, page, html }
  function current() {
    const c = C(); if (!c) return null;
    if (c._shape && window.shpCardHTML) return { id: 's', name: c._shape.name, page: 'forms', html: () => shpCardHTML() };
    if (c._titanForm) { const f = titans().find(x => x.key === c._titanForm); if (f) return titan(f); }
    if (c._wsForm) { const b = beast(c._wsForm); if (b && wild()) return wildOne(b); }
    return null;
  }
  const titan = f => ({ id: 't:' + f.key, name: short(f), page: 'titan', html: () => renderTitanFormBlock(f), take: `titanAssume('${esc(f.key)}')`, leave: 'titanLeave()' });
  const wildOne = b => ({ id: 'w:' + b.key, name: b.name, page: 'wildshape', html: () => cmWildCardHTML(b), take: /fly/i.test(b.speed || '') && !canWildShapeFly() ? null : `cmWildAssume('${esc(b.key)}')`, leave: 'cmWildLeave()' });
  const choices = () => { const c = C(), W = wild(); return { t: titans().map(titan), w: W ? (c._wsKnownForms || []).map(beast).filter(Boolean).map(wildOne) : [] }; };
  const memo = () => 'fa_' + (C() && C().id); let picked = {};
  const getPick = () => { const k = memo(); if (!(k in picked)) { try { picked[k] = localStorage.getItem(k); } catch (e) { picked[k] = null; } } return picked[k]; };
  function faPick(v) { picked[memo()] = v; try { localStorage.setItem(memo(), v); } catch (e) {} renderAttacksPanel(); }

  // ── one card entry → one row ──
  function read(html) {
    const d = document.createElement('div'); d.innerHTML = html; const out = { multi: '', rows: [] }; let sect = '';
    d.querySelectorAll('.crc-h, .crc-entry').forEach(e => {
      if (e.classList.contains('crc-h')) { sect = e.textContent.trim(); return; } if (!/^(Bonus )?Actions$/.test(sect)) return;
      const st = e.querySelector('strong'), name = (st ? st.textContent : '').replace(/\.\s*$/, '').trim(); if (!name) return;
      const x = e.cloneNode(true); x.querySelector('strong')?.remove(); const slots = x.querySelector('.tt-slots'); if (slots) slots.remove(); x.querySelectorAll('.tt-hn').forEach(n => n.remove());
      const txt = x.textContent.replace(/\s+/g, ' ').trim(), ba = /^Bonus/.test(sect);
      if (/^multiattack/i.test(name)) { out.multi = txt; return; }
      const at = x.querySelector('[data-kind="atk"]'), save = /(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) sav(?:ing throw|e)/i.exec(txt), dc = /\bDC\D{0,40}?(\d+)/.exec(txt) || /save DC \((\d+)\)/i.exec(txt);
      const hurt = []; const re = /(\d+d\d+(?:\s*[+\-−]\s*\d+)?)\)?\s+(?:([A-Za-z]+)(?:,? magic| or [a-z]+)?\s+)?(?:damage|(?=(?:plus|or)\b))/g, cut = at ? txt.slice(txt.search(/Hit(?: or Miss)?:/i)) : txt; let m; while ((m = re.exec(cut)) && hurt.length < 3) { if (/\bor (?:\d+ \()?$/.test(cut.slice(0, m.index))) continue; hurt.push(m[1].replace(/\s+/g, '').replace('−', '-') + (m[2] ? ' ' + m[2] : '')); }     // "or 2d10 with two hands" is the other choice, not more damage
      if (at && !hurt.length) { const f = /Hit(?: or Miss)?:\s*(\d+)\s+(?:\([^)]*\)\s*)?([A-Za-z]+)\s+damage/i.exec(cut); if (f) hurt.push(f[1] + ' ' + f[2]); }     // a set number, like a badger's 1 Piercing
      if (!at && !(save && dc) && !hurt.length && !slots) return;
      const reach = /\b(reach|range)\s+([\d/]+\s*(?:ft\.?|feet))/i.exec(txt), ranged = at && /Ranged/.test(at.textContent) && !/Melee/.test(at.textContent);
      let desc = x.innerHTML;
      if (at) {     // the to-hit, reach and damage have their own columns: keep only what the hit does besides
        const h = desc.search(/<em>\s*Hit|Hit:/i), full = desc; desc = desc.slice(h < 0 ? 0 : h).replace(/^<em>\s*Hit:?\s*<\/em>|^Hit:/i, '');
        const only = document.createElement('div'); only.innerHTML = desc; const plain = only.textContent.trim();
        if (/^(?:\d+\s*\()?\d+(?:d\d+)?[^.]*damage\.?$/i.test(plain)) desc = ''; else if (h < 0) desc = full; else { const first = /^[^.]*?damage[.,]?\s*/i.exec(only.textContent.trim()); if (first && !only.querySelector('span,a') ) desc = esc(plain.slice(first[0].length)); }
      }
      out.rows.push({ name, ba, hit: at ? at.dataset.bonus : null, dc: !at && save && dc ? dc[1] : null, save: save && save[1], hurt, desc, slots: slots ? slots.outerHTML : '', sub: [ba ? 'Bonus Action' : '', at ? (ranged ? 'Ranged' : 'Melee') : '', reach && reach[2] ? reach[2].replace(/feet/, 'ft').replace(/\.$/, '') : ''].filter(Boolean).join(' · ') });
    });
    return out;
  }
  const cell = (v, l, t) => `<div style="text-align:center"${t ? ` title="${esc(t)}"` : ''}><div class="attack-stat">${v}</div><div class="attack-stat-label">${l}</div></div>`;
  function row(r, F) {
    const plus = r.hit != null ? (+r.hit >= 0 ? '+' : '') + r.hit : '';
    return `<div class="attack-row fa-row"><div><div class="attack-name">${esc(r.name)}</div><div class="attack-sub">${esc([F.name, r.sub].filter(Boolean).join(' · '))}</div></div>
      <div class="attack-row-desc fa-d">${r.desc ? `<div class="fa-t" onclick="this.classList.toggle('all')" title="Tap to show all of it">${r.desc}</div>` : ''}${r.slots}</div>
      ${r.hit != null ? cell(plus, 'To Hit', `From the ${F.name}'s card`) : r.dc ? cell('DC ' + r.dc, (r.save || '').slice(0, 3) + ' save') : '<div></div>'}
      ${r.hurt.length && !r.slots ? cell(r.hurt.map(esc).join(' + '), 'Damage') : '<div></div>'}</div>`;
  }

  function box() {
    const c = C(); if (!c) return ''; const now = current(), L = choices(), any = L.t.length + L.w.length; if (!now && !any && !(wild())) return '';
    let F = now; const p = getPick();
    if (!F && p !== 'none') F = [...L.t, ...L.w].find(f => f.id === p) || L.t[0] || L.w[0] || null;
    const o = f => `<option value="${esc(f.id)}"${F && F.id === f.id ? ' selected' : ''}>${esc(f.name)}</option>`, left = now ? 0 : (wild() || {}).left || 0;
    const head = now ? `<b>${esc(now.name)}</b><span class="fa-on">Current form</span>`
      : any ? `<label>Form <select onchange="faPick(this.value)" aria-label="Form whose attacks to show">${L.t.length ? `<optgroup label="Titan Forms">${L.t.map(o).join('')}</optgroup>` : ''}${L.w.length ? `<optgroup label="Wild Shape forms you know">${L.w.map(o).join('')}</optgroup>` : ''}<option value="none"${F ? '' : ' selected'}>Don't show</option></select></label>${F ? '<span class="fa-off">Not in this form</span>' : ''}`
        : '<span class="fa-off">Tick the beasts you know on the Wild Shape tab to see their attacks here.</span>';
    const btns = (!now && F && F.take ? `<button type="button" class="tbtn" ${left > 0 ? '' : 'disabled'} onclick="${F.take}">${left > 0 ? `Assume (${left} left)` : 'No uses left'}</button>` : '') + (now && now.leave ? `<button type="button" class="tbtn" onclick="${now.leave}">Leave form</button>` : '') + `<button type="button" class="tbtn" onclick="switchPage('${(F && F.page) || (L.t.length ? 'titan' : 'wildshape')}')">Full card</button>`;
    let rows = ''; if (F) { const R = read(F.html()); rows = (R.multi ? `<div class="fa-m"><b>Multiattack.</b> ${esc(R.multi)}</div>` : '') + (R.rows.map(r => row(r, F)).join('') || '<div class="fa-m">This form has no attacks of its own.</div>'); }
    return `<div class="fa-box${now ? ' fa-now' : ''}"><div class="fa-h">${head}<span class="fa-b">${btns}</span></div>${rows}</div>${F ? '<div class="fa-own">Your own attacks</div>' : ''}`;
  }

  let sig = '';
  const mark = () => { const c = C(); return c ? [c.id, c._titanForm, c._wsForm, c._shape && c._shape.k + c._shape.at + c._shape.name, c._wsUsesUsed, (c._wsKnownForms || []).join()].join('|') : ''; };
  { const _r = renderAttacksPanel; window.renderAttacksPanel = renderAttacksPanel = function () { const o = _r.apply(this, arguments); sig = mark(); try { const b = document.getElementById('attacks-panel-body'), h = b && box(); if (h) b.insertAdjacentHTML('afterbegin', h); } catch (e) { console.warn('[form attacks]', e); } return o; }; }
  // any change of form is followed by a save: look then whether the list is out of date
  const look = () => setTimeout(() => { if (C() && mark() !== sig) { try { renderAttacksPanel(); } catch (e) {} } }, 0);
  { const _d = debouncedSave; window.debouncedSave = debouncedSave = function () { const o = _d.apply(this, arguments); look(); return o; }; }
  { const _a = autoSave; window.autoSave = autoSave = function () { const o = _a.apply(this, arguments); look(); return o; }; }

  const st = document.createElement('style'); st.textContent = `.fa-box{margin:0 0 4px;font-family:var(--font-ui)}.fa-h{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:0 0 8px;border-bottom:1px solid var(--border)}.fa-h>b{font-size:max(15px,var(--fmin,0px));font-weight:600;color:var(--text-hi)}.fa-h label{display:inline-flex;align-items:center;gap:8px;font-size:max(13px,var(--fmin,0px));color:var(--text2)}
.fa-h select{min-height:32px;max-width:240px;padding:3px 8px;border:1px solid var(--border2);border-radius:8px;background:var(--bg2);color:var(--text);font:500 max(13px,var(--fmin,0px))/1.2 var(--font-ui)}.fa-on,.fa-off{font-size:max(12px,var(--fmin,0px));color:var(--text3)}.fa-on{padding:2px 9px;border-radius:10px;background:var(--accent-bg);color:var(--accent);font-weight:500}.fa-b{display:inline-flex;gap:6px;margin-left:auto}
.fa-m{padding:8px 0 2px;font-size:max(12px,var(--fmin,0px));line-height:1.45;color:var(--text2)}.fa-row{display:grid;grid-template-columns:minmax(100px,170px) minmax(0,1fr) auto auto;gap:0 14px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)}.fa-d{font-size:max(12px,var(--fmin,0px));line-height:1.45;color:var(--text2);min-width:0}
.fa-row .attack-stat-label{white-space:nowrap}.fa-row>div:last-child .attack-stat{font-size:max(12px,var(--fmin,0px))}.fa-t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer}.fa-t.all{display:block}.fa-row .tt-slots{margin:4px 0 0}.fa-own{margin:12px 0 2px;padding:0 0 4px;border-bottom:1px solid var(--border);font:500 max(12px,var(--fmin,0px))/1.4 var(--font-ui);color:var(--text3)}
html.m-ui .fa-h select{min-height:44px;font-size:16px}html.m-ui .fa-b button{min-height:40px}html.m-ui .fa-row>div:empty{display:none!important}html.m-ui .fa-row .fa-d:not(:has(*)){display:none!important}@media (max-width:480px){.fa-b{margin-left:0}}`; document.head.appendChild(st);
  Object.assign(window, { faPick });
})();
