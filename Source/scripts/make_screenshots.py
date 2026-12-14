#!/usr/bin/env python3
"""Captures real in-game frames (headless Chromium, software WebGL) at 1600x900 into ../../Screenshots/{fa,en}/.
These are renders of the actual game, NOT photos from a phone."""
import sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tests'))
from pw_common import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','Screenshots')
FIND="""const find=(type,x0,x1,z0,z1,st)=>{const G=__ic.G;for(let z=z0;z>z1;z-=(st||1))for(let x=x0;x<=x1;x+=(st||1)){__ic.tp(x,z+4.2,Math.PI);G.startBuild(type);__ic.step(1,.05);if(G.build.valid){G.stopBuild();return[x,z];}}G.stopBuild();return null;};"""
SC={}
def sc(name):
    def d(f):SC[name]=f;return f
    return d
def J(pg,js,a=None):return pg.evaluate(js,a) if a is not None else pg.evaluate(js)
def cam(pg,x,z,yaw,pitch=.3,clock=9,rain=0,ci=2,off=0):
    J(pg,"(a)=>{const ic=__ic,G=ic.G;G.cfg.cam=a[7];ic.tp(a[0],a[1],a[2]);G.cam.yaw=a[2]+Math.PI+a[8];G.cam.pitch=a[3];G.S.clock=a[4];G.S.rain=a[5];G.S.rainTarget=a[5];ic.step(2,.016);ic.render();}",[x,z,yaw,pitch,clock,rain,0,ci,off])
def fin(pg):J(pg,"__ic.render()")
FREE="""const free=(cx,cz,rmin,rmax,clear,pa)=>{const W=__ic.G.W;let best=null,bs=1e9;for(let r=rmin;r<=rmax;r+=1.5)for(let a=0;a<6.28;a+=.2){const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,h=W.hAt(x,z);if(h<1.2||W.slope(x,z)>.45)continue;let ok=true;for(const c of W.nearCircles(x,z,[])){if(!W.hidden(c.o)&&Math.hypot(x-c.x,z-c.z)<c.r+clear){ok=false;break;}}if(!ok)continue;const d=Math.abs(((a-pa+9.42)%6.283)-3.14);if(d<bs){bs=d;best=[x,z];}}return best;};"""
def setq(pg,q):J(pg,"(q)=>{const S=__ic.G.S;S.q=q;S.poi={};}",q)
def look(pg,x,z,yaw,pitch,clock,rain=0,ci=2,off=0):cam(pg,x,z,yaw,pitch,clock,rain,ci,off)
@sc('01_beach_morning')
def _(pg):
    setq(pg,0);J(pg,"()=>{const G=__ic.G,S=G.S,W=G.W;G.animals.length=0;S.inv.fill(null);S.hp=100;S.hun=90;S.thi=85;let z=100;while(W.hAt(-9,z)<1.3)z-=1;__ic.tp(-9,z-1,-0.55);G.cfg.cam=2;G.cam.yaw=S.yaw+Math.PI+.25;G.cam.pitch=.24;S.clock=7.6;S.rain=0;S.rainTarget=0;__ic.step(3,.02);__ic.render();}")
@sc('02_chop_palm')
def _(pg):
    setq(pg,4);J(pg,"()=>{const G=__ic.G,W=G.W,S=G.S;G.animals.length=0;S.inv.fill(null);G.add('stone_axe',1);G.add('wood',6);G.add('fiber',3);G.add('coconut',2);G.equip('stone_axe');G.pin('stone_axe');G.pin('coconut');S.lvl=3;S.xp=40;S.hp=88;S.hun=71;S.thi=63;const p=W.objs.filter(o=>o.type==='palm'&&Math.hypot(o.x,o.z-80)<26).sort((a,b)=>Math.hypot(a.x,a.z-76)-Math.hypot(b.x,b.z-76))[0];__ic.tp(p.x-2,p.z+.5,Math.PI/2);G.cam.yaw=Math.PI/2+Math.PI-.6;G.cam.pitch=.2;G.cfg.cam=1;S.clock=10.5;S.rain=0;S.rainTarget=0;__ic.step(8,.05);G.P.att={t:.17,dur:.44,hit:true,cb:()=>0};__ic.render();}")
@sc('03_hunting')
def _(pg):
    setq(pg,8);J(pg,"()=>{const G=__ic.G,S=G.S;S.inv.fill(null);G.add('wooden_spear',1);G.add('stone_axe',1);G.add('raw_meat',3);G.add('wood',14);G.add('stone',8);G.equip('wooden_spear');G.pin('wooden_spear');G.pin('stone_axe');G.animals.length=0;S.lvl=4;S.hp=76;S.hun=60;S.thi=70;}")
    sp=J(pg,"()=>{"+FREE+"return free(-8,62,6,26,4.5,-1.57);}");print('hunt',sp)
    J(pg,"(sp)=>{const G=__ic.G,S=G.S;__ic.tp(sp[0],sp[1],Math.PI-0.12);S.clock=16.3;S.rain=0;S.rainTarget=0;G.cfg.cam=1;G.cam.yaw=S.yaw+Math.PI+.35;G.cam.pitch=.22;const b=__ic.spawn('boar',1.5,-7);b.st='chase';b.sp=6.5;b.yaw=Math.PI;[[-7,-10],[-10,-7],[-5,-14]].forEach(d=>{const a=__ic.spawn('deer',d[0],d[1]);a.st='flee';a.t=5;a.sp=8;a.yaw=-1.3;});G.camO={e:[S.px+3.4,S.py+2.6,S.pz+4.2],t:[S.px-1.5,S.py+1.1,S.pz-6]};__ic.step(1,.01);b.sp=6.5;__ic.render();}",sp)
@sc('04_base_building')
def _(pg):
    setq(pg,10);J(pg,"()=>{const G=__ic.G,S=G.S;S.inv.fill(null);S.lvl=6;S.bld.length=0;G.add('wood',90);G.add('leaves',24);G.add('fiber',10);G.add('stone',10);G.animals.length=0;S.hp=100;S.hun=82;S.thi=74;}")
    r=J(pg,"()=>{"+FIND+"""const spot=find('foundation',-26,26,86,56,3);const[cx,cz]=spot;const G=__ic.G,S=G.S;const place=(t,px,pz,yaw)=>{__ic.tp(px,pz,yaw);G.startBuild(t);__ic.step(2,.05);if(!G.build.valid){const w=G.build.why;G.stopBuild();return w;}G.placeBuild();G.build=null;return 'ok';};
     const out=[];for(const[dx,dz]of[[0,0],[3,0]])out.push(place('foundation',cx+dx,cz+dz+4.2,Math.PI));
     for(const[ex,ez,t]of[[cx,cz+1.5,'door_wall'],[cx,cz-1.5,'wall'],[cx-1.5,cz,'wall'],[cx+3,cz-1.5,'wall']])out.push(place(t,ex,ez+4.2,Math.PI));
     out.push(place('roof',cx,cz+4.2,Math.PI));return{spot,out};}""")
    spot=r['spot'];print('build',r)
    J(pg,"(s)=>{const G=__ic.G,S=G.S;__ic.tp(s[0]+4.5,s[1]+5.7,Math.PI);G.cam.yaw=S.yaw+Math.PI+.75;G.cam.pitch=.3;G.cfg.cam=1;S.clock=11.2;S.rain=0;S.rainTarget=0;G.startBuild('wall');__ic.step(3,.05);__ic.render();}",spot)
@sc('05_night_campfire')
def _(pg):
    setq(pg,9);J(pg,"()=>{const G=__ic.G,S=G.S;S.inv.fill(null);S.lvl=5;S.bld.length=0;G.add('wood',30);G.add('stone',10);G.add('raw_meat',2);G.add('torch',1);G.add('cooked_meat',2);G.pin('torch');G.pin('cooked_meat');G.animals.length=0;S.hp=92;S.hun=48;S.thi=55;}")
    r=J(pg,"()=>{"+FIND+"""const sp=find('campfire',-20,20,86,64,1);__ic.tp(sp[0],sp[1]+4.2,Math.PI);const G=__ic.G;G.startBuild('campfire');__ic.step(2,.05);G.placeBuild();G.build=null;return sp;}""")
    J(pg,"(s)=>{const G=__ic.G,S=G.S,f=S.bld[0];S.clock=21.6;S.rain=0;S.rainTarget=0;__ic.tp(f.x+2.6,f.z+2.2,-2.3);G.equip('torch');G.cam.yaw=S.yaw+Math.PI+1.0;G.cam.pitch=.26;G.cfg.cam=1;const w=__ic.spawn('wolf',0,0);w.x=f.x-9;w.z=f.z-6;w.st='wander';w.hx=w.x;w.hz=w.z;w.tx=w.x;w.tz=w.z;w.yaw=.9;__ic.step(3,.02);__ic.render();}",r)
@sc('06_inventory')
def _(pg):
    setq(pg,13);J(pg,"()=>{const G=__ic.G,S=G.S;S.inv.fill(null);S.bld.length=0;G.animals.length=0;S.lvl=5;S.xp=60;[['wood',42],['stone',17],['fiber',12],['leaves',9],['coconut',5],['berries',6],['herb',2],['raw_meat',2],['cooked_meat',3],['hide',2],['bandage',2],['radio_part',1],['mushroom',3]].forEach(a=>G.add(a[0],a[1],true));G.add('stone_axe',1);G.add('wooden_spear',1);G.add('stone_pickaxe',1);G.add('torch',1);G.equip('stone_axe');S.inv.find(q=>q&&q.id==='stone_axe').d=33;S.hp=84;S.hun=64;S.thi=58;}")
    look(pg,-9,88,-0.55,.24,9.5,0,2,.25);J(pg,"()=>{__ic.UI._sel=0;__ic.UI.open('inv');}")
@sc('07_crafting')
def _(pg):
    setq(pg,3);J(pg,"()=>{const G=__ic.G,S=G.S;S.inv.fill(null);S.lvl=3;S.bld.length=0;['wood','stone','fiber','leaves'].forEach((k,i)=>G.add(k,[14,6,5,8][i],true));S.hp=90;S.hun=72;S.thi=66;}")
    look(pg,-9,88,-0.55,.24,9.5,0,2,.25);J(pg,"()=>{__ic.UI._rs='stone_axe';__ic.UI.open('craft','tools');}")
@sc('08_map')
def _(pg):
    setq(pg,12);J(pg,"()=>{const G=__ic.G,S=G.S;G.animals.length=0;const pts=[[0,85],[-10,70],[-20,55],[-30,40],[-45,30],[-60,24],[-66,22],[-55,5],[-40,-10],[-30,-30],[-33,-48],[-15,-35],[5,-20],[16,-14],[30,-28],[34,-30],[40,-10],[30,10],[15,30],[-14,38],[-10,60],[0,85]];for(const p of pts){__ic.tp(p[0],p[1],0);for(let i=0;i<4;i++){__ic.step(6,.5);}}S.marks=[{x:-33,z:-48},{x:16,z:-14}];S.hp=95;S.hun=70;S.thi=60;}")
    look(pg,-9,88,-0.55,.24,13,0,1,.25);J(pg,"()=>{__ic.UI.open('map');}")
@sc('09_ancient_ruins')
def _(pg):
    setq(pg,13);J(pg,"()=>{const G=__ic.G,S=G.S;G.animals.length=0;S.inv.fill(null);S.lvl=7;G.add('stone_pickaxe',1);G.add('wooden_spear',1);G.add('radio_part',2);G.add('bandage',2);G.equip('wooden_spear');G.pin('wooden_spear');G.pin('bandage');S.hp=90;S.hun=70;S.thi=66;}")
    sp=J(pg,"()=>{"+FREE+"return free(-66,22,12,20,3.5,0.2);}");print('ruins',sp)
    J(pg,"(sp)=>{const G=__ic.G,S=G.S;const yaw=Math.atan2(-66-sp[0],22-sp[1]),W=G.W;__ic.tp(sp[0],sp[1],yaw);S.clock=17.0;S.rain=0;S.rainTarget=0;const fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),ex=sp[0]-fx*5.2+rx*2.2,ez=sp[1]-fz*5.2+rz*2.2;G.camO={e:[ex,W.hAt(ex,ez)+3.0,ez],t:[-66+1,W.hAt(-66,22)+3.6,22]};__ic.step(3,.02);__ic.render();}",sp)
@sc('10_rain_jungle')
def _(pg):
    setq(pg,4);J(pg,"()=>{const G=__ic.G,S=G.S;G.animals.length=0;S.inv.fill(null);G.add('stone_axe',1);G.equip('stone_axe');G.add('coconut',3);G.pin('coconut');S.lvl=3;S.hp=95;S.hun=66;S.thi=84;}")
    sp=J(pg,"()=>{"+FREE+"return free(15,-10,3,48,3.3,0.3)||free(0,60,3,30,3.3,0.3);}");print('rain',sp)
    J(pg,"(sp)=>{const G=__ic.G,S=G.S;__ic.tp(sp[0],sp[1],0.6);G.cam.yaw=S.yaw+Math.PI+.5;G.cam.pitch=.25;G.cfg.cam=1;S.clock=14.5;S.rain=1;S.rainTarget=1;S.rainT=999;__ic.step(60,.05);__ic.render();}",sp)
@sc('11_mountain_peak')
def _(pg):
    setq(pg,15);J(pg,"()=>{const G=__ic.G,S=G.S;G.animals.length=0;S.inv.fill(null);G.add('radio',1);G.equip('radio');S.lvl=9;S.hp=100;S.hun=75;S.thi=60;}")
    sp=J(pg,"()=>{"+FREE.replace('h<1.2','h<20')+"const pk=__ic.G.W.peak;return free(pk.x,pk.z,3,12,2.2,1.6);}");print('peak',sp)
    J(pg,"(sp)=>{const G=__ic.G,S=G.S;const yaw=2.2;__ic.tp(sp[0],sp[1],yaw);G.cam.yaw=yaw+Math.PI+.5;G.cam.pitch=.16;G.cfg.cam=1;S.clock=17.2;S.rain=0;S.rainTarget=0;__ic.step(8,.05);__ic.render();}",sp)
def main():
    only=set(sys.argv[1:])
    with sync_playwright() as p:
        for lang in ['fa','en']:
            os.makedirs(os.path.join(OUT,lang),exist_ok=True)
            b,pg,logs,ext=open_game(p,1600,900,init='window.__ic={seed:20240607};')
            wait_menu(pg);J(pg,"(l)=>__ic.UI.setLang(l)",lang);pg.wait_for_timeout(500)
            if not only or 'menu' in only:
                J(pg,"()=>{__ic.G.S.clock=9.6;}");pg.wait_for_timeout(1500);pg.screenshot(path=os.path.join(OUT,lang,'00_main_menu.png'),timeout=180000)
            pg.click('#mn');pg.click('.slotc button');pg.wait_for_function("__ic.G.mode==='play'",timeout=90000);J(pg,"__ic.manual=true;__ic.step(4,.05)")
            for name,fn in SC.items():
                if only and name not in only and 'menu' not in only:continue
                print('scene',name,flush=True);J(pg,"()=>{__ic.UI.close();__ic.G.stopBuild();__ic.G.paused=false;__ic.G.camO=null;}");fn(pg);J(pg,"()=>{document.getElementById('toasts').innerHTML='';document.getElementById('floats').innerHTML='';}");pg.wait_for_timeout(250);pg.screenshot(path=os.path.join(OUT,lang,name+'.png'),timeout=180000)
            print(lang,logs[:3],ext);b.close()
    from PIL import Image
    for lang in ['fa','en']:
        d=os.path.join(OUT,lang)
        for f in sorted(os.listdir(d)):
            if f.endswith('.png'):
                im=Image.open(os.path.join(d,f)).convert('RGB');assert im.size==(1600,900);im.save(os.path.join(d,f[:-4]+'.jpg'),quality=92,optimize=True);os.remove(os.path.join(d,f))
if __name__=='__main__':main()
