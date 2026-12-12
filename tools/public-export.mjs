import {readFileSync, existsSync} from 'node:fs';
import {join, basename} from 'node:path';
import {execFileSync} from 'node:child_process';

const path = process.env.GM_SECRETS_FILE || 'gm-secrets.json';
export const privateData = process.env.GM_SECRETS_FILE || existsSync(path)
  ? JSON.parse(readFileSync(path,'utf8')) : null;

function* runs(text) {
  const words = text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  for (let i=0; i+8<=words.length; i++) yield words.slice(i,i+8).join(' ');
}

export function detector(data) {
  const phrases = new Set();
  let compared = 0;
  for (const entry of Object.values(data || {})) {
    for (const lang of ['en','es']) {
      const {title, paragraphs, list} = entry[lang];
      if (typeof title !== 'string' || !Array.isArray(paragraphs) || !Array.isArray(list) ||
          ![...paragraphs,...list].every(s => typeof s === 'string')) throw Error('Invalid GM export');
      for (const text of [title,...paragraphs,...list]) {
        compared++;
        for (const run of runs(text)) phrases.add(run);
      }
    }
  }
  if (data && !compared) throw Error('Empty GM export');
  function matches(text) {
    if (!phrases.size) return false;
    for (const run of runs(text)) if (phrases.has(run)) return true;
    return false;
  }
  function unsafe(name, raw) {
    if (basename(name) === 'gm-secrets.json' || /(?:["']secret["']|\bsecret)\s*:/i.test(raw)) return true;
    if (name.endsWith('.json')) {
      let found = false;
      JSON.parse(raw,(k,v)=>{
        if (k === 'secret' || (k === 'title' && /^(Game Master['’]s secrets|Secretos del Máster|Secretos del DJ)$/i.test(v))) found=true;
        if (typeof v === 'string' && matches(v)) found=true;
        return v;
      });
      if (found) return true;
    }
    return matches(raw) || matches(raw.replace(/<[^>]+>/g,' ').replace(/&\w+;/g,' '));
  }
  return {compared, unsafe};
}

export const scan = detector(privateData);
export function checkPublic(root, files) {
  files ??= execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
  const bad = [];
  for (const name of files) {
    if (/\.(webp|jpg|png|woff2?|mp3|ico|pdf|zip)$/i.test(name)) continue;
    if (scan.unsafe(name,readFileSync(join(root,name),'utf8'))) bad.push(name);
  }
  if (bad.length) throw Error('Blocked public export in '+bad.length+' file(s). Review locally before publishing.');
  console.log('Public fields checked. '+(privateData ? 'Private comparison passed.' : 'Private comparison skipped (no local file).'));
}
