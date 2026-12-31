// ═══════════════════════════════════════════════════════════════════════
// YOUR CHARACTERS: the first screen when characters are kept in this browser
// Every character on this device as a card: open, copy, save as a file, delete. Make a new one, bring one in from a file, or
// back everything up. No accounts and no PINs: nothing leaves the browser. A browser already joined to a group (Store.mode
// 'supabase') keeps the sign-in it had.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (Store.mode !== 'local') return;
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const cap = s => String(s || '').replace(/\b[a-z]/g, c => c.toUpperCase());
  let list = [], menuFor = null, busy = false;
  // 5.5e (2024) or 5e (2014): which characters are listed, and which rules a new one starts with
  const ED = { '2024': '5.5e', '2014': '5e' }, edOf = c => c.ruleset === '2014' ? '2014' : '2024';
  let view = ED[LS.get('homeRules')] ? LS.get('homeRules') : 'all', rules = ED[LS.get('newRules')] ? LS.get('newRules') : '2024';

  document.documentElement.classList.add('home-local');
  const box = document.querySelector('#login-screen .login-box'); if (!box) return;
  const root = document.createElement('div'); root.id = 'home'; box.parentElement.insertBefore(root, box); box.style.display = 'none';

  const classes = c => { const L = (c.classes || []).filter(x => x && x.class); if (!L.length) return c.class ? `${cap(c.class)} ${c.level || 1}` : 'Not finished yet';
    return L.map(x => `${(SRD_CLASSES[String(x.class).toLowerCase()] || {}).name || cap(x.class)} ${(x.levels || []).length || 1}`).join(' / '); };
  const ago = t => { const d = Date.now() - new Date(t || 0).getTime(); if (!(d >= 0) || !t) return ''; const m = d / 6e4; return m < 2 ? 'just now' : m < 60 ? `${Math.round(m)} minutes ago` : m < 48 * 60 ? `${Math.round(m / 60)} hours ago`.replace(/^1 hours/, '1 hour') : `${Math.round(m / 1440)} days ago`; };
  const pic = c => { try { return Store.fileUrl(`tokens/${c.id}.webp`) || c.tokenUrl || c.portrait || ''; } catch (e) { return ''; } };

  async function load() {
    try {
      const files = (await Store.listFiles()).filter(f => !f.name.startsWith('_')), got = [];
      for (const f of files) try { const { content } = await Store.getFile(f.name); got.push(Object.assign(content, { id: f.name.replace(/\.json$/, '') })); } catch (e) {}
      const at = c => +(LS.get('opened:' + c.id) || 0) || new Date(c.lastSaved || c.createdAt || 0).getTime() || 0;
      list = got.filter(c => !(c._simulacrum && c._simulacrum.casterId)).sort((a, b) => at(b) - at(a));
    } catch (e) { list = []; root.dataset.err = e.message; }
    draw();
  }
  function draw() {
    const shown = view === 'all' ? list : list.filter(c => edOf(c) === view), n = v => v === 'all' ? list.length : list.filter(c => edOf(c) === v).length;
    const last = +(LS.get('backupAt') || 0), old = list.length && Date.now() - last > 14 * 864e5;
    root.innerHTML = `<header><div><h1>Your characters</h1><p>For 5e and 5.5e. Everything is kept in this browser.</p></div>
        <button type="button" class="hm-ic" data-a="theme" aria-label="Light or dark" title="Light or dark"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button></header>
      ${root.dataset.err ? `<p class="hm-err">Your characters could not be read: ${esc(root.dataset.err)}</p>` : ''}
      <div class="hm-ed" role="group" aria-label="Which rules">${[['all', 'All'], ['2024', '5.5e'], ['2014', '5e']].map(([v, t]) => `<button type="button" data-a="ed" data-v="${v}" aria-pressed="${view === v}" title="${v === 'all' ? 'Every character' : `${v} rules`}">${t}<small>${n(v)}</small></button>`).join('')}</div>
      <div class="hm-grid">${shown.map(c => { const p = pic(c), hp = +c.hp_max || 0, now = +c.hp_current || 0; return `<article class="hm-card" data-id="${esc(c.id)}">
          <button type="button" class="hm-open" data-a="open"><span class="hm-pic">${p ? `<img src="${esc(p)}" alt="">` : esc((c.charName || '?').trim().charAt(0).toUpperCase())}</span>
            <span class="hm-txt"><b>${esc(c.charName || 'Unnamed')}</b><i class="hm-tag" title="${edOf(c)} rules">${ED[edOf(c)]}</i><span>${esc(classes(c))}${c.subclass && (c.classes || []).length < 2 ? `, ${esc(c.subclass)}` : ''}</span><small>${esc([hp ? `${now} of ${hp} HP` : '', ago(+(LS.get('opened:' + c.id) || 0) || c.lastSaved || c.createdAt)].filter(Boolean).join(' · '))}</small></span></button>
          <button type="button" class="hm-ic" data-a="menu" aria-label="More for ${esc(c.charName)}" aria-expanded="${menuFor === c.id}">⋯</button>
          ${menuFor === c.id ? `<div class="hm-menu" role="menu"><button type="button" role="menuitem" data-a="rules">Change to ${ED[edOf(c) === '2014' ? '2024' : '2014']} rules</button><button type="button" role="menuitem" data-a="copy">Make a copy</button><button type="button" role="menuitem" data-a="file">Save as a file</button><button type="button" role="menuitem" data-a="del" class="bad">Delete</button></div>` : ''}</article>`; }).join('')}
        <button type="button" class="hm-new" data-a="new"><b>＋</b><span>New ${view === 'all' ? '' : ED[view] + ' '}character</span></button></div>
      ${old ? `<p class="hm-note">${last ? 'It has been a while since your last backup.' : 'You haven’t backed up yet.'} Clearing this browser’s data would delete your characters. <button type="button" data-a="backup">Back up now</button></p>` : ''}
      <nav><button type="button" data-a="content">Add content</button><button type="button" data-a="import">Open a file</button><button type="button" data-a="backup" ${list.length ? '' : 'disabled'}>Back up all</button><input type="file" id="hm-file" accept=".json,application/json" multiple hidden></nav>
      <footer>Includes material from the System Reference Documents 5.1 and 5.2.1 by Wizards of the Coast LLC, licensed under <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener">CC-BY-4.0</a>. Not affiliated with or endorsed by Wizards of the Coast.</footer>`;
  }
  const save = (name, data) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const fileName = s => String(s || 'character').replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'character';

  async function openChar(id) {
    if (busy) return; busy = true;
    try {
      await Content.ready;
      if (typeof _teardownPreviewState === 'function') _teardownPreviewState();
      const { content, sha } = await Store.getFile(`${id}.json`); currentChar = content; currentChar.id = id; currentCharSHA = sha; isDM = false;
      LS.set('opened:' + id, Date.now()); enterApp(); switchPage('main');
    } catch (e) { toast('Could not open that character: ' + e.message, 'error'); } finally { busy = false; }
  }
  // everything belonging to one character: the sheet, its picture, and its simulacrum if it has one
  async function parts(id) { const all = (await Store.backup()).files; const c = all.find(f => f.path === `chars/${id}.json`), sim = c && c.json && c.json._simulacrumId; return all.filter(f => f.path === `chars/${id}.json` || f.path.startsWith(`tokens/${id}.`) || (sim && (f.path === `chars/${sim}.json` || f.path.startsWith(`tokens/${sim}.`)))); }
  const newId = name => `${String(name || 'character').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'character'}_${Date.now()}${Math.floor(Math.random() * 90 + 10)}`;
  async function copy(id) {
    const P = await parts(id), map = {}; P.filter(f => f.json).forEach(f => { map[f.path.slice(6, -5)] = newId(f.json.charName); });
    const swap = s => Object.entries(map).reduce((t, [a, b]) => t.split(a).join(b), s);
    for (const f of P) { const g = JSON.parse(swap(JSON.stringify(Object.assign({}, f, { b64: undefined })))); if (f.b64) g.b64 = f.b64; if (g.json && f.path === `chars/${id}.json`) g.json.charName = `${g.json.charName} (copy)`; await Store.restore({ format: 'charsheet-backup', files: [g] }); }
  }
  async function bringIn(files) {
    let n = 0; const bad = [];
    for (const file of files) try {
      const d = JSON.parse(await file.text());
      if (d && d.format === 'charsheet-backup' && Array.isArray(d.files)) {
        const have = new Set(list.map(c => `chars/${c.id}.json`)), clash = d.files.filter(f => have.has(f.path));
        if (clash.length && !confirm(`${clash.map(f => (f.json && f.json.charName) || 'A character').slice(0, 5).join(', ')} ${clash.length > 1 ? 'are' : 'is'} already here. Replace with the version in ${file.name}?`)) continue;
        if (Array.isArray(d.content) && d.content.length) await Content.restore(d.content);
        const r = await Store.restore(d); n += d.files.filter(f => /^chars\/[^_]/.test(f.path)).length; if (r.failed.length) bad.push(`${file.name}: ${r.failed[0]}`);
      } else if (d && (d.charName || d.classes) && typeof d === 'object') {       // one character's own file
        const id = newId(d.charName); d.id = id; delete d.pinHash; await Store.putFile(`${id}.json`, d, null); n++;
      } else bad.push(`${file.name} isn’t a character or a backup`);
    } catch (e) { bad.push(`${file.name}: ${e instanceof SyntaxError ? 'not a file this sheet can read' : e.message}`); }
    await load(); if (n) toast(`${n} character${n > 1 ? 's' : ''} added`, 'ok'); if (bad.length) toast(bad.join('. '), 'error');
  }
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'), a = b && b.dataset.a, card = e.target.closest('.hm-card'), id = card && card.dataset.id, c = list.find(x => x.id === id);
    if (!b) { if (menuFor) { menuFor = null; draw(); } return; }
    if (a === 'open') return openChar(id);
    if (a === 'menu') { menuFor = menuFor === id ? null : id; draw(); if (menuFor) root.querySelector('.hm-menu button')?.focus(); return; }
    menuFor = null;
    if (a === 'ed') { view = b.dataset.v; LS.set('homeRules', view); draw(); root.querySelector(`.hm-ed [data-v="${view}"]`)?.focus(); return; }
    if (a === 'rules') { await openChar(id); if (currentChar && currentChar.id === id) Edition.show(); return; }
    if (a === 'theme') return toggleTheme();
    if (a === 'new') return makeNew();
    if (a === 'content') return Content.show();
    if (a === 'import') return $('hm-file').click();
    try {
      if (a === 'backup') { const d = await Store.backup(); d.content = await Content.dump(); save(`Character backup ${new Date().toISOString().slice(0, 10)}.json`, d); LS.set('backupAt', Date.now()); draw(); return toast(`Backed up ${list.length} character${list.length === 1 ? '' : 's'}`, 'ok'); }
      if (a === 'file') { save(`${fileName(c.charName)}.json`, { format: 'charsheet-backup', version: 1, at: new Date().toISOString(), files: await parts(id) }); draw(); return; }
      if (a === 'copy') { await copy(id); return load(); }
      if (a === 'del') { if (!confirm(`Delete ${c.charName}? This can’t be undone. To keep a copy, choose “Save as a file” first.`)) return draw();
        for (const f of await parts(id)) if (f.json) { const { sha } = await Store.getFile(f.path.slice(6)); await Store.deleteFile(f.path.slice(6), sha); } return load(); }
    } catch (x) { toast(x.message, 'error'); draw(); }
  });
  root.addEventListener('change', e => { if (e.target.id === 'hm-file') { const f = [...e.target.files]; e.target.value = ''; if (f.length) bringIn(f); } });
  root.addEventListener('dragover', e => e.preventDefault()); root.addEventListener('drop', e => { e.preventDefault(); const f = [...(e.dataTransfer?.files || [])]; if (f.length) bringIn(f); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuFor) { menuFor = null; draw(); } });

  // a new character needs a name and nothing else
  const pick = document.createElement('div'); pick.className = 'info-field'; $('new-char-name').closest('.info-field').after(pick);
  function drawPick() { pick.innerHTML = `<div class="field-label">Rules</div><div class="nc-ed" role="radiogroup" aria-label="Rules">${[['2024', '5.5e', 'The 2024 rules'], ['2014', '5e', 'The 2014 rules']].map(([v, t, d]) => `<button type="button" role="radio" aria-checked="${rules === v}" data-v="${v}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>`; }
  pick.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; rules = b.dataset.v; drawPick(); pick.querySelector('[aria-checked=true]').focus(); });
  function makeNew() { if (view !== 'all') rules = view; drawPick(); ['new-char-name', 'new-player-name'].forEach(i => { $(i).value = ''; }); $('create-error').textContent = ''; $('create-char-btn').disabled = false; openModal('create-char-modal'); setTimeout(() => $('new-char-name').focus(), 60); }
  ['new-char-pin', 'new-char-pin2'].forEach(i => { const f = $(i).closest('.info-field'); if (f) f.style.display = 'none'; });
  { const f = $('new-player-name').closest('.info-field'); if (f) f.style.display = 'none'; }
  $('new-char-name').addEventListener('keydown', e => { if (e.key === 'Enter') createCharacter(); });
  { const _c = createCharacter; createCharacter = async function () {
      $('new-player-name').value = '-'; $('new-char-pin').value = $('new-char-pin2').value = '0000'; const was = currentChar; LS.set('newRules', rules); window._newRuleset = rules; try { await _c.apply(this, arguments); } finally { window._newRuleset = null; } $('create-char-btn').disabled = false; $('create-error').style.color = '';
      if (currentChar && currentChar !== was) { delete currentChar.pinHash; if (currentChar.playerName === '-') currentChar.playerName = ''; ['qs-player-name', 'player-name'].forEach(i => { const x = $(i); if (x && x.value === '-') x.value = ''; }); LS.set('opened:' + currentChar.id, Date.now());
        try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}       // ask the browser not to clear this by itself
        try { await saveChar(); } catch (e) {} } }; window.createCharacter = createCharacter; }
  populateLoginDropdown = function () { return load(); }; window.populateLoginDropdown = populateLoginDropdown;
  document.querySelectorAll('#tb-more-menu [onclick*=openPINChange]').forEach(b => b.remove());
  document.querySelectorAll('#tb-more-menu [onclick*=doLogout]').forEach(b => { b.textContent = '← Your characters'; b.title = 'Back to the list'; b.classList.remove('danger'); });
  { const m = $('tb-more-menu'), first = m && m.firstElementChild; if (m) { const b = document.createElement('button'); b.className = 'tbtn'; b.setAttribute('role', 'menuitem'); b.textContent = '⭳ Save as a file'; b.onclick = async () => { tbMoreClose(); try { await saveChar(); } catch (e) {} save(`${fileName(currentChar.charName)}.json`, { format: 'charsheet-backup', version: 1, at: new Date().toISOString(), files: await parts(currentChar.id) }); }; first ? first.after(b) : m.append(b); } }

  const st = document.createElement('style'), R = '#home'; st.textContent = `
.home-local #login-screen{align-items:flex-start;overflow:auto}.home-local .login-wrap{width:100%;max-width:none;padding:0;margin:0}
${R}{max-width:1040px;margin:0 auto;padding:max(48px,8vh) 24px 40px;font-family:var(--font-ui);color:var(--text);text-align:left}
${R} header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:28px}${R} h1{font-size:30px;line-height:1.15;font-weight:650;margin:0;color:var(--text-hi,var(--text));letter-spacing:-.01em}${R} header p{margin:6px 0 0;font-size:max(15px,var(--fmin,0px));color:var(--text2)}
${R} button{font:inherit;color:inherit;cursor:pointer}${R} :is(button,a):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
${R} .hm-ed{display:inline-flex;gap:3px;padding:3px;margin-bottom:16px;border-radius:12px;background:var(--bg3)}${R} .hm-ed button{min-height:40px;min-width:76px;padding:0 14px;border:0;border-radius:9px;background:none;font-size:max(14.5px,var(--fmin,0px));font-weight:600;color:var(--text2)}${R} .hm-ed small{margin-left:7px;font-size:max(12.5px,var(--fmin,0px));font-weight:400;color:var(--text3)}${R} .hm-ed button[aria-pressed=true]{background:var(--bg);color:var(--text-hi,var(--text));box-shadow:0 1px 3px rgba(0,0,0,.25)}
${R} .hm-txt{position:relative}${R} .hm-txt .hm-tag{align-self:flex-start;order:3;margin-top:3px;padding:0 7px;border:1px solid var(--border2,var(--border));border-radius:6px;font-style:normal;font-size:max(12px,var(--fmin,0px));line-height:18px;color:var(--text2)}
#create-char-modal .nc-ed{display:flex;gap:8px}#create-char-modal .nc-ed button{flex:1;min-height:58px;padding:8px 12px;text-align:left;font:inherit;color:var(--text);background:var(--bg3);border:1.5px solid var(--border);border-radius:var(--radius);cursor:pointer}#create-char-modal .nc-ed button[aria-checked=true]{border-color:var(--accent)}#create-char-modal .nc-ed b{display:block;font-size:max(15px,var(--fmin,0px))}#create-char-modal .nc-ed span{font-size:max(12.5px,var(--fmin,0px));color:var(--text2)}
${R} .hm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}
${R} .hm-card{position:relative;display:flex;align-items:center;background:var(--bg2);border:1px solid var(--border);border-radius:14px}${R} .hm-card:hover{border-color:var(--accent)}
${R} .hm-open{flex:1;min-width:0;display:flex;align-items:center;gap:14px;padding:14px;background:none;border:0;text-align:left;border-radius:14px}
${R} .hm-pic{flex:none;width:56px;height:56px;border-radius:12px;overflow:hidden;display:grid;place-items:center;background:var(--accent-bg,var(--bg3));color:var(--accent);font-size:24px;font-weight:600}${R} .hm-pic img{width:100%;height:100%;object-fit:cover}
${R} .hm-txt{min-width:0;display:flex;flex-direction:column;gap:2px}${R} .hm-txt>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${R} .hm-txt b{font-size:17px;font-weight:600;color:var(--text-hi,var(--text))}${R} .hm-txt span{font-size:max(14px,var(--fmin,0px));color:var(--text2)}${R} .hm-txt small{font-size:max(12.5px,var(--fmin,0px));color:var(--text3)}
${R} .hm-ic{flex:none;width:44px;height:44px;border:0;background:none;border-radius:10px;font-size:20px;color:var(--text2)}${R} .hm-ic:hover{background:var(--bg3)}
${R} .hm-menu{position:absolute;right:8px;top:calc(50% + 24px);z-index:5;display:flex;flex-direction:column;min-width:170px;padding:6px;background:var(--bg);border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow-lg)}${R} .hm-menu button{min-height:42px;padding:0 12px;border:0;background:none;text-align:left;border-radius:8px;font-size:max(14.5px,var(--fmin,0px))}${R} .hm-menu button:hover{background:var(--bg3)}${R} .hm-menu .bad{color:var(--red)}
${R} .hm-new{min-height:86px;display:flex;align-items:center;justify-content:center;gap:10px;border:1.5px dashed var(--border);border-radius:14px;background:none;font-size:16px;font-weight:600;color:var(--accent)}${R} .hm-new b{font-size:22px;font-weight:400}${R} .hm-new:hover{background:var(--accent-bg,var(--bg2));border-color:var(--accent)}
${R} .hm-note{margin:20px 0 0;padding:12px 14px;border-radius:10px;background:var(--bg2);font-size:max(14px,var(--fmin,0px));line-height:1.5;color:var(--text2)}${R} .hm-note button{border:0;background:none;padding:0;color:var(--accent);font-weight:600;text-decoration:underline}${R} .hm-err{color:var(--red)}
${R} nav{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}${R} nav button{min-height:44px;padding:0 18px;border:1px solid var(--border);border-radius:10px;background:var(--bg2);font-size:max(14.5px,var(--fmin,0px));font-weight:600}${R} nav button:hover:not(:disabled){border-color:var(--accent)}${R} nav button:disabled{opacity:.45;cursor:default}
${R} footer{margin-top:40px;font-size:max(12px,var(--fmin,0px));line-height:1.55;color:var(--text3);max-width:70ch}${R} footer a{color:inherit}
body:has(#login-screen:not([style*="none"])) #dr-fab{display:none}
@media (max-width:600px){${R}{padding:28px 16px 32px}${R} h1{font-size:26px}${R} .hm-grid{grid-template-columns:1fr}${R} nav button{flex:1 1 auto;padding:0 12px;white-space:nowrap}}`; document.head.appendChild(st);
  Content.ready.then(load);
})();
