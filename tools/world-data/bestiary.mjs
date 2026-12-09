// Builds the bestiary dataset: the creature entries, their stat blocks, and what the Atlas says
// about where they live, keeping them, riding them and what they give. Nothing is estimated:
// a value is either read from the Atlas (with its source) or listed as a gap.
import vm from 'node:vm';
import { entries, es, byId, plain, resolve, factsOf, blocksOf, splitRumor, nameIndex, mentions, regionIds, read, readJSON } from './common.mjs';
import uses from './bestiary-uses.mjs';

const blocks = readJSON('statblocks.json');
const trade = (() => { const ctx = { window: {}, console }; vm.createContext(ctx); vm.runInContext(read('trade-catalog.js'), ctx); return ctx.window.KalvatarTradeCatalog; })();

export const vocab = {
  size: { Tiny: ['Tiny', 'Diminuto'], Small: ['Small', 'Pequeño'], Medium: ['Medium', 'Mediano'], Large: ['Large', 'Grande'], Huge: ['Huge', 'Enorme'], Gargantuan: ['Gargantuan', 'Gargantuesco'] },
  type: { Beast: ['Beast', 'Bestia'], 'Swarm of Tiny Beasts': ['Swarm of Tiny Beasts', 'Enjambre de bestias diminutas'] },
  alignment: { Unaligned: ['Unaligned', 'Sin alineamiento'] },
  regions: { 'All regions': ['All regions', 'Todas las regiones'], 'The Sea': ['The Sea', 'El mar'], Below: ['Below', 'Abajo'] },
  uses: { mount: ['Ridden', 'Se monta'], draught: ['Carries or pulls', 'Carga o tira'], products: ['Gives', 'Da'] },
  sections: {
    keeping: ['Can an adventurer keep one?', '¿Puede un aventurero tener uno?'],
    trust: ['Earning its trust', 'Ganarse su confianza'],
    gift: ['Its gift', 'Su don'],
    work: ['The work', 'El trabajo'],
  },
  materials: {},
  statNote: ['Stat blocks are published in English only, as the game documents are.', 'Los stat blocks se publican solo en inglés, como los documentos de juego.'],
  gaps: {
    'no-stat-block': ['No stat block', 'Sin stat block'],
    'no-habitat': ['No habitat or home recorded', 'Sin hábitat ni hogar registrado'],
    'no-kind': ['No kind (companion or working beast) recorded', 'Sin tipo (compañero o bestia de trabajo) registrado'],
    'no-keeping': ['Nothing on keeping or taming', 'Nada sobre tenerlo o domarlo'],
    'no-place': ['Habitat names no place with an entry', 'El hábitat no nombra ningún lugar con entrada'],
  },
};

// Words for materials, and the Spanish words that must be in the matching Spanish passage.
export const MATERIALS = [
  ['cheese', /\bcheeses?\b/i, /\bquesos?\b/i, ['Cheese', 'Queso']],
  ['wool', /\b(wool|fleece|fleeces)\b/i, /\b(lana|vellón|vellones)\b/i, ['Wool', 'Lana']],
  ['silk', /\bsilk\b/i, /\bseda\b/i, ['Silk', 'Seda']],
  ['oil', /\boil\b/i, /\baceite\b/i, ['Oil', 'Aceite']],
  ['hide', /\b(hides?|leather|pelts?)\b/i, /\b(cuero|cueros|pieles|piel|pellejos?)\b/i, ['Hide or leather', 'Cuero o piel']],
  ['feathers', /\b(feathers?|plumes?)\b/i, /\b(plumas?|plumón)\b/i, ['Feathers', 'Plumas']],
  ['shell', /\b(shells?|carapace)\b/i, /\b(conchas?|caparazón|caparazones|carey)\b/i, ['Shell', 'Concha o caparazón']],
  ['scales', /\bscales\b/i, /\bescamas\b/i, ['Scales', 'Escamas']],
  ['ivory', /\b(ivory|tusks?)\b/i, /\b(marfil|colmillos?)\b/i, ['Ivory or tusk', 'Marfil o colmillo']],
  ['horn', /\bhorns?\b/i, /\b(cuernos?|astas?)\b/i, ['Horn', 'Cuerno']],
  ['bone', /\bbones?\b/i, /\bhuesos?\b/i, ['Bone', 'Hueso']],
  ['milk', /\bmilk\b/i, /\bleche\b/i, ['Milk', 'Leche']],
  ['eggs', /\beggs?\b/i, /\bhuevos?\b/i, ['Eggs', 'Huevos']],
  ['meat', /\b(meat|flesh)\b/i, /\bcarne\b/i, ['Meat', 'Carne']],
  ['venom', /\b(venom|poison)\b/i, /\bveneno\b/i, ['Venom', 'Veneno']],
  ['ink', /\bink\b/i, /\btinta\b/i, ['Ink', 'Tinta']],
  ['pearl', /\bpearls?\b/i, /\bperlas?\b/i, ['Pearl', 'Perla']],
  ['dye', /\bdyes?\b/i, /\b(tintes?|tinte)\b/i, ['Dye', 'Tinte']],
  ['teeth', /\b(teeth|tooth|fangs?)\b/i, /\b(dientes?|colmillos?)\b/i, ['Teeth', 'Dientes']],
  ['dung', /\b(dung|manure)\b/i, /\b(estiércol|bosta)\b/i, ['Dung', 'Estiércol']],
  ['blubber', /\b(blubber|tallow)\b/i, /\b(grasa|sebo)\b/i, ['Blubber or tallow', 'Grasa o sebo']],
];
for (const [k, , , l] of MATERIALS) vocab.materials[k] = l;
export const DRAUGHT = [/\b(carr(y|ies)|pulls?|haul|plough|plow|cargo|baggage|sledges?|loads?|harness|freight|raft)\b/i, /\b(carg\w*|tira\w*|arrastr\w*|ara(r|n)?|arado|llev\w*|equipaje|trine\w*|transport\w*|balsa|tiro|acarre\w*|fletes?)\b/i];
export const RIDING = [/\b(ridden|riders?|riding|saddled?|saddles|mounts?|ride|rides)\b/i, /\b(mont(a|an|ada|ado|ura|uras|ar)|jinetes?|sillas?|cabalg\w*)\b/i];


// Stat block parsing (the 2024 layout of statblocks.json).
const num = s => Number(String(s).replace(/[−–]/g, '-').replace(/[^\d.+-]/g, ''));
const field = (b, k) => [...(b.top || []), ...(b.mid || [])].find(x => x[0] === k)?.[1] ?? null;
const XP = { 0: [0, 10], 0.125: [25], 0.25: [50], 0.5: [100], 1: [200], 2: [450], 3: [700], 4: [1100], 5: [1800], 6: [2300], 7: [2900], 8: [3900], 9: [5000], 10: [5900], 11: [7200], 12: [8400], 13: [10000], 14: [11500], 15: [13000], 16: [15000], 17: [18000], 18: [20000], 19: [22000], 20: [25000] };
const PB = cr => cr < 5 ? 2 : cr < 9 ? 3 : cr < 13 ? 4 : cr < 17 ? 5 : cr < 21 ? 6 : 7;
const DIE = { Tiny: 4, Small: 6, Medium: 8, Large: 10, Huge: 12, Gargantuan: 20 };
const avg = (n, d, k) => Math.floor(n * (d + 1) / 2 + k);
const mod = s => Math.floor((s - 10) / 2);

export function parseBlock(b, where, issues) {
  const meta = String(b.meta || '');
  const mm = meta.match(/^(Tiny|Small|Medium|Large|Huge|Gargantuan) (.+?), (.+)$/);
  const size = mm?.[1] || null, type = mm?.[2] || null, alignment = mm?.[3] || null;
  const acRaw = field(b, 'Armor Class'), hpRaw = field(b, 'Hit Points'), init = field(b, 'Initiative'), speedRaw = field(b, 'Speed');
  const crRaw = field(b, 'Challenge') || '';
  const crm = crRaw.match(/^\s*(\d+)(?:\/(\d+))?\s*\(XP ([\d,]+)(?:, or [\d,]+ in lair)?; PB \+(\d+)\)/);
  const cr = crm ? Number(crm[1]) / Number(crm[2] || 1) : null;
  const hpm = String(hpRaw).match(/^(\d+)\s*\((\d+)d(\d+)(?:\s*([+−-])\s*(\d+))?\)/);
  const abil = Object.fromEntries((b.abilities || []).map(([k, s, m]) => [k.toLowerCase(), { score: Number(s), mod: num(m) }]));
  const speed = {};
  for (const part of String(speedRaw || '').split(',')) {
    const m = part.trim().match(/^(?:(Walk|Swim|Fly|Climb|Burrow)\s+)?(\d+) ft\.(.*)$/i);
    if (m) speed[(m[1] || 'walk').toLowerCase()] = Number(m[2]);
  }
  const out = {
    name: b.name, size, type, alignment,
    ac: acRaw == null ? null : { value: num(String(acRaw).split(' ')[0]), raw: acRaw },
    initiative: init == null ? null : { bonus: num(init.split(' ')[0]), score: num((init.match(/\((\d+)\)/) || [])[1]) },
    hp: hpm ? { average: Number(hpm[1]), formula: hpm.slice(2).filter(Boolean).join('').replace(/^(\d+)(\d+)/, '$1d$2') } : null,
    speed: { ...speed, raw: speedRaw },
    cr: crm ? { label: crm[1] + (crm[2] ? '/' + crm[2] : ''), value: cr, xp: num(crm[3]), pb: Number(crm[4]) } : null,
    abilities: Object.fromEntries(Object.entries(abil).map(([k, v]) => [k, v.score])),
    skills: field(b, 'Skills'), senses: field(b, 'Senses'), languages: field(b, 'Languages'),
    immunities: field(b, 'Immunities'), resistances: field(b, 'Resistances'), conditionImmunities: field(b, 'Condition Immunities'),
    traits: {}, notes: (b.notes || []).map(plain), source: where,
  };
  for (const s of b.sections || []) out.traits[s.title] = s.items.map(it => plain(String(it).match(/^\*\*(.+?)\*\*/)?.[1] || '').replace(/\.$/, '')).filter(Boolean);
  if (hpm) out.hp.formula = `${hpm[2]}d${hpm[3]}${hpm[4] ? ` ${hpm[4] === '+' ? '+' : '−'} ${hpm[5]}` : ''}`;

  // Arithmetic the 2024 rules fix. Anything off is reported, never corrected here.
  const say = note => issues.push({ block: where, kind: 'inconsistency', note });
  if (!mm) say(`size, type and alignment not readable in "${meta}"`);
  if (!crm) say(`challenge not readable: "${crRaw}"`);
  else {
    if (!(XP[cr] || []).includes(out.cr.xp)) say(`CR ${out.cr.label} gives ${XP[cr]?.join(' or ')} XP, the block says ${out.cr.xp}`);
    if (PB(cr) !== out.cr.pb) say(`CR ${out.cr.label} gives PB +${PB(cr)}, the block says +${out.cr.pb}`);
  }
  for (const [k, v] of Object.entries(abil)) if (mod(v.score) !== v.mod) say(`${k.toUpperCase()} ${v.score} gives ${mod(v.score) >= 0 ? '+' : '−'}${Math.abs(mod(v.score))}, the block says ${v.mod >= 0 ? '+' : '−'}${Math.abs(v.mod)}`);
  if (hpm) {
    const n = +hpm[2], d = +hpm[3], k = hpm[4] ? (hpm[4] === '+' ? 1 : -1) * +hpm[5] : 0;
    if (avg(n, d, k) !== +hpm[1]) say(`Hit Points ${hpm[1]} but ${n}d${d}${k ? (k > 0 ? ' + ' : ' − ') + Math.abs(k) : ''} averages ${avg(n, d, k)}`);
    if (size && DIE[size] && d !== DIE[size] && !/Swarm/.test(type || '')) say(`a ${size} creature uses d${DIE[size]} for Hit Points, the block uses d${d}`);
    if (/Swarm of Tiny/.test(type || '') && d !== DIE[size]) say(`a ${size} swarm uses d${DIE[size]} for Hit Points, the block uses d${d}`);
    if (abil.con && k !== n * abil.con.mod) say(`Hit Points bonus ${k} is not ${n} × CON ${abil.con.mod >= 0 ? '+' : '−'}${Math.abs(abil.con.mod)} (${n * abil.con.mod})`);
  } else if (hpRaw) say(`Hit Points not readable: "${hpRaw}"`);
  if (out.initiative && abil.dex) {
    const pb = out.cr?.pb || 2, ok = [abil.dex.mod, abil.dex.mod + pb, abil.dex.mod + 2 * pb];
    if (!ok.includes(out.initiative.bonus)) say(`Initiative ${init} is not DEX ${abil.dex.mod} (plus proficiency if any)`);
    if (out.initiative.score && out.initiative.score !== 10 + out.initiative.bonus) say(`Initiative score ${out.initiative.score} is not 10 + ${out.initiative.bonus}`);
  }
  const pp = Number((String(out.senses || '').match(/Passive Perception (\d+)/) || [])[1]);
  const perc = (String(out.skills || '').match(/Perception ([+−-]\d+)/) || [])[1];
  if (pp && abil.wis) { const want = 10 + (perc ? num(perc) : abil.wis.mod); if (pp !== want) say(`Passive Perception ${pp}, expected ${want}`); }
  for (const s of b.sections || []) for (const it of s.items || []) {
    const name = plain(String(it).match(/^\*\*(.+?)\*\*/)?.[1] || '').replace(/\.$/, '');
    const atk = String(it).match(/Attack Roll:\*?\s*([+−-]\d+)/);
    if (atk && out.cr && Object.keys(abil).length === 6) {
      const v = num(atk[1]), pb = out.cr.pb;
      if (!Object.values(abil).some(a => a.mod + pb === v)) say(`${name}: attack ${atk[1]} is not PB +${pb} plus any ability modifier`);
    }
    for (const m of String(it).matchAll(/(\d+) \((\d+)d(\d+)(?:\s*([+−-])\s*(\d+))?\)/g)) {
      const k = m[4] ? (m[4] === '+' ? 1 : -1) * +m[5] : 0;
      if (avg(+m[2], +m[3], k) !== +m[1]) say(`${name}: ${m[0]} averages ${avg(+m[2], +m[3], k)}`);
    }
  }
  return out;
}

export function buildBestiary() {
  const audit = { gaps: [], inconsistencies: [] };
  // Places and regions; the Atlas calls the Central Heartland "the Heartland" throughout.
  // The Coral Courts and the coral cities are the courts the sea peoples keep in the Coral Kingdoms
  // (coral-kingdoms#s0.p0; reading approved by Kafeii, 9 Dec 2026).
  const placeIndex = [...nameIndex(e => e.category === 'place' || ['heartland', 'northern-frontier', 'southern-wilds', 'icy-expanse', 'coral-kingdoms'].includes(e.id)), ['Heartland', 'heartland'], ['Coral Courts', 'coral-kingdoms'], ['coral cities', 'coral-kingdoms']].sort((a, b) => b[0].length - a[0].length);
  const creatures = [];
  const SECTIONS = { keeping: 'Can an adventurer keep one?', trust: 'Earning its trust', gift: 'Its gift', work: 'The work' };
  for (const e of entries.filter(e => e.category === 'creature')) {
    const id = e.id, facts = factsOf(id), visible = blocksOf(id);
    const fact = k => { const f = facts.find(f => f.key === k); return f ? { label: f.label, value: f.value, ref: f.pointer } : null; };
    const kind = fact('Kind');
    const habitatFacts = ['Found in', 'Home'].map(fact).filter(Boolean);
    const places = [...new Set(habitatFacts.flatMap(f => mentions(f.value.en, placeIndex)))];
    const regionOf = p => Object.values(regionIds).includes(p) ? p : regionIds[byId[p].region] || null;
    const regions = [...new Set([regionIds[e.region], ...places.map(regionOf)].filter(Boolean))];
    const regionLabel = vocab.regions[e.region] || (regionIds[e.region] ? [e.region, plain(es[regionIds[e.region]].title)] : [e.region, null]);

    // Sections a reader uses for keeping and uses, whole, in both languages.
    const sections = {};
    for (const [k, title] of Object.entries(SECTIONS)) {
      const si = e.sections.findIndex(s => s.title === title);
      if (si < 0) continue;
      const part = visible.filter(b => b.si === si);
      sections[k] = { title: { en: title, es: plain(es[id].sections[si].title) }, text: { en: part.map(b => plain(b.en)).join(' '), es: part.map(b => plain(b.es)).join(' ') }, ref: `${id}#/sections/${si}` };
    }

    // Riding, draught work and products, hand-read (bestiary-uses.mjs), each with its source.
    const u = uses[id] || {};
    const mount = (u.mount || []).map(r => resolve(r, id).pointer);
    const draught = (u.draught || []).map(r => resolve(r, id).pointer);
    const products = [];
    for (const [material, r] of u.products || []) {
      const ref = resolve(r, id).pointer, row = products.find(x => x.material === material);
      if (row) row.refs.push(ref); else products.push({ material, refs: [ref] });
    }

    // Goods in the Adventurers trade catalogue that are this creature or come from it.
    const stem = e.title.toLowerCase().replace(/^the /, '').replace(/s$/, '');
    const goods = trade.goods.filter(g => g.name && (g.id === id || [g.name[0], ...(g.aliases || [])].some(a => a.toLowerCase().includes(stem))))
      .map(g => ({ id: g.id, kind: g.kind, name: { en: g.name[0], es: g.name[1] }, prices: g.prices, source: g.source }));

    const sb = (blocks[id] || []).map((b, i) => ({ b, i })).filter(({ b }) => b.kind !== 'ship').map(({ b, i }) => parseBlock(b, `statblocks.json#${id}/${i}`, audit.inconsistencies));

    // Prices the Atlas states: facts in coin (both languages) and stat block notes (English only).
    const coin = /\b(Anchors?|Orsals?|Bits?|Crowns?)\b/;
    const prices = facts.filter(f => /^(Price|Sale)$/.test(f.key) || coin.test(f.value.en)).map(f => ({ label: f.label, value: f.value, ref: f.pointer }));
    // Prices written in the entry's own text: the sentence, when each language has exactly one.
    const coinEs = /\b(anclas?|orsal(es)?|bits?)\b/i, cut = t => plain(t).split(/(?<=[.!?])\s+/);
    const pricesInText = visible.filter(b => b.title.en !== 'Rumors' && /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred)\b/i.test(b.en) && coin.test(b.en)).map(b => {
      const a = cut(b.en).filter(x => coin.test(x)), c = cut(b.es || '').filter(x => coinEs.test(x));
      return { ref: b.pointer, ...(a.length === 1 && c.length === 1 ? { en: a[0], es: c[0] } : {}) };
    });
    const priceNotes = sb.flatMap(b => b.notes.filter(n => coin.test(n)).map(n => ({ en: n, source: b.source })));

    const rumors = visible.filter(b => b.title.en === 'Rumors').map(b => { const a = splitRumor(b.en), c = splitRumor(b.es || ''); return { text: { en: a.text, es: c.text }, teller: { en: a.teller, es: c.teller }, ref: b.pointer }; });

    const gaps = [];
    if (!sb.length) gaps.push('no-stat-block');
    if (!habitatFacts.length) gaps.push('no-habitat');
    else if (!places.length && !['All regions'].includes(e.region)) gaps.push('no-place');
    if (!kind) gaps.push('no-kind');
    if (!sections.keeping && !sections.trust) gaps.push('no-keeping');
    for (const g of gaps) audit.gaps.push({ creature: id, gap: g });

    // English and Spanish should have the same paragraphs, so that every reference works in both.
    e.sections.forEach((sec, si) => { for (const key of ['paragraphs', 'list']) { const a = (sec[key] || []).length, b = (es[id].sections?.[si]?.[key] || []).length; if (a !== b) audit.inconsistencies.push({ creature: id, kind: 'inconsistency', note: `Section "${sec.title}" has ${a} ${key} in English and ${b} in Spanish.`, ref: `${id}#/sections/${si}` }); } });

    // A size written in the entry's facts should match the stat block.
    const sizeFact = fact('Size');
    if (sizeFact && sb[0]?.size && /elephant/i.test(sizeFact.value.en) && !['Huge', 'Gargantuan'].includes(sb[0].size)) audit.inconsistencies.push({ creature: id, kind: 'inconsistency', note: `Size fact "${sizeFact.value.en}" but the block is ${sb[0].size}` });

    creatures.push({
      id, name: { en: e.title, es: plain(es[id].title) },
      region: { en: regionLabel[0], es: regionLabel[1], id: regionIds[e.region] || null },
      kind: kind ? { label: kind.value, ref: kind.ref } : null,
      facts: Object.fromEntries(facts.filter(f => f.key !== 'Kind').map(f => [f.key, { label: f.label, value: f.value, ref: f.pointer }])),
      habitat: { facts: habitatFacts, places, regions },
      sizes: [...new Set(sb.map(x => x.size).filter(Boolean))],
      types: [...new Set(sb.map(x => x.type).filter(Boolean))],
      cr: sb.map(x => x.cr?.label).filter(Boolean),
      statBlocks: sb,
      sections, mount, draught, products, tradeGoods: goods, prices, pricesInText, priceNotes, rumors, gaps,
    });
  }
  return { creatures, audit };
}
