// Builds the noble houses dataset from the published entries and the hand-read people file.
import { entries, es, byId, plain, resolve, factsOf, blocksOf, sectionIndex, splitRumor, nameIndex, mentions, regionIds, readJSON } from './common.mjs';
import people from './houses-people.mjs';

const FACT_KEYS = {
  'Known as': 'knownAs', Rank: 'rank', Region: 'region', Sigil: 'sigil', Motto: 'motto',
  Head: 'head', Heir: 'heir', 'Heir presumptive': 'heirPresumptive', Seat: 'seat',
  Holding: 'holding', Dominion: 'dominion', Trades: 'trades', Income: 'income',
  Bannermen: 'bannermen', Household: 'household', 'Full muster': 'fullMuster',
  Warships: 'warships', 'Merchant hulls': 'merchantHulls', 'Front Levy (175 EC)': 'frontLevy',
  Allies: 'allies', Rivals: 'rivals', Bloodline: 'bloodline', 'House-god': 'houseGod',
  'Notable kin': 'notableKin', 'Formerly styled': 'formerlyStyled', 'Ruler of the century': 'rulerOfTheCentury',
  Office: 'office', "The family's memory": 'familyMemory',
};
// What a reader expects to find for every house; missing ones are listed as unknown.
const EXPECTED = ['knownAs', 'rank', 'sigil', 'motto', 'head', 'seat', 'holdings', 'allies', 'rivals'];

export const vocab = {
  roles: {
    head: ['Head of the house', 'Cabeza de la casa'],
    heir: ['Heir', 'Heredero'],
    'heir-presumptive': ['Heir presumptive', 'Heredero presunto'],
    'next-of-blood': ['Next of the blood', 'Siguiente en la sangre'],
    family: ['Listed among the family', 'En la familia'],
    kin: ['Kin (stated)', 'Pariente (declarado)'],
    'cousin-of-house': ['Cousin of the house', 'Prima o primo de la casa'],
    'married-in': ['Married into the house', 'Entró por matrimonio'],
    household: ['Serves the house, not of the blood', 'Sirve a la casa, no es de la sangre'],
    struck: ['Struck from the house or disowned', 'Borrado de la casa o repudiado'],
    adopted: ['Adopted', 'Adoptado'],
    founder: ['Founder', 'Fundador'],
    historical: ['Historical', 'Histórico'],
    external: ['Outside the house', 'Fuera de la casa'],
  },
  kin: {
    parent: ['Parent of', 'Progenitor de'],
    sibling: ['Sibling of', 'Hermano de'],
    spouse: ['Married to', 'Casado con'],
    cousin: ['Cousin of', 'Primo de'],
    'aunt-uncle': ['Aunt or uncle of', 'Tío de'],
    grandparent: ['Grandparent of', 'Abuelo de'],
    'adoptive-parent': ['Adoptive parent of', 'Progenitor adoptivo de'],
    'adoptive-sibling': ['Adoptive sibling of', 'Hermano adoptivo de'],
  },
  unnamed: {
    child: ['Children', 'Hijos'], parent: ['Parent', 'Progenitor'], sibling: ['Siblings', 'Hermanos'],
    spouse: ['Spouse', 'Cónyuge'], grandparent: ['Grandparent', 'Abuelo'], grandchild: ['Grandchildren', 'Nietos'],
  },
  ties: {
    marriage: ['Married into', 'Emparentada por matrimonio con'],
    'marriage-contract': ['Marriage contract', 'Contrato de matrimonio'],
    kin: ['Kin of', 'Pariente de'],
  },
  status: {
    confirmed: ['Stated in the Atlas', 'Dicho en el Atlas'],
    rumor: ['Rumour', 'Rumor'],
    unknown: ['Not recorded', 'Sin registrar'],
    'not-named': ['Not named', 'Sin nombrar'],
    implied: ['Implied by the text; reading approved by Kafeii (9 Dec 2026)', 'Implícito en el texto; lectura aprobada por Kafeii (9 dic 2026)'],
  },
  rankGroups: {},
};

const pair = ([en, es]) => ({ en, es });
const isRumorRef = r => /Rumors?$/.test(r.section?.en || '');
const surnames = Object.fromEntries(entries.filter(e => e.category === 'houses' && e.id !== 'noble-houses')
  .map(e => [e.title.replace(/^House /, ''), es[e.id].title.replace(/^Casa /, '')]));
const toSpanishName = n => n && Object.entries(surnames).reduce((s, [a, b]) => s.replace(new RegExp(`\\b${a}\\b`, 'g'), b), n);

// The overview names the Five, the Highlords, the Marchlords and the Warden.
function rankGroups() {
  const id = 'noble-houses', out = {};
  const en = byId[id].sections[0], sp = es[id].sections[0];
  const groups = [];
  const lines = [...(en.paragraphs || [])].map((p, k) => ({ en: p, es: sp.paragraphs[k], k }));
  const houseNames = entries.filter(e => e.category === 'houses' && e.id !== 'noble-houses').map(e => [e.title.replace(/^House /, ''), e.id]);
  let current = null;
  for (const l of lines) {
    const t = plain(l.en);
    if (/^There are twenty Major Houses/.test(t)) current = { key: 'five', label: { en: 'The Five', es: 'Las Cinco' }, k: l.k };
    else if (/^The Highlords:/.test(t)) current = { key: 'highlords', label: { en: 'The Highlords', es: plain(l.es).split(':')[0] }, k: l.k };
    else if (/^The Marchlords:/.test(t)) current = { key: 'marchlords', label: { en: 'The Marchlords', es: plain(l.es).split(':')[0] }, k: l.k };
    else if (/^The Warden:/.test(t)) current = { key: 'warden', label: { en: 'The Warden', es: plain(l.es).split(':')[0] }, k: l.k };
    else if (/^The bannermen:|^Knightly orders:|^Grand Dame/.test(t)) current = null;
    if (!current) continue;
    for (const [n, hid] of houseNames) if (new RegExp(`(^|[^\\p{L}])${n}(?![\\p{L}])`, 'u').test(t) && !out[hid]) out[hid] = { group: current.key, ref: `${id}#/sections/0/paragraphs/${l.k}` };
    groups.push(current);
  }
  for (const g of groups) vocab.rankGroups[g.key] = [g.label.en, g.label.es];
  return out;
}

export function buildHouses(audit) {
  const groups = rankGroups();
  // House names, plus each house's "Known as" (the Rose House, the Even Hand…).
  const houseIndex = nameIndex(e => e.category === 'houses' && e.id !== 'noble-houses');
  for (const e of entries.filter(e => e.category === 'houses' && e.id !== 'noble-houses')) {
    const k = factsOf(e.id).find(f => f.key === 'Known as')?.value.en.replace(/^the /, '');
    if (k && /^[A-Z]/.test(k) && k.split(' ').length <= 5) houseIndex.push([k, e.id]);
  }
  houseIndex.sort((a, b) => b[0].length - a[0].length);
  // Other entries; "the University" is how the houses' facts name the University of Kalvatar.
  const anyIndex = [...nameIndex(e => e.category !== 'houses' || e.id === 'noble-houses'), ['University', 'university']].sort((a, b) => b[0].length - a[0].length);
  const placeIndex = nameIndex(e => e.category === 'place');
  const heldBy = entries.filter(e => e.category === 'place').flatMap(e => factsOf(e.id).filter(f => /^Held by|^Who sits here/.test(f.key)).map(f => ({ place: e.id, ...f })));
  const rumors = readJSON('rumors.json'), rumorsEs = Object.fromEntries(readJSON('rumors_es.json').map(r => [r.id, r]));
  const houses = [];

  for (const e of entries.filter(e => e.category === 'houses' && e.id !== 'noble-houses')) {
    const id = e.id, facts = factsOf(id), cur = people[id] || { members: [], kin: [] };
    const field = {}, other = [];
    for (const f of facts) {
      const key = FACT_KEYS[f.key];
      const v = { label: f.label, value: f.value, ref: f.pointer };
      if (key) field[key] = v; else other.push(v);
    }
    // Links in the fact values: other houses, places and powers named there.
    const link = (v, idx) => v ? mentions(v.value.en, idx, [id]) : [];
    for (const k of ['allies', 'rivals']) if (field[k]) field[k].houses = link(field[k], houseIndex), field[k].entries = link(field[k], anyIndex);
    for (const k of ['seat', 'holding', 'dominion']) if (field[k]) field[k].places = link(field[k], placeIndex);
    const holdings = [field.seat, field.holding, field.dominion].filter(Boolean);

    // Places whose own facts say the house holds them.
    const title = e.title, short = title.replace(/^House /, '');
    const heldHere = heldBy.filter(f => new RegExp(`House ${short}\\b`).test(f.value.en)).map(f => ({ place: f.place, label: f.label, value: f.value, ref: f.pointer }));

    // Members and kinship.
    const members = cur.members.map(m => {
      const refs = m.refs.map(r => resolve(r, id));
      const lead = refs.find(r => r.kind !== 'fact' && /^\*\*/.test(r.rawEn || '') && r.rawEn.slice(0, 80).includes(m.name.split(' ')[0]));
      const nameEs = toSpanishName(m.name);
      return {
        key: m.key, id: `${id}/${m.key}`,
        name: { en: m.name, es: nameEs },
        ...(m.fullName ? { fullName: { en: m.fullName, es: toSpanishName(m.fullName) } } : {}),
        ...(m.also ? { also: m.also } : {}),
        ...(m.title ? { title: pair(m.title) } : {}),
        entry: m.entry || null,
        roles: m.roles,
        ...(m.implied ? { implied: m.implied } : {}),
        ...(m.deceased ? { deceased: true } : {}),
        status: refs.every(isRumorRef) ? 'rumor' : 'confirmed',
        refs: refs.map(r => r.pointer),
        ...(lead ? { text: { en: lead.en, es: lead.es } } : {}),
        ...(m.note ? { note: m.note } : {}),
      };
    });
    const keys = new Set(members.map(m => m.key));
    const kinMap = new Map();
    const addKin = (a, rel, b, ref, status) => {
      for (const k of [a, b]) if (!keys.has(k)) throw new Error(`${id}: kinship names unknown member ${k}`);
      const sym = ['sibling', 'spouse', 'cousin', 'adoptive-sibling'].includes(rel);
      const [x, y] = sym && a > b ? [b, a] : [a, b];
      const r = resolve(ref, id), k = `${x}|${rel}|${y}`;
      const st = status || (isRumorRef(r) ? 'rumor' : 'confirmed');
      const row = kinMap.get(k) || { a: `${id}/${x}`, rel, b: `${id}/${y}`, status: st, refs: [] };
      if (st === 'confirmed' || (st === 'implied' && row.status === 'rumor')) row.status = st;
      if (!row.refs.includes(r.pointer)) row.refs.push(r.pointer);
      kinMap.set(k, row);
    };
    for (const k of cur.kin || []) {
      if (Array.isArray(k)) addKin(...k);
      else for (let i = 0; i < k.group.length; i++) for (let j = i + 1; j < k.group.length; j++) addKin(k.group[i], k.rel, k.group[j], k.ref, k.status);
    }
    const unnamed = (cur.unnamed || []).map(u => {
      if (!keys.has(u.of)) throw new Error(`${id}: unnamed kin of unknown ${u.of}`);
      const r = resolve(u.ref, id);
      return { of: `${id}/${u.of}`, kin: u.kin, count: u.count ?? null, ...(u.named ? { named: u.named.map(n => `${id}/${n}`) } : {}), ...(u.family ? { family: u.family, familyHouse: mentions(u.family, houseIndex)[0] || null } : {}), ...(u.deceased ? { deceased: true } : {}), status: u.status || (isRumorRef(r) ? 'rumor' : 'confirmed'), ref: r.pointer };
    });

    const ties = (cur.ties || []).map(x => {
      const r = resolve(x.ref, id);
      return { ...(x.house ? { house: x.house } : x.entry ? { entry: x.entry } : { name: x.name }), kind: x.kind, status: x.status || (isRumorRef(r) ? 'rumor' : 'confirmed'), ref: r.pointer, ...(x.note ? { note: x.note } : {}) };
    });

    // Heir status.
    const heirText = field.heir?.value.en || '';
    const impliedHeir = members.find(m => m.implied?.includes('heir'));
    const heir = field.heir ? (/^not named/i.test(heirText) ? 'not-named' : 'named') : field.heirPresumptive ? 'heir-presumptive' : impliedHeir ? 'implied' : 'unknown';

    // Bannermen and orders listed in the Bannermen section.
    const bi = sectionIndex(id, 'Bannermen');
    const bannermen = bi < 0 ? [] : blocksOf(id).filter(b => b.si === bi && /^\*\*[^*]+\*\*/.test(b.en)).map(b => {
      const split = s => { const m = String(s).match(/^\*\*([^*]+?)\*\*,?\s*(.*)$/s); const rest = m?.[2] || ''; const cut = rest.indexOf('. '); return { name: plain(m?.[1] || ''), rank: plain(cut < 0 ? rest.replace(/\.$/, '') : rest.slice(0, cut)), text: plain(cut < 0 ? '' : rest.slice(cut + 2)) }; };
      const a = split(b.en), c = split(b.es || '');
      return { name: { en: a.name, es: c.name }, kind: /^House /.test(a.name) ? 'house' : 'other', rank: { en: a.rank, es: c.rank }, text: { en: a.text, es: c.text }, ref: b.pointer };
    });

    // Rumours: the house's own Rumors section, and the Atlas rumour list where it names the house.
    const ri = sectionIndex(id, 'Rumors');
    const houseRumors = ri < 0 ? [] : blocksOf(id).filter(b => b.si === ri).map(b => {
      const a = splitRumor(b.en), c = splitRumor(b.es || '');
      return { text: { en: a.text, es: c.text }, teller: { en: a.teller, es: c.teller }, status: 'rumor', ref: b.pointer };
    });
    for (const r of rumors.filter(r => (r.entries || []).includes(id))) {
      const s = rumorsEs[r.id];
      houseRumors.push({ text: { en: plain(r.text), es: plain(s?.text) }, teller: { en: plain(r.heardAt), es: plain(s?.heardAt) }, status: 'rumor', ref: `rumors.json#${r.id}` });
    }

    const friends = sectionIndex(id, 'Friends and rivals');
    const regionName = field.region?.value.en || e.region;
    const unknown = EXPECTED.filter(k => k === 'holdings' ? !holdings.length : !field[k]);
    if (heir === 'unknown') unknown.push('heir');

    houses.push({
      id, name: { en: e.title, es: es[id].title },
      type: id === 'house-wingate' ? 'family' : /^minor house/.test(field.rank?.value.en || '') ? 'minor' : 'noble',
      region: { en: e.region, es: regionIds[e.region] ? plain(es[regionIds[e.region]].title) : null, id: regionIds[e.region] || null },
      rankGroup: groups[id] || null,
      facts: field, otherFacts: other,
      heir: { status: heir, ...(heir === 'implied' ? { member: impliedHeir.id } : {}) },
      holdings: holdings.map(h => h.ref), heldBy: heldHere,
      members, kinship: [...kinMap.values()], unnamedKin: unnamed, ties,
      bannermen, rumors: houseRumors,
      friendsAndRivals: friends < 0 ? null : `${id}#/sections/${friends}`,
      unknown,
    });
    // The places that say they are held by the house should name its head.
    for (const h of heldHere) {
      const under = h.value.en.match(/under (?:Lord|Lady) ([^,;]+)/)?.[1];
      const head = field.head?.value.en || '';
      if (under && !head.includes(under.trim())) audit.push({ house: id, kind: 'inconsistency', note: `${h.place} says "${h.value.en}", but the house's Head is "${head}".`, refs: [h.ref, field.head?.ref].filter(Boolean) });
    }
    if (!groups[id] && id !== 'house-wingate' && !/^minor house/.test(field.rank?.value.en || '')) audit.push({ house: id, kind: 'inconsistency', note: 'Not named in the rank groups of The Noble Houses overview.' });
    if (!regionName.startsWith(e.region)) audit.push({ house: id, kind: 'inconsistency', note: `Region fact "${regionName}" differs from the entry region "${e.region}".` });
  }
  return houses;
}
