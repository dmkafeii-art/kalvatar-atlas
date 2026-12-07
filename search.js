/* Atlas search: ranking, aliases, accents, typos and names in the other language.
 *
 * app.js and pack2.js build `entry.searchText` as before, then call AtlasSearch.index(entries).
 * matches(entry, query) and score(entry, query) replace the old helpers; search(list, query)
 * returns [{entry, score}] best first.
 *
 * How a query is read:
 *  - accents, case and curly apostrophes are ignored; "the", "of", "el", "de"… are skipped
 *    unless the query has nothing else;
 *  - every remaining word must appear somewhere in the entry (as today);
 *  - a word that appears nowhere in the Atlas is treated as a typo and matched against the
 *    closest real words (one letter off, or two for long words);
 *  - names count most: title, then aliases and the entry's name in the other language,
 *    then region, category and subtitle, section headings, summary, and finally the text.
 */
window.AtlasSearch = (() => {
  'use strict';
  const fold = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const words = s => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
  const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'on', 'to', 'at', 'el', 'la', 'lo', 'los', 'las', 'un', 'una', 'de', 'del', 'y', 'e', 'en', 'al']);
  const ARTICLE = new Set(['the', 'a', 'an', 'el', 'la', 'los', 'las', 'un', 'una']);
  const name = s => { const w = words(s); if (w.length > 1 && ARTICLE.has(w[0])) w.shift(); return w.join(' '); };

  const info = new WeakMap();
  let corpus = [], generation = 0, vocabulary = null, nameVocabulary = null, plans = new Map(), close = new Map();

  // Names in the other language, when the Spanish data is already loaded (English mode).
  // In Spanish mode the English title is already among the aliases (pack2.js).
  function otherNames(e) {
    const P = window.Pack2;
    if (!P || P.language !== 'en') return [];
    const es = P.data?.entries_es?.[e.id];
    return es ? [es.title, ...(es.aliases || [])].filter(Boolean) : [];
  }

  function build(e, extraNames) {
    const names = [...new Set([...(e.aliases || []), ...extraNames(e)].filter(Boolean))];
    const x = {
      title: name(e.title), titleWords: words(e.title),
      names: names.map(name).filter(Boolean),
      meta: fold([e.region, e.subtitle, e.category].join(' ')),
      heads: fold((e.sections || []).map(s => s.title).join(' ')),
      summary: fold(e.summary),
      body: e.searchText || fold(JSON.stringify(e))
    };
    const squash = s => fold(s).replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
    const joined = [...squash(e.title), ...names.flatMap(squash)].filter(w => !x.titleWords.includes(w));
    x.titleWords.push(...squash(e.title).filter(w => !x.titleWords.includes(w)));
    x.nameWords = new Set([...x.names.flatMap(n => n.split(' ')), ...joined]);
    x.nameText = [...x.names, ...joined].join(' | ');
    info.set(e, x);
    return x;
  }
  const get = e => info.get(e) || build(e, otherNames);

  function index(list, options = {}) {
    const extra = options.extraNames || otherNames;
    corpus = list.map(e => build(e, extra));
    generation++; vocabulary = null; nameVocabulary = null; plans = new Map(); close = new Map();
  }

  // Damerau-Levenshtein distance with an early stop once it exceeds `max`.
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const row = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
        row.push(d); if (d < best) best = d;
      }
      if (best > max) return max + 1;
      prev2 = prev; prev = row;
    }
    return prev[b.length];
  }
  // Word lists for typo matching, with an index of letter pairs so a lookup only measures
  // the words that share enough of them (a word one letter off keeps most of its pairs).
  function lexicon(set) {
    const words = [...set], grams = new Map();
    words.forEach((w, i) => { for (const g of pairs(w)) { let list = grams.get(g); if (!list) grams.set(g, list = []); list.push(i); } });
    return { words, grams };
  }
  const pairs = w => { const out = new Set(); for (let i = 0; i < w.length - 1; i++) out.add(w.slice(i, i + 2)); return out; };
  const nameWordSet = () => { const set = new Set(); for (const x of corpus) for (const w of [...x.titleWords, ...x.nameWords]) if (w.length >= 3) set.add(w); return set; };
  function names() { return nameVocabulary || (nameVocabulary = lexicon(nameWordSet())); }
  function everything() {
    if (!vocabulary) {
      const set = nameWordSet();
      for (const x of corpus) for (const w of x.body.split(/[^a-z0-9]+/)) if (w.length >= 3) set.add(w);
      vocabulary = lexicon(set);
    }
    return vocabulary;
  }
  function closeWords(token, namesOnly) {
    const key = (namesOnly ? 'n:' : 'a:') + token;
    if (close.has(key)) return close.get(key);
    const { words, grams } = namesOnly ? names() : everything();
    const max = token.length >= 8 ? 2 : 1, mine = pairs(token), need = Math.max(1, mine.size - 3 * max);
    const shared = new Map();
    for (const g of mine) for (const i of grams.get(g) || []) shared.set(i, (shared.get(i) || 0) + 1);
    const found = [];
    for (const [i, n] of shared) {
      if (n < need) continue;
      const w = words[i];
      if (w === token || w.length < token.length - max) continue;
      const whole = distance(token, w, max);
      if (whole <= max) { found.push([w, whole]); continue; }
      // a word the reader is still typing ("goldwn" → "goldwind") ranks after whole words
      if (token.length >= 5 && w.length > token.length && distance(token, w.slice(0, token.length + 1), 1) <= 1) found.push([w, max + 0.5]);
    }
    const result = found.sort((p, q) => p[1] - q[1]).slice(0, 12).map(p => p[0]);
    if (close.size > 500) close.clear();
    close.set(key, result);
    return result;
  }

  function plan(query) {
    const key = generation + '\u0000' + query;
    if (plans.has(key)) return plans.get(key);
    const all = [...new Set(words(query))];
    let tokens = all.filter(w => !STOP.has(w));
    if (!tokens.length) tokens = all;
    const found = t => corpus.some(x => x.body.includes(t) || x.nameText.includes(t));
    const p = {
      phrase: name(query),
      // a word found nowhere is a typo: look for the closest real words instead
      tokens: tokens.map(t => (t.length < 4 || !corpus.length || found(t)) ? { t, alts: null } : { t, alts: closeWords(t) })
    };
    // A real word can still be a typo of a name ("taran" for Tarvan): names one letter away
    // also match, below every exact match.
    // Skipped for the word being typed while it is still the start of a name ("gold" → Goldwind).
    const last = words(query).pop(), typing = String(query).length && !/\s$/.test(query);
    for (const k of p.tokens) {
      const unfinished = typing && k.t === last && names().words.some(w => w.startsWith(k.t));
      k.near = k.t.length >= 4 && corpus.length && !unfinished ? closeWords(k.t, true) : [];
    }
    // Every word exists, but never together ("heath newt" for Hearth Newt): one of them is
    // probably a typo that happens to be a real word, so let each word try its neighbours too.
    if (corpus.length && p.tokens.length > 1 && !p.tokens.some(k => k.alts) && !corpus.some(x => p.tokens.every(k => wordScore(x, k.t)))) {
      for (const k of p.tokens) if (k.t.length >= 4) k.alts = [k.t, ...closeWords(k.t).filter(w => w !== k.t)];
    }
    // In English the Spanish names arrive only when needed: a word the English text does not
    // have may be a Spanish name ("marea"), so fetch them once and search again.
    if (p.tokens.some(k => k.t.length >= 4 && k.alts)) window.Pack2?.loadSpanishNames?.();
    if (plans.size > 200) plans.clear();
    plans.set(key, p);
    return p;
  }

  function wordScore(x, t) {
    if (x.titleWords.includes(t)) return 30;
    if (x.nameWords.has(t)) return 24;
    if (x.titleWords.some(w => w.startsWith(t))) return 22;
    for (const w of x.nameWords) if (w.startsWith(t)) return 16;
    if (x.title.includes(t)) return 12;
    if (x.nameText.includes(t)) return 10;
    if (x.meta.includes(t)) return 6;
    if (x.heads.includes(t)) return 5;
    if (x.summary.includes(t)) return 4;
    if (x.body.includes(t)) return 1;
    return 0;
  }

  function score(e, query) {
    const p = plan(String(query || ''));
    if (!p.tokens.length) return 0;
    const x = get(e);
    let total = 0;
    for (const { t, alts, near } of p.tokens) {
      let s = alts ? 0 : wordScore(x, t);
      if (alts) for (const a of alts) s = Math.max(s, wordScore(x, a) * (a === t ? 1 : 0.7));
      if (!s) for (const a of near) if (x.titleWords.includes(a) || x.nameWords.has(a)) { s = 12; break; }
      if (!s) return 0;
      total += s;
    }
    const q = p.phrase;
    if (q) {
      if (x.title === q) total += 1000;
      else if (x.names.includes(q)) total += 900;
      else if (x.title.startsWith(q)) total += 150;
      else if (x.title.includes(q)) total += 80;
      else if (x.names.some(n => n.startsWith(q))) total += 60;
    }
    return total;
  }

  const matches = (e, query) => !String(query || '').trim() || score(e, query) > 0;

  function search(list, query) {
    if (!String(query || '').trim()) return [];
    return list.map(entry => ({ entry, score: score(entry, query) }))
      .filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score || a.entry.title.length - b.entry.title.length || a.entry.title.localeCompare(b.entry.title));
  }

  return { index, matches, score, search, fold };
})();
