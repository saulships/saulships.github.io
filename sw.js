/* 复习答题 PWA Service Worker：网络优先，失败回退缓存 */
const CACHE = 'fuxi-dati-v1';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function(event){
  event.waitUntil(
    caches.open(CACHE).then(function(cache){ return cache.addAll(PRECACHE); }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE && k.indexOf('fuxi-dati-') === 0) return caches.delete(k);
        return null;
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event){
  var req = event.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  var scopePath = new URL(self.registration.scope).pathname;
  if(url.origin !== self.location.origin || url.pathname.indexOf(scopePath) !== 0) return;
  event.respondWith(
    fetch(req).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var copy = res.clone();
        caches.open(CACHE).then(function(cache){ cache.put(req, copy); });
      }
      return res;
    }).catch(function(){
      return caches.match(req, {ignoreSearch: true}).then(function(hit){
        if(hit) return hit;
        if(req.mode === 'navigate'){
          return caches.match('./index.html').then(function(shell){ return shell || caches.match('./'); });
        }
        return new Response('离线状态下暂无缓存', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
      });
    })
  );
});
