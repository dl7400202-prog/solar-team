const CACHE = 'solar-team-v48', BUILD='private-field-20261222';
const ASSETS = ['./', './index.html', './styles.css?v=private-field-20261222', './app.js?v=private-field-20261222', './row-plans.js?v=private-field-20261222', './tube-plans.js?v=private-field-20261222', './row-plans.css?v=private-field-20261222', './site-map.js?v=private-field-20261222', './site-map.css?v=private-field-20261222', './offline-field.js?v=private-field-20261222', './vendor/proj4-2.22.0.js', './vendor/supabase-client.js', './vendor/supabase-2.105.0.js', './google-map.js?v=private-field-20261222', './google-maps-config.js?v=private-field-20261222', './manifest.webmanifest', './icon.svg?v=private-field-20261222', './icon-192-20261011.png', './icon-512-20261011.png', './apple-touch-icon-20261011.png'];
async function shellReady(cache) {
  const responses=await Promise.all(ASSETS.map(url=>cache.match(url)));
  return responses.every(response=>response?.ok)&&(await responses[1].text()).includes('src="app.js?v='+BUILD+'"');
}
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(async cache=>{
  await cache.addAll(ASSETS.map(url=>new Request(new URL(url,self.location.href),{cache:'reload'})));
  if(!await shellReady(cache))throw new Error('Cached index belongs to a different build');
  await self.skipWaiting();
})));
// The previous shell allowed anonymous access to the legacy park key.
async function removeLegacyPark(){
  if(!self.indexedDB)return;
  await new Promise(resolve=>{
    const req=self.indexedDB.open('solar-team-field');
    req.onupgradeneeded=()=>req.transaction.abort();
    req.onerror=req.onblocked=()=>resolve();
    req.onsuccess=()=>{
      const db=req.result;
      try{
        const tx=db.transaction('packages','readwrite');
        tx.oncomplete=tx.onabort=tx.onerror=()=>resolve();
        tx.objectStore('packages').delete('park');
      }catch{resolve()}finally{db.close()}
    };
  });
}
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  const old=keys.filter(k=>k.startsWith('solar-team-v')&&k!==CACHE);
  await Promise.all(old.map(k=>caches.delete(k)));
  await removeLegacyPark();
  await self.clients.claim();
  if(old.length){
    const tabs=await self.clients.matchAll({type:'window'});
    await Promise.allSettled(tabs.filter(t=>t.url.startsWith(self.registration.scope)).map(t=>t.navigate(t.url)));
  }
})()));
self.addEventListener('message', event => {
  if(event.data?.type!=='FIELD_SHELL_STATUS'||!event.ports?.[0])return;
  event.waitUntil(caches.open(CACHE).then(async cache=>{event.ports[0].postMessage({build:BUILD,ready:await shellReady(cache)});}));
});
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);if(url.origin!==self.location.origin)return;
  const asset=ASSETS.find(path=>new URL(path,self.location.href).href===url.href);
  if(!asset&&event.request.mode!=='navigate')return;
  // A completed shell is served as one version. Never cache API data or Google imagery.
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const saved=await cache.match(asset||'./index.html');if(saved)return saved;
    return fetch(event.request);
  }));
});

