// ═══════════════════════════════════════════════════════════════════════
// SPELL LIST FILE - the group's shared spell catalog lives in
// spells/spells.json in the Store, so custom spells made by one character
// can be picked by every character. Shape: { "format": 1, "spells": [ ...entries ] },
// each entry exactly as in SRD_SPELL_LIST. On load the file is fetched and
// its entries replace SRD_SPELL_LIST's contents in place (the array object
// stays the same, so every lookup keeps working). The list compiled into
// this page stays as the fallback for when the file can't be read; if the
// file is changed, the compiled list goes stale but nothing breaks.
// Spell keys must never change: character saves and the "spell:<key>" DM
// text overrides refer to them.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const SPELL_FILE = 'spells/spells.json';
  window._spellListSource = 'compiled';

  function validSpells(json) {
    const list = json && Array.isArray(json.spells) ? json.spells : null;
    if (!list || !list.length) return null;
    const keys = new Set();
    for (const sp of list) {
      if (!sp || typeof sp.key !== 'string' || !sp.key || typeof sp.name !== 'string' || !sp.name) return null;
      if (typeof sp.level !== 'number' || sp.level < 0 || sp.level > 9) return null;
      if (keys.has(sp.key)) return null;
      keys.add(sp.key);
    }
    return list;
  }

  async function fetchSpellFile() {
    return (await Store.readPath(SPELL_FILE)).content;
  }

  // spells built into this page (not custom spells) that the file doesn't have yet
  const _builtIn = SRD_SPELL_LIST.filter(sp => !sp._custom && !sp.isCustom).map(sp => sp);
  function applySpells(list) {
    window._sharedSpellKeys = new Set(list.map(sp => sp.key));
    // Aetherial Expanse spells are in the file for the Obsidian notes; the sheet has its own copies, shown only in an AE campaign (step 82)
    list = list.filter(sp => sp.source !== 'AE');
    // the file has some spells whose tables and lists lost their line breaks; where the words are the same, the page's own laid-out text is used
    { const own = new Map(_builtIn.map(sp => [sp.key, sp.descFull || ''])), bare = t => t.replace(/\[\/?TABLE:?|[^\p{L}\p{N}]/gu, '').toLowerCase().split('').sort().join('');
      list = list.map(sp => { const mine = own.get(sp.key), t = sp.descFull || ''; return mine && t && mine !== t && /\n\s*•|\[TABLE:|\n\|/.test(mine) && bare(mine) === bare(t) ? { ...sp, descFull: mine } : sp; }); }
    const extra = _builtIn.filter(sp => !window._sharedSpellKeys.has(sp.key));
    window._builtInOnlySpells = extra.map(sp => sp.key);
    if (extra.length) console.info('[spell list] built into the sheet but not in ' + SPELL_FILE + ': ' + extra.map(sp => sp.name).join(', '));
    list = list.concat(extra);
    SRD_SPELL_LIST.splice(0, SRD_SPELL_LIST.length, ...list);
    try { _spellDatalistPopulated = false; } catch (e) { /* not defined in this build */ }
    if (typeof injectCustomSpellsIntoCatalog === 'function') injectCustomSpellsIntoCatalog();
    if (typeof currentChar !== 'undefined' && currentChar) {
      for (const fn of ['renderKnownSpells', 'renderSpellBrowser']) {
        try { if (typeof window[fn] === 'function') window[fn](); } catch (e) { console.warn('[spell list] redraw', fn, e); }
      }
    }
  }

  window.spellListReady = (async () => {
    try {
      const list = validSpells(await fetchSpellFile());
      if (!list) throw new Error('the file has no valid spell list');
      applySpells(list);
      window._spellListSource = 'file';
      console.info(`[spell list] ${list.length} spells from ${SPELL_FILE}`);
    } catch (e) {
      console.warn(`[spell list] using the list built into the page (${e.message})`);
    }
    return window._spellListSource;
  })();

  // A character's own custom spells are merged in after the file has replaced
  // the list, so entering the app before the fetch finishes loses nothing.
  const _enterApp = window.enterApp;
  if (typeof _enterApp === 'function') {
    window.enterApp = function () {
      const r = _enterApp.apply(this, arguments);
      window.spellListReady.then(() => { if (typeof injectCustomSpellsIntoCatalog === 'function') injectCustomSpellsIntoCatalog(); });
      return r;
    };
  }
})();
