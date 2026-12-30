// SRD rules probe: builds characters and checks that the sheet's numbers match the SRD rules.
// usage: node tests/srd-probe.js dist/CharacterSheet.html   (needs Playwright; CHROME=/path/to/chrome to pick a browser)
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs=require('fs'), path=require('path');
const FILE='file://'+path.resolve(process.argv[2]);
const CHECKS=require('./srd-checks.js');
(async()=>{
  const b=await chromium.launch(Object.assign({args:['--no-sandbox']}, process.env.CHROME ? {executablePath:process.env.CHROME} : {}));
  const ctx=await b.newContext({viewport:{width:1400,height:900}});
  await ctx.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.fulfill({status:404,body:''}));
  const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const perr=[]; p.on('pageerror',e=>perr.push(e.message));
  await p.goto(FILE); await p.waitForTimeout(2500);
  await p.evaluate(()=>openModal('create-char-modal'));
  await p.fill('#new-char-name','Probe'); await p.evaluate(()=>['new-char-pin','new-char-pin2','new-player-name'].forEach(i=>{document.getElementById(i).value='1234'}));
  await p.click('#create-char-btn'); await p.waitForTimeout(3000);
  await p.evaluate(()=>document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m=>closeModal(m.id)));
  const base=await p.evaluate(()=>JSON.parse(JSON.stringify(currentChar)));
  let pass=0, fail=[], n=0;
  for(const c of CHECKS){
    n++;
    const id='probe_'+n;
    await p.goto(FILE); await p.waitForTimeout(1000);
    const err=await p.evaluate(async([s,base,id])=>{
      const ch=JSON.parse(JSON.stringify(base)); ch.id=id;
      Object.assign(ch,{class:s.cls,subclass:s.sub||'',level:s.lv,race:s.race||'human',background:s.bg||'',abilities:Object.assign({str:10,dex:10,con:10,int:10,wis:10,cha:10},s.ab||{}),
        classes:[{class:s.cls,subclass:s.sub||'',levels:Array.from({length:s.lv},(_,i)=>i+1)}], magicItems:[], feats:[], featSlots:{}, class_choices:s.choices||{}, resources:{}, hp_max:0, hp_method:'average'});
      delete ch.abilityLayers;
      const saves=(SRD_CLASSES[s.cls]||{}).saves||[]; ch._classSaves=saves.slice(); ch.save_profs={}; saves.forEach(k=>ch.save_profs[k]=true);
      Object.assign(ch, s.extra||{});
      for(const it of (s.items||[])){ const r=addMagicItemToCharacter(ch,it.key); if(!r.added) return 'item '+it.key+' '+r.reason; const m=ch.magicItems[ch.magicItems.length-1]; if(it.attune) m.attuned=true; if(it.equip) m.equipped=true; if(it.version!==undefined) m.itemVersion=it.version; }
      await Store.putFile(id+'.json',ch,null); return null;
    },[c.setup,base,id]);
    if(err){ fail.push({id:c.id,why:err,got:{}}); continue; }
    await p.goto(FILE); await p.waitForTimeout(1200);
    await p.evaluate(async id=>{ await previewCharacterSheet(id); },id); await p.waitForTimeout(700);
    const got=await p.evaluate(async(read)=>{
      const T=id=>{const e=document.getElementById(id); return e? (e.tagName==='INPUT'?e.value:e.textContent).trim():null;};
      const num=t=>{const m=String(t||'').match(/[+-]?\d+/); return m?parseInt(m[0],10):null;};
      const O={
        ac:()=>calcAC(), hpMax:()=>calcHPMax('average'), speed:()=>{calcSpeed(); return currentChar.speed;}, speedNote:()=>(T('speed-note')||'')+' '+(T('disp-speed')||'')+' '+JSON.stringify(currentChar.speedOverrides||{})+' '+[...document.querySelectorAll('[id*="speed"]')].map(e=>e.textContent).join(' '),
        init:()=>num(T('disp-init')), save:a=>num(T('save-val-'+a)), skill:k=>num(T('skill-val-'+k)),
        resist:()=>(T('resist-active-summary')||'')+' '+JSON.stringify(currentChar.resistances||currentChar.dmgres||currentChar._dmgres||''),
        bonusSpells:()=>{ try{ return (getSubclassBonusSpells()||[]).map(x=>(x.key||x.name||x).toString().toLowerCase()); }catch(e){ return ['ERR '+e.message]; } },
        attune:()=>{ try{ return getMaxAttunementSlots(); }catch(e){ return 'ERR'; } },
        score:a=>{ try{ return computeAbilities()[a]; }catch(e){ return 'ERR '+e.message; } },
        text:()=>document.body.innerText.replace(/\s+/g,' '),
      };
      const out={};
      for(const [k,expr] of Object.entries(read)){ try{ out[k]=await (new Function('O','return ('+expr+')'))(O); }catch(e){ out[k]='ERR '+e.message; } }
      return out;
    },c.read);
    const res=c.expect(got);
    if(res===true) pass++; else fail.push({id:c.id,why:res,got});
  }
  console.log(`PASS ${pass} / ${CHECKS.length}`);
  fail.forEach(f=>console.log(`FAIL ${f.id}: ${f.why} | got ${JSON.stringify(f.got).slice(0,300)}`));
  if(perr.length) console.log('PAGEERRORS',[...new Set(perr)].slice(0,8));
  process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
