(function(){
'use strict';
var C=window.APP_CONFIG, SITE=C.SITE, view=document.getElementById('view');
var CAP=window.Capacitor, NATIVE=!!(CAP&&CAP.isNativePluginAvailable&&CAP.getPlatform&&CAP.getPlatform()!=='web');
var PL=(CAP&&CAP.Plugins)||{};
// Same-origin when hosted on the site, absolute when bundled in a native shell.
var BASE=(!NATIVE&&/^https?:$/.test(location.protocol)&&location.pathname.indexOf('/app/')===0)?location.origin:SITE;

/* ---------- storage: IndexedDB (web) / Filesystem files (native) ---------- */
var dbp;function db(){return dbp||(dbp=new Promise(function(ok,no){var r=indexedDB.open('khaled-legal',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv');r.result.createObjectStore('saved')};r.onsuccess=function(){ok(r.result)};r.onerror=no}))}
function idb(st,mode,fn){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction(st,mode),s=t.objectStore(st),q=fn(s);t.oncomplete=function(){ok(q&&q.result)};t.onerror=no})})}
function kvGet(k){return idb('kv','readonly',function(s){return s.get(k)}).catch(function(){return null})}
function kvSet(k,v){return idb('kv','readwrite',function(s){return s.put(v,k)}).catch(function(){})}
function fn(k){return 'saved/'+encodeURIComponent(k)+'.json'}
var FS=PL.Filesystem;
var Saved={
 put:function(k,o){if(NATIVE&&FS)return FS.writeFile({path:fn(k),data:JSON.stringify(o),directory:'DATA',encoding:'utf8',recursive:true});return idb('saved','readwrite',function(s){return s.put(o,k)})},
 get:function(k){if(NATIVE&&FS)return FS.readFile({path:fn(k),directory:'DATA',encoding:'utf8'}).then(function(r){return JSON.parse(r.data)},function(){return null});return idb('saved','readonly',function(s){return s.get(k)})},
 del:function(k){if(NATIVE&&FS)return FS.deleteFile({path:fn(k),directory:'DATA'}).catch(function(){});return idb('saved','readwrite',function(s){return s.delete(k)})},
 all:function(){if(NATIVE&&FS)return FS.readdir({path:'saved',directory:'DATA'}).then(function(r){return Promise.all(r.files.map(function(f){return FS.readFile({path:'saved/'+(f.name||f),directory:'DATA',encoding:'utf8'}).then(function(x){return JSON.parse(x.data)})}))},function(){return []});return idb('saved','readonly',function(s){return s.getAll()}).then(function(a){return a||[]})}
};

/* ---------- helpers ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function toast(m){var t=document.getElementById('toast');t.textContent=m;t.className='show';setTimeout(function(){t.className=''},2200)}
function norm(s){return String(s||'').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')}
function get(url,opt){return fetch(url,opt||{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r})}

/* ---------- data ---------- */
var INDEX=null,BYU={};
function loadIndex(){
 if(INDEX)return Promise.resolve(INDEX);
 return get(BASE+'/search-index.json').then(function(r){return r.json()}).then(function(d){kvSet('index',d);return d},function(){return kvGet('index')}).then(function(d){
  INDEX=(d||[]).map(function(x){x._n=norm(x.t);x._s=norm(x.s);x._c=norm(x.c);BYU[x.u]=x;return x});return INDEX})
}
function loadFeed(){
 return get(BASE+'/feed.xml').then(function(r){return r.text()}).then(function(t){
  var x=new DOMParser().parseFromString(t,'text/xml'),out=[];
  [].forEach.call(x.querySelectorAll('item'),function(i){var l=(i.querySelector('guid')||i.querySelector('link')).textContent;out.push({u:keyOf(l),t:i.querySelector('title').textContent,s:(i.querySelector('description')||{}).textContent||'',d:(i.querySelector('pubDate')||{}).textContent||''})});
  kvSet('feed',out);return out},function(){return kvGet('feed').then(function(f){return f||[]})})
}
function keyOf(url){try{var p=new URL(url,SITE).pathname}catch(e){return null}p=p.replace(/^\//,'').replace(/index\.html$/,'');if(p&&!/\/$/.test(p)&&!/\.[a-z0-9]+$/i.test(p))p+='/';return p}

/* ---------- search ---------- */
function search(q){
 var ts=norm(q).split(/\s+/).filter(Boolean);if(!ts.length)return[];
 var res=[];INDEX.forEach(function(x){var sc=0,ok=true;
  ts.forEach(function(t){var a=x._n.indexOf(t)>=0,b=x._s.indexOf(t)>=0,c=x._c.indexOf(t)>=0;if(!a&&!b&&!c){ok=false;return}sc+=(a?5:0)+(b?1:0)+(c?2:0)+(x._n.indexOf(' '+t)>=0?2:0)});
  if(ok)res.push([sc,x])});
 res.sort(function(a,b){return b[0]-a[0]});return res.map(function(r){return r[1]})
}

/* ---------- article ---------- */
function clean(root,pageUrl){
 [].forEach.call(root.querySelectorAll('script,style,iframe,object,embed,form,.pbar,.nv,header,footer,nav.bc,[data-cite]'),function(n){n.remove()});
 [].forEach.call(root.querySelectorAll('*'),function(n){[].slice.call(n.attributes).forEach(function(a){if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))n.removeAttribute(a.name)})});
 [].forEach.call(root.querySelectorAll('a[href]'),function(a){
  var h=a.getAttribute('href');if(h[0]==='#'){a.removeAttribute('href');return}
  var u;try{u=new URL(h,pageUrl)}catch(e){return}
  if(u.origin===new URL(SITE).origin&&!/\.(pdf|jpg|png|xml|json)$/i.test(u.pathname)){a.setAttribute('href','#/a/'+keyOf(u.href))}
  else{a.setAttribute('href',u.href);a.setAttribute('target','_blank');a.setAttribute('rel','noopener')}});
 [].forEach.call(root.querySelectorAll('img[src]'),function(i){try{i.src=new URL(i.getAttribute('src'),pageUrl).href;i.loading='lazy'}catch(e){}});
 return root
}
function fetchArticle(key){
 var url=SITE+'/'+key;
 return get(BASE+'/'+key).then(function(r){return r.text()}).then(function(h){
  var d=new DOMParser().parseFromString(h,'text/html'),root=d.querySelector('article')||d.querySelector('main');
  if(!root)throw new Error('no content');
  var title=(d.querySelector('h1')||d.querySelector('title')||{}).textContent||key;
  var el=clean(root.cloneNode(true),url);
  return{key:key,title:title.trim(),html:el.innerHTML,t:Date.now()}})
}
var offline=false;
function offBanner(){return offline?'<div class="off">أنت غير متصل — تُعرض النسخة المحفوظة</div>':''}

/* ---------- views ---------- */
function card(x,isNew){return '<a class="card" href="#/a/'+esc(x.u)+'"><span class="tag">'+esc(x.c||'')+(isNew?'<span class="new">جديد</span>':'')+'</span><b>'+esc(x.t)+'</b><small>'+esc((x.s||'').slice(0,140))+'</small></a>'}
function cats(){var m={};INDEX.forEach(function(x){if(x.k==='art'||x.k==='qa'||x.c)m[x.c]=(m[x.c]||0)+1});return Object.keys(m).map(function(k){return[k,m[k]]}).sort(function(a,b){return b[1]-a[1]})}
var views={
 home:function(){
  return Promise.all([loadIndex(),loadFeed(),kvGet('seen')]).then(function(r){
   var feed=r[1],seen=r[2]||[],fresh=feed.filter(function(f){return seen.indexOf(f.u)<0});
   var h='<section class="hero"><h1>افهم موقفك القانوني قبل أن تتخذ خطوتك.</h1><p>مقالات وأسئلة وأجوبة في القانون الإماراتي، بمحتوى الموقع الرسمي. نساعدك في كل مجالات القانون والتمثيل القضائي، من خلال محامٍ مرخّص أمام جميع المحاكم بمختلف درجاتها في كل إمارات الدولة.</p><div class="btns"><a class="btn" href="'+C.WHATSAPP+'" target="_blank" rel="noopener">واتساب</a><a class="btn o" href="tel:'+C.PHONE+'">اتصال</a></div></section>';
   h+='<h2 class="sec">أحدث ما نُشر'+(seen.length&&fresh.length?'<span class="new">'+fresh.length+' جديد</span>':'')+'</h2>';
   h+=feed.slice(0,12).map(function(f){return card(BYU[f.u]||f,seen.length&&seen.indexOf(f.u)<0)}).join('')||'<div class="empty">لا توجد عناصر بعد</div>';
   h+='<h2 class="sec">المجالات</h2><div class="grid">'+cats().map(function(c){return '<a class="cat" href="#/c/'+encodeURIComponent(c[0])+'">'+esc(c[0])+'<small>'+c[1]+' مادة</small></a>'}).join('')+'</div>';
   kvSet('seen',feed.map(function(f){return f.u}));
   return offBanner()+h})
 },
 search:function(){
  return loadIndex().then(function(){
   setTimeout(function(){var i=document.getElementById('q');if(!i)return;var out=document.getElementById('res');
    function go(){var v=i.value.trim();if(!v){out.innerHTML='<div class="empty">اكتب كلمة للبحث في '+INDEX.length+' مادة</div>';return}var r=search(v);out.innerHTML=r.length?'<p class="muted">'+r.length+' نتيجة</p>'+r.slice(0,60).map(function(x){return card(x)}).join(''):'<div class="empty">لا نتائج</div>'}
    var tm;i.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(go,80)});go();if(!NATIVE)i.focus()},0);
   return offBanner()+'<input id="q" class="q" type="search" enterkeyhint="search" placeholder="ابحث: شيك، نفقة، إيجار، منع سفر…" autocomplete="off"><div id="res" style="margin-top:14px"></div>'})
 },
 cat:function(name){return loadIndex().then(function(){var l=INDEX.filter(function(x){return x.c===name});return offBanner()+'<h2 class="sec">'+esc(name)+'</h2>'+(l.map(function(x){return card(x)}).join('')||'<div class="empty">لا مواد</div>')})},
 saved:function(){return Saved.all().then(function(l){l.sort(function(a,b){return b.t-a.t});return '<h2 class="sec">المحفوظات (متاحة بدون إنترنت)</h2>'+(l.map(function(x){return '<a class="card" href="#/a/'+esc(x.key)+'"><b>'+esc(x.title)+'</b><small>محفوظ للقراءة بدون إنترنت</small></a>'}).join('')||'<div class="empty">لم تحفظ مقالاً بعد.<br>افتح أي مقال واضغط «حفظ».</div>')})},
 more:function(){
  var pushRow='<div class="row"><span>إشعارات القوانين والأحكام الجديدة</span><button id="pushbtn">تفعيل</button></div>';
  return Promise.resolve('<h2 class="sec">المستشار خالد عبدالناصر</h2><p>مستشار قانوني. نساعدك في كل مجالات القانون والتمثيل القضائي، من خلال محامٍ مرخّص أمام جميع المحاكم بمختلف درجاتها في كل إمارات الدولة.</p><div class="btns"><a class="btn" href="'+C.WHATSAPP+'" target="_blank" rel="noopener">واتساب</a><a class="btn o" href="tel:'+C.PHONE+'">اتصال</a></div><h2 class="sec">الإعدادات</h2>'+pushRow+'<h2 class="sec">الموقع</h2><a class="card" href="#/a/about/"><b>السيرة المهنية</b></a><a class="card" href="#/a/consult/"><b>طلب استشارة</b></a><a class="card" href="#/a/disclaimer/"><b>إخلاء المسؤولية</b></a><a class="card" href="#/privacy"><b>سياسة خصوصية التطبيق</b></a><p class="muted">المحتوى معلومات عامة للتوعية وليست استشارة قانونية.</p>')
 },
 privacy:function(){return get('privacy.html').then(function(r){return r.text()}).then(function(h){var d=new DOMParser().parseFromString(h,'text/html');return '<div class="art">'+d.body.innerHTML+'</div>'},function(){return '<div class="empty">تعذّر تحميل السياسة</div>'})},
 art:function(key){
  var meta=BYU[key];
  return loadIndex().then(function(){return Saved.get(key)}).then(function(sv){
   return fetchArticle(key).then(function(a){offline=false;if(sv){a.t=sv.t;Saved.put(key,a)}return a},function(){if(sv){offline=true;return sv}throw new Error('x')}).then(function(a){
    setTimeout(function(){
     var b=document.getElementById('sv');if(b){b.onclick=function(){Saved.get(key).then(function(x){if(x){return Saved.del(key).then(function(){b.className='';b.textContent='☆ حفظ';toast('أُزيل من المحفوظات')})}return Saved.put(key,a).then(function(){b.className='on';b.textContent='★ محفوظ';toast('حُفظ للقراءة بدون إنترنت')})})}}
     var s=document.getElementById('sh');if(s)s.onclick=function(){var u=SITE+'/'+key;if(PL.Share&&NATIVE)PL.Share.share({title:a.title,url:u});else if(navigator.share)navigator.share({title:a.title,url:u}).catch(function(){});else{(navigator.clipboard&&navigator.clipboard.writeText(u));toast('نُسخ الرابط')}}
    },0);
    return offBanner()+'<div class="art"><div class="bar"><button id="sv" class="'+(sv?'on':'')+'">'+(sv?'★ محفوظ':'☆ حفظ')+'</button><button id="sh">مشاركة</button></div>'+a.html+'<div class="disc">معلومات عامة للتوعية وليست استشارة قانونية. للتواصل مع المستشار خالد عبدالناصر: <a href="'+C.WHATSAPP+'" target="_blank" rel="noopener">واتساب</a> · <a href="tel:'+C.PHONE+'">اتصال</a></div></div>'})
  },function(){return '<div class="empty">تعذّر تحميل المقال. تحقق من الاتصال، أو احفظ المقالات للقراءة بدون إنترنت.</div>'})
 }
};

/* ---------- router ---------- */
var tabOf={home:'home',search:'search',saved:'saved',more:'more',privacy:'more'};
function route(){
 var h=location.hash.replace(/^#\/?/,''),m,name='home',arg;
 if(!h)name='home';else if((m=h.match(/^a\/(.*)$/))){name='art';arg=decodeURI(m[1])}else if((m=h.match(/^c\/(.*)$/))){name='cat';arg=decodeURIComponent(m[1])}else if(views[h])name=h;
 [].forEach.call(document.querySelectorAll('.tabs a'),function(a){a.classList.toggle('on',a.dataset.t===(tabOf[name]||(name==='art'||name==='cat'?'home':'')))});
 document.getElementById('back').hidden=!(name==='art'||name==='cat'||name==='privacy');
 view.innerHTML='<div class="empty">…</div>';
 Promise.resolve(views[name](arg)).then(function(h){view.innerHTML=h;view.scrollTop=0;if(name==='more')bindPush()},function(){view.innerHTML='<div class="empty">حدث خطأ</div>'})
}
document.getElementById('back').onclick=function(){history.length>1?history.back():location.hash='#/'};
window.addEventListener('hashchange',route);

/* ---------- push (native only; needs owner credentials, see docs/PUSH.md) ---------- */
function bindPush(){var b=document.getElementById('pushbtn');if(!b)return;
 b.onclick=function(){
  if(!NATIVE||!PL.PushNotifications){toast('الإشعارات متاحة في تطبيق المتجر');return}
  if(!C.PUSH_REGISTER_URL){toast('الإشعارات غير مفعّلة بعد');return}
  var P=PL.PushNotifications;P.requestPermissions().then(function(r){if(r.receive!=='granted')throw 0;P.addListener('registration',function(t){fetch(C.PUSH_REGISTER_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:t.value,platform:CAP.getPlatform(),topic:'new-content'})}).then(function(){toast('تم التفعيل')})});P.addListener('pushNotificationActionPerformed',function(n){var u=n.notification&&n.notification.data&&n.notification.data.url;if(u)location.hash='#/a/'+keyOf(u)});return P.register()}).catch(function(){toast('لم يُمنح الإذن')})}
}

/* ---------- boot ---------- */
if('serviceWorker' in navigator&&!/nosw/.test(location.search)&&!NATIVE&&/^https?:$/.test(location.protocol)){navigator.serviceWorker.register('/sw.js').catch(function(){})}
window.addEventListener('online',function(){offline=false});
route();
})();
