const CACHE='my-calendar-firebase-v4-5';
const CORE=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin) return;
  // HTML 導覽採 network-first，避免 GitHub Pages 更新後仍卡在舊首頁。
  if(event.request.mode==='navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')){
    event.respondWith((async()=>{
      try{
        const response=await fetch(event.request,{cache:'no-store'});
        if(response.ok){const cache=await caches.open(CACHE);cache.put(event.request,response.clone());}
        return response;
      }catch(error){return (await caches.match(event.request)) || (await caches.match('./index.html'));}
    })());
    return;
  }
  // 圖示與 manifest 採 cache-first，缺少時再向網路取得。
  event.respondWith((async()=>{
    const cached=await caches.match(event.request);
    if(cached) return cached;
    const response=await fetch(event.request);
    if(response.ok){const cache=await caches.open(CACHE);cache.put(event.request,response.clone());}
    return response;
  })());
});
