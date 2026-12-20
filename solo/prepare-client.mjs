// Build only the solo browser surface. Never copy the repository, raw entries, server code or private lore.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,rmSync,existsSync,realpathSync} from 'node:fs';
import {join,dirname,resolve,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {LIVING_ASSETS} from './server/lib/living-world.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=join(root,'.solo-build','client');
const catalog=JSON.parse(readFileSync(join(root,'solo/data/catalog.public.json'),'utf8'));
const fixed=new Map([
 ['solo/ui/sheet-import.mjs','ui/sheet-import.mjs'],['character-pdf.mjs','character-pdf.mjs'],['character-manual.mjs','character-manual.mjs'],['character-play.mjs','character-play.mjs'],['vendor/pdfjs/pdf.mjs','vendor/pdfjs/pdf.mjs'],['vendor/pdfjs/pdf.worker.mjs','vendor/pdfjs/pdf.worker.mjs'],['vendor/pdfjs/LICENSE','vendor/pdfjs/LICENSE'],
 ['solo/ui/soundtrack.mjs','ui/soundtrack.mjs'],['solo/ui/portrait.mjs','ui/portrait.mjs'],['soundtrack-data.js','soundtrack-data.js'],
 ['origins.js','origins.js'],['origins.css','origins.css'],['solo/ui/alpha.html','index.html'],['solo/ui/alpha.css','ui/alpha.css'],['solo/ui/alpha.mjs','ui/alpha.mjs'],
 ['solo/rules.mjs','rules.mjs'],['solo/character.mjs','character.mjs'],['solo/data/catalog.public.json','data/catalog.public.json'],
 ['assets/fonts/atlas-serif.woff','assets/fonts/atlas-serif.woff'],
 ['assets/scenes/goldwind-painterly-v2-960.webp','assets/scenes/goldwind-painterly-v2-960.webp']
]);
const soundtrackSource=readFileSync(join(root,'soundtrack-data.js'),'utf8');
const soundtrack=JSON.parse(soundtrackSource.slice(soundtrackSource.indexOf('['),soundtrackSource.lastIndexOf(']')+1));
for(const t of soundtrack){const value=t.src;if(!/^assets\/soundtrack\/[a-z0-9-]+\.mp3$/.test(value)||!existsSync(join(root,value)))throw Error('Missing or unsafe soundtrack asset');fixed.set(value,value)}
for(const place of catalog.starts){for(const value of [place.image?.src,place.image?.thumb]){if(!value)continue;if(!/^assets\/[A-Za-z0-9_./-]+\.(webp|jpg|jpeg|png)$/i.test(value)||value.split('/').includes('..'))throw Error('Unsafe asset path');if(existsSync(join(root,value)))fixed.set(value,value);else console.warn('Optional start art absent:',value)}}
for(const p of catalog.peoples.filter(p=>p.playable)){const value=p.image?.thumb;if(!value)continue;if(!/^assets\/[A-Za-z0-9_./-]+\.(webp|jpg|jpeg|png)$/i.test(value)||value.split('/').includes('..'))throw Error('Unsafe people asset');if(existsSync(join(root,value)))fixed.set(value,value)}
for(const value of LIVING_ASSETS){if(!/^assets\/[a-z0-9/-]+\.(webp|png|jpg)$/i.test(value)||value.split('/').includes('..'))throw Error('Unsafe living-world asset');if(!existsSync(join(root,value)))throw Error('Missing approved living-world art: '+value);fixed.set(value,value)}
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
for(const [source,target] of fixed){const src=realpathSync(join(root,source)),rel=relative(realpathSync(root),src);if(rel.startsWith('..')||isAbsolute(rel))throw Error('Source escapes repository');const dest=resolve(out,target);const targetRel=relative(resolve(out),dest);if(!targetRel||targetRel.startsWith('..')||isAbsolute(targetRel))throw Error('Target escapes client');mkdirSync(dirname(dest),{recursive:true});copyFileSync(src,dest)}
writeFileSync(join(out,'_headers'), '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  Content-Security-Policy: default-src \'self\'; script-src \'self\'; style-src \'self\'; img-src \'self\' data:; font-src \'self\'; connect-src \'self\'; worker-src \'self\'; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'; form-action \'self\'\n/index.html\n  Cache-Control: no-cache\n');
console.log('Prepared solo client with '+fixed.size+' allowlisted files at .solo-build/client');
