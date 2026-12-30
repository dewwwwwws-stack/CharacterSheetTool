// ═══════════════════════════════════════════════════════════════════════
//   ContentRead.read([{ name, data }]) -> { books: [{ id, name, rows: [{ kind, e }], left: [...] }], problems: [...] }
// Nothing here touches the sheet: 89-content.js stores the result and adds it. Every string that comes out has been through
// clean(), because these files come from anywhere and the sheet builds its pages from text.
// ═══════════════════════════════════════════════════════════════════════
const ContentRead = (() => {
'use strict';
const FiveToolsVendor = (() => {
const VeCt = { CR_UNKNOWN: 100001, CR_CUSTOM: 100000, SPELL_USES_KEYS: new Set(Array.from({ length: 99 }, (_, i) => `${i + 1}`)), SPELL_USES_KEYS_EACH: new Set(Array.from({ length: 99 }, (_, i) => `${i + 1}e`)) };
const toAsciiOf = (() => { const holder = {}; const String = { prototype: holder }; holder.toAscii = function () {
	return this
		.normalize("NFD") // replace diacritics with their individual graphemes
		.replace(/[\u0300-\u036f]/g, "") // remove accent graphemes
		.replace(/Æ/g, "AE").replace(/æ/g, "ae");
};
  return (s) => holder.toAscii.call(s); })();
const Parser = {};
Parser.SZ_TINY = 'T'; Parser.SZ_SMALL = 'S'; Parser.SZ_MEDIUM = 'M'; Parser.SZ_LARGE = 'L'; Parser.SZ_HUGE = 'H'; Parser.SZ_GARGANTUAN = 'G';
Parser.SIZE_ABVS = ['F', 'D', 'T', 'S', 'M', 'L', 'H', 'G', 'C', 'V'];
Parser.ABIL_ABVS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
Parser.ATB_ABV_TO_FULL = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
Parser._parse_aToB = (abMap, a, fallback) => { if (a === undefined || a === null) throw new TypeError('undefined or null object passed to parser'); if (typeof a === 'string') a = a.trim(); return abMap[a] !== undefined ? abMap[a] : fallback !== undefined ? fallback : a; };
Parser.XP_CHART_ALT = {
	"0": 10,
	"1/8": 25,
	"1/4": 50,
	"1/2": 100,
	"1": 200,
	"2": 450,
	"3": 700,
	"4": 1100,
	"5": 1800,
	"6": 2300,
	"7": 2900,
	"8": 3900,
	"9": 5000,
	"10": 5900,
	"11": 7200,
	"12": 8400,
	"13": 10000,
	"14": 11500,
	"15": 13000,
	"16": 15000,
	"17": 18000,
	"18": 20000,
	"19": 22000,
	"20": 25000,
	"21": 33000,
	"22": 41000,
	"23": 50000,
	"24": 62000,
	"25": 75000,
	"26": 90000,
	"27": 105000,
	"28": 120000,
	"29": 135000,
	"30": 155000,
};
Parser.SKILL_TO_ATB_ABV = {
	"athletics": "str",
	"acrobatics": "dex",
	"sleight of hand": "dex",
	"stealth": "dex",
	"arcana": "int",
	"history": "int",
	"investigation": "int",
	"nature": "int",
	"religion": "int",
	"animal handling": "wis",
	"insight": "wis",
	"medicine": "wis",
	"perception": "wis",
	"survival": "wis",
	"deception": "cha",
	"intimidation": "cha",
	"performance": "cha",
	"persuasion": "cha",
};
Parser.getAbilityModNumber = function (abilityScore) {
	return Math.floor((abilityScore - 10) / 2);
};
Parser.crToXpNumber = function (cr) {
	if (cr != null && cr.xp) return cr.xp;
	const toConvert = cr ? (cr.cr || cr) : cr;
	if (toConvert === "Unknown" || toConvert == null) return null;
	return Parser.XP_CHART_ALT[toConvert] ?? null;
};
Parser.crToNumber = function (cr, opts = {}) {
	const {isDefaultNull = false} = opts;

	if (cr === "Unknown" || cr === "\u2014" || cr == null) return isDefaultNull ? null : VeCt.CR_UNKNOWN;
	if (cr.cr) return Parser.crToNumber(cr.cr, opts);

	const parts = cr.trim().split("/").filter(Boolean);
	if (!parts.length || parts.length >= 3) return isDefaultNull ? null : VeCt.CR_CUSTOM;
	if (isNaN(parts[0])) return isDefaultNull ? null : VeCt.CR_CUSTOM;

	if (parts.length === 2) {
		if (isNaN(Number(parts[1]))) return isDefaultNull ? null : VeCt.CR_CUSTOM;
		return Number(parts[0]) / Number(parts[1]);
	}

	return Number(parts[0]);
};
Parser.crToPb = function (cr) {
	const crNumber = Parser.crToNumber(cr);
	if (crNumber === VeCt.CR_UNKNOWN) return 0;
	if (crNumber === VeCt.CR_CUSTOM || crNumber < 0) return null;
	if (crNumber < 5) return 2;
	return Math.ceil(crNumber / 4) + 1;
};
Parser.skillToAbilityAbv = function (skill) {
	return Parser._parse_aToB(Parser.SKILL_TO_ATB_ABV, skill);
};
Parser.nameToTokenName = (name) => toAsciiOf(name).replace(/"/g, '');
const MiscUtil = {
  copyFast: (o) => (o === undefined ? o : JSON.parse(JSON.stringify(o))),
  get: (o, ...path) => { for (const p of path) { if (o == null) return o; o = o[p]; } return o; },
  set: (o, ...args) => { const val = args.pop(); const last = args.pop(); for (const p of args) o = (o[p] = o[p] || {}); o[last] = val; return val; },
  getOrSet: (o, ...args) => { const val = args.pop(); const got = MiscUtil.get(o, ...args); return got != null ? got : MiscUtil.set(o, ...args, val); },
  delete: (o, ...path) => { const last = path.pop(); for (const p of path) { o = o[p]; if (o == null) return; } delete o[last]; },
  // every string in a value is given to handlers.string; the walked copy is returned
  getWalker: () => ({ walk: function walk(v, handlers) {
    if (typeof v === 'string') return handlers.string ? handlers.string(v) : v;
    if (Array.isArray(v)) return v.map((x) => walk(x, handlers));
    if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = walk(v[k], handlers); return v; }
    return v;
  } }),
};
const CollectionUtil = { deepEquals: (a, b) => JSON.stringify(a) === JSON.stringify(b) };
const SortUtil = {
  ascSort: (a, b) => (a === b ? 0 : b < a ? 1 : -1),
  ascSortLower: (a, b) => SortUtil.ascSort(String(a).toLowerCase(), String(b).toLowerCase()),
  ascSortSize: (a, b) => SortUtil.ascSort(Parser.SIZE_ABVS.indexOf(a), Parser.SIZE_ABVS.indexOf(b)),
};
const Renderer = {};
Renderer._SPLIT_BY_TAG_LEADING_CHARS = new Set(["@", "="]);
Renderer.splitByTags = function (string) {
	let tagDepth = 0;
	let char, char2;
	const out = [];
	let curStr = "";
	let isPrevCharOpenBrace = false;

	const pushOutput = () => {
		if (!curStr) return;
		out.push(curStr);
	};

	const len = string.length;
	for (let i = 0; i < len; ++i) {
		char = string[i];
		char2 = string[i + 1];

		switch (char) {
			case "{":
				if (!Renderer._SPLIT_BY_TAG_LEADING_CHARS.has(char2)) {
					isPrevCharOpenBrace = false;
					curStr += "{";
					break;
				}

				isPrevCharOpenBrace = true;

				if (tagDepth++ > 0) {
					curStr += "{";
				} else {
					pushOutput();
					curStr = `{${char2}`;
					++i;
				}

				break;

			case "}":
				isPrevCharOpenBrace = false;
				curStr += "}";
				if (tagDepth !== 0 && --tagDepth === 0) {
					pushOutput();
					curStr = "";
				}
				break;

			case "@":
			case "=": {
				curStr += char;
				break;
			}

			default: isPrevCharOpenBrace = false; curStr += char; break;
		}
	}

	pushOutput();

	return out;
};
Renderer.monster = {
  getShortNameFromName: (name, { isNamedCreature = false } = {}) => { let out = name.split(',')[0].replace(/(?:adult|ancient|young) \w+ (dragon|dracolich)/gi, '$1'); return isNamedCreature ? out.split(' ')[0] : out.toLowerCase(); },
  getShortName: (mon, { isTitleCase = false, isSentenceCase = false } = {}) => {
    const prefix = mon.isNamedCreature ? '' : isTitleCase || isSentenceCase ? 'The ' : 'the ';
    if (mon.shortName === true) return prefix + mon.name;
    if (mon.shortName) return prefix + (!prefix && isTitleCase ? mon.shortName : mon.shortName.toLowerCase());
    return prefix + Renderer.monster.getShortNameFromName(mon.name, { isNamedCreature: mon.isNamedCreature });
  },
};
const DataUtil = { generic: {
  _MERGE_REQUIRES_PRESERVE_BASE: {
			page: true,
			otherSources: true,
			referenceSources: true,
			srd: true,
			srd52: true,
			basicRules: true,
			basicRules2024: true,
			reprintedAs: true,
			hasFluff: true,
			hasFluffImages: true,
			hasToken: true,
			tokenCredit: true,
			tokenCustom: true,
			foundryTokenScale: true,
			altArt: true,
			_versions: true,
		},
  COPY_ENTRY_PROPS: ['action', 'bonus', 'reaction', 'trait', 'legendary', 'mythic', 'variant', 'spellcasting', 'actionHeader', 'bonusHeader', 'reactionHeader', 'legendaryHeader', 'mythicHeader'],
} };
		const variableResolver = class {
			/** @abstract */
			static _ResolverBase = class {
				mode;

				getResolved ({ent, msgPtFailed, detail}) {
					this._doVerifyInput({ent, msgPtFailed, detail});
					return this._getResolved({ent, detail});
				}

				_doVerifyInput ({msgPtFailed, detail}) { /* Implement as required */ }

				/**
				 * @abstract
				 * @return {string}
				 */
				_getResolved ({ent, mode, detail}) { throw new Error("Unimplemented!"); }

				getDisplayText ({msgPtFailed, detail}) {
					this._doVerifyInput({msgPtFailed, detail});
					return this._getDisplayText({detail});
				}

				/**
				 * @abstract
				 * @return {string}
				 */
				_getDisplayText ({detail}) { throw new Error("Unimplemented!"); }

				/* -------------------------------------------- */

				_getSize ({ent}) { return ent.size?.[0] || Parser.SZ_MEDIUM; }

				_SIZE_TO_MULT = {
					[Parser.SZ_LARGE]: 2,
					[Parser.SZ_HUGE]: 3,
					[Parser.SZ_GARGANTUAN]: 4,
				};

				_getSizeMult (size) { return this._SIZE_TO_MULT[size] ?? 1; }
			};

			static _ResolverName = class extends this._ResolverBase {
				mode = "name";
				_getResolved ({ent, detail}) { return ent.name; }
				_getDisplayText ({detail}) { return "(name)"; }
			};

			static _ResolverShortName = class extends this._ResolverBase {
				mode = "short_name";
				_getResolved ({ent, detail}) { return Renderer.monster.getShortName(ent); }
				_getDisplayText ({detail}) { return "(short name)"; }
			};

			static _ResolverTitleShortName = class extends this._ResolverBase {
				mode = "title_short_name";
				_getResolved ({ent, detail}) { return Renderer.monster.getShortName(ent, {isTitleCase: true}); }
				_getDisplayText ({detail}) { return "(short title name)"; }
			};

			/** @abstract */
			static _ResolverAbilityScore = class extends this._ResolverBase {
				_doVerifyInput ({msgPtFailed, detail}) {
					if (!Parser.ABIL_ABVS.includes(detail)) throw new Error(`${msgPtFailed ? `${msgPtFailed} ` : ""} Unknown ability score "${detail}"`);
				}
			};

			static _ResolverDc = class extends this._ResolverAbilityScore {
				mode = "dc";
				_getResolved ({ent, detail}) { return 8 + Parser.getAbilityModNumber(Number(ent[detail])) + Parser.crToPb(ent.cr); }
				_getDisplayText ({detail}) { return `(${detail.toUpperCase()} DC)`; }
			};

			static _ResolverSpellDc = class extends this._ResolverDc {
				mode = "spell_dc";
				_getDisplayText ({detail}) { return `(${detail.toUpperCase()} spellcasting DC)`; }
			};

			static _ResolverToHit = class extends this._ResolverAbilityScore {
				mode = "to_hit";

				_getResolved ({ent, detail}) {
					const total = Parser.crToPb(ent.cr) + Parser.getAbilityModNumber(Number(ent[detail]));
					return total >= 0 ? `+${total}` : total;
				}

				_getDisplayText ({detail}) { return `(${detail.toUpperCase()} to-hit)`; }
			};

			static _ResolverDamageMod = class extends this._ResolverAbilityScore {
				mode = "damage_mod";

				_getResolved ({ent, detail}) {
					const total = Parser.getAbilityModNumber(Number(ent[detail]));
					return total === 0 ? "" : total > 0 ? ` + ${total}` : ` - ${Math.abs(total)}`;
				}

				_getDisplayText ({detail}) { return `(${detail.toUpperCase()} damage modifier)`; }
			};

			static _ResolverDamageAvg = class extends this._ResolverBase {
				mode = "damage_avg";

				_getResolved ({ent, detail}) {
					const replaced = detail
						.replace(/\b(?<abil>str|dex|con|int|wis|cha)\b/gi, (...m) => Parser.getAbilityModNumber(Number(ent[m.at(-1).abil])))
						.replace(/\bsize_mult\b/g, () => this._getSizeMult(this._getSize({ent})));

					// eslint-disable-next-line no-eval
					return Math.floor(eval(DataUtil.generic.variableResolver.getCleanMathExpression(replaced)));
				}

				_getDisplayText ({detail}) { return "(damage average)"; } // TODO(Future) more specific
			};

			static _ResolverSizeMult = class extends this._ResolverBase {
				mode = "size_mult";

				_getResolved ({ent, detail}) {
					const mult = this._getSizeMult(this._getSize({ent}));

					if (!detail) return mult;

					// eslint-disable-next-line no-eval
					return Math.floor(eval(`${mult} * ${DataUtil.generic.variableResolver.getCleanMathExpression(detail)}`));
				}

				_getDisplayText ({detail}) { return "(size multiplier)"; } // TODO(Future) more specific
			};

			static _RESOLVERS = [
				new this._ResolverName(),
				new this._ResolverShortName(),
				new this._ResolverTitleShortName(),
				new this._ResolverDc(),
				new this._ResolverSpellDc(),
				new this._ResolverToHit(),
				new this._ResolverDamageMod(),
				new this._ResolverDamageAvg(),
				new this._ResolverSizeMult(),
			];

			static _MODE_LOOKUP = (() => {
				return Object.fromEntries(
					this._RESOLVERS.map(resolver => [resolver.mode, resolver]),
				);
			})();

			static _WALKER = null;
			static resolve ({obj, ent, msgPtFailed = null}) {
				DataUtil.generic.variableResolver._WALKER ||= MiscUtil.getWalker();

				return DataUtil.generic.variableResolver._WALKER
					.walk(
						obj,
						{
							string: str => str.replace(/<\$(?<variable>[^$]+)\$>/g, (...m) => {
								const [mode, detail] = m.at(-1).variable.split("__");

								const resolver = this._MODE_LOOKUP[mode];
								if (!resolver) return m[0];

								return resolver.getResolved({ent, msgPtFailed, detail});
							}),
						},
					);
			}

			static getHumanReadable ({obj, msgPtFailed}) {
				DataUtil.generic.variableResolver._WALKER ||= MiscUtil.getWalker();

				return DataUtil.generic.variableResolver._WALKER
					.walk(
						obj,
						{
							string: str => this.getHumanReadableString(str, {msgPtFailed}),
						},
					);
			}

			static getHumanReadableString (str, {msgPtFailed = null} = {}) {
				return str.replace(/<\$(?<variable>[^$]+)\$>/g, (...m) => {
					const [mode, detail] = m.at(-1).variable.split("__");

					const resolver = this._MODE_LOOKUP[mode];
					if (!resolver) return m[0];

					return resolver.getDisplayText({msgPtFailed, detail});
				});
			}

			static getCleanMathExpression (str) { return str.replace(/[^-+/*0-9.,]+/g, ""); }
		};
		const copyApplier = class {
			static _WALKER = null;

			// convert everything to arrays
			static _normaliseMods (obj) {
				Object.entries(obj._mod).forEach(([k, v]) => {
					if (!(v instanceof Array)) obj._mod[k] = [v];
				});
			}

			// mod helpers /////////////////
			static _doEnsureArray ({obj, prop}) {
				if (!(obj[prop] instanceof Array)) obj[prop] = [obj[prop]];
			}

			static _getRegexFromReplaceModInfo ({replace, flags}) {
				return new RegExp(replace, `g${flags || ""}`);
			}

			static _doReplaceStringHandler ({re, withStr, isTagInsensitive = false}, str) {
				if (isTagInsensitive) return str.replace(re, withStr);

				const split = Renderer.splitByTags(str);
				const len = split.length;
				for (let i = 0; i < len; ++i) {
					if (split[i].startsWith("{@")) continue;
					split[i] = split[i].replace(re, withStr);
				}
				return split.join("");
			}

			static _doMod_appendStr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (valExisting) MiscUtil.set(copyTo, ...propPath, `${valExisting}${modInfo.joiner || ""}${modInfo.str}`);
				else MiscUtil.set(copyTo, ...propPath, modInfo.str);
			}

			static _doMod_replaceName ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const ents = MiscUtil.get(copyTo, ...propPath);
				if (!ents) return;

				DataUtil.generic._walker_replaceTxt = DataUtil.generic._walker_replaceTxt || MiscUtil.getWalker();
				const re = this._getRegexFromReplaceModInfo({replace: modInfo.replace, flags: modInfo.flags});
				const handlers = {string: this._doReplaceStringHandler.bind(null, {re: re, withStr: modInfo.with, isTagInsensitive: modInfo.tagInsensitive})};

				ents.forEach(ent => {
					if (ent.name) ent.name = DataUtil.generic._walker_replaceTxt.walk(ent.name, handlers);
				});
			}

			static _doMod_replaceTxt ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const ents = MiscUtil.get(copyTo, ...propPath);
				if (!ents) return;

				DataUtil.generic._walker_replaceTxt = DataUtil.generic._walker_replaceTxt || MiscUtil.getWalker();
				const re = this._getRegexFromReplaceModInfo({replace: modInfo.replace, flags: modInfo.flags});
				const handlers = {string: this._doReplaceStringHandler.bind(null, {re: re, withStr: modInfo.with, isTagInsensitive: modInfo.tagInsensitive})};

				const props = modInfo.props || [null, "entries", "headerEntries", "footerEntries"];
				if (!props.length) return;

				if (props.includes(null)) {
					// Handle any pure strings, e.g. `"legendaryHeader"`
					MiscUtil.set(copyTo, ...propPath, ents.map(it => {
						if (typeof it !== "string") return it;
						return DataUtil.generic._walker_replaceTxt.walk(it, handlers);
					}));
				}

				ents.forEach(ent => {
					props.forEach(prop => {
						if (prop == null) return;
						if (ent[prop]) ent[prop] = DataUtil.generic._walker_replaceTxt.walk(ent[prop], handlers);
					});
				});
			}

			static _doMod_prependArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				this._doEnsureArray({obj: modInfo, prop: "items"});
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				MiscUtil.set(copyTo, ...propPath, valExisting ? modInfo.items.concat(valExisting) : modInfo.items);
			}

			static _doMod_appendArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				this._doEnsureArray({obj: modInfo, prop: "items"});
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				MiscUtil.set(copyTo, ...propPath, valExisting ? valExisting.concat(modInfo.items) : modInfo.items);
			}

			static _doMod_appendIfNotExistsArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				this._doEnsureArray({obj: modInfo, prop: "items"});
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (!valExisting) return MiscUtil.set(copyTo, ...propPath, modInfo.items);
				MiscUtil.set(copyTo, ...propPath, valExisting.concat(modInfo.items.filter(it => !valExisting.some(x => CollectionUtil.deepEquals(it, x)))));
			}

			static _doMod_replaceArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath, isThrow = true}) {
				this._doEnsureArray({obj: modInfo, prop: "items"});

				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (!valExisting) {
					if (isThrow) throw new Error(`${msgPtFailed} Could not find "${propPath.join(".")}" array`);
					return false;
				}

				let ixOld;
				if (modInfo.replace.regex) {
					const re = new RegExp(modInfo.replace.regex, modInfo.replace.flags || "");
					ixOld = valExisting.findIndex(it => it.name ? re.test(it.name) : typeof it === "string" ? re.test(it) : false);
				} else if (modInfo.replace.index != null) {
					ixOld = modInfo.replace.index;
				} else {
					ixOld = valExisting.findIndex(it => it.name ? it.name === modInfo.replace : it === modInfo.replace);
				}

				if (~ixOld) {
					valExisting.splice(ixOld, 1, ...modInfo.items);
					return true;
				} else if (isThrow) throw new Error(`${msgPtFailed} Could not find "${propPath.join(".")}" item with name "${modInfo.replace}" to replace`);
				return false;
			}

			static _doMod_replaceOrAppendArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const didReplace = this._doMod_replaceArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath, isThrow: false});
				if (!didReplace) this._doMod_appendArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
			}

			static _doMod_insertArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				this._doEnsureArray({obj: modInfo, prop: "items"});
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (!valExisting) throw new Error(`${msgPtFailed} Could not find "${valExisting.join(".")}" array`);
				valExisting.splice(~modInfo.index ? modInfo.index : valExisting.length, 0, ...modInfo.items);
			}

			static _doMod_removeArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (modInfo.names) {
					this._doEnsureArray({obj: modInfo, prop: "names"});
					modInfo.names.forEach(nameToRemove => {
						const ixOld = valExisting.findIndex(it => it.name === nameToRemove);
						if (~ixOld) valExisting.splice(ixOld, 1);
						else {
							if (!modInfo.force) throw new Error(`${msgPtFailed} Could not find "${propPath.join(".")}" item with name "${nameToRemove}" to remove`);
						}
					});
				} else if (modInfo.items) {
					this._doEnsureArray({obj: modInfo, prop: "items"});
					modInfo.items.forEach(itemToRemove => {
						const ixOld = valExisting.findIndex(it => it === itemToRemove);
						if (~ixOld) valExisting.splice(ixOld, 1);
						else throw new Error(`${msgPtFailed} Could not find "${propPath.join(".")}" item "${itemToRemove}" to remove`);
					});
				} else throw new Error(`${msgPtFailed} One of "names" or "items" must be provided!`);
			}

			static _doMod_renameArr ({copyTo, copyFrom, modInfo, msgPtFailed, propPath, isThrow = true}) {
				this._doEnsureArray({obj: modInfo, prop: "renames"});

				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (!valExisting) {
					if (isThrow) throw new Error(`${msgPtFailed} Could not find "${propPath.join(".")}" array`);
					return;
				}

				modInfo.renames
					.forEach(rename => {
						const ent = valExisting.find(ent => ent?.name === rename.rename);
						if (!ent) {
							if (isThrow) throw new Error(`${msgPtFailed} Could not find "${propPath.join(".")}" item with name "${rename.rename}" to rename`);
							return;
						}

						ent.name = rename.with;
					});
			}

			static _doMod_calculateProp ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const tgt = MiscUtil.getOrSet(copyTo, ...propPath, {});
				const toExec = modInfo.formula.replace(/<\$([^$]+)\$>/g, (...m) => {
					switch (m[1]) {
						case "prof_bonus": return Parser.crToPb(copyTo.cr);
						case "dex_mod": return Parser.getAbilityModNumber(copyTo.dex);
						default: throw new Error(`${msgPtFailed} Unknown variable "${m[1]}"`);
					}
				});
				// TODO(Future) add option to format as bonus
				// eslint-disable-next-line no-eval
				tgt[modInfo.prop] = eval(DataUtil.generic.variableResolver.getCleanMathExpression(toExec));
			}

			static _doMod_scalarAddProp ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const tgt = MiscUtil.get(copyTo, ...propPath);
				if (!tgt) return;

				const applyTo = (k) => {
					const out = Number(tgt[k]) + modInfo.scalar;
					const isString = typeof tgt[k] === "string";
					tgt[k] = isString ? `${out >= 0 ? "+" : ""}${out}` : out;
				};

				if (modInfo.prop === "*") Object.keys(tgt).forEach(k => applyTo(k));
				else applyTo(modInfo.prop);
			}

			static _doMod_scalarMultProp ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const tgt = MiscUtil.get(copyTo, ...propPath);
				if (!tgt) return;

				const applyTo = (k) => {
					let out = Number(tgt[k]) * modInfo.scalar;
					if (modInfo.floor) out = Math.floor(out);
					const isString = typeof tgt[k] === "string";
					tgt[k] = isString ? `${out >= 0 ? "+" : ""}${out}` : out;
				};

				if (modInfo.prop === "*") Object.keys(tgt).forEach(k => applyTo(k));
				else applyTo(modInfo.prop);
			}

			static _doMod_addSenses ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				this._doEnsureArray({obj: modInfo, prop: "senses"});
				copyTo.senses = copyTo.senses || [];
				modInfo.senses.forEach(sense => {
					let found = false;
					for (let i = 0; i < copyTo.senses.length; ++i) {
						const m = new RegExp(`${sense.type} (\\d+)`, "i").exec(copyTo.senses[i]);
						if (m) {
							found = true;
							// if the creature already has a greater sense of this type, do nothing
							if (Number(m[1]) < sense.range) {
								copyTo.senses[i] = `${sense.type} ${sense.range} ft.`;
							}
							break;
						}
					}

					if (!found) copyTo.senses.push(`${sense.type} ${sense.range} ft.`);
				});
			}

			static _doMod_addSaves ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				copyTo.save = copyTo.save || {};
				Object.entries(modInfo.saves).forEach(([save, mode]) => {
					// mode: 1 = proficient; 2 = expert
					const total = mode * Parser.crToPb(copyTo.cr) + Parser.getAbilityModNumber(copyTo[save]);
					const asText = total >= 0 ? `+${total}` : total;
					if (copyTo.save && copyTo.save[save]) {
						// update only if ours is larger (prevent reduction in save)
						if (Number(copyTo.save[save]) < total) copyTo.save[save] = asText;
					} else copyTo.save[save] = asText;
				});
			}

			static _doMod_addSkills ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				copyTo.skill = copyTo.skill || {};
				Object.entries(modInfo.skills).forEach(([skill, mode]) => {
					// mode: 1 = proficient; 2 = expert
					const total = mode * Parser.crToPb(copyTo.cr) + Parser.getAbilityModNumber(copyTo[Parser.skillToAbilityAbv(skill)]);
					const asText = total >= 0 ? `+${total}` : total;
					if (copyTo.skill && copyTo.skill[skill]) {
						// update only if ours is larger (prevent reduction in skill score)
						if (Number(copyTo.skill[skill]) < total) copyTo.skill[skill] = asText;
					} else copyTo.skill[skill] = asText;
				});
			}

			static _doMod_addAllSaves ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				return this._doMod_addSaves({
					copyTo,
					copyFrom,
					modInfo: {
						mode: "addSaves",
						saves: Object.keys(Parser.ATB_ABV_TO_FULL).mergeMap(it => ({[it]: modInfo.saves})),
					},
					msgPtFailed,
				});
			}

			static _doMod_addAllSkills ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				return this._doMod_addSkills({
					copyTo,
					copyFrom,
					modInfo: {
						mode: "addSkills",
						skills: Object.keys(Parser.SKILL_TO_ATB_ABV).mergeMap(it => ({[it]: modInfo.skills})),
					},
					msgPtFailed,
				});
			}

			static _doMod_addSpells ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				if (!copyTo.spellcasting) throw new Error(`${msgPtFailed} Creature did not have a spellcasting property!`);

				const spellcasting = modInfo.name
					? copyTo.spellcasting.find(ent => ent.name === modInfo.name)
					: copyTo.spellcasting[0];

				if (modInfo.name && !spellcasting) throw new Error(`${msgPtFailed} Creature did not have spellcasting trait named "${modInfo.name}"!`);

				if (modInfo.spells) {
					const spells = spellcasting.spells;

					Object.keys(modInfo.spells).forEach(k => {
						if (!spells[k]) spells[k] = modInfo.spells[k];
						else {
							// merge the objects
							const spellCategoryNu = modInfo.spells[k];
							const spellCategoryOld = spells[k];
							Object.keys(spellCategoryNu).forEach(kk => {
								if (!spellCategoryOld[kk]) spellCategoryOld[kk] = spellCategoryNu[kk];
								else {
									if (typeof spellCategoryOld[kk] === "object") {
										if (spellCategoryOld[kk] instanceof Array) spellCategoryOld[kk] = spellCategoryOld[kk].concat(spellCategoryNu[kk]).sort(SortUtil.ascSortLower);
										else throw new Error(`${msgPtFailed} Object at key ${kk} not an array!`);
									} else spellCategoryOld[kk] = spellCategoryNu[kk];
								}
							});
						}
					});
				}

				["constant", "will", "ritual"].forEach(prop => {
					if (!modInfo[prop]) return;
					modInfo[prop].forEach(sp => (spellcasting[prop] = spellcasting[prop] || []).push(sp));
				});

				["recharge", "legendary", "charges", "rest", "restLong", "daily", "weekly", "monthly", "yearly"].forEach(prop => {
					if (!modInfo[prop]) return;

					Object.entries(modInfo[prop])
						.forEach(([k, spells]) => {
							if (!VeCt.SPELL_USES_KEYS.has(k) && !VeCt.SPELL_USES_KEYS_EACH.has(k)) return;

							spellcasting[prop] ||= {};

							spells.forEach(sp => (spellcasting[prop][k] ||= []).push(sp));
						});
				});
			}

			static _doMod_replaceSpells ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				if (!copyTo.spellcasting) throw new Error(`${msgPtFailed} Creature did not have a spellcasting property!`);

				const spellcasting = copyTo.spellcasting[0];

				const handleReplace = (curSpells, replaceMeta, k) => {
					this._doEnsureArray({obj: replaceMeta, prop: "with"});

					const ix = curSpells[k].indexOf(replaceMeta.replace);
					if (~ix) {
						curSpells[k].splice(ix, 1, ...replaceMeta.with);
						curSpells[k].sort(SortUtil.ascSortLower);
					} else throw new Error(`${msgPtFailed} Could not find spell "${replaceMeta.replace}" to replace`);
				};

				if (modInfo.spells) {
					const trait0 = spellcasting.spells;
					Object.keys(modInfo.spells).forEach(k => { // k is e.g. "4"
						if (trait0[k]) {
							const replaceMetas = modInfo.spells[k];
							const curSpells = trait0[k];
							replaceMetas.forEach(replaceMeta => handleReplace(curSpells, replaceMeta, "spells"));
						}
					});
				}

				// TODO should be extended  to handle all non-slot-based spellcasters
				["daily"].forEach(prop => {
					if (!modInfo[prop]) return;

					Object.entries(modInfo[prop])
						.forEach(([k, replaceMetas]) => {
							if (!VeCt.SPELL_USES_KEYS.has(k) && !VeCt.SPELL_USES_KEYS_EACH.has(k)) return;

							replaceMetas.forEach(replaceMeta => handleReplace(spellcasting[prop], replaceMeta, k));
						});
				});
			}

			static _doMod_removeSpells ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				if (!copyTo.spellcasting) throw new Error(`${msgPtFailed} Creature did not have a spellcasting property!`);

				const spellcasting = copyTo.spellcasting[0];

				if (modInfo.spells) {
					const spells = spellcasting.spells;

					Object.keys(modInfo.spells).forEach(k => {
						if (!spells[k]?.spells) return;

						spells[k].spells = spells[k].spells.filter(it => !modInfo.spells[k].includes(it));
					});
				}

				["constant", "will", "ritual"].forEach(prop => {
					if (!modInfo[prop]) return;
					spellcasting[prop].filter(it => !modInfo[prop].includes(it));
				});

				["recharge", "legendary", "charges", "rest", "restLong", "daily", "weekly", "monthly", "yearly"].forEach(prop => {
					if (!modInfo[prop]) return;

					Object.entries(modInfo[prop])
						.forEach(([k, spells]) => {
							if (!VeCt.SPELL_USES_KEYS.has(k) && !VeCt.SPELL_USES_KEYS_EACH.has(k)) return;

							spellcasting[prop] ||= {};

							spellcasting[prop][k] = spellcasting[prop][k].filter(it => !spells.includes(it));
						});
				});
			}

			static _doMod_scalarAddHit ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (!valExisting) return;

				const re = /{@hit ([-+]?\d+)}/g;
				MiscUtil.set(
					copyTo,
					...propPath,
					this._WALKER.walk(
						valExisting,
						{
							string: (str) => {
								return str
									.replace(re, (m0, m1) => `{@hit ${Number(m1) + modInfo.scalar}}`);
							},
						},
					),
				);
			}

			static _doMod_scalarAddDc ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const valExisting = MiscUtil.get(copyTo, ...propPath);
				if (!valExisting) return;

				const re = /{@dc (\d+)(?:\|[^}]+)?}/g;
				MiscUtil.set(
					copyTo,
					...propPath,
					this._WALKER.walk(
						valExisting,
						{
							string: (str) => {
								return str
									.replace(re, (m0, m1) => `{@dc ${Number(m1) + modInfo.scalar}}`);
							},
						},
					),
				);
			}

			static _doMod_maxSize ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				const sizes = [...copyTo.size].sort(SortUtil.ascSortSize);

				const ixsCur = sizes.map(it => Parser.SIZE_ABVS.indexOf(it));
				const ixMax = Parser.SIZE_ABVS.indexOf(modInfo.max);

				if (!~ixMax || ixsCur.some(ix => !~ix)) throw new Error(`${msgPtFailed} Unhandled size!`);

				const ixsNxt = ixsCur.filter(ix => ix <= ixMax);
				if (!ixsNxt.length) ixsNxt.push(ixMax);

				copyTo.size = ixsNxt.map(ix => Parser.SIZE_ABVS[ix]);
			}

			static _doMod_scalarMultXp ({copyTo, copyFrom, modInfo, msgPtFailed}) {
				const getOutput = (input) => {
					let out = input * modInfo.scalar;
					if (modInfo.floor) out = Math.floor(out);
					return out;
				};

				if (copyTo.cr.xp) copyTo.cr.xp = getOutput(copyTo.cr.xp);
				else {
					const curXp = Parser.crToXpNumber(copyTo.cr);
					if (!copyTo.cr.cr) copyTo.cr = {cr: copyTo.cr};
					copyTo.cr.xp = getOutput(curXp);
				}
			}

			static _doMod_setProp ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const propPathCombined = modInfo.prop ? modInfo.prop.split(".") : [];
				if (propPath != null && !CollectionUtil.deepEquals(propPath, ["*"])) propPathCombined.unshift(...propPath);
				MiscUtil.set(copyTo, ...propPathCombined, MiscUtil.copyFast(modInfo.value));
			}

			static _doMod_prefixSuffixStringProp ({copyTo, copyFrom, modInfo, msgPtFailed, propPath}) {
				const propPathCombined = modInfo.prop ? modInfo.prop.split(".") : [];
				if (propPath != null && !CollectionUtil.deepEquals(propPath, ["*"])) propPathCombined.unshift(...propPath);
				const str = MiscUtil.get(copyTo, ...propPathCombined);
				if (str == null || !(typeof str === "string")) return;
				MiscUtil.set(copyTo, ...propPathCombined, `${modInfo.prefix || ""}${str}${modInfo.suffix || ""}`);
			}

			static _doMod_handleProp ({copyTo, copyFrom, modInfos, msgPtFailed, prop = null}) {
				const propPath = prop ? prop.split(".") : null;

				modInfos.forEach(modInfo => {
					if (typeof modInfo === "string") {
						switch (modInfo) {
							case "remove": return propPath ? MiscUtil.delete(copyTo, ...propPath) : delete copyTo[prop];
							default: throw new Error(`${msgPtFailed} Unhandled mode: ${modInfo}`);
						}
					}

					switch (modInfo.mode) {
						case "appendStr": return this._doMod_appendStr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "replaceName": return this._doMod_replaceName({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "replaceTxt": return this._doMod_replaceTxt({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "prependArr": return this._doMod_prependArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "appendArr": return this._doMod_appendArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "replaceArr": return this._doMod_replaceArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "replaceOrAppendArr": return this._doMod_replaceOrAppendArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "appendIfNotExistsArr": return this._doMod_appendIfNotExistsArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "insertArr": return this._doMod_insertArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "removeArr": return this._doMod_removeArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "renameArr": return this._doMod_renameArr({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "calculateProp": return this._doMod_calculateProp({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "scalarAddProp": return this._doMod_scalarAddProp({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "scalarMultProp": return this._doMod_scalarMultProp({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "setProp": return this._doMod_setProp({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "prefixSuffixStringProp": return this._doMod_prefixSuffixStringProp({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						// region Bestiary specific
						case "addSenses": return this._doMod_addSenses({copyTo, copyFrom, modInfo, msgPtFailed});
						case "addSaves": return this._doMod_addSaves({copyTo, copyFrom, modInfo, msgPtFailed});
						case "addSkills": return this._doMod_addSkills({copyTo, copyFrom, modInfo, msgPtFailed});
						case "addAllSaves": return this._doMod_addAllSaves({copyTo, copyFrom, modInfo, msgPtFailed});
						case "addAllSkills": return this._doMod_addAllSkills({copyTo, copyFrom, modInfo, msgPtFailed});
						case "addSpells": return this._doMod_addSpells({copyTo, copyFrom, modInfo, msgPtFailed});
						case "replaceSpells": return this._doMod_replaceSpells({copyTo, copyFrom, modInfo, msgPtFailed});
						case "removeSpells": return this._doMod_removeSpells({copyTo, copyFrom, modInfo, msgPtFailed});
						case "maxSize": return this._doMod_maxSize({copyTo, copyFrom, modInfo, msgPtFailed});
						case "scalarMultXp": return this._doMod_scalarMultXp({copyTo, copyFrom, modInfo, msgPtFailed});
						case "scalarAddHit": return this._doMod_scalarAddHit({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						case "scalarAddDc": return this._doMod_scalarAddDc({copyTo, copyFrom, modInfo, msgPtFailed, propPath});
						// endregion
						default: throw new Error(`${msgPtFailed} Unhandled mode: ${modInfo.mode}`);
					}
				});
			}

			/**
			 * @param copyTo
			 * @param copyFrom
			 * @param modInfos
			 * @param msgPtFailed
			 * @param {?array} props
			 * @param isExternalApplicationIdentityOnly
			 * @private
			 */
			static _doMod ({copyTo, copyFrom, modInfos, msgPtFailed, props = null, isExternalApplicationIdentityOnly}) {
				if (isExternalApplicationIdentityOnly) return;

				if (props?.length) props.forEach(prop => this._doMod_handleProp({copyTo, copyFrom, modInfos, msgPtFailed, prop}));
				// special case for "no property" modifications, i.e. underscore-key'd
				else this._doMod_handleProp({copyTo, copyFrom, modInfos, msgPtFailed});
			}

			static _PROPS_TAIL = [
				"_",
				"*",
			];

			static _sortProps (propA, propB) {
				return SortUtil.ascSort(this._PROPS_TAIL.indexOf(propA), this._PROPS_TAIL.indexOf(propB));
			}

			static getCopy (impl, copyFrom, copyTo, templates, {isExternalApplicationKeepCopy = false, isExternalApplicationIdentityOnly = false} = {}) {
				this._WALKER ||= MiscUtil.getWalker();

				if (isExternalApplicationKeepCopy) copyTo.__copy = MiscUtil.copyFast(copyFrom);

				const msgPtFailed = `Failed to apply _copy to "${copyTo.name}" ("${copyTo.source}").`;

				const copyMeta = copyTo._copy || {};

				if (copyMeta._mod) this._normaliseMods(copyMeta);

				// fetch and apply any external template -- append them to existing copy mods where available
				let templatesToApply = null;
				let templateErrors = [];
				if (copyMeta._templates?.length) {
					templatesToApply = copyMeta._templates
						.map(({name: templateName, source: templateSource}) => {
							templateName = templateName.toLowerCase().trim();
							templateSource = templateSource.toLowerCase().trim();

							const template = templates
								.find(({name, source}) => name.toLowerCase().trim() === templateName && source.toLowerCase().trim() === templateSource);

							if (!template) {
								templateErrors.push(`Could not find traits to apply with name "${templateName}" and source "${templateSource}"`);
								return null;
							}

							return MiscUtil.copyFast(template);
						})
						.filter(Boolean);

					templatesToApply
						.forEach(template => {
							if (!template.apply._mod) return;

							this._normaliseMods(template.apply);

							if (!copyMeta._mod) {
								copyMeta._mod = template.apply._mod;
								return;
							}

							Object.entries(template.apply._mod)
								.forEach(([k, v]) => {
									if (copyMeta._mod[k]) copyMeta._mod[k] = copyMeta._mod[k].concat(v);
									else copyMeta._mod[k] = v;
								});
						});

					copyTo._copy_templates = copyMeta._templates.map(({name, source}) => ({name, source}));

					delete copyMeta._templates;
				}

				if (templateErrors.length) throw new Error(`${msgPtFailed} ${templateErrors.join("; ")}`);

				const copyToRootProps = new Set(Object.keys(copyTo));

				// copy over required values
				Object.keys(copyFrom).forEach(k => {
					if (copyTo[k] === null) return delete copyTo[k];
					if (copyTo[k] == null) {
						if (DataUtil.generic._MERGE_REQUIRES_PRESERVE_BASE[k] || impl?._MERGE_REQUIRES_PRESERVE[k]) {
							if (copyTo._copy._preserve?.["*"] || copyTo._copy._preserve?.[k]) copyTo[k] = copyFrom[k];
						} else copyTo[k] = copyFrom[k];
					}
				});

				// apply any root template properties after doing base copy
				if (templatesToApply?.length) {
					templatesToApply
						.forEach(template => {
							if (!template.apply?._root) return;

							Object.entries(template.apply._root)
								.filter(([k, v]) => !copyToRootProps.has(k)) // avoid overwriting any real root properties
								.forEach(([k, v]) => copyTo[k] = v);
						});
				}

				// apply mods
				if (copyMeta._mod) {
					// pre-convert any dynamic text
					Object.entries(copyMeta._mod).forEach(([k, v]) => {
						copyMeta._mod[k] = DataUtil.generic.variableResolver.resolve({obj: v, ent: copyTo});
					});

					Object.entries(copyMeta._mod)
						.sort(([propA], [propB]) => this._sortProps(propA, propB))
						.forEach(([prop, modInfos]) => {
							if (prop === "*") this._doMod({copyTo, copyFrom, modInfos, props: DataUtil.generic.COPY_ENTRY_PROPS, msgPtFailed, isExternalApplicationIdentityOnly});
							else if (prop === "_") this._doMod({copyTo, copyFrom, modInfos, msgPtFailed, isExternalApplicationIdentityOnly});
							else this._doMod({copyTo, copyFrom, modInfos, props: [prop], msgPtFailed, isExternalApplicationIdentityOnly});
						});
				}

				// add filter tag
				copyTo._isCopy = true;

				// cleanup
				delete copyTo._copy;
			}
		};
DataUtil.generic.variableResolver = variableResolver;
DataUtil.generic.copyApplier = copyApplier;
/** What a creature keeps of its own only when it says so (5e.tools' DataUtil.monster). */
const MONSTER_IMPL = { _MERGE_REQUIRES_PRESERVE: { legendaryGroup: true, environment: true, soundClip: true, altArt: true, variant: true, dragonCastingColor: true, familiar: true } };
return { copyApplier, Parser, MiscUtil, MONSTER_IMPL };
})();

const FiveTools = (() => {
  const V = FiveToolsVendor;
  const SIZES = { F: 'Fine', D: 'Diminutive', T: 'Tiny', S: 'Small', M: 'Medium', L: 'Large', H: 'Huge', G: 'Gargantuan', C: 'Colossal', V: 'Varies' };
  const ABILITY = { str: 'strength', dex: 'dexterity', con: 'constitution', int: 'intelligence', wis: 'wisdom', cha: 'charisma' };
  const ABILITY_ORDER = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const keyOf = (name, source) => `${String(name).toLowerCase()}|${String(source).toLowerCase()}`;
  /** Python's str.title(): every run of letters gets a capital. */
  const title = (s) => String(s).replace(/[A-Za-z]+/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());

  // ── copies: a creature written as another plus changes ──
  /**
   * Resolves every `_copy` among `monsters` (all the books loaded) with 5e.tools' own code.
   * Returns { ok: [creatures], failed: [{ name, source, why }], needs: Set(sources to load first) }.
   */
  function resolveCopies(monsters, templates) {
    const byKey = new Map();
    for (const m of monsters) if (!byKey.has(keyOf(m.name, m.source))) byKey.set(keyOf(m.name, m.source), m);
    // templates can be written as copies of other templates too
    templates = V.MiscUtil.copyFast(templates || []);
    const NONE = { _MERGE_REQUIRES_PRESERVE: {} };
    for (let pass = 0; pass < 4; pass++) for (const t of templates) {
      if (!t._copy) continue;
      const parent = templates.find((x) => x !== t && keyOf(x.name, x.source) === keyOf(t._copy.name, t._copy.source));
      if (!parent || parent._copy) continue;
      try { V.copyApplier.getCopy(NONE, V.MiscUtil.copyFast(parent), t, null, {}); } catch (e) { /* left as it is: creatures using it are reported */ }
      delete t._copy;
    }
    templates = templates.filter((t) => t.apply);
    const needs = new Set(), failed = new Map(), busy = new Set();
    const resolve = (m) => {
      if (!m._copy) return true;
      const k = keyOf(m.name, m.source);
      if (failed.has(k)) return false;
      if (busy.has(k)) { failed.set(k, 'copies itself'); return false; }
      const parent = byKey.get(keyOf(m._copy.name, m._copy.source));
      if (!parent) { needs.add(m._copy.source); failed.set(k, `copies ${m._copy.name} (${m._copy.source}), which is not loaded`); return false; }
      busy.add(k);
      try {
        if (!resolve(parent)) { failed.set(k, `copies ${parent.name} (${parent.source}), which could not be worked out`); return false; }
        V.copyApplier.getCopy(V.MONSTER_IMPL, V.MiscUtil.copyFast(parent), m, templates || [], {});
        if (m._copy) delete m._copy;
        return true;
      } catch (e) { failed.set(k, String(e && e.message ? e.message : e)); return false; } finally { busy.delete(k); }
    };
    const ok = [];
    for (const m of monsters) if (resolve(m)) ok.push(m);
    return { ok, failed: monsters.filter((m) => failed.has(keyOf(m.name, m.source))).map((m) => ({ name: m.name, source: m.source, why: failed.get(keyOf(m.name, m.source)) })), needs };
  }

  // ── inline tags, e.g. {@damage 2d8 + 5} or {@condition Charmed|XPHB} ──
  const TAG = /\{@(\w+)((?:\s[^{}]*)?)\}/g;
  const ORDINAL_WORD = { 1: 'First', 2: 'Second', 3: 'Third', 4: 'Fourth' };
  const SPELL_ALIASES = { feeblemind: 'befuddlement', brandingsmite: 'shiningsmite' };
  const LINK_RE = /\[\[[^|\]]*\|([^\]]*)\]\]/g;
  const unlink = (s) => String(s).replace(LINK_RE, '$1');

  function attack(codes, roll) {
    const reach = [], kinds = new Set();
    for (let code of codes.split(',')) {
      code = code.trim(); if (!code) continue;
      reach.push({ m: 'Melee', r: 'Ranged', g: 'Magical', a: 'Area' }[code[0]] || code[0].toUpperCase());
      kinds.add({ w: 'Weapon ', s: 'Spell ', p: 'Power ' }[code[1]] || '');
    }
    const kind = kinds.size === 1 ? [...kinds][0] : '';
    return `${[...new Set(reach)].join(' or ')} ${roll ? '' : kind}Attack${roll ? ' Roll' : ''}:`;
  }

  /** A converter for one run: `spellNote(name)` gives the spell's note (path without .md) or null. */
  function converter(opts) {
    const spellNote = (opts && opts.spellNote) || (() => null);
    const sourceName = (opts && opts.sourceName) || ((s) => s);
    const spellLink = (name, shown) => {
      const k = norm(name);
      const note = spellNote(SPELL_ALIASES[k] || k, name);
      return note ? `[[${note}|${shown}]]` : shown;
    };
    const oneTag = (_all, tag, rest) => {
      const body = (rest || '').trim();
      const p = body ? body.split('|') : [''];
      const at = (i) => (p.length > i && p[i].trim() ? p[i].trim() : '');
      switch (tag) {
        case 'spell': return spellLink(p[0].trim(), at(2) || p[0].trim());
        case 'atk': return attack(body, false);
        case 'atkr': return attack(body, true);
        case 'hit': return /^[+\-−]/.test(p[0]) || !/^\d/.test(p[0]) ? p[0] : '+' + p[0];
        case 'h': return 'Hit: ';
        case 'hom': return 'Hit or Miss: ';
        case 'damage': case 'dice': case 'scaledice': case 'scaledamage': case 'autodice': {
          const shown = tag.startsWith('scale') ? (at(2) || p[0]) : (at(1) || p[0]);
          return shown.replace('summonSpellLevel', "the spell's level").replace('summonClassLevel', 'your class level');
        }
        case 'dc': return at(1) || `DC ${p[0]}`;
        case 'd20': return at(1) || (/^[+\-]/.test(p[0]) ? p[0] : '+' + p[0]);
        case 'skillCheck': { const n = body.split(' ').pop(); return /^[+\-]/.test(n) ? n : '+' + n; }
        case 'actSave': return `${title(ABILITY[p[0]] || p[0])} Saving Throw:`;
        case 'actSaveFail': return `${ORDINAL_WORD[p[0]] || ''} Failure:`.trim();
        case 'actSaveFailBy': return `Failure by ${p[0]} or More:`;
        case 'actSaveSuccess': return 'Success:';
        case 'actSaveSuccessOrFail': return 'Failure or Success:';
        case 'actTrigger': return 'Trigger:';
        case 'actResponse': return p[0] === 'd' ? 'Response—' : 'Response:';
        case 'recharge': return p[0] && p[0] !== '6' ? `(Recharge ${p[0]}–6)` : '(Recharge 6)';
        case 'hitYourSpellAttack': return body || 'your spell attack modifier';
        case 'dcYourSpellSave': return body || 'your spell save DC';
        case 'chance': return at(1) || `${p[0]} percent`;
        case 'quickref': return at(4) || p[0];
        case 'deity': return at(3) || p[0];
        case 'variantrule': return at(2) || p[0].replace(/\s*\[[^\]]*\]$/, '');
        // name|class|classSource|level|source|display  and  name|class|classSource|subclass|subclassSource|level|source|display
        case 'classFeature': return at(5) || p[0];
        case 'subclassFeature': return at(7) || p[0];
        case 'note': case 'i': case 'b': case 'bold': case 'italic': case 'u': case 's': case 'filter': case 'book': case 'adventure':
        case 'link': case '5etools': case 'color': case 'highlight': case 'sup': case 'sub': case 'kbd': case 'code': case 'homebrew':
          return p[0];
      }
      return at(2) || p[0];
    };
    const tags = (s) => {
      s = String(s);
      for (let i = 0; i < 8; i++) { const next = s.replace(TAG, oneTag); if (next === s) break; s = next; }
      return s.replace(/[ \t\r\n]+/g, ' ').replace(/ +([,.;!?)])/g, '$1').trim();
    };

    // ── entries → text ──
    const label = (name) => { name = unlink(tags(name)); return !name || '.:!?—'.includes(name[name.length - 1]) ? name : name + '.'; };
    const cellText = (c) => {
      if (c && typeof c === 'object') {
        if (c.type === 'cell') { const r = c.roll || {}; return 'exact' in r ? String(r.exact) : 'min' in r ? `${r.min}–${r.max}` : text(c.entry || ''); }
        return text(c);
      }
      return tags(c);
    };
    const tableText = (t) => {
      const cols = (t.colLabels || []).map(tags);
      const rows = (t.rows || []).map((r) => { const cells = (r && !Array.isArray(r) ? (r.row || []) : r).map(cellText); return cells.length > 1 ? `${cells[0]}: ${cells.slice(1).join('; ')}` : cells[0] || ''; });
      let head = tags(t.caption || '');
      if (cols.length) head = (head ? head + ' ' : '') + '(' + cols.join(' / ') + ')';
      return (head ? head + ' ' : '') + rows.filter(Boolean).join(' | ');
    };
    const text = (e) => {
      if (e == null) return '';
      if (typeof e !== 'object') return tags(e);
      if (Array.isArray(e)) return e.map(text).filter(Boolean).join(' ');
      const kind = e.type;
      if (kind === 'list') return (e.items || []).map(text).filter(Boolean).map((t) => '• ' + t).join(' ');
      if (kind === 'item' || kind === 'itemSub' || kind === 'itemSpell') return `${label(e.name || '')} ${text(e.entries != null ? e.entries : e.entry != null ? e.entry : '')}`.trim();
      if (kind === 'table') return tableText(e);
      if (kind === 'image' || kind === 'gallery') return '';
      const body = text(e.entries != null ? e.entries : e.entry != null ? e.entry : e.items != null ? e.items : '');
      return e.name ? `${label(e.name)} ${body}`.trim() : body;
    };
    const isNamedList = (e) => e && typeof e === 'object' && e.type === 'list' && (e.items || []).length
      && e.items.every((i) => i && typeof i === 'object' && ['item', 'itemSub', 'itemSpell'].includes(i.type) && i.name);
    /** A trait's text with its named parts as a list under it: "- **Name.** text". */
    const withList = (desc, lines) => {
      const list = lines.filter(([, d]) => d).map(([n, d]) => (n ? `- **${n}** ${d}` : `- ${d}`)).join('\n');
      return list ? (desc ? `${desc}\n\n${list}` : list) : desc;
    };
    /** A { name, entries } block as a trait. */
    const trait = (block, name) => {
      const desc = [], nested = [];
      for (const e of block.entries || []) {
        if (isNamedList(e)) for (const i of e.items) nested.push([label(i.name), text(i.entries != null ? i.entries : i.entry != null ? i.entry : '')]);
        else if (e && typeof e === 'object' && ['entries', 'inset', 'variantInner', 'variant'].includes(e.type) && e.name) nested.push([label(e.name), text(e.entries || '')]);
        else if (e && typeof e === 'object' && e.type === 'table') nested.push([label(e.caption || ''), tableText(Object.assign({}, e, { caption: '' }))]);
        else { const t = text(e); if (!t) continue; if (nested.length) nested.push(['', t]); else desc.push(t); }
      }
      return { name: unlink(tags(name == null ? block.name || '' : name)), desc: withList(desc.join(' '), nested) };
    };

    // ── spellcasting ──
    const ordinal = (n) => { n = Number(n); return `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`; };
    const spellNames = (arr) => (arr || []).map((s) => { if (s && typeof s === 'object') { if (s.hidden) return ''; s = s.entry || ''; } return tags(s); }).filter(Boolean).join(', ');
    const FREQUENCY = [['daily', 'Day'], ['rest', 'Rest'], ['restLong', 'Long Rest'], ['weekly', 'Week'], ['monthly', 'Month'], ['yearly', 'Year']];
    const spellTrait = (sc) => {
      const hidden = new Set(sc.hidden || []);
      const lines = [];
      const count = (k) => -Number(String(k).replace(/\D/g, '') || 0);
      const sorted = (o) => Object.keys(o).sort((a, b) => count(a) - count(b));
      if (sc.constant && !hidden.has('constant')) lines.push(['Constant:', spellNames(sc.constant)]);
      if (sc.will && !hidden.has('will')) lines.push(['At Will:', spellNames(sc.will)]);
      for (const [key, unit] of FREQUENCY) if (sc[key] && !hidden.has(key)) for (const k of sorted(sc[key])) lines.push([`${k.replace(/e+$/, '')}/${unit}${k.endsWith('e') ? ' Each' : ''}:`, spellNames(sc[key][k])]);
      if (sc.recharge && !hidden.has('recharge')) for (const k of sorted(sc.recharge)) lines.push([k !== '6' ? `Recharge ${k}–6:` : 'Recharge 6:', spellNames(sc.recharge[k])]);
      if (sc.charges && !hidden.has('charges')) for (const k of sorted(sc.charges)) lines.push([`${k} Charge${k === '1' ? '' : 's'}:`, spellNames(sc.charges[k])]);
      if (sc.legendary && !hidden.has('legendary')) for (const k of sorted(sc.legendary)) lines.push([`${k} Legendary Action${k === '1' ? '' : 's'}:`, spellNames(sc.legendary[k])]);
      if (sc.ritual && !hidden.has('ritual')) lines.push(['Rituals:', spellNames(sc.ritual)]);
      if (sc.spells && !hidden.has('spells')) {
        for (const lvl of Object.keys(sc.spells).sort((a, b) => Number(a) - Number(b))) {
          const o = sc.spells[lvl] || {};
          let lab;
          if (lvl === '0') lab = 'Cantrips (at will):';
          else if (o.lower) lab = `${ordinal(o.lower)}–${ordinal(lvl)} level (${o.slots} ${ordinal(lvl)}-level slot${o.slots === 1 ? '' : 's'}):`;
          else if (o.slots) lab = `${ordinal(lvl)} level (${o.slots} slot${o.slots === 1 ? '' : 's'}):`;
          else lab = `${ordinal(lvl)} level:`;
          lines.push([lab, spellNames(o.spells)]);
        }
      }
      const footer = text(sc.footerEntries);
      let desc = withList(text(sc.headerEntries), lines);
      if (footer) desc = desc ? `${desc}\n\n${footer}` : footer;
      return { name: unlink(tags(sc.name || 'Spellcasting')), desc };
    };

    // ── header fields ──
    const ALIGN = { L: 'lawful', N: 'neutral', NX: 'neutral', NY: 'neutral', C: 'chaotic', G: 'good', E: 'evil', U: 'unaligned', A: 'any alignment' };
    const alignList = (codes) => {
      const s = new Set(codes), has = (...x) => x.every((c) => s.has(c));
      if (codes.length === 1) return ALIGN[codes[0]] || codes[0];
      if (codes.length === 2) return codes.map((c) => ALIGN[c] || c).join(' ');
      if (codes.length === 3 && s.size === 3 && has('NX', 'NY', 'N')) return 'any neutral alignment';
      if (codes.length === 4) {
        for (const [axis, word] of [[['L', 'NX', 'C'], { G: 'good', E: 'evil' }], [['G', 'NY', 'E'], { L: 'lawful', C: 'chaotic' }]]) {
          const rest = [...s].filter((c) => !axis.includes(c));
          if (has(...axis) && rest.length === 1 && word[rest[0]]) return `any ${word[rest[0]]} alignment`;
        }
      }
      if (codes.length === 5) for (const [missing, word] of [['G', 'good'], ['E', 'evil'], ['L', 'lawful'], ['C', 'chaotic']]) {
        const want = ['L', 'NX', 'C', 'G', 'NY', 'E'].filter((c) => c !== missing);
        if (s.size === 5 && has(...want)) return `any non-${word} alignment`;
      }
      return [...new Set(codes.map((c) => ALIGN[c] || c))].join(' ');
    };
    const alignment = (m) => {
      const a = m.alignment; if (!a || !a.length) return '';
      let out;
      if (a.every((x) => typeof x === 'string')) out = alignList(a);
      else out = a.map((x) => (typeof x === 'string' ? ALIGN[x] || x : 'special' in x ? tags(x.special) : 'alignment' in x ? alignList(x.alignment) + (x.chance ? ` (${x.chance}%)` : '') + (x.note ? ` ${tags(x.note)}` : '') : '')).filter(Boolean).join(' or ');
      return m.alignmentPrefix ? `${tags(m.alignmentPrefix)} ${out}`.trim() : out;
    };
    const creatureType = (m) => {
      const t = m.type;
      if (typeof t === 'string') return [t, ''];
      let base = t.type;
      if (base && typeof base === 'object') base = (base.choose || []).join(' or ');
      const sub = [];
      if (t.swarmSize) sub.push(`swarm of ${SIZES[t.swarmSize] || t.swarmSize} ${base}s`);
      for (const tag of t.tags || []) sub.push(typeof tag === 'string' ? tag : `${tag.prefix || ''} ${tag.tag || ''}`.trim());
      if (t.note) sub.push(tags(t.note).replace(/^[()]+|[()]+$/g, ''));
      return [String(base), sub.filter(Boolean).join(', ')];
    };
    const armorClass = (m) => {
      const items = m.ac || []; if (!items.length) return [null, ''];
      const notes = []; let ac; const first = items[0];
      if (typeof first === 'number') ac = first;
      else if (first && typeof first === 'object' && 'special' in first) ac = tags(first.special);
      else if (first && typeof first === 'object') {
        ac = first.ac; const bits = (first.from || []).map(tags); if (first.condition) bits.push(tags(first.condition)); if (bits.length) notes.push(bits.join(', '));
      } else ac = tags(first);
      for (const other of items.slice(1)) {
        if (typeof other === 'number') notes.push(String(other));
        else if ('special' in other) notes.push(tags(other.special));
        else { const bits = [String(other.ac)]; if (other.from) bits.push('(' + other.from.map(tags).join(', ') + ')'); if (other.condition) bits.push(tags(other.condition)); notes.push(bits.join(' ')); }
      }
      return [ac, notes.join('; ')];
    };
    const speed = (m) => {
      const sp = m.speed;
      if (typeof sp === 'number') return `${sp} ft.`;
      if (!sp || typeof sp !== 'object') return tags(sp || '');
      const one = (mode, v) => {
        const prefix = mode === 'walk' ? '' : mode + ' ';
        if (v === true) return `${prefix}equal to walking speed`;
        if (v && typeof v === 'object') return `${prefix}${v.number || 0} ft.${v.condition ? ' ' + tags(v.condition) : ''}`;
        return `${prefix}${v} ft.`;
      };
      const parts = [];
      for (const mode of ['walk', 'burrow', 'climb', 'fly', 'swim']) if (mode in sp) parts.push(one(mode, sp[mode]));
      for (const [mode, alts] of Object.entries(sp.alternate || {})) for (const v of alts) parts.push(one(mode, v));
      if (sp.choose) parts.push(`${(sp.choose.from || []).join(' or ')} ${sp.choose.amount} ft.${sp.choose.note ? ' ' + tags(sp.choose.note) : ''}`);
      if (!('walk' in sp) && parts.length) parts.unshift('0 ft.');
      return parts.join(', ');
    };
    const defences = (items, key) => {
      if (!items || !items.length) return '';
      const groups = []; let plain = [];
      const group = (x) => [tags(x.preNote || ''), inner(x[key] || []), tags(x.note || '')].filter(Boolean).join(' ');
      const inner = (xs) => xs.map((x) => (typeof x === 'string' ? tags(x) : 'special' in x ? tags(x.special) : group(x))).join(', ');
      for (const it of items) {
        if (typeof it === 'string') plain.push(tags(it));
        else if (it && 'special' in it) plain.push(tags(it.special));
        else if (it) { if (plain.length) { groups.push(plain.join(', ')); plain = []; } groups.push(group(it)); }
      }
      if (plain.length) groups.push(plain.join(', '));
      return groups.filter(Boolean).join('; ');
    };
    const bonusList = (d, names) => {
      const out = [];
      for (const [k, v] of Object.entries(d || {})) {
        if (k === 'other') { for (const o of v || []) if (o && o.oneOf) out.push({ 'plus one of': Object.entries(o.oneOf).map(([s, b]) => `${title(s)} ${b}`).join(', ') }); continue; }
        if (k === 'special') { out.push({ special: tags(v) }); continue; }
        const sv = String(v).trim(), mm = /^([+\-−]?)(\d+)$/.exec(sv);
        out.push({ [(names || {})[k] || k]: mm ? (mm[1] === '-' || mm[1] === '−' ? -Number(mm[2]) : Number(mm[2])) : tags(sv) });
      }
      return out;
    };
    const CR_XP = V.Parser.XP_CHART_ALT;
    const crValue = (cr) => { if (cr == null) return null; const s = String(cr); if (s.includes('/')) { const [a, b] = s.split('/'); return Number(a) / Number(b); } const n = Number(s); return Number.isFinite(n) ? n : null; };
    const proficiency = (cr) => { const v = crValue(cr); return v == null ? 2 : 2 + Math.max(0, Math.floor((Math.ceil(v) - 1) / 4)); };
    const mod = (score) => (typeof score === 'number' ? Math.floor((score - 10) / 2) : 0);
    const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);
    const commas = (n) => Number(n).toLocaleString('en-US');
    const gear = (items) => (items || []).map((g) => {
      if (typeof g === 'string') return title(g.split('|')[0]);
      const name = g.displayName || title(String(g.item || '').split('|')[0]);
      return g.quantity && g.quantity !== 1 ? `${name} (${g.quantity})` : name;
    }).filter(Boolean).join(', ');

    /** One creature (its copies resolved) as the Fantasy Statblocks creature a bestiary note holds. */
    function convert(m) {
      const o = { image: null, name: m.name };
      o.source = [...new Set([m.source].concat((m.otherSources || []).map((x) => x && x.source).filter(Boolean)).map(sourceName))];
      const sizes = (m.size || []).map((s) => SIZES[s] || s);
      o.size = (sizes.join(' or ') + (m.sizeNote ? ' ' + tags(m.sizeNote) : '')).trim();
      [o.type, o.subtype] = creatureType(m);
      o.alignment = alignment(m);
      const extra = [];
      const [ac, acClass] = armorClass(m);
      if (ac != null) o.ac = ac;
      if (acClass) o.ac_class = acClass;
      const hp = m.hp || {};
      if ('average' in hp) { o.hp = hp.average; if (hp.formula) o.hit_dice = tags(hp.formula); }
      else if ('special' in hp) {
        const special = tags(hp.special), lead = /^(\d+)\s*\((.+)\)$/.exec(special);
        if (/^\d+$/.test(special)) o.hp = Number(special);
        else if (lead) { o.hp = Number(lead[1]); o.hit_dice = lead[2]; }
        else extra.push({ name: 'Hit Points', desc: special });
      }
      o.speed = speed(m);
      o.stats = ABILITY_ORDER.map((a) => {
        const v = m[a];
        if (typeof v === 'number') return v;
        const note = v && typeof v === 'object' && 'special' in v ? tags(v.special) : '';
        if (note && !extra.some((t) => t.desc === note)) extra.push({ name: 'Ability Scores', desc: note });
        return 10;
      });
      const saves = bonusList(m.save, ABILITY); if (saves.length) o.saves = saves;
      const skills = bonusList(m.skill); if (skills.length) o.skillsaves = skills;
      o.damage_vulnerabilities = defences(m.vulnerable, 'vulnerable');
      o.damage_resistances = defences(m.resist, 'resist');
      o.damage_immunities = defences(m.immune, 'immune');
      o.condition_immunities = defences(m.conditionImmune, 'conditionImmune');
      const senses = (m.senses || []).map(tags);
      if (m.passive != null) senses.push(`passive Perception ${m.passive}`);
      o.senses = senses.join(', ');
      o.languages = (m.languages || []).map(tags).join(', ') || '—';
      const cr = m.cr, baseCr = cr && typeof cr === 'object' ? cr.cr : cr;
      if (baseCr != null) o.cr = String(baseCr);
      if (cr && typeof cr === 'object') {
        const withXp = (v, xp) => { xp = xp || CR_XP[String(v)]; return xp ? `${v} (${commas(xp)} XP)` : String(v); };
        if (cr.lair) extra.push({ name: 'Challenge in Lair', desc: withXp(cr.lair, cr.xpLair) });
        else if (cr.xpLair) extra.push({ name: 'Challenge in Lair', desc: `${baseCr} (${commas(cr.xpLair)} XP)` });
        if (cr.coven) extra.push({ name: 'Challenge in Coven', desc: withXp(cr.coven) });
        if (cr.xp && cr.xp !== CR_XP[String(baseCr)]) extra.push({ name: 'Experience', desc: `${commas(cr.xp)} XP` });
      }
      if (m.pbNote) extra.push({ name: 'Proficiency Bonus', desc: tags(m.pbNote) });
      // initiative: the stated value where the data has one, otherwise the Dexterity modifier
      const init = m.initiative; let bonus = mod(m.dex), adv = '';
      if (typeof init === 'number') bonus = Math.trunc(init);
      else if (init && typeof init === 'object') {
        if ('initiative' in init) bonus = Math.trunc(init.initiative); else bonus += Math.trunc(init.proficiency || 0) * proficiency(baseCr);
        adv = { adv: ', Advantage', dis: ', Disadvantage' }[init.advantageMode] || '';
      }
      if (init != null) o.modifier = bonus;
      o.initiative_text = `${signed(bonus)} (${10 + bonus}${adv})`;
      if (m.gear) o.gear = gear(m.gear);
      if (m.environment) o.habitat = m.environment.map((e) => title(String(e).replace(/_/g, ' '))).join(', ');
      if (m.treasure) o.treasure = m.treasure.map((t) => title(t)).join(', ');
      const sections = { trait: [], action: [], bonus: [], reaction: [], legendary: [], mythic: [] };
      for (const key of Object.keys(sections)) for (const block of m[key] || []) sections[key].push(trait(block));
      for (const sc of m.spellcasting || []) { const where = sc.displayAs || 'trait'; sections[where in sections ? where : 'trait'].push(spellTrait(sc)); }
      for (const v of m.variant || []) sections.trait.push(trait(v, 'Variant: ' + tags(v.name || '')));
      if (m.reactionHeader) sections.reaction.unshift({ name: '', desc: text(m.reactionHeader) });
      o.traits = extra.concat(sections.trait);
      o.actions = sections.action;
      o.bonus_actions = sections.bonus;
      o.reactions = sections.reaction;
      o.legendary_actions = sections.legendary;
      if (sections.legendary.length) {
        if (m.legendaryHeader) o.legendary_description = text(m.legendaryHeader);
        else {
          const n = m.legendaryActions == null ? 3 : m.legendaryActions, lair = m.legendaryActionsLair;
          o.legendary_description = `Legendary action uses: ${n}${lair ? ` (${lair} in its lair)` : ''}. One can be taken immediately after another creature's turn, and all uses come back at the start of this creature's turn.`;
        }
      }
      o.mythic_actions = sections.mythic;
      if (m.mythicHeader) o.mythic_description = text(m.mythicHeader);
      if (m.legendaryGroup) o.lair_group = m.legendaryGroup.name || '';
      for (const k of ['traits', 'actions', 'bonus_actions', 'reactions', 'legendary_actions', 'mythic_actions']) if (!o[k].length) delete o[k];
      return o;
    }
    return { convert, tags, text };
  }

  // ── where things are in the repos ──
  /** A creature's token in the image repo ("bestiary/tokens/XMM/Aboleth.webp"), or null when it has none. */
  function tokenPath(m) {
    if (m.token && m.token.name && m.token.source) return `bestiary/tokens/${m.token.source}/${V.Parser.nameToTokenName(m.token.name)}.webp`;
    if (m.tokenUrl || m.tokenHref || m.hasToken === false) return m.hasToken ? `bestiary/tokens/${m.source}/${V.Parser.nameToTokenName(m.name)}.webp` : null;
    return m.hasToken ? `bestiary/tokens/${m.source}/${V.Parser.nameToTokenName(m.name)}.webp` : null;
  }
  /** Atlas' default footprint for a creature's token (its size multiplier); undefined: one square. */
  const tokenSize = (m) => ({ L: 2, H: 3, G: 4 }[(m.size || [])[(m.size || []).length - 1]]);
  /** A name safe as a note's file name. */
  const fileName = (name) => String(name).replace(/[\\/:*?"<>|#^[\]]/g, '').replace(/\s+/g, ' ').replace(/\.+$/, '').trim().slice(0, 120);
  /** The name Atlas reads from a token image it stored ("Aberrant_Death_s_Head_1791961139908_m8l.webp" → "Aberrant Death s Head"). */
  const assetName = (file) => String(file).replace(/^.*\//, '').replace(/\.[^.]+$/, '').replace(/_\d{10,}_[a-z0-9]{1,8}$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

  /**
   * What to do for the books chosen. `monsters`: resolved creatures of those books; `have`: the vault's bestiary
   * notes as [{ path, name, sources: [codes or names] }]; `tokens`: token images as [{ path }]; `dates`: source →
   * published date; `older`: also make older printings of a creature a newer chosen book reprints.
   * Returns { make: [{ m, note, token }], link: [{ path, token }], skipped: { have, reprinted, npc }, tokensHave }.
   */
  function plan({ monsters, have, tokens, dates, older, sourceName }) {
    const byName = new Map();
    for (const h of have) { const k = norm(h.name); if (!byName.has(k)) byName.set(k, []); byName.get(k).push(h); }
    const tokenBy = new Map();
    for (const t of tokens) { const k = norm(assetName(t.path)); if (k && !tokenBy.has(k)) tokenBy.set(k, t.path); }
    const sameSource = (h, src) => (h.sources || []).some((s) => norm(s) === norm(src) || norm(s) === norm(sourceName ? sourceName(src) : src));
    const chosen = new Set(monsters.map((m) => norm(m.source)));
    const newest = new Map();   // name → the chosen book's creature printed last
    const date = (m) => (dates && dates[m.source]) || '';
    for (const m of monsters) { const k = norm(m.name), cur = newest.get(k); if (!cur || date(m) > date(cur)) newest.set(k, m); }
    const out = { make: [], link: [], skipped: { have: 0, reprinted: 0 }, tokensHave: 0 };
    const taken = new Set(have.map((h) => norm(h.path.replace(/^.*\//, '').replace(/\.md$/, ''))));
    for (const m of monsters) {
      const k = norm(m.name), mine = byName.get(k) || [];
      const exact = mine.find((h) => sameSource(h, m.source));
      const token = tokenBy.get(k) || null;
      if (exact) { out.skipped.have++; if (token) out.tokensHave++; out.link.push({ path: exact.path, token, m }); continue; }
      // a newer printing stands in for this one: in the vault already, or among the books chosen
      const reprints = (m.reprintedAs || []).map((r) => String(typeof r === 'string' ? r : r.uid || '').split('|'));
      const reprinted = reprints.some(([n, s]) => s && ((byName.get(norm(n)) || []).some((h) => sameSource(h, s)) || (chosen.has(norm(s)) && monsters.some((x) => norm(x.name) === norm(n) && norm(x.source) === norm(s)))));
      if (!older && (reprinted || newest.get(k) !== m || mine.length)) { out.skipped.reprinted++; continue; }
      // the plain name for the first of a name; a later one of the same name carries its book
      let note = fileName(m.name);
      if (taken.has(norm(note)) || newest.get(k) !== m) note = fileName(`${m.name} (${m.source})`);
      if (taken.has(norm(note))) { out.skipped.have++; continue; }
      taken.add(norm(note));
      out.make.push({ m, note, token });
    }
    return out;
  }

  return { resolveCopies, converter, tokenPath, tokenSize, fileName, assetName, plan, norm, keyOf };
})();

const conv = FiveTools.converter({});
const tags = (s) => conv.tags(s).replace(/\[\[[^|\]]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, '$1');
const slug = (s) => String(s || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const lc = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const bare = (s) => lc(String(s).replace(/\s*\([^)]*\)\s*/g, ' '));
// a subclass's core name: "Path of the Berserker" / "Berserker", "Archfey Patron" / "The Archfey" → "berserker", "archfey"
const core = (s) => lc(s).replace(/\s*\([^)]*\)/g, '').replace(/^(path|college|circle|oath|way|school|order|domain|tradition|archetype|conclave|discipline) of (the )?/, '').replace(/^the /, '').replace(/ (domain|patron|sorcery|bloodline|origin|college|circle|path|oath|tradition|order|school)$/, '').trim();
const cap = (s) => String(s || '').replace(/\b[a-z]/g, (c) => c.toUpperCase());
const ABIL = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const SCHOOL = { A: 'Abjuration', C: 'Conjuration', D: 'Divination', E: 'Enchantment', V: 'Evocation', I: 'Illusion', N: 'Necromancy', T: 'Transmutation', P: 'Psionic' };


// no markup, no attribute breaks, no entities: text only. Quotes become typographic ones; an apostrophe stays only where
// it is part of a word (Hunter's), so nothing here can close a string or a tag wherever the sheet puts it
const cleanStr = s => s.replace(/<\/?[a-zA-Z!][^>]*>?/g, '').replace(/</g, '‹').replace(/>/g, '›').replace(/&(?=#|[a-z0-9]+;)/gi, '＆').replace(/`/g, "'")
  .replace(/(^|[\s(\[{—–-])"/g, '$1“').replace(/"/g, '”').replace(/'(?!(?:s|t|ll|re|ve|d|m)\b)/g, (q, i, t) => t[i - 1] === 's' && /^ [A-Za-z][^()=\[\]]*$/.test(t.slice(i + 1)) ? q : '’').replace(/(^|[^\p{L}\p{N}])'/gu, '$1’').replace(/\\(?!n)/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u2028\u2029]/g, '');
const BADKEY = new Set(['__proto__', 'constructor', 'prototype']);
function clean(x, d = 0) {
  if (d > 40) return null;
  if (typeof x === 'string') return cleanStr(x);
  if (Array.isArray(x)) return x.map(y => clean(y, d + 1));
  if (x && typeof x === 'object') { const o = {}; for (const [k, v] of Object.entries(x)) if (!BADKEY.has(k)) o[cleanStr(k)] = clean(v, d + 1); return o; }
  return x;
}
// entries → plain paragraphs (the sheet's text style: "Name. text")
let FEAT_MAP = null, featLookup = null;
function paras(e) {
  if (e == null) return [];
  if (typeof e === 'string' || typeof e === 'number') return [tags(e)].filter(Boolean);
  if (Array.isArray(e)) return e.flatMap(paras);
  switch (e.type) {
    case 'list': return (e.items || []).flatMap((i) => { const p = typeof i === 'string' ? [tags(i)] : i && (i.type === 'item' || i.type === 'itemSub') ? [`${tags(i.name || '')} ${paras(i.entries || i.entry || '').join(' ')}`.trim()] : paras(i); return p.map((x) => '• ' + x); });
    case 'item': case 'itemSub': case 'itemSpell': return [`${tags(e.name || '')} ${paras(e.entries || e.entry || '').join(' ')}`.trim()];
    case 'table': return [[tags(e.caption || ''), ...(e.rows || []).map((r) => (r && !Array.isArray(r) ? r.row || [] : r || []).map((c) => (c && typeof c === 'object' ? (c.type === 'cell' ? (c.roll ? ('exact' in c.roll ? c.roll.exact : `${c.roll.min}–${c.roll.max}`) : paras(c.entry).join(' ')) : paras(c).join(' ')) : tags(c))).join(': '))].filter(Boolean).join('; ')];
    case 'image': case 'gallery': case 'hr': return [];
    case 'abilityDc': return [`${tags(e.name)} save DC = 8 + your Proficiency Bonus + your ${(e.attributes || []).map((a) => ABIL[a] || a).join(' or ')} modifier`];
    case 'abilityAttackMod': return [`${tags(e.name)} attack modifier = your Proficiency Bonus + your ${(e.attributes || []).map((a) => ABIL[a] || a).join(' or ')} modifier`];
    case 'refClassFeature': case 'refSubclassFeature': { const f = featLookup && featLookup(e.type === 'refClassFeature' ? 'class' : 'subclass', String(e.classFeature || e.subclassFeature || '').split('|')); return f ? named(f.name, f.entries) : []; }
    case 'refOptionalfeature': return [tags(String(e.optionalfeature || '').split('|')[0])];
  }
  return e.name ? named(e.name, e.entries || e.entry || e.items) : paras(e.entries || e.entry || e.items || []);
}
function named(name, body) { const p = paras(body); const n = tags(name); const lab = /[.:!?]$/.test(n) ? n : n + '.'; return p.length ? [`${lab} ${p[0]}`, ...p.slice(1)] : [lab]; }
const pipe = (e) => paras(e).join(' | ');
function usage(text) {
  const t = String(text);
  const rec = /Short or Long Rest/i.test(t) ? 'short rest' : /Long Rest/i.test(t) ? 'long rest' : /Short Rest/i.test(t) ? 'short rest' : null;
  if (!rec) return null;
  if (/number of times equal to your Proficiency Bonus/i.test(t)) return { usages: 'prof_bonus', recovery: rec };
  const m = /number of times equal to your (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) modifier/i.exec(t);
  if (m) return { usages: 'mod_' + m[1].slice(0, 3).toLowerCase(), recovery: rec };
  if (/(Once you use this|you can't (use|do) (it|so|this) again until you finish)/i.test(t)) return { usages: /twice/i.test(t) ? 2 : 1, recovery: rec };
  return null;
}


let have, spellKeyOf, usedKeys, LOOK = {};
const classKey = (n) => slug(n);
const keyFor = (kind, name, book) => { let k = slug(name); const U = usedKeys[kind]; if (U.has(k)) k = slug(name + ' ' + book); let n = 2; const b = k; while (U.has(k)) k = b + '_' + n++; U.add(k); return k; };
const refId = (r) => String(typeof r === 'object' ? r.classFeature || r.subclassFeature || '' : r).split('|');


function spellClasses(sp) {
  const out = new Set(), l = (LOOK[lc(sp.source)] || {})[lc(sp.name)];
  if (l && l.class) for (const by of Object.values(l.class)) for (const c of Object.keys(by)) out.add(classKey(c));
  for (const c of (sp.classes && sp.classes.fromClassList) || []) out.add(classKey(c.name));
  return [...out];
}
// ── spells ──
const TIME = (t) => (t || []).map((x) => { const n = x.number || 1; return x.unit === 'action' ? `${n} a` : x.unit === 'bonus' ? `${n} bns` : x.unit === 'reaction' ? `${n} rea` : x.unit === 'minute' ? `${n} min` : x.unit === 'hour' ? `${n} h` : `${n} ${x.unit}`; }).join(' or ') || '1 a';
const RANGE = (r) => {
  if (!r) return '';
  if (r.type === 'special') return 'Special';
  const d = r.distance || {}; const ft = (a) => d.type === 'miles' ? `${a} mile${a > 1 ? 's' : ''}` : `${a} ft`;
  if (r.type === 'point') return d.type === 'self' ? 'Self' : d.type === 'touch' ? 'Touch' : d.type === 'sight' ? 'Sight' : d.type === 'unlimited' ? 'Unlimited' : ft(d.amount);
  const shape = { radius: 'rad', sphere: 'sphere', cone: 'cone', line: 'line', cube: 'cube', hemisphere: 'hemisphere', emanation: 'emanation', cylinder: 'cylinder' }[r.type] || r.type;
  return `S:${d.amount}-ft ${shape}`;
};
const DUR = (ds) => (ds || []).map((x) => x.type === 'instant' ? 'Instantaneous' : x.type === 'permanent' ? 'Till dispelled' : x.type === 'special' ? 'Special' : x.duration ? `${x.concentration ? 'Conc, ' : ''}${x.duration.amount} ${{ minute: 'min', hour: 'h', round: x.duration.amount > 1 ? 'rounds' : 'round', day: 'days', turn: 'turn', week: 'weeks', year: 'years' }[x.duration.type] || x.duration.type}` : '').filter(Boolean).join(' or ');
function makeSpell(sp, book) {
  const w = { auto: ['Level, school, casting time, range, components, duration and text'], todo: [] };
  const c = sp.components || {};
  const full = paras(sp.entries).join('\n\n') + (sp.entriesHigherLevel ? '\n\n' + paras(sp.entriesHigherLevel).join('\n\n') : '');
  const first = (paras(sp.entries)[0] || '').split(/(?<=\.)\s/)[0];
  const classes = spellClasses(sp);
  if (classes.length) w.auto.push('Class spell lists: ' + classes.join(', ')); else w.todo.push('Which classes can learn it (the file lists none)');
  w.info = ['No Spell Effect (the Activate button), like other spells without one'];
  const o = { key: keyFor('spell', sp.name, book), name: sp.name, level: sp.level, school: SCHOOL[sp.school] || sp.school || '', time: TIME(sp.time), range: RANGE(sp.range), duration: DUR(sp.duration) || 'Instantaneous',
    components: [c.v && 'V', c.s && 'S', c.m && 'M'].filter(Boolean).join(','), conc: (sp.duration || []).some((d) => d.concentration), classes,
    desc: first.length > 160 ? first.slice(0, 157) + '…' : first, tags: [/^S:/.test(RANGE(sp.range)) || (sp.areaTags || []).length ? 'aoe' : null, (sp.spellAttack || []).length ? 'atk' : null].filter(Boolean), descFull: full, source: book };
  if (c.m) o.material = typeof c.m === 'string' ? c.m : c.m.text || '';
  if (sp.meta && sp.meta.ritual) o.ritual = true;
  spellKeyOf.set(lc(sp.name), spellKeyOf.get(lc(sp.name)) || o.key);
  return [o, w];
}


// ── additional spells (feats, species, subclasses, invocations) ──
const spellRef = (s) => { const n = String(s).split('#')[0].split('|')[0]; return { name: n, key: spellKeyOf.get(lc(n)) || null, cantrip: /#c$/.test(String(s)) }; };
function engineSpells(add, w) {
  // the sheet's feat engine: { spells: [{k, how, lv}], picks: [{kind:'spell', filter, how, count}|{kind:'ability', pool}] }
  const d = { spells: [], picks: [] };
  if (!Array.isArray(add) || !add.length) return null;
  if (add.length > 1) { w.todo.push('A choice between sets of spells (' + add.map((a) => a.name || '?').join(' / ') + ')'); }
  const a = add[0];
  if (a.ability && a.ability.choose) d.picks.push({ id: 'ab', kind: 'ability', label: 'Spellcasting ability', pool: a.ability.choose.slice(), count: 1 });
  else if (typeof a.ability === 'string') d.sab = a.ability;
  const ab = d.picks.length ? 'pick:ab' : undefined;
  const take = (list, how, lv) => {
    for (const s of [].concat(list || [])) {
      if (typeof s === 'string') { const r = spellRef(s); if (r.key) d.spells.push({ k: r.key, how: r.cantrip ? 'cantrip' : how, lv, ab }); else w.todo.push('Spell not in the sheet: ' + r.name); }
      else if (s && s.choose) {
        const f = {}; String(s.choose).split('|').forEach((p) => { const [k, v] = p.split('='); if (k === 'level') f.level = v.split(';').map(Number); if (k === 'class') f.classes = v.split(';').map(classKey); if (k === 'school') f.schools = v.split(';').map((x) => SCHOOL[x] || x); });
        d.picks.push({ id: 'sp' + d.picks.length, kind: 'spell', label: 'Spell', filter: f, how: f.level && f.level.every((x) => x === 0) ? 'cantrip' : how, count: s.count || 1, ab });
      } else if (s && typeof s === 'object') w.todo.push('Spell grant of a kind the sheet does not read');
    }
  };
  for (const [lvl, v] of Object.entries(a.known || {})) { const lv = lvl === '_' ? 1 : +lvl; if (Array.isArray(v)) take(v, 'prep', lv); else if (v && v._) take(v._, 'prep', lv); }
  for (const [lvl, v] of Object.entries(a.prepared || {})) { const lv = lvl === '_' ? 1 : +lvl; take(Array.isArray(v) ? v : v && v._, 'prep', lv); }
  for (const [lvl, v] of Object.entries(a.innate || {})) {
    const lv = lvl === '_' ? 1 : +lvl;
    if (Array.isArray(v)) take(v, 'atwill', lv);
    else if (v) { if (v.will) take(v.will, 'atwill', lv); if (v.ritual) take(v.ritual, 'ritual', lv); for (const [, per] of Object.entries(v.daily || {})) take(per, 'lr', lv); for (const [, per] of Object.entries(v.rest || {})) take(per, 'sr', lv); if (v._) take(v._, 'atwill', lv); }
  }
  if (a.expanded) w.todo.push('Expanded spell list (extra spells the class may choose)');
  if (!d.spells.length) delete d.spells; if (!d.picks.length) delete d.picks;
  return d;
}

// ── feats ──
const FEATCAT = { O: 'origin', G: 'general', FS: 'style', 'FS:P': 'style', 'FS:R': 'style', EB: 'epic', D: 'dragonmark' };
const prereqText = (p) => (p || []).map((o) => Object.entries(o).map(([k, v]) => k === 'level' ? `Level ${typeof v === 'object' ? v.level : v}${v && v.class ? ' ' + v.class.name : ''}` : k === 'ability' ? v.map((a) => Object.entries(a).map(([s, n]) => `${ABIL[s] || s} ${n}+`).join(' or ')).join('; ') : k === 'spellcasting' || k === 'spellcasting2020' || k === 'spellcastingFeature' ? 'Spellcasting or Pact Magic feature' : k === 'race' || k === 'species' ? v.map((r) => cap(r.name) + (r.subrace ? ` (${r.subrace})` : '')).join(' or ') : k === 'feat' ? v.map((f) => cap(String(f).split('|')[0])).join(' or ') : k === 'other' || k === 'otherSummary' ? (typeof v === 'string' ? v : v.entry || '') : k === 'proficiency' ? v.map((x) => Object.entries(x).map(([a, b]) => `${cap(b)} ${a}`).join(', ')).join(' or ') : k === 'background' ? v.map((b) => b.name).join(' or ') : k === 'campaign' ? v.join(' or ') + ' campaign' : '').filter(Boolean).join(', ')).filter(Boolean).join('; or ');
const minLevel = (p) => { for (const o of p || []) if (o.level) return typeof o.level === 'object' ? o.level.level : o.level; return null; };
function makeFeat(f, book) {
  const w = { auto: ['Text, type and prerequisite'], todo: [] };
  const desc = pipe(f.entries);
  const o = { name: f.name, type: FEATCAT[f.category] || 'general', prereq: prereqText(f.prerequisite), minLevel: minLevel(f.prerequisite), desc, asi: {}, skills: [], source: book };
  let pool = null;
  for (const a of f.ability || []) {
    if (a.choose && a.choose.from) { pool = a.choose.from.slice(); if ((a.choose.amount || 1) !== 1 || (a.choose.count || 1) !== 1) w.todo.push('Ability score increase of more than +1 in one score'); }
    else for (const [k, v] of Object.entries(a)) if (ABIL[k]) o.asi[k] = v;
  }
  if (pool) w.auto.push('Ability score increase (choose from ' + pool.map((x) => x.toUpperCase()).join(', ') + ')'); else if (Object.keys(o.asi).length) w.auto.push('Ability score increase');
  for (const sp of f.skillProficiencies || []) { const fixed = Object.keys(sp).filter((k) => sp[k] === true); if (fixed.length) { o.skills.push(...fixed); w.auto.push('Skill proficiency: ' + fixed.map(cap).join(', ')); } if (sp.choose || sp.any) w.todo.push('A choice of skill proficiency'); }
  const u = usage(desc); if (u) { o.usages = u.usages; o.recovery = u.recovery; w.auto.push(`Uses: ${u.usages === 'prof_bonus' ? 'Proficiency Bonus' : u.usages} per ${u.recovery}`); }
  const eng = engineSpells(f.additionalSpells, w);
  if (eng && (eng.spells || eng.picks)) w.auto.push('Spells it grants');
  for (const [k, lab] of [['toolProficiencies', 'Tool proficiency'], ['languageProficiencies', 'Languages'], ['expertise', 'Expertise'], ['resist', 'Damage resistance'], ['immune', 'Damage immunity'], ['conditionImmune', 'Condition immunity'], ['senses', 'Senses'], ['armorProficiencies', 'Armour training'], ['weaponProficiencies', 'Weapon proficiency'], ['savingThrowProficiencies', 'Saving throw proficiency'], ['optionalfeatureProgression', 'Class options it grants'], ['bonusSenses', 'Senses']])
    if (f[k]) w.todo.push(lab);
  return [{ key: lc(f.name), name: f.name, feat: o, engine: eng ? Object.assign({ name: f.name }, eng) : null, asiPool: pool }, w];
}

// ── backgrounds ──
const itemName = (x) => cap(String(x).split('|')[0]);
function makeBackground(b, book) {
  const w = { auto: ['Text'], todo: [] };
  const o = { name: b.name, source: book, page: String(b.page || ''), abilityScores: [], scoresTxt: '', skills: [], skillKeys: [], tools: [], languages: [], langExtra: 0, originFeat: '', equipmentA: [], goldA: 0, goldB: 0, trait: '' };
  const ab = (b.ability || [])[0];
  if (ab && ab.choose) { const from = (ab.choose.weighted && ab.choose.weighted.from) || ab.choose.from || []; o.abilityScores = from.map((x) => ABIL[x]); o.scoresTxt = `+2 and +1 -or- +1 to each from ${o.abilityScores.join(', ').replace(/, ([^,]*)$/, ', and $1')}`; w.auto.push('Ability scores'); }
  else w.todo.push(ab ? 'Ability scores (fixed, not a choice)' : 'Older (2014) background: no ability scores');
  const sk = (b.skillProficiencies || [])[0] || {};
  o.skillKeys = Object.keys(sk).filter((k) => sk[k] === true).map((k) => k.replace(/ /g, '_')); o.skills = Object.keys(sk).filter((k) => sk[k] === true).map(cap);
  if (o.skills.length) w.auto.push('Skills'); if (sk.choose || sk.any) w.todo.push('A choice of skills');
  const tl = (b.toolProficiencies || [])[0] || {}; o.tools = Object.keys(tl).filter((k) => tl[k] === true).map(cap); if (o.tools.length) w.auto.push('Tools'); if (tl.choose || tl.any || Object.keys(tl).some((k) => k.startsWith('any'))) w.todo.push('A choice of tools');
  const lg = (b.languageProficiencies || [])[0] || {}; o.languages = Object.keys(lg).filter((k) => lg[k] === true && !k.startsWith('any')).map(cap); o.langExtra = lg.anyStandard || lg.any || 0;
  const ft = (b.feats || [])[0]; if (ft) { o.originFeat = cap(Object.keys(ft)[0].split('|')[0]); w.auto.push('Origin feat: ' + o.originFeat); } else w.todo.push('No origin feat');
  const eq = (b.startingEquipment || [])[0] || {};
  for (const x of eq.A || eq._ || []) { if (typeof x === 'string') o.equipmentA.push({ name: itemName(x), qty: 1 }); else if (x.item) o.equipmentA.push({ name: x.displayName || itemName(x.item), qty: x.quantity || 1 }); else if (x.special) o.equipmentA.push({ name: cap(x.special), qty: x.quantity || 1 }); else if (x.value) o.goldA = x.value / 100; else if (x.containsValue) o.goldA = x.containsValue / 100; }
  for (const x of eq.B || []) if (x && x.value) o.goldB = x.value / 100;
  if (o.equipmentA.length || o.goldB) w.auto.push('Starting equipment');
  const p = paras(b.entries).filter((x) => !/^(Ability Scores|Feat|Skill Proficiencies|Tool Proficiency|Equipment|Languages|Tool Proficiencies)\b/i.test(x.replace(/^•\s*/, '')));
  o.trait = p.join(' | ');
  return [o, w];
}

// ── species ──
const SIZE = { T: 'Tiny', S: 'Small', M: 'Medium', L: 'Large', H: 'Huge', G: 'Gargantuan', V: 'Varies' };
function makeRace(r, book, name, extraEntries) {
  const w = { auto: ['Text and traits'], todo: [] };
  const sp = typeof r.speed === 'number' ? { walk: r.speed } : r.speed || { walk: 30 };
  const sizes = (r.size || ['M']).map((s) => SIZE[s] || s);
  const feats = [];
  for (const e of [...(r.entries || []), ...(extraEntries || [])]) {
    if (!e || typeof e !== 'object' || !e.name) continue;
    if (/^(age|alignment|size|speed|languages?|creature type|ability score increases?)$/i.test(String(e.name).trim())) continue;   // already in the species' own fields
    const desc = pipe(e.entries || e.entry || []); const lv = (/(?:character )?level (\d+)/i.exec(desc) || [])[1];
    const u = usage(desc);
    feats.push({ name: tags(e.name), level: lv && /when you reach|starting at|once you reach/i.test(desc) ? +lv : 1, desc, usages: u ? u.usages : null, recovery: u ? u.recovery : null });
  }
  if (feats.some((f) => f.usages)) w.auto.push('Uses per rest (from the text)');
  const o = { name, speed: typeof sp.walk === 'number' ? sp.walk : 30, size: sizes.join(' or '), sizeOptions: sizes, darkvision: r.darkvision || 0, features: feats, subraces: {}, type: cap((r.creatureTypes || ['humanoid'])[0]),
    sizeText: sizes.join(' or '), speedText: `${sp.walk || 30} feet`, intro: '', hidden: false, source: book, langFixed: [], langNote: '' };
  if (typeof sp.fly === 'number') o.flySpeed = sp.fly; else if (sp.fly === true) o.flyEqualsSpeed = true;
  if (typeof sp.swim === 'number') o.swimSpeed = sp.swim; else if (sp.swim === true) o.swimEqualsSpeed = true;
  if (typeof sp.climb === 'number') o.climbSpeed = sp.climb; else if (sp.climb === true) o.climbEqualsSpeed = true;
  const res = (r.resist || []).filter((x) => typeof x === 'string'); if (res.length) { o.dmgres = res.map(cap); w.auto.push('Damage resistance'); } if ((r.resist || []).some((x) => typeof x !== 'string')) w.todo.push('A choice of damage resistance');
  const ci = (r.conditionImmune || []).filter((x) => typeof x === 'string'); if (ci.length) o.condImm = ci.map(cap);
  if (r.darkvision) w.auto.push('Darkvision');
  const lg = (r.languageProficiencies || [])[0] || {}; const fixed = Object.keys(lg).filter((k) => lg[k] === true && !k.startsWith('any')).map(cap); const n = lg.anyStandard || lg.any || 0;
  o.languages = [...fixed, n ? `${n} of your choice` : ''].filter(Boolean).join(' + ') || 'Common + 2 of your choice'; o.langFixed = fixed;
  if (r.ability && r.ability.length) w.todo.push('Older (2014) ability score increase');
  if (r.additionalSpells) w.todo.push('Species spells (e.g. a cantrip it knows)');
  for (const [k, lab] of [['skillProficiencies', 'Skill proficiency'], ['toolProficiencies', 'Tool proficiency'], ['weaponProficiencies', 'Weapon proficiency'], ['armorProficiencies', 'Armour training'], ['feats', 'A feat it grants'], ['senses', 'Other senses'], ['immune', 'Damage immunity']]) if (r[k]) w.todo.push(lab);
  if (feats.length) w.todo.push('Trait effects beyond the above are text only');
  return [o, w];
}

// ── classes and subclasses ──
const CASTER = { full: 'full', '1/2': 'half', '1/3': 'third', pact: 'pact', artificer: 'half' };
function featureList(refs, kind, skipFirstNamed) {
  const out = [];
  for (const r of refs || []) {
    const p = refId(r); const f = featLookup(kind, p);
    if (!f) continue;
    // a subclass's first feature often just holds the others (refSubclassFeature): each becomes its own feature
    const refs2 = (f.entries || []).filter((x) => x && typeof x === 'object' && x.type === 'refSubclassFeature');
    if (refs2.length && kind === 'subclass') {
      const own = (f.entries || []).filter((x) => !(x && typeof x === 'object' && x.type === 'refSubclassFeature'));
      const intro = pipe(own);
      if (intro && !(skipFirstNamed && lc(f.name) === lc(skipFirstNamed))) out.push(feature(f.name, f.level, intro));
      else if (intro) out._intro = intro;
      for (const x of refs2) { const g = featLookup('subclass', String(x.subclassFeature).split('|')); if (g) out.push(feature(g.name, g.level, pipe(g.entries))); }
      continue;
    }
    out.push(feature(f.name, f.level, pipe(f.entries)));
  }
  return out;
}
const feature = (name, level, desc) => { const u = usage(desc); return { name: tags(name), level: +level || 1, desc, usages: u ? u.usages : null, recovery: u ? u.recovery : null }; };
function makeClass(c, book) {
  const w = { auto: ['Hit die, saving throws, features by level'], todo: ['New class: hit points, level-up choices, resources and the class table need checking in play'] };
  const sk = (c.startingProficiencies && c.startingProficiencies.skills || [])[0];
  const skillsText = sk && sk.choose ? `Choose ${sk.choose.count || 2}: ${(sk.choose.from || []).map(cap).join(', ')}` : '';
  const o = { name: c.name, die: (c.hd && c.hd.faces) || 8, saves: c.proficiency || [], primaryAbility: (c.primaryAbility || []).flatMap((x) => Object.keys(x)), skillsText,
    spellcasting: c.casterProgression ? { type: CASTER[c.casterProgression] || 'full', ability: c.spellcastingAbility } : { type: 'none' }, features: featureList(c.classFeatures, 'class'), subclasses: [], source: book };
  if (c.cantripProgression) o.spellcasting.cantrips = c.cantripProgression.slice(0, 20);
  if (c.preparedSpellsProgression) o.spellcasting.prepared = c.preparedSpellsProgression.slice(0, 20);
  if (c.casterProgression) { w.auto.push('Spellcasting (' + o.spellcasting.type + ')'); if (o.spellcasting.type === 'third') w.todo.push('One-third caster spell slots'); }
  if (o.features.some((f) => f.usages)) w.auto.push('Uses per rest (from the text)');
  return [o, w];
}
function makeSubclass(s, book, cls) {
  const w = { auto: ['Features by level'], todo: [] };
  const features = featureList(s.subclassFeatures, 'subclass', s.name);
  const o = { name: s.name, source: book, tagline: '', intro: features._intro || '', features: features.slice(), bonusSpells: [], cls, sub: lc(s.shortName || s.name) };
  if (o.features.some((f) => f.usages)) w.auto.push('Uses per rest (from the text)');
  const add = (s.additionalSpells || [])[0];
  if (add) {
    const lists = [add.prepared, add.known].filter(Boolean);
    for (const L of lists) for (const lv of Object.keys(L).sort((a, b) => (+a || 0) - (+b || 0))) for (const x of [].concat(Array.isArray(L[lv]) ? L[lv] : (L[lv] && L[lv]._) || [])) {
      if (typeof x !== 'string') { w.todo.push('A choice of bonus spells'); continue; }
      const r = spellRef(x); if (r.key) o.bonusSpells.push(r.key); else w.todo.push('Bonus spell not in the sheet: ' + r.name);
    }
    if (o.bonusSpells.length) w.auto.push('Bonus spells (always prepared)');
    if (add.expanded) w.todo.push('Expanded spell list (extra spells it may choose)');
    if (add.innate) w.todo.push('Spells cast without a slot');
  }
  if (features.some((f) => /\bchoose (one|two|an?)\b/i.test(f.desc))) w.todo.push('Choices in its features (e.g. pick an option)');
  if (s.optionalfeatureProgression) w.todo.push('Class options it grants (e.g. maneuvers, runes)');
  w.todo.push('Feature effects are text only, apart from the above');
  return [o, w];
}

// ── class options ──
function makeOption(f, book) {
  const t = f.featureType || [];
  const w = { auto: ['Text'], todo: [] };
  const desc = pipe(f.entries);
  if (t.includes('EI')) {
    const pre = f.prerequisite || []; let minLv = 1, pact = null, cantripReq = null;
    for (const o of pre) { if (o.level) minLv = typeof o.level === 'object' ? o.level.level : o.level; if (o.pact) pact = lc(o.pact); for (const s of o.spell || []) if (/eldritch blast/i.test(String(s))) cantripReq = 'eldritch_blast'; }
    const o = { name: f.name, clean: f.name, minLevel: minLv, pact, cantripReq, desc, effects: [], source: book };
    const inn = f.additionalSpells && f.additionalSpells[0] && f.additionalSpells[0].innate && f.additionalSpells[0].innate._;
    if (inn) { const will = inn.will && inn.will[0], daily = inn.daily && Object.values(inn.daily)[0] && Object.values(inn.daily)[0][0]; const s = spellRef(will || daily || ''); if (s.key) { o.grantedSpell = s.key; o.grantType = will ? 'atWill' : 'onceLR'; w.auto.push('Spell it grants'); } else w.todo.push('Spell it grants is not in the sheet'); }
    if (minLv > 1 || pact || cantripReq) w.auto.push('Prerequisites');
    for (const q of pre) for (const k of Object.keys(q)) if (!['level', 'pact', 'spell'].includes(k)) w.todo.push(k === 'patron' ? `Prerequisite not checked by the picker: ${q.patron} patron` : k === 'optionalfeature' ? `Prerequisite not checked by the picker: ${[].concat(q.optionalfeature).map((x) => String(x).split('|')[0]).join(' or ')}` : `Prerequisite not checked by the picker (${k})`);
    if (!o.grantedSpell) w.todo.push('Effect is text only');
    return ['invocation', o, w];
  }
  if (t.some((x) => /^MV/.test(x))) { w.todo.push('Effect is text only'); return ['maneuver', { name: f.name, desc, source: book }, w]; }
  // Arcane Archer shots and Rune Knight runes (artificer infusions are 2014 only: the sheet's 2024 artificer has Replicate Magic Item instead)
  if (t.some((x) => /^AS(:|$)/.test(x))) { w.todo.push('Effect is text only'); return ['arcaneshot', { name: f.name, desc, source: book }, w]; }
  if (t.includes('RN')) { let lv = 3; for (const o of f.prerequisite || []) if (o.level) lv = typeof o.level === 'object' ? o.level.level : o.level; w.auto.push('Level it becomes available (' + lv + ')'); w.todo.push('Effect is text only'); return ['rune', { name: f.name, lv, desc: `${f.name}. ${desc}`, source: book }, w]; }
  if (t.includes('MM')) { const cost = (f.consumes && f.consumes.amount) || (/(\d+) Sorcery Points?/i.exec(desc) || [])[1] || 1; w.auto.push('Sorcery Point cost'); w.todo.push('Effect is text only'); return ['metamagic', { name: f.name, cost: +cost, desc, source: book }, w]; }
  return null;
}



// ── items ──
const I_TYPE = { M: 'weapon', R: 'weapon', A: 'ammunition', AF: 'ammunition', LA: 'armor', MA: 'armor', HA: 'armor', S: 'shield', RG: 'ring', RD: 'rod', ST: 'staff', WD: 'wand', P: 'potion', SC: 'scroll' };
const I_GEAR = { AT: "Artisan's Tools", INS: 'Instrument', GS: 'Gaming Set', T: 'Tool', SCF: 'Spellcasting Focus' };
const I_DMG = { A: 'acid', B: 'bludgeoning', C: 'cold', F: 'fire', O: 'force', L: 'lightning', N: 'necrotic', P: 'piercing', I: 'poison', Y: 'psychic', R: 'radiant', S: 'slashing', T: 'thunder' };
const I_PROP = { '2H': 'two_handed', A: 'ammunition', F: 'finesse', H: 'heavy', L: 'light', LD: 'loading', R: 'reach', T: 'thrown', V: 'versatile' };
const code = x => String(x && x.uid || x || '').split('|')[0];
const gp = v => !v ? null : v % 100 === 0 ? `${v / 100} GP` : v % 10 === 0 ? `${v / 10} SP` : `${v} CP`;
const num = v => { const n = parseInt(String(v).replace('+', ''), 10); return Number.isFinite(n) ? n : 0; };
let I_SHARED = new Map();   // text several items share: {#itemEntry Name|SOURCE}
function itemText(it) {
  const fill = (x, d) => typeof x === 'string' && d < 4 ? (m => { const T = m && I_SHARED.get(lc(m[1])); return T ? JSON.parse(JSON.stringify(T).replace(/\{\{(?:item\.)?(\w+)\}\}/g, (q, k) => typeof it[k] === 'string' || typeof it[k] === 'number' ? JSON.stringify(String(it[k])).slice(1, -1) : '')) : m ? '' : x; })(/^\s*\{#itemEntry ([^|}]+)[^}]*\}\s*$/.exec(x)) : Array.isArray(x) ? x.map(y => fill(y, d + 1)) : x;
  let t = paras(fill(it.entries, 0)).join('\n\n'); const more = paras(it.additionalEntries).join('\n\n'); if (more) t += (t ? '\n\n' : '') + more;
  return t.replace(/\{=[^}]*\}/g, m => { const k = m.slice(2, -1).split('/')[0]; return it[k] != null ? String(it[k]) : ''; });
}
function weaponShape(it) {
  const m = /^(\d+)d(\d+)$/.exec(it.dmg1 || '') || (/^\d+$/.test(it.dmg1 || '') ? [0, it.dmg1, 1] : null); if (!m) return null;
  const P = (it.property || []).map(code), ranged = code(it.type) === 'R', v = /^(\d+)d(\d+)$/.exec(it.dmg2 || '');
  const mast = it.mastery && it.mastery[0] ? lc(code(it.mastery[0])) : null, like = mast && (SRD_WEAPONS.find(w => w.mastery === mast) || {}).mastery_desc;
  const rng = it.range ? `${it.range} ft` : '';
  return { key: null, weight: it.weight ? `${it.weight} lb` : null, name: it.name, type: cap(it.weaponCategory || 'simple'), list: ranged ? 'ranged' : 'melee', ability: ranged || P.includes('F') ? 'dex' : 'str',
    damage: { count: +m[1], die: +m[2], type: I_DMG[it.dmgType] || 'bludgeoning' }, versatile_die: v ? +v[2] : null, range: ranged ? rng : 'Melee' + (P.includes('T') && rng ? ', ' + rng : ''), thrown_range: null,
    properties: P.map(p => I_PROP[p]).filter(Boolean), mastery: mast, mastery_desc: like || null, ammo: null, monk: !ranged && (lc(it.weaponCategory) === 'simple' || P.includes('L')), value: gp(it.value), desc: itemText(it) || undefined };
}
function armourShape(it) { const t = { LA: 'light', MA: 'medium', HA: 'heavy', S: 'shield' }[code(it.type)]; return { key: null, weight: it.weight ? `${it.weight} lb` : null, name: it.name, ac: num(it.ac) || (t === 'shield' ? 2 : 11), type: t, stealthDisadv: !!it.stealth, strReq: num(it.strength), value: gp(it.value), desc: itemText(it) || undefined }; }
// spells an item casts: {charges:{1:[..]}, daily:{1:[..]}, will:[..]} or a plain list
function itemSpells(a) {
  const out = [], put = (L, f) => [].concat(L || []).forEach(x => { if (typeof x === 'string') out.push(Object.assign({ spellName: cap(x.split('|')[0].split('#')[0]) }, f)); });
  if (Array.isArray(a)) put(a, { grantType: 'itemCharges', chargeCost: 1 });
  else if (a && typeof a === 'object') {
    put(a.will, { grantType: 'atWill' });
    for (const [n, L] of Object.entries(a.charges || {})) put(L, { grantType: 'itemCharges', chargeCost: num(n) || 1 });
    for (const [n, L] of Object.entries(a.daily || {})) put(L, { grantType: 'limited', usesMax: num(n) || 1, recovery: 'dawn' });
    for (const [n, L] of Object.entries(a.rest || {})) put(L, { grantType: 'limited', usesMax: num(n) || 1, recovery: 'short' });
    for (const [n, L] of Object.entries(a.limited || {})) put(L, { grantType: 'limited', usesMax: num(n) || 1, recovery: 'none' });
  }
  return out;
}
function makeItem(it0, book) {
  const it = it0.inherits ? Object.assign({}, it0.inherits, { name: it0.name, _variant: true, requires: it0.requires, entries: (it0.entries && it0.entries.length ? it0.entries : it0.inherits.entries) }) : it0;
  const t = code(it.type), rar = lc(it.rarity), magic = !!(rar && !['none', 'unknown'].includes(rar)) || !!it.wondrous || !!it._variant || !!it.reqAttune;
  const w = { auto: ['Text'], todo: [] };
  if (!magic) {
    if (it.weaponCategory || it.weapon) { const o = weaponShape(it); if (o) { o.source = book; return ['weapon', o, w]; } }
    if (['LA', 'MA', 'HA', 'S'].includes(t)) return ['armour', Object.assign(armourShape(it), { source: book }), w];
    return ['gear', { key: null, name: it.name, category: I_GEAR[t] || 'Adventuring Gear', weight: it.weight ? `${it.weight} lb.` : '', value: gp(it.value) || '', desc: itemText(it), source: book }, w];
  }
  const req = (it.requires || []).map(r => code(r.type) || (r.weapon ? 'M' : r.armor ? 'LA' : '')), isW = !!(it.weaponCategory || it.weapon || it.dmg1) || t === 'M' || t === 'R' || req.some(x => x === 'M' || x === 'R') || (it._variant && it.bonusWeapon);
  const base = it.baseItem ? cap(String(it.baseItem).split('|')[0]) : null, kind = isW && !['ST', 'RD', 'WD'].includes(t) ? 'weapon' : I_TYPE[t] || (it._variant && req.some(x => /^(LA|MA|HA)$/.test(x)) ? 'armor' : 'wondrous item');
  const e = {}, b = (k, f) => { const n = num(it[f]); if (n) e[k] = n; };
  b('acBonus', 'bonusAc'); b('saveBonus', 'bonusSavingThrow'); b('spellAtkBonus', 'bonusSpellAttack'); if (isW) { b('weaponBonus', 'bonusWeapon'); if (!e.weaponBonus && it.bonusWeaponAttack && it.bonusWeaponAttack === it.bonusWeaponDamage) b('weaponBonus', 'bonusWeaponAttack'); }
  if (it.ability && it.ability.static) { const A = ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(k => num(it.ability.static[k])); if (A.some(Boolean)) e.scoresOverride = A; }
  else if (it.ability) w.todo.push('Ability score bonus');
  const o = { key: null, name: it.name, rarity: ['common', 'uncommon', 'rare', 'very rare', 'legendary', 'artifact'].includes(rar) ? rar : 'var', type: kind === 'weapon' ? `weapon (${base ? base.toLowerCase() : 'any'})` : kind === 'armor' && base ? `armor (${base.toLowerCase()})` : kind,
    desc: itemText(it), attunement: !!it.reqAttune, attunementNote: typeof it.reqAttune === 'string' && it.reqAttune !== 'optional' ? cap(tags(it.reqAttune)).replace(/\b(A|An|By|Or|Of|The)\b/g, (m, x, i) => i ? m.toLowerCase() : m) : null, source: book, weight: it.weight ? `${it.weight} lb` : null, value: gp(it.value), effects: Object.keys(e).length ? e : null };
  o.csvType = it._variant ? 'Generic Variant' : cap(o.type);
  if (isW) o.isWeapon = true; if (kind === 'armor' || kind === 'shield') o.isArmour = true;
  if (base) o.fixedBase = base; else if (kind === 'shield') o.fixedBase = 'Shield';
  // a weapon with its own numbers and no base weapon named: the numbers go in as a weapon of the same name
  let extra = null; if (isW && !base && it.dmg1) { extra = weaponShape(it); if (extra) { extra.source = book; o.fixedBase = extra.name; } }
  if (it.charges && num(it.charges)) { const r = lc(it.recharge); o.charges = { max: num(it.charges), recovery: /long/.test(r) ? 'long' : /short/.test(r) ? 'short' : 'dawn' }; if (it.rechargeAmount) o.charges.recoveryNote = 'regains ' + tags(String(it.rechargeAmount)); }
  const sp = itemSpells(it.attachedSpells); if (sp.length) { o.grantedSpells = sp.map(x => x.grantType === 'itemCharges' && !o.charges ? { spellName: x.spellName, grantType: 'limited', usesMax: 1, recovery: 'dawn' } : x); w.auto.push('Spells it casts'); }
  const rs = (it.resist || []).filter(x => typeof x === 'string'); if (rs.length) { o.dmgres = rs.map(cap); w.auto.push('Resistance'); }
  if (Object.keys(e).length) w.auto.push('Bonuses'); if (o.charges) w.auto.push('Charges');
  return ['item', o, w, extra];
}

// ── a whole file ──
const KNOWN = ['spell', 'feat', 'background', 'race', 'subrace', 'class', 'subclass', 'classFeature', 'subclassFeature', 'optionalfeature', 'item', 'baseitem', 'magicvariant', 'monster', 'monsterTemplate'];
const LABEL = { variantrule: 'rules', condition: 'conditions', disease: 'diseases', status: 'statuses', deity: 'deities', table: 'tables', language: 'languages', vehicle: 'vehicles', object: 'objects', trap: 'traps', hazard: 'hazards', reward: 'rewards', charoption: 'character options', psionic: 'psionics', deck: 'decks', card: 'cards', adventure: 'adventures', book: 'books', action: 'actions', facility: 'bastion facilities', recipe: 'recipes', legendaryGroup: null, itemProperty: null, itemType: null, itemMastery: null, itemEntry: null, itemGroup: null };
const isLookup = d => d && typeof d === 'object' && !Array.isArray(d) && !d._meta && Object.values(d).length && Object.values(d).slice(0, 3).every(x => x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).slice(0, 2).every(y => y && typeof y === 'object' && (y.class || y.classVariant || y.subclass || y.feat || y.background || y.race || y.optionalfeature)));
function known() {   // what the sheet has now, by name
  const names = (L) => new Set((Array.isArray(L) ? L : Object.values(L)).map(x => lc(x && (x.clean || x.name))));
  const sub = new Set(); for (const [k, d] of Object.entries(SRD_SUBCLASSES)) { const c = k.split('/')[0], n = k.split('/').slice(1).join('/'); [lc(k), c + '/' + lc(d.name), c + '/' + core(n), c + '/' + core(d.name)].forEach(x => sub.add(x)); }
  const mi = ensureDmgItems();
  have = { spell: names(SRD_SPELL_LIST), feat: names(SRD_FEATS), background: names(SRD_BACKGROUNDS), race: new Set(Object.entries(SRD_RACES).flatMap(([k, d]) => [lc(k), bare(d.name), ...Object.values(d.subraces || {}).flatMap(x => [bare(d.name) + ' (' + lc(x.name) + ')', lc(x.name) + ' ' + bare(d.name)])])),
    class: new Set(Object.entries(SRD_CLASSES).flatMap(([k, d]) => [lc(k), lc(d.name)])), subclass: sub, invocation: names(SRD_INVOCATIONS), maneuver: names(SRD_MANEUVERS), metamagic: names(SRD_METAMAGIC),
    item: names(mi), weapon: names(SRD_WEAPONS), armour: names(SRD_ARMOUR), gear: names(SRD_GEAR), creature: new Set() };
  spellKeyOf = new Map(SRD_SPELL_LIST.map(s => [lc(s.name), s.key]));
  usedKeys = { spell: new Set(SRD_SPELL_LIST.map(s => s.key)), race: new Set(Object.keys(SRD_RACES)), background: new Set(Object.keys(SRD_BACKGROUNDS)), item: new Set(mi.map(x => x.key)), weapon: new Set(SRD_WEAPONS.map(x => x.key)), armour: new Set(SRD_ARMOUR.map(x => x.key)), gear: new Set(SRD_GEAR.map(x => x.key)) };
}
function read(files, others) {   // others: spells of the books already added, so a feat or subclass can name them
  I_SHARED = new Map(); known(); (others || []).forEach(e => { if (!spellKeyOf.has(lc(e.name))) spellKeyOf.set(lc(e.name), e.key); usedKeys.spell.add(e.key); }); LOOK = {}; const problems = [], D = Object.fromEntries(KNOWN.map(k => [k, []])), info = {}, unread = {}; let lookups = 0, entries = 0; const natives = [];
  for (const { name, data } of files) {
    const d = data && typeof data === 'object' ? data : {};
    if (d.format === 'charsheet-module' && Array.isArray(d.rows)) { natives.push(d); continue; }
    if (isLookup(d)) { for (const [s, L] of Object.entries(d)) LOOK[lc(s)] = Object.assign(LOOK[lc(s)] || {}, L); lookups++; continue; }
    for (const s of (d._meta && d._meta.sources) || []) if (s && s.json) info[s.json] = { name: s.full || s.abbreviation || s.json, by: [].concat(s.authors || []).join(', ') };
    for (const x of [].concat(d.itemEntry || [])) if (x && x.name) I_SHARED.set(lc(x.name), x.entriesTemplate || x.entries || []);
    let got = 0;
    for (const [k, L] of Object.entries(d)) { if (!Array.isArray(L)) continue; const E = L.filter(e => e && typeof e === 'object' && (e.name || e.raceName)); if (D[k]) { D[k].push(...E); got += E.length; } else if (LABEL[k] !== null && E.length && !k.startsWith('_') && !/Fluff$|^foundry/.test(k)) { unread[LABEL[k] || k] = (unread[LABEL[k] || k] || 0) + E.length; got += 0; } }
    if (!got && !Object.keys(d).some(k => Array.isArray(d[k]) && d[k].length)) problems.push(`${name}: not in the 5e.tools format`); entries += got;
  }
  // “as X, but…” copies, within what was loaded together
  const NONE = { _MERGE_REQUIRES_PRESERVE: {} }, srcOfE = e => e.source || (e.inherits && e.inherits.source) || 'Added'; let lost = [];
  for (const c of KNOWN) { if (c === 'monster' || c === 'monsterTemplate' || !D[c].some(e => e._copy)) continue;
    const id = e => lc(e.name) + '|' + lc(srcOfE(e)) + (c === 'subclass' || c === 'subclassFeature' ? '|' + lc(e.className) : c === 'subrace' ? '|' + lc(e.raceName) : ''), by = new Map(D[c].map(e => [id(e), e])), busy = new Set();
    const fix = e => { if (!e._copy) return true; const p = by.get(id(Object.assign({ className: e.className, raceName: e.raceName }, e._copy))); if (!p || busy.has(e)) return false; busy.add(e); if (!fix(p)) return false; try { FiveToolsVendor.copyApplier.getCopy(NONE, FiveToolsVendor.MiscUtil.copyFast(p), e, null, {}); delete e._copy; return true; } catch (x) { return false; } };
    D[c] = D[c].filter(e => fix(e) || (lost.push(e.name), false)); }
  FEAT_MAP = new Map();
  for (const x of D.classFeature) FEAT_MAP.set(lc([x.name, x.className, x.classSource, x.level, x.source].join('|')), x);
  for (const x of D.subclassFeature) FEAT_MAP.set(lc([x.name, x.className, x.classSource, x.subclassShortName, x.subclassSource, x.level, x.source].join('|')), x);
  featLookup = (cls, p) => { if (cls === 'class') { const [n, cn, cs0, lv, fs0] = p, cs = cs0 || 'PHB'; return FEAT_MAP.get(lc([n, cn, cs, lv, fs0 || cs].join('|'))); }
    const [n, cn, cs0, sn, ss0, lv, fs0] = p, cs = cs0 || 'PHB', ss = ss0 || 'PHB'; return FEAT_MAP.get(lc([n, cn, cs, sn, ss, lv, fs0 || ss].join('|'))); };

  const B = new Map(), seen = new Set();
  const book = id => { if (!B.has(id)) B.set(id, { id, name: (info[id] || {}).name || id, by: (info[id] || {}).by || '', rows: [], left: [] }); return B.get(id); };
  const put = (kind, src, e, w) => { const id = kind + '|' + src + '|' + lc(kind === 'subclass' || kind === 'creature' ? e.key || e.k : e.name); if (seen.has(id)) return; seen.add(id); if (w) e._w = w; e._b = src; book(src).rows.push({ kind, e }); };
  const each = (L, kind, fn) => { for (const x of L) { const src = srcOfE(x); try { fn(x, src); } catch (err) { problems.push(`${x.name}: could not be read`); console.warn('[content]', kind, x.name, err); } } };
  const has = (kind, x, src, ...n) => { if (!n.some(k => have[kind].has(k))) return false; book(src).left.push(x.name); return true; };
  const HOW = 'Older background: any three ability scores, and an Origin feat of your choice (2024 rules)';
  each(D.spell, 'spell', (x, s) => { if (has('spell', x, s, lc(x.name))) return; const [o, w] = makeSpell(x, s); if (/undefined/.test(o.range)) o.range = 'Special'; put('spell', s, o, w); });
  each(D.feat, 'feat', (x, s) => { if (lc(x.name) === 'ability score improvement' || has('feat', x, s, lc(x.name))) return; const [o, w] = makeFeat(x, s); o.feat.prereq = tags(o.feat.prereq); put('feat', s, o, w); });
  each(D.background, 'background', (x, s) => { if (has('background', x, s, lc(x.name))) return; const [o, w] = makeBackground(x, s); o.key = keyFor('background', x.name, s);
    if (!o.abilityScores.length) { o.abilityScores = Object.values(ABIL); o.scoresTxt = '+2 and +1 -or- +1 to each from Strength, Dexterity, Constitution, Intelligence, Wisdom, and Charisma'; w.todo = w.todo.filter(t => !/ability scores/i.test(t)); w.auto.push(HOW); }
    if (!o.originFeat) { o._anyOrigin = true; w.todo = w.todo.filter(t => t !== 'No origin feat'); }
    put('background', s, o, w); });
  const raceBy = new Map(D.race.map(r => [lc(r.name) + '|' + lc(r.source), r])), dropASI = w => { w.todo = w.todo.filter(t => !/2014/.test(t)); };
  each(D.race, 'race', (x, s) => { if (has('race', x, s, bare(x.name), lc(x.name))) return; const [o, w] = makeRace(x, s, x.name); dropASI(w); o.key = keyFor('race', x.name, s); put('race', s, o, w); });
  each(D.subrace, 'race', (x, s) => { if (!x.name) return; const nm = `${x.raceName} (${x.name})`; if (has('race', { name: nm }, s, lc(nm), lc(`${x.name} ${x.raceName}`))) return; const base = raceBy.get(lc(x.raceName) + '|' + lc(x.raceSource)); if (!base) { lost.push(nm); return; }
    const [o, w] = makeRace(Object.assign({}, base, Object.fromEntries(Object.entries(x).filter(([k]) => !['name', 'source', 'entries', 'page'].includes(k)))), s, nm, x.entries); dropASI(w); o.key = keyFor('race', nm, s); put('race', s, o, w); });
  const mine = new Set(Object.keys(SRD_CLASSES));
  each(D.class, 'class', (x, s) => { if (has('class', x, s, lc(x.name))) return; const [o, w] = makeClass(x, s); o.key = classKey(x.name); mine.add(o.key); put('class', s, o, w); });
  each(D.subclass, 'subclass', (x, s) => { const ck = classKey(x.className); if (!mine.has(ck)) { problems.push(`${x.name}: its class (${x.className}) isn’t on the sheet`); return; }
    if (has('subclass', x, s, ...[x.shortName, x.name].filter(Boolean).flatMap(n => [ck + '/' + lc(n), ck + '/' + core(n)]))) return;
    const [o, w] = makeSubclass(x, s, ck); o.key = ck + '/' + lc(x.name);
    if (!o.features.length) { problems.push(`${x.name}: its features aren’t in this file`); return; }
    const low = Math.min(...o.features.map(f => f.level)); if (low < 3 && SRD_CLASSES[ck]) { o.features.forEach(f => { if (f.level < 3) f.level = 3; }); w.auto.push('Its first features moved to level 3 (2024 rules)'); }
    put('subclass', s, o, w); });
  each(D.optionalfeature, 'option', (x, s) => { const r = makeOption(x, s); if (!r || !['invocation', 'maneuver', 'metamagic'].includes(r[0])) { unread['other class options'] = (unread['other class options'] || 0) + 1; return; } if (has(r[0], x, s, lc(x.name))) return; put(r[0], s, r[1], r[2]); });
  for (const L of [D.baseitem, D.item, D.magicvariant]) each(L, 'item', (x, s) => { const [k, o, w, extra] = makeItem(x, s); if (extra && !have.weapon.has(lc(extra.name))) { extra.key = keyFor('weapon', extra.name, s); put('weapon', s, extra, { auto: ['Damage and properties'], todo: [] }); } if (has(k, x, s, lc(x.name))) return; o.key = keyFor(k, x.name, s); put(k, s, o, w); });
  if (D.monster.length) {
    const r = FiveTools.resolveCopies(D.monster, D.monsterTemplate); r.failed.forEach(x => lost.push(x.name));
    const C = FiveTools.converter({}); each(r.ok, 'creature', (m, s) => { const sb = C.convert(m); delete sb.image; put('creature', s, { k: FiveTools.norm(m.name) + '|' + lc(m.source), n: m.name, name: m.name, s, a: s, cr: typeof m.cr === 'object' ? m.cr && m.cr.cr : m.cr, t: sb.type, sz: sb.size, al: sb.alignment, fam: m.familiar ? 1 : undefined, sum: m.summonedBySpell ? String(m.summonedBySpell).split('|')[0] : undefined, sb }); });
  }
  for (const d of natives) { const id = String(d.id || d.name || 'Module'); const b = book(id); b.name = d.name || id; b.by = d.by || ''; b.native = true; for (const r of d.rows) if (r && r.kind && r.e && r.e.name) { r.e._b = id; b.rows.push({ kind: String(r.kind), e: r.e }); } }
  if (lost.length) problems.push(`${lost.length} ${lost.length > 1 ? 'entries copy' : 'entry copies'} something from another file, so ${lost.length > 1 ? 'they were' : 'it was'} left out: ${lost.slice(0, 4).join(', ')}${lost.length > 4 ? '…' : ''}. Add that file at the same time.`);
  const un = Object.entries(unread); if (un.length) problems.push(`Not something the sheet uses, so left out: ${un.map(([k, n]) => `${k} (${n})`).join(", ")}`);
  return { books: clean([...B.values()]).filter(b => b.rows.length || b.left.length), problems: clean(problems), look: lookups ? LOOK : null };
}
// a spell list file added later: which classes each spell goes to
function classesFor(look, row) { LOOK = look; return spellClasses({ name: row.name, source: row._b }); }
return { read, clean, classesFor };
})();
