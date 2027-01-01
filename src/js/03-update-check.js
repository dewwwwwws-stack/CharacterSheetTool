// ═══════════════════════════════════════════════════════════════════════
// UPDATE CHECK - keeps players on the latest deployed version.
// document.lastModified is the Last-Modified of the copy actually running
// tab that has simply been open since before the last commit).
//   - On opening: if the server has a newer copy, refresh the browser cache
//     and reload straight away (nothing has been typed yet).
//   - Later (tab refocused, page restored, every 10 min): offer it in a
//     banner with a Reload button, which saves any pending changes first.
//     At most once a day on a device, and never twice for one version: the
//     next opening picks it up anyway, so nobody is asked again and again.
// Only runs over http(s) - local/Obsidian copies are left alone.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  const PAGE_URL = location.href.split('#')[0];
  const RUNNING = Date.parse(document.lastModified) || 0;
  const GUARD_KEY = 'cs-update-reloaded-for';
  const ASKED_KEY = 'cs-update-asked', DAY = 24 * 60 * 60 * 1000;
  // Servers that hold one publish can stamp it a little apart; that is not a newer version.
  const SLACK = 2 * 60 * 1000;
  let bannerShown = false, checking = false;

  const reloadedFor = () => { try { return +sessionStorage.getItem(GUARD_KEY) || 0; } catch (e) { return 0; } };
  function mayAsk(stamp) {
    let a = null;
    for (const s of ['localStorage', 'sessionStorage']) { try { const v = JSON.parse(window[s].getItem(ASKED_KEY)); if (v && (!a || v.at > a.at)) a = v; } catch (e) {} }
    return !a || (Date.now() - a.at > DAY && stamp > a.stamp + SLACK);
  }
  function noteAsked(stamp) {
    const v = JSON.stringify({ at: Date.now(), stamp });
    try { localStorage.setItem(ASKED_KEY, v); } catch (e) { try { sessionStorage.setItem(ASKED_KEY, v); } catch (e2) {} }
  }

  async function latestModified() {
    const r = await fetch(PAGE_URL, { method: 'HEAD', cache: 'no-store' });
    if (!r.ok) return 0;
    return Date.parse(r.headers.get('Last-Modified') || '') || 0;
  }

  // Pull the new copy into the browser cache, then reload onto it.
  async function reloadToLatest(stamp) {
    try { sessionStorage.setItem(GUARD_KEY, String(stamp || Date.now())); } catch (e) {}
    try { await fetch(PAGE_URL, { cache: 'reload' }); } catch (e) {}
    location.reload();
  }

  async function saveThenReload(stamp) {
    const btn = document.getElementById('update-banner-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
    try {
      if (typeof _debounceSaveTimer !== 'undefined' && _debounceSaveTimer) {
        clearTimeout(_debounceSaveTimer); _debounceSaveTimer = null;
        if (typeof saveChar === 'function' && currentChar) await saveChar();
      }
    } catch (e) { console.warn('[update] save before reload failed', e); }
    if (btn) btn.textContent = 'Reloading...';
    reloadToLatest(stamp);
  }

  function showBanner(stamp) {
    if (bannerShown) return;
    bannerShown = true; noteAsked(stamp);
    const bar = document.createElement('div');
    bar.id = 'update-banner';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:12px;' +
      'padding:10px 14px;background:var(--bg2,#1d1a26);color:var(--text,#ddd);border:1px solid var(--accent,#a875e8);border-radius:8px;' +
      'box-shadow:0 6px 24px rgba(0,0,0,.45);font-family:var(--font-ui,sans-serif);font-size:max(12px,var(--fmin,0px));max-width:calc(calc(100vw / var(--zoom, 1)) - 32px)';
    bar.innerHTML = '<span>A newer version of the character sheet is available.</span>' +
      '<button id="update-banner-btn" class="tbtn" style="border-color:var(--accent,#a875e8);color:var(--accent,#a875e8);white-space:nowrap">Reload now</button>' +
      '<span title="Dismiss" style="cursor:pointer;color:var(--text3,#888);font-size:max(14px,var(--fmin,0px));padding:0 2px">\u2715</span>';
    bar.querySelector('#update-banner-btn').onclick = () => saveThenReload(stamp);
    bar.lastElementChild.onclick = () => { bar.remove(); };     // and it stays dismissed
    document.body.appendChild(bar);
  }

  async function check(onOpen) {
    if (checking || bannerShown) return;
    checking = true;
    try {
      const latest = await latestModified();
      if (!latest || !RUNNING || latest <= RUNNING + SLACK) return;
      // Already reloaded for this one and still on the old copy: the server is
      // still handing that out, and asking again would not help.
      if (latest <= reloadedFor() + SLACK) return;
      if (onOpen) { if (!currentChar) reloadToLatest(latest); return; }
      if (mayAsk(latest)) showBanner(latest);
    } catch (e) {
      // offline / blocked - nothing to do
    } finally { checking = false; }
  }
  window.checkForSheetUpdate = check;

  // on open (before anyone has logged in or typed anything)
  check(true);
  // tab brought back to the front, or restored from the back/forward cache
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(false); });
  window.addEventListener('pageshow', e => { if (e.persisted) check(false); });
  // long-lived tabs
  setInterval(() => { if (document.visibilityState === 'visible') check(false); }, 10 * 60 * 1000);
})();
