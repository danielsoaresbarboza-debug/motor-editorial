// Troque VERSAO a cada atualização: o celular baixa tudo de novo e recarrega sozinho.
const VERSAO='d27-1.2.0';
const A=['./','index.html','manifest.webmanifest','icone-192.png','icone-512.png','assets/bg-escuro.webp','assets/bg-marrom.webp','assets/bg-claro.webp','assets/bsc-400.woff2','assets/bsc-700.woff2','assets/perfil-escuro.png','assets/perfil-escuro-nome.png','assets/perfil-claro.png','assets/seta-escuro.png','assets/seta-claro.png','assets/legenda-escuro.png','assets/legenda-claro.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSAO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// Rede primeiro (sempre a versão mais nova); sem internet, usa a cópia guardada.
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(VERSAO).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
