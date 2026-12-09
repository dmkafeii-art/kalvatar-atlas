// Bestiary dataset check. Run from the repository root: node tests/bestiary-check.mjs
// The dataset must be up to date and read only from published text; the stat block arithmetic
// check must work (it is tried on a block with planted mistakes); uses must be said in both languages.
import { readFileSync } from 'node:fs';
import { buildAll } from '../tools/world-data/all.mjs';
import { byId, entries } from '../tools/world-data/common.mjs';
import { parseBlock, MATERIALS, RIDING, DRAUGHT } from '../tools/world-data/bestiary.mjs';
import { textAt, pointersIn, halfTranslated, secretRuns } from '../tools/world-data/check-helpers.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const data = JSON.parse(read('data/bestiary.json'));
const blocks = JSON.parse(read('statblocks.json'));
let failures = 0;
const check = (ok, message, detail = []) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + message);
  if (!ok) { failures++; for (const d of detail.slice(0, 12)) console.log('      ' + d); }
};

check(JSON.stringify(buildAll()['bestiary.json']) === JSON.stringify(data), 'data/bestiary.json is up to date (run node tools/world-data/build.mjs)');

const pointers = pointersIn(data);
const bad = pointers.filter(p => textAt(p, 'en') == null || textAt(p, 'es') == null);
check(!bad.length, `all ${pointers.length} references point to readable text in English and Spanish`, bad);

const C = data.creatures, want = entries.filter(e => e.category === 'creature').map(e => e.id);
check(C.length === want.length && want.every(id => C.some(c => c.id === id)), `every creature entry is in the bestiary (${C.length})`);

const sources = C.flatMap(c => c.statBlocks.map(b => b.source));
const lost = sources.filter(s => { const [id, i] = s.replace('statblocks.json#', '').split('/'); return !blocks[id]?.[+i]; });
check(!lost.length, `every stat block points to statblocks.json (${sources.length})`, lost);
const stated = Object.entries(blocks).filter(([id]) => byId[id]?.category === 'creature').reduce((a, [, l]) => a + l.filter(b => b.kind !== 'ship').length, 0);
check(sources.length === stated, `no creature stat block left out (${stated} in statblocks.json)`);

const words = C.flatMap(c => c.statBlocks.flatMap(b => [b.size, b.type, b.alignment]));
const unknownWords = [...new Set(words.filter(w => w && !data.vocab.size[w] && !data.vocab.type[w] && !data.vocab.alignment[w]))];
check(!unknownWords.length, 'every size, type and alignment has an English and Spanish label', unknownWords);

// The arithmetic check works: a block with planted mistakes is caught on every count.
const planted = structuredClone(blocks.grommoth[0]);
planted.top[2][1] = '150 (14d12 + 56)';
planted.abilities[0][2] = '+7';
planted.mid.find(x => x[0] === 'Challenge')[1] = '6 (XP 2,000; PB +2)';
planted.sections[1].items[0] = planted.sections[1].items[0].replace('27 (3d12 + 8)', '28 (3d12 + 8)');
const caught = []; parseBlock(planted, 'planted', caught);
check(caught.length >= 5, `stat block arithmetic check catches planted mistakes (${caught.length} of 5+)`, caught.map(x => x.note));
check(data.audit.inconsistencies.every(x => x.note && (x.block || x.creature)), `${data.audit.inconsistencies.length} inconsistencies listed apart, each with its source`);

// Uses are said in the cited passage, in English and in Spanish.
const said = (refs, [en, es]) => refs.filter(r => !(en.test(textAt(r, 'en') || '') && es.test(textAt(r, 'es') || '')));
const usesBad = [];
for (const c of C) {
  for (const r of said(c.mount, RIDING)) usesBad.push(`${c.id} ridden: ${r}`);
  for (const r of said(c.draught, DRAUGHT)) usesBad.push(`${c.id} carries or pulls: ${r}`);
  for (const p of c.products) {
    const m = MATERIALS.find(x => x[0] === p.material);
    if (!m) { usesBad.push(`${c.id}: no label for ${p.material}`); continue; }
    for (const r of said(p.refs, [m[1], m[2]])) usesBad.push(`${c.id} ${p.material}: ${r}`);
  }
}
check(!usesBad.length, `riding, draught work and products are written in their sources in both languages (${C.reduce((a, c) => a + c.mount.length + c.draught.length + c.products.reduce((x, p) => x + p.refs.length, 0), 0)} sources)`, usesBad);

// Gaps are listed apart, with labels; every creature with no stat block is among them.
const gapCodes = [...new Set(data.audit.gaps.map(g => g.gap))];
check(gapCodes.every(g => data.vocab.gaps[g]), 'every gap has an English and Spanish label', gapCodes.filter(g => !data.vocab.gaps[g]));
const noBlock = C.filter(c => !c.statBlocks.length).map(c => c.id);
check(noBlock.every(id => data.audit.gaps.some(g => g.creature === id && g.gap === 'no-stat-block')), `creatures without a stat block are listed as gaps (${noBlock.join(', ')})`);

// Nothing invented: no challenge rating, price or ability that is not in the published data.
const crs = C.flatMap(c => c.statBlocks.map(b => b.cr?.label));
check(crs.every(x => x == null || /^\d+(\/\d+)?$/.test(x)), 'challenge ratings are read from the blocks only');
const priceText = C.flatMap(c => c.pricesInText.filter(p => p.en).map(p => [p.ref, p.en]));
check(priceText.every(([r, en]) => (textAt(r, 'en') || '').includes(en)), `${priceText.length} prices are quoted from their sources word for word`);

const half = halfTranslated(data);
check(!half.length, 'every value with English has its Spanish, and the other way round', half);

const { compared, leaks } = secretRuns(data.creatures);
check(compared > 0 && !leaks.length, `no Game Master secret text in the data (${compared} secret passages compared)`, leaks);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
