/* Relations between entries: who and what each entry is connected to, and how.
 *
 * Built only from what the Atlas already says, never inferred:
 *  - related: the entry's own "related" list, written with the entry;
 *  - fact:    a fact whose value names another entry ("Founder: Archmage Eamos"), with its label;
 *  - region:  the entry's region is an entry of its own ("Central Heartland");
 *  - mention: the entry's text names another entry, found with the auto-linker's names and rules.
 * A link one entry makes to another is not copied in the other direction: of() shows both
 * directions separately, so a one-way link stays one-way.
 *
 * For the views Nova designs (read-only, no side effects):
 *   AtlasRelations.of(id)              → every connection of an entry, strongest first, grouped by kind of entry
 *   AtlasRelations.path(fromId, toId)  → the shortest chain of connections between two entries
 *   AtlasRelations.around(id, depth)   → nodes and links for a small graph around an entry
 *   AtlasRelations.ready               → resolves when the text mentions are counted (they are found
 *                                        while the page is idle; of() works before that without them)
 *   AtlasRelations.check()             → data problems (related ids that do not exist, links to itself)
 * Entries a campaign has not unlocked yet are left out of every answer.
 */
window.AtlasRelations = (() => {
  'use strict';
  const WEIGHT = { fact: 4, related: 3, region: 2, mention: 1 };
  const GROUPS = {
    people: ['folk', 'outlaws', 'gods', 'savage-lords', 'people', 'foes'],
    houses: ['houses'],
    powers: ['power'],
    places: ['place'],
    other: ['culture', 'creature', 'trade', 'history']
  };
  const groupOf = category => Object.keys(GROUPS).find(g => GROUPS[g].includes(category)) || 'other';
  const fold = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'");
  const bare = s => fold(s).replace(/^(?:the|el|la|los|las)\s+/, '').trim();

  // The Atlas's own data (app.js globals), read when needed so the language and campaign are current.
  const all = () => (typeof entries !== 'undefined' ? entries : []);
  const find = id => (typeof byId !== 'undefined' ? byId[id] : null);
  const readable = id => !!find(id) && (!window.Pack2 || window.Pack2.canRead(id));

  let graph = null, built = -1, mentionsFor = -1, scanning = null, resolveReady;
  const ready = new Promise(r => { resolveReady = r; });

  // Names that can stand for an entry in a fact or a region. An alias written with its article
  // ("the Nine") only matches with the article, so a plain "Nine" stays a number.
  function names() {
    const map = new Map(), put = (k, id) => { if (k && !map.has(k)) map.set(k, id); };
    for (const e of all()) for (const n of e.aliases || []) { put(fold(n), e.id); if (bare(n) === fold(n)) put(bare(n), e.id); }
    for (const e of all()) { map.set(fold(e.title), e.id); map.set(bare(e.title), e.id); } // a title wins over another entry's alias
    return map;
  }
  const lookupName = (map, text) => /\p{Lu}/u.test(text) ? map.get(fold(text).trim()) || map.get(bare(text)) : null;
  function link(g, from, to, kind, label) {
    if (!to || from === to || !g.nodes.has(to)) return;
    const key = from + '>' + to;
    let edge = g.edges.get(key);
    if (!edge) { edge = { from, to, related: false, region: false, facts: [], mentions: 0 }; g.edges.set(key, edge); g.out.get(from).add(to); g.in.get(to).add(from); }
    if (kind === 'fact') { if (!edge.facts.includes(label)) edge.facts.push(label); }
    else if (kind === 'mention') edge.mentions++;
    else edge[kind] = true;
  }

  // related, fact and region links: cheap, built at once
  function build() {
    const list = all();
    if (graph && built === list.length && graph.list === list) return graph;
    const g = { list, nodes: new Map(list.map(e => [e.id, e])), edges: new Map(), out: new Map(), in: new Map() };
    for (const e of list) { g.out.set(e.id, new Set()); g.in.set(e.id, new Set()); }
    const lookup = names();
    for (const e of list) {
      for (const r of e.related || []) link(g, e.id, r, 'related');
      const region = lookupName(lookup, e.region || '');
      if (region && g.nodes.get(region)?.category === 'place') link(g, e.id, region, 'region');
      for (const [label, value] of e.facts || []) {
        // the whole value, or each part of a list ("the Commons, the Sovereign Harbor, the Sentinel Docks")
        const parts = [value, ...String(value).split(/\s*(?:,|;| and | y | or | o )\s*/)];
        for (const p of new Set(parts)) link(g, e.id, lookupName(lookup, p), 'fact', label);
      }
    }
    graph = g; built = list.length; mentionsFor = -1;
    return g;
  }

  // mentions: the same names and context rules as the auto-linker (app.js), scanned in small batches while idle
  function scanMentions() {
    const g = build();
    if (mentionsFor === g.edges.size + ':' + g.list.length || scanning) return scanning || ready;
    if (typeof aliases === 'undefined' || !aliases.length || typeof isAliasInContext !== 'function') { resolveReady(); return ready; }
    const byName = new Map(aliases.map(([name, id]) => [fold(name), id]));
    const re = new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])(?:' + aliases.map(([n]) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\p{M}\\p{N}_])', 'giu');
    const texts = e => [...(e.sections || []).flatMap(s => s.secret ? [] : [...(s.paragraphs || []), ...(s.list || []), ...(s.table ? s.table.rows.flat() : [])])];
    const queue = [...g.list];
    const idle = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 16));
    scanning = new Promise(done => {
      const step = deadline => {
        while (queue.length && deadline.timeRemaining() > 2) {
          const e = queue.shift();
          for (const text of texts(e)) {
            re.lastIndex = 0; let m;
            while ((m = re.exec(text))) {
              const id = byName.get(fold(m[0]));
              if (!id || id === e.id) continue;
              if (!isAliasInContext(m, id, text)) { if (/^the[ \t]+/i.test(m[0])) re.lastIndex = m.index + 1; continue; }
              link(g, e.id, id, 'mention');
            }
          }
        }
        if (queue.length) idle(step, { timeout: 1000 });
        else { mentionsFor = g.edges.size + ':' + g.list.length; scanning = null; resolveReady(); done(); }
      };
      idle(step, { timeout: 1000 });
    });
    return scanning;
  }

  const weight = e => (e.facts.length ? WEIGHT.fact : 0) + (e.related ? WEIGHT.related : 0) + (e.region ? WEIGHT.region : 0) + Math.min(e.mentions, 3) * WEIGHT.mention;
  const kinds = e => e ? { related: e.related, region: e.region, facts: [...e.facts], mentions: e.mentions } : null;

  function of(id) {
    const g = build();
    if (!g.nodes.has(id)) return null;
    const others = new Set([...g.out.get(id), ...g.in.get(id)]);
    const links = [...others].filter(readable).map(other => {
      const out = g.edges.get(id + '>' + other), back = g.edges.get(other + '>' + id), e = g.nodes.get(other);
      return { id: other, title: e.title, category: e.category, group: groupOf(e.category), out: kinds(out), in: kinds(back), weight: (out ? weight(out) : 0) + (back ? weight(back) : 0) };
    }).sort((a, b) => b.weight - a.weight || a.title.localeCompare(b.title));
    const groups = Object.fromEntries(Object.keys(GROUPS).map(k => [k, links.filter(l => l.group === k)]));
    return { id, mentionsCounted: mentionsFor !== -1, links, groups };
  }

  // Breadth-first over links in either direction; strong links (fact, related, region) first,
  // mentions only if there is no chain without them.
  function path(from, to, maxSteps = 5) {
    const g = build();
    if (!g.nodes.has(from) || !g.nodes.has(to) || !readable(from) || !readable(to)) return null;
    for (const strongOnly of [true, false]) {
      const prev = new Map([[from, null]]), queue = [from];
      while (queue.length) {
        const id = queue.shift();
        if (id === to) break;
        let depth = 0; for (let p = id; prev.get(p); p = prev.get(p)) depth++;
        if (depth >= maxSteps) continue;
        for (const next of [...g.out.get(id), ...g.in.get(id)]) {
          if (prev.has(next) || !readable(next)) continue;
          const edges = [g.edges.get(id + '>' + next), g.edges.get(next + '>' + id)].filter(Boolean);
          if (strongOnly && !edges.some(e => e.related || e.region || e.facts.length)) continue;
          prev.set(next, id); queue.push(next);
        }
      }
      if (prev.has(to)) {
        const chain = []; for (let p = to; p; p = prev.get(p)) chain.unshift(p);
        return chain.map((id, i) => ({ id, title: g.nodes.get(id).title, via: i ? { out: kinds(g.edges.get(chain[i - 1] + '>' + id)), in: kinds(g.edges.get(id + '>' + chain[i - 1])) } : null }));
      }
    }
    return null;
  }

  // A small graph around an entry: its strongest neighbours, and theirs if depth is 2.
  function around(id, depth = 1, limit = 12) {
    const g = build();
    if (!g.nodes.has(id) || !readable(id)) return null;
    const nodes = new Set([id]); let frontier = [id];
    for (let d = 0; d < depth; d++) {
      const next = [];
      for (const n of frontier) for (const l of of(n).links.slice(0, d ? Math.ceil(limit / 3) : limit)) if (!nodes.has(l.id)) { nodes.add(l.id); next.push(l.id); }
      frontier = next;
    }
    const links = [...g.edges.values()].filter(e => nodes.has(e.from) && nodes.has(e.to)).map(e => ({ from: e.from, to: e.to, ...kinds(e), weight: weight(e) }));
    return { nodes: [...nodes].map(n => { const e = g.nodes.get(n); return { id: n, title: e.title, category: e.category, group: groupOf(e.category) }; }), links };
  }

  function check() {
    const problems = [], ids = new Set(all().map(e => e.id));
    let oneWay = 0;
    for (const e of all()) {
      const seen = new Set();
      for (const r of e.related || []) {
        if (r === e.id) problems.push(`${e.id}: lists itself as related`);
        else if (!ids.has(r)) problems.push(`${e.id}: related "${r}" is not an entry`);
        else if (seen.has(r)) problems.push(`${e.id}: lists "${r}" twice`);
        else if (!(find(r)?.related || []).includes(e.id)) oneWay++;
        seen.add(r);
      }
    }
    return { problems, oneWayRelated: oneWay };
  }

  // Count mentions once the page has settled.
  const start = () => (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => { if (all().length) scanMentions(); else setTimeout(start, 1000); }, { timeout: 4000 });
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });

  return { of, path, around, check, ready, groups: Object.keys(GROUPS), refresh: () => { graph = null; return scanMentions(); } };
})();
