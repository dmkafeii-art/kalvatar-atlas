// Server-owned dice. Each save has a private seed; the dice of a turn are a pure function of
// (seed, save id, the version the turn starts from). A retry of the same turn sees the same dice, so a
// failed model call can never be used to reroll, and the same seed and state give the same mechanics.
const encoder = new TextEncoder();
const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');

export function newSeed() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

export function newId(prefix = '') {
  return prefix + hex(crypto.getRandomValues(new Uint8Array(16)));
}

async function hmac(keyHex, message) {
  const key = await crypto.subtle.importKey('raw', Uint8Array.from(keyHex.match(/../g).map(h => parseInt(h, 16))), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
}

// Unbiased d20s: 32-bit words below the largest multiple of 20 are kept.
export async function turnDice(seedHex, saveId, baseVersion, count = 8) {
  if (!/^[0-9a-f]{64}$/.test(seedHex || '')) throw new TypeError('Invalid seed');
  const out = [];
  for (let block = 0; out.length < count; block++) {
    const bytes = await hmac(seedHex, `${saveId}:${baseVersion}:${block}`);
    for (let i = 0; i + 4 <= bytes.length && out.length < count; i += 4) {
      const word = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
      if (word < 4294967280) out.push(1 + (word % 20));
    }
  }
  return out;
}

// A roller over precomputed dice that records every die it hands out.
export function diceRoller(dice) {
  const used = [];
  const roll = () => {
    if (used.length >= dice.length) throw new RangeError('Out of dice for this turn');
    const n = dice[used.length];
    used.push(n);
    return n;
  };
  return { roll, used };
}

export async function sha256Hex(text) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text))));
}

// Canonical JSON: sorted keys, so the same request always hashes the same.
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value ?? null);
}
