// What the player wears, holds and can do with each thing they own. Pure and deterministic: no dice, no model.
// An item's place on the body comes from its name, so Atlas goods, starting gear and the owner's own restored
// possessions all work alike. Wearing or holding something is a fact for the story, not a bonus: armour and
// weapon statistics are not part of these rules. Healing amounts and the resale rate are game rules, not canon.
import { isOutfitKey } from './goods.mjs';
const T = (en, es) => ({ en, es });
const fold = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/gu, '').toLowerCase().replace(/[’`]/gu, "'").trim();
const names = it => fold((it?.name?.en || '') + ' | ' + (it?.name?.es || ''));
export const itemKey = it => it.itemId || it.localId;

export const SLOTS = [
  { id: 'hand', name: T('In hand', 'En mano') },
  { id: 'off', name: T('Other hand', 'Otra mano') },
  { id: 'outfit', name: T('Clothes', 'Ropa') },
  { id: 'armor', name: T('Armour', 'Armadura') },
  { id: 'coat', name: T('Coat', 'Abrigo') },
  { id: 'feet', name: T('Feet', 'Calzado') },
  { id: 'back', name: T('On your back', 'A la espalda') },
  { id: 'adorn', name: T('Adornment', 'Adorno') },
];
const PLACES = [
  ['back', /\b(?:backpack|(?:travel |oilskin )?pack|satchel|rucksack|mochila|morral|bolsa de viaje)\b/u],
  ['feet', /\b(?:boots?|sandals?|shoes?|botas?|sandalias?|zapatos?)\b/u],
  ['coat', /\b(?:coat|cloak|cape|sweater|abrigo|capa|sueter|manto|gaban)\b/u],
  ['armor', /\b(?:jerkin|mail shirt|chain ?mail|breastplate|harness of plate|armou?r|cuirass|jubon|cota de malla|peto|arnes completo|armadura|coraza)\b/u],
  ['off', /\b(?:lantern|torch|shield|buckler|linterna|farol|antorcha|escudo|rodela)\b/u],
  ['hand', /\b(?:dagger|knife|sword|longsword|shortsword|greatsword|axe|greataxe|spear|pike|cutlass|(?:horn-|long|short)?bow|crossbow|musket|pistol|halberd|staff|quarterstaff|mace|warhammer|rapier|scimitar|glaive|trident|daga|cuchillo|espada|hacha|lanza|pica|alfanje|arco|ballesta|mosquete|pistola|alabarda|baston|maza|martillo de guerra|estoque|cimitarra|guja|tridente)\b/u],
  ['adorn', /\b(?:ring|ribbon|sash|necklace|amulet|pendant|bracelet|brooch|earrings?|hat|scarf|anillo|cinta|banda|collar|amuleto|colgante|pulsera|broche|aretes?|sombrero|bufanda)\b/u],
];
const BOTH_HANDS = /\b(?:pike|(?:horn-|long|short)?bow|crossbow|musket|halberd|quarterstaff|greatsword|greataxe|glaive|pica|arco|ballesta|mosquete|alabarda|guja)\b/u;
const OUTFIT = /^(?:working clothes|ropa de trabajo|clothes fit for the turning|ropa digna de la vuelta)\b/iu;
export const isOutfit = it => it.localId === 'gear:clothes' || isOutfitKey(it.localId) || OUTFIT.test(it.name?.en || '');
export function slotOf(it) {
  if (!it || it.details?.kind === 'krysta') return null;
  if (isOutfit(it)) return 'outfit';
  const n = names(it);
  // A case, a painting or powder for a weapon is not the weapon.
  if (/\b(?:powder|polvora|scabbard|vaina|case for|estuche|painting|cuadro|map of|mapa de)\b/u.test(n)) return null;
  return PLACES.find(([, re]) => re.test(n))?.[0] || null;
}
export const twoHanded = it => slotOf(it) === 'hand' && BOTH_HANDS.test(names(it));

// Only what is still owned counts; boots and pack from the start are worn until the player says otherwise.
export function equippedOf(state) {
  const saved = state.equipment || {}, out = {}, own = key => state.inventory.find(i => itemKey(i) === key);
  for (const { id } of SLOTS) {
    if (id === 'outfit') continue;
    const it = own(saved[id]);
    if (it && slotOf(it) === id) out[id] = itemKey(it);
    else if (saved[id] === undefined && ['feet', 'back'].includes(id)) {
      const start = state.inventory.find(i => i.source === 'starting-gear' && slotOf(i) === id);
      out[id] = start ? itemKey(start) : null;
    } else out[id] = null;
  }
  if (out.off && out.hand && twoHanded(own(out.hand))) out.off = null;
  return out;
}
export function validateEquipment(state, isId) {
  const e = state.equipment;
  if (e == null) return true;
  return typeof e === 'object' && !Array.isArray(e) && Object.entries(e).every(([k, v]) => k !== 'outfit' && SLOTS.some(s => s.id === k) && (v === null || isId(v)));
}
// Applies one change; the previous thing in that place goes back to the pack.
export function setEquipped(state, slot, key) {
  const now = equippedOf(state), it = key && state.inventory.find(i => itemKey(i) === key);
  now[slot] = key;
  if (slot === 'hand' && it && twoHanded(it)) now.off = null;
  if (slot === 'off' && key && now.hand && twoHanded(state.inventory.find(i => itemKey(i) === now.hand))) now.hand = null;
  state.equipment = now;
}

export function healingOf(it) {
  if (!it.itemId) return null;
  const n = fold(it.name.en);
  if (/^a lesser healing draught/u.test(n)) return 'lesser';
  if (/^a greater healing draught/u.test(n)) return 'greater';
  if (/sporrn salve/u.test(n)) return 'salve';
  return null;
}
export function healingEffects(kind, health) {
  const bits = n => { const out = []; for (let left = n; left > 0; left -= 10) out.push({ type: 'health', delta: Math.min(10, left) }); return out; };
  const clear = (...cs) => cs.filter(c => health.conditions.includes(c)).map(condition => ({ type: 'condition_remove', condition }));
  if (kind === 'greater') return [{ type: 'health', set: 'max' }, ...clear('wounded', 'bruised')];
  if (kind === 'lesser') return [...bits(Math.min(health.max - health.current, Math.ceil(health.max / 2))), ...clear('wounded', 'bruised')];
  return [...bits(Math.min(health.max - health.current, Math.ceil(health.max / 4))), ...clear('bruised')];
}

export function categoryOf(it, section, quest) {
  if (quest) return 'quest';
  if (it.details?.kind === 'krysta') return 'treasure';
  if (healingOf(it) || section === 'Healing') return 'healing';
  if (it.localId === 'gear:rations' || section === 'Food and drink') return 'food';
  const slot = slotOf(it);
  if (['hand', 'armor'].includes(slot) || section === 'Arms, armor, and firearms' || /\b(?:shield|escudo)\b/u.test(names(it))) return 'arms';
  if (['outfit', 'coat', 'feet', 'adorn'].includes(slot) || section === 'Clothing') return 'wear';
  if (section === 'Letters and news') return 'papers';
  return 'gear';
}

// Merchants buy back what they deal in, at half the lowest published price.
export const resale = row => { const lows = (row?.bits || []).map(b => b[0]).filter(n => Number.isSafeInteger(n) && n > 0); return lows.length ? Math.floor(Math.min(...lows) / 2) : 0; };

// ---- the player's own words -------------------------------------------------------------------------------
const VERBS = [
  ['sell', /^(?:(?:quiero |quisiera |voy a )?vend(?:o|er|erle?|erte)|te vendo|le vendo|(?:i |i'll |i want to |i'd like to )?sell)\s+/u],
  ['give', /^(?:(?:le |te )?(?:doy|regalo|entrego)|(?:i |i'll )?(?:give|hand))\s+/u],
  ['stow', /^(?:guardo|envaino|enfundo|me quito|suelto|(?:i )?(?:stow|sheathe|holster|put away|take off))\s+/u],
  ['equip', /^(?:me pongo|me equipo(?: con)?|equipo|empuno|desenvaino|desenfundo|blando|(?:i )?(?:put on|equip|draw|wield|unsheathe|wear))\s+/u],
  ['use', /^(?:uso|me aplico|aplico|me bebo|bebo|me tomo|tomo|(?:i )?(?:use|apply|drink))\s+/u],
];
const STOP = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'mi', 'mis', 'the', 'a', 'an', 'my', 'some', 'de', 'of', 'del', 'con', 'with', 'in', 'en']);
const words = v => fold(v).replace(/\([^)]*\)/gu, ' ').split(/[^\p{L}\p{N}]+/u).filter(w => w && !STOP.has(w));
export function readPack(raw, inventory, people = []) {
  let t = String(raw || '').trim();
  if (/["“”«»?¿]/u.test(t)) return null;
  t = fold(t.replace(/^[*]+|[*]+$/gu, '')).replace(/[.!¡]+$/u, '').replace(/^(?:yo|entonces|then|ok|vale)[, ]+/u, '').trim();
  const hit = VERBS.find(([, re]) => re.test(t));
  if (!hit) return null;
  let rest = t.replace(hit[1], ''), npc = null, all = false;
  if (hit[0] === 'give') {
    const m = rest.match(/^(.+?)\s+(?:a|to)\s+(.+)$/u), who = m && people.filter(p => [p.name.en, p.name.es].some(n => fold(n) === m[2] || fold(n).split(' ')[0] === m[2]));
    if (!who || who.length !== 1) return null;
    npc = who[0].id; rest = m[1];
  }
  let price = null;
  if (hit[0] === 'sell') { const m = rest.match(/^(.+?)\s+(?:por|for)\s+(.+)$/u); if (m) { rest = m[1]; price = m[2]; } if (/^(?:todos|todas|all)\b/u.test(rest)) { all = true; rest = rest.replace(/^(?:todos|todas|all)\s+/u, ''); } }
  const said = words(rest);
  if (!said.length || said.length > 8) return null;
  const same = (a, b) => a === b || a.length > 3 && b.length > 3 && a.replace(/e?s$/u, '') === b.replace(/e?s$/u, '');
  const found = inventory.filter(i => ['en', 'es'].some(l => { const own = words(i.name[l]); return said.every(w => own.some(o => same(w, o))); }));
  // Two different things fit the same words: let the story ask which.
  return found.length === 1 ? { act: hit[0], item: found[0], npc, all, price } : null;
}
export const PACK_KINDS = ['equip', 'stow', 'use', 'sell', 'give', 'drop'];
export const isPackChoice = id => /^(?:equip|stow|use|sell|give|drop):/u.test(id || '');
