/* Standalone Cloudflare Pages build: no dependencies, no Atlas/server data. */
import {mkdir,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(root,'portal-dist');
const html=await readFile(resolve(root,'portal/index.html'),'utf8');
const media=[...new Set([...html.matchAll(/\.\.\/assets\/([\w./-]+\.(?:webp|woff2?|mp3|svg))/g)].map(m=>m[1]))];
media.push('fonts/cormorant-OFL.txt');
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
for(const name of media){
  const source=resolve(root,'assets',name),target=resolve(out,'assets',name);
  await mkdir(dirname(target),{recursive:true});
  await copyFile(source,target);
}
await writeFile(resolve(out,'index.html'),html.replaceAll('../assets/','./assets/'));
await writeFile(resolve(out,'_headers'),'/\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n/assets/*\n  Cache-Control: public, max-age=86400\n');
console.log('Portal built with '+media.length+' allowlisted assets; no Atlas data, runtime or credentials.');
