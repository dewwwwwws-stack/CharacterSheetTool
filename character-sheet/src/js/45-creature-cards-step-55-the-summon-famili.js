
// ═══════════════════════════════════════════════════════════
// CREATURE CARDS (step 55): the Summon, Familiar / Companion and Magen cards share one look built from the
// sheet's theme (panels, tiles, section headings like the main sheet). A picture shows only when there is one;
// the DM gets a small "+ Image" button instead of an empty frame.
// ═══════════════════════════════════════════════════════════
// pictures already shown once are drawn straight away on a redraw (no blank-then-pop flash when HP changes)
const _crLoaded = new Set();
function _crq(v) { return JSON.stringify(v == null ? '' : v).replace(/"/g, '&quot;'); }
// picture column: hidden until the image loads (fallbackKey: tried if the first is missing)
function crArtHTML(imgKey, label, opts) {
  opts = opts || {};
  const ed = !!(typeof isDM !== 'undefined' && isDM && opts.editable !== false);
  const open = `openDMSummonImageEditor(${_crq(opts.editKey || imgKey)},${_crq(label)})`;
  const url = typeof summonImageUrl === 'function' ? summonImageUrl(imgKey) : '';
  const fb = opts.fallbackKey && typeof summonImageUrl === 'function' ? summonImageUrl(opts.fallbackKey) : '';
  return `<div class="crc-art${_crLoaded.has(url) ? ' on' : ''}" ${ed ? `data-ed="1" onclick="${open}" title="Change image"` : ''}>` +
    (url || fb ? `<img src="${url || fb}" alt="" onload="crArtLoaded(this)" onerror="crArtMissing(this,${_crq(url ? fb : '')})">` : '') + `</div>` +
    (ed ? `<button class="tbtn crc-addimg" onclick="${open}" title="Add a picture for this creature">+ Image</button>` : '');
}
window.crArtHTML = crArtHTML;
function crArtLoaded(img) { const a = img && img.parentElement; if (a) a.classList.add('on'); try { _crLoaded.add(img.getAttribute('src')); } catch (e) {} }
function crArtMissing(img, fb) {
  if (fb && !img.dataset.fb) { img.dataset.fb = '1'; img.src = fb; return; }
  const a = img && img.parentElement; if (a) a.classList.remove('on');
  try { _crLoaded.delete(img.getAttribute('src')); } catch (e) {}
}
// Summon HP: change the numbers on the card where they are instead of redrawing every card
function crSummonHPInPlace(key, cur, max) {
  const card = document.querySelector(`#summon-stat-block .crc[data-summon="${String(key).replace(/"/g, '')}"]`);
  const v = card && card.querySelector('.crc-hpv'), inp = card && card.querySelector('.crc-hpctl input');
  if (!v) return false;
  v.textContent = `${cur} / ${max}`;
  if (inp && document.activeElement !== inp) inp.value = cur;
  return true;
}
window.crSummonHPInPlace = crSummonHPInPlace;
window.crArtLoaded = crArtLoaded; window.crArtMissing = crArtMissing;
// "14 (natural armor)": the number large, the note under it
function crAcHTML(ac) {
  const m = String(ac == null ? '' : ac).match(/^(\d+)\s+(\S.*)$/);   // "14 (natural armor)"; "15" stays 15
  return m ? `${m[1]}<span class="crc-vn">${m[2]}</span>` : String(ac == null ? '' : ac);
}
window.crAcHTML = crAcHTML;
// Initiative: the creature's Dexterity modifier
function crInit(dex) { const m = Math.floor(((parseInt(dex, 10) || 10) - 10) / 2); return (m >= 0 ? '+' : '') + m; }
window.crInit = crInit;
// Clickable rolls on the cards (the dice roller's own tags: it names the roll after the creature and the action)
const _crSign = n => (n >= 0 ? '+' : '') + n;
function crAtk(bonus, text) { const b = parseInt(bonus, 10) || 0; return `<span class="dr-tag" data-kind="atk" data-bonus="${b}" title="Roll the attack (1d20${_crSign(b)})">${text}</span>`; }
function crChk(mod, abil) { const m = parseInt(mod, 10) || 0; return `<span class="dr-tag" data-kind="check" data-name="${abil}" data-bonus="${m}" title="Roll ${abil} check (1d20${_crSign(m)})">${_crSign(m)}</span>`; }
function crSave(mod, abil) { const m = parseInt(mod, 10) || 0; return `<span class="dr-tag" data-kind="save" data-name="${String(abil).toLowerCase()}" data-bonus="${m}" title="Roll ${abil} saving throw (1d20${_crSign(m)})">${_crSign(m)}</span>`; }
function crInitRoll(dex) { const m = Math.floor(((parseInt(dex, 10) || 10) - 10) / 2); return `<span class="dr-tag" data-kind="check" data-name="Initiative" data-bonus="${m}" title="Roll Initiative (1d20${_crSign(m)})">${_crSign(m)}</span>`; }
// an area / saving-throw "attack" with no attack roll of its own (Breath Weapon, Faithful Hound's bite)
const CR_ABIL = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
function crSaveKind(atk) {
  const t = String(atk.note || '') + ' ' + String(atk.range || '');
  const m = t.match(/\b(STR|DEX|CON|INT|WIS|CHA|Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+sav(?:e|ing throw)/i);
  if (m) return CR_ABIL[m[1].slice(0, 3).toLowerCase()];
  return /\b(cone|line|cube|sphere|radius|emanation)\b/i.test(String(atk.range || '')) ? 'Dexterity' : null;
}
Object.assign(window, { crAtk, crChk, crSave, crInitRoll, crSaveKind });
