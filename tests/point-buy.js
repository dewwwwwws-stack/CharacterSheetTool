const H=require('./h');(async()=>{const b=await H.launch();let bad=0;const T=(n,ok,x)=>{console.log(ok?'ok  ':'FAIL',n,ok?'':JSON.stringify(x));if(!ok)bad++};
for(const [nm,vp] of [['desk',{width:1300,height:900}],['phone',{width:390,height:844}]]){const E=[],p=await H.open(b,{viewport:vp},E),w=ms=>p.waitForTimeout(ms);
await p.click('#home [data-a=new]');await p.fill('#new-char-name','Ash');await p.click('#create-char-btn');await w(2500);
await p.evaluate(()=>{document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m=>m.classList.add('hidden'));openASIModal();switchASIMode('pointbuy')});await w(300);
const set=(i,v)=>p.evaluate(([i,v])=>{const s=document.querySelectorAll('#asi-assign-grid select')[i];const o=[...s.options].some(o=>o.value==v);if(o){s.value=v;s.dispatchEvent(new Event('change'))}return o},[i,v]);
T(nm+' 15 15 15 allowed',(await set(0,15))&&(await set(1,15))&&(await set(2,15)));T(nm+' then nothing left',!(await set(3,9)));
T(nm+' says 0 left',/left: 0\./.test(await p.textContent('#asi-mode-desc')),await p.textContent('#asi-mode-desc'));
T(nm+' nothing off the edge',await p.evaluate(()=>[...document.querySelectorAll('.asi-assign-row')].every(r=>r.getBoundingClientRect().right<=innerWidth&&r.scrollWidth<=r.clientWidth+1)));await p.screenshot({path:'/tmp/pb_'+nm+'.png'});await p.evaluate(()=>applyASI());await w(300);
T(nm+' applied',await p.evaluate(()=>JSON.stringify(ABILITIES.map(a=>currentChar.abilityLayers.base[a])))==='[15,15,15,8,8,8]',await p.evaluate(()=>[document.getElementById('asi-error').textContent,currentChar.abilityLayers.base]));
T(nm+' no errors',!E.length,E.slice(0,4));await p.context().close()}
await b.close();process.exit(bad?1:0)})()
