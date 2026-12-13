const cacheId='brain-fog-v3';
const files=['./','./index.html','./style.css','./extra.css','./art/cover.webp','./art/title.svg','./art/paper.webp',...['p','a','b','tools','audio','extra','mix','main'].map(id=>'./src/'+id+'.js')];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheId).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 const url=new URL(e.request.url);
 if(!files.map(f=>new URL(f,self.registration.scope).href).includes(url.href)&&!(/\/(art|sound)\/[a-z]+\.(webp|mp3|svg)$/.test(url.pathname)))return;
 e.respondWith((async()=>{
 const c=await caches.open(cacheId);
 const cached=await c.match(e.request);
 if(cached&&/\/(art|sound)\//.test(url.pathname))return cached;
 try{const r=await fetch(e.request);if(r.status===200)await c.put(e.request,r.clone());return r}
 catch(err){if(cached)return cached;throw err}
 })())
});
