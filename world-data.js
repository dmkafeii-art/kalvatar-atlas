/* Timeline and map data for the views Nova designs. Read-only, built at call time from what
 * the Atlas already holds, in the reader's language. Nothing here adds a date or a coordinate.
 *
 * AtlasTimeline
 *   .events()        every dated event, oldest first: the timeline (timeline.json) plus each
 *                    fact that gives a year in EC ("Founded: Around 30 EC"). Each event says
 *                    where it comes from, whether the year is approximate, a range, or still
 *                    to come (after the present year, 175 EC, read from the Kalvatar entry).
 *   .forEntry(id)    the events tied to one entry.
 *   .now             the present year.
 *   .check()         facts that mention EC but whose year could not be read.
 * AtlasMap
 *   .grid            the world chart's coordinate grid (1371 × 2078).
 *   .regions()       the world map's regions: percentage position, grid position, featured places.
 *   .charts()        the detailed charts (Northern Frontier, Goldwind) with their sites.
 *   .whereIs(id)     region, chart and site of an entry, when the Atlas places it.
 * Entries a campaign has not unlocked are left out.
 */
(() => {
  'use strict';
  const list = () => (typeof entries !== 'undefined' ? entries : []);
  const find = id => (typeof byId !== 'undefined' ? byId[id] : null);
  const readable = id => !id || (!!find(id) && (!window.Pack2 || window.Pack2.canRead(id)));
  // Spanish text marks glossed names as [[Spanish|English]]; views get the plain Spanish word
  const plain = s => String(s ?? '').replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1');
  const fold = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // "Around 30 EC", "50–55 EC", "Before 1 EC", "hacia el 30 EC", "antes del 1 EC"
  const YEAR = /(\d{1,3})(?:\s*(?:–|-|to|a)\s*(\d{1,3}))?\s*EC\b/;
  const APPROX = /\b(?:around|about|circa|c\.|roughly|alrededor|hacia|cerca|aproximadamente|unos?)\b/;
  const BEFORE = /\b(?:before|antes)\b/, AFTER = /\b(?:after|since|despues|desde)\b/;
  function parse(text) {
    const m = YEAR.exec(String(text));
    if (!m) return null;
    const lower = fold(String(text).slice(0, m.index + m[0].length));
    const year = +m[1], end = m[2] ? +m[2] : null;
    return { year, end: end && end > year ? end : null, approx: APPROX.test(lower), before: BEFORE.test(lower), after: AFTER.test(lower) };
  }
  const present = () => {
    const facts = find('kalvatar')?.facts || [];
    for (const [, v] of facts) { const d = parse(v); if (d && /175/.test(v)) return d.year; }
    return 175;
  };

  function events() {
    const now = present(), out = [];
    for (const t of (typeof timeline !== 'undefined' ? timeline : [])) {
      const d = parse(t.date);
      if (!d) continue;
      const related = (t.related || []).filter(readable);
      out.push({ source: 'timeline', ...d, date: plain(t.date), title: plain(t.title), text: plain(t.text), entries: related });
    }
    for (const e of list()) {
      if (!readable(e.id)) continue;
      (e.facts || []).forEach(([label, value], i) => {
        const d = parse(value);
        if (!d) return;
        out.push({ source: 'fact', ...d, date: plain(value), title: plain(e.title), label: plain(label), entry: e.id, fact: i, entries: [e.id] });
      });
    }
    for (const ev of out) ev.future = ev.year > now && !ev.before;
    return out.sort((a, b) => a.year - b.year || (a.before ? -1 : 0) - (b.before ? -1 : 0) || (a.source === 'timeline' ? -1 : 1));
  }
  function check() {
    const problems = [];
    for (const e of list()) for (const [label, value] of e.facts || []) if (/\bEC\b/.test(value) && !parse(value)) problems.push(`${e.id}: "${label}: ${value}"`);
    return problems;
  }
  window.AtlasTimeline = { events, forEntry: id => events().filter(ev => ev.entries.includes(id)), get now() { return present(); }, check, parse };

  const GRID = { width: 1371, height: 2078 };
  function regionsData() {
    const rs = typeof regions !== 'undefined' ? regions : [];
    return rs.filter(r => readable(r.id)).map(r => ({
      id: r.id, title: find(r.id)?.title || r.id, onSurface: r.surface !== false,
      x: r.x ?? null, y: r.y ?? null,
      gridX: r.x == null ? null : Math.round(r.x / 100 * GRID.width), gridY: r.y == null ? null : Math.round(r.y / 100 * GRID.height),
      places: (r.places || []).filter(readable)
    }));
  }
  function chartsData() {
    const charts = window.AtlasCharts?.charts || {};
    return Object.values(charts).map(c => ({
      id: c.id, title: find(c.id)?.title || c.id, bounds: c.bounds, image: c.image,
      onWorldGrid: c.id === 'northern-frontier', // the frontier chart shares the world grid; the city chart has its own
      // a site has its own id; `entry` is the article it opens (a district can open its city's article)
      sites: (c.sites || []).map(s => ({ id: s.id, entry: find(s.target || s.id) ? (s.target || s.id) : null, x: s.x, y: s.y, kind: s.kind || null })).filter(s => readable(s.entry))
    }));
  }
  function whereIs(id) {
    const e = find(id);
    if (!e || !readable(id)) return null;
    // an entry's region is stored in English in both languages
    const english = rid => (window.Pack2?.raw || []).find(x => x.id === rid)?.title || find(rid)?.title || rid;
    const region = regionsData().find(r => r.id === id || r.places.includes(id) || fold(english(r.id)) === fold(e.region)) || null;
    const sites = chartsData().flatMap(c => c.sites.filter(s => s.id === id && s.entry === id).map(s => ({ chart: c.id, site: s.id, x: s.x, y: s.y, onWorldGrid: c.onWorldGrid })));
    return { id, region: e.region, regionId: region?.id || null, featuredOnWorldMap: !!region?.places.includes(id), sites };
  }
  window.AtlasMap = { grid: GRID, regions: regionsData, charts: chartsData, whereIs };
})();
