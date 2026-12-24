const prefix='shijing75-'+self.registration.scope
const cacheName=prefix+'-1'
const assets=['./','index.html','search.js','puzzles.js','offline.js','voyage.svg','app.webmanifest','192.png','512.png',...['jiangnan',4,9,10,17,38,73].map(n=>n+'.jpg')]
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.map(x=>new Request(x,{cache:'reload'})))))
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k)
 await clients.claim()
})())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!assets.some(x=>new URL(x,self.registration.scope).pathname===u.pathname&&u.origin===location.origin))return
 e.respondWith((async()=>{
  const c=await caches.open(cacheName)
  return await c.match(e.request,{ignoreSearch:true})||fetch(e.request)
 })())
}
