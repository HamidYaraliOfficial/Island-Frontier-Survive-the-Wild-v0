// audio.js — fully synthesized sound (WebAudio). No audio files, no network.
export const A={ctx:null,v:{m:.8,mu:.45,sf:.8,am:.6},birdT:2,musT:1,
 init(){if(this.ctx)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();
  const g=()=>{const n=c.createGain();return n;};this.mst=g();this.mus=g();this.fx=g();this.am=g();this.mus.connect(this.mst);this.fx.connect(this.mst);this.am.connect(this.mst);this.mst.connect(c.destination);
  const len=c.sampleRate*2,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.nb=b;
  const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;const o=g();o.gain.value=0;s.connect(fl);fl.connect(o);o.connect(this.am);s.start();return o;};
  this.sea=loop('lowpass',460);this.wind=loop('bandpass',650,.5);this.rainG=loop('highpass',1800);
  const lfo=c.createOscillator(),lg=g();lfo.frequency.value=.11;lg.gain.value=.08;lfo.connect(lg);lg.connect(this.sea.gain);lfo.start();this.apply();},
 apply(){if(!this.ctx)return;const v=this.v;this.mst.gain.value=v.m;this.mus.gain.value=v.mu*.5;this.fx.gain.value=v.sf;this.am.gain.value=v.am;},
 resume(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();},suspend(){if(this.ctx&&this.ctx.state==='running')this.ctx.suspend();},
 tone(f,d,type,vol,slide,delay,bus){const c=this.ctx;if(!c)return;const t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,d/3));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(bus||this.fx);o.start(t);o.stop(t+d+.05);},
 burst(d,type,f,vol,delay){const c=this.ctx;if(!c)return;const t=c.currentTime+(delay||0),s=c.createBufferSource();s.buffer=this.nb;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=c.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(this.fx);s.start(t,Math.random());s.stop(t+d+.05);},
 sfx(n){if(!this.ctx)return;switch(n){
  case 'chop':this.burst(.12,'bandpass',500,.7);this.tone(110,.14,'sine',.5,.5);break;
  case 'mine':this.burst(.08,'highpass',2400,.6);this.tone(900,.07,'square',.12,.6);this.tone(140,.12,'sine',.4,.5);break;
  case 'swing':this.burst(.16,'bandpass',1200,.18);break;
  case 'hit':this.burst(.12,'lowpass',700,.8);this.tone(160,.12,'triangle',.4,.5);break;
  case 'hurt':this.tone(220,.25,'sawtooth',.22,.6);this.burst(.15,'lowpass',500,.5);break;
  case 'pick':this.tone(520,.08,'sine',.3,1.6);this.tone(780,.1,'sine',.25,1.4,.06);break;
  case 'eat':for(let i=0;i<3;i++)this.burst(.07,'bandpass',900,.5,i*.13);break;
  case 'drink':for(let i=0;i<3;i++)this.tone(420+i*80,.12,'sine',.25,1.5,i*.11);break;
  case 'craft':this.tone(440,.12,'triangle',.3);this.tone(660,.16,'triangle',.3,1,.1);break;
  case 'build':this.burst(.1,'lowpass',400,.9);this.tone(90,.2,'sine',.6,.6);this.burst(.08,'bandpass',900,.4,.14);break;
  case 'ui':this.tone(600,.05,'sine',.18);break;
  case 'step':this.burst(.05,'lowpass',260+Math.random()*120,.25);break;
  case 'boar':this.tone(110,.4,'sawtooth',.25,.6);this.burst(.3,'bandpass',300,.4);break;
  case 'wolf':this.tone(380,.7,'sawtooth',.14,1.6);this.tone(520,.5,'triangle',.1,.7,.4);break;
  case 'quest':[523,659,784,1047].forEach((f,i)=>this.tone(f,.28,'triangle',.28,1,i*.12));break;
  case 'level':[392,523,659,784].forEach((f,i)=>this.tone(f,.3,'sine',.3,1,i*.1));break;
  case 'cook':this.burst(.5,'highpass',3000,.15);break;
  case 'die':this.tone(200,1,'sawtooth',.3,.3);break;}},
 update(dt,o){if(!this.ctx)return;const t=this.ctx.currentTime,sm=(g,v)=>g.gain.setTargetAtTime(v,t,.5);
  sm(this.sea,.16*o.coast+.02);sm(this.wind,.05+.12*o.rain+.03*o.night);sm(this.rainG,.22*o.rain);
  this.birdT-=dt;if(this.birdT<=0){this.birdT=2+Math.random()*5;if(o.night<.5&&o.rain<.3&&o.jungle>.2){const f=1800+Math.random()*1400;this.tone(f,.1,'sine',.07*o.jungle,1.4,0,this.am);this.tone(f*1.2,.12,'sine',.06*o.jungle,.8,.14,this.am);}}
  this.musT-=dt;if(this.musT<=0){this.musT=3.4+Math.random()*2;const sc=[0,2,4,7,9,12],n=sc[(Math.random()*sc.length)|0],f=196*Math.pow(2,n/12);this.tone(f,3.4,'triangle',.07,1,0,this.mus);if(Math.random()<.5)this.tone(f*1.5,3,'sine',.04,1,.2,this.mus);}}
};
