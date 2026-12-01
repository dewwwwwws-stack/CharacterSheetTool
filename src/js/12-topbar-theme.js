
// ═══════════════════════════════════════════════════════════════════════
// TOPBAR THEME + DM PANEL THEME
// 1. The top bar follows the active theme (it used to be fixed dark/purple).
// 2. The DM panel has its own theme, kept on this device (localStorage
//    'dm_panel_theme'). It never takes on, or writes to, a character's theme.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const st = document.createElement('style');
  st.textContent = `
html #topbar { background: var(--bg2); border-bottom: 1px solid var(--border); }
html .topbar-title { color: var(--accent); }
html .topbar-sep { background: var(--border2, var(--border)); }
html #char-summary { color: var(--text2); }
html #char-summary strong { color: var(--text); }
html #char-summary .sum-sep { color: var(--text3); }
html #topbar .tbtn { color: var(--text2); border-color: var(--border2, var(--border)); }
html #topbar .tbtn:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-bg); }
html #sync-status.syncing { color: var(--text3); }
html #sync-status.ok { color: var(--accent); background: var(--accent-bg); }
html #sync-status.error { color: var(--red); }
`;
  document.head.appendChild(st);

  const KEY = 'dm_panel_theme';
  const origFull = window.applyThemeFull, origCustom = window.applyCustomTheme;
  if (typeof origFull !== 'function') return;
  let loading = 0, inDm = false, priorAttr = null;
  const onDm = () => !!document.getElementById('page-dm')?.classList.contains('active');
  const getDm = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const setDm = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  // apply a theme to the page only - the open character is left untouched and unsaved
  function applyRaw(pref) {
    const c = currentChar; currentChar = null;
    try { if (pref && pref.seeds && typeof origCustom === 'function') origCustom(pref.seeds); else origFull((pref && pref.key) || 'default-dark'); }
    catch (e) {} finally { currentChar = c; }
  }
  function applyCharTheme() {
    const c = currentChar;
    if (c && c.themePreference === 'custom' && c.customThemeSeeds) applyRaw({ seeds: c.customThemeSeeds });
    else if (c && c.themePreference) applyRaw({ key: c.themePreference });
    else if (c) applyRaw({ key: 'default-dark' });
    else if (priorAttr) { try { clearCustomThemeInlineOverrides(); } catch (e) {} document.documentElement.setAttribute('data-theme', priorAttr); }
  }
  function sync() {
    const now = onDm();
    if (now) { if (!inDm) priorAttr = document.documentElement.getAttribute('data-theme'); inDm = true; applyRaw(getDm()); }
    else if (inDm) { inDm = false; applyCharTheme(); }
  }
  window._dmThemeSync = sync;

  applyThemeFull = window.applyThemeFull = function (key) {
    if (onDm()) { if (!loading) { setDm({ key }); applyRaw({ key }); } return; }
    return origFull.apply(this, arguments);
  };
  if (typeof origCustom === 'function') applyCustomTheme = window.applyCustomTheme = function (seeds) {
    if (onDm()) { if (!loading) { setDm({ seeds }); applyRaw({ seeds }); } return; }
    return origCustom.apply(this, arguments);
  };
  const wrap = (name, pre) => {
    const o = window[name]; if (typeof o !== 'function') return;
    const w = function () { if (pre) loading++; try { return o.apply(this, arguments); } finally { if (pre) loading--; sync(); } };
    window[name] = w; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  wrap('enterApp', true);
  wrap('switchPage'); wrap('exitDMPanel'); wrap('exitPartyOverview');
})();
