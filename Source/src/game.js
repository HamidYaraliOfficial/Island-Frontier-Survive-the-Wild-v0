// game.js — game state, player, survival, animals, crafting, building, quests, save/load, rendering
import {M,Renderer,clamp,lerp,sstep,mix3,rng,hash2} from './engine.js';
import {worldSteps} from './world.js';
import {ITEMS,RECIPES,QUESTS,BUILDS,POI_NAMES} from './data.js';
import {A} from './audio.js';
const PI=Math.PI,ID=M.id(),angDiff=(a,b)=>{let d=(a-b)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return d;};
const QUAL=[{res:.55,view:75,decor:42,sh:26,dens:.45},{res:.78,view:110,decor:68,sh:48,dens:.75},{res:1,view:155,decor:98,sh:70,dens:1}];
const ANIMALS={
 rabbit:{hp:8,walk:1.4,run:7,sight:9,flee:24,r:.4,loot:{raw_meat:[1,1],hide:[1,1]},xp:8},
 deer:{hp:30,walk:1.7,run:9.5,sight:18,flee:30,r:.7,loot:{raw_meat:[2,3],hide:[1,2]},xp:15},
 boar:{hp:45,walk:1.7,run:7.4,sight:11,flee:20,r:.7,dmg:12,reach:1.9,cd:1.4,aggro:1,loot:{raw_meat:[2,4],hide:[1,2]},xp:30},
 wolf:{hp:32,walk:2.3,run:7.6,sight:22,flee:20,r:.6,dmg:9,reach:1.8,cd:1,aggro:1,loot:{raw_meat:[1,2],hide:[1,2]},xp:35}};
const CFG0={lang:'fa',mv:.8,mu:.45,sf:.8,am:.6,q:1,cam:1,sens:1};
export const G={S:null,W:null,rd:null,cv:null,mode:'boot',paused:false,virgin:false,tt:0,ev:{},animals:[],fx:[],clouds:[],build:null,target:null,bTarget:null,
 input:{mx:0,my:0,sprint:0,jump:0,act:0,atk:0},cam:{yaw:0,pitch:.42},P:{vy:0,gr:true,ph:0,att:null,moving:0,inv:0,craft:null,actCd:0,stepT:0,hurtT:0,regenT:0,tq:0,discT:0,saveT:0,wolfT:0},
 on(e,f){(this.ev[e]=this.ev[e]||[]).push(f);},emit(e,a,b){(this.ev[e]||[]).forEach(f=>f(a,b));},QUAL,ANIMALS};
const loadCfg=()=>{try{return Object.assign({},CFG0,JSON.parse(localStorage.getItem('if_cfg')||'{}'));}catch(e){return Object.assign({},CFG0);}};
G.saveCfg=()=>{try{localStorage.setItem('if_cfg',JSON.stringify(G.cfg));}catch(e){}};
G.toast=(k,a,b)=>G.emit('toast',k,a,b);
const need=l=>Math.round(30+22*l+1.2*l*l);G.need=need;

function newState(seed,slot){return{v:1,seed,slot:slot||0,t:0,clock:7.4,day:1,play:0,px:0,py:0,pz:0,yaw:PI,hp:100,hpMax:100,hun:92,thi:88,sta:100,xp:0,lvl:1,poison:0,
 inv:new Array(36).fill(null),hand:null,qb:[null,null,null,null,null],rem:{},bld:[],q:0,cnt:{craft:{},place:{},kill:0,cook:0,drink:0,mine:0,chop:0},poi:{},signal:0,
 disc:new Array(4097).join('0'),marks:[],rain:0,rainT:300,done:0,lang:G.cfg.lang};}

// ---------------- world loading ----------------
G.resize=function(){const q=QUAL[G.cfg.q],dpr=Math.min(window.devicePixelRatio||1,2)*q.res,w=Math.max(2,Math.floor(innerWidth*dpr)),h=Math.max(2,Math.floor(innerHeight*dpr));if(G.cv.width!==w||G.cv.height!==h){G.cv.width=w;G.cv.height=h;}};
G.genWorld=function(seed,prog,done){G.mode='loading';const o=worldSteps(seed,G.rd,{dens:QUAL[G.cfg.q].dens}),n=o.steps.length;let i=0;
 const next=()=>{if(i>=n){const W=G.W=o.W;W.hidden=ob=>{const r=G.S&&G.S.rem[ob.id];return r!==undefined&&r>G.S.t;};
  const r=rng(seed+5);G.clouds=[];for(let k=0;k<16;k++){const a=r()*6.283,d=80+r()*320;G.clouds.push({x:Math.cos(a)*d,z:Math.sin(a)*d,y:75+r()*30,s:2.4+r()*2.4,m:W.meshes.cloud[k%6],v:.8+r()});}done();return;}
  if(prog)prog(i/n);setTimeout(()=>{o.steps[i++]();next();},16);};next();};
G.boot=function(cv,prog,done){G.cv=cv;G.cfg=loadCfg();A.v={m:G.cfg.mv,mu:G.cfg.mu,sf:G.cfg.sf,am:G.cfg.am};G.rd=new Renderer(cv);G.resize();
 G.genWorld((window.__ic&&window.__ic.seed)||((Date.now()%900000)+1),prog,()=>{G.virgin=true;G.S=newState(G.W.seed);G.S.clock=9.6;G.mode='menu';done();});};
G.applyCfg=function(){A.v={m:G.cfg.mv,mu:G.cfg.mu,sf:G.cfg.sf,am:G.cfg.am};A.apply();G.saveCfg();G.resize();};

function startState(S){const W=G.W;G.S=S;G.dv=new Uint8Array(4096);for(let i=0;i<4096;i++)G.dv[i]=S.disc.charCodeAt(i)===49?1:0;
 W.floors=W.floors.filter(f=>!f.bld);W.boxes=W.boxes.filter(b=>!b.bld);S.bld.forEach(bldInit);
 G.cam.yaw=S.yaw+PI;G.cam.pitch=.42;G.animals=[];spawnAnimals();G.fx=[];G.build=null;G.target=null;G.P.att=null;G.P.craft=null;G.P.vy=0;G.P.gr=true;G.P.wolfT=0;
 G.mode='play';G.paused=false;G.emit('state');G.emit('inv');}
G.newGame=function(slot,prog,done){const go=()=>{const S=newState(G.W.seed,slot);const sp=G.W.spawn;S.px=sp.x;S.pz=sp.z;S.py=G.W.hAt(sp.x,sp.z);S.yaw=sp.yaw;G.virgin=false;startState(S);if(done)done();};
 if(G.virgin)go();else G.genWorld((Date.now()%900000)+1+((Math.random()*1e5)|0),prog,go);};
const sum=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16);};
const readSlot=k=>{try{const p=JSON.parse(localStorage.getItem(k));if(p&&p.c===sum(p.d)){const d=JSON.parse(p.d);if(d&&d.v===1&&Array.isArray(d.inv)&&typeof d.seed==='number')return d;}}catch(e){}return null;};
G.save=function(slot){const S=G.S;if(G.mode!=='play'&&G.mode!=='dead')return false;slot=slot===undefined?S.slot:slot;S.slot=slot;S.disc=Array.prototype.join.call(G.dv,'');
 const data=JSON.stringify(S),pack=JSON.stringify({c:sum(data),d:data});
 try{if(readSlot('if_s'+slot))localStorage.setItem('if_s'+slot+'b',localStorage.getItem('if_s'+slot));localStorage.setItem('if_s'+slot,pack);
  localStorage.setItem('if_m'+slot,JSON.stringify({lvl:S.lvl,play:Math.floor(S.play),day:S.day,ts:Date.now(),q:S.q}));return true;}catch(e){return false;}};
G.meta=slot=>{try{return JSON.parse(localStorage.getItem('if_m'+slot));}catch(e){return null;}};
G.delSlot=slot=>{['if_s'+slot,'if_s'+slot+'b','if_m'+slot].forEach(k=>localStorage.removeItem(k));};
G.load=function(slot,prog,done){let s=readSlot('if_s'+slot),bak=false;if(!s){s=readSlot('if_s'+slot+'b');bak=!!s;}if(!s){G.toast('loadBad');return false;}
 const go=()=>{s.slot=slot;startState(s);if(bak)G.toast('loadFail');if(done)done();};if(s.seed===G.W.seed)go();else G.genWorld(s.seed,prog,go);return true;};
G.lastSlot=()=>{let b=-1,t=0;for(let i=0;i<3;i++){const m=G.meta(i);if(m&&m.ts>t&&(readSlot('if_s'+i)||readSlot('if_s'+i+'b'))){t=m.ts;b=i;}}return b;};

// ---------------- inventory ----------------
const inv=()=>G.S.inv;
G.count=id=>{let n=0;for(const s of inv())if(s&&s.id===id)n+=s.n;return n;};
G.add=function(id,n,quiet){const it=ITEMS[id],I=inv();let left=n;
 if(it.stack>1)for(const s of I){if(s&&s.id===id&&s.n<it.stack){const k=Math.min(it.stack-s.n,left);s.n+=k;left-=k;if(!left)break;}}
 while(left>0){const i=I.indexOf(null);if(i<0)break;const k=Math.min(it.stack,left);I[i]={id,n:k};if(it.tool)I[i].d=it.tool.dur;left-=k;}
 if(left<n){G.emit('inv');if(!quiet)G.emit('float',{txt:'+'+(n-left)+' '+it.n[G.S.lang],good:1});}
 if(left>0)G.toast('invFull');return left===0;};
G.remove=function(id,n){if(G.count(id)<n)return false;const I=inv();for(let i=I.length-1;i>=0&&n>0;i--){const s=I[i];if(s&&s.id===id){const k=Math.min(s.n,n);s.n-=k;n-=k;if(s.n<=0)I[i]=null;}}G.emit('inv');return true;};
const afford=c=>{for(const k in c)if(G.count(k)<c[k])return false;return true;};G.afford=afford;
const pay=c=>{for(const k in c)G.remove(k,c[k]);};
G.sortInv=function(){const I=inv().filter(Boolean).sort((a,b)=>(ITEMS[a.id].cat>ITEMS[b.id].cat?1:-1)||(a.id>b.id?1:-1));while(I.length<36)I.push(null);G.S.inv=I;G.emit('inv');};
const toolDef=()=>{const S=G.S;if(S.hand&&G.count(S.hand)&&ITEMS[S.hand]&&ITEMS[S.hand].tool)return ITEMS[S.hand].tool;return{type:'hand',dmg:3,reach:1.7,power:.5};};
G.toolDef=toolDef;
function wear(n){const S=G.S;if(!S.hand)return;const s=S.inv.find(x=>x&&x.id===S.hand);if(!s)return;if(s.id==='radio')return;s.d-=n;if(s.d<=0){S.inv[S.inv.indexOf(s)]=null;S.hand=null;G.toast('toolBroke');A.sfx('hurt');}G.emit('inv');}
G.equip=function(id){const S=G.S;S.hand=S.hand===id?null:id;G.emit('inv');A.sfx('ui');};
G.pin=function(id){const S=G.S;if(S.qb.indexOf(id)>=0)return;let i=S.qb.indexOf(null);if(i<0)i=0;S.qb[i]=id;G.emit('inv');};
G.useSlot=function(i){const S=G.S,s=S.inv[i];if(!s)return;const it=ITEMS[s.id];
 if(it.use){const u=it.use;S.hun=Math.min(100,S.hun+(u.hun||0));S.thi=Math.min(100,S.thi+(u.thi||0));if(u.hp)S.hp=clamp(S.hp+u.hp,1,S.hpMax);
  if(u.cure&&S.poison>0){S.poison=0;G.toast('cured');}if(u.pois&&Math.random()<u.pois){S.poison=9;G.toast('poisoned');}
  A.sfx(it.cat==='med'?'pick':'eat');G.remove(s.id,1);G.emit('float',{txt:it.n[S.lang],good:1});}
 else if(it.tool)G.equip(s.id);};
G.qbUse=function(i){const S=G.S,id=S.qb[i];if(!id)return;const k=S.inv.findIndex(s=>s&&s.id===id);if(k<0){S.qb[i]=null;G.emit('inv');return;}G.useSlot(k);};
G.drop=function(i){const S=G.S;S.inv[i]=null;G.emit('inv');};
G.boxMove=function(b,from,i){const S=G.S,src=from==='inv'?S.inv:b.inv,dst=from==='inv'?b.inv:S.inv,s=src[i];if(!s)return;const it=ITEMS[s.id];
 if(from==='inv'){let left=s.n;for(const d of dst)if(d&&d.id===s.id&&d.n<it.stack&&it.stack>1){const k=Math.min(it.stack-d.n,left);d.n+=k;left-=k;}
  while(left>0){const j=dst.indexOf(null);if(j<0)break;const k=Math.min(it.stack,left);dst[j]={id:s.id,n:k,d:s.d};left-=k;}
  if(left<=0)src[i]=null;else s.n=left;}
 else{const n=s.n;src[i]=null;const ok=G.add(s.id,n,true);if(!ok)src[i]=s;}
 G.emit('inv');A.sfx('ui');};
G.addXP=function(n){const S=G.S;S.xp+=n;while(S.lvl<40&&S.xp>=need(S.lvl)){S.xp-=need(S.lvl);S.lvl++;S.hpMax+=3;S.hp=Math.min(S.hpMax,S.hp+25);G.toast('lvlUp',S.lvl);A.sfx('level');}G.emit('inv');};

// ---------------- crafting & building ----------------
G.canCraft=r=>G.S.lvl>=r.lvl&&afford(r.cost);
G.craft=function(id){const r=RECIPES.find(x=>x.id===id),S=G.S;if(!r)return;if(S.lvl<r.lvl)return;if(r.build){if(!afford(r.cost)){G.toast('noRes');return;}G.startBuild(id);return;}
 if(G.P.craft)return;if(!afford(r.cost)){G.toast('noRes');return;}pay(r.cost);G.P.craft={id,t:0,T:r.time};A.sfx('ui');};
function finishCraft(r){const S=G.S;G.add(r.out,1);if(ITEMS[r.out].tool)G.pin(r.out);S.cnt.craft[r.out]=(S.cnt.craft[r.out]||0)+1;G.addXP(5);G.toast('crafted',ITEMS[r.out].n[S.lang]);A.sfx('craft');}
const foundAt=(x,z)=>G.S.bld.find(f=>f.t==='foundation'&&Math.abs(f.x-x)<.1&&Math.abs(f.z-z)<.1);
function bldInit(b){const W=G.W;b.mat=M.trs(b.x,b.y,b.z,(b.rot%4)*PI/2,1,1,1);const al=b.rot%2===0,add=(x0,x1,z0,z1,y0,y1)=>{const bx={x0,x1,z0,z1,y0,y1,bld:1,b};W.addBox(bx);};
 if(b.t==='foundation')W.floors.push({x0:b.x-1.5,x1:b.x+1.5,z0:b.z-1.5,z1:b.z+1.5,y:b.y+.25,bld:1,b});
 else if(b.t==='wall')al?add(b.x-1.5,b.x+1.5,b.z-.17,b.z+.17,b.y,b.y+2.6):add(b.x-.17,b.x+.17,b.z-1.5,b.z+1.5,b.y,b.y+2.6);
 else if(b.t==='door_wall'){if(al){add(b.x-1.5,b.x-.6,b.z-.17,b.z+.17,b.y,b.y+2.6);add(b.x+.6,b.x+1.5,b.z-.17,b.z+.17,b.y,b.y+2.6);}else{add(b.x-.17,b.x+.17,b.z-1.5,b.z-.6,b.y,b.y+2.6);add(b.x-.17,b.x+.17,b.z+.6,b.z+1.5,b.y,b.y+2.6);}}
 else if(b.t==='storage_box')al?add(b.x-.6,b.x+.6,b.z-.4,b.z+.4,b.y,b.y+.9):add(b.x-.4,b.x+.4,b.z-.6,b.z+.6,b.y,b.y+.9);
 else if(b.t==='water_collector')add(b.x-.5,b.x+.5,b.z-.5,b.z+.5,b.y,b.y+1.3);}
function unbld(b){const W=G.W;W.boxes=W.boxes.filter(x=>x.b!==b);W.floors=W.floors.filter(x=>x.b!==b);}
function fits(x,z,r,y){const W=G.W,S=G.S;for(const c of W.nearCircles(x,z,[])){if(c.o&&W.hidden(c.o))continue;if(Math.hypot(x-c.x,z-c.z)<r+c.r)return false;}
 for(const b of W.boxes){if(y!==undefined&&(y>b.y1||y<b.y0-.4))continue;const cx=clamp(x,b.x0,b.x1),cz=clamp(z,b.z0,b.z1);if(Math.hypot(x-cx,z-cz)<r)return false;}
 for(const o of S.bld){if(o.t==='foundation'||o.t==='wall'||o.t==='door_wall'||o.t==='roof')continue;if(Math.hypot(x-o.x,z-o.z)<r+BUILDS[o.t].r*.8)return false;}return true;}
G.startBuild=function(id){G.build={id,rot:0,valid:false,why:'bOK',x:0,y:0,z:0,rotY:0,k:''};G.emit('build',id);};
G.stopBuild=function(){G.build=null;G.emit('build',null);};
G.rotBuild=function(){if(G.build){G.build.rot=(G.build.rot+1)%4;A.sfx('ui');}};
function ghost(){const b=G.build,S=G.S,W=G.W;if(!b)return;const id=b.id,rec=RECIPES.find(r=>r.id===id),ax=S.px+Math.sin(S.yaw)*4.2,az=S.pz+Math.cos(S.yaw)*4.2;let ok=true,why='bOK';
 if(id==='foundation'){const cx=Math.round(ax/3)*3,cz=Math.round(az/3)*3;let mx=-99,mn=99;for(const d of[[0,0],[1.4,1.4],[-1.4,1.4],[1.4,-1.4],[-1.4,-1.4]]){const h=W.hAt(cx+d[0],cz+d[1]);mx=Math.max(mx,h);mn=Math.min(mn,h);}
  let y=mx+.3;const nb=S.bld.find(f=>f.t==='foundation'&&Math.abs(f.x-cx)<=3.1&&Math.abs(f.z-cz)<=3.1);if(nb)y=nb.y;b.x=cx;b.z=cz;b.y=y;b.rotY=0;
  if(foundAt(cx,cz)){ok=false;why='bTaken';}else if(mn<.1){ok=false;why='bWater';}else if(mx-mn>1.8||Math.abs(y-(mx+.3))>1.3){ok=false;why='bSlope';}else if(!fits(cx,cz,2.0))ok=false,why='bBlock';}
 else if(id==='wall'||id==='door_wall'){let best=null,bd=3.4;for(const f of S.bld){if(f.t!=='foundation')continue;for(const e of[[f.x,f.z-1.5,0],[f.x,f.z+1.5,0],[f.x-1.5,f.z,1],[f.x+1.5,f.z,1]]){const d=Math.hypot(e[0]-ax,e[1]-az);if(d<bd){bd=d;best={x:e[0],z:e[1],rot:e[2],y:f.y+.25};}}}
  if(!best){b.x=ax;b.z=az;b.y=W.hAt(ax,az);b.rotY=0;ok=false;why='bNeedF';}else{b.x=best.x;b.z=best.z;b.y=best.y;b.rot=best.rot;b.rotY=best.rot*PI/2;b.k=best.x.toFixed(1)+'_'+best.z.toFixed(1);if(S.bld.some(o=>(o.t==='wall'||o.t==='door_wall')&&o.k===b.k)){ok=false;why='bTaken';}}}
 else if(id==='roof'){let best=null,bd=3.2;for(const f of S.bld){if(f.t!=='foundation')continue;const d=Math.hypot(f.x-ax,f.z-az);if(d<bd){bd=d;best=f;}}
  if(!best){b.x=ax;b.z=az;b.y=W.hAt(ax,az)+2.6;b.rotY=b.rot*PI/2;ok=false;why='bNeedF';}else{b.x=best.x;b.z=best.z;b.y=best.y+2.85;b.rotY=(b.rot%2)*PI/2;
   if(!S.bld.some(o=>(o.t==='wall'||o.t==='door_wall')&&Math.abs(o.x-best.x)<=1.6&&Math.abs(o.z-best.z)<=1.6)){ok=false;why='bNeedW';}else if(S.bld.some(o=>o.t==='roof'&&Math.abs(o.x-best.x)<.1&&Math.abs(o.z-best.z)<.1)){ok=false;why='bTaken';}}}
 else{const x=Math.round(ax*2)/2,z=Math.round(az*2)/2,y=W.groundH(x,z),onF=y>W.hAt(x,z)+.2;b.x=x;b.z=z;b.y=y;b.rotY=b.rot*PI/2;
  if(!onF&&y<.35){ok=false;why='bWater';}else if(!onF&&W.slope(x,z)>.5){ok=false;why='bSlope';}else if(!fits(x,z,BUILDS[id].r,y))ok=false,why='bBlock';}
 if(ok&&!afford(rec.cost)){ok=false;why='bNoRes';}b.valid=ok;b.why=why;}
G.placeBuild=function(){const b=G.build,S=G.S;if(!b||!b.valid)return;const rec=RECIPES.find(r=>r.id===b.id);if(!afford(rec.cost)){G.toast('noRes');return;}pay(rec.cost);
 const o={t:b.id,x:b.x,y:b.y,z:b.z,rot:b.id==='wall'||b.id==='door_wall'?b.rot:b.rot,d:100,k:b.k};if(b.id==='storage_box')o.inv=new Array(12).fill(null);if(b.id==='water_collector')o.w=0;
 S.bld.push(o);bldInit(o);S.cnt.place[b.id]=(S.cnt.place[b.id]||0)+1;G.addXP(4);A.sfx('build');G.toast('placed',BUILDS[b.id].n[S.lang]);G.emit('bld');if(!afford(rec.cost))G.stopBuild();};
G.dismantle=function(b){const S=G.S;if(b.t==='foundation'&&S.bld.some(o=>o!==b&&Math.abs(o.x-b.x)<=1.6&&Math.abs(o.z-b.z)<=1.6&&o.t!=='foundation')){G.toast('bOnF');return;}
 unbld(b);S.bld.splice(S.bld.indexOf(b),1);const rec=RECIPES.find(r=>r.id===b.t);for(const k in rec.cost)G.add(k,Math.floor(rec.cost[k]/2),true);if(b.inv)b.inv.forEach(s=>s&&G.add(s.id,s.n,true));G.toast('dismantled');A.sfx('build');G.emit('bld');};

// ---------------- animals ----------------
function mkA(type,x,z,id){const T=ANIMALS[type];return{id,type,x,z,y:G.W.hAt(x,z),yaw:Math.random()*6.28,hp:T.hp,st:'idle',t:1+Math.random()*3,ph:Math.random()*6,tx:x,tz:z,hx:x,hz:z,cd:0,fl:0,dead:0,dt:0,sp:0,gone:0};}
function spawnAnimals(){const W=G.W,r=rng(W.seed*7+11),L=G.animals;let id=1;
 const tp=(type,n,fn,grp)=>{let c=0;for(let t=0;t<5000&&c<n;t++){const a=r()*6.283,d=Math.sqrt(r())*112,x=Math.cos(a)*d,z=Math.sin(a)*d,h=W.hAt(x,z);if(!fn(x,z,h)||Math.hypot(x-W.spawn.x,z-W.spawn.z)<30||!W.collide||W.isSwamp(x,z)&&type==='rabbit')continue;
   for(let g=0;g<(grp||1);g++){const gx=x+(r()-.5)*5,gz=z+(r()-.5)*5;if(W.hAt(gx,gz)>.8)L.push(mkA(type,gx,gz,id++));}c++;}};
 tp('rabbit',16,(x,z,h)=>h>1.4&&h<6);tp('deer',3,(x,z,h)=>h>3&&h<9,3);tp('boar',7,(x,z,h)=>h>1&&h<9&&Math.hypot(x-W.spawn.x,z-W.spawn.z)>45);G.nextId=id;}
function moveA(a,tx,tz,sp,dt){const W=G.W,dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);if(d<.05)return;const k=sp*dt/d;let nx=a.x+dx*k,nz=a.z+dz*k;
 if(W.hAt(nx,nz)<.2||W.slope(nx,nz)>.9){a.t=Math.min(a.t,.2);a.yaw+=1.2;return;}const c=W.collide(nx,a.y,nz,ANIMALS[a.type].r);nx=c[0];nz=c[1];
 a.yaw+=angDiff(Math.atan2(dx,dz),a.yaw)*clamp(10*dt,0,1);a.x=nx;a.z=nz;a.y=lerp(a.y,W.groundH(nx,nz),clamp(12*dt,0,1));a.sp=sp;a.ph+=sp*dt*1.1;}
function aiA(a,dt){const S=G.S,T=ANIMALS[a.type],px=S.px,pz=S.pz,dx=px-a.x,dz=pz-a.z,d=Math.hypot(dx,dz),P=G.P;a.cd-=dt;a.fl-=dt;a.sp=0;
 if(a.dead){a.dt+=dt;if(a.dt>240)a.gone=1;return;}
 const near=G.W.hAt(a.x,a.z)>-9;if(!near)return;const fire=fireNear(a.x,a.z,8)||(S.hand==='torch'&&d<6.5);
 const sees=d<T.sight*(P.moving>.3?(S.sprint?1.3:1):.55);
 if(a.type==='wolf'&&fire&&a.st!=='flee'){a.st='flee';a.t=3;}
 switch(a.st){
  case'idle':a.t-=dt;if(!T.aggro&&sees){a.st='flee';a.t=4;herdAlarm(a);}else if(T.aggro&&d<T.sight&&!fire&&(a.type==='wolf'||P.moving>.3||d<7)){a.st='alert';a.t=a.type==='wolf'?.2:.7;A.sfx(a.type==='wolf'?'wolf':'boar');}
   else if(a.t<=0){const ang=Math.random()*6.28,r=3+Math.random()*7;a.tx=a.hx+Math.cos(ang)*r;a.tz=a.hz+Math.sin(ang)*r;a.st='wander';a.t=5+Math.random()*4;}break;
  case'wander':a.t-=dt;moveA(a,a.tx,a.tz,T.walk,dt);if(!T.aggro&&sees){a.st='flee';a.t=4;herdAlarm(a);}else if(T.aggro&&d<T.sight&&!fire&&(a.type==='wolf'||P.moving>.3||d<7)){a.st='alert';a.t=.6;A.sfx(a.type==='wolf'?'wolf':'boar');}else if(a.t<=0||Math.hypot(a.tx-a.x,a.tz-a.z)<.6){a.st='idle';a.t=2+Math.random()*4;}break;
  case'flee':a.t-=dt;{const k=d||1,ox=-dx/k,oz=-dz/k,w=Math.sin(a.t*3)*.5;moveA(a,a.x+ox*8-oz*w*4,a.z+oz*8+ox*w*4,T.run*(a.hp<T.hp*.5?1.15:1),dt);}if(a.t<=0&&d>T.flee||d>T.flee*1.6){a.st='idle';a.t=3;a.hx=a.x;a.hz=a.z;}else if(a.t<=-4){a.st='idle';a.t=2;}break;
  case'alert':a.yaw+=angDiff(Math.atan2(dx,dz),a.yaw)*clamp(10*dt,0,1);a.t-=dt;if(a.t<=0)a.st='chase';break;
  case'chase':if(d>T.sight*2.8||fire){a.st='idle';a.t=3;a.hx=a.x;a.hz=a.z;break;}moveA(a,px,pz,T.run,dt);if(d<T.reach&&a.cd<=0){a.st='attack';a.t=.4;}if(a.hp<T.hp*.3&&a.type==='boar'){a.st='flee';a.t=4;}break;
  case'attack':a.t-=dt;a.yaw+=angDiff(Math.atan2(dx,dz),a.yaw)*clamp(12*dt,0,1);if(a.t<=0){if(d<T.reach+.6)G.hurt(T.dmg,a.x,a.z);a.cd=T.cd;a.st='chase';}break;}
 if(a.type==='wolf'&&G.S.clock>5.6&&G.S.clock<19.2&&d>25)a.gone=1;}
function herdAlarm(a){for(const b of G.animals)if(b!==a&&b.type===a.type&&!b.dead&&b.st!=='flee'&&Math.hypot(b.x-a.x,b.z-a.z)<22){b.st='flee';b.t=3.5;}}
function fireNear(x,z,r){for(const b of G.S.bld)if(b.t==='campfire'&&Math.hypot(b.x-x,b.z-z)<r)return true;return false;}
function dmgA(a,dmg){const T=ANIMALS[a.type];if(a.dead)return;a.hp-=dmg;a.fl=.28;const dx=a.x-G.S.px,dz=a.z-G.S.pz,k=Math.hypot(dx,dz)||1;a.x+=dx/k*.5;a.z+=dz/k*.5;
 if(a.hp<=0){a.dead=1;a.st='dead';const S=G.S;S.kills=(S.kills||0)+1;S.cnt.kill++;G.addXP(T.xp);A.sfx('hit');}
 else if(T.aggro){if(a.st!=='attack'&&a.st!=='flee'){a.st='chase';}A.sfx(a.type==='wolf'?'wolf':'boar');}else{a.st='flee';a.t=5;herdAlarm(a);}}
G.hurt=function(n,sx,sz){const S=G.S,P=G.P;if(P.inv>0||G.mode!=='play')return;S.hp-=n;P.inv=.45;A.sfx('hurt');G.emit('hurt');G.shake=.3;
 if(sx!==undefined){const dx=S.px-sx,dz=S.pz-sz,k=Math.hypot(dx,dz)||1;const c=G.W.collide(S.px+dx/k*.6,S.py,S.pz+dz/k*.6,.4);S.px=c[0];S.pz=c[1];}if(S.hp<=0)G.die();};
G.die=function(){if(G.mode==='dead')return;G.mode='dead';A.sfx('die');G.emit('dead');};
G.respawn=function(){const S=G.S,sp=G.W.spawn;S.hp=60;S.hun=Math.max(S.hun,55);S.thi=Math.max(S.thi,55);S.poison=0;S.px=sp.x;S.pz=sp.z;S.py=G.W.hAt(sp.x,sp.z);S.yaw=sp.yaw;G.cam.yaw=S.yaw+PI;G.mode='play';G.emit('state');};

// ---------------- interaction ----------------
const give=(id,a,b)=>G.add(id,a+((Math.random()*(b-a+1))|0));
function swing(cb){const P=G.P;if(P.att||G.S.sta<3)return false;P.att={t:0,dur:.44,hit:false,cb};G.S.sta-=5;return true;}
function sparks(x,y,z,c,n){for(let i=0;i<n;i++)G.fx.push({x,y,z,vx:(Math.random()-.5)*4,vy:2+Math.random()*3,vz:(Math.random()-.5)*4,l:.5+Math.random()*.3,c,s:.07+Math.random()*.06});}
function chopHit(o){const S=G.S,T=toolDef();if(!o.hp0)o.hp0=o.hp;o.hp-=T.power*(1+S.lvl*.02);A.sfx('chop');sparks(o.x,o.y+1.2,o.z,[.45,.8,.3],6);o.shake=.35;wear(1);S.sta-=5;
 if(o.hp<=0){o.hp=o.hp0;o.fall=.8;o.fdir=Math.atan2(o.x-S.px,o.z-S.pz);S.rem[o.id]=S.t+420;S.cnt.chop++;G.addXP(4);
  if(o.type==='palm'){give('wood',3,4);give('leaves',3,5);give('fiber',1,1);if(Math.random()<.5)give('coconut',1,2);}else if(o.type==='tree'){give('wood',4,6);give('fiber',1,2);give('leaves',1,2);}else give('wood',3,4);}}
function mineHit(o){const S=G.S,T=toolDef();if(!o.hp0)o.hp0=o.hp;o.hp-=T.power*(1+S.lvl*.02);A.sfx('mine');sparks(o.x,o.y+.8,o.z,[.85,.85,.8],8);o.shake=.3;wear(1);S.sta-=5;
 if(o.hp<=0){o.hp=o.hp0;S.rem[o.id]=S.t+520;S.cnt.mine++;G.addXP(6);give('stone',3,5);}}
const LOOT=[['wood',2,4],['fiber',2,3],['stone',2,3],['bandage',1,1],['berries',2,4],['coconut',1,2],['leaves',3,5]];
function pickup(o){const S=G.S;let t=300;A.sfx('pick');G.addXP(2);
 switch(o.type){case'stone':give('stone',1,1);break;case'branch':give('wood',1,2);break;case'herb':give('herb',1,1);t=420;break;case'mushroom':give('mushroom',1,1);t=420;break;
  case'bush':give('fiber',1,2);if(o.berries)give('berries',1,3);t=260;break;case'rpart':give('radio_part',1,1);t=1e9;break;
  case'crate':{const r=rng(o.id*13+S.seed);for(let i=0;i<3;i++){const L=LOOT[(r()*LOOT.length)|0];give(L[0],L[1],L[2]);}t=1e9;break;}}
 S.rem[o.id]=S.t+t;}
function cook(b){const S=G.S;if(b.cook>0){G.toast('fireBusy');return;}if(!G.remove('raw_meat',1)){G.toast('nothingCook');return;}b.cook=3.5;A.sfx('cook');}
G.interact=function(){const t=G.target,S=G.S,P=G.P;if(!t||P.att||P.actCd>0||G.paused)return;const T=toolDef();
 switch(t.kind){
  case'tree':if(T.type!=='axe'){if(t.ref.type==='palm'){const o=t.ref;if((o.coco||0)<=S.t){o.coco=S.t+150;o.shake=.6;give('coconut',1,2);A.sfx('pick');G.addXP(2);}else G.toast('noMore');P.actCd=.5;}else G.toast('needAxe');return;}swing(()=>chopHit(t.ref));P.actCd=.45;break;
  case'rock':if(T.type!=='pick'){G.toast('needPick');return;}swing(()=>mineHit(t.ref));P.actCd=.45;break;
  case'pick':pickup(t.ref);P.actCd=.35;break;
  case'spring':S.thi=Math.min(100,S.thi+40);S.cnt.drink++;A.sfx('drink');G.emit('float',{txt:'+40 '+(S.lang==='fa'?'آب':'Water'),good:1});P.actCd=.6;break;
  case'corpse':{const a=t.ref,L=ANIMALS[a.type].loot;for(const k in L)give(k,L[k][0],L[k][1]);a.gone=1;A.sfx('pick');P.actCd=.4;break;}
  case'campfire':cook(t.ref);P.actCd=.5;break;
  case'box':G.emit('openBox',t.ref);P.actCd=.4;break;
  case'collector':{const b=t.ref,n=Math.min(b.w,100-S.thi);if(n<3){G.toast('noMore');}else{S.thi+=n;b.w-=n;S.cnt.drink++;A.sfx('drink');}P.actCd=.5;break;}
  case'signal':if(G.count('radio')){S.signal=1;S.done=1;A.sfx('quest');G.emit('ending');}else G.toast('noMore');break;}};
G.attack=function(){const P=G.P,S=G.S;if(P.att||G.paused)return;let best=null,bd=4.2;for(const a of G.animals){if(a.dead)continue;const d=Math.hypot(a.x-S.px,a.z-S.pz);if(d<bd){bd=d;best=a;}}if(best)S.yaw=Math.atan2(best.x-S.px,best.z-S.pz);
 swing(()=>{const T=toolDef();let hit=0;for(const a of G.animals){if(a.dead)continue;const dx=a.x-S.px,dz=a.z-S.pz,d=Math.hypot(dx,dz);if(d>T.reach+ANIMALS[a.type].r)continue;if(Math.abs(angDiff(Math.atan2(dx,dz),S.yaw))>1.15)continue;dmgA(a,T.dmg*(1+(S.lvl-1)*.02));hit++;sparks(a.x,a.y+.8,a.z,[.85,.15,.1],6);}
  if(hit){wear(1);A.sfx('hit');}else A.sfx('swing');});};
function findTarget(){const S=G.S,W=G.W,fx=Math.sin(S.yaw),fz=Math.cos(S.yaw),T=toolDef();let best=null,bs=9;
 const cand=(kind,ref,x,z,rg,label)=>{const dx=x-S.px,dz=z-S.pz,d=Math.hypot(dx,dz);if(d>rg)return;const dot=d>.01?(dx*fx+dz*fz)/d:1;if(dot<-.15&&d>1.3)return;const sc=d-dot*.9;if(sc<bs){bs=sc;best={kind,ref,label};}};
 for(const o of W.objs){if(Math.abs(o.x-S.px)>6||Math.abs(o.z-S.pz)>6||W.hidden(o))continue;
  switch(o.type){case'palm':cand('tree',o,o.x,o.z,2.4,T.type==='axe'?'a_chop':'a_shake');break;case'tree':case'dtree':cand('tree',o,o.x,o.z,2.4+o.r,'a_chop');break;case'rock':cand('rock',o,o.x,o.z,2.2+o.r,'a_mine');break;
   case'stone':case'branch':case'herb':case'mushroom':case'rpart':cand('pick',o,o.x,o.z,2.1,'a_pick');break;case'bush':cand('pick',o,o.x,o.z,2.3,'a_pick');break;case'crate':cand('pick',o,o.x,o.z,2.3,'a_loot');break;case'pond':cand('spring',o,o.x,o.z,3.9,'a_drink');break;}}
 for(const a of G.animals)if(a.dead)cand('corpse',a,a.x,a.z,2.4,'a_butcher');
 let bt=null,bd=3.4;for(const b of S.bld){const d=Math.hypot(b.x-S.px,b.z-S.pz);if(d<bd){bd=d;bt=b;}
  if(b.t==='campfire')cand('campfire',b,b.x,b.z,2.6,b.cook>0?'a_cooking':'a_cook');else if(b.t==='storage_box')cand('box',b,b.x,b.z,2.6,'a_open');else if(b.t==='water_collector')cand('collector',b,b.x,b.z,2.6,'a_drink');}
 if(G.count('radio')){const pk=W.peak;cand('signal',null,pk.x,pk.z,8,'a_signal');}
 G.target=best;G.bTarget=bt;}

// ---------------- quests ----------------
G.qProg=function(q){const S=G.S,c=q.c;switch(c.t){case'have':return[Math.min(c.n,G.count(c.i)),c.n];case'craft':return[Math.min(1,S.cnt.craft[c.i]||0),1];case'place':return[Math.min(1,c.i.reduce((a,k)=>a+(S.cnt.place[k]||0),0)),1];
 case'kill':return[Math.min(c.n,S.cnt.kill),c.n];case'cook':return[Math.min(c.n,S.cnt.cook),c.n];case'drink':return[Math.min(c.n,S.cnt.drink),c.n];case'mine':return[Math.min(c.n,S.cnt.mine),c.n];
 case'poi':return[S.poi[c.i]?1:0,1];case'signal':return[S.signal?1:0,1];}return[0,1];};
function questTick(){const S=G.S;while(S.q<QUESTS.length){const q=QUESTS[S.q],p=G.qProg(q);if(p[0]<p[1])break;S.q++;G.addXP(q.xp);if(q.r)for(const k in q.r)G.add(k,q.r[k],true);G.toast('questDone',q.t[S.lang]);A.sfx('quest');G.emit('quest');
  if(S.q<QUESTS.length)G.toast('newQuest',QUESTS[S.q].t[S.lang]);}}

// ---------------- simulation ----------------
G.step=function(dt){const S=G.S,W=G.W,P=G.P,I=G.input;G.tt+=dt;
 if(G.mode==='menu'){S.clock=(S.clock+dt*.12)%24;for(const c of G.clouds){c.x+=c.v*dt;if(c.x>420)c.x=-420;}return;}
 if(G.mode!=='play'||G.paused)return;
 S.t+=dt;S.play+=dt;S.clock+=dt*24/1200;if(S.clock>=24){S.clock-=24;S.day++;}
 for(const c of G.clouds){c.x+=c.v*dt;if(c.x>420)c.x=-420;}
 // weather
 S.rainT-=dt;if(S.rainT<=0){S.rainT=S.rain>.5?200+Math.random()*300:120+Math.random()*180;S.rainTarget=S.rain>.5?0:(Math.random()<.5?1:.55);}
 S.rain=lerp(S.rain,S.rainTarget||0,clamp(dt*.25,0,1));
 // player movement
 let mx=I.mx,my=I.my;const len=Math.hypot(mx,my);if(len>1){mx/=len;my/=len;}const cy=G.cam.yaw,fx=-Math.sin(cy),fz=-Math.cos(cy),rx=Math.cos(cy),rz=-Math.sin(cy);let wx=fx*my+rx*mx,wz=fz*my+rz*mx;const mv=Math.min(1,len);
 const wet=W.hAt(S.px,S.pz)<-.1,sprint=I.sprint&&S.sta>4&&mv>.2&&!P.att;S.sprint=sprint?1:0;let sp=(sprint?6.3:3.7)*(wet?.62:1)*(P.att?.5:1)*mv;
 P.moving=lerp(P.moving,mv>.15?1:0,clamp(dt*10,0,1));
 if(mv>.1){const tv=Math.atan2(wx,wz);S.yaw+=angDiff(tv,S.yaw)*clamp(14*dt,0,1);}
 const vx=mv>.1?wx/(Math.hypot(wx,wz)||1)*sp:0,vz=mv>.1?wz/(Math.hypot(wx,wz)||1)*sp:0;let nx=S.px+vx*dt,nz=S.pz+vz*dt;
 const okP=(x,z)=>{if(W.hAt(x,z)<-.85&&W.groundH(x,z)<-.5)return false;const g=W.groundH(x,z),dh=g-S.py,st=Math.hypot(x-S.px,z-S.pz)||1e-3,onF=g>W.hAt(x,z)+.2;
  if(!P.gr)return dh<1;if(onF)return dh<.8;return dh<.12||dh/st<1.25;};
 if(!okP(nx,nz)){if(okP(nx,S.pz))nz=S.pz;else if(okP(S.px,nz))nx=S.px;else{nx=S.px;nz=S.pz;}}
 const c=W.collide(nx,S.py,nz,.4);S.px=c[0];S.pz=c[1];
 const gh=W.groundH(S.px,S.pz);
 if(I.jump&&P.gr&&S.sta>=8){P.vy=5.6;P.gr=false;S.sta-=8;}I.jump=0;
 if(!P.gr||S.py>gh+.05){P.vy-=15*dt;S.py+=P.vy*dt;P.gr=false;if(S.py<=gh){if(P.vy<-13)G.hurt((-P.vy-13)*6);S.py=gh;P.vy=0;P.gr=true;}}else{S.py=gh;P.vy=0;P.gr=true;}
 P.ph+=sp*dt*1.9;if(mv>.2&&P.gr){P.stepT-=dt*sp;if(P.stepT<=0){P.stepT=2.2;A.sfx('step');}}
 // stats
 const hf=sprint?1.6:1;S.hun=Math.max(0,S.hun-.1*dt*hf);S.thi=Math.max(0,S.thi-.15*dt*hf);
 if(sprint)S.sta=Math.max(0,S.sta-15*dt);else S.sta=Math.min(100,S.sta+(P.att?3:14)*dt);
 if(S.hun<=0||S.thi<=0)S.hp-=1.4*dt;else if(S.hp<S.hpMax&&S.hun>40&&S.thi>40&&S.poison<=0)S.hp=Math.min(S.hpMax,S.hp+.5*dt);
 if(S.poison>0){S.poison-=dt;S.hp-=2*dt;}
 for(const b of S.bld)if(b.t==='campfire'&&Math.hypot(b.x-S.px,b.z-S.pz)<.6&&Math.abs(S.py-b.y)<1){G.hurt(6);}
 if(S.hp<=0)G.die();P.inv-=dt;P.actCd-=dt;
 if(S.hand==='torch'){const s=S.inv.find(x=>x&&x.id==='torch');if(s&&G.W&&(S.clock>18||S.clock<6.5||S.rain>.4)){s.d-=dt;if(s.d<=0){S.inv[S.inv.indexOf(s)]=null;S.hand=null;G.toast('toolBroke');G.emit('inv');}}}
 // attack / swing
 if(P.att){const a=P.att;a.t+=dt;if(!a.hit&&a.t>=a.dur*.5){a.hit=true;a.cb();}if(a.t>=a.dur)P.att=null;}
 if(I.atk)G.attack();
 if(I.act&&!P.att)G.interact();
 // crafting job
 if(P.craft){P.craft.t+=dt;if(P.craft.t>=P.craft.T){const r=RECIPES.find(x=>x.id===P.craft.id);P.craft=null;finishCraft(r);}}
 // buildings
 for(const b of S.bld){if(b.t==='campfire'&&b.cook>0){b.cook-=dt;if(b.cook<=0){b.cook=0;G.add('cooked_meat',1);S.cnt.cook++;G.addXP(6);G.toast('crafted',ITEMS.cooked_meat.n[S.lang]);}}
  if(b.t==='water_collector')b.w=Math.min(100,b.w+dt*(.03+S.rain*1.6));}
 // respawn timers
 const night=S.clock>19.2||S.clock<5.4;
 for(const o of W.objs){const r=S.rem[o.id];if(r!==undefined&&r<=S.t&&r<1e8){delete S.rem[o.id];}if(o.shake>0)o.shake-=dt;if(o.fall>0)o.fall-=dt;}
 // wolves at night
 P.wolfT-=dt;if(night&&P.wolfT<=0){P.wolfT=25;const wolves=G.animals.filter(a=>a.type==='wolf'&&!a.dead).length;if(wolves<3){for(let k=0;k<12;k++){const ang=Math.random()*6.28,d=40+Math.random()*14,x=S.px+Math.cos(ang)*d,z=S.pz+Math.sin(ang)*d;if(W.hAt(x,z)>1.6){G.animals.push(mkA('wolf',x,z,G.nextId++));G.toast('wolves');break;}}}}
 // animals
 for(const a of G.animals){const d2=(a.x-S.px)*(a.x-S.px)+(a.z-S.pz)*(a.z-S.pz);if(d2<6400||a.dead)aiA(a,dt);}
 G.animals=G.animals.filter(a=>!a.gone);
 // fx
 for(const f of G.fx){f.l-=dt;f.vy-=12*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;}G.fx=G.fx.filter(f=>f.l>0);
 // discovery, targets, quests (slower tick)
 P.tq-=dt;if(P.tq<=0){P.tq=.25;findTarget();questTick();}
 P.discT-=dt;if(P.discT<=0){P.discT=.5;const cx=Math.floor((S.px+200)/6.25),cz=Math.floor((S.pz+200)/6.25);for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){if(i*i+j*j>26)continue;const x=cx+i,z=cz+j;if(x>=0&&z>=0&&x<64&&z<64)G.dv[z*64+x]=1;}
  for(const p of W.pois){if(!S.poi[p.id]&&Math.hypot(p.x-S.px,p.z-S.pz)<p.r){S.poi[p.id]=1;if(p.xp){G.addXP(p.xp);G.toast('discover',POI_NAMES[p.id].n?POI_NAMES[p.id].n[S.lang]:POI_NAMES[p.id][S.lang]);A.sfx('quest');}}}}
 if(G.build)ghost();
 P.saveT+=dt;if(P.saveT>60){P.saveT=0;G.save();}
 if(G.shake>0)G.shake-=dt;};

// ---------------- camera, environment, rendering ----------------
const mx3=mix3;
function camState(){const S=G.S,W=G.W,cv=G.cv,asp=cv.width/cv.height,fov=.95;let ex,ey,ez,tx,ty,tz;
 if(G.camO&&G.mode==='play'){ex=G.camO.e[0];ey=G.camO.e[1];ez=G.camO.e[2];tx=G.camO.t[0];ty=G.camO.t[1];tz=G.camO.t[2];}
 else if(G.mode==='menu'||G.mode==='loading'){const a=G.tt*.035+.25;ex=Math.sin(a)*122;ez=Math.cos(a)*122;ey=26;tx=0;ty=7;tz=0;}
 else{const d=[5.4,7.2,9.6][G.cfg.cam],cy=G.cam.yaw,cp=G.cam.pitch;tx=S.px;ty=S.py+1.55;tz=S.pz;const dx=Math.sin(cy)*Math.cos(cp),dy=Math.sin(cp),dz=Math.cos(cy)*Math.cos(cp);let t=1;
  for(let i=1;i<=12;i++){const k=i/12;if(W.blocked(tx+dx*d*k,ty+dy*d*k,tz+dz*d*k)){t=Math.max(.12,(i-1.5)/12);break;}}
  ex=tx+dx*d*t;ey=ty+dy*d*t;ez=tz+dz*d*t;ey=Math.max(ey,W.hAt(ex,ez)+.45);if(G.shake>0){ex+=(Math.random()-.5)*.15*G.shake;ey+=(Math.random()-.5)*.15*G.shake;}ty-=.25;}
 let fx=tx-ex,fy=ty-ey,fz=tz-ez;const l=Math.hypot(fx,fy,fz)||1;fx/=l;fy/=l;fz/=l;let rx=-fz,rz=fx;const rl=Math.hypot(rx,rz)||1;rx/=rl;rz/=rl;
 const up=[0*fz-rz*fy,rz*fx-rx*fz,rx*fy-0*fx];
 return{eye:[ex,ey,ez],fwd:[fx,fy,fz],right:[rx,0,rz],up,fov,asp,vp:M.mul(M.persp(fov,asp,.3,700),M.look(ex,ey,ez,tx,ty,tz))};}
function envNow(cam){const S=G.S,W=G.W,h=S.clock,a=(h-6)/12*PI,sy=Math.sin(a),dayF=sstep(-.1,.3,sy),dusk=(sy>-.2?Math.max(0,1-Math.abs(sy)/.3):0),rain=S.rain||0;
 let sun=sy>-.05?[Math.cos(a)*.85,Math.max(sy,.07),-.35]:[-.4,.75,.35];const sl=Math.hypot(sun[0],sun[1],sun[2]);sun=sun.map(v=>v/sl);
 const gr=[.52,.57,.62].map(v=>v*(.22+.78*dayF));
 let zen=mx3(mx3([.01,.02,.07],[.2,.46,.9],dayF),gr,rain*.6),hor=mx3(mx3([.05,.08,.17],[.72,.88,.97],dayF),[.99,.62,.36],dusk*.7),fog=mx3(mx3([.04,.06,.12],[.74,.88,.95],dayF),[.96,.7,.5],dusk*.6);
 hor=mx3(hor,gr,rain*.6);fog=mx3(fog,gr,rain*.65);
 const dc=[1.06,.94,.78].map(v=>v*(.45+.55*clamp(sy*1.7,0,1))),sc0=mx3(dc,[1.25,.66,.34],dusk*.8),sunC=[0,1,2].map(i=>(sc0[i]*dayF+[.11,.15,.28][i]*(1-dayF))*(1-rain*.55));
 const amb=mx3([.05,.07,.15],[.3,.4,.58],dayF).map(v=>v*(1-rain*.22)),gnd=mx3([.025,.03,.06],[.22,.21,.14],dayF);
 const lights=[],ex=cam.eye[0],ez=cam.eye[2],fl=1+Math.sin(G.tt*13)*.12+Math.sin(G.tt*7.3)*.08;
 if(G.mode==='play'&&S.hand==='torch')lights.push({p:[S.px+Math.sin(S.yaw)*.5,S.py+1.5,S.pz+Math.cos(S.yaw)*.5],c:[1.5*fl,.95*fl,.5*fl],r:11});
 const fires=S.bld.filter(b=>b.t==='campfire'&&Math.hypot(b.x-ex,b.z-ez)<60).sort((p,q)=>Math.hypot(p.x-ex,p.z-ez)-Math.hypot(q.x-ex,q.z-ez));
 for(const b of fires.slice(0,2))lights.push({p:[b.x,b.y+.9,b.z],c:[2*fl,1.05*fl,.4*fl],r:16});
 if(lights.length<3){const m=W.pois&&Math.hypot(-66-ex,22-ez)<45;if(m)lights.push({p:[-66,W.hAt(-66,22)+7,22],c:[.25,1.1,1.3],r:20});}
 return{sun,sunC,amb,gnd,fog,zen,hor,sunDisc:mx3([.7,.8,1],[1,.93,.75],dayF),night:1-dayF,dayF,fogD:.0058+rain*.009+(1-dayF)*.002,sunS:dayF*(1-rain*.8),lum:.28+.72*dayF,lights};}
G.project=function(x,y,z){const c=G.camS;if(!c)return null;const m=c.vp,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.1)return null;const nx=(m[0]*x+m[4]*y+m[8]*z+m[12])/w,ny=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;return{x:(nx*.5+.5)*innerWidth,y:(1-(ny*.5+.5))*innerHeight};};
function attAng(a){const t=a.t/a.dur;return t<.25?lerp(-.4,-2.5,t/.25):lerp(-2.5,.35,sstep(.25,.7,t));}
function drawRig(rig,x,y,z,yaw,o){const rd=G.rd,W=G.W,base=M.trs(x,y+(o.lie?.3:(o.bob||0)),z,yaw,1,1,1,0,o.lie?1.5:0),op=o.tint?{tint:o.tint}:undefined;
 for(const p of rig.parts){let ang=0;
  if(p.k==='l0')ang=Math.sin(o.ph)*o.amp;else if(p.k==='l1')ang=-Math.sin(o.ph)*o.amp;else if(p.k==='aL')ang=Math.sin(o.ph)*o.amp*.8-.12;else if(p.k==='aR')ang=o.att?attAng(o.att):(-Math.sin(o.ph)*o.amp*.8-.3);
  const pm=M.mul(base,M.trs(p.p[0],p.p[1],p.p[2],0,1,1,1,ang,0));rd.draw(p.m,pm,op);
  if(p.k==='aR'&&o.tool&&W.meshes.tool[o.tool]){const tm=M.mul(pm,M.trs(0,-.66,.06,0,1,1,1,1.42,0));rd.draw(W.meshes.tool[o.tool],tm,op);
   if(o.tool==='torch')rd.draw(W.meshes.flame,M.mul(tm,M.trs(0,.45,0,0,.32,.36*(1+.2*Math.sin(G.tt*14)),.32)),{unlit:1});}}}
G.render=function(){const rd=G.rd,W=G.W,S=G.S,P=G.P;if(!rd||!W||!S)return;G.resize();const q=QUAL[G.cfg.q],cam=G.camS=camState(),env=G.env=envNow(cam),play=G.mode==='play'||G.mode==='dead';
 rd.begin(env,cam,G.tt);const ex=cam.eye[0],ey=cam.eye[1],ez=cam.eye[2],fw=cam.fwd,rt=cam.right,tn=Math.tan(cam.fov/2)*cam.asp+.25;
 const vis=(x,y,z,r,md)=>{const dx=x-ex,dy=y-ey,dz=z-ez,f=dx*fw[0]+dy*fw[1]+dz*fw[2];if(f<-r||f>md+r)return false;return Math.abs(dx*rt[0]+dz*rt[2])<=f*tn+r*1.3;};
 const sh=[],so=Math.hypot(env.sun[0],env.sun[2])||1,sox=-env.sun[0]/so,soz=-env.sun[2]/so,SR={tree:[2.6,3],palm:[1.7,3],dtree:[1.2,2],rock:[1.5,0],bush:[1,0],hut:[3.6,0],wreck:[4,0],monument:[3.2,2],pillar:[1,2],crate:[.8,0]};
 rd.draw(W.terrain,ID);
 for(const o of W.objs){const hid=W.hidden(o);if(hid&&!(o.fall>0))continue;if(!vis(o.x,o.y+2,o.z,o.m.r*o.sc+3,q.view))continue;let mat=o.mat;
  if(o.fall>0)mat=M.trs(o.x,o.y,o.z,o.fdir,o.sc,o.sc,o.sc,(1-clamp(o.fall/.8,0,1))*1.45);else if(o.shake>0)mat=M.trs(o.x,o.y,o.z,o.rot,o.sc,o.sc,o.sc,0,Math.sin(G.tt*55)*.04*o.shake);
  rd.draw(o.m,mat,o.type==='glow'?{unlit:1}:undefined);
  const s=SR[o.type];if(s&&!hid&&Math.hypot(o.x-ex,o.z-ez)<q.sh)sh.push([o.x+sox*s[1]*o.sc,W.hAt(o.x,o.z),o.z+soz*s[1]*o.sc,s[0]*(o.type==='rock'||o.type==='bush'?o.sc:1)*(o.type==='tree'||o.type==='palm'?o.sc:1)]);}
 for(const d of W.decor){if(Math.hypot(d.x-ex,d.z-ez)<q.decor+30&&vis(d.x,6,d.z,34,q.decor+30))rd.draw(d.m,d.mat);}
 const fl=1+Math.sin(G.tt*13)*.12;
 for(const b of S.bld){if(!vis(b.x,b.y,b.z,4,q.view))continue;rd.draw(W.meshes.b[b.t],b.mat);
  if(b.t==='campfire'){rd.draw(W.meshes.flame,M.trs(b.x,b.y+.08,b.z,G.tt*2,.9*fl,(1+Math.sin(G.tt*17)*.2)*1.1,.9*fl),{unlit:1});}
  if(b.t==='storage_box'||b.t==='water_collector'||b.t==='small_shelter'||b.t==='campfire')sh.push([b.x,b.y,b.z,b.t==='small_shelter'?2.4:1.1]);}
 for(const a of G.animals){if(!vis(a.x,a.y+1,a.z,2.5,q.view*.85))continue;const T=ANIMALS[a.type];
  drawRig(W.meshes.rig[a.type],a.x,a.y,a.z,a.yaw,{ph:a.ph,amp:Math.min(.95,a.sp*.17),lie:a.dead,tint:a.fl>0?[1,.15,.1,clamp(a.fl*2.4,0,.7)]:null});
  if(!a.dead&&Math.hypot(a.x-ex,a.z-ez)<q.sh)sh.push([a.x,a.y,a.z,W.meshes.rig[a.type].sh*(a.type==='deer'?1.5:1.1)]);}
 if(play){const hurt=P.inv>0;drawRig(W.meshes.rig.player,S.px,S.py,S.pz,S.yaw,{ph:P.ph,amp:P.moving*(S.sprint?1:.8),att:P.att,tool:S.hand,lie:G.mode==='dead'?1:0,bob:Math.abs(Math.sin(P.ph))*.03*P.moving,tint:hurt?[1,.1,.1,.35]:null});sh.push([S.px,S.py,S.pz,.75]);}
 const gl=rd.gl;gl.depthMask(false);const sa=(.18+.36*env.dayF)*(1-S.rain*.45);for(const s of sh)rd.draw(W.meshes.shadow,M.trs(s[0],s[1]+.07,s[2],0,s[3],1,s[3]),{sh:1,alpha:sa});gl.depthMask(true);rd.dirty=true;
 for(const f of G.fx)rd.draw(W.meshes.cube,M.trs(f.x,f.y,f.z,0,f.s,f.s,f.s),{tint:[f.c[0],f.c[1],f.c[2],1]});
 rd.useMain(env.fogD*.16);for(const c of G.clouds)rd.draw(c.m,M.trs(c.x,c.y,c.z,0,c.s,c.s*.8,c.s),{unlit:1,tint:[.08,.1,.2,(1-env.dayF)*.88]});rd.useMain(env.fogD);
 rd.water(W.water,W.farWater);
 if(S.rain>.05){const N=Math.floor(520*S.rain),arr=new Float32Array(N*18);for(let i=0;i<N;i++){const t=(i*.6180339+G.tt*1.4)%1,ox=(((i*73856093)>>>0)%2000/2000-.5)*38,oz=(((i*19349663)>>>0)%2000/2000-.5)*38,x=ex+ox+t*-2,y=ey+13-t*26,z=ez+oz,o=i*18;
  arr[o]=x;arr[o+1]=y;arr[o+2]=z;arr[o+3]=0;arr[o+4]=1;arr[o+5]=0;arr[o+6]=.75;arr[o+7]=.82;arr[o+8]=.95;arr[o+9]=x-.16;arr[o+10]=y-1.1;arr[o+11]=z;arr[o+12]=0;arr[o+13]=1;arr[o+14]=0;arr[o+15]=.75;arr[o+16]=.82;arr[o+17]=.95;}rd.lines(arr,.75*S.rain);}
 if(G.build&&play){const b=G.build,m=W.meshes.b[b.id];rd.draw(m,M.trs(b.x,b.y,b.z,b.rotY,1,1,1),{tint:b.valid?[.2,1,.3,.42]:[1,.2,.2,.5],alpha:.72});}
 if(play)A.update(.016,{rain:S.rain,night:env.night,coast:clamp(1-Math.hypot(S.px,S.pz)/130,0,1)>.5?.6:1,jungle:clamp(1-Math.abs(S.py-5)/6,0,1)});};
G.sim=function(n,dt){for(let i=0;i<n;i++)G.step(dt);};
