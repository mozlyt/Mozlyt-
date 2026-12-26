/* MOZLYT service worker: lets the site open fast and work on weak connections.
   Photos, scripts and styles open instantly from the saved copy and refresh quietly in the background.
   Pages ask the internet first (so you always see the latest), but fall back to the saved copy if it is slow or offline. */
var CACHE='mozlyt-v371';
var FILES=['index.html','massage-in-accra.html','book-online.html','delivery-returns.html','career.html','what-we-do.html','about.html','blog.html','js/mz-api.js','js/mz-ui.js','img/logo.png','img/favicon.png','img/icon-192.png','img/icon-512.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
function save(r,res){if(res&&res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(r,copy)})}return res}
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);if(u.origin!==location.origin)return; /* leave WhatsApp, Supabase, Paystack etc. alone */
  var isAsset=/\.(jpg|jpeg|png|webp|svg|gif|ico|woff2?|css)$/i.test(u.pathname)||/\/js\/[^/]+\.js$/.test(u.pathname);
  if(/\.css$/i.test(u.pathname)||/\/js\/[^/]+\.js$/.test(u.pathname)){
    /* styles and scripts: internet first so colour fixes show straight away, saved copy if offline */
    e.respondWith(fetch(r,{cache:'no-cache'}).then(function(res){return save(r,res)}).catch(function(){return caches.match(r)}));return;
  }
  if(isAsset){
    /* saved copy first, refresh in the background */
    e.respondWith(caches.match(r).then(function(m){
      var net=fetch(r,{cache:'no-cache'}).then(function(res){return save(r,res)}).catch(function(){return m});
      return m||net;
    }));
    return;
  }
  /* public information and service pages: open instantly from the saved copy, refresh quietly for next time */
  var pub=/^\/(index\.html|what-we-do\.html|about\.html|career\.html|blog[^/]*\.html|massage-in-accra\.html|book-online\.html|copy-of-[^/]*\.html|terms\.html|privacy[^/]*\.html|delivery-returns\.html|challenges\.html)?$/.test(u.pathname)&&!u.search&&/^(www\.)?mozlyt\.com$/.test(u.hostname);
  if(pub){
    e.respondWith(caches.match(r).then(function(m){
      var net=fetch(r,{cache:'no-cache'}).then(function(res){return save(r,res)});
      if(m){net.catch(function(){});return m}
      return net.catch(function(){return caches.match('index.html')});
    }));
    return;
  }
  /* pages: internet first, but do not wait more than 2 seconds if a saved copy exists */
  e.respondWith(caches.match(r).then(function(m){
    var net=fetch(r,{cache:'no-cache'}).then(function(res){return save(r,res)});
    if(!m)return net.catch(function(){return new Response('<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>Cannot connect | MOZLYT</title><body style="font:17px/1.6 system-ui,sans-serif;max-width:30em;margin:12vh auto;padding:0 20px;color:#0e2a47"><h1>Cannot reach MOZLYT</h1><p>This page did not load. Check your internet connection and try again. If it keeps happening, the site may be down.</p><p><a href="" style="display:inline-block;margin:4px 8px 4px 0;padding:12px 20px;border:1px solid #0e2a47;border-radius:10px;color:#0e2a47;text-decoration:none;font-weight:700">Try again</a><a href="/gh/shop.html" style="display:inline-block;margin:4px 0;padding:12px 20px;background:#1F9D6B;border-radius:10px;color:#fff;text-decoration:none;font-weight:700">Go to the shop</a></p>',{status:503,headers:{'content-type':'text/html; charset=utf-8'}})});
    return Promise.race([net,new Promise(function(ok){setTimeout(function(){ok(m)},2000)})]).catch(function(){return m});
  }));
});

/* ---------- HQ phone alerts ----------
   A push from MOZLYT's push-send function shows as a notification; tapping it opens the HQ screen it names. */
self.addEventListener('push',function(e){
  var d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data?e.data.text():''}}
  var link=(typeof d.link==='string'&&/^[a-z0-9_-]{1,40}$/.test(d.link))?d.link:'';
  e.waitUntil(self.registration.showNotification(String(d.title||'MOZLYT HQ').slice(0,160),{
    body:String(d.body||'Open MOZLYT HQ to see it.').slice(0,240),icon:'/img/app-hq-192.png',badge:'/img/badge-96.png',
    tag:d.tag||undefined,data:{link:link}}));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var link=(e.notification.data&&e.notification.data.link)||'';
  var url='/admin.html'+(link?'#go='+link:'');
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    var hq=list.filter(function(c){return new URL(c.url).pathname==='/admin.html'})[0];
    if(hq){if(link)hq.postMessage({mzGo:link});return hq.focus()}
    return self.clients.openWindow(url);
  }));
});
