'use strict';
// ═══════════════════════════════════════════════════════════════════════
// STORE - where characters and shared files are kept.
//
// Two backends, chosen on the login screen (Storage settings):
//   local     this browser only (IndexedDB). No setup. Back up with
//             "Download backup"; move to a group with "Restore backup".
//   supabase  a group's own free Supabase project. Everyone with the
//             group's invite link shares the same characters, live.
//             Reads are open to anyone with the link; every write is
//             checked on the server against the character's or the
//             DM's PIN (see supabase/schema.sql).
//
// Files are addressed by path, like a folder: characters and the shared
// DM files live under chars/ (chars/<id>.json, chars/_dm.json, ...), the
// shared spell list at spells/spells.json, pictures under tokens/,
// item-images/ and summon-images/. Every file has a version string; a
// save names the version it started from and fails with status 409 if
// someone else saved in between (the caller re-reads and retries).
//
// The interface (getFile/putFile/listFiles/deleteFile/putBinaryFile/
// getFileShaAtPath) is the one the sheet always used, so the rest of the
// code doesn't know or care which backend is active.
// ═══════════════════════════════════════════════════════════════════════
const Store = (() => {
  const CFG_KEY = 'charsheet.backend';
  const PIN_KEY = 'charsheet.pins';          // sessionStorage: PIN hashes entered this session
  const BUCKET = 'sheet-images';
  const DIR = 'chars';

  // Supabase keys: the newer publishable key (sb_publishable_...) goes in the
  // apikey header only; the older anon key (a JWT, eyJ...) also as a Bearer token.
  const keyHeaders = key => /^eyJ/.test(key) ? { apikey: key, Authorization: 'Bearer ' + key } : { apikey: key };
  const err = (status, msg) => { const e = new Error(`${msg} (${status})`); e.status = status; return e; };
  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const newVersion = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));
  const safeLS = {
    get(k, store = localStorage) { try { return store.getItem(k); } catch (e) { return null; } },
    set(k, v, store = localStorage) { try { store.setItem(k, v); } catch (e) {} },
    del(k, store = localStorage) { try { store.removeItem(k); } catch (e) {} }
  };
  const b64url = {
    enc: s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    dec: s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))
  };

  // ── configuration ────────────────────────────────────────────────────
  function cleanUrl(u) { return String(u || '').trim().replace(/\/+$/, ''); }
  function validCfg(c) {
    if (!c || typeof c !== 'object') return null;
    if (c.mode === 'supabase' && /^https:\/\/[^\s/]+$/.test(cleanUrl(c.url)) && typeof c.key === 'string' && c.key.length > 20) {
      return { mode: 'supabase', url: cleanUrl(c.url), key: c.key.trim(), name: String(c.name || '').slice(0, 60) };
    }
    return { mode: 'local' };
  }
  function readCfg() {
    try { return validCfg(JSON.parse(safeLS.get(CFG_KEY) || 'null')) || { mode: 'local' }; } catch (e) { return { mode: 'local' }; }
  }
  // An invite link carries the group's settings after #join=
  let _joined = null;
  function takeJoinLink() {
    const m = /[#&]join=([A-Za-z0-9_-]+)/.exec(location.hash || '');
    if (!m) return null;
    try {
      const c = validCfg(JSON.parse(b64url.dec(m[1])));
      if (c && c.mode === 'supabase') {
        safeLS.set(CFG_KEY, JSON.stringify(c));
        _joined = c;
      }
    } catch (e) { console.warn('[store] invite link could not be read', e); }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    return _joined;
  }
  const cfg = takeJoinLink() || readCfg();

  // ── PINs entered this session (sent with writes in group mode) ───────
  const pins = (() => { try { return JSON.parse(safeLS.get(PIN_KEY, sessionStorage) || '{}') || {}; } catch (e) { return {}; } })();
  function rememberPin(hash, path) {
    if (!hash) return;
    pins[path || '*' + hash.slice(0, 12)] = hash;
    safeLS.set(PIN_KEY, JSON.stringify(pins), sessionStorage);
  }
  const pinList = () => [...new Set(Object.values(pins))];
  const pathOf = name => `${DIR}/${name}`;

  // ── local backend: IndexedDB ─────────────────────────────────────────
  const local = (() => {
    let dbp = null;
    const mem = new Map();                  // fallback when IndexedDB is unavailable (private windows in some browsers)
    const imgUrls = new Map();              // path -> data: URL, so pictures resolve synchronously
    function db() {
      if (dbp) return dbp;
      dbp = new Promise(res => {
        let req;
        try { req = indexedDB.open('charsheet', 1); } catch (e) { return res(null); }
        req.onupgradeneeded = () => req.result.createObjectStore('files', { keyPath: 'path' });
        req.onsuccess = () => res(req.result);
        req.onerror = () => { console.warn('[store] IndexedDB unavailable - this tab keeps data in memory only'); res(null); };
      });
      return dbp;
    }
    async function tx(mode, fn) {
      const d = await db();
      if (!d) return fn(null);
      return new Promise((res, rej) => {
        const t = d.transaction('files', mode), os = t.objectStore('files');
        let out;
        Promise.resolve(fn(os)).then(v => { out = v; });
        t.oncomplete = () => res(out);
        t.onerror = () => rej(t.error);
      });
    }
    const req2p = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const get = path => tx('readonly', os => os ? req2p(os.get(path)) : mem.get(path));
    const put = rec => tx('readwrite', os => os ? req2p(os.put(rec)) : mem.set(rec.path, rec));
    const del = path => tx('readwrite', os => os ? req2p(os.delete(path)) : mem.delete(path));
    const all = () => tx('readonly', os => os ? req2p(os.getAll()) : [...mem.values()]);
    const dataUrl = rec => `data:${rec.mime || 'image/webp'};base64,${rec.b64}`;

    const ready = all().then(list => { (list || []).forEach(r => { if (r.b64) imgUrls.set(r.path, dataUrl(r)); }); }).catch(() => {});

    return {
      ready,
      async read(path) {
        const r = await get(path);
        if (!r || r.json === undefined || r.json === null) throw err(404, `Not found: ${path}`);
        return { content: clone(r.json), sha: r.version };
      },
      async write(path, json, expected) {
        const cur = await get(path);
        if (cur && cur.version !== expected) throw err(409, `${path} was changed elsewhere`);
        if (!cur && expected) throw err(409, `${path} was removed elsewhere`);
        const version = newVersion();
        await put({ path, json: clone(json), version, at: Date.now() });
        return { content: { sha: version, path } };
      },
      async remove(path, expected) {
        const cur = await get(path);
        if (!cur) throw err(404, `Not found: ${path}`);
        if (expected && cur.version !== expected) throw err(409, `${path} was changed elsewhere`);
        await del(path); imgUrls.delete(path);
        return {};
      },
      async list(prefix) {
        return (await all() || []).filter(r => r.path.startsWith(prefix) && !r.path.slice(prefix.length).includes('/') && r.json != null)
          .map(r => ({ name: r.path.slice(prefix.length), path: r.path, sha: r.version }));
      },
      async putBinary(path, b64, mime) {
        const version = newVersion();
        const rec = { path, b64, mime: mime || 'image/webp', version, at: Date.now() };
        await put(rec);
        const url = dataUrl(rec);
        imgUrls.set(path, url);
        return { content: { sha: version, path, download_url: url } };
      },
      async binaryVersion(path) { const r = await get(path); return r ? r.version : null; },
      binaryUrl(path) { return imgUrls.get(path) || ''; },
      async verifyPin(path, hash, content) {
        if (content && content.pinHash !== undefined) return content.pinHash === hash;
        try { return (await this.read(path)).content.pinHash === hash; } catch (e) { return false; }
      },
      async dump() { return (await all()) || []; },
      async restore(rec) { await put(rec); if (rec.b64) imgUrls.set(rec.path, dataUrl(rec)); }
    };
  })();

  // ── group backend: the group's own Supabase project ─────────────────
  const supa = cfg.mode !== 'supabase' ? null : (() => {
    const base = cfg.url, key = cfg.key;
    const H = extra => Object.assign(keyHeaders(key), extra || {});
    async function fail(res, what) {
      let msg = '';
      try { const j = await res.json(); msg = j.message || j.error || j.msg || ''; } catch (e) {}
      if (res.status === 404 && /PGRST202|function|relation|schema cache/i.test(msg)) msg = 'the group database is not set up yet - run supabase/schema.sql';
      return err(res.status, msg ? `${what}: ${msg}` : what);
    }
    async function rpc(fn, args, what) {
      const res = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', cache: 'no-store', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify(args) });
      if (!res.ok) throw await fail(res, what || fn);
      return res.json();
    }
    const enc = s => encodeURIComponent(s);
    const objUrl = path => `${base}/storage/v1/object/public/${BUCKET}/${path.split('/').map(enc).join('/')}`;
    return {
      ready: Promise.resolve(),
      async read(path) {
        const res = await fetch(`${base}/rest/v1/sheet_files?path=eq.${enc(path)}&select=content,version`, { cache: 'no-store', headers: H() });
        if (!res.ok) throw await fail(res, `Could not read ${path}`);
        const rows = await res.json();
        if (!rows.length || rows[0].content == null) throw err(404, `Not found: ${path}`);
        return { content: rows[0].content, sha: rows[0].version };
      },
      async write(path, json, expected) {
        const r = await rpc('sheet_write', { p_path: path, p_content: json, p_expected: expected || null, p_pins: pinList() }, `Could not save ${path}`);
        if (!r || r.error || !r.version) throw err((r && r.error) || 500, (r && r.message) || `Could not save ${path}`);
        return { content: { sha: r.version, path } };
      },
      async remove(path, expected) {
        const r = await rpc('sheet_delete', { p_path: path, p_expected: expected || null, p_pins: pinList() }, `Could not delete ${path}`);
        if (!r || r.error) throw err((r && r.error) || 500, (r && r.message) || `Could not delete ${path}`);
        return {};
      },
      async list(prefix) {
        const res = await fetch(`${base}/rest/v1/sheet_files?select=path,version&path=like.${enc(prefix)}*`, { cache: 'no-store', headers: H() });
        if (!res.ok) throw await fail(res, 'Could not list files');
        return (await res.json()).filter(r => !r.path.slice(prefix.length).includes('/'))
          .map(r => ({ name: r.path.slice(prefix.length), path: r.path, sha: r.version }));
      },
      async putBinary(path, b64, mime) {
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const res = await fetch(`${base}/storage/v1/object/${BUCKET}/${path.split('/').map(enc).join('/')}`, {
          method: 'POST', headers: H({ 'Content-Type': mime || 'image/webp', 'x-upsert': 'true', 'cache-control': 'max-age=60' }), body: bytes
        });
        if (!res.ok) throw await fail(res, `Could not upload ${path}`);
        const version = 'v' + Date.now();
        return { content: { sha: version, path, download_url: objUrl(path) + '?v=' + version } };
      },
      async binaryVersion() { return null; },   // unknown: uploads always go through
      binaryUrl: objUrl,
      async verifyPin(path, hash) {
        return !!(await rpc('sheet_check_pin', { p_path: path, p_hash: hash }, 'Could not check the PIN'));
      },
      async dump() {
        const res = await fetch(`${base}/rest/v1/sheet_files?select=path,content,version`, { cache: 'no-store', headers: H() });
        if (!res.ok) throw await fail(res, 'Could not read the group');
        return (await res.json()).map(r => ({ path: r.path, json: r.content, version: r.version }));
      },
      async restore(rec) {
        if (rec.b64) return this.putBinary(rec.path, rec.b64, rec.mime);
        let expected = null;
        try { expected = (await this.read(rec.path)).sha; } catch (e) { if (e.status !== 404) throw e; }
        return this.write(rec.path, rec.json, expected);
      },
      async ping() {
        const res = await fetch(`${base}/rest/v1/rpc/sheet_info`, { method: 'POST', cache: 'no-store', headers: H({ 'Content-Type': 'application/json' }), body: '{}' });
        if (!res.ok) throw await fail(res, 'Could not reach the group');
        return res.json();
      }
    };
  })();

  const B = supa || local;

  // ── the interface the sheet uses ─────────────────────────────────────
  const api = {
    mode: cfg.mode,
    groupName: cfg.name || '',
    joinedNow: !!_joined,
    supabaseUrl: supa ? cfg.url : '',
    supabaseKey: supa ? cfg.key : '',
    keyHeaders: () => supa ? keyHeaders(cfg.key) : {},
    dir: DIR,
    ready: B.ready,

    // character and shared files under chars/
    async getFile(filename) {
      const r = await B.read(pathOf(filename));
      // character files: names never carry markup (see stripNameMarkup)
      if (!String(filename).startsWith('_') && typeof _sanitiseCharNames === 'function') _sanitiseCharNames(r.content);
      return r;
    },
    async putFile(filename, json, sha) {
      const res = await B.write(pathOf(filename), json, sha);
      if (json && json.pinHash) rememberPin(json.pinHash, filename === '_dm.json' ? 'dm' : pathOf(filename));
      return res;
    },
    // for looking only, and lists: with a browser's own database there is nothing to save by keeping copies
    read(filename) { return this.getFile(filename); },
    async index() { return new Map((await this.listFiles()).map(f => [f.name, f.sha])); },
    freshen() {},
    deleteFile(filename, sha) { return B.remove(pathOf(filename), sha); },
    async listFiles() { return (await B.list(DIR + '/')).filter(f => f.name.endsWith('.json')); },

    // any path (spells/spells.json ...)
    readPath(path) { return B.read(path); },
    writePath(path, json, sha) { return B.write(path, json, sha); },

    // pictures and other binary files
    putBinaryFile(path, base64Content, sha, _branch, mime) { return B.putBinary(path, base64Content, mime); },
    getFileShaAtPath(path) { return B.binaryVersion(path).catch(() => null); },
    fileUrl(path) { return B.binaryUrl(path); },

    // PINs: checked by the backend (in group mode, on the server)
    async verifyPin(filename, hash, content) {
      const ok = await B.verifyPin(pathOf(filename), hash, content);
      if (ok) rememberPin(hash, filename === '_dm.json' ? 'dm' : pathOf(filename));
      return ok;
    },
    rememberPin(hash, filename) { rememberPin(hash, filename === '_dm.json' ? 'dm' : filename ? pathOf(filename) : null); },
    // DM tools are opt-in, per group, per browser
    get dmEnabled() { return !!supa && safeLS.get('charsheet.dm:' + cfg.url) === '1'; },
    setDmEnabled(on) { if (supa) { if (on) safeLS.set('charsheet.dm:' + cfg.url, '1'); else safeLS.del('charsheet.dm:' + cfg.url); } },
    pinFor(filename) { return pins[filename === '_dm.json' ? 'dm' : pathOf(filename)] || null; },

    // settings
    useLocal() { safeLS.set(CFG_KEY, JSON.stringify({ mode: 'local' })); },
    useGroup(url, key, name) {
      const c = validCfg({ mode: 'supabase', url, key, name });
      if (!c || c.mode !== 'supabase') throw new Error('That does not look like a Supabase project URL and anon key.');
      safeLS.set(CFG_KEY, JSON.stringify(c));
      return c;
    },
    inviteLink(c) {
      c = c || cfg;
      if (c.mode !== 'supabase') return '';
      const payload = b64url.enc(JSON.stringify({ mode: 'supabase', url: c.url, key: c.key, name: c.name || '' }));
      return location.href.split('#')[0].split('?')[0] + '#join=' + payload;
    },
    async testGroup(url, key) {
      const res = await fetch(`${cleanUrl(url)}/rest/v1/rpc/sheet_info`, { method: 'POST', cache: 'no-store', headers: Object.assign(keyHeaders(String(key).trim()), { 'Content-Type': 'application/json' }), body: '{}' });
      if (res.status === 404) throw new Error('Connected, but the database is not set up yet: run supabase/schema.sql in the SQL Editor.');
      if (!res.ok) throw new Error(`The project refused the connection (${res.status}). Check the URL and the anon key.`);
      return res.json();
    },

    // backups: every file, as one .json file
    async backup() {
      const files = await B.dump();
      return { format: 'charsheet-backup', version: 1, at: new Date().toISOString(), files };
    },
    async restore(data, onProgress) {
      if (!data || data.format !== 'charsheet-backup' || !Array.isArray(data.files)) throw new Error('This is not a character sheet backup file.');
      // the DM file first, so its PIN is in place before anything that needs it
      const files = data.files.slice().sort((a, b) => (b.path === 'chars/_dm.json') - (a.path === 'chars/_dm.json'));
      let ok = 0, failed = [];
      for (const rec of files) {
        try {
          if (rec.json && rec.json.pinHash) rememberPin(rec.json.pinHash);   // added alongside the PINs already entered, never replacing them
          await B.restore(rec); ok++;
        } catch (e) { failed.push(`${rec.path}: ${e.message}`); }
        if (onProgress) onProgress(ok + failed.length, files.length);
      }
      return { ok, failed };
    }
  };
  return api;
})();
window.Store = Store;
// only a group needs the live-update library
if (Store.mode === 'supabase') { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js'; document.head.appendChild(s); }

// ── Storage settings window (opened from the login screen) ─────────────
function storeDescribe() {
  return Store.mode === 'supabase'
    ? `Group: ${Store.groupName || Store.supabaseUrl.replace(/^https:\/\//, '')}`
    : 'This browser only';
}
function openStorageSettings() {
  const m = document.getElementById('storage-modal');
  if (!m) return;
  const isGroup = Store.mode === 'supabase';
  document.getElementById('st-current').textContent = storeDescribe();
  document.getElementById('st-invite-row').style.display = isGroup ? '' : 'none';
  document.getElementById('st-invite').value = isGroup ? Store.inviteLink() : '';
  document.getElementById('st-local-btn').style.display = isGroup ? '' : 'none';
  document.getElementById('st-dm-row').style.display = isGroup ? 'block' : 'none';
  document.getElementById('st-dm').checked = Store.dmEnabled;
  document.getElementById('st-status').textContent = '';
  openModal('storage-modal');
}
async function storageConnectGroup() {
  const url = document.getElementById('st-url').value, key = document.getElementById('st-key').value;
  const name = document.getElementById('st-name').value;
  const st = document.getElementById('st-status');
  st.style.color = 'var(--text2)'; st.textContent = 'Checking the connection…';
  try {
    await Store.testGroup(url, key);
    const c = Store.useGroup(url, key, name);
    if (document.getElementById('st-dm-new')?.checked) safeSetDm(c.url);
    st.style.color = 'var(--green)';
    st.textContent = 'Connected. Reloading…';
    document.getElementById('st-invite').value = Store.inviteLink(c);
    setTimeout(() => location.reload(), 600);
  } catch (e) {
    st.style.color = 'var(--red)'; st.textContent = e.message;
  }
}
function safeSetDm(url) { try { localStorage.setItem('charsheet.dm:' + url, '1'); } catch (e) {} }
function storageSetDm(on) {
  Store.setDmEnabled(on);
  applyDMVisibility();
  toast(on ? 'DM panel turned on for this group' : 'DM panel hidden', 'ok');
}
// The DM panel only exists for a connected group whose DM turned it on in Storage.
function applyDMVisibility() {
  const on = Store.dmEnabled;
  for (const id of ['login-dm-link', 'login-party-link', 'topbar-party-btn']) {
    const el = document.getElementById(id);
    if (el) el.style.display = on ? '' : 'none';
  }
  if (!on) {
    const b = document.getElementById('dm-topbar-btn'); if (b) b.style.display = 'none';
    const v = document.getElementById('view-as-player-btn'); if (v) v.style.display = 'none';
  }
}
function storageUseLocal() {
  if (!confirm('Switch this browser back to local storage? The group keeps its characters; this browser just stops using them.')) return;
  Store.useLocal(); location.reload();
}
function storageCopyInvite() {
  const i = document.getElementById('st-invite');
  i.select();
  (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(
    () => toast('Invite link copied', 'ok'),
    () => { try { document.execCommand('copy'); toast('Invite link copied', 'ok'); } catch (e) {} });
}
async function storageDownloadBackup() {
  const st = document.getElementById('st-status');
  try {
    st.style.color = 'var(--text2)'; st.textContent = 'Preparing backup…';
    const data = await Store.backup();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `character-sheet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    st.style.color = 'var(--green)'; st.textContent = `Backup saved (${data.files.length} files).`;
  } catch (e) { st.style.color = 'var(--red)'; st.textContent = 'Backup failed: ' + e.message; }
}
async function storageRestoreBackup(file) {
  const st = document.getElementById('st-status');
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!confirm(`Restore ${data.files ? data.files.length : 0} files into ${storeDescribe().toLowerCase()}? Files with the same name are replaced.`)) return;
    const r = await Store.restore(data, (n, of) => { st.style.color = 'var(--text2)'; st.textContent = `Restoring ${n} of ${of}…`; });
    st.style.color = r.failed.length ? 'var(--red)' : 'var(--green)';
    st.textContent = `Restored ${r.ok} files.` + (r.failed.length ? ` ${r.failed.length} failed - in group mode, unlock the DM panel first, then restore again. First failure: ${r.failed[0]}` : ' Reloading…');
    if (!r.failed.length) setTimeout(() => location.reload(), 900);
  } catch (e) { st.style.color = 'var(--red)'; st.textContent = 'Restore failed: ' + e.message; }
}
Object.assign(window, { storageSetDm, applyDMVisibility, openStorageSettings, storageConnectGroup, storageUseLocal, storageCopyInvite, storageDownloadBackup, storageRestoreBackup });
document.addEventListener('DOMContentLoaded', () => {
  const el = document.getElementById('storage-chip');
  if (el) el.textContent = storeDescribe();
  applyDMVisibility();
  if (Store.joinedNow && typeof toast === 'function') setTimeout(() => toast(`Joined ${Store.groupName || 'the group'}`, 'ok'), 400);
});
