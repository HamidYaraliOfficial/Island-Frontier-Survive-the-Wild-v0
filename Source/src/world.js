// world.js — seeded island: terrain, biomes, water, scatter objects, points of interest, colliders
import {MB,M,rng,hex,shade,mix3,lerp,clamp,sstep,fbm,vnoise,hash2} from './engine.js';
import * as MD from './models.js';
export const SZ=200,CELL=2.5,NC=160,NV=161;
const K={sand:hex('#E4CC88'),wet:hex('#C4AE72'),u0:hex('#D9C58E'),u1:hex('#2E6F7A'),rock:hex('#8B8680'),rock2:hex('#6F6B69'),cap:hex('#C9C5BF'),
 mud:hex('#6E6B3C'),mud2:hex('#5F7A36'),g0:hex('#6BB32F'),g1:hex('#388A28')};
export const SWAMP={x:66,z:8,r:25};

export function worldSteps(seed,rd,opt){
 opt=opt||{};const dens=opt.dens||1,s1=(seed%997)+1,W={seed,objs:[],pois:[],meshes:{},decor:[],floors:[],boxes:[],circ:new Map(),hidden:()=>false};
 const H=new Float32Array(NV*NV);
 function rawH(x,z){const d=Math.hypot(x,z),a=Math.atan2(z,x);
  const R=118+16*(vnoise(Math.cos(a)*1.4+5,Math.sin(a)*1.4+5,s1)-.5)*2+9*(vnoise(Math.cos(a)*3.2,Math.sin(a)*3.2,s1+3)-.5)*2,s=(R-d)/R;
  let h=s>0?Math.pow(s,.75)*10-2.4:-2.4+s*22;
  const m=Math.max(0,1-Math.hypot(x+35,z+48)/42);h+=m*m*(3-2*m)*22;
  const rh=Math.max(0,1-Math.hypot(x+66,z-22)/20);h+=sstep(0,1,rh)*4;
  h+=(fbm(x*.045,z*.045,s1+9)-.5)*3.2*sstep(-.5,3,h);
  const sd=Math.hypot(x-SWAMP.x,z-SWAMP.z)/SWAMP.r;if(sd<1.15){const w=1-sstep(.7,1.15,sd);h=lerp(h,.55+(fbm(x*.2,z*.2,s1)-.5)*.35,w*.9);}
  return h;}
 W.hAt=(x,z)=>{const gx=(x+SZ)/CELL,gz=(z+SZ)/CELL;if(gx<0||gz<0||gx>=NC||gz>=NC)return -20;const i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,a=H[j*NV+i],b=H[j*NV+i+1],c=H[(j+1)*NV+i],d=H[(j+1)*NV+i+1];
  return lerp(lerp(a,b,fx),lerp(c,d,fx),fz);};
 W.slope=(x,z)=>{const e=1.2;return Math.hypot(W.hAt(x+e,z)-W.hAt(x-e,z),W.hAt(x,z+e)-W.hAt(x,z-e))/(2*e);};
 W.groundH=(x,z)=>{let h=W.hAt(x,z);for(const f of W.floors)if(x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1&&f.y>h)h=f.y;return h;};
 W.isSwamp=(x,z)=>Math.hypot(x-SWAMP.x,z-SWAMP.z)<SWAMP.r-1;
 const key=(x,z)=>(((Math.floor(x/8)+64)&255)<<8)|((Math.floor(z/8)+64)&255);
 W.addCircle=(x,z,r,o)=>{const k=key(x,z);let a=W.circ.get(k);if(!a)W.circ.set(k,a=[]);a.push({x,z,r,o});};
 W.addBox=b=>{W.boxes.push(b);return b;};W.removeBox=b=>{const i=W.boxes.indexOf(b);if(i>=0)W.boxes.splice(i,1);};
 W.nearCircles=(x,z,out)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=W.circ.get(key(x+i*8,z+j*8));if(a)for(const c of a)out.push(c);}return out;};
 W.collide=(x,y,z,r)=>{const cs=W.nearCircles(x,z,[]);
  for(let it=0;it<2;it++){for(const c of cs){if(c.o&&W.hidden(c.o))continue;const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz),m=r+c.r;if(d<m&&d>1e-4){x=c.x+dx/d*m;z=c.z+dz/d*m;}}
   for(const b of W.boxes){if(y>b.y1||y<b.y0-.35)continue;const cx=clamp(x,b.x0,b.x1),cz=clamp(z,b.z0,b.z1),dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);
    if(d<r){if(d>1e-4){x=cx+dx/d*r;z=cz+dz/d*r;}else{const l=x-b.x0,rr=b.x1-x,t=z-b.z0,bt=b.z1-z,mn=Math.min(l,rr,t,bt);if(mn===l)x=b.x0-r;else if(mn===rr)x=b.x1+r;else if(mn===t)z=b.z0-r;else z=b.z1+r;}}}}
  return[x,z];};
 W.blocked=(x,y,z)=>{if(y<W.hAt(x,z)+.15)return true;for(const c of W.nearCircles(x,z,[])){if(c.o&&W.hidden(c.o))continue;if(Math.hypot(x-c.x,z-c.z)<c.r*.9&&y<c.o?.h)return true;}
  for(const b of W.boxes)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&y>b.y0&&y<b.y1)return true;return false;};
 const tcol=(x,z,h,sl,k)=>{const j=.93+k*.14;
  if(h<-.15)return shade(mix3(K.u0,K.u1,sstep(0,9,-h)),j);if(h<.35)return shade(K.wet,j);
  if(h>21)return shade(K.cap,.95+k*.1);if(sl>.62||h>14)return shade(mix3(K.rock,K.rock2,k),.92+k*.16);
  if(h<2.2+(k-.5)*.5)return shade(K.sand,j);
  if(Math.hypot(x-SWAMP.x,z-SWAMP.z)<SWAMP.r)return shade(mix3(K.mud,K.mud2,sstep(.4,.9,k)),j);
  return shade(mix3(K.g0,K.g1,sstep(.35,.65,fbm(x*.03+3,z*.03,s1+2))),j);};
 W.tcol=tcol;
 const steps=[];
 steps.push(()=>{for(let j=0;j<NV;j++)for(let i=0;i<NV;i++)H[j*NV+i]=rawH(-SZ+i*CELL,-SZ+j*CELL);W.H=H;
  let sz=0;for(sz=150;sz>0;sz-=1)if(W.hAt(0,sz)>1.05)break;W.spawn={x:0,z:sz+1,yaw:Math.PI};
  let best=-99,bx=0,bz=0;for(let x=-70;x<=0;x+=1)for(let z=-90;z<=-10;z+=1){const h=W.hAt(x,z);if(h>best){best=h;bx=x;bz=z;}}W.peak={x:bx,z:bz,y:best};});
 steps.push(()=>{const t=new MB();
  for(let j=0;j<NC;j++)for(let i=0;i<NC;i++){const x0=-SZ+i*CELL,z0=-SZ+j*CELL,x1=x0+CELL,z1=z0+CELL,a=H[j*NV+i],b=H[j*NV+i+1],c=H[(j+1)*NV+i+1],d=H[(j+1)*NV+i];
   if(Math.max(a,b,c,d)<-9)continue;const P=[[x0,a,z0],[x1,b,z0],[x1,c,z1],[x0,d,z1]],tr=((i+j)&1)?[[0,1,2],[0,2,3]]:[[0,1,3],[1,2,3]];
   for(const q of tr){const p0=P[q[0]],p1=P[q[1]],p2=P[q[2]],cx=(p0[0]+p1[0]+p2[0])/3,cz=(p0[2]+p1[2]+p2[2])/3,h=(p0[1]+p1[1]+p2[1])/3;
    const ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2],vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2],ny=Math.abs(uz*vx-ux*vz),nl=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx),sl=Math.sqrt(Math.max(0,1-(ny/nl)*(ny/nl)))/Math.max(.05,ny/nl);
    t.tri(p0,p1,p2,tcol(cx,cz,h,sl,hash2(i*2+q[0],j,s1)),'up');}}
  W.terrain=rd.mesh(t);
  const wv=[],S=2.5,n=128,o=-n*S/2,dp=(x,z)=>Math.max(0,-W.hAt(x,z));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x0=o+i*S,z0=o+j*S,x1=x0+S,z1=z0+S,d00=dp(x0,z0),d10=dp(x1,z0),d11=dp(x1,z1),d01=dp(x0,z1);
   wv.push(x0,z0,d00,x1,z0,d10,x1,z1,d11,x0,z0,d00,x1,z1,d11,x0,z1,d01);}
  W.water=rd.wmesh(new Float32Array(wv));const B=4000,dd=30;W.farWater=rd.wmesh(new Float32Array([-B,-B,dd,B,-B,dd,B,B,dd,-B,-B,dd,B,B,dd,-B,B,dd]));});
 steps.push(()=>{
  const r=rng(seed*31+7),cr=rng(seed+999);let id=0;
  const place=(type,x,z,o)=>{o=o||{};const y=o.y!==undefined?o.y:W.hAt(x,z),sc=o.sc||1,rot=o.rot!==undefined?o.rot:r()*6.283,v=o.v!==undefined?o.v:0;
   const ob={id:id++,type,x,z,y,rot,sc,v,hp:o.hp||0,r:o.r||0,h:o.h||2,pick:!!o.pick,mat:M.trs(x,y+(o.dy||0),z,rot,sc*(o.sx||1),sc*(o.sy||1),sc*(o.sx||1))};
   W.objs.push(ob);if(o.r&&!o.nocol)W.addCircle(x,z,o.r,ob);return ob;};
  W.place=place;
  const free=(x,z,m)=>{const cs=W.nearCircles(x,z,[]);for(const c of cs)if(Math.hypot(x-c.x,z-c.z)<c.r+m)return false;return true;};
  // --- points of interest (placed first so scatter avoids them)
  const sp=W.spawn;let wz=sp.z;for(let z=sp.z;z<190;z+=1)if(W.hAt(-16,z)<-.5){wz=z;break;}
  W.pois.push({id:'beach',x:sp.x,z:sp.z,r:16,xp:0});
  const wr=place('wreck',-16,wz-1,{rot:.35,r:0,y:-.25,h:3});W.pois.push({id:'wreck',x:-16,z:wz-4,r:15,xp:25});
  W.addBox({x0:-20,x1:-12,z0:wz-3,z1:wz+1,y0:-9,y1:3});
  const bz=(x)=>{for(let z=wz;z>0;z-=1)if(W.hAt(x,z)>1.1)return z;return wz;};
  place('crate',-8,bz(-8),{rot:.4,r:.55,h:.8,sc:1,v:0,pick:1});place('crate',-11.5,bz(-11.5)-1,{rot:1.1,r:.55,h:.8,pick:1});place('rpart',-13.5,bz(-13.5)-2.5,{r:0,pick:1,rot:0});
  // abandoned camp
  let cx=34,cz=-30;if(W.hAt(cx,cz)<2.6){cx=28;cz=-20;}const cy=W.hAt(cx,cz);W.addBox({x0:cx-2.4,x1:cx+2.4,z0:cz-2,z1:cz+2,y0:cy-1,y1:cy+4});
  place('hut',cx,cz,{rot:0,y:cy,r:0});W.floors.push({x0:cx-2.3,x1:cx+2.3,z0:cz-1.9,z1:cz+1.9,y:cy+.28,hut:1});
  place('crate',cx+4,cz+1,{r:.55,h:.8,pick:1,rot:.2});place('crate',cx-4,cz+2.5,{r:.55,h:.8,pick:1,rot:1});place('rpart',cx+1.2,cz+3.2,{pick:1,rot:0});place('campfire',cx+0,cz+5.5,{r:0,rot:0});
  W.pois.push({id:'camp',x:cx,z:cz,r:12,xp:25});
  // ruins
  const rx=-66,rz=22,ry=W.hAt(rx,rz);place('monument',rx,rz,{r:2.4,h:7,rot:0,y:ry});place('glow',rx,rz,{r:0,rot:0,y:ry});
  for(let k=0;k<8;k++){const a=k/8*6.283+.2,px=rx+Math.cos(a)*7.5,pz=rz+Math.sin(a)*7.5;place('pillar',px,pz,{r:.6,h:3.6,v:k%3===0?1:0,rot:r()*6});}
  place('crate',rx+3.5,rz+3,{r:.55,h:.8,pick:1});place('crate',rx-3.8,rz-2.2,{r:.55,h:.8,pick:1,rot:2});place('rpart',rx+1.5,rz-3.4,{pick:1,rot:0});
  W.pois.push({id:'ruins',x:rx,z:rz,r:15,xp:40});
  // springs
  for(const [sx,sz,nm] of [[16,-14,'spring1'],[-14,38,'spring2']]){let mh=-9;for(let a=0;a<8;a++)mh=Math.max(mh,W.hAt(sx+Math.cos(a*.785)*3,sz+Math.sin(a*.785)*3));mh=Math.max(mh,W.hAt(sx,sz))+.1;
   place('pond',sx,sz,{r:0,y:mh,sc:3,rot:0});W.pois.push({id:nm,x:sx,z:sz,r:6,xp:15,spring:1,y:mh});
   for(let k=0;k<9;k++){const a=k/9*6.283,px=sx+Math.cos(a)*3.5,pz=sz+Math.sin(a)*3.5;place('rock',px,pz,{r:.6,sc:.55+r()*.3,v:(k%4),h:.8,y:mh-.15});}}
  W.pois.push({id:'peak',x:W.peak.x,z:W.peak.z,r:7,xp:50});
  // --- scatter
  const tries=(n,max,fn)=>{let c=0;for(let t=0;t<max&&c<n;t++){const a=r()*6.283,d=Math.sqrt(r())*118,x=Math.cos(a)*d,z=Math.sin(a)*d;if(fn(x,z,W.hAt(x,z),W.slope(x,z)))c++;}return c;};
  tries(95,6000,(x,z,h,s)=>{if(h<.5||h>3.4||s>.45||W.isSwamp(x,z)||vnoise(x*.05,z*.05,s1)<.32||!free(x,z,3.6))return false;place('palm',x,z,{v:(r()*4)|0,hp:5,r:.5,h:8,sc:.9+r()*.35});return true;});
  tries(250,8000,(x,z,h,s)=>{if(h<2.7||h>13||s>.55||W.isSwamp(x,z)||!free(x,z,3.4))return false;place('tree',x,z,{v:(r()*4)|0,hp:8,r:.65,h:9,sc:.85+r()*.45});return true;});
  tries(34,3000,(x,z,h,s)=>{if(!W.isSwamp(x,z)||!free(x,z,3))return false;place('dtree',x,z,{v:(r()*2)|0,hp:6,r:.45,h:6,sc:.9+r()*.4});return true;});
  tries(70,5000,(x,z,h,s)=>{if(h<7||!free(x,z,3.2)||Math.hypot(x-rx,z-rz)<16)return false;place('rock',x,z,{v:(r()*4)|0,hp:8,r:1.2*1.5,h:2.2,sc:1.5+r()*1.2,big:1,dy:-.15});return true;});
  tries(40,4000,(x,z,h,s)=>{if(h<-1.1||h>.9||!free(x,z,2.2)||W.isSwamp(x,z))return false;place('rock',x,z,{v:(r()*4)|0,hp:8,r:1.1,h:2,sc:.8+r()*.9,dy:-.2});return true;});
  tries(40,3000,(x,z,h,s)=>{if(h<1.2||h>12||!free(x,z,2.4)||Math.hypot(x-rx,z-rz)<14||s>.6)return false;place('rock',x,z,{v:(r()*4)|0,hp:8,r:1.1,h:2,sc:.9+r()*.6});return true;});
  tries(75,4000,(x,z,h,s)=>{if(h<.8||h>10||!free(x,z,.6))return false;place('stone',x,z,{v:(r()*3)|0,pick:1,h:.3,r:0});return true;});
  tries(95,5000,(x,z,h,s)=>{if(h<.9||h>9||!free(x,z,.6))return false;place('branch',x,z,{v:(r()*3)|0,pick:1,h:.3,r:0});return true;});
  tries(170,6000,(x,z,h,s)=>{if(h<1.6||h>9||s>.5||!free(x,z,1.4))return false;const b=r()<.35;place('bush',x,z,{v:(r()*3)|0,berries:b,hp:1,pick:1,h:1.1,r:.5,sc:.9+r()*.5});return true;});
  tries(26,5000,(x,z,h,s)=>{if(h<3||h>10||!free(x,z,1))return false;place('herb',x,z,{pick:1,h:.7,r:0});return true;});
  tries(26,5000,(x,z,h,s)=>{if(h<.4||h>9||!free(x,z,1))return false;place('mushroom',x,z,{v:(r()*2)|0,pick:1,h:.4,r:0,sc:1.2});return true;});
  W.objs.forEach(o=>{if(o.type==='bush')o.bush=true;});
 });
 steps.push(()=>{ // merged decor chunks (grass, ferns, flowers, reeds)
  const r=rng(seed*17+5),ch=new Map(),CS=40,N=Math.floor(15000*dens);
  for(let t=0;t<N;t++){const a=r()*6.283,d=Math.sqrt(r())*120,x=Math.cos(a)*d,z=Math.sin(a)*d,h=W.hAt(x,z);if(h<.55||h>14)continue;const s=W.slope(x,z);if(s>.75)continue;
   const k=(Math.floor(x/CS)+8)*32+(Math.floor(z/CS)+8);let c=ch.get(k);if(!c)ch.set(k,c={mb:new MB(),x:(Math.floor(x/CS)+.5)*CS,z:(Math.floor(z/CS)+.5)*CS});
   if(W.isSwamp(x,z)){if(r()<.55)MD.reed(c.mb,x,h,z,r);else MD.tuft(c.mb,x,h,z,r,2);}
   else if(h<2.3){if(r()<.5)MD.tuft(c.mb,x,h,z,r,1);}
   else{const q=r();if(q<.62)MD.tuft(c.mb,x,h,z,r,0);else if(q<.8&&h>3)MD.fern(c.mb,x,h,z,r);else if(q<.93)MD.flower(c.mb,x,h,z,r);else MD.tuft(c.mb,x,h,z,r,0);}}
  for(const c of ch.values()){const m=rd.mesh(c.mb);W.decor.push({x:c.x,z:c.z,m,mat:M.id()});}});
 steps.push(()=>{const mm=W.meshes;
  mm.palm=[1,2,3,4].map(i=>rd.mesh(MD.palm(i+seed%5)));mm.tree=[1,2,3,4].map(i=>rd.mesh(MD.tree(i+seed%7)));mm.dtree=[1,2].map(i=>rd.mesh(MD.dtree(i)));
  mm.rock=[0,1,2,3].map(i=>rd.mesh(MD.rock(i,false)));mm.bigrock=[0,1,2,3].map(i=>rd.mesh(MD.rock(i,true)));mm.stone=[0,1,2].map(i=>rd.mesh(MD.stoneSmall(i)));mm.branch=[0,1,2].map(i=>rd.mesh(MD.branch(i)));
  mm.bush=[0,1,2].map(i=>rd.mesh(MD.bush(i,false)));mm.bushB=[0,1,2].map(i=>rd.mesh(MD.bush(i,true)));mm.herb=[rd.mesh(MD.herb(1))];mm.mushroom=[0,1].map(i=>rd.mesh(MD.mushroom(i)));
  mm.crate=[rd.mesh(MD.crate())];mm.rpart=[rd.mesh(MD.rpart())];mm.hut=[rd.mesh(MD.hut())];mm.campfire=[rd.mesh(MD.campfire())];mm.wreck=[rd.mesh(MD.wreck())];mm.pond=[rd.mesh(MD.pond())];
  mm.monument=[rd.mesh(MD.monument())];mm.glow=[rd.mesh(MD.glow())];mm.pillar=[rd.mesh(MD.pillar(false)),rd.mesh(MD.pillar(true))];
  mm.shadow=rd.mesh(MD.shadowDisc());mm.cloud=[1,2,3,4,5,6].map(i=>rd.mesh(MD.cloud(i)));mm.flame=rd.mesh(MD.flame());
  const sb=new MB();sb.box(0,0,0,1,1,1,[1,1,1]);mm.cube=rd.mesh(sb);
  const pick=o=>{const t=o.type;if(t==='rock')return o.big?mm.bigrock[o.v]:mm.rock[o.v];if(t==='bush')return(o.berries?mm.bushB:mm.bush)[o.v];return mm[t][Math.min(o.v,mm[t].length-1)];};
  W.objs.forEach(o=>{o.m=pick(o);});
  // buildings & rigs
  mm.b={foundation:rd.mesh(MD.foundation()),wall:rd.mesh(MD.wall(false)),door_wall:rd.mesh(MD.wall(true)),roof:rd.mesh(MD.roof()),small_shelter:rd.mesh(MD.shelter()),campfire:mm.campfire[0],storage_box:rd.mesh(MD.chest()),water_collector:rd.mesh(MD.collector())};
  const rig=f=>{const g=f();return{parts:g.parts.map(p=>({m:rd.mesh(p.m),p:p.p,k:p.k})),sh:g.sh};};
  mm.rig={player:rig(MD.playerRig),rabbit:rig(MD.rabbitRig),deer:rig(MD.deerRig),boar:rig(MD.boarRig),wolf:rig(MD.wolfRig)};
  mm.tool={};['stone_axe','stone_pickaxe','wooden_spear','torch','radio'].forEach(t=>mm.tool[t]=rd.mesh(MD.toolMesh(t)));
  W.mapPOI=W.pois;});
 return{W,steps};
}
