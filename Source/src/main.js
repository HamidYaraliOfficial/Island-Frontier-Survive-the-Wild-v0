// main.js — boot sequence, main loop, Android lifecycle and the window.__ic bridge
import {G} from './game.js';
import {UI} from './ui.js';
import {A} from './audio.js';
const ic=window.__ic=window.__ic||{};ic.G=G;ic.UI=UI;ic.back=()=>{const r=UI.backNav();if(r==='exit'&&window.AndroidBridge&&window.AndroidBridge.exit)window.AndroidBridge.exit();return r;};
const bs=s=>{if(window.__boot)window.__boot.stage(s);};
let last=0,hudT=0;
function frame(ts){requestAnimationFrame(frame);if(!last)last=ts;const dt=Math.min(.05,(ts-last)/1000);last=ts;if(ic.manual)return;
 UI.poll();G.step(dt);G.render();hudT-=dt;if(hudT<=0){hudT=.1;UI.hud();}}
// test / tooling hooks
ic.step=(n,dt,poll)=>{for(let i=0;i<n;i++){if(poll)UI.poll();G.step(dt||.05);}};ic.render=()=>{G.render();UI.hud(true);};
ic.tp=(x,z,yaw)=>{const S=G.S;S.px=x;S.pz=z;S.py=G.W.groundH(x,z);if(yaw!==undefined){S.yaw=yaw;G.cam.yaw=yaw+Math.PI;}};
ic.give=(id,n)=>G.add(id,n,true);ic.setClock=h=>{G.S.clock=h;};
ic.spawn=(type,dx,dz)=>{const S=G.S,a=G.animals;const x=S.px+dx,z=S.pz+dz;const o={id:G.nextId++,type,x,z,y:G.W.hAt(x,z),yaw:0,hp:G.ANIMALS[type].hp,st:'idle',t:2,ph:0,tx:x,tz:z,hx:x,hz:z,cd:0,fl:0,dead:0,dt:0,sp:0,gone:0};a.push(o);return o;};
function boot(){bs('ui');const cv=document.getElementById('cv');UI.init();
 try{G.boot(cv,p=>{UI.loading(true,p);bs('world '+Math.round(p*100)+'%');},()=>{UI.loading(false);UI.setLang(G.cfg.lang,true);UI.menu();bs('ready');if(window.__boot)window.__boot.ready();requestAnimationFrame(frame);});}
 catch(e){if(window.__boot)window.__boot.fail(e);else throw e;}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode==='play')G.save();A.suspend();}else A.resume();});
window.addEventListener('pagehide',()=>{if(G.mode==='play')G.save();});
window.addEventListener('blur',()=>{if(G.mode==='play')G.save();});
boot();
