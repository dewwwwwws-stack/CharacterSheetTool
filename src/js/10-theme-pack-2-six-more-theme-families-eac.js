
// ═══════════════════════════════════════════════════════════════════════
// THEME PACK 2 - six more theme families (each with a dark and a light mode)
// Additive: the original eight families are untouched. Each family has its
// own tinted greys as well as its own accent, and every colour pairing was
// generated to pass the same contrast targets the original themes were
// retuned to (see theme_pack.py). To remove a family, delete its two CSS
// blocks and its entry in THEME_PACK_2 below; to remove the pack, delete
// this script block. A character saved with a removed theme falls back to
// the sheet's default colours.
// ═══════════════════════════════════════════════════════════════════════
const THEME_PACK_2 = [{"key": "ember", "label": "Ember", "swatch": "#f08a3c"}, {"key": "feywild", "label": "Feywild", "swatch": "#5fd6a4"}, {"key": "underdark", "label": "Underdark", "swatch": "#e879c9"}, {"key": "celestial", "label": "Celestial", "swatch": "#e6bf5a"}, {"key": "verdigris", "label": "Verdigris", "swatch": "#e0916a"}, {"key": "storm", "label": "Storm", "swatch": "#f2d24a"}];
(function () {
  const st = document.createElement('style'); st.id = 'theme-pack-2';
  st.textContent = `/* Ember - charcoal and banked coals */
[data-theme="ember-dark"] {
  --bg: #110d0b; --bg2: #1d1613; --bg3: #322722; --panel: #1d1613; --border: #635048; --border2: #766158; --accent: #f08a3c; --accent-dim: #e76e12; --accent-bg: #453125; --accent2: #f08a3c; --accent3: #f08a3c; --red-dim: #5e3334; --red: #e8707a; --red-bg: #3e2524; --green: #78b878; --amber: #d8a848; --text: #dcd6d4; --text2: #b2a8a4; --text3: #9c918d; --text-hi: #f4f2f1; --gold: #f08a3c; --gold-dim: #e76e12; --gold-faint: #453125; --exh-colour: #d8a848; --on-accent: #0e0c14;
  --purple: var(--accent2); --accent-rgb: 240,138,60; --gold-glow: rgba(240,138,60,0.15);
  --shadow: 0 1px 4px rgba(0,0,0,.3), 0 2px 12px rgba(0,0,0,.2); --shadow-lg: 0 4px 24px rgba(0,0,0,.4);
}
[data-theme="ember-light"] {
  --bg: #f7f2f0; --bg2: #fdfcfc; --bg3: #eee4e0; --panel: #fdfcfc; --border: #c3ada4; --border2: #b1968b; --accent: #a14a0d; --accent-dim: #c75c11; --accent-bg: #e8d8cf; --accent2: #a14a0d; --accent3: #a14a0d; --red-dim: #d4919b; --red: #b23a4c; --red-bg: #f5e9ea; --green: #387044; --amber: #815f13; --text: #2e2724; --text2: #5a504b; --text3: #6d625d; --text-hi: #1a1614; --gold: #a14a0d; --gold-dim: #c75c11; --gold-faint: #e8d8cf; --exh-colour: #815f13; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 161,74,13; --gold-glow: rgba(161,74,13,0.15);
  --shadow: 0 1px 4px rgba(40,40,60,.08), 0 2px 12px rgba(40,40,60,.04); --shadow-lg: 0 4px 20px rgba(40,40,60,.12);
}
/* Feywild - twilight plum with spring green */
[data-theme="feywild-dark"] {
  --bg: #100b11; --bg2: #1c121e; --bg3: #322236; --panel: #1c121e; --border: #65496c; --border2: #795981; --accent: #5fd6a4; --accent-dim: #36cc8d; --accent-bg: #373441; --accent2: #5fd6a4; --accent3: #5fd6a4; --red-dim: #5d303b; --red: #e8707a; --red-bg: #3c212d; --green: #78b878; --amber: #d8a848; --text: #d9d3db; --text2: #b0a5b3; --text3: #9a8e9d; --text-hi: #f3f1f4; --gold: #5fd6a4; --gold-dim: #36cc8d; --gold-faint: #373441; --exh-colour: #d8a848; --on-accent: #0e0c14;
  --purple: var(--accent2); --accent-rgb: 95,214,164; --gold-glow: rgba(95,214,164,0.15);
  --shadow: 0 1px 4px rgba(0,0,0,.3), 0 2px 12px rgba(0,0,0,.2); --shadow-lg: 0 4px 24px rgba(0,0,0,.4);
}
[data-theme="feywild-light"] {
  --bg: #f5f1f6; --bg2: #fdfcfd; --bg3: #eae1ec; --panel: #fdfcfd; --border: #bdabc1; --border2: #a993ae; --accent: #1d7050; --accent-dim: #259167; --accent-bg: #dad8e0; --accent2: #1d7050; --accent3: #1d7050; --red-dim: #d3919b; --red: #b0394b; --red-bg: #f5e9eb; --green: #387044; --amber: #7f5e12; --text: #2c242e; --text2: #594d5c; --text3: #6c5f6f; --text-hi: #19141a; --gold: #1d7050; --gold-dim: #259167; --gold-faint: #dad8e0; --exh-colour: #7f5e12; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 29,112,80; --gold-glow: rgba(29,112,80,0.15);
  --shadow: 0 1px 4px rgba(40,40,60,.08), 0 2px 12px rgba(40,40,60,.04); --shadow-lg: 0 4px 20px rgba(40,40,60,.12);
}
/* Underdark - deep violet-black with fungal glow */
[data-theme="underdark-dark"] {
  --bg: #0b0913; --bg2: #131020; --bg3: #272140; --panel: #131020; --border: #53487f; --border2: #665996; --accent: #e879c9; --accent-dim: #e14db7; --accent-bg: #3a294d; --accent2: #e879c9; --accent3: #e879c9; --red-dim: #572f3d; --red: #e8707a; --red-bg: #351f2f; --green: #78b878; --amber: #d8a848; --text: #d2d0d9; --text2: #a7a4b2; --text3: #908d9c; --text-hi: #f1f1f4; --gold: #e879c9; --gold-dim: #e14db7; --gold-faint: #3a294d; --exh-colour: #d8a848; --on-accent: #0e0c14;
  --purple: var(--accent2); --accent-rgb: 232,121,201; --gold-glow: rgba(232,121,201,0.15);
  --shadow: 0 1px 4px rgba(0,0,0,.3), 0 2px 12px rgba(0,0,0,.2); --shadow-lg: 0 4px 24px rgba(0,0,0,.4);
}
[data-theme="underdark-light"] {
  --bg: #f2f1f6; --bg2: #fcfcfd; --bg3: #e4e2eb; --panel: #fcfcfd; --border: #b1adc0; --border2: #9c97ad; --accent: #a2327f; --accent-dim: #c13c97; --accent-bg: #dfd4e2; --accent2: #a2327f; --accent3: #a2327f; --red-dim: #d3919b; --red: #b0394b; --red-bg: #f5e9eb; --green: #386f43; --amber: #7f5e12; --text: #26242e; --text2: #524f5f; --text3: #646171; --text-hi: #15141a; --gold: #a2327f; --gold-dim: #c13c97; --gold-faint: #dfd4e2; --exh-colour: #7f5e12; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 162,50,127; --gold-glow: rgba(162,50,127,0.15);
  --shadow: 0 1px 4px rgba(40,40,60,.08), 0 2px 12px rgba(40,40,60,.04); --shadow-lg: 0 4px 20px rgba(40,40,60,.12);
}
/* Celestial - night-sky navy and gold; ivory by day */
[data-theme="celestial-dark"] {
  --bg: #090c13; --bg2: #101421; --bg3: #1e263d; --panel: #101421; --border: #425178; --border2: #52628e; --accent: #e6bf5a; --accent-dim: #dfae2e; --accent-bg: #323540; --accent2: #e6bf5a; --accent3: #e6bf5a; --red-dim: #55323d; --red: #e8707a; --red-bg: #32232f; --green: #78b878; --amber: #d8a848; --text: #d0d3d9; --text2: #a4a8b2; --text3: #8c909b; --text-hi: #f1f2f4; --gold: #e6bf5a; --gold-dim: #dfae2e; --gold-faint: #323540; --exh-colour: #d8a848; --on-accent: #0e0c14;
  --purple: var(--accent2); --accent-rgb: 230,191,90; --gold-glow: rgba(230,191,90,0.15);
  --shadow: 0 1px 4px rgba(0,0,0,.3), 0 2px 12px rgba(0,0,0,.2); --shadow-lg: 0 4px 24px rgba(0,0,0,.4);
}
[data-theme="celestial-light"] {
  --bg: #f7f6f0; --bg2: #fdfdfc; --bg3: #eeeadc; --panel: #fdfdfc; --border: #beb495; --border2: #aa9e79; --accent: #856011; --accent-dim: #a97a16; --accent-bg: #e6dfcc; --accent2: #856011; --accent3: #856011; --red-dim: #d4929b; --red: #b23a4c; --red-bg: #f5e9ea; --green: #3a7346; --amber: #856213; --text: #2e2b24; --text2: #585449; --text3: #6a665a; --text-hi: #1a1914; --gold: #856011; --gold-dim: #a97a16; --gold-faint: #e6dfcc; --exh-colour: #856213; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 133,96,17; --gold-glow: rgba(133,96,17,0.15);
  --shadow: 0 1px 4px rgba(40,40,60,.08), 0 2px 12px rgba(40,40,60,.04); --shadow-lg: 0 4px 20px rgba(40,40,60,.12);
}
/* Verdigris - weathered bronze: sea-green greys, copper accent */
[data-theme="verdigris-dark"] {
  --bg: #0c100f; --bg2: #141c1b; --bg3: #222e2b; --panel: #141c1b; --border: #455a56; --border2: #556d68; --accent: #e0916a; --accent-dim: #d77240; --accent-bg: #353731; --accent2: #e0916a; --accent3: #e0916a; --red-dim: #583739; --red: #e8707a; --red-bg: #362a2a; --green: #78b878; --amber: #d8a848; --text: #d3dbd9; --text2: #a4b2af; --text3: #8a9996; --text-hi: #f1f4f3; --gold: #e0916a; --gold-dim: #d77240; --gold-faint: #353731; --exh-colour: #d8a848; --on-accent: #0e0c14;
  --purple: var(--accent2); --accent-rgb: 224,145,106; --gold-glow: rgba(224,145,106,0.15);
  --shadow: 0 1px 4px rgba(0,0,0,.3), 0 2px 12px rgba(0,0,0,.2); --shadow-lg: 0 4px 24px rgba(0,0,0,.4);
}
[data-theme="verdigris-light"] {
  --bg: #f2f5f5; --bg2: #fcfdfd; --bg3: #e3ebe9; --panel: #fcfdfd; --border: #a6b8b4; --border2: #8da29e; --accent: #9a4f2a; --accent-dim: #ba5f33; --accent-bg: #dddeda; --accent2: #9a4f2a; --accent3: #9a4f2a; --red-dim: #d3929b; --red: #b23a4c; --red-bg: #f5e9eb; --green: #3a7346; --amber: #856213; --text: #242e2c; --text2: #485754; --text3: #596966; --text-hi: #141a19; --gold: #9a4f2a; --gold-dim: #ba5f33; --gold-faint: #dddeda; --exh-colour: #856213; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 154,79,42; --gold-glow: rgba(154,79,42,0.15);
  --shadow: 0 1px 4px rgba(40,40,60,.08), 0 2px 12px rgba(40,40,60,.04); --shadow-lg: 0 4px 20px rgba(40,40,60,.12);
}
/* Storm - graphite cloud and lightning yellow */
[data-theme="storm-dark"] {
  --bg: #0c0e10; --bg2: #15181c; --bg3: #242930; --panel: #15181c; --border: #4c545f; --border2: #5d6673; --accent: #f2d24a; --accent-dim: #efc61a; --accent-bg: #393a32; --accent2: #f2d24a; --accent3: #f2d24a; --red-dim: #58343a; --red: #e8707a; --red-bg: #37262b; --green: #78b878; --amber: #d8a848; --text: #d3d6db; --text2: #a4aab2; --text3: #8d939c; --text-hi: #f1f2f4; --gold: #f2d24a; --gold-dim: #efc61a; --gold-faint: #393a32; --exh-colour: #d8a848; --on-accent: #0e0c14;
  --purple: var(--accent2); --accent-rgb: 242,210,74; --gold-glow: rgba(242,210,74,0.15);
  --shadow: 0 1px 4px rgba(0,0,0,.3), 0 2px 12px rgba(0,0,0,.2); --shadow-lg: 0 4px 24px rgba(0,0,0,.4);
}
[data-theme="storm-light"] {
  --bg: #f2f3f5; --bg2: #fcfcfd; --bg3: #e3e6ea; --panel: #fcfcfd; --border: #acb3bb; --border2: #959ca6; --accent: #7a6200; --accent-dim: #a38300; --accent-bg: #dbdcd7; --accent2: #7a6200; --accent3: #7a6200; --red-dim: #d3919b; --red: #b23a4c; --red-bg: #f5e9eb; --green: #387044; --amber: #815f13; --text: #24282e; --text2: #4c535b; --text3: #5e656e; --text-hi: #14171a; --gold: #7a6200; --gold-dim: #a38300; --gold-faint: #dbdcd7; --exh-colour: #815f13; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 122,98,0; --gold-glow: rgba(122,98,0,0.15);
  --shadow: 0 1px 4px rgba(40,40,60,.08), 0 2px 12px rgba(40,40,60,.04); --shadow-lg: 0 4px 20px rgba(40,40,60,.12);
}
`;
  document.head.appendChild(st);
  if (typeof THEME_FAMILIES !== 'undefined') THEME_PACK_2.forEach(f => { if (!THEME_FAMILIES.some(x => x.key === f.key)) THEME_FAMILIES.push(f); });
})();
