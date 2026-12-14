// Renders the logo: low-poly Earth (continent polygons) with a tropical island diorama. Uses the game's own engine.
import {Renderer,MB,M,hex,shade,mix3,clamp,hash2,vnoise} from '../../src/engine.js';
import * as MD from '../../src/models.js';
const P=(a)=>a; // [lon,lat] polygons (stylised, hand-made)
const CONT=[
 [[-166,68],[-156,71],[-140,70],[-125,70],[-110,72],[-95,70],[-85,68],[-80,63],[-93,60],[-95,56],[-88,56],[-82,52],[-78,56],[-77,62],[-70,60],[-62,58],[-56,52],[-60,47],[-66,44],[-70,42],[-74,40],[-76,35],[-80,32],[-81,26],[-80,25],[-83,29],[-85,30],[-90,29],[-94,29],[-97,26],[-97,22],[-94,18],[-90,21],[-87,21],[-88,16],[-84,15],[-83,10],[-79,9],[-77.5,8],[-80,7.5],[-84,10],[-87,13],[-92,14],[-96,16],[-105,20],[-109,24],[-113,31],[-117,32],[-121,35],[-124,40],[-124,47],[-128,51],[-134,57],[-140,60],[-148,60],[-153,57],[-160,56],[-165,60]],
 [[-73,78],[-60,82],[-30,83],[-20,80],[-20,72],[-30,68],[-42,60],[-50,63],[-55,68],[-60,76]],
 [[-77,8],[-72,12],[-65,10],[-60,8],[-52,5],[-50,0],[-44,-2],[-35,-5],[-35,-9],[-39,-14],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-62,-40],[-65,-45],[-68,-50],[-69,-54],[-72,-53],[-75,-47],[-73,-40],[-71,-30],[-70,-18],[-76,-14],[-81,-6],[-80,-2],[-78,2]],
 [[-9,37],[-9,43],[-2,43.5],[-4,48],[2,51],[8,54],[8,57],[10,58],[12,55],[11,59],[5,59],[5,62],[12,66],[17,69],[25,71],[31,70],[40,67],[44,68],[55,69],[68,69],[75,72],[90,76],[105,77],[113,74],[130,71],[140,72],[160,70],[170,70],[180,68],[180,65],[178,62],[165,60],[160,55],[155,58],[142,59],[137,54],[141,50],[135,43],[130,42],[129,36],[126,35],[125,40],[122,40],[119,37],[122,31],[120,27],[116,23],[110,21],[108,17],[106,10],[105,9],[101,13],[100,8],[103,1],[100,4],[98,10],[98,16],[94,18],[91,22],[87,21],[80,15],[77,8],[73,17],[72,21],[67,24],[60,25],[57,26],[52,27],[49,30],[48,29],[51,25],[56,24],[59,22],[52,16],[43,13],[39,21],[35,28],[34,31],[35,34],[30,36],[27,37],[26,40],[29,41],[23,40],[24,38],[22,36],[19,41],[13,45],[16,41],[18,40],[16,38],[12,42],[8,44],[3,43],[0,39],[-5,36]],
 [[-17,21],[-16,28],[-10,30],[-6,36],[10,37],[11,33],[20,31],[32,31],[34,28],[38,20],[43,12],[51,12],[48,5],[40,-3],[40,-15],[35,-22],[33,-27],[27,-34],[20,-35],[18,-32],[14,-23],[12,-15],[14,-8],[9,-1],[9,4],[5,6],[-4,5],[-8,4],[-13,8],[-17,14]],
 [[114,-22],[122,-18],[130,-12],[137,-12],[137,-16],[142,-11],[146,-19],[153,-26],[151,-34],[147,-39],[141,-38],[135,-35],[130,-32],[123,-34],[115,-34],[113,-26]],
 [[-5,50],[1,51],[2,53],[-2,56],[-2,58],[-5,58.5],[-6,56],[-3,54],[-5,52]],[[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
 [[130,31],[135,34],[140,35.5],[141.5,40],[141,43],[145,44],[142,45],[140,42],[138,38],[133,35],[130,33]],
 [[95,5],[98,4],[104,-2],[106,-6],[102,-4],[97,1]],[[109,2],[114,5],[118,6],[119,1],[116,-3],[110,-3]],[[131,-1],[141,-3],[150,-10],[142,-9],[138,-8],[134,-4]],[[172,-34],[178,-38],[175,-41],[172,-41]],[[172,-41],[174,-42],[171,-46],[167,-46]],[[-24,64],[-14,64],[-14,66],[-22,66]]];
const inP=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const land=(lo,la)=>la<-70||CONT.some(p=>inP(lo,la,p));
function globe(cenLon,tilt){const mb=new MB(),step=2,rad=Math.PI/180,cl=Math.cos(-cenLon*rad),sl=Math.sin(-cenLon*rad),ct=Math.cos(tilt),st=Math.sin(tilt);
 const pos=(lo,la,r)=>{const x=Math.cos(la*rad)*Math.sin(lo*rad)*r,y=Math.sin(la*rad)*r,z=Math.cos(la*rad)*Math.cos(lo*rad)*r;const x1=cl*x+sl*z,z1=-sl*x+cl*z;return[x1,ct*y-st*z1,st*y+ct*z1];};
 const g0=hex('#59B53A'),g1=hex('#2F8F3A'),sd=hex('#E3C477'),sd2=hex('#C9A35A'),ice=hex('#F2F8FF'),o0=hex('#0F4FA8'),o1=hex('#1C78C8'),sh=hex('#3CC9C4');
 for(let la=-90;la<90;la+=step)for(let lo=-180;lo<180;lo+=step){const cx=lo+step/2,cy=la+step/2,L=land(cx,cy),k=hash2(lo,la,3)*.12;let col,r=1;
  if(L){r=1.018;const ar=cy>64||cy<-68||(cx>-60&&cx<-20&&cy>60);const dz=cy>15&&cy<33&&cx>-17&&cx<60&&vnoise(cx*.12,cy*.12,9)>.3;const jg=Math.abs(cy)<12;col=ar?shade(ice,.95+k):dz?shade(mix3(sd,sd2,vnoise(cx*.4,cy*.4,1)),.95+k):shade(mix3(jg?hex('#2E8F3A'):g0,jg?hex('#1E6E32'):g1,vnoise(cx*.25,cy*.25,5)),.9+k);}
  else{const near=land(cx+7,cy)||land(cx-7,cy)||land(cx,cy+7)||land(cx,cy-7)||land(cx+4,cy+4)||land(cx-4,cy-4);col=shade(near?mix3(o1,sh,.65):mix3(o0,o1,vnoise(cx*.15,cy*.15,2)),.92+k);}
  const a=pos(lo,la,r),b=pos(lo+step,la,r),c=pos(lo+step,la+step,r),d=pos(lo,la+step,r);mb.tri(a,b,c,col,[0,0,0]);mb.tri(a,c,d,col,[0,0,0]);}
 return mb;}
function island(){const mb=new MB(),sand=hex('#EAD79A'),sand2=hex('#D9C27E'),gr=hex('#6DB93A');
 mb.lathe(0,0,0,[[-1.4,5.6],[-.2,7.2],[.4,7],[1,5.8]],14,(i,s)=>s%2?sand:sand2,gr);
 const add=(m,x,y,z,ry,sc)=>mb.merge(m,M.trs(x,y,z,ry,sc,sc,sc));
 add(MD.palm(3),-3.4,1,-.6,.3,.95);add(MD.palm(5),3.2,1,.4,1.2,1.05);add(MD.palm(7),-.4,1,-3.6,2.2,.85);add(MD.hut(),.4,.95,-.6,.35,.78);
 add(MD.campfire(),3.1,.95,3.1,0,.9);add(MD.rock(2,false),-5.3,.5,1.8,.7,1.1);add(MD.rock(1,true),5.6,.3,-1.8,2,.9);add(MD.rock(3,false),-2.6,.6,4.6,0,.8);add(MD.bush(1,true),-3.6,1,2.6,0,.9);add(MD.bush(2,false),5,1,2.2,0,.8);add(MD.crate(),-1.6,.95,3.1,.5,.8);
 add(MD.toolMesh('wooden_spear'),-4.6,1.9,-1.9,0,2.6);return mb;}
const ring=(r0,r1,y)=>{const mb=new MB(),n=40;for(let k=0;k<n;k++){const a0=k/n*6.2832,a1=(k+1)/n*6.2832,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);mb.quad([c0*r0,y,s0*r0],[c1*r0,y,s1*r0],[c1*r1,y,s1*r1],[c0*r1,y,s0*r1],[1,1,1],'up');}return mb;};
window.render=function(o){o=o||{};const cv=document.getElementById('c');cv.width=o.w||1024;cv.height=o.h||1024;const rd=new Renderer(cv),gl=rd.gl;
 const asp=cv.width/cv.height,fov=o.fov||.62,dist=o.dist||5.6,ox=o.ox||0,oy=o.oy||0;
 const eye=[ox,.7+oy,dist],tgt=[ox,-.05+oy,0],fw=[0,0,0];let f=[tgt[0]-eye[0],tgt[1]-eye[1],tgt[2]-eye[2]];const l=Math.hypot(f[0],f[1],f[2]);f=f.map(v=>v/l);let r=[-f[2],0,f[0]];const rl=Math.hypot(r[0],r[2]);r=[r[0]/rl,0,r[2]/rl];const up=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
 const cam={eye,fwd:f,right:r,up,fov,asp,vp:M.mul(M.persp(fov,asp,.5,60),M.look(eye[0],eye[1],eye[2],tgt[0],tgt[1],tgt[2]))};
 const sun=[-.5,.55,.68],sl=Math.hypot(...sun);const env={sun:sun.map(v=>v/sl),sunC:[1.3,1.12,.9],amb:[.34,.42,.6],gnd:[.1,.12,.2],fog:[.02,.04,.12],zen:[.015,.03,.13],hor:[.04,.16,.34],sunDisc:[1,.9,.7],night:1,fogD:0,sunS:1,lum:1,lights:[{p:[.6,-.5,1.9],c:[2,1.1,.4],r:2.2}]};
 rd.begin(env,cam,0);
 const G=rd.mesh(globe(o.lon||46,o.tilt===undefined?.3:o.tilt)),I=rd.mesh(island()),W1=rd.mesh(ring(0,10.5,0)),W2=rd.mesh(ring(8.2,9.6,0)),W3=rd.mesh(ring(10.2,11.3,0)),FL=rd.mesh(MD.flame()),S=rd.mesh((()=>{const m=new MB();m.ico(0,0,0,1,3,[1,1,1]);return m;})());
 gl.depthMask(false);rd.draw(S,M.trs(0,0,0,0,1.2,1.2,1.2),{unlit:1,tint:[.3,.65,1,1],alpha:.10});rd.draw(S,M.trs(0,0,0,0,1.11,1.11,1.11),{unlit:1,tint:[.4,.78,1,1],alpha:.2});rd.draw(S,M.trs(0,0,0,0,1.05,1.05,1.05),{unlit:1,tint:[.55,.85,1,1],alpha:.22});gl.depthMask(true);
 rd.draw(G,M.id());
 const gp=[0+(o.ix||0),-.74+(o.iy||0),1.25],sc=.07*(o.is||1),grp=M.trs(gp[0],gp[1],gp[2],.5,sc,sc,sc);
 rd.draw(W3,M.mul(grp,M.trs(0,-.7,0,0,1,1,1)),{unlit:1,tint:[.55,.95,.92,1],alpha:.35});rd.draw(W1,M.mul(grp,M.trs(0,-.55,0,0,1,1,1)),{unlit:1,tint:[.25,.85,.85,1],alpha:.78});rd.draw(W2,M.mul(grp,M.trs(0,-.5,0,0,1,1,1)),{unlit:1,tint:[1,1,1,1],alpha:.85});
 rd.draw(I,grp);rd.draw(FL,M.mul(grp,M.trs(3.1,1.05,3.1,0,1.1,1.3,1.1)),{unlit:1});
 const cl=[MD.cloud(2),MD.cloud(4)].map(c=>rd.mesh(c));rd.draw(cl[0],M.trs(-1.35,.35,1.6,0,.03,.024,.03),{unlit:1});rd.draw(cl[1],M.trs(1.25,.78,1.4,0,.024,.02,.024),{unlit:1});
 gl.finish();return 1;};
