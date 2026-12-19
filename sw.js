// Cache only Touchline's own files. Network-first keeps updates fresh;
// cached files allow a previously loaded solo game to open offline.
const CACHE='touchline-shell-v28';
const ROOT=new URL('./',self.location.href);
const ASSETS=[
 './index.html','./style.css?v=16','./app.js?v=28','./manifest.webmanifest',
 './league.js?v=12','./match.js?v=28','./difficulty.js?v=2','./mobile.js?v=3',
 './presentation.js?v=3','./match-art.js?v=3','./dream.js?v=4','./online.js?v=11','./backup.js?v=3',
 './icons/touchline-192.png','./icons/touchline-512.png','./icons/touchline-maskable-512.png','./icons/apple-touch-icon.png'
];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(new URL(path,ROOT),{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('touchline-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
 const navigation=req.mode==='navigate';
 if(navigation&&url.pathname!==ROOT.pathname&&url.pathname!==new URL('index.html',ROOT).pathname)return;
 if(!navigation&&!['script','style','image','manifest'].includes(req.destination))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const key=navigation?new URL('index.html',ROOT).href:req;
  try{
   const response=await fetch(req,{cache:'no-cache'});
   if(response.ok){await cache.put(key,response.clone());return response}
   return await cache.match(key)||response;
  }catch(error){
   const saved=await cache.match(key);
   if(saved)return saved;
   throw error;
  }
 })());
});
