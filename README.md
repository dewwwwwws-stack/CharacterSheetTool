# Character Sheet

A full-featured character sheet for fifth-edition tabletop RPGs (2024 rules), in one HTML file. Open it in a browser and play: no install, no account, no server.

- Guided character creation, levelling, multiclassing, spells, feats, inventory, rests and conditions
- Live play tools: Quick Play page, dice roller, summons, Wild Shape, companions
- A DM panel: party overview with live HP, rests for everyone, item and feat editing, a library (the Vault)
- Themes, phone layout, PDF export

## Two ways to play

**On your own:** open `dist/CharacterSheet.html`. Characters are saved in your browser. Use **Storage > Download backup** to keep a copy.

**With a group:** the DM connects the sheet to the group's own free Supabase project once, then sends players an invite link. Everyone shares the same characters, with live updates, and PINs are checked on the server. See **[docs/self-hosting.md](docs/self-hosting.md)**. It takes about five minutes and needs no server.

## Content and licence

The sheet ships with the openly licensed rules content only: the **System Reference Document 5.2**. That means 12 classes with one subclass each, 9 species, 4 backgrounds, 339 spells, the SRD feats and 256 SRD magic items. The sheet follows the SRD rules, with no house rules. See [NOTICE.md](NOTICE.md) for the attribution.

Content from other books is not included. Groups can add their own content in the DM panel (custom items, feats, spells and languages).

The code is released under the MIT licence ([LICENSE](LICENSE)). This project is unofficial and is not affiliated with or endorsed by Wizards of the Coast.

## Working on the code

The page is built from the files in `src/`:

```
src/index.template.html   the page, with {{INCLUDE ...}} markers
src/js/                   scripts, loaded in order (00-store.js is the storage layer)
src/css/                  stylesheets
src/data/                 bundled game data (SRD 5.2)
supabase/schema.sql       the group database: tables, PIN checks, storage bucket
tools/build.py            bundles everything into dist/CharacterSheet.html
```

```
python3 tools/build.py
```

Then open `dist/CharacterSheet.html`. No other build tools are needed.

### Storage

All reads and writes go through `Store` (`src/js/00-store.js`), which has two backends:

- **local:** IndexedDB in the browser
- **supabase:** the group's project. Reads use the REST API; every write calls `sheet_write`, which checks the PIN and the file version on the server.

Files are addressed by path, e.g. `chars/<id>.json`, `chars/_dm.json`, `spells/spells.json`, `tokens/<id>.webp`.

## What's automated

See [docs/automation.md](docs/automation.md). `node tests/srd-probe.js dist/CharacterSheet.html` checks the sheet's numbers against the SRD rules.

## Status

This is the first public-edition cut. See [CONTENT-AUDIT.md](CONTENT-AUDIT.md) for what still has to be checked before a public release.
