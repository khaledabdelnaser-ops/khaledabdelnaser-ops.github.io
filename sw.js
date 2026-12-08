/* Khaled Legal service worker. Deploy at the site root as /sw.js (scope "/").
   Pages, search index and feed: network-first (fresh after every site deploy), cached copy when offline.
   Shell, fonts, icons: cache-first with background refresh; bump VERSION when the shell changes. */
var VERSION='kl-v1';
var SHELL=VERSION+'-shell', RUN=VERSION+'-run';
var PRECACHE=['/app/','/app/index.html','/app/app.css','/app/app.js','/app/config.js','/app/privacy.html','/app/icons/icon-192.png','/app/icons/icon-512.png','/app/fonts/NotoKufiArabic-Black.ttf','/app/fonts/NotoKufiArabic-Bold.ttf','/app/fonts/NotoNaskhArabic-Regular.ttf','/app/fonts/NotoNaskhArabic-Bold.ttf','/manifest.webmanifest','/search-index.json','/feed.xml'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(SHELL).then(function(c){return Promise.all(PRECACHE.map(function(u){return c.add(new Request(u,{cache:'reload'})).catch(function(){})}))}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf(VERSION)!==0}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
function trim(c,max){return c.keys().then(function(k){if(k.length>max)return c.delete(k[0]).then(function(){return trim(c,max)})})}
function networkFirst(req,cacheName,ms){
 return new Promise(function(ok){
  var done=false,t=setTimeout(function(){if(done)return;caches.match(req).then(function(r){if(r&&!done){done=true;ok(r)}})},ms);
  fetch(req).then(function(res){clearTimeout(t);if(res&&res.ok){var cp=res.clone();caches.open(cacheName).then(function(c){c.put(req,cp).then(function(){return trim(c,400)})})}if(!done){done=true;ok(res)}},function(){clearTimeout(t);caches.match(req).then(function(r){if(!done){done=true;ok(r||(req.mode==='navigate'?caches.match('/app/'):Response.error()))}})})
 })
}
self.addEventListener('fetch',function(e){
 var r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||u.pathname==='/sw.js')return;
 if(/\/(fonts|icons)\//.test(u.pathname)||/\.(png|jpg|jpeg|webp|ttf|woff2?)$/.test(u.pathname)){
  e.respondWith(caches.match(r).then(function(c){var f=fetch(r).then(function(res){if(res.ok){var cp=res.clone();caches.open(SHELL).then(function(x){x.put(r,cp)})}return res});return c||f}));return}
 var shell=u.pathname.indexOf('/app/')===0||u.pathname==='/manifest.webmanifest'||u.pathname==='/search-index.json'||u.pathname==='/feed.xml';
 e.respondWith(networkFirst(r,shell?SHELL:RUN,shell?3500:6000));
});
