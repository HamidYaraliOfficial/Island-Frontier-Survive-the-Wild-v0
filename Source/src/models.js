// models.js — original procedural low-poly models (no external assets)
import {MB,M,rng,hex,shade,mix3,clamp} from './engine.js';
const C=hex;
const wood=C('#8A5A34'),woodD=C('#6B4228'),plank=C('#B98A55'),plankL=C('#CFA46B'),thatch=C('#D9A441'),thatchL=C('#EBC364');

export function palm(seed){
 const r=rng(seed*7+3),mb=new MB(),H=6+r()*3,la=(r()-.5)*2.4,lb=r()*6.28,lx=Math.cos(lb)*la,lz=Math.sin(lb)*la,rings=[];
 for(let i=0;i<=8;i++){const t=i/8;rings.push([H*t,.34-.15*t,lx*t*t,lz*t*t]);}
 const tA=C('#CDA470'),tB=C('#A98050');mb.lathe(0,0,0,rings,7,(i)=>i%2?tA:tB,tB);
 for(let k=0;k<10;k++){const a=k/10*6.283+r()*.4,dx=Math.cos(a),dz=Math.sin(a),L=3.5+r()*1.3,px=-dz,pz=dx,kk=.85+r()*.3;let prev=null;
  for(let i=0;i<=5;i++){const t=i/5,out=L*t,up=Math.sin(t*2.6)*1.15-t*t*1.3+.2,w=.66*(Math.sin(Math.min(1,t*1.15)*3.14)*.75+.25)*(i===5?.2:1);
   const cx=lx+dx*out,cy=H+up,cz=lz+dz*out,cur={l:[cx+px*w,cy-.13,cz+pz*w],c:[cx,cy+.15*(1-t),cz],r:[cx-px*w,cy-.13,cz-pz*w]};
   if(prev){const g=shade(C(t<.5?'#3E9A2C':'#63BE3A'),kk),g2=shade(C(t<.5?'#2E7F26':'#4FA634'),kk);mb.quad(prev.l,prev.c,cur.c,cur.l,g,'up');mb.quad(prev.c,prev.r,cur.r,cur.c,g2,'up');}
   prev=cur;}}
 for(let k=0;k<3;k++)mb.ico(lx+Math.cos(k*2.1)*.25,H-.3,lz+Math.sin(k*2.1)*.25,.18,0,C('#5A3A1E'));
 return mb;}

export function tree(seed){
 const r=rng(seed*13+1),mb=new MB(),H=6.5+r()*3.5,cols=['#2E7D32','#3F9A3A','#4FB04A','#2F8A3F','#5CBB4B'],lean=(r()-.5)*.8;
 mb.lathe(0,0,0,[[0,.62,0,0],[.6,.5,0,0],[H*.5,.34,lean*.5,0],[H,.24,lean,0]],7,(i,s)=>s%2?C('#8E6642'):C('#7C5636'),C('#7C5636'));
 for(let k=0;k<4;k++){const a=k*1.57+r();mb.box(Math.cos(a)*.45,.2,Math.sin(a)*.45,.28,.45,.28,C('#7C5636'));}
 const n=4+(r()*2|0);
 for(let k=0;k<n;k++){const a=k/n*6.28+r(),d=k?1.3+r()*.9:0,R=(k?1.7:2.4)+r()*.8,cy=H*(.82+(k?r()*.18:.1))+(k?0:1),c=C(cols[(r()*cols.length)|0]);
  mb.ico(lean+Math.cos(a)*d,cy,Math.sin(a)*d,R,1,[shade(c,.6),c],{sy:.78,disp:.22,seed:seed+k,jit:.07});}
 return mb;}

export function dtree(seed){
 const r=rng(seed*3+5),mb=new MB(),H=4+r()*2,g=C('#9C9689');
 mb.lathe(0,0,0,[[0,.4],[H*.5,.26,.3,0],[H,.12,.6,.2]],6,(i,s)=>s%2?g:shade(g,.82),g);
 for(let k=0;k<3;k++){const a=k*2.1+r(),dx=Math.cos(a),dz=Math.sin(a),y0=H*(.5+k*.14);mb.lathe(.3,y0,0,[[0,.09],[.8,.07,dx*.9,dz*.9],[1.5,.03,dx*1.5,dz*1.5+.3]],5,g);}
 return mb;}

export function rock(seed,big){
 const r=rng(seed*5+9),mb=new MB(),g=C(['#8C8782','#7D7872','#968F86','#6F6C6B'][seed&3]);
 mb.ico(0,.35,0,1,1,[shade(g,.6),shade(g,1.14)],{sx:1.1+r()*.4,sy:.75+r()*.3,sz:1+r()*.35,disp:.3,seed,jit:.1});
 if(big)mb.ico(.9,.1,.4,.6,1,[shade(g,.6),shade(g,1.06)],{sy:.8,disp:.3,seed:seed+1,jit:.08});
 return mb;}
export function stoneSmall(seed){const mb=new MB(),g=C('#9A958E');mb.ico(0,.1,0,.26,0,[shade(g,.7),shade(g,1.1)],{sy:.7,disp:.15,seed});mb.ico(.25,.06,.1,.15,0,[shade(g,.65),g],{sy:.7,seed:seed+2});return mb;}
export function branch(seed){const mb=new MB(),r=rng(seed+1),w=C('#7A5230');
 mb.lathe(0,.08,0,[[0,.05,-.6,0],[1.2,.04,.6,.1]],5,w);mb.lathe(0,.1,0,[[0,.03,0,0],[.7,.02,.2,.5]],4,shade(w,1.15));mb.ico(.5,.1,.05,.07,0,C('#5E9E3C'));return mb;}

export function bush(seed,berries){
 const r=rng(seed*11+2),mb=new MB(),cols=['#3E8E3A','#4FA444','#2F7A33'];
 for(let k=0;k<4;k++){const a=k*1.6+r();mb.ico(Math.cos(a)*.35*(k?1:0),.45+(k?0:.12),Math.sin(a)*.35*(k?1:0),.55+r()*.2,1,[shade(C(cols[k%3]),.8),shade(C(cols[k%3]),1.1)],{sy:.82,disp:.2,seed:seed+k,jit:.08});}
 if(berries)for(let k=0;k<9;k++){const a=k*2.4,e=.3+(k%3)*.18;mb.ico(Math.cos(a)*.7,.45+e,Math.sin(a)*.7,.07,0,C(k%2?'#D6334A':'#B5203A'));}
 return mb;}
export function herb(seed){const mb=new MB(),g=C('#4C9A3A');
 for(let k=0;k<5;k++){const a=k*1.25;mb.tri([0,0,0],[Math.cos(a)*.3,.1,Math.sin(a)*.3+.05],[Math.cos(a)*.35,.5,Math.sin(a)*.35],g,'up');}
 for(let k=0;k<5;k++){const a=k*1.256;mb.ico(Math.cos(a)*.11,.62,Math.sin(a)*.11,.09,0,C(k%2?'#F27AB1':'#E5509A'));}mb.ico(0,.62,0,.06,0,C('#FFD24A'));return mb;}
export function mushroom(seed){const mb=new MB();const red=seed&1;
 mb.lathe(0,0,0,[[0,.07],[.22,.055]],6,C('#EADFC8'),C('#EADFC8'));mb.ico(0,.27,0,.2,1,[shade(C(red?'#C23B2B':'#9A6A3A'),.7),C(red?'#D9482F':'#B98450')],{sy:.6});
 if(red)for(let k=0;k<4;k++)mb.ico(Math.cos(k*1.6)*.11,.38,Math.sin(k*1.6)*.11,.03,0,C('#FFF'));return mb;}
export function crate(){const mb=new MB();mb.box(0,.4,0,.9,.8,.9,C('#A67B4B'),C('#BE915C'));mb.box(0,.4,0,.94,.12,.94,C('#6E4B2A'));mb.box(0,.4,0,.12,.84,.94,C('#6E4B2A'));return mb;}
export function rpart(){const mb=new MB();mb.box(0,.22,0,.55,.3,.4,C('#7C838A'),C('#A5ADB5'));mb.box(.1,.4,0,.18,.08,.18,C('#E8C23A'));mb.box(-.14,.4,.05,.1,.12,.1,C('#D6402F'));mb.lathe(-.15,.37,-.1,[[0,.015],[.5,.01]],4,C('#C9CDD2'));return mb;}

// grass blade helper (two-sided, lit from above)
export function blade(mb,x,y,z,h,w,ang,c0,c1){const dx=Math.cos(ang),dz=Math.sin(ang),lean=h*.35;
 mb.tri([x-dz*w,y,z+dx*w],[x+dz*w,y,z-dx*w],[x+dx*lean,y+h,z+dz*lean],c1,'up');}
export function tuft(mb,x,y,z,r,kind){const n=kind===2?5:4+(r()*2|0);
 for(let k=0;k<n;k++){const a=r()*6.28,d=r()*.28,h=kind===2?1.1+r()*.9:.35+r()*.4,c=kind===1?shade(C('#B9B35A'),.85+r()*.3):kind===2?shade(C('#7F8F3E'),.8+r()*.4):shade(C('#5FAE36'),.8+r()*.45);
  blade(mb,x+Math.cos(a)*d,y,z+Math.sin(a)*d,h,.07+(kind===2?0:.03),a,c,c);}}
export function fern(mb,x,y,z,r){for(let k=0;k<7;k++){const a=k/7*6.28+r()*.3,c=shade(C('#2F8A3F'),.85+r()*.4),dx=Math.cos(a),dz=Math.sin(a);
 mb.tri([x-dz*.1,y+.05,z+dx*.1],[x+dz*.1,y+.05,z-dx*.1],[x+dx*.85,y+.5+r()*.2,z+dz*.85],c,'up');}}
export function flower(mb,x,y,z,r){const cs=['#F2A6C8','#FFE066','#FFFFFF','#B58AE6','#FF8A5C'],c=C(cs[(r()*cs.length)|0]);
 blade(mb,x,y,z,.35,.03,r()*6,C('#4C9A3A'),C('#4C9A3A'));mb.ico(x,y+.38,z,.1,0,c);}
export function reed(mb,x,y,z,r){for(let k=0;k<3;k++){const a=r()*6.28,h=1.4+r()*1.1;blade(mb,x+r()*.2,y,z+r()*.2,h,.05,a,0,shade(C('#9AA54A'),.8+r()*.3));}mb.ico(x,y+1.55,z,.07,0,C('#6B4A2A'),{sy:2.2});}

// ---------- structures ----------
function roofQuads(mb,hw,ridgeY,eaveY,hd,col1,col2,bands,ox,oz){ // gable along x, spans z=±hd
 for(let i=0;i<bands;i++){const x0=-hw+(2*hw)*i/bands,x1=-hw+(2*hw)*(i+1)/bands,c=i%2?col1:col2;
  mb.quad([x0,eaveY,hd],[x1,eaveY,hd],[x1,ridgeY,0],[x0,ridgeY,0],c,'up');mb.quad([x0,eaveY,-hd],[x1,eaveY,-hd],[x1,ridgeY,0],[x0,ridgeY,0],shade(c,.92),'up');}}
export function hut(){const mb=new MB(),H=2.4;
 mb.box(0,.15,0,4.8,.3,4,C('#8A5A34'),C('#A06B3F'));
 const wc=C('#7B4B2A');
 for(let b=0;b<6;b++){const y=.4+b*.38,c=b%2?wc:shade(wc,1.12);mb.box(0,y+.19,-1.8,4.2,.38,.2,c);mb.box(-2,y+.19,0,.2,.38,3.6,c);mb.box(2,y+.19,0,.2,.38,3.6,c);}
 for(let b=0;b<6;b++){const y=.4+b*.38,c=b%2?wc:shade(wc,1.12);mb.box(-1.35,y+.19,1.8,1.5,.38,.2,c);mb.box(1.35,y+.19,1.8,1.5,.38,.2,c);if(y>1.6)mb.box(0,y+.19,1.8,1.2,.38,.2,c);}
 mb.box(-1,1.4,1.82,.5,.5,.1,C('#1B130F'));mb.box(1,1.4,1.82,.5,.5,.1,C('#1B130F'));mb.box(0,.5,2.1,1.4,.2,.9,C('#9A6B40'));
 const roof=new MB();roofQuads(roof,2.7,H+1.5,H,2.5,thatch,thatchL,8);mb.merge(roof,M.trs(0,.4,0,0,1,1,1));
 mb.tri([-2.1,H+.4,1.95],[2.1,H+.4,1.95],[0,H+1.9,0],C('#7B4B2A'),[0,2,0]);mb.tri([-2.1,H+.4,-1.95],[2.1,H+.4,-1.95],[0,H+1.9,0],C('#6B3F22'),[0,2,0]);
 mb.lathe(2.9,.3,1.3,[[0,.3],[.7,.3]],8,C('#7A5232'),C('#4B3320'));mb.box(2.9,.45,-.4,.7,.7,.7,C('#A67B4B'));
 return mb;}
export function foundation(){const mb=new MB();mb.box(0,-.05,0,3,.5,3,woodD);
 for(let i=0;i<6;i++){mb.box(-1.25+i*.5,.22,0,.46,.06,3,i%2?plank:plankL);}
 for(const sx of[-1,1])for(const sz of[-1,1])mb.box(sx*1.35,-.9,sz*1.35,.28,1.4,.28,woodD);return mb;}
export function wall(door){const mb=new MB(),W=3,H=2.6;
 const seg=(x0,x1,y0,y1)=>{const n=Math.max(1,Math.round((y1-y0)/.43));for(let b=0;b<n;b++){const y=y0+(y1-y0)*(b+.5)/n;mb.box((x0+x1)/2,y,0,x1-x0,(y1-y0)/n-.01,.22,b%2?plank:plankL);}};
 if(door){seg(-1.5,-.6,0,H);seg(.6,1.5,0,H);seg(-.6,.6,2.05,H);}else seg(-1.5,1.5,0,H);
 mb.box(-1.45,H/2,0,.18,H,.3,woodD);mb.box(1.45,H/2,0,.18,H,.3,woodD);if(door){mb.box(-.6,1.02,0,.1,2.05,.3,woodD);mb.box(.6,1.02,0,.1,2.05,.3,woodD);}return mb;}
export function roof(){const mb=new MB();roofQuads(mb,1.9,1.15,0,1.95,thatch,thatchL,6);mb.box(0,1.17,0,3.9,.1,.1,woodD);return mb;}
export function shelter(){const mb=new MB(),g1=C('#4E9A3A'),g2=C('#6DB546');
 for(let i=0;i<5;i++){const x0=-1.3+i*.52,x1=x0+.52,c=i%2?g1:g2;mb.quad([x0,0,1.3],[x1,0,1.3],[x1,1.9,0],[x0,1.9,0],c,'up');mb.quad([x0,0,-1.3],[x1,0,-1.3],[x1,1.9,0],[x0,1.9,0],shade(c,.9),'up');}
 mb.tri([-1.3,0,1.3],[-1.3,0,-1.3],[-1.3,1.9,0],woodD,[-2,.5,0]);mb.tri([1.3,0,1.3],[1.3,0,-1.3],[1.3,1.9,0],woodD,[2,.5,0]);
 mb.lathe(-1.3,0,0,[[0,.07],[1.9,.07]],5,woodD);mb.lathe(1.3,0,0,[[0,.07],[1.9,.07]],5,woodD);mb.box(0,.04,0,2.4,.08,2,C('#C9A85C'));return mb;}
export function campfire(){const mb=new MB();for(let k=0;k<8;k++){const a=k/8*6.28;mb.ico(Math.cos(a)*.72,.12,Math.sin(a)*.72,.2,0,[C('#6E6A66'),C('#9B968F')],{sy:.7,seed:k});}
 mb.lathe(0,.02,0,[[0,.62],[.04,.55]],10,C('#2A2522'),C('#2A2522'));
 for(let k=0;k<4;k++){const a=k*.8+.3,m2=new MB();m2.lathe(-.5,0,0,[[0,.09],[1,.08]],5,C('#5C3A21'),C('#7A5230'));mb.merge(m2,M.trs(0,.18,0,a,1,1,1,0,0));}return mb;}
export function flame(){const mb=new MB();mb.lathe(0,.1,0,[[0,.34],[.5,.22],[1.0,0]],7,(i,s)=>s%2?C('#FF7A1A'):C('#FF5A0F'));mb.lathe(0,.1,0,[[0,.2],[.4,.13],[.75,0]],6,C('#FFD04A'));return mb;}
export function chest(){const mb=new MB();mb.box(0,.28,0,1.2,.56,.8,C('#8B5A2B'),C('#9C6A36'));mb.box(0,.66,0,1.24,.2,.84,C('#A9733A'),C('#BE8647'));mb.box(-.35,.45,0,.1,.76,.86,C('#3B3B3B'));mb.box(.35,.45,0,.1,.76,.86,C('#3B3B3B'));mb.box(0,.52,.42,.14,.16,.05,C('#D9B84A'));return mb;}
export function collector(){const mb=new MB();mb.lathe(0,0,0,[[0,.5],[.95,.5]],10,(i,s)=>s%2?C('#9B6A3C'):C('#8A5A30'),C('#4FC3E8'));mb.lathe(0,.4,0,[[0,.52],[.06,.52]],10,C('#3B3B3B'));mb.lathe(0,.75,0,[[0,.52],[.06,.52]],10,C('#3B3B3B'));
 mb.lathe(0,.95,0,[[0,.62],[.5,.62],[.7,.08]],8,(i,s)=>s%2?C('#4E9A3A'):C('#6DB546'));return mb;}
export function pillar(broken){const mb=new MB(),g=C('#9A978F'),h=broken?1.8:3.4;mb.lathe(0,0,0,[[0,.6],[.25,.5],[h,.45]],7,(i,s)=>s%2?g:shade(g,.86),shade(g,1.1));
 if(!broken){mb.box(0,h+.12,0,1.2,.25,1.2,shade(g,1.05));}mb.ico(.1,h+(broken?.05:.3),0,.4,0,[C('#3E8E3A'),C('#5DB045')],{sy:.5,seed:3});return mb;}
export function monument(){const mb=new MB(),g=C('#8D8A84'),g2=C('#A29F98');mb.box(0,.4,0,4,.8,4,g,g2);mb.box(0,1.2,0,3,.8,3,shade(g,1.05),g2);mb.box(0,3.8,0,1.5,4.4,1.5,shade(g,.95),g2);mb.box(0,6.2,0,2.1,.5,2.1,g,g2);
 for(let k=0;k<8;k++){const a=k/8*6.28;mb.box(Math.cos(a)*1.55,6.9+(k%2)*.15,Math.sin(a)*1.55,.6,1.1+(k%2)*.3,.5,shade(g,k%2?1:.9));}
 mb.ico(.8,.9,1.2,.5,0,[C('#3E8E3A'),C('#5DB045')],{sy:.5});mb.ico(-.5,5.9,.6,.45,0,[C('#3E8E3A'),C('#5DB045')],{sy:.5});return mb;}
export function glow(){const mb=new MB(),c=C('#6FF4FF');mb.ico(0,6.9,0,.62,0,c,{sy:1.5});for(let k=0;k<4;k++){const a=k*1.571;mb.box(Math.cos(a)*.76,3.9,Math.sin(a)*.76,.08,3.2,.08,C('#59E7F5'));}return mb;}
export function wreck(){const mb=new MB(),d=C('#5B3E2B'),l=C('#7A5636');
 const hull=new MB();hull.box(0,.5,0,9,1,3.2,d,l);for(let i=-4;i<=4;i++)hull.box(i,1.3,1.6,.2,1.6,.15,l),hull.box(i,1.3,-1.6,.2,1.6,.15,l);
 hull.box(2.5,1.3,0,.3,2.6,.3,woodD);mb.merge(hull,M.trs(0,0,0,.35,1,1,1,0,.14));
 const m2=new MB();m2.lathe(0,0,0,[[0,.18],[6,.12,0,0]],6,woodD);mb.merge(m2,M.trs(-3,.5,-1,0,1,1,1,.2,1.1));
 mb.quad([-3.4,2.8,-1],[-3.4,.9,-1.3],[-1.2,1.3,-1.5],[-1.4,3.2,-1.1],C('#EDE6D4'),'up');return mb;}
export function pond(){const mb=new MB();for(let k=0;k<16;k++){const a0=k/16*6.283,a1=(k+1)/16*6.283;mb.tri([0,0,0],[Math.cos(a0),0,Math.sin(a0)],[Math.cos(a1),0,Math.sin(a1)],k%2?C('#69DDEB'):C('#5CCFE3'),'up');}return mb;}
export function shadowDisc(){const mb=new MB(),n=14,ring=(r)=>{const o=[];for(let k=0;k<n;k++)o.push([Math.cos(k/n*6.2832)*r,0,Math.sin(k/n*6.2832)*r]);return o;};
 const r0=ring(.55),r1=ring(1),a=[.62,0,0],b=[.42,0,0],z=[0,0,0];
 for(let k=0;k<n;k++){const j=(k+1)%n;mb.trig([0,0,0],r0[k],r0[j],a,b,b);mb.trig(r0[k],r1[k],r1[j],b,z,z);mb.trig(r0[k],r1[j],r0[j],b,z,b);}return mb;}
export function cloud(seed){const r=rng(seed*9+1),mb=new MB();for(let k=0;k<6;k++)mb.ico((k-2.5)*2.6+r(),r()*1.2,r()*2.4-1.2,2.4+r()*1.6,1,[C('#CFD9E8'),C('#FFFFFF')],{sy:.62,disp:.1,seed:seed+k});return mb;}

// ---------- rigs (parts rotate about pivot on X) ----------
const part=(m,px,py,pz,k)=>({m,p:[px,py,pz],k:k||''});
export function playerRig(){const skin=C('#C98E5E'),shirt=C('#E8792B'),pants=C('#2F4F7F');
 const body=new MB();body.box(0,1.14,0,.54,.62,.3,shirt,shade(shirt,1.1));body.box(0,.82,0,.56,.1,.32,C('#4A3426'));body.box(0,.96,0,.5,.22,.28,pants);body.ico(0,1.64,0,.24,1,skin,{sy:1.08});
 body.ico(0,1.7,-.03,.265,1,[shade(C('#2B2320'),.9),C('#3A2E28')],{sy:.8});body.box(0,1.62,-.24,.12,.3,.14,C('#2B2320'));body.box(0,1.15,-.24,.4,.5,.2,C('#8B6B43'),C('#A07F52'));body.box(0,1.4,.14,.5,.05,.04,C('#6B4F31'));
 const leg=new MB();leg.box(0,-.34,0,.21,.62,.23,pants);leg.box(0,-.72,.03,.22,.14,.3,C('#3B2A20'));
 const arm=new MB();arm.box(0,-.17,0,.16,.34,.17,shirt);arm.box(0,-.5,0,.13,.3,.14,skin);arm.ico(0,-.68,0,.075,0,skin);
 return{parts:[part(body,0,0,0),part(leg,-.13,.8,0,'l0'),part(leg,.13,.8,0,'l1'),part(arm,-.34,1.4,0,'aL'),part(arm,.34,1.4,0,'aR')],sh:.55};}
export function rabbitRig(){const f=C('#C9B6A0'),w=C('#F2EDE6'),b=new MB();b.ico(0,.3,0,.3,1,[shade(f,.8),f],{sx:.8,sy:.85,sz:1.2,seed:1});b.ico(0,.5,.34,.19,1,[shade(f,.85),f]);b.box(-.07,.82,.3,.06,.3,.05,f);b.box(.07,.82,.3,.06,.3,.05,f);b.ico(0,.32,-.34,.1,0,w);b.ico(-.07,.52,.47,.025,0,C('#222'));b.ico(.07,.52,.47,.025,0,C('#222'));
 const l=new MB();l.box(0,-.1,0,.1,.2,.2,shade(f,.9));return{parts:[part(b,0,0,0),part(l,-.12,.22,.15,'l0'),part(l,.12,.22,.15,'l1'),part(l,-.12,.2,-.18,'l1'),part(l,.12,.2,-.18,'l0')],sh:.5};}
export function deerRig(){const f=C('#B87C48'),w=C('#EFE3CF'),b=new MB();b.ico(0,1.0,0,.42,1,[shade(f,.78),f],{sx:.8,sy:.85,sz:1.9,seed:4,jit:.05});b.box(0,.95,0,.6,.24,1.2,w);
 b.box(0,1.45,.62,.2,.6,.22,f);b.ico(0,1.78,.82,.22,1,f,{sz:1.4});b.ico(0,1.74,1.02,.1,0,C('#3A2A20'));b.ico(0,1.1,-.85,.12,0,w);
 for(const s of[-1,1]){b.lathe(s*.1,1.92,.76,[[0,.03],[.5,.025,s*.1,-.1],[.9,.02,s*.22,-.15]],4,C('#E2D2B0'));b.lathe(s*.2,2.28,.66,[[0,.02],[.35,.015,s*.12,.18]],4,C('#E2D2B0'));}
 const l=new MB();l.lathe(0,0,0,[[0,.04],[-.5,.06],[-1,.07]],5,C('#8A5A32'));l.box(0,-1.0,0,.09,.08,.1,C('#2A2018'));
 return{parts:[part(b,0,0,0),part(l,-.2,1.0,.55,'l0'),part(l,.2,1.0,.55,'l1'),part(l,-.2,1.0,-.55,'l1'),part(l,.2,1.0,-.55,'l0')],sh:.9};}
export function boarRig(){const f=C('#51403A'),b=new MB();b.ico(0,.78,0,.5,1,[shade(f,.7),f],{sx:.95,sy:.95,sz:1.45,seed:6,jit:.06});
 for(let k=0;k<6;k++)b.tri([-.12,1.2,.5-k*.18],[.12,1.2,.5-k*.18],[0,1.5,.4-k*.18],C('#2B211E'),'up');
 b.ico(0,.78,.95,.36,1,[shade(f,.8),f],{sz:1.15});b.box(0,.66,1.32,.3,.24,.3,C('#7A5C52'));
 for(const s of[-1,1]){b.lathe(s*.17,.62,1.42,[[0,.045],[.3,.03,s*.08,.15],[.45,0,s*.12,.28]],4,C('#F2EBDD'));b.ico(s*.18,1.1,.78,.1,0,C('#3A2B28'),{sy:1.5});b.ico(s*.14,.92,1.2,.035,0,C('#E04030'));}
 const l=new MB();l.box(0,-.25,0,.15,.5,.17,shade(f,.8));l.box(0,-.52,0,.18,.06,.2,C('#1F1815'));
 return{parts:[part(b,0,0,0),part(l,-.28,.5,.55,'l0'),part(l,.28,.5,.55,'l1'),part(l,-.28,.5,-.5,'l1'),part(l,.28,.5,-.5,'l0')],sh:.8};}
export function wolfRig(){const f=C('#7B7E82'),b=new MB();b.ico(0,.78,0,.36,1,[shade(f,.7),f],{sx:.8,sy:.85,sz:1.8,seed:8,jit:.06});b.ico(0,.95,.6,.3,1,shade(f,1.05),{sz:1.1});b.ico(0,.88,.92,.17,1,shade(f,.95),{sz:1.5});b.ico(0,.86,1.12,.05,0,C('#111'));
 for(const s of[-1,1]){b.tri([s*.1,1.2,.5],[s*.24,1.2,.55],[s*.18,1.55,.5],shade(f,.7),'up');b.ico(s*.1,.98,.98,.03,0,C('#F2D030'));}
 b.lathe(0,.9,-.6,[[0,.09],[.6,.12,0,-.35],[.9,0,0,-.6]],5,shade(f,.85));
 const l=new MB();l.box(0,-.28,0,.12,.56,.14,shade(f,.8));l.box(0,-.58,.03,.14,.06,.2,C('#2A2A2A'));
 return{parts:[part(b,0,0,0),part(l,-.18,.58,.5,'l0'),part(l,.18,.58,.5,'l1'),part(l,-.18,.58,-.45,'l1'),part(l,.18,.58,-.45,'l0')],sh:.8};}

// held tools (grip at origin, pointing +Y)
export function toolMesh(id){const mb=new MB(),w=C('#8B5E34'),s=C('#9A958E');
 if(id==='stone_axe'){mb.lathe(0,-.1,0,[[0,.035],[.75,.03]],5,w);mb.box(0,.7,.05,.1,.3,.34,s);mb.box(0,.7,-.04,.12,.18,.14,woodD);}
 else if(id==='stone_pickaxe'){mb.lathe(0,-.1,0,[[0,.035],[.8,.03]],5,w);mb.box(0,.75,0,.1,.12,.8,s);mb.tri([0,.75,.4],[0,.8,.42],[0,.7,.6],s,[0,.7,0]);}
 else if(id==='wooden_spear'){mb.lathe(0,-.5,0,[[0,.03],[1.9,.025]],5,w);mb.lathe(0,1.4,0,[[0,.05],[.32,0]],5,C('#C9C4BA'));}
 else if(id==='torch'){mb.lathe(0,-.1,0,[[0,.04],[.6,.05]],5,w);}
 else if(id==='radio'){mb.box(0,.1,0,.3,.22,.12,C('#4A5A4A'));mb.lathe(.1,.2,0,[[0,.01],[.4,.01]],4,C('#C9CDD2'));}
 else mb.box(0,0,0,.1,.1,.1,w);return mb;}
