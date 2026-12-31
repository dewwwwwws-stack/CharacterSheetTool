// ═══════════════════════════════════════════════════════════════════════
// PARTY VIEW LOOK
// Party Overview drawn with the Quick Play card style: each party is a card
// with a header band (party colour on the left edge), coin tiles, and a
// card per character with its own header band (name + HP).
// ═══════════════════════════════════════════════════════════════════════
(function () {
  const st = document.createElement('style');
  st.textContent = `
#party-overview-body{display:flex;flex-direction:column;gap:16px}
.po-group{--po-col:var(--accent)}
.po-group > .po-gh{cursor:default;border-left-color:var(--po-col)!important}
.po-gname{display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--po-col)}
.po-dot{width:10px;height:10px;border-radius:50%;background:var(--po-col);flex-shrink:0;display:inline-block}
.po-money{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 12px}
.po-coins{display:flex;gap:6px;flex-wrap:wrap}
.po-coin{min-width:64px;padding:6px 10px}
.po-coin-l{font-family:var(--font-label);font-size:max(10px,var(--fmin,0px));letter-spacing:calc(.1em*var(--track,1));text-transform:var(--caps,uppercase)}
.po-coin-v{font-family:var(--font-title);font-size:16px;font-weight:700;color:var(--text);margin-top:1px}
.po-totals{display:flex;gap:16px;font-family:var(--font-ui);font-size:max(12px,var(--fmin,0px));color:var(--text3)}
.po-totals strong{color:var(--text2)}
.po-totals span:last-child strong{color:var(--coin-gold)}
.party-overview-grid{gap:12px}
.po-card{cursor:pointer;position:relative;display:flex;flex-direction:column;min-width:0;transition:border-color .15s}
.po-card:hover{border-color:var(--accent)}
.po-card.po-down{opacity:.7}
.po-card.po-dead{opacity:.5;filter:grayscale(60%)}
.po-ch{margin-bottom:10px}
.po-name{font-family:var(--font-title);font-size:17px;font-weight:700;letter-spacing:0;text-transform:none;color:var(--text);min-width:0;overflow:hidden;text-overflow:ellipsis}
.po-flag{font-family:var(--font-ui);font-size:max(11px,var(--fmin,0px));color:var(--text3);font-weight:600;text-transform:var(--caps,uppercase);letter-spacing:calc(.05em*var(--track,1))}
.po-flag-down{color:var(--red)}
.po-hp{font-family:var(--font-title);font-size:17px;font-weight:700;white-space:nowrap;letter-spacing:0;display:flex;align-items:baseline;gap:2px}
.po-hp > span:first-child{color:var(--text3);font-weight:400;font-size:max(13px,var(--fmin,0px))}
.po-skull{margin-left:8px;font-size:max(15px,var(--fmin,0px));cursor:pointer;color:var(--text2)}
.po-top{display:flex;gap:12px;align-items:center}
.po-token{width:84px;height:84px;border-radius:50%;border:3px solid var(--accent);box-shadow:0 0 0 2px var(--bg2),0 0 0 3px var(--border);background:var(--bg3) center/cover no-repeat;flex-shrink:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.po-token span{font-size:32px;color:var(--text3)}
.po-cls{font-family:var(--font-ui);font-size:max(13px,var(--fmin,0px));color:var(--text2)}
.po-bar{height:8px;border-radius:4px;background:var(--bg3);margin-top:8px;overflow:hidden}
.po-bar > div{height:100%}
.po-conds{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
.po-inv{margin-top:10px;border-top:1px solid var(--border);padding-top:4px}
.po-details{margin-top:4px}
.po-sum{cursor:pointer;font-family:var(--font-label);font-size:max(11px,var(--fmin,0px));letter-spacing:calc(.08em*var(--track,1));text-transform:var(--caps,uppercase);color:var(--text2);display:flex;align-items:center;gap:6px;user-select:none;padding:6px 0;list-style:none}
.po-sum::-webkit-details-marker{display:none}
.po-sum .po-arrow{font-size:max(9px,var(--fmin,0px));color:var(--accent)}
.po-details > div{padding-left:15px!important}
@container sheet (max-width:600px){ .po-gh{flex-wrap:wrap} .po-gname{white-space:normal} .po-money{flex-direction:column;align-items:stretch} .po-coins{display:grid;grid-template-columns:repeat(4,1fr)} .po-coin{min-width:0} .po-totals{justify-content:flex-end} }`;
  document.head.appendChild(st);
})();
