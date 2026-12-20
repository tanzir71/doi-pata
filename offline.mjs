// Garam Tawa's relative-path offline bundle, isolated to this game's scope.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('docs', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== '.nojekyll' && f.name !== 'sw.js')
  .map((f) => (f.parentPath + '/' + f.name).replaceAll('\\', '/').slice(5))
const digest = createHash('sha256')
for (const path of files) digest.update(readFileSync('docs/' + path))
const prefix = 'doi-pata-' + digest.digest('hex').slice(0, 12)
writeFileSync(
  'docs/sw.js',
  `const key='${prefix}',files=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key)
 for(let i=0;i<files.length;i+=12)await cache.addAll(files.slice(i,i+12).map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('doi-pata-')&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{const cache=await caches.open(key)
 return await cache.match(e.request.mode==='navigate'?'index.html':e.request.url,{ignoreSearch:true,ignoreVary:true})||fetch(e.request)})())
})`,
)
