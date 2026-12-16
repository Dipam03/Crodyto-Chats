// Never serve an old HTML app shell that points at JavaScript bundles from a previous deploy.
const CACHE='crodyto-shell-v7';
const OFFLINE_HTML='<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Crodyto Chats offline</title><body style="font:16px system-ui;padding:32px"><h1>Connection unavailable</h1><p>Reconnect to the internet, then reopen Crodyto Chats. Your chat data is not deleted.</p></body></html>';
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([
  './manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'
 ])).catch(error=>console.warn('Crodyto offline icons:',error)));
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(
  keys.filter(key=>key.startsWith('crodyto-shell-')&&key!==CACHE).map(key=>caches.delete(key))
 )).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(new Request(request,{cache:'no-store'})).catch(()=>new Response(
   OFFLINE_HTML,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
  )));
  return;
 }
 // Only immutable hashed Vite assets and public icons are cached. Firebase data never is.
 if(/\/assets\/|\/icons\//.test(url.pathname)){
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
   if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{});}
   return response;
  })));
 }
});
