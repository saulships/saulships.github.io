/* 复习答题 PWA Service Worker：缓存优先，瞬间打开；发版靠 CACHE 版本号刷新 */
const CACHE = 'fuxi-dati-v4';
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
    caches.open(CACHE).then(function(cache){
      return cache.addAll(PRECACHE.map(function(u){ return new Request(u, {cache: 'reload'}); }));
    }).then(function(){ return self.skipWaiting(); })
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
    caches.open(CACHE).then(function(cache){
      return cache.match(req, {ignoreSearch: true}).then(function(hit){
        if(hit) return hit;
        return fetch(req).then(function(res){
          if(res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        }).catch(function(){
          if(req.mode === 'navigate'){
            return cache.match('./index.html').then(function(shell){ return shell || cache.match('./'); });
          }
          return new Response('离线状态下暂无缓存', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
        });
      });
    })
  );
});
