// engine.js — math, procedural low-poly mesh builder and a small WebGL1 renderer (no external libs)
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function rng(seed){let s=(seed>>>0)||1;return function(){s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
export function hash2(x,y,s){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
export function vnoise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 return lerp(lerp(hash2(ix,iy,s),hash2(ix+1,iy,s),u),lerp(hash2(ix,iy+1,s),hash2(ix+1,iy+1,s),u),v);}
export function fbm(x,y,s,o){o=o||4;let t=0,a=.5,f=1;for(let i=0;i<o;i++){t+=a*vnoise(x*f,y*f,s+i*17);f*=2;a*=.5;}return t;}
export const hex=h=>{const n=parseInt(h.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
export const mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];

export const M={
 id(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);},
 persp(f,a,n,r){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/a;o[5]=t;o[10]=(r+n)/(n-r);o[11]=-1;o[14]=2*r*n/(n-r);return o;},
 look(ex,ey,ez,cx,cy,cz){let zx=ex-cx,zy=ey-cy,zz=ez-cz,l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;
  let xx=zz,xz=-zx;l=Math.hypot(xx,xz)||1;xx/=l;xz/=l;const yx=zy*xz,yy=zz*xx-zx*xz,yz=-zy*xx;
  return new Float32Array([xx,yx,zx,0,0,yy,zy,0,xz,yz,zz,0,-(xx*ex+xz*ez),-(yx*ex+yy*ey+yz*ez),-(zx*ex+zy*ey+zz*ez),1]);},
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[r+4*k]*b[k+4*c];o[r+4*c]=s;}return o;},
 trs(px,py,pz,ry,sx,sy,sz,rx,rz){rx=rx||0;rz=rz||0;const cy=Math.cos(ry),sY=Math.sin(ry),cx=Math.cos(rx),sX=Math.sin(rx),cz=Math.cos(rz),sZ=Math.sin(rz);
  const rot=(x,y,z)=>{const a=cz*x-sZ*y,b=sZ*x+cz*y,b2=cx*b-sX*z,c2=sX*b+cx*z;return[cy*a+sY*c2,b2,-sY*a+cy*c2];};
  const X=rot(1,0,0),Y=rot(0,1,0),Z=rot(0,0,1);
  return new Float32Array([X[0]*sx,X[1]*sx,X[2]*sx,0,Y[0]*sy,Y[1]*sy,Y[2]*sy,0,Z[0]*sz,Z[1]*sz,Z[2]*sz,0,px,py,pz,1]);}
};

const T=(1+Math.sqrt(5))/2;
const IV=[[-1,T,0],[1,T,0],[-1,-T,0],[1,-T,0],[0,-1,T],[0,1,T],[0,-1,-T],[0,1,-T],[T,0,-1],[T,0,1],[-T,0,-1],[-T,0,1]].map(v=>{const l=Math.hypot(v[0],v[1],v[2]);return[v[0]/l,v[1]/l,v[2]/l];});
const IF=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];

// Triangle-soup mesh builder: flat-shaded, per-triangle colour
export class MB{
 constructor(){this.p=[];this.n=[];this.c=[];}
 tri(a,b,c,col,ref){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  if(ref==='up'){if(ny<0){nx=-nx;ny=-ny;nz=-nz;}}
  else if(ref){const mx=(a[0]+b[0]+c[0])/3-ref[0],my=(a[1]+b[1]+c[1])/3-ref[1],mz=(a[2]+b[2]+c[2])/3-ref[2];if(nx*mx+ny*my+nz*mz<0){nx=-nx;ny=-ny;nz=-nz;}}
  this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
  for(let i=0;i<3;i++){this.n.push(nx,ny,nz);this.c.push(col[0],col[1],col[2]);}return this;}
 quad(a,b,c,d,col,ref){this.tri(a,b,c,col,ref);this.tri(a,c,d,col,ref);return this;}
 // triangle with per-vertex colours (used for soft blob shadows)
 trig(a,b,c,ca,cb,cc){this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);for(let i=0;i<3;i++)this.n.push(0,1,0);this.c.push(ca[0],ca[1],ca[2],cb[0],cb[1],cb[2],cc[0],cc[1],cc[2]);return this;}
 box(cx,cy,cz,w,h,d,col,top){const x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2,z0=cz-d/2,z1=cz+d/2,ref=[cx,cy,cz];
  const P=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  const f=(i,j,k,l,c)=>this.quad(P[i],P[j],P[k],P[l],c,ref);
  f(0,1,2,3,col);f(5,4,7,6,col);f(4,0,3,7,shade(col,.9));f(1,5,6,2,shade(col,.9));f(3,2,6,7,top||col);f(4,5,1,0,shade(col,.6));return this;}
 // surface of revolution; rings=[[y,r,offX,offZ],...]; col may be fn(ringIndex,segIndex)
 lathe(cx,cy,cz,rings,seg,col,cap){
  for(let i=0;i<rings.length-1;i++){const A=rings[i],B=rings[i+1];
   for(let s=0;s<seg;s++){const a0=s/seg*6.2832,a1=(s+1)/seg*6.2832;
    const p00=[cx+(A[2]||0)+Math.cos(a0)*A[1],cy+A[0],cz+(A[3]||0)+Math.sin(a0)*A[1]],p10=[cx+(A[2]||0)+Math.cos(a1)*A[1],cy+A[0],cz+(A[3]||0)+Math.sin(a1)*A[1]];
    const p01=[cx+(B[2]||0)+Math.cos(a0)*B[1],cy+B[0],cz+(B[3]||0)+Math.sin(a0)*B[1]],p11=[cx+(B[2]||0)+Math.cos(a1)*B[1],cy+B[0],cz+(B[3]||0)+Math.sin(a1)*B[1]];
    const ref=[cx+((A[2]||0)+(B[2]||0))/2,cy+(A[0]+B[0])/2,cz+((A[3]||0)+(B[3]||0))/2],c=typeof col==='function'?col(i,s):col;
    if(B[1]<1e-4)this.tri(p00,p10,p01,c,ref);else if(A[1]<1e-4)this.tri(p00,p11,p01,c,ref);else this.quad(p00,p10,p11,p01,c,ref);}}
  if(cap){const L=rings[rings.length-1],ctr=[cx+(L[2]||0),cy+L[0],cz+(L[3]||0)];
   for(let s=0;s<seg;s++){const a0=s/seg*6.2832,a1=(s+1)/seg*6.2832;this.tri(ctr,[ctr[0]+Math.cos(a0)*L[1],ctr[1],ctr[2]+Math.sin(a0)*L[1]],[ctr[0]+Math.cos(a1)*L[1],ctr[1],ctr[2]+Math.sin(a1)*L[1]],cap,'up');}}
  return this;}
 ico(cx,cy,cz,r,sub,col,o){o=o||{};const sx=o.sx||1,sy=o.sy||1,sz=o.sz||1,disp=o.disp||0,seed=o.seed||0,jit=o.jit||0;
  let faces=IF.map(f=>f.map(i=>IV[i]));
  for(let s=0;s<sub;s++){const nf=[];const m=(p,q)=>{const v=[p[0]+q[0],p[1]+q[1],p[2]+q[2]],l=Math.hypot(v[0],v[1],v[2]);return[v[0]/l,v[1]/l,v[2]/l];};
   for(const f of faces){const a=f[0],b=f[1],c=f[2],ab=m(a,b),bc=m(b,c),ca=m(c,a);nf.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]);}faces=nf;}
  const grad=Array.isArray(col[0]);
  const P=v=>{const k=1+(disp?(hash2(Math.round(v[0]*97),Math.round(v[1]*97),seed+Math.round(v[2]*97))-.5)*2*disp:0);return[cx+v[0]*r*sx*k,cy+v[1]*r*sy*k,cz+v[2]*r*sz*k];};
  for(const f of faces){const yy=(f[0][1]+f[1][1]+f[2][1])/3;let c=grad?mix3(col[0],col[1],clamp(yy*.5+.5,0,1)):col;
   if(jit)c=shade(c,1+(hash2(Math.round(f[0][0]*50),Math.round(f[1][2]*50),seed+7)-.5)*2*jit);
   this.tri(P(f[0]),P(f[1]),P(f[2]),c,[cx,cy,cz]);}
  return this;}
 merge(o,m){const n=o.p.length/3;
  for(let i=0;i<n;i++){let x=o.p[i*3],y=o.p[i*3+1],z=o.p[i*3+2],nx=o.n[i*3],ny=o.n[i*3+1],nz=o.n[i*3+2];
   if(m){const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];
    const NX=m[0]*nx+m[4]*ny+m[8]*nz,NY=m[1]*nx+m[5]*ny+m[9]*nz,NZ=m[2]*nx+m[6]*ny+m[10]*nz,l=Math.hypot(NX,NY,NZ)||1;x=X;y=Y;z=Z;nx=NX/l;ny=NY/l;nz=NZ/l;}
   this.p.push(x,y,z);this.n.push(nx,ny,nz);this.c.push(o.c[i*3],o.c[i*3+1],o.c[i*3+2]);}return this;}
}

// ---------------- shaders ----------------
const VS=`attribute vec3 aP,aN,aC;uniform mat4 uVP,uM;varying vec3 vN,vC,vW;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=(uM*vec4(aN,0.)).xyz;vC=aC;gl_Position=uVP*w;}`;
const PREC=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
const FS=PREC+`varying vec3 vN,vC,vW;uniform vec3 uSun,uSunC,uAmb,uGnd,uFog,uEye,uLP[3],uLC[3];uniform float uLR[3],uFogD,uUnlit,uAlpha,uSh;uniform vec4 uTint;
void main(){float dist=length(vW-uEye);float f=clamp(1.-exp(-pow(dist*uFogD,2.)),0.,1.);
 if(uSh>.5){gl_FragColor=vec4(0.,.03,.07,vC.r*uAlpha*(1.-f));return;}
 vec3 n=normalize(vN);float hh=n.y*.5+.5;
 vec3 l=mix(uGnd,uAmb,hh)+uSunC*max(dot(n,uSun),0.);
 for(int i=0;i<3;i++){vec3 d=uLP[i]-vW;float q=clamp(1.-length(d)/uLR[i],0.,1.);l+=uLC[i]*q*q*(.3+.7*max(dot(n,normalize(d)),0.));}
 vec3 col=mix(vC*l,vC*1.15,uUnlit);col=mix(col,uTint.rgb,uTint.a);col=mix(col,uFog,f);gl_FragColor=vec4(col,uAlpha);}`;
const WVS=`attribute vec3 aW;uniform mat4 uVP;uniform float uT;varying vec3 vW;varying float vD;
void main(){float y=sin(aW.x*.45+uT*1.1)*.05+sin(aW.y*.38+uT*.9)*.05+sin((aW.x+aW.y)*.22+uT*.6)*.06;vW=vec3(aW.x,y,aW.y);vD=aW.z;gl_Position=uVP*vec4(vW,1.);}`;
const WFS=PREC+`varying vec3 vW;varying float vD;uniform vec3 uSun,uSunC,uFog,uEye,uSky;uniform float uT,uFogD,uSunS,uLum;
void main(){vec3 sh=vec3(.36,.9,.84),dp=vec3(.03,.36,.62);float t=smoothstep(0.,7.,vD);vec3 col=mix(sh,dp,t)*uLum;vec2 w=vW.xz;
 vec3 n=normalize(vec3(-(cos(w.x*.55+uT*1.1)*.06+cos((w.x+w.y)*.3+uT*1.3)*.05),1.,-(cos(w.y*.47+uT*.9)*.06+cos((w.x-w.y)*.33+uT*.7)*.05)));
 vec3 v=normalize(uEye-vW);float fr=pow(1.-max(dot(n,v),0.),3.);col=mix(col,uSky,fr*.55);
 float sp=pow(max(dot(n,normalize(uSun+v)),0.),120.)*uSunS;col+=uSunC*sp;
 float foam=smoothstep(.6,.0,vD+.18*sin(uT*1.3+w.x*.35+w.y*.27));col=mix(col,vec3(1.)*uLum,foam*.85);
 float dist=length(vW-uEye);float f=clamp(1.-exp(-pow(dist*uFogD,2.)),0.,1.);col=mix(col,uFog,f);
 float a=mix(.5,.97,smoothstep(0.,4.5,vD));a=max(a,foam);gl_FragColor=vec4(col,a);}`;
const SVS=`attribute vec2 aP;varying vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,.999,1.);}`;
const SFS=PREC+`varying vec2 vP;uniform vec3 uCR,uCU,uCF,uSun,uZen,uHor,uSunC;uniform float uTan,uAsp,uNight;
float hs(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 d=normalize(uCF+uCR*vP.x*uTan*uAsp+uCU*vP.y*uTan);float h=pow(clamp(d.y,0.,1.),.55);vec3 col=mix(uHor,uZen,h);
 if(d.y<0.)col=mix(uHor,uHor*.92,clamp(-d.y*4.,0.,1.));float s=max(dot(d,uSun),0.);col+=uSunC*(pow(s,900.)*3.+pow(s,10.)*.22);
 if(uNight>.01){vec3 g=floor(d*230.);col+=vec3(step(.9975,hs(g))*clamp(d.y*3.,0.,1.)*uNight);}gl_FragColor=vec4(col,1.);}`;

export class Renderer{
 constructor(cv){
  const o={antialias:true,alpha:false,powerPreference:'high-performance'};
  const gl=this.gl=cv.getContext('webgl',o)||cv.getContext('experimental-webgl',o);
  if(!gl)throw new Error('WebGL not supported');
  this.cv=cv;this.pm=this.prog(VS,FS,['aP','aN','aC']);this.pw=this.prog(WVS,WFS,['aW']);this.ps=this.prog(SVS,SFS,['aP']);
  gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  this.sky=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.sky);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  this.dyn=gl.createBuffer();this.last=null;this.draws=0;this.dirty=false;
 }
 prog(vs,fs,attrs){const gl=this.gl,mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error('Shader: '+gl.getShaderInfoLog(h));return h;};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));attrs.forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Link: '+gl.getProgramInfoLog(p));p.u={};return p;}
 u(p,n){const v=p.u[n];return v!==undefined?v:(p.u[n]=this.gl.getUniformLocation(p,n));}
 arrays(n){const gl=this.gl;for(let i=0;i<3;i++){if(i<n)gl.enableVertexAttribArray(i);else gl.disableVertexAttribArray(i);}}
 mesh(mb){const gl=this.gl,n=mb.p.length/3,a=new Float32Array(n*9);let r=0;
  for(let i=0;i<n;i++){const x=mb.p[i*3],y=mb.p[i*3+1],z=mb.p[i*3+2];a[i*9]=x;a[i*9+1]=y;a[i*9+2]=z;a[i*9+3]=mb.n[i*3];a[i*9+4]=mb.n[i*3+1];a[i*9+5]=mb.n[i*3+2];a[i*9+6]=mb.c[i*3];a[i*9+7]=mb.c[i*3+1];a[i*9+8]=mb.c[i*3+2];r=Math.max(r,Math.hypot(x,y,z));}
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return{b,n,r};}
 wmesh(arr){const gl=this.gl,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);return{b,n:arr.length/3};}
 // env: lighting/sky parameters, cam: {eye,fwd,right,up,vp,fov,asp}
 begin(env,cam,time){const gl=this.gl,cv=this.cv;this.env=env;this.cam=cam;this.time=time;this.draws=0;
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(env.fog[0],env.fog[1],env.fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const p=this.ps;gl.useProgram(p);this.arrays(1);gl.bindBuffer(gl.ARRAY_BUFFER,this.sky);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const U=(n,v)=>gl.uniform3fv(this.u(p,n),v);U('uCR',cam.right);U('uCU',cam.up);U('uCF',cam.fwd);U('uSun',env.sun);U('uZen',env.zen);U('uHor',env.hor);U('uSunC',env.sunDisc);
  gl.uniform1f(this.u(p,'uTan'),Math.tan(cam.fov/2));gl.uniform1f(this.u(p,'uAsp'),cam.asp);gl.uniform1f(this.u(p,'uNight'),env.night);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);this.useMain(env.fogD);}
 useMain(fogD){const gl=this.gl,p=this.pm,env=this.env;gl.useProgram(p);this.arrays(3);const f=(n,v)=>gl.uniform3fv(this.u(p,n),v);
  gl.uniformMatrix4fv(this.u(p,'uVP'),false,this.cam.vp);f('uSun',env.sun);f('uSunC',env.sunC);f('uAmb',env.amb);f('uGnd',env.gnd);f('uFog',env.fog);f('uEye',this.cam.eye);
  gl.uniform1f(this.u(p,'uFogD'),fogD);const lp=new Float32Array(9),lc=new Float32Array(9),lr=new Float32Array([1,1,1]);
  (env.lights||[]).slice(0,3).forEach((L,i)=>{lp.set(L.p,i*3);lc.set(L.c,i*3);lr[i]=L.r;});gl.uniform3fv(this.u(p,'uLP'),lp);gl.uniform3fv(this.u(p,'uLC'),lc);gl.uniform1fv(this.u(p,'uLR'),lr);
  gl.uniform4f(this.u(p,'uTint'),0,0,0,0);gl.uniform1f(this.u(p,'uAlpha'),1);gl.uniform1f(this.u(p,'uUnlit'),0);gl.uniform1f(this.u(p,'uSh'),0);gl.disable(gl.BLEND);this.last=null;this.dirty=false;}
 draw(m,mat,o){const gl=this.gl,p=this.pm;o=o||{};
  if(this.last!==m){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(2,3,gl.FLOAT,false,36,24);this.last=m;}
  gl.uniformMatrix4fv(this.u(p,'uM'),false,mat);
  const sp=o.unlit||o.alpha!==undefined||o.tint||o.sh;
  if(sp||this.dirty){gl.uniform1f(this.u(p,'uUnlit'),o.unlit||0);gl.uniform1f(this.u(p,'uAlpha'),o.alpha===undefined?1:o.alpha);gl.uniform1f(this.u(p,'uSh'),o.sh||0);
   const t=o.tint||[0,0,0,0];gl.uniform4f(this.u(p,'uTint'),t[0],t[1],t[2],t[3]);
   if((o.alpha!==undefined&&o.alpha<1)||o.sh)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);this.dirty=!!sp;}
  gl.drawArrays(gl.TRIANGLES,0,m.n);this.draws++;}
 water(m,far){const gl=this.gl,p=this.pw,env=this.env,cam=this.cam;gl.useProgram(p);this.arrays(1);gl.enable(gl.BLEND);gl.depthMask(false);
  gl.uniformMatrix4fv(this.u(p,'uVP'),false,cam.vp);const f=(n,v)=>gl.uniform3fv(this.u(p,n),v);f('uSun',env.sun);f('uSunC',env.sunC);f('uFog',env.fog);f('uEye',cam.eye);f('uSky',env.hor);
  gl.uniform1f(this.u(p,'uT'),this.time);gl.uniform1f(this.u(p,'uFogD'),env.fogD);gl.uniform1f(this.u(p,'uSunS'),env.sunS);gl.uniform1f(this.u(p,'uLum'),env.lum);
  for(const w of [m,far]){gl.bindBuffer(gl.ARRAY_BUFFER,w.b);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.drawArrays(gl.TRIANGLES,0,w.n);}
  gl.depthMask(true);this.useMain(env.fogD);}
 lines(arr,alpha){const gl=this.gl,p=this.pm;gl.bindBuffer(gl.ARRAY_BUFFER,this.dyn);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(2,3,gl.FLOAT,false,36,24);this.last=null;
  gl.uniformMatrix4fv(this.u(p,'uM'),false,M.id());gl.uniform1f(this.u(p,'uUnlit'),1);gl.uniform1f(this.u(p,'uAlpha'),alpha);gl.enable(gl.BLEND);gl.depthMask(false);
  gl.drawArrays(gl.LINES,0,arr.length/9);gl.depthMask(true);gl.uniform1f(this.u(p,'uUnlit'),0);gl.uniform1f(this.u(p,'uAlpha'),1);gl.disable(gl.BLEND);}
}
