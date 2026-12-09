// Shared campaign ledger check (the client side). Run from the repository root: node tests/ledger-check.mjs
// Loads window.KalvatarSharedLedger from campaigns.js without a browser and checks how records are read
// and totalled: archived records, retried duplicates, edits, contract status order, bad records.
// The server (accounts, permissions, isolation, limits) cannot be checked here.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';

const src = readFileSync(new URL('../campaigns.js', import.meta.url), 'utf8');
const start = src.indexOf('window.KalvatarSharedLedger=(()=>{');
const end = src.indexOf('})();', start);
let failures = 0;
const check = (ok, message, detail = '') => { console.log((ok ? 'PASS  ' : 'FAIL  ') + message + (ok || !detail ? '' : `\n      ${detail}`)); if (!ok) failures++; };
check(start >= 0 && end > start, 'campaigns.js defines window.KalvatarSharedLedger');
const ctx = { window: {}, crypto: { randomUUID } };
vm.createContext(ctx);
vm.runInContext(src.slice(start, end + 5), ctx);
const { parse, project, isLedger, money } = ctx.window.KalvatarSharedLedger;

const ev = (kind, fields, id = randomUUID()) => JSON.stringify({ format: 'kalvatar-ledger-event-v1', id, kind, description: 'x', date: '', ...fields });
let t = 0;
const reply = (body, extra = {}) => ({ id: 'r' + ++t, body, author_name: 'Mako', created_at: new Date(Date.UTC(2026, 11, 9, 0, 0, t)).toISOString(), version: 1, archived: 0, ...extra });

// Records are read strictly.
check(parse(ev('cash', { amount: 500 }))?.amount === 500, 'a cash record is read');
check(parse(ev('cash', { amount: 0 })) === null, 'a cash record of 0 is refused');
check(parse(ev('cash', { amount: 1.5 })) === null, 'a fractional amount is refused (amounts are whole Bits)');
check(parse(ev('cash', { amount: 2e9 })) === null, 'an amount over a billion Bits is refused');
check(parse(ev('item', { name: '', quantity: 1 })) === null, 'an item with no name is refused');
check(parse(ev('contract-status', { contract: 'x', status: 'stolen' })) === null, 'an unknown contract status is refused');
check(parse('{"format":"other","id":"a","kind":"cash","amount":5,"description":"x"}') === null, 'a record of another format is ignored');
check(parse('not json') === null, 'text that is not a record is ignored');
check(parse(ev('cash', { amount: 5, description: '<img src=x onerror=alert(1)>' }))?.description.includes('<img'), 'text is kept as text (the view escapes it)');

// Totals.
const contractId = randomUUID(), retried = randomUUID();
const replies = [
  reply(ev('cash', { amount: 1000 })),
  reply(ev('cash', { amount: -250 }, retried)),
  reply(ev('cash', { amount: -250 }, retried)), // a retry that reached the server twice
  reply(ev('cash', { amount: 99999 }), { archived: 1 }), // archived: out of the totals
  reply(ev('item', { name: 'Rope', holder: 'Mako', quantity: 3 })),
  reply(ev('item', { name: 'rope', holder: 'mako', quantity: -1 })), // same item, other case
  reply(ev('item', { name: 'Lantern', holder: '', quantity: 1 })),
  reply(ev('item', { name: 'Lantern', holder: '', quantity: -1 })), // used up: leaves the list
  reply(ev('contract', { title: 'Escort to Ironfort', client: 'Ostrel', deadline: '', reward: 300 }, contractId)),
  reply(ev('contract-status', { contract: contractId, status: 'completed' })),
  reply(ev('contract-status', { contract: contractId, status: 'paid' })),
  reply(ev('contract-status', { contract: 'missing-contract', status: 'paid' })),
  reply('A plain reply someone typed by hand.'),
  reply(ev('session', { title: 'Session 4', notes: 'We reached Ironfort.' })),
];
const p = project(replies);
check(p.cash === 750, `treasury counts each record once and skips archived ones: ${p.cash} (expected 750)`);
check(p.duplicates === 1 && p.archived === 1 && p.unrecognized === 1, `duplicates ${p.duplicates}, archived ${p.archived}, unrecognized ${p.unrecognized} (expected 1, 1, 1)`);
check(p.items.length === 1 && p.items[0].quantity === 2, `inventory merges names regardless of case and drops used-up items: ${JSON.stringify(p.items)}`);
check(p.contracts.length === 1 && p.contracts[0].status === 'paid', `the latest status wins: ${p.contracts[0]?.status}`);
check(p.issues.length === 1, 'a status for a missing contract is flagged for review');
check(p.sessions.length === 1, 'session records are kept');

// Order does not depend on the order the server returns replies in.
const shuffled = project([...replies].reverse());
check(shuffled.cash === p.cash && shuffled.contracts[0].status === 'paid', 'totals and statuses are the same whatever order the replies arrive in');

// An edited record changes the totals: the ledger shows the latest version of each reply.
const edited = replies.map((r, i) => i === 0 ? { ...r, body: ev('cash', { amount: 5000 }, JSON.parse(r.body).id), version: 2 } : r);
check(project(edited).cash === 4750, 'an edited reply changes the treasury (its earlier versions are only in the revision history)');

// Ledger topics.
const topic = (extra = {}) => ({ kind: 'thread', visibility: 'shared', body: 'KALVATAR_SHARED_LEDGER_V1\nShared campaign records.', ...extra });
check(isLedger(topic()), 'a shared thread with the marker is a ledger');
check(!isLedger(topic({ visibility: 'private' })) && !isLedger(topic({ kind: 'note' })), 'private notes and other kinds are not ledgers');
check(isLedger(topic({ author_role: 'player' })), 'note: any member who can post a shared thread can start a second "ledger" (the topic author is not checked)');

check(money(1234, (en) => en) === '1 Orsal · 2 Anchors · 3 Tides · 4 Bits', `money: ${money(1234, (en) => en)}`);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
