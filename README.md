# Character Sheet

A character sheet for fifth-edition tabletop RPGs (2024 rules) that runs in your browser. No install, no account, no server.

**Open it: https://dewwwwwws-stack.github.io/CharacterSheetTool/**

- Guided character creation, a level planner, multiclassing, spells, feats, inventory, rests and conditions
- Dice you can throw on the sheet, with attacks, saves and damage worked out for you
- Wild Shape, Polymorph and Shapechange, familiars, companions, summons and a horde tracker
- A library of every spell, item, class, species, background and creature in the SRD
- Themes, a phone layout and PDF export

## 5e or 5.5e

Each character follows one edition, chosen in Quick Start or later under **5e / 5.5e rules** in the sheet's menu.

- **5.5e** uses the 2024 rules (SRD 5.2.1).
- **5e** uses the 2014 rules (SRD 5.1): its own classes, one subclass each, races with ability score increases, 319 spells, items, 334 creatures, conditions, exhaustion, rests, and starting equipment.

## Your characters stay with you

Characters are saved in the browser you made them in, on that device. Nothing is sent anywhere. Clearing the browser's data deletes them, so use **Back up all** on the first page now and then. To move a character to another device, use **Save as a file** from its menu, then **Open a file** on the other one.

You can also download `dist/CharacterSheet.html` and open it from your own computer.

## What's in it

The game content comes from the openly licensed **System Reference Documents 5.1 and 5.2.1**: 12 classes with one subclass each, 9 species, 4 backgrounds, 339 spells, the SRD feats, 270 magic items and 368 creatures. See [NOTICE.md](NOTICE.md) for the attribution. Content from other books is not included, but you can add your own.

Not there yet:

- Sharing characters with a group.

## Adding content

**Add content**, on the first page and in the sheet's menu, takes files or links in the 5e.tools format (`.json`). Spells, feats, backgrounds, species, classes, subclasses, invocations, maneuvers, Metamagic, items and creatures go into the sheet's own lists. Each book becomes a module you can switch off or remove.

- Files stay in your browser. The sheet doesn't come with any and doesn't upload them.
- The sheet's own SRD entries win: a name it already has is left as it was.
- Numbers it can read (hit dice, spell lists, uses per rest, resistances, item bonuses and charges) work. Other effects are text to read.
- Backgrounds and subclasses from before 2024 are adjusted the way the 2024 rules suggest.

### Modules with their own rules wired in

A `charsheet-module` file holds entries in the sheet's own format together with what they do: uses per rest, choices, spell grants, summons, resistances and so on. A `charsheet-modules` file holds several. They are added the same way.

A module can hold links to pictures of its items and creatures. Only `https` links are used, and a picture loads from its own site when it is shown. This repository holds no pictures or picture links of its own.

A module can also carry small pieces of script. Those only run when the SHA-256 of the whole file is listed in `src/data/approved-modules.json`, which is part of the build. Any other file, or an approved one that was changed, is read as plain data and its script is dropped. The list holds fingerprints only; no module files are in this repository.

Only add content you have the right to use.

The code is released under the MIT licence ([LICENSE](LICENSE)). This project is unofficial and is not affiliated with or endorsed by Wizards of the Coast.

## Working on the code

```
src/index.template.html   the page, with {{INCLUDE ...}} markers
src/js/                   scripts, loaded in order (00-store.js is the storage layer)
src/css/                  stylesheets
src/data/                 bundled SRD data
src/js/88-content-read.js reads content files; 89-content.js keeps them and puts them on the sheet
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
node tests/content.js                              # Add content, with an invented book
node tests/modules.js                              # only approved modules may run script
node tests/crawl.js                                # every class, level and tab
```

Every push to `main` rebuilds the sheet and publishes it to GitHub Pages.

All reads and writes go through `Store` (`src/js/00-store.js`). It keeps files in the browser's IndexedDB. A second backend, for a group's own Supabase project, is still in the code but is not offered on the page for now; [docs/self-hosting.md](docs/self-hosting.md) describes it.

What the sheet works out for you is listed in [docs/automation.md](docs/automation.md).
