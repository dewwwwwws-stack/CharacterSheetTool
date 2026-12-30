"""SRD creatures for the Library, Wild Shape, Polymorph and summons.
Reads 5e-bits/5e-database (SRD 5.2, plus the SRD 5.1 creatures 5.2 no longer has) and writes src/data/data-srd-creatures.b64."""
import json,sys,zlib,base64,re
src,out=sys.argv[1],sys.argv[2]
AB=['strength','dexterity','constitution','intelligence','wisdom','charisma'];SV=dict(str='strength',dex='dexterity',con='constitution',int='intelligence',wis='wisdom',cha='charisma')
FAM={'bat','cat','frog','hawk','lizard','octopus','owl','rat','raven','spider','weasel','crab','scorpion','venomous snake','poisonous snake','sea horse','quipper','fish'}
def cr(v): return {0.125:'1/8',0.25:'1/4',0.5:'1/2'}.get(v,str(int(v)))
def words(L): return ', '.join(x if isinstance(x,str) else x.get('name','') for x in (L or [])).lower()
def use(a):
    u=a.get('usage') or {};t=u.get('type','')
    if t=='recharge on roll': m=u.get('min_value',6); return ' (Recharge %s)'%(f'{m}\u20136' if m<6 else '6')
    if t=='recharge after rest': return ' (Recharges after a Rest)'
    if t=='per day': return f" ({u.get('times')}/Day"+(f", or {u['times_in_lair']}/Day in Lair" if u.get('times_in_lair') else '')+')'
    return ''
def acts(L): return [dict(name=re.sub(r'\s+',' ',a['name'])+('' if '(' in a['name'] else use(a)),desc=a.get('desc','').strip()) for a in (L or [])]
def conv(m,tag,label):
    a=m['armor_class'][0] if m['armor_class'] else {'value':10};s=[m[x] for x in AB];md=lambda v:(v-10)//2
    pb=m.get('proficiency_bonus') or max(2,2+int((m['challenge_rating']-1)//4));saves=[];sk=[]
    for p in m.get('proficiencies') or []:
        i=p['proficiency']['index']
        if i.startswith('saving-throw-'): saves.append({SV[i[13:]]:p['value']})
        elif i.startswith('skill-'): sk.append({i[6:].replace('-',' '):p['value']})
    sp=m['speed'];spt=', '.join([sp['walk'] if 'walk' in sp else '0 ft.']+[f'{k} {v}' for k,v in sp.items() if k not in('walk','hover')])+(' (hover)' if sp.get('hover') else '')
    se=m['senses'];set_=', '.join([f"{k.replace('_',' ')} {v}" for k,v in se.items() if k!='passive_perception']+[f"passive Perception {se.get('passive_perception',10+md(s[4]))}"])
    typ=re.sub(r'^swarm.*','swarm of tiny beasts',m['type'].lower())
    sb=dict(name=m['name'],source=[label],size=m['size'],type=typ,subtype=m.get('subtype','') or '',alignment=m['alignment'],ac=a['value'],ac_class='natural armor' if a.get('type')=='natural' else ', '.join(x['name'].lower() for x in a.get('armor',[])),hp=m['hit_points'],hit_dice=re.sub(r'\s*([+-])\s*',r' \1 ',m.get('hit_points_roll') or m['hit_dice']),
      speed=spt,stats=s,saves=saves,skillsaves=sk,damage_vulnerabilities=words(m['damage_vulnerabilities']),damage_resistances=words(m['damage_resistances']),damage_immunities=words(m['damage_immunities']),condition_immunities=words(m['condition_immunities']),
      senses=set_,languages=m['languages'],cr=cr(m['challenge_rating']),traits=acts(m.get('special_abilities')),actions=acts(m.get('actions')),bonus_actions=acts(m.get('bonus_actions')),reactions=acts(m.get('reactions')),legendary_actions=acts(m.get('legendary_actions')))
    if tag=='srd52': sb['initiative_text']='%+d (%d)'%(md(s[1]),10+md(s[1]))
    sb={k:v for k,v in sb.items() if v not in ('',[],None)}
    e=dict(k=re.sub(r'[^a-z0-9]','',m['name'].lower())+'|'+tag,n=m['name'],s=label,a=label,cr=sb['cr'],t=typ.split(' of ')[0] if typ.startswith('swarm') else typ,sz=m['size'],al=m['alignment'],sb=sb)
    if typ=='beast' and m['name'].lower() in FAM: e['fam']=1
    return e
A=[conv(m,'srd52','SRD 5.2') for m in json.load(open(src+'/src/2024/en/5e-SRD-Monsters.json'))]
have={e['n'].lower() for e in A}
# 5.2 renamed some of these: the same creature under its old name is left out
REN={'poisonous snake','giant poisonous snake','quipper','swarm of quippers','sea horse','giant sea horse','shrieker','orc','cult fanatic','thug','commoner','acolyte'}
B=[conv(m,'srd51','SRD 5.1') for m in json.load(open(src+'/src/2014/en/5e-SRD-Monsters.json')) if m['name'].lower() not in have and m['name'].lower() not in {'quipper','swarm of quippers','sea horse','giant sea horse'}]
L=A+B;raw=json.dumps(L,ensure_ascii=False,separators=(',',':')).encode();c=zlib.compressobj(9,zlib.DEFLATED,-15);z=c.compress(raw)+c.flush()
open(out,'w').write(base64.b64encode(z).decode());print(len(A),'+',len(B),'creatures',len(raw),'->',len(z),[e['n'] for e in B])
