// ═══════════════════════════════════════════════════════════════════════
// THEME PACK 2 - six more theme families (each with a dark and a light mode)
// Additive: the original eight families are untouched. Each family has its
// own tinted greys as well as its own accent, and every colour pairing was
// generated to pass the same contrast targets the original themes were
// retuned to (see theme_pack.py). To remove a family, delete its two CSS
// blocks and its entry in THEME_PACK_2 below; to remove the pack, delete
// the sheet's default colours.
// ═══════════════════════════════════════════════════════════════════════
const THEME_PACK_2 = [{"key": "ember", "label": "Ember", "swatch": "#fb9344"}, {"key": "feywild", "label": "Feywild", "swatch": "#6fdea7"}, {"key": "underdark", "label": "Underdark", "swatch": "#f085da"}, {"key": "celestial", "label": "Celestial", "swatch": "#eec96c"}, {"key": "verdigris", "label": "Verdigris", "swatch": "#ef9e70"}, {"key": "storm", "label": "Storm", "swatch": "#f2d855"}];
(function () {
  const st = document.createElement('style'); st.id = 'theme-pack-2';
  st.textContent = `/* Ember - charcoal and banked coals */
[data-theme="ember-dark"] {
  --bg: #100907; --bg2: #1d140f; --bg3: #31251f; --panel: #1d140f; --border: #453731; --border2: #67574f; --accent: #fb9344; --accent-dim: #dc771f; --accent-bg: #432a18; --accent2: #fb9344; --accent3: #fb9344; --red-dim: #633230; --red: #f77176; --red-bg: #402320; --green: #7dcd89; --amber: #edb161; --text: #ded7d5; --text2: #b6b0ad; --text3: #9d9794; --text-hi: #f8f2ef; --gold: #f39098; --gold-dim: #be7176; --gold-faint: #3b2522; --exh-colour: #edb161; --on-accent: #160d09;
  --purple: var(--accent2); --accent-rgb: 251,147,68; --gold-glow: rgba(243,144,152,0.15);
  --shadow: 0 1px 2px rgba(0,0,0,.35), 0 2px 10px rgba(0,0,0,.22); --shadow-lg: 0 6px 28px rgba(0,0,0,.5);
  --cyan: #65d8e4;
  --blue: #6db0f4;
}
[data-theme="ember-light"] {
  --bg: #f9f0ed; --bg2: #fffcfa; --bg3: #f1e5e0; --panel: #fffcfa; --border: #dfcfc8; --border2: #b8a59c; --accent: #a24702; --accent-dim: #853900; --accent-bg: #f3e4da; --accent2: #a24702; --accent3: #a24702; --red-dim: #de9996; --red: #b51f1c; --red-bg: #f8e6e4; --green: #296e38; --amber: #8a560c; --text: #312926; --text2: #564e4a; --text3: #6a615d; --text-hi: #1b1411; --gold: #a33146; --gold-dim: #822738; --gold-faint: #f5e6e6; --exh-colour: #8a560c; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 162,71,2; --gold-glow: rgba(163,49,70,0.15);
  --shadow: 0 1px 2px rgba(49,41,38,.07), 0 3px 12px rgba(49,41,38,.06); --shadow-lg: 0 6px 26px rgba(49,41,38,.16);
  --cyan: #00697b;
  --blue: #0e5caf;
}
/* Feywild - twilight plum with spring green */
[data-theme="feywild-dark"] {
  --bg: #110712; --bg2: #1e101f; --bg3: #322033; --panel: #1e101f; --border: #473248; --border2: #6a516b; --accent: #6fdea7; --accent-dim: #50c08b; --accent-bg: #2c3336; --accent2: #6fdea7; --accent3: #6fdea7; --red-dim: #65303d; --red: #f8727b; --red-bg: #41202e; --green: #7dcd89; --amber: #edb161; --text: #ded6de; --text2: #b6aeb6; --text3: #a199a1; --text-hi: #f9f0f9; --gold: #f59ecf; --gold-dim: #bf7aa3; --gold-faint: #3c2438; --exh-colour: #edb161; --on-accent: #160b17;
  --purple: var(--accent2); --accent-rgb: 111,222,167; --gold-glow: rgba(245,158,207,0.15);
  --shadow: 0 1px 2px rgba(0,0,0,.35), 0 2px 10px rgba(0,0,0,.22); --shadow-lg: 0 6px 28px rgba(0,0,0,.5);
  --cyan: #65d8e4;
  --blue: #6db0f4;
}
[data-theme="feywild-light"] {
  --bg: #f7f0f7; --bg2: #fefbfe; --bg3: #efe4ef; --panel: #fefbfe; --border: #dccddc; --border2: #b5a2b5; --accent: #126b47; --accent-dim: #015636; --accent-bg: #dfe8e6; --accent2: #126b47; --accent3: #126b47; --red-dim: #dd989b; --red: #b51e23; --red-bg: #f7e5e8; --green: #296e38; --amber: #8a560c; --text: #302930; --text2: #554d55; --text3: #686069; --text-hi: #1a131a; --gold: #ab3276; --gold-dim: #89285e; --gold-faint: #f5e5ef; --exh-colour: #8a560c; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 18,107,71; --gold-glow: rgba(171,50,118,0.15);
  --shadow: 0 1px 2px rgba(48,41,48,.07), 0 3px 12px rgba(48,41,48,.06); --shadow-lg: 0 6px 26px rgba(48,41,48,.16);
  --cyan: #00697b;
  --blue: #0e5caf;
}
/* Underdark - deep violet-black with fungal glow */
[data-theme="underdark-dark"] {
  --bg: #0d071a; --bg2: #18102a; --bg3: #2a2141; --panel: #18102a; --border: #3d3358; --border2: #5e537e; --accent: #f085da; --accent-dim: #d169bd; --accent-bg: #3d2448; --accent2: #f085da; --accent3: #f085da; --red-dim: #5f2f44; --red: #f7707a; --red-bg: #3c1f37; --green: #7dcd89; --amber: #edb161; --text: #d9d7e2; --text2: #b1afb9; --text3: #9997a0; --text-hi: #f4f2fc; --gold: #60dbd4; --gold-dim: #4ea8aa; --gold-faint: #222c42; --exh-colour: #edb161; --on-accent: #100d1b;
  --purple: var(--accent2); --accent-rgb: 240,133,218; --gold-glow: rgba(96,219,212,0.15);
  --shadow: 0 1px 2px rgba(0,0,0,.35), 0 2px 10px rgba(0,0,0,.22); --shadow-lg: 0 6px 28px rgba(0,0,0,.5);
  --cyan: #65d8e4;
  --blue: #6db0f4;
}
[data-theme="underdark-light"] {
  --bg: #f3f1fb; --bg2: #fcfcfe; --bg3: #e8e5f5; --panel: #fcfcfe; --border: #d3cfe4; --border2: #aaa5be; --accent: #9f268d; --accent-dim: #880278; --accent-bg: #f0e0ef; --accent2: #9f268d; --accent3: #9f268d; --red-dim: #dc989b; --red: #b51e23; --red-bg: #f5e6e8; --green: #296e38; --amber: #8a560c; --text: #2c2a34; --text2: #504e59; --text3: #64616d; --text-hi: #16141e; --gold: #056569; --gold-dim: #045154; --gold-faint: #e1ebee; --exh-colour: #8a560c; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 159,38,141; --gold-glow: rgba(5,101,105,0.15);
  --shadow: 0 1px 2px rgba(44,42,52,.07), 0 3px 12px rgba(44,42,52,.06); --shadow-lg: 0 6px 26px rgba(44,42,52,.16);
  --cyan: #00697b;
  --blue: #0e5caf;
}
/* Celestial - night-sky navy and gold; ivory by day */
[data-theme="celestial-dark"] {
  --bg: #050a19; --bg2: #0d1529; --bg3: #1c273f; --panel: #0d1529; --border: #2d3a56; --border2: #4b5a7c; --accent: #eec96c; --accent-dim: #d1ac4e; --accent-bg: #333434; --accent2: #eec96c; --accent3: #eec96c; --red-dim: #5a3447; --red: #fb7483; --red-bg: #332538; --green: #7dcd89; --amber: #edb161; --text: #d5d9e3; --text2: #adb1ba; --text3: #9a9ea7; --text-hi: #eff4fd; --gold: #86c7ed; --gold-dim: #689abc; --gold-faint: #1e2e44; --exh-colour: #edb161; --on-accent: #090f1c;
  --purple: var(--accent2); --accent-rgb: 238,201,108; --gold-glow: rgba(134,199,237,0.15);
  --shadow: 0 1px 2px rgba(0,0,0,.35), 0 2px 10px rgba(0,0,0,.22); --shadow-lg: 0 6px 28px rgba(0,0,0,.5);
  --cyan: #65d8e4;
  --blue: #6db0f4;
}
[data-theme="celestial-light"] {
  --bg: #f6f2e8; --bg2: #fefcf9; --bg3: #eee7d8; --panel: #fefcf9; --border: #dad2be; --border2: #b3a890; --accent: #7f5d09; --accent-dim: #684a01; --accent-bg: #ede7da; --accent2: #7f5d09; --accent3: #7f5d09; --red-dim: #dd989d; --red: #b51d2c; --red-bg: #f7e6e4; --green: #296e38; --amber: #8a560c; --text: #2f2b21; --text2: #544f45; --text3: #686358; --text-hi: #19160c; --gold: #1e63a1; --gold-dim: #184f81; --gold-faint: #e5ebef; --exh-colour: #8a560c; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 127,93,9; --gold-glow: rgba(30,99,161,0.15);
  --shadow: 0 1px 2px rgba(47,43,33,.07), 0 3px 12px rgba(47,43,33,.06); --shadow-lg: 0 6px 26px rgba(47,43,33,.16);
  --cyan: #00697b;
  --blue: #0e5caf;
}
/* Verdigris - weathered bronze: sea-green greys, copper accent */
[data-theme="verdigris-dark"] {
  --bg: #040e0c; --bg2: #0a1917; --bg3: #192c29; --panel: #0a1917; --border: #2a3f3c; --border2: #47615d; --accent: #ef9e70; --accent-dim: #d18254; --accent-bg: #313026; --accent2: #ef9e70; --accent3: #ef9e70; --red-dim: #563537; --red: #f7707a; --red-bg: #302727; --green: #7dcd89; --amber: #edb161; --text: #d2dbda; --text2: #abb3b2; --text3: #929a99; --text-hi: #edf6f4; --gold: #79d1be; --gold-dim: #5da394; --gold-faint: #1a332e; --exh-colour: #edb161; --on-accent: #041311;
  --purple: var(--accent2); --accent-rgb: 239,158,112; --gold-glow: rgba(121,209,190,0.15);
  --shadow: 0 1px 2px rgba(0,0,0,.35), 0 2px 10px rgba(0,0,0,.22); --shadow-lg: 0 6px 28px rgba(0,0,0,.5);
  --cyan: #65d8e4;
  --blue: #6db0f4;
}
[data-theme="verdigris-light"] {
  --bg: #eaf5f3; --bg2: #f9fdfd; --bg3: #dbece9; --panel: #f9fdfd; --border: #c2d8d4; --border2: #94b0ac; --accent: #96461d; --accent-dim: #803200; --accent-bg: #ece5e0; --accent2: #96461d; --accent3: #96461d; --red-dim: #da999b; --red: #b51e23; --red-bg: #f2e7e7; --green: #296e38; --amber: #8a560c; --text: #232e2c; --text2: #475351; --text3: #5a6664; --text-hi: #0e1817; --gold: #126358; --gold-dim: #0e4f46; --gold-faint: #e0eceb; --exh-colour: #8a560c; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 150,70,29; --gold-glow: rgba(18,99,88,0.15);
  --shadow: 0 1px 2px rgba(35,46,44,.07), 0 3px 12px rgba(35,46,44,.06); --shadow-lg: 0 6px 26px rgba(35,46,44,.16);
  --cyan: #00697b;
  --blue: #0e5caf;
}
/* Storm - graphite cloud and lightning yellow */
[data-theme="storm-dark"] {
  --bg: #070c10; --bg2: #11171d; --bg3: #212831; --panel: #11171d; --border: #333c45; --border2: #525c67; --accent: #f2d855; --accent-dim: #d4bb30; --accent-bg: #373827; --accent2: #f2d855; --accent3: #f2d855; --red-dim: #5d3840; --red: #ff7887; --red-bg: #37272f; --green: #7dcd89; --amber: #edb161; --text: #d6d9de; --text2: #aeb1b6; --text3: #9ea1a5; --text-hi: #f0f4f8; --gold: #75c0f4; --gold-dim: #5c96be; --gold-faint: #1f2f3b; --exh-colour: #edb161; --on-accent: #0a1016;
  --purple: var(--accent2); --accent-rgb: 242,216,85; --gold-glow: rgba(117,192,244,0.15);
  --shadow: 0 1px 2px rgba(0,0,0,.35), 0 2px 10px rgba(0,0,0,.22); --shadow-lg: 0 6px 28px rgba(0,0,0,.5);
  --cyan: #65d8e4;
  --blue: #6db0f4;
}
[data-theme="storm-light"] {
  --bg: #eff3f7; --bg2: #fbfdfe; --bg3: #e3e9ef; --panel: #fbfdfe; --border: #ccd4dc; --border2: #a1aab5; --accent: #725a08; --accent-dim: #5c4802; --accent-bg: #e9e8de; --accent2: #725a08; --accent3: #725a08; --red-dim: #dc98a0; --red: #b51d2c; --red-bg: #f4e7e9; --green: #296e38; --amber: #8a560c; --text: #282c30; --text2: #4c5055; --text3: #5f6468; --text-hi: #13161a; --gold: #0262ab; --gold-dim: #024e89; --gold-faint: #e0ecf5; --exh-colour: #8a560c; --on-accent: #ffffff;
  --purple: var(--accent2); --accent-rgb: 114,90,8; --gold-glow: rgba(2,98,171,0.15);
  --shadow: 0 1px 2px rgba(40,44,48,.07), 0 3px 12px rgba(40,44,48,.06); --shadow-lg: 0 6px 26px rgba(40,44,48,.16);
  --cyan: #00697b;
  --blue: #0e5caf;
}
`;
  document.head.appendChild(st);
  if (typeof THEME_FAMILIES !== 'undefined') THEME_PACK_2.forEach(f => { if (!THEME_FAMILIES.some(x => x.key === f.key)) THEME_FAMILIES.push(f); });
})();
