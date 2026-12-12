const CACHE="demandly-shell-v2";
const SHELL=["/","/offline","/manifest.webmanifest","/icons/icon-192.png","/icons/icon-512.png"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting();});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=="GET" || url.origin!==self.location.origin) return;
 if(url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;
 if(event.request.mode==="navigate"){
   event.respondWith(fetch(event.request).catch(()=>caches.match("/offline")));
   return;
 }
 if(SHELL.includes(url.pathname)){
   event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
 }
});
self.addEventListener("push",event=>{const d=event.data?event.data.json():{};event.waitUntil(self.registration.showNotification(d.title||"Demandly",{body:d.message,icon:"/icons/icon-192.png"}));});
self.addEventListener("notificationclick",event=>{event.notification.close();event.waitUntil(clients.openWindow("/"));});
