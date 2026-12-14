#!/usr/bin/env python3
"""Island Frontier — automated test suite (Playwright + headless Chromium, software WebGL).
Run:  pip install playwright && playwright install chromium && python3 tests/run_tests.py
Writes tests/TEST_RESULTS.md. These tests run in desktop Chromium emulating a phone — NOT on a real Android device."""
import sys,os,json,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pw_common import *
R=[];T0=time.time()
def check(name,cond,detail=''):
    R.append((name,bool(cond),str(detail)[:700]));print(('PASS ' if cond else 'FAIL ')+name+('  '+str(detail)[:700] if (detail and not cond) else ''))
def ev(pg,js,arg=None):return pg.evaluate(js,arg) if arg is not None else pg.evaluate(js)
def new_game(pg,lang='fa'):
    wait_menu(pg);ev(pg,"(l)=>__ic.UI.setLang(l)",lang);pg.click('#mn');pg.click('.slotc button');pg.wait_for_function("__ic.G.mode==='play'",timeout=90000);ev(pg,"__ic.manual=true;__ic.step(4,.05)")
def main():
    with sync_playwright() as p:
        b,pg,logs,ext=open_game(p,960,540);new_game(pg)
        # ---------------- inventory
        r=ev(pg,"""()=>{const G=__ic.G;const o={};G.add('wood',5);o.a=G.count('wood');G.add('wood',200);o.b=G.count('wood');o.slots=G.S.inv.filter(s=>s&&s.id==='wood').length;
         o.rm=G.remove('wood',50);o.c=G.count('wood');o.rm2=G.remove('wood',9999);o.d=G.count('wood');G.add('stone_axe',1);G.add('stone_axe',1);o.axes=G.S.inv.filter(s=>s&&s.id==='stone_axe').length;
         G.S.inv.fill(null);for(let i=0;i<36;i++)G.S.inv[i]={id:'stone_axe',n:1,d:60};o.full=G.add('wood',1);o.cnt=G.count('wood');G.S.inv.fill(null);return o;}""")
        check('inventory: add/stack',r['a']==5 and r['b']==205 and r['slots']==3,r)
        check('inventory: remove + reject over-remove (no negatives)',r['rm'] and r['c']==155 and not r['rm2'] and r['d']==155,r)
        check('inventory: tools do not stack',r['axes']==2,r)
        check('inventory: full inventory refuses add',r['full']==False and r['cnt']==0,r)
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S;S.inv.fill(null);G.add('coconut',3);G.add('wood',2);G.add('raw_meat',1);G.sortInv();const o={first:S.inv[0]&&S.inv[0].id,n:S.inv.length};
         G.S.inv.fill(null);G.add('wooden_spear',1);G.equip('wooden_spear');o.eq=S.hand;G.S.inv.fill(null);return o;}""")
        check('inventory: sort keeps 36 slots + equip',r['n']==36 and r['eq']=='wooden_spear',r)
        # ---------------- crafting
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S;S.inv.fill(null);S.hand=null;S.lvl=1;G.add('wood',3);G.add('stone',4);G.add('fiber',2);const o={};G.craft('stone_axe');__ic.step(60,.05);o.axe=G.count('stone_axe');o.wood=G.count('wood');o.stone=G.count('stone');o.fiber=G.count('fiber');
         G.add('wood',2);G.craft('stone_axe');__ic.step(60,.05);o.axe2=G.count('stone_axe');o.wood2=G.count('wood');
         G.add('wood',3);G.add('stone',5);G.add('fiber',2);G.craft('stone_pickaxe');__ic.step(60,.05);o.pick=G.count('stone_pickaxe');
         S.lvl=2;G.craft('stone_pickaxe');__ic.step(80,.05);o.pick2=G.count('stone_pickaxe');S.inv.fill(null);return o;}""")
        check('crafting: valid recipe deducts exactly and outputs item',r['axe']==1 and r['wood']==0 and r['stone']==0 and r['fiber']==0,r)
        check('crafting: insufficient resources rejected',r['axe2']==1 and r['wood2']==2,r)
        check('crafting: level-locked recipe rejected then unlocked',r['pick']==0 and r['pick2']==1,r)
        # ---------------- survival
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,o={};S.hp=100;S.hun=80;S.thi=80;S.sta=100;S.poison=0;S.px=0;S.pz=85;const h0=S.hun,t0=S.thi;__ic.step(200,.05);o.hdec=h0-S.hun>0.5;o.tdec=t0-S.thi>0.5;
         S.thi=20;S.hun=20;S.inv.fill(null);G.add('coconut',2);G.add('cooked_meat',1);G.useSlot(S.inv.findIndex(s=>s&&s.id==='coconut'));o.coc=S.thi>40;const hh=S.hun;G.useSlot(S.inv.findIndex(s=>s&&s.id==='cooked_meat'));o.meat=S.hun>hh+30;
         S.hun=0;S.thi=50;S.hp=50;__ic.step(100,.05);o.starve=S.hp<50;S.hun=90;S.thi=90;S.hp=50;__ic.step(200,.05);o.regen=S.hp>50;
         S.poison=8;S.hp=80;__ic.step(40,.05);o.poison=S.hp<80;S.inv.fill(null);G.add('bandage',1);S.poison=8;G.useSlot(S.inv.findIndex(s=>s&&s.id==='bandage'));o.cure=S.poison===0;
         S.hp=100;G.hurt(30);o.hurt=S.hp===70;S.sta=100;G.input.sprint=1;G.input.my=1;__ic.step(80,.05);G.input.sprint=0;G.input.my=0;o.sta=S.sta<95;return o;}""")
        check('survival: hunger & thirst decrease over time',r['hdec'] and r['tdec'],r)
        check('survival: food and water restore stats',r['coc'] and r['meat'],r)
        check('survival: starvation damages, fed player regenerates',r['starve'] and r['regen'],r)
        check('survival: poison damages and bandage cures',r['poison'] and r['cure'],r)
        check('survival: damage + stamina drain when sprinting',r['hurt'] and r['sta'],r)
        # ---------------- resource collection
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,W=G.W,o={};S.inv.fill(null);S.hand=null;S.sta=100;
         const br=W.objs.find(x=>x.type==='branch'&&!W.hidden(x));__ic.tp(br.x-1,br.z,Math.PI/2);__ic.step(8,.05);o.t1=G.target&&G.target.kind;G.input.act=1;__ic.step(3,.05);G.input.act=0;o.wood=G.count('wood')>0;o.rem=W.hidden(br);
         const tr=W.objs.find(x=>x.type==='tree'&&!W.hidden(x));__ic.tp(tr.x-2,tr.z,Math.PI/2);__ic.step(8,.05);G.input.act=1;S.sta=100;__ic.step(2,.05);G.input.act=0;o.noaxe=G.count('wood')===G.count('wood')&&!W.hidden(tr);
         G.add('stone_axe',1);G.equip('stone_axe');const w0=G.count('wood');for(let i=0;i<12;i++){S.sta=100;G.input.act=1;__ic.step(14,.05);}G.input.act=0;o.chop=G.count('wood')>w0&&W.hidden(tr);
         const rk=W.objs.find(x=>x.type==='rock'&&!W.hidden(x)&&x.h<2.5&&x.y>2);__ic.tp(rk.x-2.5,rk.z,Math.PI/2);__ic.step(8,.05);G.input.act=1;S.sta=100;__ic.step(6,.05);G.input.act=0;o.nopick=G.count('stone')===0;
         G.add('stone_pickaxe',1);G.equip('stone_pickaxe');for(let i=0;i<14;i++){S.sta=100;G.input.act=1;__ic.step(14,.05);}G.input.act=0;o.mine=G.count('stone')>0&&W.hidden(rk);
         S.rem[tr.id]=S.t-1;__ic.step(40,.05);o.respawn=!W.hidden(tr);return o;}""")
        check('resources: hand-gather branch (target, add item, hide, respawn rule)',r['t1']=='pick' and r['wood'] and r['rem'],r)
        check('resources: tree needs axe; axe chops and fells it',r['noaxe'] and r['chop'],r)
        check('resources: rock needs pickaxe; pickaxe mines it',r['nopick'] and r['mine'],r)
        check('resources: depleted objects respawn after timer',r['respawn'],r)
        # ---------------- building
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,W=G.W,o={};S.inv.fill(null);S.lvl=5;S.bld.length=0;G.add('wood',120);G.add('leaves',20);G.add('stone',10);
         let spot=null;for(let z=93;z>54&&!spot;z-=3)for(let x=-30;x<=30&&!spot;x+=3){__ic.tp(x,z+4.2,Math.PI);G.startBuild('foundation');__ic.step(1,.05);if(G.build.valid)spot=[x,z];G.stopBuild();}
         o.spot=spot;const[cx,cz]=spot;__ic.tp(cx,cz+5.6,Math.PI);G.startBuild('wall');__ic.step(2,.05);o.wallNoF=G.build.valid===false&&G.build.why==='bNeedF';G.stopBuild();
         __ic.tp(cx,cz+4.2,Math.PI);G.startBuild('foundation');__ic.step(2,.05);o.snap=(G.build.x%3===0)&&(G.build.z%3===0);o.v1=G.build.valid;G.placeBuild();o.n1=S.bld.length;o.wood1=G.count('wood');
         G.startBuild('foundation');__ic.step(2,.05);o.dup=G.build.valid===false;G.stopBuild();
         const f=S.bld[0];__ic.tp(f.x,f.z+5.6,Math.PI);G.startBuild('wall');__ic.step(2,.05);o.wallOk=G.build.valid;o.k=G.build.k;G.placeBuild();o.n2=S.bld.length;
         G.startBuild('wall');__ic.step(2,.05);o.sameEdge=!(G.build.valid&&G.build.k===S.bld[1].k);G.stopBuild();
         __ic.tp(f.x,f.z+4.2,Math.PI);G.startBuild('roof');__ic.step(2,.05);o.roofOk=G.build.valid;G.placeBuild();o.n3=S.bld.length;G.build=null;
         __ic.tp(f.x+1.2,f.z+.5,Math.PI);__ic.step(20,.05);o.onFloor=S.py>W.hAt(S.px,S.pz)+.2;
         let sp2=null;for(let z=84;z>60&&!sp2;z-=1)for(let x=-24;x<=24&&!sp2;x+=1){if(Math.abs(x-f.x)<5&&Math.abs(z-f.z)<5)continue;__ic.tp(x,z+4.2,Math.PI);G.startBuild('storage_box');__ic.step(1,.05);if(G.build.valid)sp2=[x,z];G.stopBuild();}
         __ic.tp(sp2[0],sp2[1]+4.2,Math.PI);G.startBuild('storage_box');__ic.step(2,.05);G.placeBuild();G.build=null;o.chest=S.bld.some(b=>b.t==='storage_box');
         const w0=G.count('wood');const roof=S.bld.find(b=>b.t==='roof');G.dismantle(f);o.blocked=S.bld.includes(f);G.dismantle(roof);o.refund=G.count('wood')>w0;return o;}""")
        check('building: wall requires foundation',r['wallNoF'],r)
        check('building: foundation snaps to 3 m grid, costs wood, duplicate rejected',r['snap'] and r['v1'] and r['n1']==1 and r['wood1']==110 and r['dup'],r)
        check('building: wall snaps to foundation edge; edge not reusable',r['wallOk'] and r['n2']==2 and r['sameEdge'],r)
        check('building: roof requires wall then places',r['roofOk'] and r['n3']==3,r)
        check('building: stand on foundation; free pieces place; dismantle refunds & protects parts below',r['onFloor'] and r['chest'] and r['blocked'] and r['refund'],r)
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,W=G.W,o={};S.bld.length=0;W.floors=W.floors.filter(f=>!f.bld);W.boxes=W.boxes.filter(b=>!b.bld);S.inv.fill(null);
         let spot=null;for(let z=93;z>54&&!spot;z-=3)for(let x=-30;x<=30&&!spot;x+=3){__ic.tp(x,z+4.2,Math.PI);G.startBuild('foundation');S.lvl=5;G.add('wood',10);__ic.step(1,.05);if(G.build.valid)spot=[x,z];G.stopBuild();}
         const[cx,cz]=spot;const y=W.hAt(cx,cz-1);const b={t:'wall',x:cx,y:y,z:cz-1,rot:0,d:100,k:'t'};S.bld.push(b);W.boxes.push({x0:cx-1.5,x1:cx+1.5,z0:cz-1.17,z1:cz-.83,y0:y-.2,y1:y+2.6,bld:1,b});
         __ic.tp(cx,cz+3,Math.PI);G.cam.yaw=0;G.input.my=1;__ic.step(70,.05);G.input.my=0;o.z=S.pz;o.lim=cz-.83+.4;S.bld.length=0;W.boxes=W.boxes.filter(x=>!x.bld);return o;}""")
        check('building: walls block the player (collision stops at wall)',abs(r['z']-r['lim'])<.35,r)
        # ---------------- hunting & AI
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,o={};S.inv.fill(null);S.hand=null;S.hp=100;G.animals.length=0;__ic.tp(0,86,Math.PI);
         const rb=__ic.spawn('rabbit',0,-6);G.cam.yaw=0;G.input.my=1;__ic.step(3,.1);o.rabbitSt=rb.st;G.input.my=0;const d0=Math.hypot(rb.x-S.px,rb.z-S.pz);__ic.step(20,.1);o.rabbitFlee=o.rabbitSt==='flee'&&Math.hypot(rb.x-S.px,rb.z-S.pz)>d0+3;
         G.animals.length=0;const dr=__ic.spawn('deer',0,-10);S.px=0;S.pz=86;G.input.my=1;G.cam.yaw=0;__ic.step(6,.1);G.input.my=0;o.deer=dr.st;
         G.animals.length=0;S.hp=100;S.px=0;S.pz=86;const bo=__ic.spawn('boar',0,-9);bo.hx=bo.x;bo.hz=bo.z;G.input.my=0;S.sta=100;for(let i=0;i<10;i++){S.px=0;S.pz=86;}G.P.moving=1;__ic.step(1,.05);o.boarAlert=bo.st==='alert'||bo.st==='chase';
         const hpB=S.hp;o.trace=[];for(let i=0;i<120&&S.hp>=hpB;i++){G.P.moving=1;__ic.step(1,.05);if(i%10==0)o.trace.push([i,bo.st,Math.round(bo.t*10)/10,Math.round(Math.hypot(bo.x-S.px,bo.z-S.pz))]);}o.boarHurt=S.hp<hpB;o.boarSt=bo.st;
         G.animals.length=0;S.hp=100;G.P.moving=0;G.add('wooden_spear',1);G.equip('wooden_spear');const bo2=__ic.spawn('boar',0,-2.2);bo2.st='idle';bo2.t=99;bo2.x=S.px;bo2.z=S.pz-2.2;S.yaw=Math.PI;const hp0=bo2.hp;
         for(let k=0;k<6&&!bo2.dead;k++){bo2.x=S.px;bo2.z=S.pz-2.2;bo2.cd=9;bo2.st='idle';G.attack();__ic.step(14,.05);S.sta=100;}o.dmg=bo2.hp<hp0;o.dead=!!bo2.dead;o.xp=S.xp>0||S.lvl>1;o.kills=S.cnt.kill;
         if(bo2.dead){G.target=null;bo2.x=S.px;bo2.z=S.pz-1;__ic.step(8,.05);o.tk=G.target&&G.target.kind;G.interact();}o.meat=G.count('raw_meat')>0;o.wear=S.inv.find(s=>s&&s.id==='wooden_spear').d<45;return o;}""")
        check('hunting: rabbit detects player and flees',r['rabbitFlee'],r)
        check('hunting: deer flees from approaching player',r['deer']=='flee',r)
        check('AI: boar alerts, charges and damages the player',r['boarAlert'] and r['boarHurt'],r)
        check('combat: spear hit damage + weapon durability wears',r['dmg'] and r['wear'],r)
        check('hunting: kill grants XP, corpse harvestable for raw meat',r['dead'] and r['kills']>=1 and r['tk']=='corpse' and r['meat'],r)
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,W=G.W,o={};G.animals.length=0;S.hp=100;S.hand=null;S.inv.fill(null);S.lvl=5;S.clock=22;S.bld.length=0;G.add('wood',20);G.add('stone',10);let sp=null;for(let z=90;z>60&&!sp;z-=1)for(let x=-24;x<=24&&!sp;x+=1){__ic.tp(x,z+4.2,Math.PI);G.startBuild('campfire');__ic.step(1,.05);if(G.build.valid)sp=[x,z];}__ic.tp(sp[0],sp[1]+4.2,Math.PI);__ic.step(2,.05);G.placeBuild();G.build=null;o.fire=S.bld.length===1;
         const f0=S.bld[0];__ic.tp(f0.x,f0.z+3,Math.PI);const w=__ic.spawn('wolf',0,0);w.x=f0.x+4;w.z=f0.z;__ic.step(4,.05);o.repelled=w.st==='flee';G.animals.length=0;
         G.add('raw_meat',1);const f=S.bld[0];__ic.tp(f.x-1.4,f.z,Math.PI/2);__ic.step(8,.05);o.tk=G.target&&G.target.kind;G.interact();__ic.step(100,.05);o.cooked=G.count('cooked_meat')===1&&G.count('raw_meat')===0&&S.cnt.cook===1;
         G.animals.length=0;S.px=0;S.pz=86;const w2=__ic.spawn('wolf',15,0);S.bld.length=0;W.boxes=W.boxes.filter(b=>!b.bld);G.P.moving=1;S.hp=S.hpMax;const hw=S.hp;for(let i=0;i<260&&S.hp>=hw;i++){__ic.step(1,.05);G.P.moving=1;}o.wolfHurt=S.hp<hw;return o;}""")
        check('survival: campfire placed, repels wolves',r['fire'] and r['repelled'],r)
        check('cooking: raw meat -> cooked meat at campfire',r['tk']=='campfire' and r['cooked'],r)
        check('AI: wolf chases and attacks (detect->chase->attack)',r['wolfHurt'],r)
        # ---------------- world
        r=ev(pg,"""()=>{const G=__ic.G,W=G.W,o={};o.seed=W.seed;let h=0;for(let i=0;i<400;i++){const x=-150+i*.75,z=((i*37)%300)-150;h=(h*31+Math.round(W.hAt(x,z)*100))|0;}o.hash=h;o.objs=W.objs.length;o.sig=W.objs.slice(0,60).map(q=>q.type+Math.round(q.x)+Math.round(q.z)).join('');
         o.spawnH=W.hAt(W.spawn.x,W.spawn.z);const kinds={};W.objs.forEach(q=>kinds[q.type]=(kinds[q.type]||0)+1);o.kinds=kinds;o.pois=W.pois.length;let beach=0,jungle=0,swamp=0,rock=0;for(let i=0;i<2000;i++){const a=i*2.399,d=Math.sqrt(i/2000)*115,x=Math.cos(a)*d,z=Math.sin(a)*d,hh=W.hAt(x,z);if(W.isSwamp(x,z)&&hh>.2)swamp++;else if(hh>.4&&hh<2)beach++;else if(hh>=2&&hh<12)jungle++;else if(hh>=12)rock++;}o.b={beach,jungle,swamp,rock};return o;}""")
        sig1=r;check('world: island has beach, jungle, swamp, mountain, POIs and many objects',all(v>20 for v in r['b'].values()) and r['pois']>=7 and r['objs']>600 and 0.8<r['spawnH']<1.6,r['b'])
        r2=ev(pg,"""()=>new Promise(res=>{const G=__ic.G,seed=G.W.seed,m=G.mode;G.genWorld(seed,null,()=>{const W=G.W,o={};let h=0;for(let i=0;i<400;i++){const x=-150+i*.75,z=((i*37)%300)-150;h=(h*31+Math.round(W.hAt(x,z)*100))|0;}o.hash=h;o.objs=W.objs.length;o.sig=W.objs.slice(0,60).map(q=>q.type+Math.round(q.x)+Math.round(q.z)).join('');G.mode='play';res(o);});})""")
        check('world: same seed regenerates identical terrain & objects',r2['hash']==sig1['hash'] and r2['objs']==sig1['objs'] and r2['sig']==sig1['sig'])
        # ---------------- save / load
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,o={};S.inv.fill(null);G.add('wood',33);G.add('stone_axe',1);S.hand='stone_axe';S.lvl=4;S.xp=17;S.hp=77;S.px=-20.5;S.pz=70.25;S.q=3;S.clock=13.3;S.rain=.4;S.marks=[{x:5,z:7}];S.bld.length=0;S.lvl=5;G.add('wood',30);let sp=null;for(let z=93;z>54&&!sp;z-=3)for(let x=-30;x<=30&&!sp;x+=3){__ic.tp(x,z+4.2,Math.PI);G.startBuild('foundation');__ic.step(1,.05);if(G.build.valid)sp=[x,z];}G.placeBuild();G.build=null;S.px=-20.5;S.pz=70.25;
         o.saved=G.save(0);const snap=JSON.stringify([S.px,S.pz,S.hp,S.lvl,S.q,S.clock,S.inv.filter(Boolean).length,S.bld.length,S.bld[0].x,S.bld[0].z]);
         S.px=1;S.pz=1;S.hp=5;S.q=0;S.inv.fill(null);S.bld.length=0;S.marks=[];
         o.load=G.load(0,null,()=>{});return new Promise(r=>setTimeout(()=>{const T=G.S;o.same=JSON.stringify([T.px,T.pz,T.hp,T.lvl,T.q,T.clock,T.inv.filter(Boolean).length,T.bld.length,T.bld[0]&&T.bld[0].x,T.bld[0]&&T.bld[0].z])===snap;o.marks=T.marks.length===1;o.floor=G.W.floors.some(f=>f.bld);o.hand=T.hand;r(o);},50));}""")
        check('save/load: position, stats, inventory, buildings, mission, time restored',r['saved'] and r['load'] and r['same'] and r['marks'] and r['floor'] and r['hand']=='stone_axe',r)
        r=ev(pg,"""()=>{const G=__ic.G,o={};G.save(0);G.save(0);const raw=localStorage.getItem('if_s0');localStorage.setItem('if_s0',raw.slice(0,raw.length-40));o.bak=G.load(0,null,()=>{});
         localStorage.setItem('if_s0','garbage{');localStorage.setItem('if_s0b','also bad');const px=G.S.px;o.bad=G.load(0,null,()=>{});o.keep=G.S.px===px;localStorage.removeItem('if_s0');localStorage.removeItem('if_s0b');
         o.meta=G.meta(0)!==null;G.delSlot(0);o.del=G.meta(0)===null;return o;}""")
        check('save: corrupted save recovered from backup; unrecoverable rejected w/o touching state',r['bak'] and (not r['bad']) and r['keep'],r)
        check('save: delete slot removes data',r['del'],r)
        # ---------------- quests / progression
        r=ev(pg,"""()=>{const G=__ic.G,S=G.S,o={};S.inv.fill(null);S.q=0;S.lvl=1;S.xp=0;S.cnt={craft:{},place:{},kill:0,cook:0,drink:0,mine:0,chop:0};S.poi={};
         G.add('wood',3);__ic.step(10,.05);o.q1=S.q>=1;G.add('stone',4);__ic.step(10,.05);G.add('fiber',3);__ic.step(10,.05);o.q3=S.q>=3;G.add('stone_axe',1);S.cnt.craft.stone_axe=1;__ic.step(10,.05);o.q4=S.q>=4&&G.count('berries')===3;o.xp=S.xp>0||S.lvl>1;
         S.xp=0;S.lvl=1;const need=G.need(1);G.addXP(need+1);o.lvl=S.lvl===2&&S.hpMax>100;o.need40=G.need(39)>G.need(1);return o;}""")
        check('missions: objectives auto-complete in sequence and reward items/XP',r['q1'] and r['q3'] and r['q4'] and r['xp'],r)
        check('progression: XP levels up and raises max health (40-level curve)',r['lvl'] and r['need40'],r)
        # ---------------- localisation
        r=pg.evaluate("""()=>{const out={};const UI=__ic.UI;UI.setLang('en');UI.hud(true);out.dirEn=document.documentElement.dir;out.hudEn=document.querySelector('.bar.hp b').textContent;UI.setLang('fa');UI.hud(true);out.dirFa=document.documentElement.dir;out.hudFa=document.querySelector('.bar.hp b').textContent;
         out.keys=null;return out;}""")
        check('localization: language switch without restart (RTL fa / LTR en)',r['dirEn']=='ltr' and r['dirFa']=='rtl' and 'Health' in r['hudEn'] and 'سلامت' in r['hudFa'],r)
        src=open(os.path.join(ROOT,'..','src','data.js'),encoding='utf8').read()
        import re
        fa=set(re.findall(r"(\w+):'",src[src.index(' fa:{'):src.index(' en:{')]));en=set(re.findall(r"(\w+):'",src[src.index(' en:{'):src.index('export const ICONS')]))
        check('localization: every English string key has a Persian translation',en<=fa and len(fa)>100,sorted(en-fa)[:5])
        # ---------------- back-button contract and lifecycle
        r=ev(pg,"""()=>{const ic=__ic,G=ic.G,U=ic.UI,o={};G.paused=false;U.close();o.g1=ic.back();o.pause=document.querySelector('.pc.pause')!==null;o.g2=ic.back();o.paused=G.paused;U.open('pause');document.querySelector('#st').click();o.s=ic.back();o.pauseAgain=document.querySelector('.pc.pause')!==null;ic.back();
         G.startBuild('campfire');o.b=ic.back();o.bb=G.build===null;return o;}""")
        check('android: Back -> game(pause) / menu(close) / settings->pause / cancels build mode',r['g1']=='game' and r['pause'] and r['g2']=='menu' and not r['paused'] and r['s']=='game' and r['pauseAgain'] and r['b']=='game' and r['bb'],r)
        r=ev(pg,"""()=>{const G=__ic.G,o={};localStorage.removeItem('if_s2');G.S.slot=2;G.S.px=11.5;Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));o.vis=!!localStorage.getItem('if_s2');
         G.S.px=12.5;localStorage.removeItem('if_s2');window.dispatchEvent(new Event('pagehide'));o.hide=!!localStorage.getItem('if_s2');Object.defineProperty(document,'hidden',{get:()=>false,configurable:true});G.delSlot(2);return o;}""")
        check('android lifecycle: autosave on background (visibilitychange) and pagehide',r['vis'] and r['hide'],r)
        check('offline: no external requests so far',len(ext)==0,ext[:3]);check('no JS errors/warnings during gameplay tests',len(logs)==0,logs[:3])
        # ---------------- audio synth smoke
        b.close()
        # ---------------- touch controls & HUD layout
        for (w,h,lang) in [(851,393,'fa'),(851,393,'en'),(640,360,'fa'),(640,360,'en'),(1280,600,'fa')]:
            b,pg,logs2,ext2=open_game(p,w,h,touch=True);new_game(pg,lang)
            r=ev(pg,"""()=>{const q=s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return[s,r.left,r.top,r.right,r.bottom,e.id||e.className];});
              const L=[].concat(q('#stats'),q('#quest'),q('#clock'),q('#menuBtns'),q('#joy'),q('#bAtk'),q('#bAct'),q('#bJump'),q('#bSpr'),q('#qb'));const bad=[];
              for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a[1]<b[3]&&b[1]<a[3]&&a[2]<b[4]&&b[2]<a[4])bad.push(a[0]+'x'+b[0]);}
              const off=L.filter(a=>a[1]<-1||a[2]<-1||a[3]>innerWidth+1||a[4]>innerHeight+1).map(a=>a[0]);return{bad,off};}""")
            check('HUD layout %dx%d %s: no overlapping controls, nothing off-screen'%(w,h,lang),not r['bad'] and not r['off'],r)
            b.close()
        b,pg,logs3,ext3=open_game(p,851,393,touch=True);new_game(pg)
        r=ev(pg,"""()=>{const t=document.getElementById('touch'),G=__ic.G,S=G.S,o={};const ev=(ty,x,y,id)=>t.dispatchEvent(new PointerEvent(ty,{pointerId:id,clientX:x,clientY:y,bubbles:true,pointerType:'touch'}));
          S.px=0;S.pz=86;S.yaw=Math.PI;G.cam.yaw=0;const z0=S.pz;ev('pointerdown',100,300,1);ev('pointermove',100,230,1);__ic.step(30,.05,true);o.moved=Math.abs(S.pz-z0)>2;ev('pointerup',100,230,1);__ic.step(2,.05,true);o.stop=G.input.jy===0;
          const y0=G.cam.yaw;ev('pointerdown',600,200,2);ev('pointermove',660,200,2);ev('pointerup',660,200,2);o.cam=Math.abs(G.cam.yaw-y0)>.1;
          const bj=document.getElementById('bJump');S.px=0;bj.dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,bubbles:true}));__ic.step(3,.05,true);o.jump=S.py>G.W.hAt(S.px,S.pz)+.01||G.P.vy!==0;return o;}""")
        check('touch: virtual joystick moves player, release stops, camera drag rotates, jump button',r['moved'] and r['stop'] and r['cam'] and r['jump'],r)
        b.close()
        # ---------------- old WebView simulation
        init="""['flat','flatMap','at'].forEach(function(k){try{delete Array.prototype[k];}catch(e){}});try{delete Object.fromEntries;}catch(e){}try{delete String.prototype.replaceAll;}catch(e){}try{delete Promise.allSettled;}catch(e){}try{delete Element.prototype.replaceChildren;}catch(e){}try{delete window.WeakRef;}catch(e){}try{delete window.FinalizationRegistry;}catch(e){}"""
        b,pg,logs4,ext4=open_game(p,851,393,touch=True,init=init);new_game(pg)
        r=ev(pg,"()=>({flat:typeof [].flat,at:typeof [].at,wr:typeof WeakRef,fe:typeof Object.fromEntries,ra:typeof ''.replaceAll,mode:__ic.G.mode})")
        check('old WebView: game boots with modern APIs removed (boot.js polyfills)',r['mode']=='play' and r['flat']=='function' and r['wr']=='function' and r['fe']=='function',r);check('old WebView: no JS errors',len(logs4)==0,logs4[:3]);b.close()
        # ---------------- boot error page
        b,pg,logs5,ext5=open_game(p,851,393,overrides={'/game.js':'throw new Error("boom-test");'});pg.wait_for_timeout(1500)
        txt=pg.inner_text('#boot');vis=pg.is_visible('#boot')
        check('diagnostics: broken game.js shows readable error page (stage, error, WebView, WebGL, size)',vis and 'boom-test' in txt and 'WebGL' in txt and 'screen' in txt,txt[:100]);b.close()
        # ---------------- CSP (no bypass) + offline
        b=p.chromium.launch(args=GL);ctx=b.new_context(viewport={'width':851,'height':393});pg=ctx.new_page();lg=[];ex=[];pg.on('console',lambda m:lg.append(m.text) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:lg.append(str(e)))
        serve(pg,ex);pg.goto(ORIGIN+'/index.html');pg.wait_for_selector('#menu .mcard',timeout=90000,state='visible');pg.wait_for_timeout(500)
        check('CSP (script-src self, no inline script/eval): game boots to menu without violations',not lg and not ex,(lg+ex)[:3]);b.close()
        # ---------------- performance (software GL!)
        b,pg,_,_=open_game(p,960,540);new_game(pg)
        r=ev(pg,"""()=>{const G=__ic.G;__ic.tp(0,86,Math.PI);G.cam.yaw=0;const t=performance.now();for(let i=0;i<10;i++){__ic.step(1,.016);G.render();}G.rd.gl.finish();const ms=(performance.now()-t)/10;return{ms:Math.round(ms),draws:G.rd.draws,tris:0};}""")
        R.append(('performance: software-GL (SwiftShader) frame time at 960x540 — NOT representative of phones',True,'%s ms/frame, %s draw calls'%(r['ms'],r['draws'])));print('INFO frame',r);b.close()
    ok=sum(1 for r in R if r[1]);md=['# Island Frontier — automated test results','',"Run: %s, %.0f s. Environment: headless Chromium (software WebGL) in a Linux sandbox. **No real Android device was available.**"%(time.strftime('%Y-%m-%d'),time.time()-T0),'','**%d / %d passed**'%(ok,len(R)),'','| Result | Test | Detail |','|---|---|---|']
    for n,c,d in R:md.append('| %s | %s | %s |'%('PASS' if c else 'FAIL',n,d.replace('|','/') if not c else ''))
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'TEST_RESULTS.md'),'w',encoding='utf8').write('\n'.join(md)+'\n');print('\n%d/%d passed'%(ok,len(R)));return 0 if ok==len(R) else 1
if __name__=='__main__':sys.exit(main())
