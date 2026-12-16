const CACHE='crodyto-shell-v5';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['./','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'])).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))));self.clients.claim()});
self.addEventListener('fetch',event=>{
 const r=event.request;
 // Never cache Firebase data, tokens, uploaded media or authenticated API replies.
 if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 if(r.mode==='navigate')event.respondWith(fetch(r).catch(()=>caches.match('./')));
 // Assets served by Vite are content-hashed; cache them for offline shell use.
 else if(/\/assets\/|\/icons\//.test(new URL(r.url).pathname))event.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const clone=res.clone();caches.open(CACHE).then(c=>c.put(r,clone));}return res})));
});
