// Service Worker: hält die App offline verfügbar.
// Regel: immer zuerst frisch aus dem Netz laden (damit nie alte und neue Dateien gemischt werden),
// nur ohne Internet auf den Offline-Speicher zurückgreifen. Produktdaten (andere Domain) laufen nie hierüber.
const V='ec-v12';
const SHELL=['./','index.html','css/app.css','js/app.js','js/lexikon.js','js/analyse.js','js/off.js','js/wirkung.js','js/quiz.js','js/scanner.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','vendor/barcode-detector/ponyfill.js','vendor/barcode-detector/zxing-exported.js','vendor/barcode-detector/zxing_reader.wasm'];

self.addEventListener('install',e=>{
  // cache:'reload' umgeht den Browser-Cache, sonst landen evtl. alte Dateien im neuen Speicher
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==V)await caches.delete(k);
    await self.clients.claim();
    // offene Seiten einmal neu laden, damit sie sicher die neue Version zeigen
    for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
  })());
});

self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(V);
    try{
      const r=await fetch(e.request,{cache:'no-cache'});
      if(r.ok&&!u.search)c.put(e.request,r.clone());
      return r;
    }catch(err){
      const hit=await c.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      if(e.request.mode==='navigate')return (await c.match('index.html'))||Response.error();
      throw err;
    }
  })());
});
