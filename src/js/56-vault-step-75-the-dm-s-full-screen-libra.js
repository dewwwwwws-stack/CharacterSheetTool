
// ═══════════════════════════════════════════════════════════════════
// VAULT (step 75) - the DM's full-screen library. Stage 1: Magic Items + Sources.
// Layout after the user's screenshot (16 Nov): filters down the left, cards grouped by rarity, detail
// panel on the right with "Give to a character". DM only.
// Sources: the DM ticks which books players may browse; saved in _dm_sources.json. Until the DM saves a
// list every book is allowed (nothing changes for players). Things a character already owns are never hidden.
// Redraw cost: filters and counts are worked out once per change over the catalogue (plain loops, no DOM);
// each rarity group draws 8 cards until "Show all" is pressed, then 120 at a time.
// ═══════════════════════════════════════════════════════════════════
const VAULT_SRC_FILE = '_dm_sources.json';
let _vaultSources = null;          // null = no list saved: everything allowed. Else { approved: {SRC: true} }
let _vaultSourcesSHA = null, _vaultSourcesAt = 0;
let _vaultHide = {};               // book -> {kind: true}: parts of an approved book players may NOT use (e.g. WoW classes)
const VAULT_KINDS = [['class', 'Classes'], ['subclass', 'Subclasses'], ['species', 'Species'], ['background', 'Backgrounds'], ['feat', 'Feats'], ['option', 'Class options'], ['spell', 'Spells'], ['item', 'Items'], ['creature', 'Creatures']];
const _VK_LIST = { spells: 'spell', feats: 'feat', subclasses: 'subclass', species: 'species', backgrounds: 'background', gear: 'item', weapons: 'item', armour: 'item', val: 'item', mnt: 'item', classes: 'class' };
function vaultKindOk(book, kind) { const h = _vaultHide[book]; return !h || !kind || !h[kind]; }
const _V_OPT_TYPES = new Set(['invocation', 'class option']);
function _vRowKind(r, tab) {
  if (tab === 'classes') return r.cls ? 'class' : 'subclass';
  if (tab === 'featlib') return _V_OPT_TYPES.has(((r.f && r.f.type) || [])[0]) ? 'option' : 'feat';
  return { spells: 'spell', itemlib: 'item', magic: 'item', species: 'species', bgs: 'background', bestiary: 'creature' }[tab] || null;
}
function _vRowOk(r, tab) { if (!r.f || !r.f.src) return true; const b = r.f.src[0]; if (_vaultSources && _vaultSources.approved && !_vaultSources.approved[b]) return false; return vaultKindOk(b, _vRowKind(r, tab)); }
let _vaultSync = {};               // books the DM ticked "Add to the sheet" (official books are always added; step 77)
function vaultSourceOf(def) { if (!def) return 'Unknown'; if (def.homebrew) return 'Homebrew'; const s = def.source || 'Unknown', P = VAULT_SRC_PARTS[s]; return (P && def.name && P[String(def.name).toLowerCase()]) || s; }
// a list saved before a book was split into its parts (D&D Beyond Drops) approved the whole book: count that as every part
const VAULT_UA_LEGACY = ['XUA25PU', 'XUA25P', 'XUA25ApS', 'XUA25ArS', 'XUA26MS', 'XUA26UO', 'XUA26VO', 'XUA26VO2', 'XUA26VOU'];
function _vSrcPartsCompat(L) {
  if (!L) return L;
  for (const parent of Object.keys(VAULT_SRC_PARTS)) {
    const parts = Object.keys(VAULT_SRC_META).filter(a => (VAULT_SRC_META[a] || [])[2] === parent);
    if (L[parent] && parts.length && !parts.some(a => a in L)) parts.forEach(a => { L[a] = true; });
  }
  // a list saved before Unearthed Arcana was split into its packets had one "UA" tick: count it as every packet the sheet's own UA content now sits in
  if (L.UA) VAULT_UA_LEGACY.forEach(a => { if (!(a in L)) L[a] = true; });
  return L;
}
function vaultSourceOk(def) {
  const b = vaultSourceOf(def); if (!vaultKindOk(b, def && def.school && def.level != null ? 'spell' : 'item')) return false;
  if (!_vaultSources || !_vaultSources.approved) return true;
  return !!_vaultSources.approved[b];
}
async function vaultLoadSources(force) {
  if (!force && Date.now() - _vaultSourcesAt < 5 * 60000) return;
  _vaultSourcesAt = Date.now();
  try {
    const { content, sha } = await Store.getFile(VAULT_SRC_FILE);
    const before = JSON.stringify([_vaultSources, _vaultHide]);
    _vaultSources = content && content.approved ? { approved: content.approved } : null;
    _vaultSourcesSHA = sha; _vaultHide = (content && content.hide) || {};
    if (_vaultSources) _vSrcPartsCompat(_vaultSources.approved);
    { const was = JSON.stringify(_vaultSync); _vaultSync = (content && content.sync) || {}; _vSrcPartsCompat(_vaultSync); if (was !== JSON.stringify(_vaultSync) && typeof spLoad === 'function' && typeof _SP !== 'undefined' && _SP.idx) spLoad(true); }
    if (before !== JSON.stringify([_vaultSources, _vaultHide])) ['renderMagicItemBrowser', 'renderSpellBrowser', 'renderGearBrowser'].forEach(f => { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} });
  } catch (e) { if (e && e.status === 404) { _vaultSources = null; _vaultSourcesSHA = null; } }
}
async function vaultSaveSources(approved, sync) {
  if (sync) _vaultSync = sync;
  const hide = Object.fromEntries(Object.entries(_vaultHide || {}).filter(([, h]) => h && Object.values(h).some(Boolean)));
  const body = Object.assign(approved ? { approved } : {}, Object.keys(_vaultSync).length ? { sync: _vaultSync } : {}, Object.keys(hide).length ? { hide } : {});
  try { await Store.putFile(VAULT_SRC_FILE, body, _vaultSourcesSHA); }
  catch (e) {
    if (e.status !== 422 && e.status !== 409) throw e;
    const { sha } = await Store.getFile(VAULT_SRC_FILE);
    await Store.putFile(VAULT_SRC_FILE, body, sha);
  }
  _vaultSources = approved ? { approved } : null;
  try { const { sha } = await Store.getFile(VAULT_SRC_FILE); _vaultSourcesSHA = sha; } catch (e) {}
}
window.vaultSrcMode = typeof vaultSrcMode === 'function' ? vaultSrcMode : null; window.vaultSourceOk = vaultSourceOk; window.vaultSourceOf = vaultSourceOf; window.vaultLoadSources = vaultLoadSources; window.vaultSaveSources = vaultSaveSources;
{ // players pick the list up with the DM's item edits (same timer), at most every 5 minutes
  const _l = loadDMItemOverrides;
  loadDMItemOverrides = async function () { try { vaultLoadSources(); } catch (e) {} return _l.apply(this, arguments); };
  window.loadDMItemOverrides = loadDMItemOverrides;
}

const VAULT_SRC_META = {"SRD 5.2":["System Reference Document 5.2 (CC-BY-4.0)","core"],"PHB'14":["Player's Handbook (2014)","core"],"DMG'14":["Dungeon Master's Guide (2014)","core"],"MM'14":["Monster Manual (2014)","core"],"CoS":["Curse of Strahd","adventure"],"EEPC":["Elemental Evil Player's Companion","core"],"EET":["Elemental Evil: Trinkets","core"],"HotDQ":["Hoard of the Dragon Queen","adventure"],"LMoP":["Lost Mine of Phandelver","adventure"],"OotA":["Out of the Abyss","adventure"],"PotA":["Princes of the Apocalypse","adventure"],"RoT":["The Rise of Tiamat","adventure"],"RoTOS":["The Rise of Tiamat Online Supplement","adventure"],"SCAG":["Sword Coast Adventurer's Guide","core"],"SKT":["Storm King's Thunder","adventure"],"ToA":["Tomb of Annihilation","adventure"],"TLK":["The Lost Kenku","other"],"ToD":["Tyranny of Dragons","core"],"TTP":["The Tortle Package","other"],"TftYP":["Tales from the Yawning Portal: White Plume Mountain","adventure"],"VGM":["Volo's Guide to Monsters","core"],"XGE":["Xanathar's Guide to Everything","core"],"OGA":["One Grung Above","other"],"MTF":["Mordenkainen's Tome of Foes","core"],"WDH":["Waterdeep: Dragon Heist","adventure"],"WDMM":["Waterdeep: Dungeon of the Mad Mage","adventure"],"GGR":["Guildmasters' Guide to Ravnica","core"],"KKW":["Krenko's Way","adventure"],"LLK":["Lost Laboratory of Kwalish","other"],"AZfyT":["A Zib for your Thoughts","other"],"GoS":["Ghosts of Saltmarsh","adventure"],"AI":["Acquisitions Incorporated","core"],"OoW":["The Orrery of the Wanderer","adventure"],"ESK":["Essentials Kit","core"],"DIP":["Dragon of Icespire Peak","adventure"],"HftT":["Hunt for the Thessalhydra","adventure"],"DC":["Divine Contention","adventure"],"SLW":["Storm Lord's Wrath","adventure"],"SDW":["Sleeping Dragon's Wake","adventure"],"BGDIA":["Baldur's Gate: Descent Into Avernus","adventure"],"LR":["Locathah Rising","other"],"AL":["Adventurers' League","core"],"SAC'14":["Sage Advice Compendium (5e/2014)","core"],"ERLW":["Eberron: Rising from the Last War","core"],"EFR":["Eberron: Forgotten Relics","adventure"],"RMBRE":["The Lost Dungeon of Rickedness: Big Rick Energy","adventure"],"RMR":["Dungeons & Dragons vs. Rick and Morty: Basic Rules","core"],"MFF":["Mordenkainen's Fiendish Folio","other"],"AWM":["Adventure with Muk","other"],"IMR":["Infernal Machine Rebuild","other"],"SADS":["Sapphire Anniversary Dice Set","other"],"EGW":["Explorer's Guide to Wildemount","core"],"ToR":["Tide of Retribution","adventure"],"DD":["Dangerous Designs","adventure"],"FS":["Frozen Sick","adventure"],"US":["Unwelcome Spirits","adventure"],"MOT":["Mythic Odysseys of Theros","core"],"IDRotF":["Icewind Dale: Rime of the Frostmaiden","adventure"],"TCE":["Tasha's Cauldron of Everything","core"],"VRGR":["Van Richten's Guide to Ravenloft","core"],"HoL":["The House of Lament","adventure"],"RtG":["Return to Glory","other"],"AitFR":["Adventures in the Forgotten Realms","other"],"AitFR-ISF":["Adventures in the Forgotten Realms: In Scarlet Flames","other"],"AitFR-THP":["Adventures in the Forgotten Realms: The Hidden Page","other"],"AitFR-AVT":["Adventures in the Forgotten Realms: A Verdant Tomb","other"],"AitFR-DN":["Adventures in the Forgotten Realms: Deepest Night","other"],"AitFR-FCD":["Adventures in the Forgotten Realms: From Cyan Depths","other"],"WBtW":["The Wild Beyond the Witchlight","adventure"],"DoD":["Domains of Delight","other"],"MaBJoV":["Minsc and Boo's Journal of Villainy","other"],"FTD":["Fizban's Treasury of Dragons","core"],"SCC":["Strixhaven: A Curriculum of Chaos","adventure"],"SCC-CK":["Campus Kerfuffle","adventure"],"SCC-HfMT":["Hunt for Mage Tower","adventure"],"SCC-TMM":["The Magister's Masquerade","adventure"],"SCC-ARiR":["A Reckoning in Ruins","adventure"],"MPMM":["Mordenkainen Presents: Monsters of the Multiverse","core"],"CRCotN":["Critical Role: Call of the Netherdeep","adventure"],"JttRC":["Journeys through the Radiant Citadel","adventure"],"SAiS":["Spelljammer: Adventures in Space","core"],"AAG":["Astral Adventurer's Guide","core"],"BAM":["Boo's Astral Menagerie","core"],"LoX":["Light of Xaryxis","adventure"],"DoSI":["Dragons of Stormwreck Isle","adventure"],"DSotDQ":["Dragonlance: Shadow of the Dragon Queen","adventure"],"KftGV":["Keys from the Golden Vault","adventure"],"BGG":["Bigby Presents: Glory of the Giants","core"],"PaBTSO":["Phandelver and Below: The Shattered Obelisk","adventure"],"PAitM":["Planescape: Adventures in the Multiverse","core"],"SatO":["Sigil and the Outlands","core"],"ToFW":["Turn of Fortune's Wheel","core"],"MPP":["Morte's Planar Parade","core"],"BMT":["The Book of Many Things","core"],"DMTCRG":["The Deck of Many Things: Card Reference Guide","core"],"QftIS":["Quests from the Infinite Staircase","core"],"VEoR":["Vecna: Eve of Ruin","core"],"PHB'24":["Player's Handbook (2024)","core"],"DMG'24":["Dungeon Master's Guide (2024)","core"],"MM'25":["Monster Manual (2025)","core"],"SAC'25":["Sage Advice Compendium (2025)","core"],"DrDe":["Dragon Delves","adventure"],"DrDe-DaS":["Death at Sunset","adventure"],"DrDe-BD":["Baker's Doesn't","adventure"],"DrDe-TWoO":["The Will of Orcus","adventure"],"DrDe-FWtVC":["For Whom the Void Calls","adventure"],"DrDe-TDoN":["The Dragon of Najkir","adventure"],"DrDe-TFV":["The Forbidden Vale","adventure"],"DrDe-BtS":["Before the Storm","adventure"],"DrDe-SD":["Shivering Death","adventure"],"DrDe-ACfaS":["A Copper for a Song","adventure"],"DrDe-DotSC":["Dragons of the Sandstone City","adventure"],"HotB":["Heroes of the Borderlands","adventure"],"WttHC":["Stranger Things: Welcome to the Hellfire Club","adventure"],"FRAiF":["Forgotten Realms: Adventures in Faerûn","core"],"FRHoF":["Forgotten Realms: Heroes of Faerûn","core"],"ABH":["Astarion's Book of Hungers","core"],"NF":["Netheril's Fall","core"],"LFL":["Lorwyn: First Light","core"],"EFA":["Eberron: Forge of the Artificer","core"],"FFotR":["Fated Flight of the Recluse","adventure"],"RHW":["Ravenloft: The Horrors Within","core"],"AU":["Arcana Unleashed","core"],"AUD":["Arcana Unleashed: Deadfall","adventure"],"WoW":["D&D: World of Warcraft","universes"],"ICC":["World of Warcraft: Icecrown Citadel","universes"],"TD":["Tarot Deck","core"],"Scr'14":["Dungeon Master's Screen","core"],"ScrWild":["Dungeon Master's Screen: Wilderness Kit","core"],"ScrDun":["Dungeon Master's Screen: Dungeon Kit","core"],"ScrSJ":["Dungeon Master's Screen: Spelljammer","core"],"Scr'24":["Dungeon Master's Screen (2024)","core"],"ScrRHW":["Dungeon Master's Screen; Ravenloft: The Horrors Within","core"],"HF":["Heroes' Feast","core"],"HFFotM":["Heroes' Feast: Flavors of the Multiverse","core"],"HFStCM":["Heroes' Feast: Saving the Children's Menu","other"],"PaF":["Puncheons and Flagons","core"],"HFDoMM":["Heroes' Feast: The Deck of Many Morsels","core"],"HFLotT":["Heroes' Feast: Legends of the Table","core"],"CM":["Candlekeep Mysteries","adventure"],"NRH":["NERDS Restoring Harmony","other"],"NRH-TCMC":["NERDS Restoring Harmony: The Candy Mountain Caper","other"],"NRH-AVitW":["NERDS Restoring Harmony: A Voice in the Wilderness","other"],"NRH-ASS":["NERDS Restoring Harmony: A Sticky Situation","other"],"NRH-CoI":["NERDS Restoring Harmony: Circus of Illusions","other"],"NRH-TLT":["NERDS Restoring Harmony: The Lost Tomb","other"],"NRH-AWoL":["NERDS Restoring Harmony: A Web of Lies","other"],"NRH-AT":["NERDS Restoring Harmony: Adventure Together","other"],"MGELFT":["Muk's Guide To Everything He Learned From Tasha","other"],"VD":["Vecna Dossier","other"],"SjA":["Spelljammer Academy","other"],"HAT-TG":["Honor Among Thieves: Thieves' Gallery","other"],"HAT-LMI":["Honor Among Thieves: Legendary Magic Items","other"],"GotSF":["Giants of the Star Forge","other"],"LK":["Lightning Keep","other"],"CoA":["Chains of Asmodeus","other"],"PiP":["Peril in Pinebrook","other"],"DitLCoT":["Descent into the Lost Caverns of Tsojcanth","adventure"],"VNotEE":["Vecna: Nest of the Eldritch Eye","adventure"],"LRDT":["Red Dragon's Tale: A LEGO Adventure","adventure"],"UHftLH":["Uni and the Hunt for the Lost Horn","other"],"ScoEE":["Scions of Elemental Evil","other"],"HBTD":["Hold Back The Dead","other"],"BQGT":["Borderlands Quest: Goblin Trouble","other"],"PSA":["Plane Shift: Amonkhet","core"],"PSI":["Plane Shift: Innistrad","core"],"PSK":["Plane Shift: Kaladesh","core"],"PSZ":["Plane Shift: Zendikar","core"],"PSX":["Plane Shift: Ixalan","core"],"PSD":["Plane Shift: Dominaria","core"],"XMtS":["X Marks the Spot","other"],"UAMy":["Unearthed Arcana: The Mystic Class","playtest"],"MCV1SC":["Monstrous Compendium Volume 1: Spelljammer Creatures","core"],"MCV2DC":["Monstrous Compendium Volume 2: Dragonlance Creatures","core"],"MCV3MC":["Monstrous Compendium Volume 3: Minecraft Creatures","other"],"MCV4EC":["Monstrous Compendium Volume 4: Eldraine Creatures","other"],"MisMV1":["Misplaced Monsters: Volume 1","other"],"AATM":["Adventure Atlas: The Mortuary","other"],"CaBoMP":["Crochet: A Book of Many Patterns","core"],"BQDD":["Borderlands Quest: Dagger Danger!","core"],"SoS":["Shadows of Sithicus","other"],"RWG":["Red Wizards' Gambit","other"],"PL":["Project_Lamordia","other"],"DDE":["World of Warcraft: Deadmines Dungeon","other"],"TGS1'24":["The Griffon's Saddlebag, Book 1 (2024)","partnered"],"TGS3":["The Griffon's Saddlebag, Book 3","homebrew"],"MoDk":["Monsters of Drakkenheim","partnered"],"TGS4":["The Griffon's Saddlebag, Book 4","homebrew"],"TGS2":["The Griffon's Saddlebag, Book 2","partnered"],"TLotRR":["The Lord of the Rings Roleplaying","partnered"],"TGS5":["The Griffon's Saddlebag, Book 5","homebrew"],"HGtMH":["Heliana's Guide to Monster Hunting","partnered"],"IllR":["The Illrigger Revised","partnered"],"NWB":["Northlands Worldbook","partnered"],"ExE'24":["Exploring Eberron (2024)","partnered"],"TDCSR":["Tal'Dorei Campaign Setting Reborn","partnered"],"GH:CG'24":["Grim Hollow: Campaign Guide (2024)","partnered"],"GH:MG'24":["Grim Hollow: Monster Grimoire (2024)","homebrew"],"FoEQ":["Frontiers of Eberron: Quickstone","partnered"],"DoDk":["Dungeons of Drakkenheim","partnered"],"WEL":["Where Evil Lives: The MCDM Book of Boss Battles","partnered"],"BoET":["Book of Ebon Tides","partnered"],"BndD":["D&D Beyond Drops","partnered"],"BndD-2605":["D&D Beyond Drops: Fourth Edition Map Bundle (May 2026)","partnered","BndD","2026-05-07"],"BndD-2606":["D&D Beyond Drops: Horror Maps (Jun 2026)","partnered","BndD","2026-06-04"],"BndD-2607":["D&D Beyond Drops: Elemental Maps (Jul 2026)","partnered","BndD","2026-07-02"],"BndD-2608":["D&D Beyond Drops: Sewer Maps (Aug 2026)","partnered","BndD","2026-08-13"],"BndD-2609":["D&D Beyond Drops: Arcane Maps (Sep 2026)","partnered","BndD","2026-09-03"],"BndD-2610":["D&D Beyond Drops: Shadowfell Maps (Oct 2026)","partnered","BndD","2026-10-01"],"BndD-2611":["D&D Beyond Drops: Celestial Maps (Nov 2026)","partnered","BndD","2026-11-05"],"FGFD":["The Field Guide to Floral Dragons","partnered"],"GH:PG'24":["Grim Hollow: Player's Guide (2024)","partnered"],"HWCS":["Humblewood Campaign Setting","partnered"],"CBT":["Cthulhu by Torchlight","partnered"],"OSW:HAP":["One Shot Wonders: Holiday Adventures Pack","partnered"],"TPC'24":["The Pugilist Class (2024)","partnered"],"HWT":["Humblewood Tales","partnered"],"UAAR":["Unearthed Arcana: Artificer Revisited","playtest"],"UAA":["Unearthed Arcana: Artificer","playtest"],"UAMC":["Unearthed Arcana: Modifying Classes","playtest"],"UAR":["Unearthed Arcana: Ranger","playtest"],"UASIK":["Unearthed Arcana: Sidekicks","playtest"],"UATRR":["Unearthed Arcana: The Ranger, Revised","playtest"],"XUA24A":["Unearthed Arcana 2024: The Artificer","playtest"],"XUA25PU":["Unearthed Arcana 2025: Psion Update","playtest"],"XUA25P":["Unearthed Arcana 2025: The Psion","playtest"],"UACFV":["Unearthed Arcana: Class Feature Variants","playtest"],"UADown":["Unearthed Arcana: Downtime","playtest"],"UADrgM":["Unearthed Arcana: Dragonmarks","playtest"],"UAEB":["Unearthed Arcana: Eberron","playtest"],"UAFO":["Unearthed Arcana: Fiendish Options","playtest"],"UAGH":["Unearthed Arcana: Gothic Heroes","playtest"],"UAItW":["Unearthed Arcana: Into The Wild","playtest"],"UAMM":["Unearthed Arcana: Modern Magic","playtest"],"UAPCRM":["Unearthed Arcana: Prestige Classes and Rune Magic","playtest"],"UAQCh":["Unearthed Arcana: Quick Characters","playtest"],"UAOBM":["Unearthed Arcana: That Old Black Magic","playtest"],"UATpR":["Unearthed Arcana: Traps Revisited","playtest"],"UAWA":["Unearthed Arcana: Waterborne Adventures","playtest"],"UAWAC":["Unearthed Arcana: When Armies Clash","playtest"],"UA20POR":["Unearthed Arcana: 2020 Psionic Options Revisited","playtest"],"UA20SMT":["Unearthed Arcana: 2020 Spells and Magic Tattoos","playtest"],"UA21DO":["Unearthed Arcana: 2021 Draconic Options","playtest"],"XUA22CO":["Unearthed Arcana 2022: Character Origins","playtest"],"XUA22EC":["Unearthed Arcana 2022: Expert Classes","playtest"],"UA22GO":["Unearthed Arcana: 2022 Giant Options","playtest"],"UA22HoKR":["Unearthed Arcana: 2022 Heroes of Krynn Revisited","playtest"],"UA22HoK":["Unearthed Arcana: 2022 Heroes of Krynn","playtest"],"XUA22CRS":["Unearthed Arcana 2022: The Cleric and Revised Species","playtest"],"UA22WotM":["Unearthed Arcana: 2022 Wonders of the Multiverse","playtest"],"XUA23BC":["Unearthed Arcana 2023: Bastions and Cantrips","playtest"],"XUA23DP":["Unearthed Arcana 2023: Player's Handbook: Druid & Paladin","playtest"],"XUA23P5":["Unearthed Arcana 2023: Player's Handbook Playtest 5","playtest"],"XUA23P6":["Unearthed Arcana 2023: Player's Handbook Playtest 6","playtest"],"XUA23P7":["Unearthed Arcana 2023: Player's Handbook Playtest 7","playtest"],"XUA23P8":["Unearthed Arcana 2023: Player's Handbook Playtest 8","playtest"],"XUA2025EU":["Unearthed Arcana 2025: Eberron Updates","playtest"],"XUA26UO2":["Unearthed Arcana 2026: Underdark Options 2","playtest"],"XUA26UO":["Unearthed Arcana 2026: Underdark Options","playtest"],"XUA26VOU":["Unearthed Arcana 2026: Villainous Options Update","playtest"],"XUA26VO":["Unearthed Arcana 2026: Villainous Options","playtest"],"WGE":["Wayfinder's Guide to Eberron","playtest"],"UAFFR":["Unearthed Arcana: Feats for Races","playtest"],"UAFFS":["Unearthed Arcana: Feats for Skills","playtest"],"UAFT":["Unearthed Arcana: Feats","playtest"],"UA20F":["Unearthed Arcana: 2020 Feats","playtest"],"UAMIoE":["Unearthed Arcana: Magic Items of Eberron","playtest"],"UACAM":["Unearthed Arcana: Centaurs and Minotaurs","playtest"],"UAEaG":["Unearthed Arcana: Eladrin and Gith","playtest"],"UARoE":["Unearthed Arcana: Races of Eberron","playtest"],"UARoR":["Unearthed Arcana: Races of Ravnica","playtest"],"UA21FF":["Unearthed Arcana: 2021 Folk of the Feywild","playtest"],"UA21GL":["Unearthed Arcana: 2021 Gothic Lineages","playtest"],"UA21TotM":["Unearthed Arcana: 2021 Travelers of the Multiverse","playtest"],"UASS":["Unearthed Arcana: Starter Spells","playtest"],"UAATOSC":["Unearthed Arcana: A Trio of Subclasses","playtest"],"UABPP":["Unearthed Arcana: Barbarian Primal Paths","playtest"],"UABAM":["Unearthed Arcana: Barbarian and Monk","playtest"],"UABBC":["Unearthed Arcana: Bard: Bard Colleges","playtest"],"UABAP":["Unearthed Arcana: Bard and Paladin","playtest"],"UACDD":["Unearthed Arcana: Cleric: Divine Domains","playtest"],"UACDW":["Unearthed Arcana: Cleric, Druid, and Wizard","playtest"],"UADrui":["Unearthed Arcana: Druid","playtest"],"UAFRR":["Unearthed Arcana: Fighter, Ranger, and Rogue","playtest"],"UAFRW":["Unearthed Arcana: Fighter, Rogue, and Wizard","playtest"],"UAF":["Unearthed Arcana: Fighter","playtest"],"UAGSS":["Unearthed Arcana: Giant Soul Sorcerer","playtest"],"UAKoO":["Unearthed Arcana: Kits of Old","playtest"],"UALDU":["Unearthed Arcana: Light, Dark, Underdark!","playtest"],"UAMk":["Unearthed Arcana: Monk","playtest"],"UAOD":["Unearthed Arcana: Order Domain","playtest"],"UAP":["Unearthed Arcana: Paladin","playtest"],"UARAR":["Unearthed Arcana: Ranger and Rogue","playtest"],"UARCO":["Unearthed Arcana: Revised Class Options","playtest"],"UARSC":["Unearthed Arcana: Revised Subclasses","playtest"],"UASAW":["Unearthed Arcana: Sorcerer and Warlock","playtest"],"UAS":["Unearthed Arcana: Sorcerer","playtest"],"UATF":["Unearthed Arcana: The Faithful","playtest"],"UATSC":["Unearthed Arcana: Three Subclasses","playtest"],"UAWAW":["Unearthed Arcana: Warlock and Wizard","playtest"],"UAWR":["Unearthed Arcana: Wizard Revisited","playtest"],"UA20SCR":["Unearthed Arcana: 2020 Subclasses Revisited","playtest"],"UA20S1":["Unearthed Arcana: 2020 Subclasses, Part 1","playtest"],"UA20S2":["Unearthed Arcana: 2020 Subclasses, Part 2","playtest"],"UA20S3":["Unearthed Arcana: 2020 Subclasses, Part 3","playtest"],"UA20S4":["Unearthed Arcana: 2020 Subclasses, Part 4","playtest"],"UA20S5":["Unearthed Arcana: 2020 Subclasses, Part 5","playtest"],"UA21MoS":["Unearthed Arcana: 2021 Mages of Strixhaven","playtest"],"XUA25ApS":["Unearthed Arcana 2025: Apocalyptic Subclasses","playtest"],"XUA25ArS":["Unearthed Arcana 2025: Arcane Subclasses","playtest"],"XUA25ArU":["Unearthed Arcana 2025: Arcane Updates","playtest"],"XUA25FRS":["Unearthed Arcana 2025: Forgotten Realms Subclasses","playtest"],"XUA25HS":["Unearthed Arcana 2025: Horror Subclasses","playtest"],"XUA25SU":["Unearthed Arcana 2025: Subclasses Update","playtest"],"XUA26MS":["Unearthed Arcana 2026: Mystic Subclasses","playtest"],"XUA26VO2":["Unearthed Arcana 2026: Villainous Options 2","playtest"],"UAESR":["Unearthed Arcana: Elf Subraces","playtest"],"UAGHI":["Unearthed Arcana: Greyhawk Initiative","playtest"],"UAMAC":["Unearthed Arcana: Mass Combat","playtest"],"UA3PE":["Unearthed Arcana: Three-Pillar Experience","playtest"],"UAVR":["Unearthed Arcana: Variant Rules","playtest"],"UAOSS":["Unearthed Arcana: Of Ships and the Sea","playtest"],"Homebrew":["Homebrew (your own items)","homebrew"],"Unknown":["No source given","homebrew"],"TCoE":["Tasha's Cauldron of Everything (old code)","core"],"UA":["Unearthed Arcana (playtest, packet not recorded)","playtest"],"Legacy":["2014 rules (book not recorded)","core"],"Core rules":["Player's Handbook (2024)","core"]};      // ABV -> [full name, group], from 5e.tools (fivetools/sources.cjs)
const VAULT_SRC_GROUPS = [['core', 'Core & Supplements'], ['adventure', 'Adventures'], ['partnered', 'Partnered'], ['universes', 'Universes Beyond'], ['other', 'Other'], ['playtest', 'Playtest'], ['homebrew', 'Homebrew']];
const VAULT_SRC_PARTS = {"BndD":{"sorrow knight":"BndD-2610","despairing strikes":"BndD-2610","solemn gaze":"BndD-2610","dreaded appearance":"BndD-2610","unsettled strikes":"BndD-2610","grim constitution":"BndD-2610","grieving mantle":"BndD-2610","pact seeker":"BndD-2605","bariaur":"BndD-2611","duskling":"BndD-2609","elysium diplomat":"BndD-2611","fey pact":"BndD-2605","fey sentinel":"BndD-2605","fey tormentor":"BndD-2608","infernal bulwark":"BndD-2605","infernal dragoon":"BndD-2605","infernal pact":"BndD-2605","pack fighting":"BndD-2607","prone fighting":"BndD-2607","shadow pact":"BndD-2610","shadow trapper":"BndD-2610","shadow weaver":"BndD-2610","shifting combatant":"BndD-2607","tactical combatant":"BndD-2607","upper planes pact":"BndD-2611","ysgardian warrior":"BndD-2611","astral flood":"BndD-2605","buzzing bee":"BndD-2605","conjure tools":"BndD-2609","feign interest":"BndD-2609","insidious rhythm":"BndD-2605","leomund's lamentable belaborment":"BndD-2605","pinky swear":"BndD-2609","quick clothier":"BndD-2609","searing orb":"BndD-2606","sticks to snakes":"BndD-2605","tortoise shell":"BndD-2606","void star":"BndD-2606","bola":"BndD-2611","pitchfork":"BndD-2611","weighted chain":"BndD-2611","alarm pylon":"BndD-2608","amulet of retributive healing":"BndD-2606","eternal chalk":"BndD-2606","goggles of foe-finding":"BndD-2607","silencing satchel":"BndD-2608","stormwalker's cloak":"BndD-2607","sync ring":"BndD-2608","unraveling cloak":"BndD-2608","wand of misdirection":"BndD-2608","angel of death":"BndD-2606","angel of obsession":"BndD-2606","angel of slaughter":"BndD-2606","angel of vengeance":"BndD-2606","bondbeast":"BndD-2609","dread linnorm":"BndD-2611","firre":"BndD-2611","gore drinker":"BndD-2610","ice elemental":"BndD-2607","mageguard sphere":"BndD-2609","magiplasm":"BndD-2609","magma elemental":"BndD-2607","mirror haunt":"BndD-2610","mud elemental":"BndD-2607","sarcopike":"BndD-2610","smoke elemental":"BndD-2607","sovereign ooze lord":"BndD-2608","sovereign ooze monarch":"BndD-2608","sovereign ooze vassal":"BndD-2608","swarm of sarcopikes":"BndD-2610","valkyrie":"BndD-2611"}};   // a book made of dated parts (D&D Beyond Drops): parent -> entry name -> part (fivetools/sources.cjs)
const VAULT_SRC_MAP = {"spells":{"hunters_mark":"PHB'24","astral_flood":"BndD-2605","buzzing_bee":"BndD-2605","insidious_rhythm":"BndD-2605","leomund_s_lamentable_belaborment":"BndD-2605","searing_orb":"BndD-2606","sticks_to_snakes":"BndD-2605","tortoise_shell":"BndD-2606","void_star":"BndD-2606","feign_interest":"BndD-2609","conjure_tools":"BndD-2609","pinky_swear":"BndD-2609","quick_clothier":"BndD-2609"},"feats":{"alert":"PHB'24","crafter":"PHB'24","healer":"PHB'24","lucky":"PHB'24","magic initiate (cleric)":"PHB'24","magic initiate (druid)":"PHB'24","magic initiate (wizard)":"PHB'24","musician":"PHB'24","savage attacker":"PHB'24","skilled":"PHB'24","tavern brawler":"PHB'24","tough":"PHB'24","actor":"PHB'24","athlete":"PHB'24","charger":"PHB'24","chef":"PHB'24","crusher":"PHB'24","durable":"PHB'24","grappler":"PHB'24","martial weapon training":"PHB'24","observant":"PHB'24","piercer":"PHB'24","poisoner":"PHB'24","resilient":"PHB'24","sentinel":"PHB'24","sharpshooter":"PHB'24","skulker":"PHB'24","slasher":"PHB'24","speedy":"PHB'24","telekinetic":"PHB'24","telepathic":"PHB'24","boon of combat prowess":"PHB'24","boon of dimensional travel":"PHB'24","boon of energy resistance":"PHB'24","boon of fate":"PHB'24","boon of fortitude":"PHB'24","boon of irresistible offense":"PHB'24","boon of recovery":"PHB'24","boon of skill":"PHB'24","boon of speed":"PHB'24","boon of spell recall":"PHB'24","boon of the night spirit":"PHB'24","boon of truesight":"PHB'24","aberrant_dragonmark":"EFA","mark_of_detection":"EFA","mark_of_finding":"EFA","mark_of_handling":"EFA","mark_of_healing":"EFA","mark_of_hospitality":"EFA","mark_of_making":"EFA","mark_of_passage":"EFA","mark_of_scribing":"EFA","mark_of_sentinel":"EFA","mark_of_shadow":"EFA","mark_of_storm":"EFA","mark_of_warding":"EFA","greater_aberrant_mark":"EFA","greater_mark_of_detection":"EFA","greater_mark_of_finding":"EFA","greater_mark_of_handling":"EFA","greater_mark_of_healing":"EFA","greater_mark_of_hospitality":"EFA","greater_mark_of_making":"EFA","greater_mark_of_passage":"EFA","greater_mark_of_scribing":"EFA","greater_mark_of_sentinel":"EFA","greater_mark_of_shadow":"EFA","greater_mark_of_storm":"EFA","greater_mark_of_warding":"EFA","potent_dragonmark":"EFA","boon_of_siberys":"EFA","fey_pact":"BndD-2605","fey_sentinel":"BndD-2605","fey_tormentor":"BndD-2608","infernal_pact":"BndD-2605","infernal_bulwark":"BndD-2605","infernal_dragoon":"BndD-2605","pack_fighting":"BndD-2607","prone_fighting":"BndD-2607","archery_style":"PHB'24","blind_fighting_style":"PHB'24","defense_style":"PHB'24","dueling_style":"PHB'24","great_weapon_fighting_style":"PHB'24","interception_style":"PHB'24","protection_style":"PHB'24","thrown_weapon_fighting_style":"PHB'24","two_weapon_fighting_style":"PHB'24","unarmed_fighting_style":"PHB'24","shifting_combatant":"BndD-2607","tactical_combatant":"BndD-2607","tadpole_host":"XUA26UO","illithid_thrallmaker":"XUA26UO","tadpoles_safeguard":"XUA26UO","ulitharids_might":"XUA26UO","full_ceremorphosis":"XUA26UO","gunner":"TCE","crossbow_expert":"PHB'14","defensive_duelist":"PHB'14","dual_wielder":"PHB'14","dungeon_delver":"PHB'14","elemental_adept":"PHB'14","great_weapon_master":"PHB'14","heavily_armored":"PHB'14","heavy_armor_master":"PHB'14","inspiring_leader":"PHB'14","keen_mind":"PHB'14","lightly_armored":"PHB'14","mage_slayer":"PHB'14","magic_initiate":"PHB'14","martial_adept":"PHB'14","linguist":"PHB'14","medium_armor_master":"PHB'14","moderately_armored":"PHB'14","mounted_combatant":"PHB'14","polearm_master":"PHB'14","ritual_caster":"PHB'14","shield_master":"PHB'14","spell_sniper":"PHB'14","war_caster":"PHB'14","weapon_master":"PHB'14","svirfneblin_magic":"MTF","bountiful_luck":"XGE","dragon_fear":"XGE","dragon_hide":"XGE","drow_high_magic":"XGE","dwarven_fortitude":"XGE","elven_accuracy":"XGE","fade_away":"XGE","fey_teleportation":"XGE","flames_of_phlegethos":"XGE","infernal_constitution":"XGE","orcish_fury":"XGE","second_chance":"XGE","squat_nimbleness":"XGE","wood_elf_magic":"XGE","revenant_blade":"ERLW","artificer_initiate":"TCE","eldritch_adept":"TCE","fey_touched":"TCE","fighting_initiate":"TCE","metamagic_adept":"TCE","shadow_touched":"TCE","skill_expert":"TCE","gift_of_the_chromatic_dragon":"FTD","gift_of_the_gem_dragon":"FTD","gift_of_the_metallic_dragon":"FTD","strixhaven_initiate":"SCC","strixhaven_mascot":"SCC","initiate_of_high_sorcery":"DSotDQ","adept_of_the_black_robes":"DSotDQ","adept_of_the_red_robes":"DSotDQ","adept_of_the_white_robes":"DSotDQ","divinely_favored":"DSotDQ","squire_of_solamnia":"DSotDQ","knight_of_the_crown":"DSotDQ","knight_of_the_rose":"DSotDQ","knight_of_the_sword":"DSotDQ","strike_of_the_giants":"BGG","ember_of_the_fire_giant":"BGG","fury_of_the_frost_giant":"BGG","guile_of_the_cloud_giant":"BGG","keenness_of_the_stone_giant":"BGG","soul_of_the_storm_giant":"BGG","vigor_of_the_hill_giant":"BGG","rune_shaper":"BGG","scion_of_the_outer_planes":"SatO","agent_of_order":"SatO","baleful_scion":"SatO","cohort_of_chaos":"SatO","outlands_envoy":"SatO","planar_wanderer":"SatO","righteous_heritor":"SatO","tireless_reveler":"ABH","vampire_hunter":"ABH","vampire_s_plaything":"ABH","bloodlust":"ABH","bomber":"ABH","cloying_mists":"ABH","delicious_pain":"ABH","light_bringer":"ABH","love_bites":"ABH","putrefy":"ABH","rebuke":"ABH","treacherous_allure":"ABH","vampire_touched":"ABH","boon_of_blazing_dawn":"ABH","boon_of_looming_shadows":"ABH","boon_of_misty_escape":"ABH","sharp_eye":"RHW","survivor":"RHW","aberrant_anatomy":"RHW","echoing_soul":"RHW","gathered_whispers":"RHW","living_shadow":"RHW","mist_walker":"RHW","second_skin":"RHW","symbiotic_being":"RHW","touch_of_death_feat":"RHW","watchers_feat":"RHW","arcane artist":"AU","arcane eloquence":"AU","arcane infiltrator":"AU","arcane omens":"AU","arcane overload":"AU","arcane safeguard":"AU","arcane undertaker":"AU","familiar friend":"AU","portal jumper":"AU","transmuted anatomy":"AU","abjuration adept":"AU","conjuration adept":"AU","divination adept":"AU","elemental familiar":"AU","enchantment adept":"AU","evocation adept":"AU","illusion adept":"AU","magic connoisseur":"AU","necromancy adept":"AU","otherworldly familiar":"AU","soothing familiar":"AU","spell resistant":"AU","spell subterfuge":"AU","transmutation adept":"AU","warlike familiar":"AU","shadow pact":"PHB'24","shadow trapper":"PHB'24","shadow weaver":"PHB'24","arcane warrior":"AU","boon of erupting spellpower":"AU","boon of magic school mastery":"AU","boon of the iron mind":"AU"},"subclasses":{"barbarian/berserker":"PHB'24","barbarian/wild heart":"PHB'24","barbarian/world tree":"PHB'24","barbarian/zealot":"PHB'24","bard/dance":"PHB'24","bard/glamour":"PHB'24","bard/lore":"PHB'24","bard/valor":"PHB'24","cleric/life":"PHB'24","cleric/light":"PHB'24","cleric/trickery":"PHB'24","cleric/war":"PHB'24","druid/preservation":"XUA25ApS","druid/land":"PHB'24","druid/moon":"PHB'24","druid/sea":"PHB'24","druid/stars":"TCE","fighter/battle master":"PHB'24","fighter/gladiator":"XUA25ApS","fighter/champion":"PHB'24","fighter/eldritch knight":"PHB'24","fighter/psi warrior":"PHB'24","monk/mercy":"PHB'24","monk/shadow":"PHB'24","monk/elements":"PHB'24","monk/open hand":"PHB'24","paladin/devotion":"PHB'24","paladin/glory":"PHB'24","paladin/ancients":"PHB'24","paladin/vengeance":"PHB'24","ranger/beast master":"PHB'24","ranger/fey wanderer":"PHB'24","ranger/gloom stalker":"PHB'24","ranger/hunter":"PHB'24","rogue/arcane trickster":"PHB'24","rogue/assassin":"PHB'24","rogue/soulknife":"PHB'24","rogue/thief":"PHB'24","sorcerer/aberrant":"PHB'24","sorcerer/clockwork":"PHB'24","sorcerer/draconic":"PHB'24","sorcerer/wild magic":"PHB'24","warlock/sorcerer-king patron":"XUA25ApS","warlock/the archfey":"PHB'14","warlock/the celestial":"XGE","warlock/the fiend":"PHB'14","warlock/the great old one":"PHB'14","wizard/abjurer":"PHB'24","wizard/diviner":"PHB'24","wizard/evoker":"PHB'24","wizard/illusionist":"PHB'24","wizard/bladesinger":"FRHoF","artificer/alchemist":"EFA","artificer/artillerist":"EFA","artificer/battle smith":"EFA","artificer/cartographer":"EFA","psion/metamorph":"XUA25P","psion/psykinetic":"XUA25P","psion/telepath":"XUA25P","psion/psi warper":"XUA25P","sorcerer/ancestral":"XUA25ArS","barbarian/path of lament":"XUA26VO2","monk/warrior of venom":"XUA26VO2","warlock/primordial patron":"XUA26VO2","cleric/pestilence domain":"XUA26VO","sorcerer/defiled sorcery":"XUA25ApS","cleric/nature domain":"PHB'14","cleric/tempest domain":"PHB'14","cleric/death domain":"DMG'14","paladin/oathbreaker":"DMG'14","barbarian/battlerager":"SCAG","monk/way of the long death":"SCAG","monk/way of the sun soul":"XGE","paladin/oath of the crown":"SCAG","rogue/mastermind":"XGE","rogue/swashbuckler":"WoW","sorcerer/storm sorcery":"XGE","warlock/the undying":"SCAG","barbarian/ancestral guardian":"XGE","barbarian/spiritual guardian":"WoW","barbarian/storm herald":"XGE","bard/college of whispers":"XGE","cleric/forge domain":"XGE","cleric/grave domain":"RHW","druid/circle of dreams":"XGE","druid/circle of the shepherd":"XGE","fighter/cavalier":"XGE","fighter/samurai":"XGE","monk/warrior of intoxication":"PHB'24","monk/way of the kensei":"XGE","paladin/oath of conquest":"XGE","paladin/oath of redemption":"XGE","ranger/horizon walker":"XGE","ranger/monster slayer":"XGE","rogue/inquisitive":"XGE","rogue/scout":"XGE","sorcerer/divine soul":"XGE","sorcerer/shadow sorcery":"RHW","wizard/war magic":"XGE","cleric/order domain":"TCE","fighter/echo knight":"EGW","wizard/chronurgy magic":"EGW","wizard/graviturgy magic":"EGW","bard/college of eloquence":"TCE","sidekick-spellcaster-tcoe/mage":"Legacy","sidekick-spellcaster-tcoe/healer":"Legacy","sidekick-spellcaster-tcoe/prodigy":"Legacy","artificer/armorer":"EFA","barbarian/path of the beast":"TCE","barbarian/path of wild magic":"TCE","bard/college of creation":"TCE","cleric/peace domain":"TCE","cleric/twilight domain":"TCE","druid/circle of wildfire":"TCE","fighter/rune knight":"TCE","monk/way of the astral self":"TCE","paladin/oath of the spellguard":"XUA26MS","paladin/oath of the watchers":"TCE","ranger/swarmkeeper":"TCE","rogue/phantom":"RHW","warlock/the fathomless":"TCE","wizard/order of scribes":"TCE","bard/college of spirits":"RHW","warlock/the undead":"RHW","monk/ascendant dragon":"FTD","ranger/drakewarden":"FTD","barbarian/giant":"BGG","rogue/magic stealer":"XUA26MS","artificer/reanimator":"RHW","ranger/hollow warden":"RHW","barbarian/path of unlight":"XUA26UO","rogue/house agent":"XUA26UO","wizard/imaskarcanist":"XUA26UO","fighter/sorrow knight":"BndD-2610","monk/tattooed warrior":"XUA25ArS","warlock/the hexblade":"XUA25ArS","druid/circle of the titan":"XUA26VOU","fighter/hell knight":"XUA26VOU","sorcerer/demonic sorcery":"XUA26VOU"},"species":{"aasimar":"PHB'24","dragonborn":"PHB'24","dwarf":"PHB'24","elf":"PHB'24","gnome":"PHB'24","goliath":"PHB'24","halfling":"PHB'24","human":"PHB'24","orc":"PHB'24","tiefling":"PHB'24","changeling":"EFA","kalashtar":"EFA","half_elf":"EFA","shifter":"EFA","warforged":"EFA","lycanthrope_werebear":"Legacy","lycanthrope_wereboar":"Legacy","lycanthrope_wererat":"Legacy","lycanthrope_weretiger":"Legacy","lycanthrope_werewolf":"Legacy","air_genasi":"Legacy","earth_genasi":"Legacy","fire_genasi":"Legacy","water_genasi":"Legacy","gray_dwarf":"MTF","fallen_aasimar":"Legacy","protector_aasimar":"Legacy","scourge_aasimar":"Legacy","yuan_ti_pureblood":"VGM","baalzebul_tiefling":"PHB'24","dispater_tiefling":"PHB'24","fierna_tiefling":"PHB'24","glasya_tiefling":"PHB'24","levistus_tiefling":"PHB'24","mammon_tiefling":"PHB'24","mephistopheles_tiefling":"PHB'24","zariel_tiefling":"PHB'24","eladrin_mtof":"MTF","sea_elf":"MPMM","shadar_kai_elf":"MTF","githyanki_mtof":"MTF","githzerai_mtof":"MTF","simic_hybrid":"GGR","dankwood_goblin":"Legacy","pallid_elf":"PHB'24","draconblood_dragonborn":"PHB'24","ravenite_dragonborn":"PHB'24","custom_lineage":"TCE","multiverse_aarakocra":"MPMM","multiverse_aasimar":"MPMM","multiverse_bugbear":"MPMM","multiverse_centaur":"MPMM","multiverse_changeling":"MPMM","multiverse_deep_gnome":"MPMM","multiverse_duergar":"MPMM","multiverse_eladrin":"MPMM","multiverse_firbolg":"MPMM","multiverse_air_genasi":"MPMM","multiverse_earth_genasi":"MPMM","multiverse_fire_genasi":"MPMM","multiverse_water_genasi":"MPMM","multiverse_githyanki":"MPMM","multiverse_githzerai":"MPMM","multiverse_goblin":"MPMM","multiverse_goliath":"MPMM","multiverse_hobgoblin":"MPMM","multiverse_kenku":"MPMM","multiverse_kobold":"MPMM","multiverse_lizardfolk":"MPMM","multiverse_minotaur":"MPMM","multiverse_orc":"MPMM","multiverse_satyr":"MPMM","multiverse_sea_elf":"MPMM","multiverse_shadar_kai":"MPMM","tabaxi_motm":"VGM","tortle_motm":"TTP","multiverse_triton":"MPMM","multiverse_yuan_ti":"MPMM","astral_elf":"AAG","thri_kreen":"AAG","dhampir":"RHW","hexblood":"RHW","lupin":"RHW","reborn":"RHW","duskling":"PHB'24","deep_imaskari":"PHB'24","drider":"PHB'24","fairy":"MPMM","harengon":"MPMM","illithidkin":"PHB'24","kithkin":"LFL","kuo_toa":"DMG'14","myconid":"PHB'24","ruun":"PHB'24","half_dryad":"PHB'24","geleton":"PHB'24","etherean":"PHB'24","feathren":"PHB'24","owlin":"SCC","half_orc":"PHB'14","vedalken":"GGR","loxodon":"GGR","gem_dragonborn":"FTD","lotusden_halfling":"PHB'24","kender":"DSotDQ","zombie":"DMG'14","troglodyte":"DMG'14","skeleton":"DMG'14","merfolk":"PSZ","grimlock":"DMG'14","gnoll":"DMG'14","bullywug":"DMG'14","desert_goliath":"PHB'24","plasmoid":"AAG","hadozee":"AAG","giff":"AAG","autognome":"AAG"},"backgrounds":{"pact_seeker":"BndD-2605"},"gear":{"acid":"PHB'24","adamantine_bar":"WDH","aerenal_trinket":"ERLW","alchemist_s_fire":"PHB'24","alchemist_s_supplies":"PHB'24","ale_mug":"PHB'24","amulet":"PHB'24","antitoxin":"PHB'24","arcane_focus":"PHB'24","argonnessen_trinket":"ERLW","artisan_s_tools":"PHB'24","assassin_s_blood":"DMG'24","backpack":"PHB'24","bagpipes":"PHB'24","ball_bearings":"PHB'24","bandore":"FRHoF","barrel":"PHB'24","basic_fishing_equipment":"AAG","basic_poison":"PHB'24","basket":"PHB'24","bedroll":"PHB'24","bell":"PHB'24","birdpipes":"SCAG","biza_s_breath":"JttRC","black_ghost_orchid_seed":"JttRC","black_sap":"EGW","blanket":"PHB'24","blasting_powder":"EGW","blight_ichor":"EGW","block_and_tackle":"PHB'24","book":"PHB'24","borderlands_tabard":"HotB","bread_loaf":"PHB'24","brewer_s_supplies":"PHB'24","bright_fungal_cloak":"FRHoF","bucket":"PHB'24","bullseye_lantern":"PHB'24","burglar_s_pack":"PHB'24","burnt_othur_fumes":"DMG'24","calligrapher_s_supplies":"PHB'24","caltrops":"PHB'24","candle":"PHB'24","canvas_1_sq_yd":"DMG'24","carpenter_s_tools":"PHB'24","carrion_crawler_mucus":"DMG'24","cartographer_s_tools":"PHB'24","chain":"PHB'24","cheese_wedge":"PHB'24","chest":"PHB'24","chicken":"DMG'24","cinnamon":"DMG'24","cittern":"FRHoF","climber_s_kit":"PHB'24","clothing_cold_weather":"IDRotF","cloves":"DMG'24","cobbler_s_tools":"PHB'24","common_wine_bottle":"PHB'24","component_pouch":"PHB'24","cook_s_utensils":"PHB'24","copper":"DMG'24","costume":"PHB'24","cotton_cloth_1_sq_yd":"DMG'24","cow":"DMG'24","crampons":"IDRotF","crossbow_bolt_case":"PHB'24","crowbar":"PHB'24","crystal":"PHB'24","cult_of_the_dragon_trinket":"FRHoF","cultist_s_robe":"HotB","deathdance":"FRAiF","desert_clothing":"FRHoF","devil_mask":"FRHoF","dice_set":"PHB'24","diplomat_s_pack":"PHB'24","disguise_kit":"PHB'24","dragon_s_blood":"ERLW","dragonchess_set":"PHB'24","dreamlily":"ERLW","druidic_focus":"PHB'24","drum":"PHB'24","dulcimer":"PHB'24","dungeoneer_s_pack":"PHB'24","elven_trinket":"MTF","emblem":"PHB'24","emerald_enclave_trinket":"FRHoF","entertainer_s_pack":"PHB'24","essence_of_ether":"DMG'24","exotic_saddle":"PHB'24","explorer_s_pack":"PHB'24","explosive_seed":"EGW","eyescratch":"WDH","fargab":"DSotDQ","feed_per_day":"PHB'24","feywild_trinket":"WBtW","fine_clothes":"PHB'24","fine_wine_bottle":"PHB'24","flask":"PHB'24","flour":"DMG'24","flute":"PHB'24","forgery_kit":"PHB'24","frostfell_and_everice_trinket":"ERLW","gaming_set":"PHB'24","garb_of_light_and_shadow":"FRHoF","gate_warden_trinket":"SatO","genie_robe":"FRHoF","giant_trinket":"BGG","ginger":"DMG'24","glass_bottle":"PHB'24","glassblower_s_tools":"PHB'24","glaur":"SCAG","goat":"DMG'24","gold":"DMG'24","goose_egg_trinket":"BGG","grappling_hook":"PHB'24","hand_drum":"SCAG","harper_trinket":"FRHoF","healer_s_kit":"PHB'24","herbalism_kit":"PHB'24","holy_symbol":"PHB'24","holy_water":"PHB'24","hooded_lantern":"PHB'24","horn":"PHB'24","horror_trinket":"VRGR","hunting_trap":"PHB'24","icewind_dale_trinket":"IDRotF","ink":"PHB'24","ink_pen":"PHB'24","insect_repellent_block_of_incense":"ToA","insect_repellent_greasy_salve":"ToA","iron":"DMG'24","iron_pot":"PHB'24","iron_spike":"PHB'24","iron_spikes":"PHB'24","jeweler_s_tools":"PHB'24","jug":"PHB'24","keg_of_alchemist_s_fire":"LoX","khyber_trinket":"ERLW","ladder":"PHB'24","lamp":"PHB'24","leatherworker_s_tools":"PHB'24","linen_1_sq_yd":"DMG'24","lock":"PHB'24","locking_spellbook":"FRHoF","lolth_s_sting":"DMG'24","longhorn":"SCAG","lords_alliance_trinket":"FRHoF","lorehold_trinket":"SCC","lute":"PHB'24","lyre":"PHB'24","magnifying_glass":"PHB'24","malice":"DMG'24","manacles":"PHB'24","map":"PHB'24","map_or_scroll_case":"PHB'24","mason_s_tools":"PHB'24","midnight_tears":"DMG'24","military_saddle":"PHB'24","mirror":"PHB'24","monster_camouflage":"FRHoF","monster_hunter_s_pack":"VRGR","mournland_trinket":"ERLW","muroosa_balm":"EGW","musical_instrument":"PHB'24","narycrash":"DSotDQ","navigator_s_tools":"PHB'24","net":"PHB'24","oil":"PHB'24","oil_of_taggit":"DMG'24","olisuba_leaf":"EGW","orb":"PHB'24","order_of_the_gauntlet_trinket":"FRHoF","ox":"DMG'24","painter_s_supplies":"PHB'24","pale_tincture":"DMG'24","pan_flute":"PHB'24","paper":"PHB'24","parchment":"PHB'24","pepper":"DMG'24","perfume":"PHB'24","pig":"DMG'24","planar_philosopher_trinket":"SatO","platinum":"DMG'24","playing_cards":"PHB'24","poisoner_s_kit":"PHB'24","pole":"PHB'24","portable_ram":"PHB'24","potter_s_tools":"PHB'24","pouch":"PHB'24","prespra":"FRAiF","pride_silk":"EGW","pride_silk_outfit":"EGW","priest_s_pack":"PHB'24","prismari_trinket":"SCC","purple_dragon_knight_trinket":"FRHoF","purple_worm_poison":"DMG'24","quandrix_trinket":"SCC","quiver":"PHB'24","rain_catcher":"ToA","rations":"PHB'24","red_wizard_trinket":"FRHoF","reliquary":"PHB'24","riding_saddle":"PHB'24","robe":"PHB'24","rod":"PHB'24","rope":"PHB'24","sack":"PHB'24","saffron":"DMG'24","salt":"DMG'24","sarlona_trinket":"ERLW","scholar_s_pack":"PHB'24","secondhand_steal_trinket":"BMT","serpent_venom":"DMG'24","shawm":"PHB'24","sheep":"DMG'24","shovel":"PHB'24","signal_whistle":"PHB'24","silk":"DMG'24","silver":"DMG'24","silverquill_trinket":"SCC","smith_s_tools":"PHB'24","snowshoes":"IDRotF","songhorn":"SCAG","soothsalts":"EGW","sprig_of_mistletoe":"PHB'24","spyglass":"PHB'24","stabling_per_day":"PHB'24","string":"PHB'24","tangler_grenade":"WDMM","tantan":"SCAG","tej":"ToA","tent":"PHB'24","theki_root":"EGW","thelarr":"SCAG","thieves_tools":"PHB'24","three_dragon_ante_set":"PHB'24","tinderbox":"PHB'24","tinker_s_tools":"PHB'24","tocken":"SCAG","tome_of_strahd":"CoS","torch":"PHB'24","torpor":"DMG'24","traveler_s_clothes":"PHB'24","trinket":"PHB'24","truth_serum":"DMG'24","ulcrun":"FRAiF","vial":"PHB'24","viol":"PHB'24","wand":"PHB'24","wargong":"SCAG","warm_fungal_clothing":"FRHoF","waterskin":"PHB'24","weaver_s_tools":"PHB'24","wheat":"DMG'24","white_ghost_orchid_seed":"JttRC","willowshade_oil":"EGW","winter_camouflage":"FRHoF","witherbloom_trinket":"SCC","woodcarver_s_tools":"PHB'24","wyvern_poison":"DMG'24","xen_drik_trinket":"ERLW","yahcha":"ToA","yarting":"FRHoF","yellow_death":"FRAiF","yew_wand":"PHB'24","zabou":"ToA","zhentarim_trinket":"FRHoF","zulkoon":"SCAG","au_bejeweled_conclave_trinket":"AU","au_bringers_of_cosmic_dawn_trinket":"AU","au_covenant_of_the_grave_trinket":"AU","au_crucible_keepers_trinket":"AU","au_horizon_weavers_trinket":"AU","au_ninth_quill_trinket":"AU","au_phantasmic_circus_trinket":"AU","au_seers_of_sea_and_sky_trinket":"AU","au_sheltering_hands_trinket":"AU"},"weapons":{"unarmed_strike":"PHB'24","club":"PHB'24","dagger":"PHB'24","greatclub":"PHB'24","handaxe":"PHB'24","javelin":"PHB'24","light_hammer":"PHB'24","mace":"PHB'24","quarterstaff":"PHB'24","sickle":"PHB'24","spear":"PHB'24","dart":"PHB'24","light_crossbow":"PHB'24","shortbow":"PHB'24","sling":"PHB'24","battleaxe":"PHB'24","flail":"PHB'24","glaive":"PHB'24","greataxe":"PHB'24","greatsword":"PHB'24","halberd":"PHB'24","lance":"PHB'24","longsword":"PHB'24","maul":"PHB'24","morningstar":"PHB'24","pike":"PHB'24","rapier":"PHB'24","scimitar":"PHB'24","shortsword":"PHB'24","trident":"PHB'24","warhammer":"PHB'24","war_pick":"PHB'24","whip":"PHB'24","hand_crossbow":"PHB'24","heavy_crossbow":"PHB'24","longbow":"PHB'24","musket":"PHB'24","pistol":"PHB'24","rifle_automatic":"DMG'24","rifle_hunting":"DMG'24","revolver":"DMG'24","pistol_semiautomatic":"DMG'24","shotgun":"DMG'24","rifle_antimatter":"DMG'24","pistol_laser":"DMG'24","rifle_laser":"DMG'24","bone_blade":"XUA25P","flesh_maul":"XUA25P","viscera_launcher":"XUA25P","psychic_blade":"PHB'24","psychic_blade_bonus":"PHB'24","aarakocra_talons":"MPMM","centaur_hooves":"MPMM","tabaxi_claws":"MPMM","dhampir_fangs":"ABH","double_bladed_scimitar":"ERLW","hoopak__melee":"Legacy","hoopak__ranged":"Legacy","oversized_longbow":"WDH","force_demolisher":"EFA","thunder_pulse":"EFA","lightning_launcher":"EFA","greatsword_silver":"PHB'24","longsword_silver":"PHB'24","rapier_silver":"PHB'24","scimitar_silver":"PHB'24","shortsword_silver":"PHB'24","sword":"PHB'24","atgeir":"PHB'24","battleaxe_silver":"PHB'24","bearded_axe":"PHB'24","brass_knuckles":"PHB'24","breidox":"PHB'24","bryntroll":"PHB'24","catchpole":"PHB'24","cavalry_flail":"PHB'24","cavalry_hammer":"PHB'24","cavalry_pick":"PHB'24","chakram":"PHB'24","claymore":"PHB'24","cleaver":"PHB'24","dagger_silver":"PHB'24","dagger_wooden":"PHB'24","double_blade":"PHB'24","double_spear":"PHB'24","elite_rapier":"PHB'24","fighting_chain":"PHB'24","fighting_chain_brutal":"PHB'24","fighting_chain_hook":"PHB'24","fighting_chain_sickle":"PHB'24","gladiator_net":"PHB'24","glaive_silver":"PHB'24","greataxe_silver":"PHB'24","guardian_poleaxe":"PHB'24","halberd_silver":"PHB'24","hand_claws":"PHB'24","handaxe_silver":"PHB'24","javelin_silver":"PHB'24","javelin_wooden":"PHB'24","knightly_lance":"PHB'24","knightly_sword":"PHB'24","lance_silver":"PHB'24","lance_wooden":"PHB'24","military_fork":"PHB'24","morningstar_silver":"PHB'24","morningstar_wooden":"PHB'24","parrying_dagger":"PHB'24","pike_silver":"PHB'24","pike_wooden":"PHB'24","polearm":"PHB'24","punch_knife":"PHB'24","punching_dagger":"PHB'24","rapier_wooden":"PHB'24","returning_club":"PHB'24","sabre":"PHB'24","scythe":"PHB'24","seax":"PHB'24","sheathed_staff":"PHB'24","shortsword_wooden":"PHB'24","sickle_silver":"PHB'24","side_handle_baton":"PHB'24","snaerispear":"PHB'24","spear_silver":"PHB'24","spear_wooden":"PHB'24","steel_jaws":"PHB'24","trident_silver":"PHB'24","trident_wooden":"PHB'24","ulfberht_blade":"PHB'24","war_pick_silver":"PHB'24","war_pick_wooden":"PHB'24","whip_silver":"PHB'24","wrath_axe":"PHB'24","wrath_maul":"PHB'24","arbalest":"PHB'24","assault_rifle":"PHB'24","axe":"PHB'24","blackpowder_pistol":"PHB'24","blackpowder_rifle":"PHB'24","blowgun":"PHB'24","blunderbuss":"PHB'24","blunderbuss_hand":"PHB'24","cannon":"PHB'24","composite_longbow":"PHB'24","composite_shortbow":"PHB'24","dart_silver":"PHB'24","dart_wooden":"PHB'24","double_barrel_shotgun":"PHB'24","dragon_pistol":"PHB'24","dragon_rifle":"PHB'24","flame_bellows":"PHB'24","flare_gun":"PHB'24","flintlock":"PHB'24","gatling_gun":"PHB'24","hammer":"PHB'14","hand_crossbow_wooden_bolts":"PHB'24","handgun":"PHB'24","heavy_crossbow_wooden_bolts":"PHB'24","heavy_hammer":"PHB'24","hooked_shortspear":"OotA","light_crossbow_wooden_bolts":"PHB'24","light_repeating_crossbow":"OotA","longbow_wooden_arrows":"PHB'24","magnum":"PHB'24","mattock":"PHB'24","musket_wooden_bullets":"PHB'24","parlor_gun":"PHB'24","pistol_wooden_bullets":"PHB'24","pump_shotgun":"PHB'24","repeater_crossbow":"PHB'24","repeater_crossbow_hand":"PHB'24","repeater_crossbow_heavy":"PHB'24","repeater_needler":"PHB'24","repeater_slinger":"PHB'24","shortbow_wooden_arrows":"PHB'24","sniper_rifle":"PHB'24","submachine_gun":"PHB'24","yklwa":"ToA","hand_sentira_lens":"PHB'24","hand_tommybow_2":"PHB'24","hand_tommybow_3":"PHB'24","hand_tommybow_4":"PHB'24","hand_tommybow_5":"PHB'24","hand_tommybow_6":"PHB'24","heavy_bayonet":"PHB'24","heavy_sentira_lens":"PHB'24","heavy_tommybow_2":"PHB'24","heavy_tommybow_3":"PHB'24","heavy_tommybow_4":"PHB'24","heavy_tommybow_5":"PHB'24","heavy_tommybow_6":"PHB'24","light_bayonet":"PHB'24","light_sentira_lens":"PHB'24","light_tommybow_2":"PHB'24","light_tommybow_3":"PHB'24","light_tommybow_4":"PHB'24","light_tommybow_5":"PHB'24","light_tommybow_6":"PHB'24","wooden_staff":"PHB'24","automatic_pistol":"DMG'14","boarding_axe":"PHB'24","net":"PHB'24","twinshot_hand_crossbow":"PHB'24","claw":"PHB'24","nunchaku":"PHB'24","tetherhooks":"PHB'24","twinblades":"PHB'24","staff":"PHB'24","bola":"PHB'24","pitchfork":"PHB'24","weighted_chain":"PHB'24","slingshots":"PHB'24","master_of_ceremonies_whip":"PHB'24","rifle":"PHB'24","bloodwood_spear":"PHB'24","hand_tommybow":"PHB'24","heavy_tommybow":"PHB'24","light_tommybow":"PHB'24"},"armour":{"shield":"PHB'24","mage_armor":"PHB'24","padded":"PHB'24","leather":"PHB'24","studded_leather":"PHB'24","hide":"PHB'24","chain_shirt":"PHB'24","scale_mail":"PHB'24","breastplate":"PHB'24","half_plate":"PHB'24","ring_mail":"PHB'24","chain_mail":"PHB'24","splint":"PHB'24","plate":"PHB'24","beinagrind":"PHB'24","double_mail":"PHB'24","hardened_mail_shirt":"PHB'24","walrus_hide":"PHB'24","spiked_armor":"SCAG","leather_corslet":"PHB'24","leather_shirt":"PHB'24","scale_armour":"PHB'24","epachrach_scale_mail":"PHB'24"},"val":{"alexandrite":"DMG'24","amber":"DMG'24","amethyst":"DMG'24","aquamarine":"DMG'24","azurite":"DMG'24","banded_agate":"DMG'24","bejeweled_gold_bracelet":"DMG'24","bejeweled_ivory_drinking_horn_with_gold_filigree":"DMG'24","black_opal":"DMG'24","black_pearl":"DMG'24","black_sapphire":"DMG'24","black_velvet_mask_stitched_with_silver_thread":"DMG'24","bloodstone":"DMG'24","blue_quartz":"DMG'24","blue_sapphire":"DMG'24","blue_spinel":"DMG'24","bottle_stopper_cork_embossed_with_gold_leaf_and_set_with_amethysts":"DMG'24","box_of_turquoise_animal_figurines":"DMG'24","brass_mug_with_jade_inlay":"DMG'24","bronze_crown":"DMG'24","bundle_of_sheet_music_representing_the_lost_dirges_of_a_famous_composer":"DMG'24","canvas_1_sq_yd":"DMG'24","carnelian":"DMG'24","carved_bone_statuette":"DMG'24","carved_ivory_statuette":"DMG'24","carved_wooden_harp_with_ivory_inlay_and_zircon_gems":"DMG'24","ceremonial_gold_armor_with_black_pearls":"DMG'24","chalcedony":"DMG'24","chicken":"DMG'24","chrysoberyl":"DMG'24","chrysoprase":"DMG'24","cinnamon":"DMG'24","citrine":"DMG'24","cloth_of_gold_vestments":"DMG'24","cloves":"DMG'24","copper":"DMG'24","copper_chalice_with_silver_filigree":"DMG'24","coral":"DMG'24","cotton_cloth_1_sq_yd":"DMG'24","cow":"DMG'24","detailed_life_sized_dragonborn_skull_cast_in_electrum":"DMG'24","diamond":"DMG'24","embroidered_glove_set_with_jewel_chips":"DMG'24","embroidered_silk_and_velvet_mantle_set_with_numerous_moonstones":"DMG'24","embroidered_silk_handkerchief":"DMG'24","emerald":"DMG'24","eye_agate":"DMG'24","eye_patch_decorated_with_tiny_blue_sapphires_and_moonstones":"DMG'24","fine_gold_chain_set_with_a_fire_opal":"DMG'24","fire_opal":"DMG'24","flour":"DMG'24","garnet":"DMG'24","gilded_royal_coach_or_funeral_barge":"DMG'24","ginger":"DMG'24","goat":"DMG'24","gold":"DMG'24","gold_birdcage_with_electrum_filigree":"DMG'24","gold_bracelet":"DMG'24","gold_circlet_set_with_four_aquamarines":"DMG'24","gold_comb_shaped_like_a_dragon_with_red_garnets_as_eyes":"DMG'24","gold_cup_set_with_emeralds":"DMG'24","gold_idol":"DMG'24","gold_jewelry_box_with_platinum_filigree":"DMG'24","gold_locket_with_a_painted_portrait_inside":"DMG'24","gold_music_box":"DMG'24","gold_ring_set_with_bloodstones":"DMG'24","gold_statuette_set_with_rubies":"DMG'24","handheld_mirror_set_in_a_painted_wooden_frame":"DMG'24","hematite":"DMG'24","iron":"DMG'24","jacinth":"DMG'24","jade":"DMG'24","jade_game_board_with_gold_playing_pieces":"DMG'24","jasper":"DMG'24","jet":"DMG'24","jeweled_anklet":"DMG'24","jeweled_gold_crown":"DMG'24","jeweled_platinum_ring":"DMG'24","lapis_lazuli":"DMG'24","linen_1_sq_yd":"DMG'24","malachite":"DMG'24","moonstone":"DMG'24","moss_agate":"DMG'24","necklace_string_of_small_pink_pearls":"DMG'24","obsidian":"DMG'24","obsidian_statuette_with_gold_fittings_and_inlay":"DMG'24","old_masterpiece_painting":"DMG'24","onyx":"DMG'24","opal":"DMG'24","ox":"DMG'24","painted_gold_war_mask":"DMG'24","pair_of_engraved_bone_dice":"DMG'24","pearl":"DMG'24","pepper":"DMG'24","peridot":"DMG'24","pig":"DMG'24","platinum":"DMG'24","platinum_bracelet_set_with_an_emerald":"DMG'24","quartz":"DMG'24","rhodochrosite":"DMG'24","ruby":"DMG'24","saffron":"DMG'24","salt":"DMG'24","sardonyx":"DMG'24","set_of_gold_nesting_dolls":"DMG'24","sheep":"DMG'24","silk":"DMG'24","silk_vestments_with_gold_embroidery":"DMG'24","silver":"DMG'24","silver_and_gold_brooch":"DMG'24","silver_chalice_set_with_moonstones":"DMG'24","silver_ewer":"DMG'24","silver_necklace_with_a_gemstone_pendant":"DMG'24","spinel":"DMG'24","star_ruby":"DMG'24","star_sapphire":"DMG'24","star_rose_quartz":"DMG'24","tiger_eye":"DMG'24","topaz":"DMG'24","tourmaline":"DMG'24","turquoise":"DMG'24","well_made_tapestry_that_is_10_feet_by_10_feet":"DMG'24","wheat":"DMG'24","yellow_sapphire":"DMG'24","zircon":"DMG'24"},"mnt":{"airship":"PHB'24","axe_beak":"FRHoF","bombard":"AAG","camel":"PHB'24","carriage":"PHB'24","cart":"PHB'24","chariot":"PHB'24","covered_wagon":"FRHoF","damselfly_ship":"AAG","donkey":"PHB'14","draft_horse":"PHB'24","elephant":"PHB'24","ffolk_sailing_ship":"FRAiF","flying_fish_ship":"AAG","flying_snake":"FRHoF","galley":"PHB'24","hammerhead_ship":"AAG","keelboat":"PHB'24","lamprey_ship":"AAG","living_ship":"AAG","longship":"PHB'24","mastiff":"PHB'24","moorbounder":"EGW","mule":"PHB'24","nautiloid":"AAG","nightspider":"AAG","norlander_longship":"FRAiF","pony":"PHB'24","riding_horse":"PHB'24","rowboat":"PHB'24","rusted_hulk":"FRAiF","sailing_ship":"PHB'24","scorpion_ship":"AAG","shrike_ship":"AAG","skyship":"EGW","sled":"PHB'24","sled_dog":"FRHoF","space_galleon":"AAG","squid_ship":"AAG","star_moth":"AAG","turtle_ship":"AAG","tyrant_ship":"AAG","wagon":"PHB'24","warhorse":"PHB'24","warship":"PHB'24","wasp_ship":"AAG","whaleboat":"FRAiF"}};       // list -> key -> ABV, for entries whose own code 5e.tools does not know (fivetools/source_map.py)
// The book an entry belongs to. list: spells | feats | subclasses | species | backgrounds | gear | weapons | armour | val | mnt
function vaultSrc(list, key, raw) {
  if (raw === 'SRD 5.2') return raw;   // the open-licence content ships tagged with its source
  const m = VAULT_SRC_MAP[list]; if (m && Object.prototype.hasOwnProperty.call(m, key)) return m[key];
  return raw && VAULT_SRC_META[raw] ? raw : (raw || "PHB'24");
}
// May a PLAYER browse this entry? The DM always can; no saved list = everything.
function vaultOk(list, key, raw, kind) { if (isDM) return true; const b = vaultSrc(list, key, raw); if (!vaultKindOk(b, kind || _VK_LIST[list] || list)) return false; return !_vaultSources || !_vaultSources.approved || !!_vaultSources.approved[b]; }
let _vFeatKeys = null;
function vaultOkFeat(f) {
  if (isDM || !f) return true;
  if (!_vFeatKeys || !_vFeatKeys.has(f)) { _vFeatKeys = new Map(); Object.entries(PHB_FEATS).forEach(([k, v]) => _vFeatKeys.set(v, k)); }
  let k = _vFeatKeys.get(f); if (k == null) { const e = Object.entries(PHB_FEATS).find(([, v]) => v.name === f.name); if (!e) return true; k = e[0]; f = e[1]; }
  return vaultOk('feats', k, f.source, _V_OPT_TYPES.has(f.type) ? 'option' : 'feat');
}
function vaultOkSubclass(cls, name) {
  if (isDM) return true;
  const c = String(cls || '').toLowerCase(), n = String(name || '').toLowerCase().trim();
  const e = Object.entries(PHB_SUBCLASSES).find(([k, v]) => k.startsWith(c + '/') && (String(v.name || '').toLowerCase() === n || k === c + '/' + n));
  return !e || vaultOk('subclasses', e[0], e[1].source);
}
// the book a class comes from (sheet classes carry no source of their own; imported ones do)
function vaultClassSrc(k) { const d = PHB_CLASSES[k] || {}; return d.source && (VAULT_SRC_META[d.source] || d._5e) ? d.source : k === 'artificer' ? 'EFA' : k === 'psion' ? 'XUA25PU' : "PHB'24"; }
function vaultOkClass(k) { return isDM || vaultOk('classes', k, vaultClassSrc(k), 'class'); }
// classes a player may pick, always keeping the one already chosen
function vaultClassKeys(keep) { const c = String(keep || '').toLowerCase().trim(); return Object.keys(PHB_CLASSES).filter(k => k === c || vaultOkClass(k)); }
Object.assign(window, { vaultSrc, vaultOk, vaultOkFeat, vaultOkSubclass, vaultOkClass, vaultClassKeys, vaultKindOk });
function vaultSourceName(s) { if (VAULT_SRC_META[s]) return VAULT_SRC_META[s][0] || s; const n = typeof _vBrewName === 'function' && _vBrewName(s); return n ? n[0] : s; }
const _VC = { books: null, tried: false };
function _vCatLoad() { _VC.tried = true; if (!_VC.books) _VC.books = {}; }
// content changed: forget the lists read so far so the new ones are read
function vaultAfterSync() {
  _VC.tried = false; _VC.books = null;
  if (!_VB.loading) { _VB.idx = null; _VB.books = {}; _VB.list = null; _VB.idxTry = false; }
  if (typeof _VR !== 'undefined' && !_VR.loading) { _VR.idx = null; _VR.files = {}; _VR.idxTry = false; }
  try { _V.rows = {}; } catch (e) {}
  if (typeof spLoad === 'function') return spLoad(true);
}
window.vaultAfterSync = vaultAfterSync;
function _vStored(s) {   // are this book's contents stored (in the sheet itself or in a pack)?
  if (VAULT_SRC_META[s] && !(_VC.books && _VC.books[s] && _VC.books[s][2] === 'homebrew')) return true;
  if (_VB.idx && _VB.idx.counts && _VB.idx.counts[s]) return true;
  if (typeof _VR !== 'undefined' && _VR.idx && Object.values(_VR.idx.cats || {}).some(c => c.counts && c.counts[s])) return true;
  if (typeof _SP !== 'undefined' && _SP.idx && Object.values(_SP.idx.kinds || {}).some(k => k.counts && k.counts[s])) return true;
  return false;
}
function _vPending(draftOn) {   // homebrew books turned on whose contents the sync has not stored yet
  if (!_VC.books) return [];
  return Object.keys(_VC.books).filter(a => _VC.books[a][2] === 'homebrew' && draftOn(a) && !_vStored(a));
}
function vaultExtraBrew(s) {
  if (_VC.books && _VC.books[s]) return !!_VC.books[s][4];
  if (typeof _VB === 'undefined') return false;
  const a = _VB.idx && _VB.idx.extra, b = typeof _VR !== 'undefined' && _VR.idx && _VR.idx.extra;
  if (!a && !b) return false;
  if (!_VB.extraSet || _VB.extraSet._a !== a || _VB.extraSet._b !== b) { _VB.extraSet = new Set([...(a || []), ...(b || [])]); _VB.extraSet._a = a; _VB.extraSet._b = b; }
  return _VB.extraSet.has(s);
}
function _vBrewName(s) { const n = (typeof _VB !== 'undefined' && _VB.idx && _VB.idx.names && _VB.idx.names[s]) || (typeof _VR !== 'undefined' && _VR.idx && _VR.idx.names && _VR.idx.names[s]); if (n) return n; const c = typeof _VC !== 'undefined' && _VC.books && _VC.books[s]; return c ? [c[0], c[1], '', c[2]] : null; }
function vaultSourceGroup(s) { if (VAULT_SRC_META[s]) return VAULT_SRC_META[s][1]; const n = typeof _vBrewName === 'function' && _vBrewName(s); return n && n[3] === 'playtest' ? 'playtest' : 'homebrew'; }
const VAULT_LEGACY = { party: 1, keystats: 1, summons: 1, campaigns: 1, admin: 1 };
const VAULT_PLAYER_TABS = ['spells', 'featlib', 'itemlib', 'magic', 'classes', 'species', 'bgs'];
const VAULT_LEGACY_NOTE = { party: 'live HP, rests and the full party cards', keystats: 'the numbers you ask for most, side by side', items: 'add your own items or change any book item', feats: 'custom feats, feat text and what feats grant',
  summons: 'pictures and notes for summoned creatures', campaigns: 'groups, colours and levelling', admin: 'PIN, characters, languages and defaults' };
const VAULT_TABS = [['party', 'Party'], ['chars', 'Characters'], ['spells', 'Spells'], ['featlib', 'Feats'], ['itemlib', 'Items'], ['magic', 'Magic Items'], ['classes', 'Classes'], ['species', 'Species'], ['bgs', 'Backgrounds'], ['keystats', 'Key Stats'], ['summons', 'Summons'], ['campaigns', 'Campaigns'], ['sources', 'Sources'], ['admin', 'Admin']];
const VAULT_RARITIES = ['common', 'uncommon', 'rare', 'very rare', 'legendary', 'artifact', 'primeval vestige', 'var', 'unknown'];
const VAULT_RAR_NOTE = { common: '≈100 GP · level 1+', uncommon: '≈400 GP · level 1+', rare: '≈4,000 GP · level 5+', 'very rare': '≈40,000 GP · level 11+',
  legendary: '≈200,000 GP · level 17+', artifact: 'priceless · one of a kind', var: 'tier depends on the version' };
const VAULT_TYPES = ['Wondrous', 'Variant', 'Weapon', 'Armour', 'Potion', 'Ring', 'Wand', 'Staff', 'Rod', 'Shield', 'Scroll', 'Ammunition', 'Other'];
// One state per library page: { q, sel, open, more, f: {facetId: {value: true}} }
const _V = { tab: 'party', st: {}, rows: {}, srcDraft: null, chars: null, charsErr: null };
function _vS(t) { t = t || _V.tab; return _V.st[t] || (_V.st[t] = { q: '', sel: null, open: {}, more: {}, f: {} }); }
const _vOn = o => Object.keys(o || {}).filter(k => o[k]);
const _vSent = t => { t = String(t || '').replace(/^\s*You gain the following benefits?[.:]?\s*(\|\s*)?/i, '').split(/\n| \| /)[0]; const s = (t.match(/^.{20,}?[.!?](?=\s|$)/) || [t])[0]; return s.length > 170 ? s.slice(0, 167) + '…' : s; };
// A feat's card line: its benefit headings ("Ability Score Increase · Luck Points · Advantage"), not the stock opener.
function _vFeatSum(t) {
  let parts = String(t || '').split(/\n| \| /).map(x => x.replace(/^[•\-\s]+/, '').trim()).filter(Boolean);
  if (parts.length > 1 && /following benefits?[.:]?$/i.test(parts[0])) parts = parts.slice(1);
  const heads = parts.map(x => (x.match(/^([A-Z][^.!?:]{1,40})[.:]\s/) || [])[1]).filter(h => h && h.split(' ').length <= 5 && !/^Repeatable$/i.test(h));
  if (heads.length >= 2) return heads.slice(0, 5).join(' · ') + (heads.length > 5 ? ' …' : '');
  return _vSent(parts.find(x => !/^Repeatable:/i.test(x)) || parts[0] || '');
}
const _vCap = s => String(s || '').replace(/(^|[\s/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const _vStat = (l, v) => `<div class="vt-stat"><div class="vt-sl">${_itE(l)}</div><div class="vt-sv" title="${_itE(v)}">${_itE(v)}</div></div>`;
const _vTag = (t, cls) => `<span class="vt-tag${cls ? ' ' + cls : ''}">${_itE(t)}</span>`;
// Library text: the sheet's own formatter (paragraphs, bold labels, markdown, tables) and its rules links
// (glossary terms, conditions, spells, dice) - the same as the sheet's spell, feat and feature windows.
function _vText(t) {
  t = String(t || ''); if (!t.trim()) return '';
  try {
    if (typeof formatFeatDescHtml === 'function') {
      let h = formatFeatDescHtml(t);
      if (typeof renderInlineFeatureTables === 'function' && /\[TABLE:/.test(h)) { try { h = renderInlineFeatureTables(h); } catch (e) {} }
      if (typeof linkifyGlossaryTerms === 'function') h = linkifyGlossaryTerms(h, _V.curName || '');
      return `<div class="vt-rich">${h}</div>`;
    }
  } catch (e) { console.warn('vault text', e); }
  return _vTextPlain(t);
}
function _vTextPlain(t) {
  return String(t || '').split(/\n{2,}|\n| \| /).filter(p => p.trim()).map(p => {
    const m = p.match(/^([A-Z][^.!?:]{1,48}[.:])\s+(.+)$/s);
    return m && m[1].split(' ').length <= 6 ? `<p><b>${_itE(m[1])}</b> ${_itE(m[2])}</p>` : `<p>${_itE(p)}</p>`;
  }).join('');
}
const _V_PAL = ['#4fb8a8', '#5b8def', '#f0883e', '#e0b341', '#b07cf7', '#e5534b', '#8b949e', '#57ab5a', '#d16d9e', '#39c5cf', '#c69026', '#986ee2', '#6cb6ff', '#f47067'];
const _vHue = n => { let h = 0; for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return _V_PAL[h % _V_PAL.length]; };
const _V_COL = {   // one colour per category, the same on cards, group headings and filter dots
  feat: { origin: '#4fb8a8', general: '#5b8def', style: '#f0883e', epic: '#e0b341', dragonmark: '#b07cf7', path: '#e5534b', 'dark gift': '#8b949e', invocation: '#986ee2', 'class option': '#57ab5a' },
  item: { Weapons: '#e5534b', Armour: '#5b8def', Gear: '#4fb8a8', Valuables: '#e0b341', 'Mounts & Vehicles': '#57ab5a' },
};
const _vSchoolCol = s => (typeof SPELL_SCHOOL_COLORS !== 'undefined' && SPELL_SCHOOL_COLORS[s]) || '#8a8a92';
const _vClassCol = k => { const i = Object.keys(PHB_CLASSES).indexOf(k); return i >= 0 ? _V_PAL[i % _V_PAL.length] : _vHue(k); };
const VAULT_PICS = {};   // pictures for library pages: none bundled in the public edition
const _vPic = (kind, key) => '';
const _vImg = (url, cls) => url ? `<img class="${cls || ''}" loading="lazy" decoding="async" src="${_itE(url)}" onerror="this.remove()">` : '';
// Spell cards show the sheet's own spell glyph (the open character's style, else the DM's class default).
const _vGlyphCache = {};
function _vSpellSvg(d) {
  try { const p = resolveSpellGlyphPrefs(), k = d.key + '|' + p.style + '|' + p.format;
    if (!(k in _vGlyphCache)) _vGlyphCache[k] = (d.name === 'Wish' ? null : SpellGlyph.render(d, p.style, p.format)) || '';
    return _vGlyphCache[k] || (d.name === 'Wish' ? SpellGlyph.render(d, p.style, p.format) || '' : ''); } catch (e) { return ''; }
}
// DM text edits (the old Feat Editor): the Vault shows the edited text and offers the same pencil.
const _vOv = (key, text) => (typeof getEffectiveText === 'function' ? getEffectiveText(key, text) : text) || '';
const _vEdited = key => typeof _dmTextOverrides !== 'undefined' && !!String(_dmTextOverrides[key] || '').trim();
const _vEditBtn = (key, name, label) => isDM ? `<button class="vt-edit" title="Edit this text for everyone" data-k="${_itE(key)}" data-n="${_itE(name)}" onclick="event.preventDefault();event.stopPropagation();dmEditFeatText(this.dataset.k,this.dataset.n)">${label || '✎'}</button>` : '';
function _vHideBtn(key, name) {
  if (!isDM || typeof currentChar === 'undefined' || !currentChar || typeof dmIsFeatureHiddenForCharacter !== 'function') return '';
  const hid = dmIsFeatureHiddenForCharacter(key), who = currentChar.charName || currentChar.name || 'this character';
  return `<button class="vt-edit${hid ? ' on' : ''}" title="${hid ? 'Show again for ' : 'Hide for '}${_itE(who)}" data-k="${_itE(key)}" data-n="${_itE(name)}" onclick="event.preventDefault();event.stopPropagation();dmToggleFeatureHiddenForCharacter(this.dataset.k,this.dataset.n);setTimeout(()=>vaultDraw('detail'),50)">${hid ? 'hidden' : 'hide'}</button>`;
}
function _vFeatures(L, keyOf) {
  const by = {}; (L || []).forEach(f => { (by[f.level || 0] = by[f.level || 0] || []).push(f); });
  return Object.keys(by).sort((a, b) => a - b).map(lv => `<div class="vt-fh" style="margin-top:14px">${+lv ? 'Level ' + lv : 'Features'}</div>` +
    by[lv].map(f => { const k = keyOf ? keyOf(f) : null;
      return `<details class="vt-ver"><summary>${_itE(f.name)}${k && _vEdited(k) ? ' <span class="vt-tag vt-ch">DM edited</span>' : ''}<span class="vt-fbtns">${k ? _vEditBtn(k, f.name) + _vHideBtn(k, f.name) : ''}</span></summary>${_vText(k ? _vOv(k, f.desc) : f.desc)}</details>`; }).join('')).join('');
}
// Spell glyphs on cards: each is drawn once (in idle time) and shown as an image, so scrolling only moves pictures.
// A glyph is ~55 KB of SVG with blur filters; dozens of live ones on screen made the Spells page lag.
const _vGlyphUrl = new Map(); let _vGlyphQ = [], _vGlyphBusy = false;
function _vGlyphKey(d) { let p = {}; try { p = resolveSpellGlyphPrefs(); } catch (e) {} return d.key + '|' + p.style + '|' + p.format; }
function _vGlyphImg(d) { const k = _vGlyphKey(d), u = _vGlyphUrl.get(k);
  return `<img class="vt-gl" data-gk="${_itE(k)}" data-sk="${_itE(d.key)}" decoding="async" alt="" ${u ? `src="${u}"` : ''}>`; }
function _vGlyphPump() {
  if (_vGlyphBusy) return; _vGlyphBusy = true;
  const run = deadline => {
    const imgs = [...document.querySelectorAll('#vault-root img.vt-gl:not([src])')];
    let n = 0;
    for (const img of imgs) {
      if (deadline && deadline.timeRemaining && deadline.timeRemaining() < 3 && n) break;
      if (n++ > 12) break;
      const k = img.dataset.gk; let u = _vGlyphUrl.get(k);
      if (!u) { const d = PHB_SPELL_LIST.find(s => s.key === img.dataset.sk); const svg = d ? _vSpellSvg(d) : '';
        u = svg ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })) : 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; _vGlyphUrl.set(k, u); }
      document.querySelectorAll(`#vault-root img.vt-gl[data-gk="${CSS.escape(k)}"]:not([src])`).forEach(i => { i.src = u; });
    }
    if (document.querySelector('#vault-root img.vt-gl:not([src])')) (window.requestIdleCallback || (f => setTimeout(f, 16)))(run, { timeout: 120 }); else _vGlyphBusy = false;
  };
  (window.requestIdleCallback || (f => setTimeout(f, 0)))(run, { timeout: 60 });
}
function _vIcon(r, size) { return r.thumb ? itemThumbImg(r.thumb, size) || '' : r.gl ? _vGlyphImg(r.gl) : r.svg ? r.svg() : r.pic ? _vImg(r.pic) : ''; }
function _vHead(r, glyph, col, sub) {
  col = r.col || col;
  return `<div class="vt-dhead"><div class="vt-dico" data-g="${glyph}" style="border-color:${col}66;color:${col}">${_vIcon(r, 52)}</div>
      <div style="min-width:0;flex:1"><div class="vt-dname">${_itE(r.name)}</div><div class="vt-type">${_itE(sub)}</div></div>
      <button class="vt-x" onclick="vaultSelect(null)" title="Close">✕</button></div>`;
}
function _vCardShell(r, glyph, col, sub, body, tags, right) {
  const st = _vS(); col = r.col || col;
  if (_V.tab !== 'magic' && r.f.src && _vaultSources && !_vaultSources.approved[r.f.src[0]]) tags = (tags || '') + '<span class="vt-tag vt-hid" title="Players cannot browse this book">DM only</span>';
  if (r.ov && _vEdited(r.ov)) tags = (tags || '') + '<span class="vt-tag vt-ch">DM edited</span>';
  if (r.pstate && _vPk()) tags = `<span class="vt-tag vt-have">✓ ${_itE(r.pstate)}</span>` + (tags || '');
  return `<div class="vt-card${st.sel === r.key ? ' sel' : ''}" data-k="${_itE(r.key)}" style="--c:${col}" onclick="vaultSelect(this.dataset.k)">
    <div class="vt-chead"><div class="vt-ico" data-g="${glyph}" style="border-color:${col}55;color:${col}">${_vIcon(r, 30)}</div>
      <div style="min-width:0"><div class="vt-name">${_itE(r.name)}</div><div class="vt-type">${_itE(sub)}</div></div></div>
    ${body}<div class="vt-tags">${tags || ''}${right ? `<span class="vt-wt">${_itE(right)}</span>` : ''}</div></div>`;
}
const _vSrcFacet = { id: 'src', label: 'Sources', kind: 'src' };

// ───────── Magic Items ─────────
function _vRar(d) { const r = String((typeof getEffectiveItemRarity === 'function' ? getEffectiveItemRarity(d) : d.rarity) || 'unknown').toLowerCase(); return r === 'varies' ? 'var' : VAULT_RARITIES.includes(r) ? r : 'unknown'; }
function _vTypes(d) {
  const t = String(d.type || '').toLowerCase(), out = [];
  if ((d.bases && d.bases.length) || /generic variant/i.test(d.csvType || '')) out.push('Variant');
  if (d.isAmmo || /^ammunition/.test(t)) out.push('Ammunition');
  else if (/^staff/.test(t)) out.push('Staff');
  else if (/^shield/.test(t) || /\(shield\)/.test(t)) out.push('Shield');
  else if (d.isWeapon || /^weapon/.test(t)) out.push('Weapon');
  else if (d.isArmour || /^armou?r/.test(t)) out.push('Armour');
  else if (/^potion/.test(t)) out.push('Potion');
  else if (/^ring/.test(t)) out.push('Ring');
  else if (/^wand/.test(t)) out.push('Wand');
  else if (/^rod/.test(t)) out.push('Rod');
  else if (/^scroll/.test(t)) out.push('Scroll');
  else if (/^wondrous/.test(t) || !t) out.push('Wondrous');
  else out.push('Other');
  return out;
}
const _V_GLYPH = { Weapon: '⚔', Armour: '🛡', Shield: '🛡', Potion: '🧪', Ring: '💍', Wand: '🪄', Staff: '🪄', Rod: '🪄', Scroll: '📜', Ammunition: '➶', Wondrous: '✦', Other: '✦', Variant: '✦' };
function _vMagicRow(d) {
  const vs = d.versions || [], text = (d.desc || '') + ' ' + vs.map(v => v.desc || '').join(' ');
  const ch = d.charges || (vs.find(v => v.charges) || {}).charges || null;
  const sp = (d.grantedSpells && d.grantedSpells.length ? d.grantedSpells : (vs.find(v => v.grantedSpells && v.grantedSpells.length) || {}).grantedSpells) || [];
  const has = [];
  if (ch) has.push('Charges');
  if (sp.length) has.push('Spells');
  if (/\bsentien(t|ce)\b/i.test(text)) has.push('Sentience');
  if (/\bcurse[ds]?\b/i.test(text)) has.push('A curse');
  if (vs.length) has.push('Versions');
  const types = _vTypes(d), rar = _vRar(d);
  return { d, key: d.key, name: d.name, group: rar, col: RARITY_COLOURS[rar] || '#8b949e', thumb: d.key, ch, sp, types, glyph: _V_GLYPH[types.find(t => t !== 'Variant') || 'Variant'] || '✦',
    f: { dm: [typeof _dmItemOverrides !== 'undefined' && _dmItemOverrides[d.key] ? 'Added or edited by you' : null, d.dmOnly ? 'DM only' : null, d.homebrew ? 'Homebrew' : null].filter(Boolean), src: [vaultSourceOf(d)], rar: [rar], att: [!d.attunement ? 'Not needed' : (d.attuneReq || d.attunementNote) ? 'Only for some' : 'Needed'], has, type: types },
    search: (d.name + ' ' + (d.type || '') + ' ' + (typeof _itSearchText === 'function' ? _itSearchText(d) : '')).toLowerCase(), body: () => text };
}
function _vMagicSummary(r) {
  const d = r.d, bits = [];
  try { const F = d.fx && d.fx.p ? itemFxSummary(d.fx.p) : []; if (F.length) bits.push(F.slice(0, 2).join(' · ')); } catch (e) {}
  if (!bits.length && d.effects) { const e = d.effects; if (e.weaponBonus && e.weaponBonus !== 'variable') bits.push(`+${e.weaponBonus} attack & damage`); if (e.acBonus) bits.push(`+${e.acBonus} AC`); }
  if (r.sp.length) bits.push(r.sp.length <= 2 ? 'Cast ' + r.sp.map(s => s.spellName).join(', ') : `Casts ${r.sp.length} spells`);
  if (bits.length) return `<div class="vt-sum vt-mono">${_itE(bits.join(' · '))}</div>`;
  return `<div class="vt-sum">${_itE(_vSent(d.desc || (d.versions && d.versions[0] && d.versions[0].desc)))}</div>`;
}
const VAULT_MAGIC = {
  title: 'Magic items', noun: 'items',
  rows() { if (typeof ensureMagicItems === 'function') ensureMagicItems(); return getEffectiveMagicItemsCatalog().map(_vMagicRow); },
  groups: VAULT_RARITIES, groupLabel: g => rarityLabel(g), groupNote: g => VAULT_RAR_NOTE[g] || '', groupColour: g => RARITY_COLOURS[g] || '#999',
  facets: [_vSrcFacet, { id: 'rar', label: 'Rarity', values: VAULT_RARITIES, dot: v => RARITY_COLOURS[v] || '#999', name: v => rarityLabel(v) },
    { id: 'att', label: 'Attunement', values: ['Not needed', 'Needed', 'Only for some'] }, { id: 'has', label: 'Has', values: ['Charges', 'Spells', 'Sentience', 'A curse', 'Versions'], every: true },
    { id: 'type', label: 'Type', values: VAULT_TYPES }, { id: 'dm', label: 'DM', values: ['Added or edited by you', 'DM only', 'Homebrew'], every: true, dmOnly: true }],
  card(r) {
    const d = r.d, tags = [];
    if (d.attunement) tags.push(_vTag('Attune' + (d.attuneReq && d.attuneReq.classes && d.attuneReq.classes.length ? ' · ' + d.attuneReq.classes.join(', ') : ''), 'vt-att'));
    if (r.ch && r.ch.max) tags.push(_vTag(r.ch.max + ' charges', 'vt-ch'));
    if (r.f.has.includes('Sentience')) tags.push(_vTag('Sentient'));
    if (d.homebrew) tags.push(_vTag('Homebrew'));
    if (!vaultSourceOk(d)) tags.push('<span class="vt-tag vt-hid" title="Players cannot browse this book">DM only</span>');
    return _vCardShell(r, r.glyph, RARITY_COLOURS[r.group] || 'var(--text3)', (d.type || 'wondrous item') + ' · ' + r.f.src[0], _vMagicSummary(r), tags.join(''), d.weight);
  },
  detail(r) {
    const d = r.d, col = RARITY_COLOURS[r.group] || 'var(--text3)', k = _itE(r.key), stats = [];
    if (r.ch) { stats.push(_vStat('Charges', r.ch.max != null ? r.ch.max : '—')); stats.push(_vStat(r.ch.recovery ? 'At ' + r.ch.recovery : 'Recharge', r.ch.recoveryNote ? r.ch.recoveryNote.replace(/^regains\s*/i, '+') : (r.ch.recovery ? 'all' : '—'))); }
    stats.push(_vStat('Weight', d.weight || '—')); if (d.value) stats.push(_vStat('Value', d.value));
    let fx = []; try { fx = d.fx && d.fx.p ? itemFxSummary(d.fx.p) : []; } catch (e) {}
    const vs = d.versions || [];
    return _vHead(r, r.glyph, col, (d.type || 'wondrous item') + ' · ' + vaultSourceName(r.f.src[0]) + (d.page && !d.homebrew ? ' p.' + d.page : '')) +
    `<div class="vt-pills"><span class="vt-pill" style="color:${col};border-color:${col}66">● ${_itE(rarityLabel(r.group))}</span>
      ${d.attunement ? `<span class="vt-pill vt-att">Attunement${d.attuneReq && d.attuneReq.text ? ' · ' + _itE(d.attuneReq.text) : d.attunementNote ? ' · ' + _itE(d.attunementNote) : ''}</span>` : ''}
      ${!vaultSourceOk(d) ? '<span class="vt-pill vt-hid">DM only: book not approved for players</span>' : ''}</div>
    <div class="vt-stats">${stats.join('')}</div>
    <div class="vt-dbody">
      ${fx.length ? `<div class="vt-onsheet"><b>On the sheet:</b> ${_itE(fx.join(' · '))}</div>` : ''}
      ${r.sp.length ? `<div class="vt-onsheet"><b>Casts:</b> ${_itE(r.sp.map(s => s.spellName).join(', '))}</div>` : ''}
      ${_vText(d.desc)}
      ${vs.length ? `<div class="vt-fh" style="margin-top:14px">Versions (${vs.length})</div>` + vs.map(v => `<details class="vt-ver"><summary>${_itE(v.name || v.label || v.id)}${v.rarity ? ` <span style="color:${RARITY_COLOURS[String(v.rarity).toLowerCase()] || 'inherit'}">· ${_itE(rarityLabel(v.rarity))}</span>` : ''}</summary>${_vText(v.desc)}</details>`).join('') : ''}
      ${d.bases && d.bases.length ? (d.bases.length > 12 ? `<details class="vt-ver" style="margin-top:12px"><summary>Fits ${d.bases.length} weapon or armour types</summary><p style="color:var(--text3)">${_itE(d.bases.join(', '))}</p></details>` : `<div class="vt-fh" style="margin-top:14px">Fits (${d.bases.length})</div><p style="color:var(--text3)">${_itE(d.bases.join(', '))}</p>`) : ''}
    </div>
    <div class="vt-dfoot"><button class="vt-give" data-k="${k}" onclick="openGrantItemModal(this.dataset.k,'magic')">Give to a character…</button>
      <button class="tbtn" data-k="${k}" onclick="openMagicItemDetailModal(this.dataset.k)">Full window</button>
      <button class="tbtn" data-k="${k}" onclick="openDMCatalogItemModal(this.dataset.k)">Edit</button></div>`;
  },
};

// ───────── Items (weapons, armour, gear, valuables, mounts and vehicles) ─────────
const _vDmg = w => w.damage ? `${w.damage.count || 1}d${w.damage.die} ${w.damage.type || ''}`.replace('1d1 ', '1 ') : '';
const VAULT_ITEMS = {
  title: 'Items', noun: 'items',
  rows() {
    const R = [], add = (kind, grant, glyph, L, cat, sum, lst) => L.forEach(d => R.push({ d, col: _V_COL.item[kind], key: kind + ':' + d.key, ikey: grant === 'gear' ? d.name : d.key,   // the grant window takes gear by name
      name: d.name, group: kind, grant, glyph, thumb: d.key, sum: sum(d),
      f: { src: [vaultSrc(lst, d.key, d.source)], kind: [kind], cat: [cat(d)], has: [d.baseOnly ? 'Magic item base only' : null, d.mastery ? 'Mastery' : null, d.stealthDisadv ? 'Stealth disadvantage' : null].filter(Boolean) },
      search: (d.name + ' ' + cat(d) + ' ' + (Array.isArray(d.properties) ? d.properties.join(' ') : '')).toLowerCase(), body: () => d.desc || '' }));
    add('Weapons', 'weapon', '⚔', PHB_WEAPONS, d => `${d.type || ''} ${_vCap(d.list || '')}`.trim(), d => [_vDmg(d), (d.properties || []).map(p => String(p).replace(/_/g, ' ')).join(', '), d.mastery ? 'mastery: ' + String(d.mastery).replace(/_/g, ' ') : ''].filter(Boolean).join(' · '), 'weapons');
    add('Armour', 'armor', '🛡', PHB_ARMOUR, d => _vCap(d.type || '') + (d.type === 'shield' ? '' : ' armour'), d => [`AC ${d.type === 'shield' ? '+' : ''}${d.ac}`, d.strReq ? 'Str ' + d.strReq : '', d.stealthDisadv ? 'Stealth disadvantage' : ''].filter(Boolean).join(' · '), 'armour');
    add('Gear', 'gear', '🎒', PHB_GEAR, d => d.category || 'Other', d => '', 'gear');
    add('Valuables', 'valuable', '💎', VALUABLES_CATALOG, d => d.category || 'Other', d => '', 'val');
    add('Mounts & Vehicles', 'mount', '🐎', MOUNTS_VEHICLES_CATALOG, d => d.category || 'Other', d => '', 'mnt');
    return R;
  },
  groups: ['Weapons', 'Armour', 'Gear', 'Valuables', 'Mounts & Vehicles'], groupColour: g => _V_COL.item[g] || 'var(--accent)',
  facets: [_vSrcFacet, { id: 'kind', label: 'Kind', values: ['Weapons', 'Armour', 'Gear', 'Valuables', 'Mounts & Vehicles'], dot: v => _V_COL.item[v] }, { id: 'cat', label: 'Category' }, { id: 'has', label: 'Has', values: ['Mastery', 'Stealth disadvantage', 'Magic item base only'], every: true }],
  card(r) { const d = r.d; return _vCardShell(r, r.glyph, 'var(--accent)', r.f.cat[0] + ' · ' + r.f.src[0], r.sum ? `<div class="vt-sum vt-mono">${_itE(r.sum)}</div>` : `<div class="vt-sum">${_itE(_vSent(d.desc))}</div>`, d.value ? _vTag(d.value) : '', d.weight); },
  detail(r) {
    const d = r.d, stats = [];
    if (r.group === 'Weapons') { stats.push(_vStat('Damage', _vDmg(d) || '—')); stats.push(_vStat('Range', d.range || '—')); }
    if (r.group === 'Armour') stats.push(_vStat('AC', (d.type === 'shield' ? '+' : '') + d.ac));
    stats.push(_vStat('Value', d.value || '—')); stats.push(_vStat('Weight', d.weight || '—'));
    return _vHead(r, r.glyph, 'var(--accent)', r.f.cat[0] + ' · ' + vaultSourceName(r.f.src[0])) + `<div class="vt-stats" style="padding-top:4px">${stats.join('')}</div>
    <div class="vt-dbody">${r.sum ? `<div class="vt-onsheet">${_itE(r.sum)}</div>` : ''}${d.mastery_desc ? `<p><b>Mastery (${_itE(_vCap(String(d.mastery).replace(/_/g, ' ')))}).</b> ${_itE(d.mastery_desc)}</p>` : ''}${_vText(d.desc) || (r.sum ? '' : '<p style="color:var(--text3)">No description.</p>')}
      ${d.special_desc ? _vText(d.special_desc) : ''}${d.baseOnly ? '<p style="color:var(--text3)">Only used as the base of magic items; not in the players\' plain weapon list.</p>' : ''}</div>
    <div class="vt-dfoot"><button class="vt-give" data-k="${_itE(r.ikey)}" data-t="${r.grant}" onclick="openGrantItemModal(this.dataset.k,this.dataset.t)">Give to a character…</button></div>`;
  },
};

// ───────── Spells ─────────
const _V_LVL = ['Cantrip', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
const _vTime = t => /bns/.test(t) ? 'Bonus action' : /rea/.test(t) ? 'Reaction' : /^1 a/.test(t) ? 'Action' : 'Longer';
const VAULT_SPELLS = {
  title: 'Spells', noun: 'spells', chunk: 48,   // each card draws a glyph: smaller helpings keep scrolling smooth
  rows() { return PHB_SPELL_LIST.map(d => ({ d, key: d.key, name: d.name, group: _V_LVL[d.level] || 'Cantrip', glyph: '✨', col: _vSchoolCol(d.school), gl: d, svg: () => _vSpellSvg(d), ov: 'spell:' + d.key,
    f: { src: [vaultSrc('spells', d.key, d.source)], lvl: [_V_LVL[d.level] || 'Cantrip'], school: [d.school || 'Unknown'], cls: (d.classes || []).map(_vCap), time: [_vTime(d.time || '')],
      has: [d.conc ? 'Concentration' : null, d.ritual ? 'Ritual' : null, (d.tags || []).includes('aoe') ? 'Area' : null, (d.tags || []).includes('atk') ? 'Attack roll' : null, d.material ? 'Material component' : null].filter(Boolean) },
    search: (d.name + ' ' + (d.school || '')).toLowerCase(), body: () => (d.descFull || d.desc || '') })); },
  groups: _V_LVL, groupLabel: g => g === 'Cantrip' ? 'Cantrips' : g + ' level', groupColour: () => 'var(--accent)',
  facets: [_vSrcFacet, { id: 'lvl', label: 'Level', values: _V_LVL }, { id: 'school', label: 'School', dot: _vSchoolCol }, { id: 'cls', label: 'Class' }, { id: 'time', label: 'Casting time', values: ['Action', 'Bonus action', 'Reaction', 'Longer'] },
    { id: 'has', label: 'Has', values: ['Concentration', 'Ritual', 'Area', 'Attack roll', 'Material component'], every: true }],
  card(r) { const d = r.d; return _vCardShell(r, '✨', 'var(--accent)', (d.school || '') + ' · ' + r.f.src[0], `<div class="vt-sum">${_itE(d.desc || _vSent(d.descFull))}</div>`,
    (d.conc ? _vTag('Conc.', 'vt-att') : '') + (d.ritual ? _vTag('Ritual', 'vt-ch') : ''), [d.time, d.range].filter(Boolean).join(' · ')); },
  detail(r) {
    const d = r.d;
    return _vHead(r, '✨', 'var(--accent)', (d.level ? _V_LVL[d.level] + '-level ' : '') + (d.school || '') + (d.level ? '' : ' cantrip') + ' · ' + vaultSourceName(r.f.src[0])) +
    `<div class="vt-pills">${d.conc ? '<span class="vt-pill vt-att">Concentration</span>' : ''}${d.ritual ? '<span class="vt-pill">Ritual</span>' : ''}${(d.classes || []).map(c => `<span class="vt-pill">${_itE(c)}</span>`).join('')}</div>
    <div class="vt-stats">${_vStat('Time', d.time || '—')}${_vStat('Range', d.range || '—')}${_vStat('Duration', d.duration || '—')}${_vStat('Comp.', d.components || '—')}</div>
    <div class="vt-dbody">${d.material ? `<p style="color:var(--text3)"><b>Material:</b> ${_itE(d.material)}</p>` : ''}${r.svg() ? `<div class="vt-bigglyph" style="color:${r.col}">${r.svg()}</div>` : ''}${d.desc ? `<div class="vt-onsheet">${_itE(d.desc)}</div>` : ''}${_vText(_vOv(r.ov, d.descFull || d.desc))}</div>
    <div class="vt-dfoot"><button class="vt-give" data-k="${_itE(d.key)}" data-n="${_itE(d.name)}" onclick="openSpellDetailModal(this.dataset.k,this.dataset.n)">Full window</button>${_vEditBtn(r.ov, d.name, 'Edit text')}</div>`;
  },
};

// ───────── Feats ─────────
const _V_FEAT_TYPES = ['origin', 'general', 'style', 'epic', 'dragonmark', 'path', 'dark gift', 'invocation', 'class option'];
const VAULT_FEATS = {
  title: 'Feats', noun: 'feats and options',
  rows() {
    const R = Object.entries(PHB_FEATS).map(([k, d]) => ({ d, key: k, name: d.name, group: d.type || 'general', glyph: '🏅', col: _V_COL.feat[d.type || 'general'] || _vHue(d.type), pic: _vPic('feats', k), ov: 'feat:' + d.name, feat: true,
      f: { src: [d._cf ? 'Homebrew' : vaultSrc('feats', k, d.source)], type: [d.type || 'general'], has: [d.prereq ? 'Prerequisite' : null, d.asi && Object.keys(d.asi).length ? 'Ability score increase' : null, d.usages ? 'Limited uses' : null, d.skills && d.skills.length ? 'Skills' : null, d._cf ? 'Made by the DM' : null, _vEdited('feat:' + d.name) ? 'Edited by the DM' : null].filter(Boolean) },
      search: (d.name + ' ' + (d.prereq || '')).toLowerCase(), body: () => _vOv('feat:' + d.name, d.desc) }));
    const extra = (rows, type, glyph) => (rows || []).forEach(x => R.push({ d: { name: x.name, desc: x.desc, prereq: x.prereq, type }, key: x.overrideKey, name: x.name, group: type, glyph, col: _V_COL.feat[type], ov: x.overrideKey,
      f: { src: ["PHB'24"], type: [type], has: [x.prereq ? 'Prerequisite' : null, _vEdited(x.overrideKey) ? 'Edited by the DM' : null].filter(Boolean) }, search: (x.name + ' ' + (x.prereq || '')).toLowerCase(), body: () => _vOv(x.overrideKey, x.desc) }));
    try { extra(_dmGetAllInvocationRows(), 'invocation', '👁'); } catch (e) {}
    try { extra(_dmGetAllClassChoiceRows(), 'class option', '🔀'); } catch (e) {}
    return R;
  },
  groups: _V_FEAT_TYPES, groupLabel: g => g === 'invocation' ? 'Eldritch invocations' : g === 'class option' ? 'Class options' : _vCap(g) + ' feats', groupColour: g => _V_COL.feat[g] || _vHue(g),
  facets: [_vSrcFacet, { id: 'type', label: 'Type', values: _V_FEAT_TYPES, name: _vCap, dot: v => _V_COL.feat[v] || _vHue(v) }, { id: 'has', label: 'Has', values: ['Prerequisite', 'Ability score increase', 'Limited uses', 'Skills', 'Made by the DM', 'Edited by the DM'], every: true }],
  tools() { return '<button class="tbtn" onclick="cfOpenEditor()">+ New feat</button>'; },
  card(r) { const d = r.d; return _vCardShell(r, r.glyph, r.col, _vCap(d.type || 'general') + ' · ' + r.f.src[0], `<div class="vt-sum">${_itE(_vFeatSum(_vOv(r.ov, d.desc)))}</div>`, (d.prereq ? _vTag(d.prereq.length > 34 ? 'Prerequisite' : d.prereq, 'vt-att') : '') + (d.usages ? _vTag('Limited uses', 'vt-ch') : '') + (d._cf ? _vTag('DM') : '')); },
  detail(r) {
    const d = r.d, who = typeof currentChar !== 'undefined' && currentChar ? (currentChar.charName || currentChar.name) : null;
    const has = r.feat && who && typeof hasFeat === 'function' && hasFeat(d.name);
    return _vHead(r, r.glyph, r.col, (r.feat ? _vCap(d.type || 'general') + ' feat' : r.group === 'invocation' ? 'Eldritch invocation' : 'Class option') + ' · ' + vaultSourceName(r.f.src[0]) + (d.page ? ' p.' + d.page : '')) +
    `<div class="vt-pills">${d.prereq ? `<span class="vt-pill vt-att">${_itE(d.prereq)}</span>` : ''}${d.minLevel ? `<span class="vt-pill">Level ${_itE(d.minLevel)}+</span>` : ''}${d.usages ? `<span class="vt-pill">${_itE(String(d.usages).replace(/_/g, ' '))} / ${_itE(d.recovery || 'rest')}</span>` : ''}${_vEdited(r.ov) ? '<span class="vt-pill vt-ch">DM edited</span>' : ''}</div>
    <div class="vt-dbody" style="border-top:1px solid var(--border)">${_vImg(r.pic, 'vt-big')}${_vText(_vOv(r.ov, d.desc))}</div>
    <div class="vt-dfoot">${!r.feat ? '' : !who ? '<span style="font-size:12px;color:var(--text3);flex:1">Open a character to give this feat.</span>'
        : has ? `<button class="vt-give vt-danger" data-n="${_itE(d.name)}" onclick="dmRemoveFeatFromCharacter(this.dataset.n);setTimeout(()=>vaultDraw('detail'),80)">Remove from ${_itE(who)}</button>`
        : `<button class="vt-give" data-n="${_itE(d.name)}" onclick="dmGrantFeatToCharacter(this.dataset.n);setTimeout(()=>vaultDraw('detail'),80)">Give to ${_itE(who)}</button>`}
      ${d._cf ? `<button class="tbtn" data-k="${_itE(r.key)}" onclick="cfOpenEditor(this.dataset.k)">Edit feat</button>` : _vEditBtn(r.ov, d.name, 'Edit text')}</div>`;
  },
};

// ───────── Classes and subclasses ─────────
const _vCaster = d => d.spellcasting && d.spellcasting.type && d.spellcasting.type !== 'none' ? _vCap(d.spellcasting.type) + ' caster' : 'No spellcasting';
// Subclass bonus spells, read the way the sheet reads them (getSubclassBonusSpells): a list of spell keys, each
// unlocked at the class level that can cast its spell level (subclassSpellMinClassLevel), names from the spell list.
function _vBonusList(subKey, keys) {
  const ck = subKey.split('/')[0], c = PHB_CLASSES[ck] || {}, cast = (c.spellcasting && c.spellcasting.type) || 'full', d = PHB_SUBCLASSES[subKey] || {};
  const start = Math.min(3, ...(d.features || []).map(f => f.level || 3));
  return (keys || []).map(raw => { const sp = PHB_SPELL_LIST.find(s => s.key === raw) || PHB_SPELL_LIST.find(s => s.name.toLowerCase() === String(raw).toLowerCase()) || PHB_SPELL_LIST.find(s => s.key === String(raw).toLowerCase().replace(/[^a-z0-9_]/g, '_'));
    const lv = sp ? sp.level : 1, min = (start === 1 && cast === 'full') ? Math.max(1, lv * 2 - 1) : (typeof subclassSpellMinClassLevel === 'function' ? subclassSpellMinClassLevel(lv, cast) : lv * 2 - 1);
    return { key: sp ? sp.key : raw, name: sp ? sp.name : String(raw).replace(/_/g, ' ').replace(/\b\w/g, x => x.toUpperCase()), min, sp }; });
}
function _vBonusSpellsHtml(subKey, d) {
  const block = (L, title) => { if (!L.length) return ''; const by = {}; L.forEach(x => (by[x.min] = by[x.min] || []).push(x));
    return (title ? `<p style="margin:8px 0 2px"><i>${_itE(title)}</i></p>` : '') + Object.keys(by).sort((a, b) => a - b).map(m => `<p><b>${_itE((PHB_CLASSES[subKey.split('/')[0]] || {}).name || 'Class')} ${m}.</b> ${by[m].map(x => x.sp ? `<a class="vt-wl" data-k="${_itE(x.key)}" onclick="vaultPeek('spells',this.dataset.k)">${_itE(x.name)}</a>` : _itE(x.name)).join(', ')}</p>`).join(''); };
  let h = Array.isArray(d.bonusSpells) ? block(_vBonusList(subKey, d.bonusSpells)) : '';
  if (d.bonusSpellsByChoice) h += Object.entries(d.bonusSpellsByChoice).map(([k, L]) => block(_vBonusList(subKey, L), 'If you choose ' + _vCap(k))).join('');
  return h;
}
const VAULT_CLASSES = {
  title: 'Classes', noun: 'classes',
  rows() {
    const R = [];
    Object.entries(PHB_CLASSES).forEach(([k, d]) => R.push({ d, key: k, name: d.name, group: '~classes', ck: k, glyph: '🎓', cls: true, col: _vClassCol(k), pic: _vPic('classes', k),
      f: { src: [vaultClassSrc(k)], cls: [d.name], cast: [_vCaster(d)] },
      search: d.name.toLowerCase(), body: () => (d.features || []).map(f => f.name + ' ' + f.desc).join(' ') }));
    Object.entries(PHB_SUBCLASSES).forEach(([k, d]) => { const ck = k.split('/')[0], c = PHB_CLASSES[ck]; R.push({ d, key: k, name: d.name, group: ck, ck, glyph: '📘', parent: c, col: _vClassCol(ck), pic: _vPic('subclasses', k),
      f: { src: [vaultSrc('subclasses', k, d.source)], cls: [c ? c.name : _vCap(ck)], cast: [d.bonusSpells ? 'Bonus spells' : 'No bonus spells'] },
      search: (d.name + ' ' + (d.tagline || '')).toLowerCase(), body: () => (d.intro || '') + ' ' + (d.features || []).map(f => f.name + ' ' + f.desc).join(' ') }); });
    return R;
  },
  // Top level = the classes. Open one to see its subclasses. A search looks through everything.
  scope(r, st) { return st.cls ? (r.ck === st.cls && !r.cls) : (st.q.trim() ? true : !!r.cls); },
  onPick(r, st) { if (_vPk()) return false; if (r.cls && !st.cls) { st.cls = r.key; st.sel = r.key; st.f = {}; st.q = ''; vaultDraw(); return true; } return false; },
  crumb(st) { const c = st.cls && PHB_CLASSES[st.cls]; if (!c || _vPk()) return '';
    return `<div class="vt-crumb"><a onclick="vaultClassBack()">← All classes</a><span>›</span><b style="color:${_vClassCol(st.cls)}">${_itE(c.name)}</b>
      <button class="tbtn" data-k="${_itE(st.cls)}" onclick="vaultSelect(this.dataset.k)">Class details</button></div>`; },
  find(key) { return _vRows().find(x => x.key === key); },
  get groups() { return ['~classes', ...Object.keys(PHB_CLASSES)]; }, groupColour: g => g === '~classes' ? 'var(--accent)' : _vClassCol(g),
  groupLabel: g => g === '~classes' ? 'Classes' : ((PHB_CLASSES[g] || {}).name || (/^sidekick/.test(g) ? 'Sidekick' : _vCap(g))) + ' subclasses',
  groupNote: g => { const c = PHB_CLASSES[g]; return c ? `d${c.die} · ${(c.primaryAbility || []).join(' / ')}` : g === '~classes' ? 'open a class to see its subclasses' : ''; },
  facets: [_vSrcFacet, { id: 'cast', label: 'Magic' }],
  card(r) { const d = r.d;
    return r.cls ? _vCardShell(r, '🎓', r.col, 'Class · d' + d.die, `<div class="vt-sum vt-mono">${_itE('Saves ' + (d.saves || []).join(', ').toUpperCase())}</div>`, _vTag(r.f.cast[0], r.f.cast[0] === 'No spellcasting' ? '' : 'vt-att'), (d.subclasses || []).length + ' subclasses →')
      : _vCardShell(r, '📘', r.col, r.f.cls[0] + ' subclass · ' + r.f.src[0], `<div class="vt-sum">${_itE(d.tagline || _vSent(d.intro) || (d.features || []).map(f => f.name).slice(0, 4).join(', '))}</div>`, d.bonusSpells ? _vTag('Bonus spells', 'vt-ch') : ''); },
  detail(r) { const d = r.d;
    if (r.cls) return _vHead(r, '🎓', r.col, 'Class') + `<div class="vt-stats" style="padding-top:4px">${_vStat('Hit die', 'd' + d.die)}${_vStat('Saves', (d.saves || []).join(', ').toUpperCase())}${_vStat('Primary', (d.primaryAbility || []).join(' / '))}</div>
      <div class="vt-dbody">${_vImg(r.pic, 'vt-big')}<p><b>Skills.</b> ${_itE(d.skillsText || '—')}</p>${_vCaster(d) !== 'No spellcasting' ? `<p><b>Spellcasting.</b> ${_itE(_vCaster(d))}, ${_itE(String(d.spellcasting.ability || '').toUpperCase())}</p>` : ''}
        <p><b>Subclasses.</b> ${_itE((d.subclasses || []).join(', '))}</p>${_vFeatures(d.features, f => `class:${r.key}:${f.name}`)}</div>`;
    const bs = _vBonusSpellsHtml(r.key, d);
    return _vHead(r, '📘', r.col, r.f.cls[0] + ' subclass · ' + vaultSourceName(r.f.src[0])) + `<div class="vt-dbody" style="border-top:1px solid var(--border)">${_vImg(r.pic, 'vt-big')}${d.tagline ? `<p><i>${_itE(d.tagline)}</i></p>` : ''}${_vText(d.intro)}
      ${bs ? '<div class="vt-fh" style="margin-top:14px">Bonus spells</div>' + bs : ''}${_vFeatures(d.features, f => `subclass:${r.key}:${f.name}`)}</div>`; },
};
function vaultClassBack() { const st = _vS('classes'); st.cls = null; st.sel = null; st.f = {}; st.q = ''; vaultDraw(); }

// ───────── Characters ─────────
const VAULT_CHARS = {
  title: 'Characters', noun: 'characters', async: true,
  rows() {
    if (!_V.chars) { if (!_V.charsLoading) { _V.charsLoading = true; _V.charsErr = null;
      Promise.all([fetchAllCharacters(), Store.getFile('_dm.json').catch(() => ({ content: {} }))]).then(([L, dm]) => { _V.chars = L; _V.camps = (dm.content && dm.content.campaigns) || (typeof DEFAULT_CAMPAIGNS !== 'undefined' ? DEFAULT_CAMPAIGNS : []); })
        .catch(e => { _V.charsErr = String(e && e.message || e); _V.chars = []; }).then(() => { _V.charsLoading = false; delete _V.rows.chars; if (_V.tab === 'chars') vaultDraw(); }); }
      return []; }
    const camp = id => ((_V.camps || []).find(c => c.id === id) || {}).name || 'No campaign';
    return _V.chars.map(({ id, char: c }) => { const lv = parseInt(c.level) || 1, cl = _vCap(c.class || '') || 'No class';
      return { d: c, key: id, name: c.charName || c.name || id, group: c.deceased ? 'Deceased' : camp(c._campaign), glyph: (c.charName || '?').trim().charAt(0).toUpperCase(),
        f: { camp: [camp(c._campaign)], cls: [cl], tier: [lv <= 4 ? 'Levels 1–4' : lv <= 10 ? 'Levels 5–10' : lv <= 16 ? 'Levels 11–16' : 'Levels 17–20'], state: [c.deceased ? 'Deceased' : (parseInt(c.hp_current) || 0) <= 0 ? 'Down' : 'Up'] },
        search: ((c.charName || '') + ' ' + (c.playerName || '') + ' ' + (c.class || '') + ' ' + (c.subclass || '') + ' ' + (c.race || '')).toLowerCase(), body: () => '' }; });
  },
  get groups() { return [...(_V.camps || []).map(c => c.name), 'No campaign', 'Deceased']; }, groupColour: g => ((_V.camps || []).find(c => c.name === g) || {}).color || 'var(--text3)',
  facets: [{ id: 'camp', label: 'Campaign' }, { id: 'cls', label: 'Class' }, { id: 'tier', label: 'Level', values: ['Levels 1–4', 'Levels 5–10', 'Levels 11–16', 'Levels 17–20'] }, { id: 'state', label: 'State', values: ['Up', 'Down', 'Deceased'] }],
  empty() { return _V.charsErr ? 'Could not load the characters: ' + _V.charsErr : _V.chars ? 'No characters match.' : 'Loading characters…'; },
  card(r) { const c = r.d, cur = parseInt(c.hp_current) || 0, max = parseInt(c.hp_max) || 0, pct = max ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
    return _vCardShell(r, r.glyph, this.groupColour(r.group), `Lv ${c.level || 1} ${_vCap(c.class || '')}${c.subclass ? ' · ' + c.subclass : ''}`,
      `<div class="vt-hp"><div style="width:${pct}%;background:${pct > 60 ? 'var(--accent)' : pct > 30 ? 'var(--amber)' : 'var(--red)'}"></div></div>`, (c.playerName ? _vTag(c.playerName) : '') + (c.deceased ? _vTag('Deceased', 'vt-hid') : ''), `${cur}/${max} HP`); },
  detail(r) { const c = r.d, ab = ['str', 'dex', 'con', 'int', 'wis', 'cha'].filter(a => c[a] != null || (c.abilities && c.abilities[a] != null));
    return _vHead(r, r.glyph, this.groupColour(r.group), `Lv ${c.level || 1} ${_vCap(c.class || '')}${c.subclass ? ' · ' + c.subclass : ''}`) +
    `<div class="vt-pills"><span class="vt-pill">${_itE(r.f.camp[0])}</span>${c.playerName ? `<span class="vt-pill">Player: ${_itE(c.playerName)}</span>` : ''}${c.race ? `<span class="vt-pill">${_itE(c.race)}</span>` : ''}${c.background ? `<span class="vt-pill">${_itE(c.background)}</span>` : ''}</div>
    <div class="vt-stats">${_vStat('HP', `${parseInt(c.hp_current) || 0}/${parseInt(c.hp_max) || 0}`)}${_vStat('Level', c.level || 1)}${_vStat('Magic items', (c.magicItems || []).length)}</div>
    <div class="vt-dbody">${ab.length ? `<p class="vt-mono">${ab.map(a => a.toUpperCase() + ' ' + (c[a] != null ? c[a] : c.abilities[a])).join(' · ')}</p>` : ''}
      ${(c.magicItems || []).length ? '<div class="vt-fh">Magic items</div><p>' + _itE(c.magicItems.map(i => i.customName || i.name).join(', ')) + '</p>' : ''}
      ${(c.feats || []).length ? '<div class="vt-fh">Feats</div><p>' + _itE(c.feats.map(f => typeof f === 'string' ? f : f.name).join(', ')) + '</p>' : ''}</div>
    <div class="vt-dfoot"><button class="vt-give" data-k="${_itE(r.key)}" onclick="dmLoadChar(this.dataset.k)">Open sheet as DM</button></div>`; },
};
// ───────── Species ─────────
const VAULT_SPECIES = {
  title: 'Species', noun: 'species',
  rows() { return Object.entries(PHB_RACES).filter(([, d]) => d && d.name && (isDM || !d.hidden)).map(([k, d]) => { const sz = String(d.size || 'Medium');
    return { d, key: k, name: d.name, group: d.type || 'Humanoid', glyph: '🧬', col: _vHue(d.type || 'Humanoid'), pic: _vPic('species', k),
      f: { src: [vaultSrc('species', k, d.source)], type: [d.type || 'Humanoid'], size: /or/.test(sz) ? ['Medium', 'Small'] : [sz], speed: [(d.speed || 30) + ' ft'],
        has: [d.darkvision ? 'Darkvision' : null, d.flySpeed || d.flyEqualsSpeed ? 'Flying' : null, d.swimSpeed || d.swimEqualsSpeed ? 'Swimming' : null, d.climbEqualsSpeed ? 'Climbing' : null, (d.dmgres || []).length ? 'Damage resistance' : null, d.spellAbility || d.spellAbilityFixed ? 'Spells' : null, (d.subraces || []).length ? 'Lineages' : null, d.hidden ? 'Hidden from players' : null].filter(Boolean) },
      search: d.name.toLowerCase(), body: () => (d.intro || '') + ' ' + (d.features || []).map(f => f.name + ' ' + f.desc).join(' ') }; }); },
  groups: ['Humanoid'], groupColour: g => _vHue(g),
  facets: [_vSrcFacet, { id: 'type', label: 'Creature type', dot: _vHue }, { id: 'size', label: 'Size', values: ['Small', 'Medium', 'Large', 'Tiny'] }, { id: 'speed', label: 'Speed' },
    { id: 'has', label: 'Has', values: ['Darkvision', 'Flying', 'Swimming', 'Climbing', 'Damage resistance', 'Spells', 'Lineages', 'Hidden from players'], every: true }],
  card(r) { const d = r.d; return _vCardShell(r, '🧬', 'var(--accent)', (d.type || 'Humanoid') + ' · ' + r.f.src[0], `<div class="vt-sum">${_itE((d.features || []).map(f => f.name).slice(0, 5).join(', ') || _vSent(d.intro))}</div>`,
    (d.darkvision ? _vTag('Darkvision ' + d.darkvision + ' ft', 'vt-att') : '') + (r.f.has.includes('Flying') ? _vTag('Fly', 'vt-ch') : ''), `${d.size || 'Medium'} · ${d.speed || 30} ft`); },
  detail(r) { const d = r.d;
    return _vHead(r, '🧬', 'var(--accent)', (d.type || 'Humanoid') + ' · ' + vaultSourceName(r.f.src[0]) + (d.page ? ' p.' + d.page : '')) +
    `<div class="vt-stats" style="padding-top:4px">${_vStat('Size', d.size || 'Medium')}${_vStat('Speed', (d.speed || 30) + ' ft')}${_vStat('Darkvision', d.darkvision ? d.darkvision + ' ft' : '—')}</div>
    <div class="vt-dbody">${_vImg(r.pic, 'vt-big')}${d.languages ? `<p><b>Languages.</b> ${_itE(d.languages)}</p>` : ''}${(d.dmgres || []).length ? `<p><b>Resistance.</b> ${_itE(d.dmgres.join(', '))}</p>` : ''}${_vText(d.intro)}
      ${(d.features || []).length ? '<div class="vt-fh" style="margin-top:14px">Traits</div>' + d.features.map(f => { const k = `race:${r.key}:${f.name}`; return `<details class="vt-ver" open><summary>${_itE(f.name)}${f.level > 1 ? ' (level ' + f.level + ')' : ''}${_vEdited(k) ? ' <span class="vt-tag vt-ch">DM edited</span>' : ''}<span class="vt-fbtns">${_vEditBtn(k, f.name)}${_vHideBtn(k, f.name)}</span></summary>${_vText(_vOv(k, f.desc))}</details>`; }).join('') : ''}
      ${(d.subraces || []).length ? '<div class="vt-fh" style="margin-top:14px">Lineages</div><p>' + _itE(d.subraces.map(x => typeof x === 'string' ? x : (x && x.name) || '').filter(Boolean).join(', ')) + '</p>' : ''}</div>`; },
};
// ───────── Backgrounds ─────────
const VAULT_BGS = {
  title: 'Backgrounds', noun: 'backgrounds',
  rows() { return Object.entries(PHB_BACKGROUNDS).filter(([, d]) => d && d.name).map(([k, d]) => ({ d, key: k, name: d.name, group: vaultSourceName(vaultSrc('backgrounds', k, d.source)), glyph: '📜', col: _vHue(vaultSrc('backgrounds', k, d.source)), pic: _vPic('bgs', k), ov: 'background:' + k,
    f: { src: [vaultSrc('backgrounds', k, d.source)], ab: (d.abilityScores || []).slice(), skill: (d.skills || []).slice(), feat: [String(d.originFeat || 'None').replace(/\s*\(.*$/, '')] },
    search: (d.name + ' ' + (d.originFeat || '') + ' ' + (d.skills || []).join(' ') + ' ' + (d.tools || []).join(' ')).toLowerCase(), body: () => d.trait || '' })); },
  groups: [], groupColour: g => { const r = (_V.rows.bgs || []).find(x => x.group === g); return r ? r.col : 'var(--accent)'; },
  facets: [_vSrcFacet, { id: 'ab', label: 'Ability scores', values: ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'], every: true }, { id: 'skill', label: 'Skills' }, { id: 'feat', label: 'Origin feat' }],
  card(r) { const d = r.d; return _vCardShell(r, '📜', 'var(--accent)', 'Background · ' + r.f.src[0], `<div class="vt-sum vt-mono">${_itE((d.skills || []).join(', ') + (d.tools && d.tools.length ? ' · ' + d.tools.join(', ') : ''))}</div>`,
    (d.originFeat ? _vTag(d.originFeat, 'vt-att') : ''), (d.abilityScores || []).map(a => a.slice(0, 3).toUpperCase()).join(' ')); },
  detail(r) { const d = r.d;
    return _vHead(r, '📜', 'var(--accent)', 'Background · ' + vaultSourceName(r.f.src[0]) + (d.page ? ' p.' + d.page : '')) +
    `<div class="vt-pills">${d.originFeat ? (() => { const f = _vLinkIndex().feat.get(_vNk(d.originFeat)); return f ? `<a class="vt-pill vt-att vt-wl" data-k="${_itE(f.key)}" onclick="vaultPeek('featlib',this.dataset.k)">Feat: ${_itE(d.originFeat)} ›</a>` : `<span class="vt-pill vt-att">Feat: ${_itE(d.originFeat)}</span>`; })() : ''}</div>
    <div class="vt-dbody" style="border-top:1px solid var(--border)"><p><b>Ability scores.</b> ${_itE(d.scoresTxt || (d.abilityScores || []).join(', '))}</p><p><b>Skills.</b> ${_itE((d.skills || []).join(', ') || '—')}</p>
      <p><b>Tools.</b> ${_itE((d.tools || []).join(', ') || '—')}</p>${(d.languages || []).length || d.langExtra ? `<p><b>Languages.</b> ${_itE([...(d.languages || []), d.langExtra ? d.langExtra + ' of your choice' : ''].filter(Boolean).join(', '))}</p>` : ''}
      <p><b>Equipment.</b> ${_itE((d.equipmentA || []).map(e => (e.qty > 1 ? e.qty + '× ' : '') + e.name).join(', '))}${d.goldA != null ? `, ${_itE(d.goldA)} GP` : ''}${d.goldB != null ? ` — or ${_itE(d.goldB)} GP` : ''}</p>${_vText(_vOv(r.ov, d.trait))}${_vImg(r.pic, 'vt-big')}</div>
    ${isDM && (d.trait || '').trim() ? `<div class="vt-dfoot">${_vEditBtn(r.ov, d.name, 'Edit text')}</div>` : ''}`; },
};
VAULT_MAGIC.tools = () => '<button class="tbtn" onclick="openDMCatalogItemModal()">+ New item</button><button class="tbtn" onclick="vaultItemTools()">Item tools ▾</button>';
VAULT_ITEMS.tools = () => '<button class="tbtn" onclick="vaultItemTools()">Item tools ▾</button>';
// Quick-grant gear, item art upload and the art copy: the old Item Editor's own controls, moved here (not rebuilt).
function vaultItemTools(show) {
  const p = document.getElementById('vt-toolpanel'); if (!p) return;
  const open = show != null ? show : p.style.display === 'none';
  if (open) {
    if (!_V.toolNodes) { const q = document.querySelector('#dm-pane-items .dm-quickadd'), a = document.getElementById('dm-item-art-body'), m = document.getElementById('dm-item-art-migrate-body');
      _V.toolNodes = [q, a && a.parentElement, m && m.parentElement].filter(Boolean); }
    _V.toolNodes.forEach(n => { if (n.parentElement !== p) p.appendChild(n); });
  }
  p.style.display = open ? 'block' : 'none';
}
// ───────── choosing for the character (the sheet's own browsers open this) ─────────
function vaultPick(cfg) {
  if (typeof currentChar === 'undefined' || !currentChar) { if (typeof toast === 'function') toast('Open a character first', 'warn'); return; }
  if (_V.pick) vaultClose();
  _V.pick = cfg; const st = _vS(cfg.tab); st.q = ''; st.sel = null; st.f = JSON.parse(JSON.stringify(cfg.preset || {})); st.cls = cfg.cls || null; { const q = document.getElementById('vt-q'); if (q) q.value = ''; }
  _V.picking = true; try { vaultOpen(cfg.tab, true); } finally { _V.picking = false; }
}
function vaultPickAct(key) {
  const pk = _vPk(); if (!pk) return; const r = _vRows().find(x => x.key === key); if (!r) return;
  try { pk.act(r); } catch (e) { console.error('vault pick', e); if (typeof toast === 'function') toast('Could not add: ' + (e.message || e), 'warn'); return; }
  if (!pk.stay) { vaultClose(); return; }
  delete _V.rows[_V.tab]; vaultDraw('keep');
}
const _vWho = () => (currentChar && (currentChar.charName || currentChar.name)) || 'this character';
function vaultPickSpells() {
  vaultPick({ tab: 'spells', title: 'Spells for ' + _vWho(), stay: true, preset: { mine: { 'My classes': true } },
    facet: { label: 'For this character', values: ['My classes', 'Not known yet'] },
    prep() { const cls = getCharSpellClasses(), bonus = getSubclassBonusSpells(); return { lists: cls.map(spellListOf), any: !cls.length,
      bonus: new Set(bonus.flatMap(b => [b.key, String(b.name || '').toLowerCase()])), wiz: cls.includes('wizard') }; },
    tags(r, c) { const sp = r.d, b = c.bonus.has(sp.key) || c.bonus.has(sp.name.toLowerCase()), out = [];
      if (c.any || b || c.lists.some(l => (sp.classes || []).includes(l))) out.push('My classes');
      if (!b && !isSpellKnownOrPrepared(sp.key)) out.push('Not known yet'); return out; },
    state(r, c) { return c.bonus.has(r.d.key) || c.bonus.has(r.d.name.toLowerCase()) ? 'Always prepared' : isSpellKnownOrPrepared(r.d.key) ? 'Known' : null; },
    label(r) { return getCharSpellClasses().includes('wizard') && r.d.level > 0 ? '+ Add to spellbook' : '+ Add spell'; },
    act(r) { addSpellToKnown(r.d.key, 'manual'); } });
}
function vaultPickMagic() {
  vaultPick({ tab: 'magic', title: 'Magic items for ' + _vWho(), stay: true, again: true,
    state(r) { return (currentChar.magicItems || []).some(i => i.key === r.key) ? 'Owned' : null; },
    label(r) { return r.pstate ? '+ Add another' : '+ Add item'; }, act(r) { addMagicItem(r.key); } });
}
function vaultPickItems(kind, extra) {
  vaultPick(Object.assign({ tab: 'itemlib', title: 'Equipment for ' + _vWho(), stay: true, preset: kind ? { kind: { [kind]: true } } : {},
    label(r) { return r.group === 'Weapons' || r.group === 'Armour' ? '+ Add (opens the sheet’s window)' : '+ Add'; },
    act(r) { const k = r.d.key;
      if (r.group === 'Weapons') { _vOldForm('weapon'); document.getElementById('wm-weapon-key').value = k; onWeaponModalKeyChange(); }
      else if (r.group === 'Armour') { _vOldForm('armor'); document.getElementById('am-armor-key').value = k; onArmorModalKeyChange(); }
      else if (r.group === 'Gear') addGearFromCatalog(k);
      else if (r.group === 'Valuables') addValuable(k);
      else addMountVehicle(k);
      if (r.group !== 'Weapons' && r.group !== 'Armour' && typeof toast === 'function') toast(r.name + ' added', 'ok'); } }, extra || {}));
}
function vaultPickSpecies() {
  vaultPick({ tab: 'species', title: 'Choose a species', state(r) { return String(currentChar.race || '').toLowerCase() === r.key ? 'Your species' : null; },
    label() { return 'Choose this species'; },
    act(r) { const inp = document.getElementById('ci-race'); if (inp) { inp.value = r.d.name; inp.setAttribute('data-raceval', r.key); } currentChar.race = r.key; onRaceChange(); } });
}
function vaultPickBackground() {
  vaultPick({ tab: 'bgs', title: 'Choose a background', state(r) { return String(currentChar.background || '') === r.key ? 'Your background' : null; },
    label() { return 'Choose this background'; }, act(r) { selectBackgroundFromSearch(r.key); } });
}
function vaultPickFeat(domId, slotId) {
  const opts = [...document.querySelectorAll('#fp-list-' + CSS.escape(domId) + ' .fp-opt')].map(e => e.dataset.val);
  const cur = (document.getElementById('fp-search-' + domId) || {}).value || '';
  if (!opts.length) { if (typeof toast === 'function') toast('No feats fit this slot', 'warn'); return; }
  const ok = new Set(opts);
  vaultPick({ tab: 'featlib', title: 'Choose a feat', keep(r) { return r.feat && ok.has(r.name); }, state(r) { return r.name === cur ? 'Chosen' : null; },
    label() { return 'Choose this feat'; }, act(r) { selectFeatPickerOpt(domId, slotId, r.name); } });
}
// ───────── class options and other short option lists (a page fed by the picker) ─────────
const VAULT_OPTS = {
  title: 'Options', noun: 'options',
  rows() { return (_V.pick && _V.pick.rows ? _V.pick.rows() : []).map(o => ({ d: o, key: o.key || o.name, name: o.name, group: o.group || '~', glyph: o.glyph || '✦', col: o.col || 'var(--accent)',
    f: { src: [], st: [o.chosen ? 'Chosen' : o.locked ? 'Not available yet' : 'Available'] }, search: (o.name + ' ' + (o.prereq || '')).toLowerCase(), body: () => o.desc || '' })); },
  groups: ['~'], groupLabel: g => g === '~' ? ((_V.pick && _V.pick.listName) || 'Options') : g, groupColour: () => 'var(--accent)',
  facets: [{ id: 'st', label: 'Status', values: ['Chosen', 'Available', 'Not available yet'] }],
  card(r) { const o = r.d; return _vCardShell(r, r.glyph, r.col, o.sub || '', `<div class="vt-sum">${_itE(_vSent(o.desc) || o.prereq || '')}</div>`,
    (o.chosen ? _vTag('✓ Chosen', 'vt-have') : '') + (o.locked ? _vTag('🔒 ' + o.locked, 'vt-hid') : o.prereq ? _vTag(o.prereq, 'vt-att') : ''), o.right || ''); },
  detail(r) { const o = r.d; return _vHead(r, r.glyph, r.col, o.sub || '') + `<div class="vt-pills">${o.prereq ? `<span class="vt-pill vt-att">${_itE(o.prereq)}</span>` : ''}${o.locked ? `<span class="vt-pill vt-hid">🔒 ${_itE(o.locked)}</span>` : ''}</div>
    <div class="vt-dbody" style="border-top:1px solid var(--border)">${_vText(o.desc) || '<p style="color:var(--text3)">No description.</p>'}</div><div class="vt-dfoot"></div>`; },
};
// the options page's add button follows the option's own state
function _vOptPick(cfg) { return Object.assign({ tab: 'opts', again: true, state: r => r.d.chosen ? 'Chosen' : null,
  label: r => r.d.chosen ? (cfg.single ? 'Chosen' : 'Remove') : r.d.locked ? 'Not available yet' : cfg.single ? 'Choose this' : '+ Take this' }, cfg); }
const _vFeatByName = n => { const k = Object.keys(PHB_FEATS).find(k => PHB_FEATS[k].name === n || PHB_FEATS[k].name.replace(/\s*\(.*\)$/, '') === n); return k ? PHB_FEATS[k] : null; };
// Pills in the Class Choices panel (metamagic, runes, tattoos and the rest): read straight from the panel, so every rule the panel applies still applies.
function vaultPickPills(grid) {
  const pills = () => [...(document.querySelector(`[data-vt-grid="${grid}"]`) || { querySelectorAll: () => [] }).querySelectorAll('.choice-pill')];
  const first = pills()[0]; if (!first) return;
  const m = (first.getAttribute('onclick') || '').match(/toggleChoicePill\('([^']*)'/); if (!m) return;
  const id = m[1], label = (first.closest('.choice-item, .class-choice, [data-choice-id]') || {}).querySelector?.('.choice-label, .choice-title, label')?.textContent || 'Class option';
  vaultPick(_vOptPick({ title: label.trim() + ' for ' + _vWho(), listName: label.trim(), stay: true,
    rows: () => pills().map(p => { const mm = (p.getAttribute('onclick') || '').match(/toggleChoicePill\('[^']*',\s*'((?:\\'|[^'])*)',\s*(\d+)\)/); const name = mm ? mm[1].replace(/\\'/g, "'") : p.textContent.trim();
      const f = _vFeatByName(name); return { key: name, name, desc: p.getAttribute('title') || (f && f.desc) || '', chosen: p.classList.contains('selected'), locked: p.classList.contains('disabled') ? 'You have chosen as many as you can - remove one first' : '', max: mm ? +mm[2] : 0 }; }),
    act(r) { if (r.d.locked && !r.d.chosen) return; toggleChoicePill(id, r.d.name, r.d.max); } }));
}
// A dropdown in the Class Choices panel whose options have their own text (fighting styles and the like).
function vaultPickSelect(selId) {
  const sel = () => document.querySelector(`select[data-vt-sel="${selId}"]`); const s0 = sel(); if (!s0) return;
  const id = ((s0.getAttribute('onchange') || '').match(/onChoiceChange\('([^']*)'/) || [])[1];
  vaultPick(_vOptPick({ title: 'Choose for ' + _vWho(), single: true,
    rows: () => [...(sel() || s0).options].filter(o => o.value).map(o => { const f = _vFeatByName(o.textContent.trim()); return { key: o.value, name: o.textContent.trim(), desc: (f && f.desc) || '', chosen: (sel() || s0).value === o.value }; }),
    act(r) { const s = sel() || s0; if (id) onChoiceChange(id, r.d.key); else { s.value = r.d.key; s.dispatchEvent(new Event('change', { bubbles: true })); } } }));
}
// Arcane Shot options and Psionic Disciplines: their own windows' lists and limits, as library cards.
function _vChoiceDef(id) { for (const L of Object.values(PHB_CLASS_CHOICES)) { const d = (L || []).find(x => x.id === id); if (d) return d; } return null; }
function _vChoiceMax(def) { return def.maxCount || (def.countByLevel ? (def.countByLevel[String(getLevel())] || def.countByLevel[getLevel()] || 0) : (def.count || 2)); }
function vaultPickChoiceList(id, descs, toggle, title) {
  const def = _vChoiceDef(id); if (!def) return;
  vaultPick(_vOptPick({ title: title + ' for ' + _vWho(), listName: def.label, stay: true,
    rows: () => { const sel = (currentChar.class_choices || {})[id] || [], max = _vChoiceMax(def);
      return def.options.map(n => ({ key: n, name: n, desc: descs[n] || '', chosen: sel.includes(n), locked: !sel.includes(n) && sel.length >= max ? `You have ${max} already - remove one first` : '', right: `${sel.length}/${max}` })); },
    act(r) { if (r.d.locked && !r.d.chosen) return; toggle(r.d.name, _vChoiceMax(def)); } }));
}
// Eldritch Invocations: the same eligibility as the sheet's invocation window.
function _vInvCtx() {
  const parsed = parseInvocations().filter(x => !x.fromFeat), lv = getClassLevelCount('warlock') || getLevel();
  const def = (PHB_CLASS_CHOICES.warlock || []).find(d => d.id === 'eldritch_invocations'), max = def && def.countByLevel ? (def.countByLevel[lv] || 0) : 2;
  const cantrips = new Set([...(currentChar.spells?.known || []), ...(currentChar.spells?.spellbook || [])].filter(s => s.level === 0).map(s => s.key));
  Object.values(currentChar.spells?.featSpells || {}).flat().forEach(k => { const sp = PHB_SPELL_LIST.find(s => s.key === k); if (sp && sp.level === 0) cantrips.add(k); });
  const pacts = new Set(['blade', 'chain', 'tome', 'talisman', 'legion'].filter(p => parsed.some(e => e.name.includes('Pact of the ' + p.charAt(0).toUpperCase() + p.slice(1)))));
  return { parsed, lv, max, cantrips, pacts };
}
function _vInvLock(inv, c) {
  if (inv.minLevel > c.lv) return `Warlock level ${inv.minLevel}`;
  if (inv.pact && !c.pacts.has(inv.pact)) return `Pact of the ${inv.pact.charAt(0).toUpperCase() + inv.pact.slice(1)}`;
  if (inv.cantripReq && !c.cantrips.has(inv.cantripReq)) return `${PHB_SPELL_LIST.find(s => s.key === inv.cantripReq)?.name || inv.cantripReq} cantrip`;
  if (inv.invocReq) { const req = inv.invocReq.replace(/ \(.*\)$/, ''); if (!c.parsed.some(e => e.name === req || e.name.startsWith(req))) return req; }
  return '';
}
function vaultPickInvocations() {
  vaultPick(_vOptPick({ title: 'Eldritch Invocations for ' + _vWho(), listName: 'Eldritch Invocations', stay: true,
    rows: () => { const c = _vInvCtx(), full = c.parsed.length >= c.max;
      return PHB_INVOCATIONS.map(inv => { const taken = c.parsed.some(e => e.name === inv.clean), lock = _vInvLock(inv, c);
        return { key: inv.name, name: inv.clean, inv, desc: _vOv('invocation:' + inv.name, inv.desc), chosen: taken, sub: inv.repeatable ? 'Can be taken more than once' : 'Eldritch invocation',
          prereq: [inv.minLevel > 1 ? `Warlock ${inv.minLevel}+` : '', inv.pact ? 'Pact of the ' + inv.pact : '', inv.cantripReq ? (PHB_SPELL_LIST.find(s => s.key === inv.cantripReq)?.name || inv.cantripReq) : '', inv.invocReq ? inv.invocReq.replace(/ \(.*\)$/, '') : ''].filter(Boolean).join(' · '),
          locked: !taken && lock ? 'Needs ' + lock : !taken && full ? `You have ${c.max} at Warlock level ${c.lv}` : '', right: `${c.parsed.length}/${c.max}` }; }); },
    label(r) { return r.d.inv.repeatable || r.d.inv.cantripPick ? 'Choose in the invocation window' : r.d.chosen ? 'Remove' : r.d.locked ? 'Not available yet' : '+ Take this'; },
    act(r) { const inv = r.d.inv;
      if (inv.repeatable || inv.cantripPick) { vaultClose(); window._invOldModal = true; try { openInvocationsModal(); } finally { window._invOldModal = false; } return; }
      if (r.d.locked && !r.d.chosen) return; toggleInvocation(inv.clean); } }));
}
// Class and subclass dropdowns (the main ones and each multiclass row).
function vaultPickClassSel(which, idx) {
  const get = () => which === 'class' ? document.getElementById('ci-class') : which === 'sub' ? document.getElementById('ci-subclass') : document.querySelectorAll(which === 'mcclass' ? '.mc-class-select' : '.mc-subclass-select')[idx];
  const s0 = get(); if (!s0) return;
  const vals = [...s0.options].filter(o => o.value).map(o => [o.value, o.textContent.trim()]);
  const isSub = which === 'sub' || which === 'mcsub';
  const cls = isSub ? String(which === 'sub' ? (currentChar.class || '') : ((s0.closest('.mc-class-row, div') || document).querySelector('.mc-class-select') || {}).value || '').toLowerCase().trim() : null;
  const has = n => vals.find(([v, t]) => v.toLowerCase() === String(n).toLowerCase() || t.toLowerCase() === String(n).toLowerCase());
  vaultPick({ tab: 'classes', cls: isSub ? cls : null, title: isSub ? 'Choose a subclass' : 'Choose a class',
    keep(r) { return isSub ? (!r.cls && r.ck === cls && !!has(r.d.name)) : (r.cls && !!has(r.key)); },
    state(r) { const s = get() || s0; return isSub ? (String(s.value).toLowerCase() === String(r.d.name).toLowerCase() ? 'Current subclass' : null) : (s.value === r.key ? 'Current class' : null); },
    label() { return isSub ? 'Choose this subclass' : 'Choose this class'; },
    act(r) { const s = get() || s0, v = has(isSub ? r.d.name : r.key); if (!v) return; s.value = v[0]; s.dispatchEvent(new Event('change', { bubbles: true })); } });
}
// Additional Feats rows (and "+ Add Feat", which now opens the library for the new row).
function vaultPickFeatRow(realIdx) {
  const L = document.querySelector(`.fl-opt[data-idx="${realIdx}"]`)?.parentElement; const opts = L ? [...L.querySelectorAll('.fl-opt')].map(e => e.dataset.val) : Object.values(PHB_FEATS).filter(f => f.type && !['full', 'half', 'none', 'pact'].includes(f.type)).map(f => f.name);
  const ok = new Set(opts), cur = (currentChar.feats || [])[realIdx]?.name || '';
  vaultPick({ tab: 'featlib', title: 'Choose a feat', keep(r) { return r.feat && ok.has(r.name); }, state(r) { return r.name === cur ? 'Chosen' : null; },
    label() { return 'Choose this feat'; }, act(r) { selectFeatListOpt(realIdx, r.name); } });
}
function vaultPickValuables() { vaultPickItems('Valuables'); }
function vaultPickMounts() { vaultPickItems('Mounts & Vehicles'); }
// the 📚 buttons
const _vLibBtn = (title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tbtn vt-pickbtn'; b.title = title; b.textContent = '📚'; b.style.cssText = 'font-size:12px;padding:2px 8px;margin-left:4px;flex:none'; b.onclick = e => { e.preventDefault(); e.stopPropagation(); fn(); }; return b; };
const _vAfter = (el, title, fn) => { if (!el || (el.nextElementSibling && el.nextElementSibling.classList.contains('vt-pickbtn'))) return; el.after(_vLibBtn(title, fn)); };
function _vWireClassChoices() {
  const body = document.getElementById('class-choices-body'); if (!body) return;
  body.querySelectorAll('.choice-pills-grid').forEach((g, i) => {
    // only options with something to read in the library (maneuvers, metamagic…): not skills, tools or languages
    const ps = [...g.querySelectorAll('.choice-pill')];
    const nm = p => { const mm = (p.getAttribute('onclick') || '').match(/toggleChoicePill\('[^']*',\s*'((?:\\'|[^'])*)'/); return mm ? mm[1].replace(/\\'/g, "'") : p.textContent.trim(); };
    const said = ps.filter(p => p.getAttribute('title') || _vFeatByName(nm(p))).length;
    if (!ps.length || said < ps.length / 2 || ps.every(p => (typeof SKILLS !== 'undefined') && SKILLS.some(sk => sk.name === nm(p)))) return;
    g.dataset.vtGrid = 'g' + i; const cnt = g.parentElement.querySelector('.choice-pills-count'); _vAfter(cnt || g, 'Browse these options in the library', () => vaultPickPills('g' + i)); });
  body.querySelectorAll('select[onchange^="onChoiceChange"]').forEach((s, i) => { const opts = [...s.options].filter(o => o.value); if (opts.length < 3 || opts.filter(o => _vFeatByName(o.textContent.trim())).length < opts.length / 2) return;
    s.dataset.vtSel = 's' + i; _vAfter(s, 'Browse these options in the library', () => vaultPickSelect('s' + i)); });
  body.querySelectorAll('button[onclick="openArcaneShotModal()"], button[onclick="openDisciplinesModal()"], button[onclick="openInvocationsModal()"]').forEach(b => {
    const f = b.getAttribute('onclick'); _vAfter(b, 'Browse in the library', () => f.startsWith('openArcane') ? vaultPickChoiceList('arcane_shot_options', ARCANE_SHOT_DESCS, toggleArcaneShotOption, 'Arcane Shot options') : f.startsWith('openDisc') ? vaultPickChoiceList('psionic_disciplines', DISCIPLINE_DESCS, toggleDiscipline, 'Psionic Disciplines') : vaultPickInvocations()); });
}
function _vWireClassSelects() {
  _vAfter(document.getElementById('ci-class'), 'Browse classes in the library', () => vaultPickClassSel('class'));
  _vAfter(document.getElementById('ci-subclass'), 'Browse subclasses in the library', () => vaultPickClassSel('sub'));
  document.querySelectorAll('.mc-class-select').forEach((s, i) => _vAfter(s, 'Browse classes in the library', () => vaultPickClassSel('mcclass', i)));
  document.querySelectorAll('.mc-subclass-select').forEach((s, i) => _vAfter(s, 'Browse subclasses in the library', () => vaultPickClassSel('mcsub', i)));
}
function _vWireFeatRows() {
  document.querySelectorAll('[id^="fl-list-"]').forEach(L => { const o = L.querySelector('.fl-opt'); if (!o) return; const idx = +o.dataset.idx; _vAfter(L.parentElement, 'Browse the feat library', () => vaultPickFeatRow(idx)); });
}
const _vWrap = (name, after) => { const f = window[name]; if (typeof f !== 'function') return; const w = function () { const x = f.apply(this, arguments); try { after(); } catch (e) { console.warn('vault wire', name, e); } return x; };
  try { eval(name + ' = w'); } catch (e) {} window[name] = w; };
_vWrap('renderClassChoices', _vWireClassChoices);
_vWrap('buildClassDropdown', _vWireClassSelects); _vWrap('buildSubclassDropdown', _vWireClassSelects); _vWrap('renderClassRows', _vWireClassSelects);
_vWrap('renderFeatsList', _vWireFeatRows);
{ const _oi = openInvocationsModal; openInvocationsModal = function () { if (window._invOldModal) return _oi.apply(this, arguments); vaultPickInvocations(); }; window.openInvocationsModal = openInvocationsModal; }
{ const _af = addFeat; addFeat = function () { const x = _af.apply(this, arguments); try { const i = (currentChar.feats || []).length - 1; if (i >= 0 && !currentChar.feats[i].name) setTimeout(() => vaultPickFeatRow(i), 0); } catch (e) {} return x; }; window.addFeat = addFeat; }
// ── Add Weapon / Add Armor: the library first (plus "+ Custom"), then the sheet's own form, filled in.
let _vOldFormOn = false;
function _vOldForm(kind) { _vOldFormOn = true; try { kind === 'weapon' ? openAddWeapon() : openAddArmor(); } finally { _vOldFormOn = false; } }
function vaultCustomItem(kind) { vaultClose(); _vOldForm(kind); }
{ const _ow = openAddWeapon, _oa = openAddArmor;
  openAddWeapon = function () { if (_vOldFormOn) return _ow.apply(this, arguments); vaultPickItems('Weapons', { stay: false, title: 'Add a weapon', tools: '<button class="tbtn" onclick="vaultCustomItem(\'weapon\')">+ Custom weapon</button>', label: () => 'Add this weapon…' }); };
  openAddArmor = function () { if (_vOldFormOn) return _oa.apply(this, arguments); vaultPickItems('Armour', { stay: false, title: 'Add armour', tools: '<button class="tbtn" onclick="vaultCustomItem(\'armor\')">+ Custom armour</button>', label: () => 'Add this armour…' }); };
  window.openAddWeapon = openAddWeapon; window.openAddArmor = openAddArmor; }
// 📚 beside the form's own Weapon / Armor dropdown: the form steps aside while you browse.
function vaultPickFormBase(kind) {
  const modal = document.getElementById(kind === 'weapon' ? 'weapon-edit-modal' : 'armor-edit-modal'), sel = document.getElementById(kind === 'weapon' ? 'wm-weapon-key' : 'am-armor-key');
  if (!modal || !sel) return; const keys = new Set([...sel.options].map(o => o.value).filter(Boolean));
  modal.style.visibility = 'hidden';
  vaultPickItems(kind === 'weapon' ? 'Weapons' : 'Armour', { stay: false, title: kind === 'weapon' ? 'Choose the weapon' : 'Choose the armour', label: () => 'Use this one',
    keep: r => keys.has(r.d.key) && r.group === (kind === 'weapon' ? 'Weapons' : 'Armour'), state: r => sel.value === r.d.key ? 'Current' : null,
    act(r) { sel.value = r.d.key; kind === 'weapon' ? onWeaponModalKeyChange() : onArmorModalKeyChange(); }, done() { modal.style.visibility = ''; } });
}
['wm-weapon-key', 'am-armor-key'].forEach(id => { const s = document.getElementById(id); if (!s) return; const w = document.createElement('div'); w.style.cssText = 'display:flex;gap:6px;align-items:center';
  s.parentNode.insertBefore(w, s); w.appendChild(s); s.style.flex = '1'; w.appendChild(_vLibBtn('Browse in the library', () => vaultPickFormBase(id === 'wm-weapon-key' ? 'weapon' : 'armor'))); });

// ── The class spell chooser ("Spells" window): the library, fed by the chooser's own list and rules.
function _vLuScrape() {
  const q = document.getElementById('lu-spell-search'), f = document.getElementById('lu-spell-level-filter'); if (q) q.value = ''; if (f) f.value = '';
  renderLevelUpSpellList(); renderLuCurrentList();
  const out = new Map();
  document.querySelectorAll('#lu-spell-body [onclick^="openSpellDetailModal("]').forEach(el => {
    const m = el.getAttribute('onclick').match(/^openSpellDetailModal\('((?:\\'|[^'])*)'/); if (!m) return;
    const key = m[1].replace(/\\'/g, "'"), row = el.parentElement, btn = row.querySelector('button[onclick*="luAddSpell"]');
    const tail = [...row.children].filter(c => c !== el && c !== btn).map(c => c.textContent.trim()).filter(Boolean).join(' ');
    out.set(key, { add: btn ? btn.textContent.trim() : null, note: btn ? '' : (tail || 'Not available') });
  });
  return (_V._lu = out);
}
function _vLuName(k) { return (PHB_SPELL_LIST.find(s => s.key === k) || {}).name || k; }
function vaultLuRefresh() { delete _V.rows.spells; vaultDraw('keep'); }
function vaultPickLevelUpSpells() {
  const cls = () => getAllSpellcastingClasses(), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  vaultPick({ tab: 'spells', title: 'Spells for ' + _vWho(), stay: true, again: true,
    // opened from the Quick Start's Spells step: back to it once the library is closed
    done() { if (typeof _qsActive !== 'undefined' && _qsActive && QS_STEPS[_qsStepIndex] === 'spells') { openModal('quick-start-modal'); renderQuickStartStep(); } },
    prep() { return _vLuScrape(); }, keep(r, m) { return m.has(r.key); },
    state(r, m) { const x = m.get(r.key); return x && !x.add && /^✓/.test(x.note) ? cap(x.note.replace(/^✓\s*/, '').toLowerCase()) + ' (granted)' : null; },
    disabled(r) { const x = (_V._lu || new Map()).get(r.key); return !x ? 'Not available' : x.add ? '' : /^✓/.test(x.note) ? '' : x.note; },
    label(r) { const x = (_V._lu || new Map()).get(r.key); return x && x.add ? (/^add$/i.test(x.add) ? '+ Add spell' : x.add) : 'Already granted'; },
    act(r) { const x = (_V._lu || new Map()).get(r.key); if (x && x.add) luAddSpell(r.key); },
    tools() { const L = cls(); return (L.length > 1 ? L.map(c => `<button class="tbtn${c.cls === _luSelectedClass ? ' vt-on' : ''}" onclick="setLuClass('${c.cls}');vaultLuRefresh()">${cap(c.cls)}</button>`).join('') + '<span style="width:10px"></span>' : '') +
      (_luSelectedClass === 'wizard' ? '' : `<button class="tbtn${_luMode === 'spell' ? ' vt-on' : ''}" onclick="setLuMode('spell');vaultLuRefresh()">Spells</button>`) + `<button class="tbtn${_luMode === 'cantrip' ? ' vt-on' : ''}" onclick="setLuMode('cantrip');vaultLuRefresh()">Cantrips</button>`; },
    panel() { let sub = ''; try { sub = _getLuSubtitle(); } catch (e) {}
      const cur = _getLuCurrentSpells();
      return `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px"><span style="color:var(--text3);margin-right:6px">${_itE(String(sub || '').replace(/<[^>]*>/g, ''))}</span>
        ${_luReplaceKey ? `<span class="vt-tag vt-att">Replacing ${_itE(_vLuName(_luReplaceKey))}: choose the spell to swap in</span><button class="tbtn" onclick="luSetReplace('${String(_luReplaceKey).replace(/'/g, "\\'")}');vaultLuRefresh()">Cancel</button>` : ''}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px"><span class="vt-lab">Your current ${_luMode === 'cantrip' ? 'cantrips' : 'spells'} (click to replace)</span>
        ${cur.map(s => `<span class="vt-chip${s.key === _luReplaceKey ? ' on' : ''}"><a data-k="${_itE(s.key)}" onclick="luSetReplace(this.dataset.k);vaultLuRefresh()">${_itE(s.name)}</a><a title="Remove" data-k="${_itE(s.key)}" onclick="luRemoveSpell(this.dataset.k);vaultLuRefresh()">✕</a></span>`).join('') || '<span style="color:var(--text3)">None yet</span>'}</div>`; } });
}
{ const _ol = openLevelUpSpellModal;
  openLevelUpSpellModal = function () { const x = _ol.apply(this, arguments); if (window._luOldModal) return x; try {
    // (the old picker swapped for the library: closing it mustn't bring the Quick Start back over the library)
    window._luToLibrary = true; try { closeModal('levelup-spell-modal'); } finally { window._luToLibrary = false; }
    vaultPickLevelUpSpells(); } catch (e) { console.error('vault spells', e); openModal('levelup-spell-modal'); } return x; };
  window.openLevelUpSpellModal = openLevelUpSpellModal; }

Object.assign(window, { vaultPickFormBase, vaultCustomItem, vaultPickLevelUpSpells, vaultLuRefresh });
Object.assign(window, { vaultPickPills, vaultPickSelect, vaultPickChoiceList, vaultPickInvocations, vaultPickClassSel, vaultPickFeatRow, vaultPickValuables, vaultPickMounts });
Object.assign(window, { vaultPick, vaultPickAct, vaultPickSpells, vaultPickMagic, vaultPickItems, vaultPickSpecies, vaultPickBackground, vaultPickFeat });
{ // a 📚 button beside every feat slot's search box
  const _rf = renderFeatSlotsPanel;
  renderFeatSlotsPanel = function () { const x = _rf.apply(this, arguments);
    try { document.querySelectorAll('[id^="fp-wrap-"]').forEach(w => { if (w.parentElement.querySelector('.vt-pickbtn')) return;
      const dom = w.id.slice(8), o = w.querySelector('.fp-opt'); const m = o && (o.getAttribute('onmousedown') || '').match(/selectFeatPickerOpt\('([^']*)','([^']*)'/); if (!m) return;
      const b = document.createElement('button'); b.className = 'tbtn vt-pickbtn'; b.title = 'Browse the feat library'; b.textContent = '📚'; b.style.cssText = 'font-size:12px;padding:2px 8px';
      b.onclick = () => vaultPickFeat(m[1], m[2]); w.after(b); }); } catch (e) {}
    return x; };
  window.renderFeatSlotsPanel = renderFeatSlotsPanel; }
{ const _mb = toggleMagicItemBrowser; window._oldMagicBrowser = _mb;
  toggleMagicItemBrowser = function () { vaultPickMagic(); }; window.toggleMagicItemBrowser = toggleMagicItemBrowser; }
{ const _gb = openGearBrowser;
  openGearBrowser = function (replaceRowIdx) { if (replaceRowIdx !== undefined && replaceRowIdx !== null) return _gb.apply(this, arguments); vaultPickItems('Gear'); };
  window.openGearBrowser = openGearBrowser; }
// The creature library and the raw data library were removed in the public edition (they read
// files written by an external sync). These empty stand-ins keep the shared Vault code paths working.
const _VB = { idx: null, books: {}, list: null, loading: false, err: null, idxTry: true };
const _VR = { idx: null, files: {}, loading: null, err: null, idxTry: true };
async function _vRawIndex() { return null; }
const VAULT_LIB = { opts: VAULT_OPTS, species: VAULT_SPECIES, bgs: VAULT_BGS, chars: VAULT_CHARS, spells: VAULT_SPELLS, featlib: VAULT_FEATS, itemlib: VAULT_ITEMS, magic: VAULT_MAGIC, classes: VAULT_CLASSES };

// ───────── the shared page: filters, groups, detail ─────────
function _vC() { return VAULT_LIB[_V.tab]; }
function _vRowsOf(tab) {
  if (tab === _V.tab) return _vRows();
  const C = VAULT_LIB[tab]; if (!C || C.async) return [];
  _V.peekRows = _V.peekRows || {}; if (_V.peekRows[tab]) return _V.peekRows[tab];
  let R = C.rows(); if (!isDM) R = R.filter(r => !r.d.dmOnly && !r.d.baseOnly && _vRowOk(r, tab));
  return (_V.peekRows[tab] = R);
}
// ───────── wiki links between library entries (and backlinks) ─────────
const _vNk = n => String(n || '').toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').replace(/[^a-z0-9]+/g, '');
function _vLinkIndex() {
  if (_V.lx) return _V.lx;
  const by = (tab, f) => { const m = new Map(); _vRowsOf(tab).forEach(r => { [].concat(f(r)).forEach(k => { if (k && !m.has(k)) m.set(k, r); }); }); return m; };
  const L = { feat: by('featlib', r => r.feat ? [_vNk(r.name)] : []), spell: by('spells', r => [r.key, _vNk(r.name)]), magic: by('magic', r => [r.key, _vNk(r.name)]), cls: by('classes', r => r.cls ? [r.key] : []),
    sub: by('classes', r => r.cls ? [] : [r.key, r.ck + '|' + _vNk(r.d.name)]), bg: _vRowsOf('bgs'), base: by('itemlib', r => r.group === 'Weapons' || r.group === 'Armour' ? [r.d.key] : []) };
  // reverse indexes, built once per visit
  L.bgByFeat = new Map(); L.bg.forEach(r => { const k = _vNk(r.d.originFeat); if (k) (L.bgByFeat.get(k) || L.bgByFeat.set(k, []).get(k)).push(r); });
  L.magicBySpell = new Map(); L.magicByBase = new Map();
  _vRowsOf('magic').forEach(r => { const d = r.d; const sp = [...(d.grantedSpells || []), ...((d.versions || []).flatMap(v => v.grantedSpells || []))];
    new Set(sp.map(x => _vNk(x.spellName || x.name || x.key))).forEach(k => (L.magicBySpell.get(k) || L.magicBySpell.set(k, []).get(k)).push(r));
    new Set([...(d.bases || []), ...((d.versions || []).flatMap(v => v.bases || []))].map(b => (typeof ITEM_BASES !== 'undefined' && ITEM_BASES[b] ? ITEM_BASES[b].key : null)).filter(Boolean))
      .forEach(k => (L.magicByBase.get(k) || L.magicByBase.set(k, []).get(k)).push(r)); });
  L.subBySpell = new Map(); _vRowsOf('classes').forEach(r => { if (r.cls || !r.d.bonusSpells || typeof r.d.bonusSpells !== 'object') return;
    Object.values(r.d.bonusSpells).flat().forEach(x => { const k = _vNk(typeof x === 'string' ? x : x && (x.name || x.key)); if (k) (L.subBySpell.get(k) || L.subBySpell.set(k, []).get(k)).push(r); }); });
  return (_V.lx = L);
}
function _vLinksFor(tab, r) {
  const L = _vLinkIndex(), out = [], add = (label, t, rows) => { rows = (rows || []).filter(Boolean); if (rows.length) out.push([label, t, rows]); };
  const d = r.d;
  if (tab === 'bgs') add('Origin feat', 'featlib', [L.feat.get(_vNk(d.originFeat))]);
  if (tab === 'featlib' && r.feat) add('Backgrounds that grant it', 'bgs', L.bgByFeat.get(_vNk(r.name)));
  if (tab === 'spells') { add('Classes that can learn it', 'classes', (d.classes || []).map(c => L.cls.get(String(c).toLowerCase())));
    add('Subclasses that always have it', 'classes', L.subBySpell.get(_vNk(r.name)) || L.subBySpell.get(r.key)); add('Magic items that cast it', 'magic', L.magicBySpell.get(_vNk(r.name))); }
  if (tab === 'magic') { add('Spells it casts', 'spells', [...new Set(r.sp.map(x => L.spell.get(_vNk(x.spellName || x.name || x.key))))]);
    add('Weapon or armour it is built on', 'itemlib', [...new Set([...(d.bases || [])].map(b => typeof ITEM_BASES !== 'undefined' && ITEM_BASES[b] ? L.base.get(ITEM_BASES[b].key) : null))]); }
  if (tab === 'itemlib' && (r.group === 'Weapons' || r.group === 'Armour')) add('Magic items built on it', 'magic', L.magicByBase.get(d.key));
  if (tab === 'classes') { if (r.cls) add('Subclasses', 'classes', (d.subclasses || []).map(n => L.sub.get(r.key + '|' + _vNk(n))));
    else { add('Class', 'classes', [L.cls.get(r.ck)]);
      if (d.bonusSpells && typeof d.bonusSpells === 'object') add('Bonus spells', 'spells', [...new Set(Object.values(d.bonusSpells).flat().map(x => L.spell.get(_vNk(typeof x === 'string' ? x : x && (x.name || x.key)))))]); } }
  if (!out.length) return '';
  const chip = (x, t) => `<a class="vt-wl" style="--c:${x.col || 'var(--accent)'}" data-t="${t}" data-k="${_itE(x.key)}" onclick="vaultPeek(this.dataset.t,this.dataset.k)">${_itE(x.name)}</a>`;
  return `<div class="vt-links">${out.map(([label, t, rows]) => `<div class="vt-lrow"><span class="vt-lab">${_itE(label)}</span>${rows.slice(0, rows.length > 10 ? 8 : 10).map(x => chip(x, t)).join('')}${rows.length > 10 ? `<details class="vt-more"><summary>+${rows.length - 8} more</summary>${rows.slice(8, 300).map(x => chip(x, t)).join('')}</details>` : ''}</div>`).join('')}</div>`;
}
// Following a link shows that entry right here in the detail panel (with a way back), on any page and in any mode.
function _vWithLinks(h, links) {
  if (!links) return h;
  const t = document.createElement('template'); t.innerHTML = h; const b = t.content.querySelector('.vt-dbody');
  if (b) b.insertAdjacentHTML('beforeend', links); else { const f = t.content.querySelector('.vt-dfoot'); f ? f.insertAdjacentHTML('beforebegin', links) : t.content.appendChild(document.createRange().createContextualFragment(links)); }
  return t.innerHTML;
}
function vaultPeek(tab, key) { (_V.peek = _V.peek || []).push([tab, key]); _vPeekDraw(); }
function vaultPeekBack() { (_V.peek || []).pop(); _vPeekDraw(); }
function vaultPeekOpen() { const [t, k] = (_V.peek || []).slice(-1)[0] || []; _V.peek = []; if (!t) return; if (t !== _V.tab) vaultTab(t); const st = _vS(); if (t === 'classes') { const rr = _vRows().find(x => x.key === k); st.cls = rr && !rr.cls ? rr.ck : null; vaultDraw(); } vaultSelect(k); }
function _vPeekDraw() { const det = document.getElementById('vt-detail'); if (!det) return; det.style.display = ''; det.innerHTML = _vDetail(); det.scrollTop = 0; }
function _vRows() {
  const t = _V.tab; if (_V.rows[t]) return _V.rows[t];
  let R = _vC().rows().sort((a, b) => a.name.localeCompare(b.name));
  if (!isDM) R = R.filter(r => !r.d.dmOnly && !r.d.baseOnly && _vRowOk(r, t));   // players: approved books (and approved parts of them) only
  const pk = _vPk();
  if (pk) { const ctx = pk.prep ? pk.prep() : null; if (pk.keep) R = R.filter(r => pk.keep(r, ctx)); R.forEach(r => { r.f.mine = pk.tags ? pk.tags(r, ctx) : []; r.pstate = pk.state ? pk.state(r, ctx) : null; }); }
  if (!_vC().async || (_vC().ready ? _vC().ready() : _V.chars)) _V.rows[t] = R;
  return R;
}
function _vPk() { return _V.pick && _V.pick.tab === _V.tab ? _V.pick : null; }
function _vFacets() { const pk = _vPk(), C = _vC(); return pk && pk.facet ? [{ id: 'mine', label: pk.facet.label, values: pk.facet.values, every: true }, ...C.facets] : C.facets; }
function _vPass(r, skip) {
  const st = _vS(), q = st.q.trim().toLowerCase(), C = _vC();
  if (C.scope && !C.scope(r, st)) return false;
  if (q && r.search.indexOf(q) < 0) { if (r._t == null) r._t = String(r.body() || '').toLowerCase(); if (r._t.indexOf(q) < 0) return false; }
  for (const F of _vFacets()) { if (F.id === skip || (F.dmOnly && !isDM)) continue; const on = _vOn(st.f[F.id]); if (!on.length) continue; const v = r.f[F.id] || [];
    if (F.every ? !on.every(x => v.includes(x)) : !on.some(x => v.includes(x))) return false; }
  return true;
}
function _vCount(id) { const c = {}; for (const r of _vRows()) { if (!_vPass(r, id)) continue; (r.f[id] || []).forEach(x => { c[x] = (c[x] || 0) + 1; }); } return c; }
function _vCheck(F, val, n) {
  const on = !!(_vS().f[F.id] || {})[val], label = F.kind === 'src' ? vaultSourceName(val) : F.name ? F.name(val) : val;
  return `<label class="vt-chk${on ? ' on' : ''}${n ? '' : ' zero'}"><input type="checkbox" ${on ? 'checked' : ''} data-g="${F.id}" data-v="${_itE(val)}" onchange="vaultToggle(this.dataset.g,this.dataset.v)">
    ${F.dot ? `<span class="vt-dot" style="background:${F.dot(val)}"></span>` : ''}<span class="vt-lbl" title="${_itE(F.kind === 'src' ? val + ' · ' + label : label)}">${_itE(label)}</span><span class="vt-n">${(n || 0).toLocaleString()}</span></label>`;
}
function _vFilters() {
  const C = _vC(), st = _vS(); let any = !!st.q;
  const html = _vFacets().filter(F => !F.dmOnly || isDM).map(F => {
    const cnt = _vCount(F.id), picked = _vOn(st.f[F.id]); if (picked.length) any = true;
    if (F.kind === 'src') { const all = {}; _vRows().forEach(r => (r.f.src || []).forEach(s => { all[s] = 1; })); const names = Object.keys(all);
      return `<div class="vt-fh">Sources</div><details class="vt-srcbox"${st.srcOpen ? ' open' : ''} ontoggle="_vS().srcOpen=this.open"><summary>${picked.length ? picked.length + ' of ' + names.length + ' sources' : 'All ' + names.length + ' sources'}</summary>
        <div class="vt-srclist">${VAULT_SRC_GROUPS.map(([g, gl]) => { const L = names.filter(s => vaultSourceGroup(s) === g).sort((a, b) => vaultSourceName(a).localeCompare(vaultSourceName(b)));
          return L.length ? `<div class="vt-sgh">${gl}</div>` + L.map(s => _vCheck(F, s, cnt[s])).join('') : ''; }).join('')}</div></details>`; }
    const vals = (F.values || (() => { const o = {}; _vRows().forEach(r => (r.f[F.id] || []).forEach(x => { o[x] = 1; })); return Object.keys(o).sort((a, b) => a.localeCompare(b)); })()).filter(v => cnt[v] || (st.f[F.id] || {})[v]);
    return vals.length ? `<div class="vt-fh">${F.label}</div>` + vals.map(v => _vCheck(F, v, cnt[v])).join('') : '';
  }).join('');
  return `${html}
    ${any ? '<button class="tbtn" style="margin-top:14px;width:100%" onclick="vaultClear()">Clear filters</button>' : ''}`;
}
// The whole list, drawn a screenful at a time as you scroll (no "show all" buttons, no thousands of cards at once).
const _V_CHUNK = 60;
function _vGroups() {
  const C = _vC(), st = _vS(), by = {}; let n = 0;
  for (const r of _vRows()) { if (!_vPass(r)) continue; (by[r.group] = by[r.group] || []).push(r); n++; }
  const order = [...C.groups.filter(g => by[g]), ...Object.keys(by).filter(g => !C.groups.includes(g)).sort()];
  _V.stream = { tab: _V.tab, order: order.map(g => [g, by[g]]), gi: 0, off: 0, shown: 0, n };
  return { n, html: (C.crumb ? C.crumb(st) : '') + (n ? '' : `<div class="vt-empty">${_itE(C.empty ? C.empty() : 'Nothing matches these filters.')}</div>`) };
}
function _vAppend(k) {
  const S = _V.stream, main = document.getElementById('vt-main'), C = _vC(); if (!S || !main || S.tab !== _V.tab) return 0;
  let done = 0;
  while (k > 0 && S.gi < S.order.length) {
    const [g, L] = S.order[S.gi];
    let grid = main.querySelector(`.vt-grid[data-gi="${S.gi}"]`);
    if (!grid) { const col = C.groupColour ? C.groupColour(g) : 'var(--accent)';
      main.insertAdjacentHTML('beforeend', `<div class="vt-group"><div class="vt-ghead"><span class="vt-dot" style="background:${col}"></span><span class="vt-gname" style="color:${col}">${_itE(C.groupLabel ? C.groupLabel(g) : g)}</span>
        <span class="vt-gnote">${_itE(C.groupNote ? C.groupNote(g) : '')}</span><span class="vt-gcount">${L.length.toLocaleString()}</span></div><div class="vt-grid" data-gi="${S.gi}"></div></div>`);
      grid = main.querySelector(`.vt-grid[data-gi="${S.gi}"]`); }
    const part = L.slice(S.off, S.off + k);
    grid.insertAdjacentHTML('beforeend', part.map(r => C.card(r)).join(''));
    S.off += part.length; S.shown += part.length; k -= part.length; done += part.length;
    if (part.some(r => r.gl)) _vGlyphPump();
    if (S.off >= L.length) { S.gi++; S.off = 0; }
  }
  return done;
}
function _vFill(min) {   // keep about a screen and a half of cards below the fold
  const main = document.getElementById('vt-main'), S = _V.stream; if (!main || !S) return;
  let guard = 0;
  const chunk = _vC().chunk || _V_CHUNK;
  while (S.gi < S.order.length && guard++ < 800 && (S.shown < (min || 0) || main.scrollHeight - main.scrollTop - main.clientHeight < 900)) { if (!_vAppend(chunk)) break; }
}
function _vDetail() {
  const pe = (_V.peek || []).slice(-1)[0];
  if (pe) {   // a linked entry, shown in place
    const [t, k] = pe, C = VAULT_LIB[t], r = C && _vRowsOf(t).find(x => x.key === k);
    if (!r) { _V.peek.pop(); return _vDetail(); }
    _V.curName = r.name; let h;
    try { h = C.detail(r); } finally { _V.curName = ''; }
    const i = h.lastIndexOf('<div class="vt-dfoot">'); if (i >= 0) h = h.slice(0, i);
    h = _vWithLinks(h, _vLinksFor(t, r));
    const canOpen = !_V.pick && (isDM && !_V.lib ? true : VAULT_PLAYER_TABS.includes(t));
    return `<div class="vt-peekbar"><a onclick="vaultPeekBack()">← Back</a><span>${_itE((VAULT_TABS.find(x => x[0] === t) || [0, ''])[1])}</span></div>` + h +
      `<div class="vt-dfoot">${canOpen ? `<button class="tbtn" onclick="vaultPeekOpen()">Open on its page</button>` : ''}${t === 'spells' ? `<button class="tbtn" data-k="${_itE(r.key)}" data-n="${_itE(r.name)}" onclick="openSpellDetailModal(this.dataset.k,this.dataset.n)">Full window</button>` : ''}${t === 'magic' ? `<button class="tbtn" data-k="${_itE(r.key)}" onclick="openMagicItemDetailModal(this.dataset.k)">Full window</button>` : ''}</div>`;
  }
  const st = _vS(), r = st.sel && _vRows().find(x => x.key === st.sel);
  if (!r) return '<div class="vt-empty" style="margin-top:60px">Pick a card to see it here.</div>';
  _V.curName = r.name; let h;
  try { h = _vC().detail(r); } finally { _V.curName = ''; }
  h = _vWithLinks(h, _vLinksFor(_V.tab, r));
  const pk = _vPk();
  if (pk) {   // choosing for the character: the sheet's own add button
    const i = h.lastIndexOf('<div class="vt-dfoot">'); if (i >= 0) h = h.slice(0, i);
    const lab = pk.label ? pk.label(r) : '+ Add';
    const dis = pk.disabled ? pk.disabled(r) : '';
    h += `<div class="vt-dfoot">${dis ? `<button class="vt-give" disabled style="opacity:.55;cursor:default">${_itE(dis)}</button>` : r.pstate && !pk.again ? `<button class="vt-give" disabled style="opacity:.55;cursor:default">✓ ${_itE(r.pstate)}</button>` : `<button class="vt-give" data-k="${_itE(r.key)}" onclick="vaultPickAct(this.dataset.k)">${_itE(lab)}</button>`}
      ${_V.tab === 'magic' ? `<button class="tbtn" data-k="${_itE(r.key)}" onclick="openMagicItemDetailModal(this.dataset.k)">Full window</button>` : ''}${_V.tab === 'spells' ? `<button class="tbtn" data-k="${_itE(r.key)}" data-n="${_itE(r.name)}" onclick="openSpellDetailModal(this.dataset.k,this.dataset.n)">Full window</button>` : ''}</div>`;
    return h;
  }
  if (!isDM) {   // players: no Give / Edit; the full window where the sheet has one
    const i = h.lastIndexOf('<div class="vt-dfoot">'); if (i >= 0) h = h.slice(0, i);
    if (_V.tab === 'magic') h += `<div class="vt-dfoot"><button class="vt-give" data-k="${_itE(r.key)}" onclick="openMagicItemDetailModal(this.dataset.k)">Full window</button></div>`;
    if (_V.tab === 'spells') h += `<div class="vt-dfoot"><button class="vt-give" data-k="${_itE(r.key)}" data-n="${_itE(r.name)}" onclick="openSpellDetailModal(this.dataset.k,this.dataset.n)">Full window</button></div>`;
  }
  return h;
}
function vaultSrcFind(v) {   // filter the homebrew pills in place (no redraw)
  _V.srcFind = v; const q = v.trim().toLowerCase();
  document.querySelectorAll('.vt-sgroup[data-g="homebrew"] .vt-src').forEach(b => { b.style.display = !q || (b.dataset.n || '').includes(q) ? '' : 'none'; });
}
function _vSourcesPage() {
  const cnt = {}; ['magic', 'itemlib', 'spells', 'featlib', 'classes', 'species', 'bgs'].forEach(t => (_V.rows[t] || (_V.rows[t] = VAULT_LIB[t].rows().sort((a, b) => a.name.localeCompare(b.name)))).forEach(r => { const s = r.f.src[0]; cnt[s] = (cnt[s] || 0) + 1; }));
  if (_VB.idx) Object.entries(_VB.idx.counts || {}).forEach(([a, n]) => { cnt[a] = (cnt[a] || 0) + n; });
  if (_VR.idx) Object.values(_VR.idx.cats || {}).forEach(ci => Object.entries(ci.counts || {}).forEach(([a, n]) => { cnt[a] = (cnt[a] || 0) + n; }));
  const sync = false;
  _vCatLoad();
  if (_VC.books) Object.entries(_VC.books).forEach(([a, b]) => { if (!cnt[a]) cnt[a] = Object.values(b[3] || {}).reduce((t, n) => t + n, 0); });
  if (typeof _SP !== 'undefined' && _SP.idx) Object.values(_SP.idx.kinds || {}).forEach(k => Object.keys(k.counts || {}).forEach(a => { if (!cnt[a]) cnt[a] = 0; }));
  if (!_V.srcDraft) _V.hideDraft = JSON.parse(JSON.stringify(_vaultHide || {}));
  if (!_V.srcDraft) { _V.srcDraft = {}; Object.keys(cnt).forEach(s => { _V.srcDraft[s] = sync ? (_vSrcOfficial(s) || !!_vaultSync[s]) : _vaultSources ? !!_vaultSources.approved[s] : !vaultExtraBrew(s); }); }
  const names = Object.keys(cnt), on = names.filter(s => _V.srcDraft[s]).length;
  const groups = VAULT_SRC_GROUPS.map(([g, gl]) => {
    const L = names.filter(s => vaultSourceGroup(s) === g).sort((a, b) => vaultSourceName(a).localeCompare(vaultSourceName(b)));
    if (!L.length) return '';
    const n = L.filter(s => _V.srcDraft[s]).length;
    const find = g === 'homebrew' && L.length > 40 ? `<input class="vt-srcfind" placeholder="Find a homebrew book…" value="${_itE(_V.srcFind || '')}" oninput="vaultSrcFind(this.value)">` : '';
    return `<div class="vt-sgroup" data-g="${g}"><div class="vt-sghead"><span class="vt-gname">${gl}</span><span class="vt-gnote">${n} of ${L.length} on</span>${find}
        <button class="tbtn" data-g="${g}" onclick="vaultSrcAll(true,this.dataset.g)">All</button><button class="tbtn" data-g="${g}" onclick="vaultSrcAll(false,this.dataset.g)">None</button></div>
      <div class="vt-pillgrid">${L.map(s => `<button class="vt-src${_V.srcDraft[s] ? ' on' : ''}${sync && _vSrcOfficial(s) ? ' vt-lock' : ''}" title="${_VC.books && _VC.books[s] ? _itE(Object.entries(_VC.books[s][3] || {}).map(([k, n]) => n + ' ' + k).join(', ')) + ' · ' : ''}${sync && _vSrcOfficial(s) ? 'Official: always added to the sheet · ' : ''}${_itE(s)} · ${cnt[s]} entr${cnt[s] === 1 ? 'y' : 'ies'}${vaultExtraBrew(s) && (_vBrewName(s) || [])[1] ? ' · by ' + _itE(_vBrewName(s)[1]) : ''}" data-v="${_itE(s)}" data-n="${_itE((vaultSourceName(s) + ' ' + s + ' ' + ((_vBrewName(s) || [])[1] || '')).toLowerCase())}"${_V.srcFind && g === 'homebrew' && !(vaultSourceName(s) + ' ' + s + ' ' + ((_vBrewName(s) || [])[1] || '')).toLowerCase().includes(_V.srcFind.toLowerCase()) ? ' style="display:none"' : ''} onclick="vaultSrcFlip(this.dataset.v)">${!sync && _V.srcDraft[s] && _vHidN(s) ? '<span class="vt-hidmark" title="Some parts of this book are hidden from players">◐</span> ' : ''}${_itE(vaultSourceName(s))}${_V.srcDraft[s] && _VC.books && _VC.books[s] && _VC.books[s][2] === 'homebrew' && !_vStored(s) ? ' <span class="vt-pend">⏳</span>' : ''} <span class="vt-srcn">${cnt[s]}</span>${!sync && _V.srcDraft[s] ? `<span class="vt-srcpart${_V.partsOf === s ? ' open' : ''}" title="Choose which parts of this book players may use" data-v="${_itE(s)}" onclick="event.stopPropagation();vaultSrcParts(this.dataset.v)">▾</span>` : ''}</button>`).join('')}</div>${!sync && _V.partsOf && L.includes(_V.partsOf) ? _vPartsBox(_V.partsOf) : ''}</div>`;
  }).join('');
  const modeBar = '';
  return `<div class="vt-srcpage">${modeBar}<h3>Books players may browse</h3>
    <p>Players can only pick classes, subclasses, species, backgrounds, spells, feats, items and magic items from the highlighted books. To keep a book but hide part of it (say its classes), use the ▾ on the book. The rest stay in your Vault only, and you can still give them to a character. Anything a character already has is never hidden or removed. The number on each book is how many entries it has across all lists.
      ${_vaultSources ? 'A book that arrives in a later import starts switched off.' : '<b>No list is saved yet, so players see every book.</b>'}</p>
    <div class="vt-srcbar"><button class="tbtn" onclick="vaultSrcAll(true)">All</button><button class="tbtn" onclick="vaultSrcAll(false)">None</button>
      <span class="vt-quick">${VAULT_SRC_GROUPS.filter(([g]) => names.some(s => vaultSourceGroup(s) === g)).map(([g, gl]) => { const L = names.filter(s => vaultSourceGroup(s) === g), n = L.filter(s => _V.srcDraft[s]).length;
        return `<button class="vt-src${n === L.length ? ' on' : n ? ' part' : ''}" data-g="${g}" title="Turn this whole group on or off" onclick="vaultSrcGroupFlip(this.dataset.g)">${gl}</button>`; }).join('')}</span>
      <button class="vt-give" style="flex:none;padding:6px 16px" onclick="vaultSrcSave()">Save (${on} of ${names.length} books)</button>
      ${_vaultSources ? '<button class="tbtn" onclick="vaultSrcReset()">Allow everything again</button>' : ''}<span id="vt-src-status" style="font-size:12px;color:var(--text3)"></span></div>
    ${groups}</div>`;
}
function vaultDraw(part) {
  const root = document.getElementById('vault-root'); if (!root || root.style.display === 'none') return;
  root.querySelectorAll('.vt-tab').forEach(b => b.classList.toggle('on', b.dataset.t === _V.tab));
  const main = document.getElementById('vt-main'), side = document.getElementById('vt-side'), det = document.getElementById('vt-detail'), cnt = document.getElementById('vt-count');
  const legacy = !!VAULT_LEGACY[_V.tab];
  root.classList.toggle('legacy', legacy); document.body.classList.toggle('vault-legacy', legacy);
  { const q = document.getElementById('vt-q'); if (q && (legacy || _V.tab === 'sources')) q.style.display = 'none'; }
  if (legacy) { document.getElementById('vt-title').textContent = (VAULT_TABS.find(x => x[0] === _V.tab) || [0, ''])[1]; cnt.textContent = VAULT_LEGACY_NOTE[_V.tab] || ''; }
  document.documentElement.style.setProperty('--vt-top', (root.querySelector('.vt-top').offsetHeight + (legacy ? root.querySelector('.vt-bar').offsetHeight : 0)) + 'px');
  if (legacy) return;
  if (_V.tab === 'sources') { const top = main.scrollTop; side.style.display = det.style.display = 'none'; main.innerHTML = _vSourcesPage(); main.scrollTop = part === 'keep' ? top : 0; cnt.textContent = ''; document.getElementById('vt-title').textContent = 'Sources'; return; }
  const C = _vC(), st = _vS();
  { const q = document.getElementById('vt-q'); if (q) { q.style.display = ''; if (part !== 'search' && document.activeElement !== q) q.value = st.q || ''; q.placeholder = 'Search ' + (C.noun || 'name or text') + '…'; } }
  side.style.display = ''; det.style.display = st.sel ? '' : 'none';
  document.getElementById('vt-title').textContent = C.title;
  const tools = document.getElementById('vt-tools'), tp = document.getElementById('vt-toolpanel');
  const _pk = _vPk();
  if (tools) tools.innerHTML = _pk && _pk.tools ? (typeof _pk.tools === 'function' ? _pk.tools() : _pk.tools) : (isDM && C.tools && !_V.pick ? C.tools() : '');
  if (tp && _pk && _pk.panel) { tp.innerHTML = _pk.panel(); tp.style.display = tp.innerHTML ? 'block' : 'none'; }
  else if (tp && _V.pick) tp.style.display = 'none';
  if (tp && !(isDM && (_V.tab === 'magic' || _V.tab === 'itemlib'))) tp.style.display = 'none';
  if (part !== 'detail') {
    const top = main.scrollTop, was = part === 'keep' && _V.stream && _V.stream.tab === _V.tab ? _V.stream.shown : 0;
    const g = _vGroups();
    main.innerHTML = g.html; if (part !== 'keep') main.scrollTop = 0;
    _vFill(was); if (part === 'keep') main.scrollTop = top;
    cnt.textContent = g.n.toLocaleString() + ' ' + C.noun;
    if (part !== 'search') side.innerHTML = _vFilters();
    else side.innerHTML = _vFilters();
  } else main.querySelectorAll('.vt-card').forEach(c => c.classList.toggle('sel', c.dataset.k === st.sel));
  det.innerHTML = _vDetail();
}
let _vSearchT = null;
function vaultSearch(v) { _vS().q = v; clearTimeout(_vSearchT); _vSearchT = setTimeout(() => vaultDraw('search'), 180); }
function vaultToggle(g, v) { const st = _vS(); (st.f[g] = st.f[g] || {})[v] = !st.f[g][v]; st.more = {}; vaultDraw(); }
function vaultClear() { const st = _vS(); st.q = ''; { const q = document.getElementById('vt-q'); if (q) q.value = ''; } st.f = {}; st.open = {}; st.more = {}; vaultDraw(); }
function vaultSelect(k) { _V.peek = []; const st = _vS(), C = _vC(); if (k && C && C.onPick) { const r = _vRows().find(x => x.key === k); if (r && C.onPick(r, st)) return; } st.sel = k || null; vaultDraw('detail'); }
function vaultTab(t) { if (_V.pick && t !== _V.pick.tab) return; if ((!isDM || _V.lib) && !VAULT_PLAYER_TABS.includes(t)) return; _V.tab = t; _V.peek = []; _V.lx = null; _V.peekRows = {}; delete _V.rows[t];   /* fresh each visit: new feats, DM edits and pack items show at once */ if (t === 'sources') _V.srcDraft = null; if (t === 'chars') { _V.chars = null; delete _V.rows.chars; } if (VAULT_LEGACY[t]) { _vOrigSwitch(t); } vaultDraw(); }
function _vSrcOfficial(s) { if (typeof spOfficial === 'function' && spOfficial(s)) return true; return !_vBrewName(s) && !['homebrew', 'playtest'].includes(vaultSourceGroup(s)) && s !== 'Homebrew' && s !== 'DM'; }
function _vHidN(s) { const h = (_V.hideDraft || {})[s]; return h ? Object.values(h).filter(Boolean).length : 0; }
// how many entries of each kind a book has (sheet lists and imported content)
function _vBookKinds(s) {
  const n = {};
  ['magic', 'itemlib', 'spells', 'featlib', 'classes', 'species', 'bgs'].forEach(t => (_V.rows[t] || []).forEach(r => { if (r.f && r.f.src && r.f.src[0] === s) { const k = _vRowKind(r, t); if (k) n[k] = (n[k] || 0) + 1; } }));
  if (_VB.idx && _VB.idx.counts && _VB.idx.counts[s]) n.creature = (n.creature || 0) + _VB.idx.counts[s];
  const SPK = { spell: 'spell', feat: 'feat', background: 'background', race: 'species', class: 'class', subclass: 'subclass', invocation: 'option', maneuver: 'option', metamagic: 'option', arcaneshot: 'option', rune: 'option' };
  if (typeof _SP !== 'undefined' && _SP.idx) Object.entries(_SP.idx.kinds || {}).forEach(([k, v]) => { const c = (v.counts || {})[s]; if (c && SPK[k]) n[SPK[k]] = Math.max(n[SPK[k]] || 0, c); });
  return n;
}
function _vPartsBox(s) {
  const n = _vBookKinds(s), h = (_V.hideDraft || {})[s] || {};
  const kinds = VAULT_KINDS.filter(([k]) => n[k] || h[k]);
  return `<div class="vt-partsbox"><div class="vt-partshead"><b>${_itE(vaultSourceName(s))}</b>: what players may use<button class="tbtn" onclick="vaultSrcParts(null)">Done</button></div>
    ${kinds.length ? `<div class="vt-pillgrid">${kinds.map(([k, l]) => `<button class="vt-src${h[k] ? '' : ' on'}" data-v="${_itE(s)}" data-k="${k}" onclick="vaultSrcPartFlip(this.dataset.v,this.dataset.k)">${l} <span class="vt-srcn">${n[k] || 0}</span></button>`).join('')}</div>` : '<div style="font-size:12px;color:var(--text3)">This book has nothing players can pick yet.</div>'}
    <div style="font-size:11.5px;color:var(--text3);margin-top:6px">Switched-off parts stay in your Vault (and in the sheet for you to give out); players cannot pick or browse them. Anything a character already has is kept. Save to apply.</div></div>`;
}
function vaultSrcParts(s) { _V.partsOf = _V.partsOf === s ? null : s; vaultDraw('keep'); }
function vaultSrcPartFlip(s, k) { const H = (_V.hideDraft = _V.hideDraft || {}); const h = (H[s] = H[s] || {}); if (h[k]) delete h[k]; else h[k] = true; if (!Object.keys(h).length) delete H[s]; vaultDraw('keep'); }
function vaultSrcMode(m) { if ((_V.srcMode || 'browse') === m) return; _V.srcMode = m; _V.srcDraft = null; vaultDraw(); }
function vaultSrcFlip(v) { if (_V.srcMode === 'sync' && _vSrcOfficial(v)) return; _V.srcDraft[v] = !_V.srcDraft[v]; vaultDraw('keep'); }
function vaultSrcGroupFlip(g) { const L = Object.keys(_V.srcDraft || {}).filter(s => vaultSourceGroup(s) === g); vaultSrcAll(!L.every(s => _V.srcDraft[s]), g); }
function vaultSrcAll(on, g) {   // the top "All" leaves the full homebrew collection alone; the Homebrew group's All/None follows "Find a homebrew book"
  const q = g === 'homebrew' ? (_V.srcFind || '').trim().toLowerCase() : '';
  Object.keys(_V.srcDraft || {}).forEach(s => { if (_V.srcMode === 'sync' && _vSrcOfficial(s)) return; if (g ? vaultSourceGroup(s) === g && (!q || (vaultSourceName(s) + ' ' + s + ' ' + ((_vBrewName(s) || [])[1] || '')).toLowerCase().includes(q)) : !(on && vaultExtraBrew(s))) _V.srcDraft[s] = on; });
  vaultDraw('keep');
}
async function vaultSrcSave(reset) {
  const st = document.getElementById('vt-src-status'); if (st) st.textContent = 'Saving…';
  try {
    if (_V.srcMode === 'sync') {
      const was = _vOnNow(); const sy = {}; Object.keys(_V.srcDraft || {}).forEach(s => { if (_V.srcDraft[s] && !_vSrcOfficial(s)) sy[s] = true; }); Object.keys(_vaultSync || {}).forEach(s => { if (_vaultSync[s] && s !== 'UA' && !(s in (_V.srcDraft || {}))) sy[s] = true; });
      await vaultSaveSources(_vaultSources ? _vaultSources.approved : null, sy); _V.srcDraft = null;
      if (typeof spLoad === 'function') await spLoad(true);
      const pend = _vPending(a => (!!sy[a] || !!(_vaultSources && _vaultSources.approved && _vaultSources.approved[a])) && !was.has(a));
      vaultDraw(); const s2 = document.getElementById('vt-src-status'); if (s2) s2.textContent = pend.length ? `Saved. ${_vFetchMsg(pend)}` : 'Saved. Their new entries are in the sheet now (other sheets within 30 minutes).';
      return;
    }
    const was = _vOnNow(); const ap = {}; Object.keys(_V.srcDraft || {}).forEach(s => { if (_V.srcDraft[s]) ap[s] = true; });
    if (_vaultSources && _vaultSources.approved) Object.keys(_vaultSources.approved).forEach(s => { if (_vaultSources.approved[s] && s !== 'UA' && !(s in (_V.srcDraft || {}))) ap[s] = true; });   // ticks for books not on the page (renamed or split) are kept
    _vaultHide = reset ? {} : Object.fromEntries(Object.entries(_V.hideDraft || {}).filter(([b, h]) => ap[b] && Object.keys(h).length));
    await vaultSaveSources(reset ? null : ap); _V.srcDraft = null; _V.partsOf = null; vaultDraw();
    const pend = reset ? [] : _vPending(a => (!!ap[a] || !!_vaultSync[a]) && !was.has(a));
    const s2 = document.getElementById('vt-src-status'); if (s2) s2.textContent = reset ? 'Saved: players see every book.' : 'Saved. Players pick this up within 5 minutes.' + (pend.length ? ' ' + _vFetchMsg(pend) : '');
  } catch (e) { if (st) { st.style.color = 'var(--red)'; st.textContent = 'Not saved: ' + (e && e.message || e); } }
}
function vaultSrcReset() { return vaultSrcSave(true); }
// newly approved homebrew: its contents are not stored yet, so start the sync (it fetches only approved books)
function _vOnNow() { return new Set([...Object.keys((_vaultSources && _vaultSources.approved) || {}), ...Object.keys(_vaultSync || {})]); }   // books on (either list) before a save
function _vFetchMsg(pend) {
  const n = pend.length;
  return `${n === 1 ? vaultSourceName(pend[0]) : n + ' books'}: import a content pack to add their contents.`;
}
function vaultOpen(tab, lib) {
  try { if (isDM && typeof window.publishBuiltInSpells === 'function') (window.spellListReady || Promise.resolve()).then(() => window.publishBuiltInSpells()); } catch (e) {}   // spells built into the page that the shared file lacks
  let root = document.getElementById('vault-root');
  if (!_V.picking) _V.pick = null;
  _V.lib = !isDM || !!lib || !!_V.pick;                          // library = the seven reference pages only (always so for players)
  const mode = (_V.pick ? 'pick:' + _V.pick.tab + ':' : '') + (!isDM ? 'player' : _V.lib ? 'dmlib' : 'dm');
  if (!root) { root = document.createElement('div'); root.id = 'vault-root'; document.body.appendChild(root); }
  if (root.dataset.mode !== mode) {   // the bar differs: the DM gets every tab, a player the library pages
    root.dataset.mode = mode; _V.rows = {};
    (_V.toolNodes || []).forEach(n => { try { n.remove(); } catch (e) {} });   // kept in memory, re-attached when the tools open again
    const tabs = VAULT_TABS.filter(([t]) => _V.pick ? t === _V.pick.tab : (!_V.lib || VAULT_PLAYER_TABS.includes(t)));
    root.innerHTML = `<div class="vt-top"><span class="vt-brand">${_V.pick ? _itE(_V.pick.title) : _V.lib ? 'Library' : 'Vault'}</span>
        ${tabs.map(([t, l]) => `<button class="vt-tab" data-t="${t}" onclick="vaultTab(this.dataset.t)">${l}</button>`).join('')}
        <span style="flex:1"></span><button class="tbtn" onclick="vaultClose()">← Back to Sheet</button></div>
      <div class="vt-bar"><button class="tbtn vt-filterbtn" onclick="document.getElementById('vault-root').classList.toggle('filters')">☰ Filters</button><span id="vt-title" class="vt-title"></span><span id="vt-count" class="vt-count"></span><input class="vt-search vt-qbar" id="vt-q" type="search" placeholder="Search name or text…" autocomplete="off" oninput="vaultSearch(this.value)"><span style="flex:1"></span><span id="vt-tools" class="vt-tools"></span></div>
      <div id="vt-toolpanel" class="vt-toolpanel" style="display:none"></div>
      <div class="vt-body"><div id="vt-side" class="vt-side"></div><div id="vt-main" class="vt-main"></div><div id="vt-detail" class="vt-detail"></div></div>`;
    document.getElementById('vt-main').addEventListener('scroll', () => { if (!VAULT_LEGACY[_V.tab] && _V.tab !== 'sources') _vFill(); }, { passive: true });
    document.getElementById('vt-side').addEventListener('click', e => { if (e.target.closest('.vt-chk')) root.classList.remove('filters'); });
  }
  if (tab) _V.tab = tab;
  if (_V.pick) _V.tab = _V.pick.tab;
  else if (_V.lib && !VAULT_PLAYER_TABS.includes(_V.tab)) _V.tab = 'spells';
  const was = root.style.display === 'flex';
  _V.rows = {}; _V.lx = null; _V.peekRows = {}; _V.peek = []; root.style.display = 'flex'; document.body.classList.add('vault-on');
  if (!was) vaultLoadSources(true).then(() => { if (!VAULT_LEGACY[_V.tab]) { _V.rows = {}; vaultDraw('keep'); } }).catch(() => {});
  vaultDraw();
}
// The topbar's Library button: players get the library; the DM gets the Vault on a library page.
function vaultLibrary() { if (_V.pick) vaultClose(); vaultOpen(null, true); }   // the same seven pages for everyone; the DM's other tabs are only behind the DM PIN (DM Panel button)
function _vHide() { const r = document.getElementById('vault-root'); if (r) r.style.display = 'none'; document.body.classList.remove('vault-on', 'vault-legacy'); }
function vaultClose() {
  if (_V.pick) { const pk = _V.pick; _V.pick = null; delete _V.st[pk.tab]; delete _V.rows[pk.tab]; const r = document.getElementById('vault-root'); if (r) r.dataset.mode = ''; _vHide(); try { pk.done && pk.done(); } catch (e) {} return; } const dm = isDM && document.getElementById('page-dm') && document.getElementById('page-dm').classList.contains('active'); _vHide(); if (dm && typeof exitDMPanel === 'function') exitDMPanel(); }
// The Vault replaces the DM panel: every way into a DM tab lands in the Vault, every way out closes it.
const _vOrigSwitch = switchDMTab;
const _V_OLDTAB = { items: 'magic', feats: 'featlib' };      // the two editors now live inside the library pages
switchDMTab = function (tab) { const x = _vOrigSwitch.apply(this, arguments); try { if (isDM) vaultOpen(_V_OLDTAB[tab] || tab, false); } catch (e) { console.error('vault', e); } return x; };
{ // entering the DM PIN (first time, or after logging out and back in) shows the party list without going through
  // switchDMTab, which left the OLD panel on screen. loadDMCharList runs on every way in, so hook it too.
  const _lc = loadDMCharList;
  loadDMCharList = function () { const x = _lc.apply(this, arguments);
    try { const pg = document.getElementById('page-dm'), r = document.getElementById('vault-root');
      if (isDM && pg && pg.classList.contains('active') && !(r && r.style.display === 'flex' && r.dataset.mode === 'dm')) vaultOpen(VAULT_LEGACY[_V.tab] ? _V.tab : 'party', false); } catch (e) { console.error('vault', e); }
    return x; };
  window.loadDMCharList = loadDMCharList; }
{ const _rf = dmRenderFeatsList;   // a text edit or a new feat redraws the open Vault page
  dmRenderFeatsList = function () { const x = _rf.apply(this, arguments); try { const v = document.getElementById('vault-root'); if (v && v.style.display !== 'none' && VAULT_LIB[_V.tab] && _V.tab !== 'magic' && _V.tab !== 'chars') vaultRefresh(); } catch (e) {} return x; };
  window.dmRenderFeatsList = dmRenderFeatsList; }
window.switchDMTab = switchDMTab;
{ const _sp = switchPage;
  switchPage = function (p) { if (p !== 'dm') { try { const r = document.getElementById('vault-root'); if (r && r.dataset.mode === 'dm') _vHide(); } catch (e) {} } return _sp.apply(this, arguments); };   // the Library (and choosing) sits over the sheet: only the DM Vault closes with the DM page
  window.switchPage = switchPage; }
function vaultRefresh() { _V.lx = null; _V.peekRows = {}; _V.rows = {}; vaultDraw('keep'); }
Object.assign(window, { vaultLibrary, vaultOpen, vaultClose, vaultDraw, vaultSearch, vaultToggle, vaultClear, vaultSelect, vaultClassBack, vaultItemTools, vaultTab, vaultPeek, vaultPeekBack, vaultPeekOpen, vaultSrcAll, vaultSrcFlip, vaultSrcGroupFlip, vaultSrcSave, vaultSrcReset, vaultRefresh, _V });
{ // the DM's item edits redraw the Vault too (only while it is open)
  const _r = dmRenderItemsList;
  dmRenderItemsList = function () { const x = _r.apply(this, arguments); try { const v = document.getElementById('vault-root'); if (v && v.style.display !== 'none' && _V.tab === 'magic') vaultRefresh(); } catch (e) {} return x; };
  window.dmRenderItemsList = dmRenderItemsList;
}
