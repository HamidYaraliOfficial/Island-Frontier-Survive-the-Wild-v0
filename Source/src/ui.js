// ui.js — DOM HUD, touch/keyboard input, menus and panels (RTL-aware, fa/en)
import {G} from './game.js';
import {ITEMS,RECIPES,QUESTS,BUILDS,STR,ICONS,POI_NAMES} from './data.js';
import {A} from './audio.js';
import {clamp} from './engine.js';
let L='fa';const $=s=>document.querySelector(s);
export const t=(k,...a)=>{let s=STR[L][k]!==undefined?STR[L][k]:(STR.en[k]!==undefined?STR.en[k]:k);a.forEach((v,i)=>{s=s.replace('{'+i+'}',v);});return s;};
const nd=x=>{x=String(x);return L==='fa'?x.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]):x;};
const ic=(id,sz)=>'<svg viewBox="0 0 24 24" width="'+(sz||26)+'" height="'+(sz||26)+'">'+(ICONS[id]||'<circle cx="12" cy="12" r="6" fill="#999"/>')+'</svg>';
const nm=id=>ITEMS[id]?ITEMS[id].n[L]:(BUILDS[id]?BUILDS[id].n[L]:id);
const BD={campfire:['گرما، نور و پختن گوشت.','Warmth, light and cooking.'],small_shelter:['پناهگاه سریع از چوب و برگ.','A quick shelter of wood and leaves.'],storage_box:['برای نگه‌داری وسایل.','Stores your belongings.'],water_collector:['آب باران جمع می‌کند؛ بنوش.','Collects rain water; drink from it.'],
 foundation:['پایهٔ خانه؛ روی شبکهٔ ۳ متری جفت می‌شود.','House base; snaps to a 3 m grid.'],wall:['دیوار؛ به لبهٔ پی می‌چسبد.','Wall; snaps to a foundation edge.'],door_wall:['دیوار با درگاه.','Wall with a doorway.'],roof:['سقف؛ روی پی دیوارداری که ساخته‌ای.','Roof for a walled foundation.']};
const rd=r=>r.build?BD[r.id][L==='fa'?0:1]:ITEMS[r.out].d[L];
const tx=(o)=>o[L];
let root,panel=null,pName=null,pArg=null,pFrom=null,selSlot=-1,joy={id:null,cx:0,cy:0},camP={id:null,x:0,y:0},keys={},toasts=[],tabCraft='tools',mapZ=1,confirmDel=-1,openBox=null;
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e;};
export const UI={t,
 init(){root=$('#ui');this.build();this.bindInput();
  G.on('toast',(k,a,b)=>this.toast(t(k,a,b)));G.on('float',f=>this.float(f));G.on('hurt',()=>{const h=$('#hurt');h.style.opacity=.55;setTimeout(()=>h.style.opacity=0,220);});
  G.on('inv',()=>{if(panel&&(pName==='inv'||pName==='craft'))this.open(pName,pArg,true);this.hud(true);});G.on('quest',()=>this.hud(true));
  G.on('dead',()=>{$('#dead').style.display='flex';});G.on('ending',()=>{$('#end').style.display='flex';G.paused=true;});
  G.on('openBox',b=>{openBox=b;this.open('inv',b);});G.on('build',id=>{$('#bbar').style.display=id?'flex':'none';this.hud(true);});G.on('state',()=>{L=G.S.lang||L;this.setLang(L,true);});
  window.addEventListener('resize',()=>this.fit());this.fit();},
 fit(){document.documentElement.style.fontSize=clamp(Math.min(innerHeight/26,innerWidth/50),10,40)+'px';},
 setLang(l,keep){L=l;G.cfg.lang=l;if(G.S)G.S.lang=l;G.saveCfg();document.documentElement.dir=l==='fa'?'rtl':'ltr';document.documentElement.lang=l;this.build();if(panel&&!keep)this.open(pName,pArg,true);if(G.mode==='menu')this.menu();},
 build(){root.innerHTML='';
  root.innerHTML=
  '<div id="hud"><div id="lcol"><div id="stats"><div id="lvl"></div><div class="bar hp"><i></i><b></b></div><div class="bar hun"><i></i><b></b></div><div class="bar thi"><i></i><b></b></div><div class="bar sta"><i></i><b></b></div></div>'+
  '<div id="quest"></div></div><div id="clock"></div><div id="menuBtns"></div>'+
  '<div id="joy"><div id="knob"></div></div><div id="acts"><button id="bAtk" class="rb big"></button><button id="bAct" class="rb act"></button><button id="bJump" class="rb"></button><button id="bSpr" class="rb"></button><button id="bExtra" class="rb ex"></button></div>'+
  '<div id="qb"></div><div id="bbar"><button id="bRot"></button><button id="bPlace"></button><button id="bCancel"></button><span id="bInfo"></span></div><div id="toasts"></div><div id="floats"></div><div id="prog"><i></i><span></span></div></div>'+
  '<div id="hurt"></div><div id="dead" class="ov"><div class="card"><h2 id="dT"></h2><button id="dB" class="btn"></button></div></div><div id="end" class="ov"><div class="card"><h2 id="eT"></h2><p id="eB"></p><button id="eK" class="btn"></button></div></div>'+
  '<div id="menu" class="ov"></div><div id="panel" class="ov"></div><div id="loading" class="ov"><div class="card"><img src="icon.png" width="96" height="96" alt=""><h3 id="lT"></h3><div class="lbar"><i id="lI"></i></div></div></div>';
  const mb=$('#menuBtns');[['inv','inv'],['craft','craft'],['build','build'],['map','map'],['quests','quests'],['pause','pause']].forEach(a=>{const b=el('button','mb',this.mbIcon(a[0]));b.title=t(a[1]);b.onclick=()=>{A.init();A.sfx('ui');if(a[0]==='build'){this.open('craft','build');}else this.open(a[0]);};mb.appendChild(b);});
  $('#bAtk').innerHTML=ic('stone_axe',30);$('#bJump').innerHTML='<span>▲</span>';$('#bSpr').innerHTML='<span>»</span>';$('#bAct').innerHTML='<span></span>';$('#bExtra').textContent=t('a_dismantle');
  const hold=(id,fn)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();A.init();A.resume();fn(1);});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>fn(0)));};
  hold('#bAtk',v=>{G.input.atk=v;});hold('#bAct',v=>{G.input.act=v;});hold('#bJump',v=>{if(v)G.input.jump=1;});hold('#bSpr',v=>{G.input.sprint=v;});
  $('#bExtra').onclick=()=>{if(G.bTarget)G.dismantle(G.bTarget);};
  $('#bRot').textContent=t('rotate');$('#bPlace').textContent=t('place');$('#bCancel').textContent=t('cancel');$('#bRot').onclick=()=>G.rotBuild();$('#bPlace').onclick=()=>G.placeBuild();$('#bCancel').onclick=()=>G.stopBuild();
  $('#dT').textContent=t('died');$('#dB').textContent=t('respawn');$('#dB').onclick=()=>{$('#dead').style.display='none';G.respawn();};
  $('#eT').textContent=t('endT');$('#eB').textContent=t('endB');$('#eK').textContent=t('keepPlaying');$('#eK').onclick=()=>{$('#end').style.display='none';G.paused=false;};$('#lT').textContent=t('loading');
  const q=$('#qb');for(let i=0;i<5;i++){const s=el('div','qs');s.onclick=()=>{A.init();G.qbUse(i);};q.appendChild(s);}
  $('#hud').style.display=G.mode==='play'||G.mode==='dead'?'block':'none';},
 mbIcon(k){const m={inv:'<path d="M7 8a5 5 0 0110 0v1h2v11H5V9h2z" fill="#e9c47a"/><rect x="8" y="13" width="8" height="4" fill="#8a5a34"/>',craft:'<path d="M4 20L14 10M12 5l3-2 4 4-2 3z" stroke="#e9c47a" stroke-width="2.4" fill="#cfcac0"/>',build:'<polygon points="3,12 12,4 21,12" fill="#d9a441"/><rect x="6" y="12" width="12" height="8" fill="#b98a55"/><rect x="10" y="14" width="4" height="6" fill="#4a2f1a"/>',
  map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#9ccf7b"/><circle cx="14" cy="11" r="3" fill="#d6402f"/>',quests:'<rect x="5" y="3" width="14" height="18" rx="2" fill="#f4e4b8"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#8a5a34" stroke-width="1.6"/>',pause:'<rect x="6" y="5" width="4" height="14" fill="#fff"/><rect x="14" y="5" width="4" height="14" fill="#fff"/>'};
  return '<svg viewBox="0 0 24 24" width="24" height="24">'+m[k]+'</svg>';},
 toast(s){const c=$('#toasts');if(!c)return;const d=el('div','toast',s);c.appendChild(d);setTimeout(()=>{d.style.opacity=0;setTimeout(()=>d.remove(),400);},2800);while(c.children.length>4)c.firstChild.remove();},
 float(f){const c=$('#floats');if(!c||!G.S)return;const p=G.project(G.S.px,G.S.py+2.2,G.S.pz);if(!p)return;const d=el('div','fl'+(f.good?' good':''),f.txt);d.style.left=(p.x+(Math.random()-.5)*60)+'px';d.style.top=p.y+'px';c.appendChild(d);setTimeout(()=>d.remove(),1200);},
 // ---------- HUD ----------
 hud(force){if(G.mode!=='play'&&G.mode!=='dead')return;const S=G.S,P=G.P;
  const set=(c,v,max,txt)=>{const b=$('.bar.'+c);b.firstChild.style.width=clamp(v/max*100,0,100)+'%';b.lastChild.textContent=txt+' '+nd(Math.ceil(v));b.className='bar '+c+(v/max<.25?' low':'');};
  set('hp',S.hp,S.hpMax,t('hp'));set('hun',S.hun,100,t('hun'));set('thi',S.thi,100,t('thi'));set('sta',S.sta,100,t('sta'));
  $('#lvl').innerHTML='<b>'+t('lvl')+' '+nd(S.lvl)+'</b><span class="xp"><i style="width:'+(S.xp/G.need(S.lvl)*100)+'%"></i></span>'+(S.poison>0?'<em class="pz">☠</em>':'');
  const h=Math.floor(S.clock),m=Math.floor((S.clock-h)*60),cy=G.cam.yaw,deg=((-cy*180/Math.PI)%360+360)%360,dir=[['N','شمال'],['E','شرق'],['S','جنوب'],['W','غرب']][Math.round(deg/90)%4],w=S.rain>.3?t('rainy'):(S.clock>19.2||S.clock<5.4?t('night'):t('clear'));
  $('#clock').innerHTML=t('day')+' '+nd(S.day)+' • '+nd((h<10?'0':'')+h+':'+(m<10?'0':'')+m)+' • '+w+'<br><small>'+dir[L==='fa'?1:0]+' • X '+nd(Math.round(S.px))+'  Z '+nd(Math.round(S.pz))+'</small>';
  const q=QUESTS[S.q];if(q){const p=G.qProg(q);$('#quest').innerHTML='<b>'+q.t[L]+'</b><br><span>'+q.d[L]+'</span> <em>'+nd(p[0])+'/'+nd(p[1])+'</em>';}else $('#quest').innerHTML='<b>✓</b>';
  const tg=G.target,ab=$('#bAct');ab.firstChild.textContent=tg?t(tg.label):'—';ab.className='rb act'+(tg?' on':'');$('#bExtra').style.display=G.bTarget&&!G.build?'block':'none';
  const T=G.toolDef();$('#bAtk').innerHTML=S.hand?ic(S.hand,30):'<span>✊</span>';
  const qs=document.querySelectorAll('.qs');qs.forEach((e,i)=>{const id=S.qb[i];e.innerHTML=(id?ic(id,30)+'<i>'+nd(G.count(id))+'</i>':'')+'<u>'+nd(i+1)+'</u>';e.className='qs'+(id&&S.hand===id?' eq':'');});
  const pg=$('#prog');if(P.craft){pg.style.display='block';pg.firstChild.style.width=(P.craft.t/P.craft.T*100)+'%';pg.lastChild.textContent=nm(P.craft.id);}else pg.style.display='none';
  if(G.build){const b=G.build;$('#bInfo').textContent=nm(b.id)+' — '+t(b.why);$('#bInfo').style.color=b.valid?'#9dff9d':'#ffb0a0';$('#bPlace').disabled=!b.valid;}},
 // ---------- input ----------
 bindInput(){const tc=$('#touch');
  tc.addEventListener('pointerdown',e=>{if(G.mode!=='play'||G.paused)return;A.init();A.resume();const left=e.clientX<innerWidth*.42&&e.clientY>innerHeight*.2;
   if(left&&joy.id===null){joy.id=e.pointerId;joy.cx=e.clientX;joy.cy=e.clientY;const j=$('#joy');j.style.left=(e.clientX-j.offsetWidth/2)+'px';j.style.top=(e.clientY-j.offsetHeight/2)+'px';j.style.bottom='auto';j.classList.add('on');}
   else if(!left&&camP.id===null){camP.id=e.pointerId;camP.x=e.clientX;camP.y=e.clientY;}try{tc.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();});
  tc.addEventListener('pointermove',e=>{if(e.pointerId===joy.id){const R=innerHeight*.12;let dx=e.clientX-joy.cx,dy=e.clientY-joy.cy;const l=Math.hypot(dx,dy);if(l>R){dx=dx/l*R;dy=dy/l*R;}G.input.jx=dx/R;G.input.jy=-dy/R;const k=$('#knob');k.style.transform='translate('+dx+'px,'+dy+'px)';}
   else if(e.pointerId===camP.id){const s=G.cfg.sens;G.cam.yaw-=(e.clientX-camP.x)*.0055*s;G.cam.pitch=clamp(G.cam.pitch+(e.clientY-camP.y)*.004*s,.1,1.25);camP.x=e.clientX;camP.y=e.clientY;}});
  const up=e=>{if(e.pointerId===joy.id){joy.id=null;G.input.jx=0;G.input.jy=0;$('#knob').style.transform='';const j=$('#joy');j.classList.remove('on');j.style.left='';j.style.top='';j.style.bottom='';}if(e.pointerId===camP.id)camP.id=null;};
  tc.addEventListener('pointerup',up);tc.addEventListener('pointercancel',up);
  const km={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
  addEventListener('keydown',e=>{if(e.repeat&&!km[e.code])return;if(km[e.code])keys[km[e.code]]=1;A.init();A.resume();if(e.code==='ShiftLeft'||e.code==='ShiftRight')G.input.sprint=1;
   if(G.mode!=='play'&&G.mode!=='menu'&&G.mode!=='dead')return;
   if(e.code==='Space'){G.input.jump=1;e.preventDefault();}else if(e.code==='KeyE')G.input.act=1;else if(e.code==='KeyF')G.input.atk=1;
   else if(G.mode==='play'){if(e.code==='KeyI')this.toggle('inv');else if(e.code==='KeyC')this.toggle('craft');else if(e.code==='KeyB')this.toggle('craft','build');else if(e.code==='KeyM')this.toggle('map');else if(e.code==='KeyQ')this.toggle('quests');else if(e.code==='KeyR')G.rotBuild();else if(e.code==='Enter')G.placeBuild();else if(/^Digit[1-5]$/.test(e.code))G.qbUse(+e.code[5]-1);}
   if(e.code==='Escape')window.__ic.back();});
  addEventListener('keyup',e=>{if(km[e.code])keys[km[e.code]]=0;if(e.code==='ShiftLeft'||e.code==='ShiftRight')G.input.sprint=0;if(e.code==='KeyE')G.input.act=0;if(e.code==='KeyF')G.input.atk=0;});
  tc.addEventListener('contextmenu',e=>e.preventDefault());},
 poll(){const I=G.input;if(G.paused||G.mode!=='play'){I.mx=0;I.my=0;return;}I.mx=(I.jx||0)+(keys.r?1:0)-(keys.l?1:0);I.my=(I.jy||0)+(keys.u?1:0)-(keys.d?1:0);},
 toggle(n,a){if(panel&&pName===n&&pArg===a)this.close();else if(!panel)this.open(n,a);},
 // ---------- panels ----------
 close(){panel=null;pName=null;openBox=null;const p=$('#panel');p.style.display='none';p.innerHTML='';if(G.mode==='play'&&!($('#end').style.display==='flex'))G.paused=false;},
 head(title,back){return '<div class="ph"><h2>'+title+'</h2><button class="x" data-x="1">'+(back?'‹':'×')+'</button></div>';},
 open(n,a,keep){const p=$('#panel');panel=p;pName=n;pArg=a;if(G.mode==='play')G.paused=true;p.style.display='flex';p.innerHTML='';const c=el('div','pc '+n);p.appendChild(c);
  const fn={inv:this.pInv,craft:this.pCraft,map:this.pMap,quests:this.pQuests,pause:this.pPause,settings:this.pSettings,slots:this.pSlots,credits:this.pCredits}[n];fn.call(this,c,a);
  const x=c.querySelector('[data-x]');if(x)x.onclick=()=>{A.sfx('ui');window.__ic.back();};},
 pInv(c){const S=G.S;let sel=this._sel!==undefined?this._sel:-1;if(sel>=0&&!S.inv[sel])sel=-1;
  c.innerHTML=this.head(openBox?t('boxT'):t('invT'))+'<div class="pb"><div class="col"><div class="grid g9" id="ig"></div><div class="row"><button class="btn sm" id="sort">'+t('sort')+'</button><span class="hint">'+t('eq')+': '+(S.hand?nm(S.hand):t('weaponHand'))+'</span></div></div><div class="col side" id="side"></div></div>';
  const slot=(s,i,from)=>{const d=el('div','slot'+(from==='inv'&&i===sel?' sel':'')+(s&&from==='inv'&&S.hand===s.id?' eq':''));if(s){d.innerHTML=ic(s.id,32)+(s.n>1?'<i>'+nd(s.n)+'</i>':'')+(s.d!==undefined&&ITEMS[s.id].tool?'<u style="width:'+(s.d/ITEMS[s.id].tool.dur*100)+'%"></u>':'');}
   d.onclick=()=>{A.sfx('ui');if(openBox)G.boxMove(openBox,from,i);else{UI._sel=from==='inv'?i:-1;UI.open('inv',undefined,true);}};return d;};
  const g=c.querySelector('#ig');S.inv.forEach((s,i)=>g.appendChild(slot(s,i,'inv')));c.querySelector('#sort').onclick=()=>{this._sel=-1;G.sortInv();};
  const sd=c.querySelector('#side');
  if(openBox){sd.innerHTML='<h3>'+t('boxT')+'</h3><div class="hint">'+t('tapMove')+'</div><div class="grid g6" id="bg"></div>';const bg=sd.querySelector('#bg');openBox.inv.forEach((s,i)=>bg.appendChild(slot(s,i,'box')));}
  else if(sel>=0){const s=S.inv[sel],it=ITEMS[s.id];sd.innerHTML='<div class="big">'+ic(s.id,56)+'</div><h3>'+it.n[L]+'</h3><p>'+it.d[L]+'</p>'+(s.d!==undefined?'<p class="hint">'+t('durab')+': '+nd(Math.ceil(s.d))+'</p>':'')+'<div class="acts2"></div>';
   const ac=sd.querySelector('.acts2'),add=(txt,fn)=>{const b=el('button','btn sm',txt);b.onclick=()=>{A.sfx('ui');fn();UI.open('inv',undefined,true);};ac.appendChild(b);};
   if(it.use)add(t('use'),()=>G.useSlot(sel));if(it.tool)add(S.hand===s.id?t('unequip'):t('equip'),()=>G.equip(s.id));if(it.use||it.tool)add(t('pin'),()=>G.pin(s.id));add(t('drop'),()=>{G.drop(sel);UI._sel=-1;});}
  else sd.innerHTML='<p class="hint">'+t('tapMove')+'</p><div class="kv"><span>'+t('hp')+'</span><b>'+nd(Math.ceil(S.hp))+'/'+nd(S.hpMax)+'</b></div><div class="kv"><span>'+t('hun')+'</span><b>'+nd(Math.ceil(S.hun))+'</b></div><div class="kv"><span>'+t('thi')+'</span><b>'+nd(Math.ceil(S.thi))+'</b></div><div class="kv"><span>'+t('lvl')+'</span><b>'+nd(S.lvl)+'</b></div>';},
 pCraft(c,tab){if(tab)tabCraft=tab;const S=G.S,list=RECIPES.filter(r=>r.cat===tabCraft);let sel=this._rs&&list.find(r=>r.id===this._rs)?this._rs:list[0].id;
  c.innerHTML=this.head(tabCraft==='build'?t('buildT'):t('craft'))+'<div class="tabs">'+['tools','survival','build'].map(k=>'<button class="tab'+(k===tabCraft?' on':'')+'" data-t="'+k+'">'+t(k==='build'?'buildT':k)+'</button>').join('')+'</div><div class="pb"><div class="col list" id="rl"></div><div class="col side" id="rs"></div></div>';
  c.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{A.sfx('ui');UI._rs=null;UI.open('craft',b.dataset.t,true);});
  const rl=c.querySelector('#rl');list.forEach(r=>{const lock=S.lvl<r.lvl,d=el('div','ri'+(r.id===sel?' sel':'')+(lock?' lock':''),ic(r.build||r.out,34)+'<span>'+nm(r.build||r.out)+(lock?' <em>'+t('locked')+' '+nd(r.lvl)+'</em>':'')+'</span>');d.onclick=()=>{A.sfx('ui');UI._rs=r.id;UI.open('craft',undefined,true);};rl.appendChild(d);});
  const r=RECIPES.find(x=>x.id===sel),rs=c.querySelector('#rs'),lock=S.lvl<r.lvl,can=!lock&&G.afford(r.cost);
  rs.innerHTML='<div class="big">'+ic(r.build||r.out,56)+'</div><h3>'+nm(r.build||r.out)+'</h3><p>'+rd(r)+'</p><div class="costs">'+Object.keys(r.cost).map(k=>{const h=G.count(k),ok=h>=r.cost[k];return '<div class="cost'+(ok?'':' no')+'">'+ic(k,22)+'<span>'+nm(k)+'</span><b>'+nd(h)+'/'+nd(r.cost[k])+'</b></div>';}).join('')+'</div>'+(r.time?'<p class="hint">'+t('time')+': '+nd(r.time)+' '+t('s')+'</p>':'')+(lock?'<p class="hint">'+t('locked')+' '+nd(r.lvl)+'</p>':'')+'<button class="btn" id="go"'+(can&&!G.P.craft?'':' disabled')+'>'+(r.build?t('doBuild'):t('doCraft'))+'</button>';
  rs.querySelector('#go').onclick=()=>{G.craft(r.id);if(r.build){UI.close();}else UI.open('craft',undefined,true);};},
 pQuests(c){const S=G.S;let h=this.head(t('questsT'))+'<div class="pb ql"><div class="col">';
  if(S.q<QUESTS.length){const q=QUESTS[S.q],p=G.qProg(q);h+='<h3>'+t('current')+'</h3><div class="qi cur"><b>'+q.t[L]+'</b><p>'+q.d[L]+'</p><div class="qbar"><i style="width:'+(p[0]/p[1]*100)+'%"></i></div><small>'+nd(p[0])+'/'+nd(p[1])+' • +'+nd(q.xp)+' XP'+(q.r?' • '+Object.keys(q.r).map(k=>nm(k)+' ×'+nd(q.r[k])).join('، '):'')+'</small></div>';}
  h+='<h3>'+t('doneQ')+' ('+nd(S.q)+'/'+nd(QUESTS.length)+')</h3>';for(let i=0;i<S.q;i++)h+='<div class="qi done">✓ '+QUESTS[i].t[L]+'</div>';
  h+='</div></div>';c.innerHTML=h;},
 pPause(c){c.innerHTML=this.head(t('pause'))+'<div class="menucol"><button class="btn" id="r">'+t('resume')+'</button><button class="btn" id="s">'+t('save')+' ('+t('slot')+' '+nd((G.S.slot||0)+1)+')</button><button class="btn" id="st">'+t('settings')+'</button><button class="btn" id="m">'+t('mainMenu')+'</button><p class="hint">'+t('hotkeys')+'</p></div>';
  c.querySelector('#r').onclick=()=>this.close();c.querySelector('#s').onclick=()=>{A.sfx('ui');this.toast(G.save()?t('saved'):'!');};c.querySelector('#st').onclick=()=>{pFrom='pause';this.open('settings');};
  c.querySelector('#m').onclick=()=>{G.save();this.close();G.mode='menu';G.paused=false;$('#hud').style.display='none';G.S.clock=9.6;this.menu();};},
 pSettings(c){const cf=G.cfg;c.innerHTML=this.head(t('settingsT'),1)+'<div class="pb st"><div class="col">'+
  [['mv','master'],['mu','music'],['sf','sfx'],['am','amb']].map(a=>'<label>'+t(a[1])+'<input type="range" min="0" max="1" step=".05" data-k="'+a[0]+'" value="'+cf[a[0]]+'"></label>').join('')+'<label>'+t('sens')+'<input type="range" min=".4" max="2" step=".1" data-k="sens" value="'+cf.sens+'"></label></div><div class="col">'+
  '<div class="seg"><span>'+t('quality')+'</span>'+[0,1,2].map(i=>'<button data-q="'+i+'" class="'+(cf.q===i?'on':'')+'">'+t(['qL','qM','qH'][i])+'</button>').join('')+'</div>'+
  '<div class="seg"><span>'+t('camD')+'</span>'+[0,1,2].map(i=>'<button data-c="'+i+'" class="'+(cf.cam===i?'on':'')+'">'+t(['near','mid','far'][i])+'</button>').join('')+'</div>'+
  '<div class="seg"><span>'+t('language')+'</span><button data-l="fa" class="'+(L==='fa'?'on':'')+'">فارسی</button><button data-l="en" class="'+(L==='en'?'on':'')+'">English</button></div></div></div>';
  c.querySelectorAll('input[type=range]').forEach(i=>i.oninput=()=>{cf[i.dataset.k]=+i.value;G.applyCfg();});
  c.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{cf.q=+b.dataset.q;G.applyCfg();this.open('settings',undefined,true);});c.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cf.cam=+b.dataset.c;G.applyCfg();this.open('settings',undefined,true);});
  c.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{this.setLang(b.dataset.l);});},
 pCredits(c){c.innerHTML=this.head(t('creditsT'),1)+'<div class="pb"><div class="col"><img src="icon.png" width="110" height="110" alt=""><h3>'+t('title')+' — '+t('sub')+'</h3><p style="white-space:pre-line">'+t('creditsB')+'</p><p class="hint">com.hamidyarali.islandfrontier • 1.0.0</p></div></div>';},
 pSlots(c,mode){c.innerHTML=this.head(mode==='new'?t('newGame'):t('load'),1)+'<div class="pb slots" id="sl"></div>';const sl=c.querySelector('#sl');
  for(let i=0;i<3;i++){const m=G.meta(i),d=el('div','slotc'+(m?'':' emp'));d.innerHTML='<h3>'+t('slot')+' '+nd(i+1)+'</h3>'+(m?'<p>'+t('lvl')+' '+nd(m.lvl)+' • '+t('day')+' '+nd(m.day)+'</p><p>'+nd(Math.floor(m.play/60))+' min • '+nd(m.q)+'/'+nd(QUESTS.length)+'</p>':'<p>'+t('empty')+'</p>');
   const b=el('button','btn sm',mode==='new'?t('newGame'):t('load'));if(mode==='load'&&!m)b.disabled=true;b.onclick=()=>{A.init();A.sfx('ui');if(mode==='new'){if(m&&confirmDel!==100+i){confirmDel=100+i;b.textContent=t('overwrite');return;}confirmDel=-1;this.start('new',i);}else this.start('load',i);};d.appendChild(b);
   if(m){const x=el('button','btn sm dng',confirmDel===i?t('confirm'):t('delete'));x.onclick=()=>{if(confirmDel===i){G.delSlot(i);confirmDel=-1;}else confirmDel=i;this.open('slots',mode,true);};d.appendChild(x);}sl.appendChild(d);}},
 pMap(c){const S=G.S,W=G.W;c.innerHTML=this.head(t('mapT'))+'<div class="pb"><div class="col"><canvas id="mc" width="400" height="400"></canvas></div><div class="col side"><p class="hint">'+t('mapHint')+'</p><div class="kv"><span>'+t('coords')+'</span><b>'+nd(Math.round(S.px))+' , '+nd(Math.round(S.pz))+'</b></div><button class="btn sm" id="zm">'+t('zoom')+' ×'+nd(mapZ)+'</button><div id="leg"></div></div></div>';
  if(!G.mapImg||G.mapSeed!==W.seed){const o=document.createElement('canvas');o.width=o.height=160;const x=o.getContext('2d'),im=x.createImageData(160,160);for(let j=0;j<160;j++)for(let i=0;i<160;i++){const wx=-200+i*2.5+1.2,wz=-200+j*2.5+1.2,h=W.hAt(wx,wz);let col;
   if(h<-.15){const k=clamp(-h/8,0,1);col=[70-k*50,170-k*80,190-k*50];}else{const cc=W.tcol(wx,wz,h,W.slope(wx,wz),.5),sh=.82+clamp((W.hAt(wx+2.5,wz+2.5)-h)*.25,-.15,.18);col=[cc[0]*255*sh,cc[1]*255*sh,cc[2]*255*sh];}
   const p=(j*160+i)*4;im.data[p]=col[0];im.data[p+1]=col[1];im.data[p+2]=col[2];im.data[p+3]=255;}x.putImageData(im,0,0);G.mapImg=o;G.mapSeed=W.seed;}
  const cv=c.querySelector('#mc'),g=cv.getContext('2d');
  const draw=()=>{g.fillStyle='#10202c';g.fillRect(0,0,400,400);g.save();g.translate(200,200);g.scale(mapZ,mapZ);g.translate(-(S.px+200),-(S.pz+200));if(mapZ===1){g.setTransform(1,0,0,1,0,0);}
   g.imageSmoothingEnabled=false;g.drawImage(G.mapImg,0,0,400,400);g.fillStyle='rgba(8,14,20,.93)';for(let j=0;j<64;j++)for(let i=0;i<64;i++)if(!G.dv[j*64+i])g.fillRect(i*6.25-.3,j*6.25-.3,6.9,6.9);
   W.pois.forEach(p=>{if(!S.poi[p.id]||p.id==='beach')return;g.fillStyle='#ffd24a';g.strokeStyle='#000';g.beginPath();g.arc(p.x+200,p.z+200,5/mapZ+1,0,6.3);g.fill();g.stroke();g.fillStyle='#fff';g.font=(11/mapZ+2)+'px sans-serif';g.fillText(POI_NAMES[p.id][L],p.x+208,p.z+204);});
   S.marks.forEach(m=>{g.fillStyle='#ff5a5a';g.fillRect(m.x+200-2,m.z+200-8/mapZ,3,9/mapZ);g.beginPath();g.moveTo(m.x+201,m.z+192);g.lineTo(m.x+209,m.z+196);g.lineTo(m.x+201,m.z+200);g.fill();});
   g.translate(S.px+200,S.pz+200);g.rotate(-S.yaw+Math.PI);g.fillStyle='#fff';g.strokeStyle='#d6402f';g.lineWidth=2/mapZ;g.beginPath();g.moveTo(0,-7/mapZ);g.lineTo(5/mapZ,5/mapZ);g.lineTo(0,2/mapZ);g.lineTo(-5/mapZ,5/mapZ);g.closePath();g.fill();g.stroke();g.restore();};
  const draw2=()=>{g.setTransform(1,0,0,1,0,0);draw();};draw2();
  cv.onclick=e=>{const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*400,pz=(e.clientY-r.top)/r.height*400,wx=(px-200)/mapZ+S.px,wz=(pz-200)/mapZ+S.pz;const i=S.marks.findIndex(m=>Math.hypot(m.x-wx,m.z-wz)<12/mapZ);if(i>=0)S.marks.splice(i,1);else if(S.marks.length<10)S.marks.push({x:Math.round(wx),z:Math.round(wz)});A.sfx('ui');this.open('map',undefined,true);};
  c.querySelector('#zm').onclick=()=>{mapZ=mapZ%3+1;this.open('map',undefined,true);};},
 // ---------- main menu / flow ----------
 menu(){const m=$('#menu');m.style.display='flex';$('#hud').style.display='none';const last=G.lastSlot();
  m.innerHTML='<div class="mcard"><div class="ml"><img src="icon.png" width="132" height="132" alt=""><h1>'+t('title')+'</h1><h4>'+t('sub')+'</h4></div><div class="menucol">'+(last>=0?'<button class="btn" id="mc">'+t('cont')+'</button>':'')+'<button class="btn" id="mn">'+t('newGame')+'</button><button class="btn" id="ml">'+t('load')+'</button><div class="row2"><button class="btn sm" id="ms">'+t('settings')+'</button><button class="btn sm" id="mg">'+t('lang')+'</button><button class="btn sm" id="mr">'+t('credits')+'</button></div><button class="btn sm" id="me">'+t('exit')+'</button></div><small>Hamid Yarali • حمید یارعلی</small></div>';
  const q=s=>m.querySelector(s);if(last>=0)q('#mc').onclick=()=>{A.init();this.start('load',last);};q('#mn').onclick=()=>{A.init();A.sfx('ui');this.open('slots','new');m.style.display='none';};q('#ml').onclick=()=>{A.init();A.sfx('ui');this.open('slots','load');m.style.display='none';};
  q('#ms').onclick=()=>{pFrom='menu';this.open('settings');m.style.display='none';};q('#mr').onclick=()=>{pFrom='menu';this.open('credits');m.style.display='none';};q('#mg').onclick=()=>this.setLang(L==='fa'?'en':'fa');
  q('#me').onclick=()=>{if(window.AndroidBridge&&AndroidBridge.exit)AndroidBridge.exit();else this.toast(t('exitHint'));};},
 start(kind,slot){this.close();$('#menu').style.display='none';const ld=$('#loading');ld.style.display='flex';const prog=p=>{$('#lI').style.width=(p*100)+'%';};
  const done=()=>{ld.style.display='none';$('#hud').style.display='block';$('#dead').style.display='none';$('#end').style.display='none';this.hud(true);G.paused=false;};
  if(kind==='new')G.newGame(slot,prog,done);else if(!G.load(slot,prog,done)){ld.style.display='none';this.menu();}},
 loading(on,p){const ld=$('#loading');ld.style.display=on?'flex':'none';if(p!==undefined)$('#lI').style.width=(p*100)+'%';},
 backNav(){ // returns 'exit' | 'game' | 'menu' | 'busy'
  if(G.mode==='loading')return'busy';
  if(panel){const n=pName;if(n==='settings'||n==='credits'||n==='slots'){this.close();if(G.mode==='menu'){this.menu();return'menu';}if(n==='settings'&&pFrom==='pause'){this.open('pause');return'game';}return'menu';}this.close();return'menu';}
  if(G.mode==='play'){if(G.build){G.stopBuild();return'game';}this.open('pause');return'game';}
  if(G.mode==='dead')return'game';
  return'exit';}
};
