
// ═══════════════════════════════════════════════════════════════════════
// PUBLISH CUSTOM SPELLS - a spell made with the Custom Spell button is added
// to the shared spell list (spells/spells.json, see SPELL LIST FILE) as well as to the character, so every character can
// pick it.
// Happens on its own: right after the spell is saved, and again whenever a
// character is opened, for any of its custom spells the list doesn't have
// yet (older custom spells, or a save made while offline).
// - The spell's glyph notation is frozen when it is published, so the
//   glyph never changes afterwards and the vault draws the same one.
// - A key already in the list is never overwritten: the list's copy wins,
//   so the DM can edit a published spell in spells.json.
// - Nothing is published from a Party Overview preview.
// - Writes are retried when another sheet saved the list at the same time.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const PATH = 'spells/spells.json';
  let _queue = Promise.resolve();


  // The list and its version. A group starts without one: the first custom
  // spell creates it. That is safe because the sheet adds every spell built
  // into the page that the file lacks (SPELL LIST FILE, applySpells).
  async function readList() {
    let r;
    try {
      r = await Store.readPath(PATH);
    } catch (e) {
      if (e.status === 404) return { sha: null, json: { format: 1, spells: [] } };
      throw e;
    }
    const json = r.content;
    if (!json || !Array.isArray(json.spells)) throw new Error(`${PATH} has no spell list`);
    return { sha: r.sha, json };
  }

  function entryFor(sp) {
    const e = JSON.parse(JSON.stringify(sp));
    if (!e.notation && typeof SpellGlyph !== 'undefined' && typeof SpellGlyph.generateNotation === 'function') {
      try { e.notation = SpellGlyph.generateNotation(sp) || undefined; } catch (err) { /* left without one; drawn on the fly */ }
    }
    if (!e.source) e.source = 'Custom';
    return e;
  }

  function validEntry(sp) {
    return sp && typeof sp.key === 'string' && sp.key && typeof sp.name === 'string' && sp.name
      && typeof sp.level === 'number' && sp.level >= 0 && sp.level <= 9;
  }

  async function publishNow(spells) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const { sha, json } = await readList();
      const have = new Set(json.spells.map(s => s && s.key));
      const add = spells.filter(sp => validEntry(sp) && !have.has(sp.key)).map(entryFor);
      if (!add.length) { if (window._sharedSpellKeys) spells.forEach(sp => sp && window._sharedSpellKeys.add(sp.key)); return []; }
      json.format = json.format || 1;
      json.spells = json.spells.concat(add);
      try {
        await Store.writePath(PATH, json, sha);
      } catch (e) {
        if (e.status === 409 || e.status === 422) { await new Promise(r => setTimeout(r, 600 + Math.random() * 900)); continue; }
        throw e;
      }
      // The sheet's own copy gets the same frozen notation, so its glyph
      // matches the vault's from now on.
      if (window._sharedSpellKeys) for (const a of add) window._sharedSpellKeys.add(a.key);
      for (const a of add) {
        for (const sp of [...spells, ...SRD_SPELL_LIST]) if (sp && sp.key === a.key && !sp.notation && a.notation) sp.notation = a.notation;
      }
      return add;
    }
    throw new Error('the spell list kept changing while saving');
  }

  // One publish at a time from this page.
  function publish(spells, opts) {
    opts = opts || {};
    const run = _queue.then(async () => {
      if (window._previewMode || !spells || !spells.length) return [];
      try {
        const added = await publishNow(spells);
        if (added.length && opts.notify && typeof toast === 'function') {
          toast(added.length === 1 ? `"${added[0].name}" added to the shared spell list.` : `${added.length} custom spells added to the shared spell list.`, 'ok');
        }
        if (added.length) console.info('[custom spells] published', added.map(s => s.key));
        return added;
      } catch (e) {
        console.warn('[custom spells] could not add to the shared spell list:', e.message);
        if (opts.notify && typeof toast === 'function') toast('Saved to this character. Adding it to the shared spell list failed - it will be tried again next time this character is opened.', 'warn');
        return [];
      }
    });
    _queue = run.catch(() => {});
    return run;
  }
  window.publishCustomSpells = publish;
  let _builtInDone = false;
  window.publishBuiltInSpells = function () {
    if (_builtInDone || window._previewMode || !isDM || window._spellListSource !== 'file' || !Array.isArray(window._builtInOnlySpells)) return Promise.resolve([]);
    const want = new Set(window._builtInOnlySpells), shared = window._sharedSpellKeys || new Set();
    const missing = SRD_SPELL_LIST.filter(sp => sp && want.has(sp.key) && !shared.has(sp.key) && !sp._5e);
    _builtInDone = true;
    if (!missing.length) return Promise.resolve([]);
    return publish(missing).then(added => { if (added.length && typeof toast === 'function') toast(`${added.length} spell${added.length === 1 ? '' : 's'} built into the sheet added to the shared spell list (for the Obsidian spell notes).`, 'ok'); return added; });
  };

  const _saveCustomSpell = window.saveCustomSpell;
  if (typeof _saveCustomSpell === 'function') {
    window.saveCustomSpell = function () {
      const before = (currentChar && currentChar.customSpells || []).length;
      const r = _saveCustomSpell.apply(this, arguments);
      const list = (currentChar && currentChar.customSpells) || [];
      if (list.length > before) publish(list.slice(before), { notify: true });
      return r;
    };
  }

  const _enterApp = window.enterApp;
  if (typeof _enterApp === 'function') {
    window.enterApp = function () {
      const r = _enterApp.apply(this, arguments);
      const char = currentChar;
      const ready = window.spellListReady || Promise.resolve();
      ready.then(() => {
        if (!char || char !== currentChar || window._previewMode) return;
        // Only the ones the list (as loaded) doesn't have, so opening a
        // character costs nothing once its spells are published.
        const known = window._sharedSpellKeys;
        const missing = (char.customSpells || []).filter(sp => !(known && known.has(sp.key)));
        if (missing.length) publish(missing);
      });
      return r;
    };
  }
})();
