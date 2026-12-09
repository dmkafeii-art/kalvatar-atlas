// Reads coin amounts written in English Atlas text, in Bits. 1 Tide = 10 Bits, 1 Anchor = 100,
// 1 Orsal = 1,000 (the Coins and Prices entry). Returns [{ lo, hi, unit, text }] in order.
// With inherit, a bare number after an amount takes its unit ("6 to 8 in a cabin").
export const BITS = { bit: 1, tide: 10, anchor: 100, orsal: 1000 };
const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100, 'a hundred': 100, 'a thousand': 1000, thousand: 1000, half: 0.5, 'half a': 0.5, 'half an': 0.5 };
const NUM = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\s?½)?|½|half an?|a hundred|a thousand|(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|hundred|thousand)`;
const UNIT = String.raw`(Bits?|Tides?|Anchors?|Orsals?)\b`;
const RE = new RegExp(String.raw`\b(${NUM})(?:\s*(?:–|-|to|or)\s*(${NUM}))?\s+${UNIT}`, 'gi');
const BARE = new RegExp(String.raw`(?:^|;\s*|,\s+)(${NUM})(?:\s*(?:–|-|to|or)\s*(${NUM}))?\s+(?:in|on|for)\b`, 'gi');

export function num(s) {
  s = String(s).trim().toLowerCase();
  if (s in WORDS) return WORDS[s];
  const half = s.includes('½');
  const n = Number(s.replace(/[,½\s]/g, '') || 0);
  return n + (half ? 0.5 : 0);
}

export function amounts(text, inherit = false) {
  const t = String(text), out = [];
  for (const m of t.matchAll(RE)) {
    const unit = m[3].toLowerCase().replace(/s$/, ''), k = BITS[unit];
    const lo = num(m[1]) * k, hi = (m[2] ? num(m[2]) : num(m[1])) * k;
    out.push({ lo, hi, unit, text: m[0], at: m.index });
  }
  // "6 Bits to a Tide": two amounts joined by "to" are one range.
  for (let i = out.length - 1; i > 0; i--) {
    const gap = t.slice(out[i - 1].at + out[i - 1].text.length, out[i].at);
    if (/^\s*to\s*$/.test(gap)) { out[i - 1] = { ...out[i - 1], hi: out[i].hi, text: t.slice(out[i - 1].at, out[i].at + out[i].text.length) }; out.splice(i, 1); }
  }
  if (inherit && out.length) {
    for (const m of t.matchAll(BARE)) {
      if (out.some(a => m.index >= a.at && m.index < a.at + a.text.length)) continue;
      const prev = [...out].reverse().find(a => a.at < m.index);
      if (!prev) continue;
      const k = BITS[prev.unit];
      out.push({ lo: num(m[1]) * k, hi: (m[2] ? num(m[2]) : num(m[1])) * k, unit: prev.unit, text: m[0].replace(/^[;,]\s*/, '').replace(/\s+(?:in|on|for)$/, ''), at: m.index, inherited: true });
    }
    out.sort((a, b) => a.at - b.at);
  }
  return out.map(({ at, ...a }) => a);
}
