# Content audit: before going public

The bundled **data files** (`src/data/`) are reduced to SRD 5.2. Game content is also **written directly into the scripts**, and that still needs the same pass. **Don't make the repository public until this list is done.**

## Done

- `src/data/`: spells (339), classes (12) and their SRD subclass, species (9), backgrounds (4), feats (18), rules glossary (Player's Handbook / SRD entries plus the sheet's own house rules), adventuring gear (121), magic items (256, with SRD text, including +1/+2/+3 weapons, armour, shields and ammunition). Third-party magic items and the "evolving items" data are emptied.
- Species text and mechanics (`09-species-text…`, `24-species-engine…`): the 9 SRD species only.
- Removed: World of Warcraft homebrew (species, spells, feats, items, Pact of the Legion), Create Magen, the 5etools sync/bestiary/library, Atlas VTT, the world calendar and map, and pictures hotlinked from third-party image repositories.

- House rules removed: Hunter's Mark is the SRD spell again, crits roll the dice twice, natural 1s/20s count only on attacks, background increases go to the background's own abilities.

## Still to check (largest first)

Each item is either reduced to SRD entries, rewritten in our own words, or removed. The engine code around them can stay.

| Where | What | Likely action |
|---|---|---|
| `33-summon-creatures…` `SUMMON_CREATURES` (144 KB) | stat blocks for summons and familiars | keep SRD creatures only |
| `01` `PHB_FEATS_FULL` (110 KB) | full feat texts, all books | keep the 18 SRD feats |
| `01` `COMPANION_DEFS` (62 KB) | companion stat blocks (incl. non-SRD subclasses) | keep SRD creatures only |
| `01` `PHB_WEAPONS` (3 blocks, ~85 KB) | weapons, incl. third-party imports | keep SRD weapons |
| `01` `PHB_CLASS_CHOICES` (37 KB) | class option texts | check per class |
| `27-feat-engine…` `FEAT_ENGINE` (33 KB) | feat mechanics keyed by feat | trim to SRD feats |
| `01` `SUMMON_SPELL_DEFS` (33 KB) | summon spells (some non-SRD) | keep SRD spells |
| `01` `PHB_INVOCATIONS` (31 KB) | Eldritch Invocations, incl. WoW/homebrew entries | keep SRD invocations |
| `56-vault…` `VAULT_SRC_MAP` / `VAULT_SRC_META` (48 KB) | which book each entry came from | replace with SRD 5.2 + Homebrew |
| `01` `VALUABLES_CATALOG` (3 blocks, ~52 KB) | gems/art objects, incl. setting-specific | keep SRD treasure |
| `01` `CONTAMINATION_MUTATIONS` (25 KB) | third-party/homebrew rules | remove |
| `01` `WILD_SHAPE_BEASTS` (22 KB) | beast stat blocks | keep SRD beasts |
| `01` `MOUNTS_VEHICLES_CATALOG` (3 blocks, ~30 KB) | incl. WoW mounts and setting vehicles | keep SRD mounts/vehicles |
| `01` `PHB_MANEUVERS`, `ARCANE_SHOT_DESCS`, `DISCIPLINE_DESCS`, runes | options of non-SRD subclasses | remove |
| `01` `PHB_SUBCLASS_RESOURCES`, `SUBCLASS_INLINE_TABLES`, `PACT_CHAIN_COMPANIONS`, `RACIAL_RESOURCES`, `RACIAL_BONUS_SPELLS`, `SPELL_FEATS` | mechanics for non-SRD subclasses/species/feats | trim |
| `30-spell-upcasting…`, `31-spell-effects…` | per-spell mechanics keyed by spell | trim to SRD spells |
| `04-simulacrum…`, `05-wish…` | rules text for two SRD spells | check wording |
| everywhere | subclass-specific engine code for removed subclasses | can stay (dormant), or remove for size |

The **Vault > Sources** page in the DM panel shows the remaining non-SRD content live: anything not tagged "SRD 5.2" there still comes from one of these lists.

## Other checks before release

- Choose the code licence (MIT is a placeholder in `LICENSE`).
- Self-host the Jost font instead of loading it from Google Fonts (privacy; GDPR).
- Optionally bundle supabase-js and JSZip instead of loading them from CDNs.
- Tidy comments that still describe the old GitHub/Obsidian setup (they don't affect behaviour).
- Add the three Crystal Ball variants (the last SRD magic items without an entry).
