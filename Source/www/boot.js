/* boot.js — plain ES5, loaded before the game bundle. Polyfills + on-screen status/diagnostics. */
(function(){
 var w=window,g=w.globalThis||w;if(!w.globalThis)w.globalThis=w;
 if(!w.WeakRef){w.WeakRef=function(o){this._o=o;};w.WeakRef.prototype.deref=function(){return this._o;};}
 if(!w.FinalizationRegistry){w.FinalizationRegistry=function(){};w.FinalizationRegistry.prototype.register=function(){};w.FinalizationRegistry.prototype.unregister=function(){};}
 if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(){while(this.firstChild)this.removeChild(this.firstChild);for(var i=0;i<arguments.length;i++){var a=arguments[i];this.appendChild(typeof a==='string'?document.createTextNode(a):a);}};
 if(!Array.prototype.flat)Array.prototype.flat=function(d){d=d===undefined?1:d;var r=[];(function f(a,k){for(var i=0;i<a.length;i++){if(Array.isArray(a[i])&&k>0)f(a[i],k-1);else r.push(a[i]);}})(this,d);return r;};
 if(!Array.prototype.flatMap)Array.prototype.flatMap=function(fn,t){return this.map(fn,t).flat(1);};
 if(!Array.prototype.at)Array.prototype.at=function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i];};
 if(!Object.fromEntries)Object.fromEntries=function(it){var o={};for(var e of it)o[e[0]]=e[1];return o;};
 if(!String.prototype.replaceAll)String.prototype.replaceAll=function(a,b){return typeof a==='string'?this.split(a).join(b):this.replace(a,b);};
 if(!Promise.allSettled)Promise.allSettled=function(ps){return Promise.all(Array.prototype.map.call(ps,function(p){return Promise.resolve(p).then(function(v){return{status:'fulfilled',value:v};},function(e){return{status:'rejected',reason:e};});}));};
 var stage='boot',t0=Date.now(),done=false,box=null,errs=[];
 function webgl(){try{var c=document.createElement('canvas');return !!(c.getContext('webgl')||c.getContext('experimental-webgl'));}catch(e){return false;}}
 function info(){var m=/Chrome\/([\d.]+)/.exec(navigator.userAgent);return 'stage: '+stage+'\nerrors: '+(errs.join(' | ')||'-')+'\nChrome/WebView: '+(m?m[1]:'?')+'\nWebGL: '+(webgl()?'yes':'NO')+'\nscreen: '+innerWidth+'x'+innerHeight+' dpr '+(w.devicePixelRatio||1)+'\ntime: '+Math.round((Date.now()-t0)/1000)+'s\nUA: '+navigator.userAgent;}
 function show(title){var b=document.getElementById('boot');if(!b)return;b.style.display='flex';document.getElementById('bootT').textContent=title;document.getElementById('bootE').textContent=info();}
 w.__boot={stage:function(s){stage=s;},ready:function(){done=true;var b=document.getElementById('boot');if(b)b.style.display='none';},fail:function(e){errs.push(String(e&&e.message||e));show('Error / خطا');}};
 w.addEventListener('error',function(e){errs.push((e.message||'error')+' @'+(e.filename||'').split('/').pop()+':'+(e.lineno||0));if(!done)show('Error / خطا');});
 w.addEventListener('unhandledrejection',function(e){errs.push('promise: '+(e.reason&&e.reason.message||e.reason));});
 setTimeout(function check(){if(done)return;if(Date.now()-t0>12000)show('Loading is slow / بارگذاری طولانی شد — send a screenshot');else setTimeout(check,1000);},12000);
})();
