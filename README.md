# Character Sheet

A character sheet for fifth-edition tabletop RPGs (2024 rules) that runs in your browser. No install, no account, no server.

**Open it: https://dewwwwwws-stack.github.io/CharacterSheetTool/**

- Guided character creation, a level planner, multiclassing, spells, feats, inventory, rests and conditions
- Dice you can throw on the sheet, with attacks, saves and damage worked out for you
- Wild Shape, Polymorph and Shapechange, familiars, companions, summons and a horde tracker
- A library of every spell, item, class, species, background and creature in the SRD
- Themes, a phone layout and PDF export

## Your characters stay with you

Characters are saved in the browser you made them in, on that device. Nothing is sent anywhere. Clearing the browser's data deletes them, so use **Back up all** on the first page now and then. To move a character to another device, use **Save as a file** from its menu, then **Open a file** on the other one.

You can also download `dist/CharacterSheet.html` and open it from your own computer.

## What's in it

The game content comes from the openly licensed **System Reference Documents 5.1 and 5.2**: 12 classes with one subclass each, 9 species, 4 backgrounds, 339 spells, the SRD feats, 256 magic items and 378 creatures. See [NOTICE.md](NOTICE.md) for the attribution. Content from other books is not included.

Not there yet:

- The 2014 rules (SRD 5.1) as a ruleset of their own. Characters use the 2024 rules; only creatures that SRD 5.2 dropped come from 5.1.
- Adding your own content from a file.
- Sharing characters with a group.

The code is released under the MIT licence ([LICENSE](LICENSE)). This project is unofficial and is not affiliated with or endorsed by Wizards of the Coast.

## Working on the code

```
src/index.template.html   the page, with {{INCLUDE ...}} markers
src/js/                   scripts, loaded in order (00-store.js is the storage layer)
src/css/                  stylesheets
src/data/                 bundled SRD data
tools/build.py            bundles everything into dist/CharacterSheet.html
tools/check.py            stops a build that contains a key or a blocked name
tools/lint.js             finds names that are used but never defined (needs acorn, acorn-walk)
tools/creatures.py        makes the creature list from 5e-bits/5e-database
tests/                    browser tests (need Playwright)
```

```
python3 tools/build.py && python3 tools/check.py
node tests/srd-probe.js dist/CharacterSheet.html   # numbers against the SRD rules
node tests/play.js                                 # a new player's first session
node tests/quickstart.js                           # Quick Start with taps, at phone size
node tests/crawl.js                                # every class, level and tab
```

Every push to `main` rebuilds the sheet and publishes it to GitHub Pages.

All reads and writes go through `Store` (`src/js/00-store.js`). It keeps files in the browser's IndexedDB. A second backend, for a group's own Supabase project, is still in the code but is not offered on the page for now; [docs/self-hosting.md](docs/self-hosting.md) describes it.

What the sheet works out for you is listed in [docs/automation.md](docs/automation.md).
