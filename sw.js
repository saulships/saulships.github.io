/* 复习答题 PWA Service Worker：导航网络优先，静态资源 stale-while-revalidate；缓存名随构建内容自动变化 */
const CACHE = 'fuxi-dati-13d15575e4';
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
  var isNav = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0;
  if(isNav){
    event.respondWith(
      caches.open(CACHE).then(function(cache){
        return fetch(req, {cache: 'no-cache'}).then(function(res){
          if(res && res.ok){
            event.waitUntil(Promise.all([
              cache.put('./index.html', res.clone()).catch(function(){}),
              cache.put('./', res.clone()).catch(function(){})
            ]));
          }
          return res;
        }).catch(function(){
          return cache.match('./index.html').then(function(hit){ return hit || cache.match('./'); }).then(function(hit){
            return hit || new Response('离线状态下暂无缓存', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
          });
        });
      })
    );
    return;
  }
  event.respondWith(
    caches.open(CACHE).then(function(cache){
      return cache.match(req, {ignoreSearch: true}).then(function(hit){
        var netP = fetch(req).then(function(res){
          if(res && res.ok && res.type === 'basic'){
            event.waitUntil(cache.put(req, res.clone()).catch(function(){}));
          }
          return res;
        });
        if(hit){
          event.waitUntil(netP.catch(function(){}));
          return hit;
        }
        return netP.catch(function(){
          return new Response('离线状态下暂无缓存', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
        });
      });
    })
  );
});
