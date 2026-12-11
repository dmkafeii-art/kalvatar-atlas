// Names from the Atlas entries Faction Standing, The Hunters and The Cord and the Bells.
const ranks = {
  armada: [
    ['Saluted', 'Piped Aboard', 'Of the Fleet', 'Honored Officer', 'Brother of the Sea'],
    ['Saludado', 'Subido a Bordo', 'De la Flota', 'Oficial de Honor', 'Hermano del Mar'],
  ],
  council: [
    ['Registered', 'Known to the Clerks', 'Charter-friend', 'Of the Chamber', 'Friend of the Charter'],
    ['Registrado', 'Conocido de los Escribanos', 'Amigo de la Carta', 'De la Cámara', 'Amigo de la Carta Mayor'],
  ],
  concord: [
    ['Welcome', 'Of the Pew', 'Kept', 'Sheltered', 'Hand of the Concord'],
    ['Bienvenido', 'De la Banca', 'Acogido', 'Amparado', 'Mano de la Concordia'],
  ],
  university: [
    ['Visitor', 'Reader', 'Of the College', 'Fellow', 'Friend of the League'],
    ['Visitante', 'Lector', 'Del Colegio', 'Socio', 'Amigo de la Liga'],
  ],
  'mercantile-congress': [
    ['Customer', 'Account', 'Trusted Trader', 'Partner', 'Voice of the Congress'],
    ['Cliente', 'Cuenta', 'Comerciante de Confianza', 'Socio', 'Voz del Congreso'],
  ],
  'inkers-circle': [
    ['Noticed', 'Inked', 'Carded', 'Collected', 'Legend'],
    ['Notado', 'Entintado', 'En Carta', 'Coleccionado', 'Leyenda'],
  ],
  'free-tide': [
    ['Not Shot At', 'Hailed', 'Free Hand', 'Sworn of the Tide', 'Captain’s Equal'],
    ['No Te Disparan', 'Saludado a la Voz', 'Mano Libre', 'Jurado de la Marea', 'Igual de un Capitán'],
  ],
  undertow: [
    ['Seen', 'Useful', 'Kin of the Current', 'Trusted Hand', 'Under the Tow'],
    ['Visto', 'Útil', 'Pariente de la Corriente', 'Mano de Confianza', 'Bajo la Resaca'],
  ],
  bogborn: [
    ['Tolerated', 'Neighbor', 'Cousin', 'Kin', 'Blood of the Swamp'],
    ['Aguantado', 'Vecino', 'Primo', 'Pariente', 'Sangre del Pantano'],
  ],
};

const hunterRanks = [
  ['Bronze', 'Silver', 'Gold', 'Platinum'],
  ['Bronce', 'Plata', 'Oro', 'Platino'],
];

export const factions = ['hunters', ...Object.keys(ranks)];

export function standingRanks(faction, company, language) {
  const spanish = language === 'es';
  const languageIndex = Number(spanish);
  if (faction !== 'hunters') return Object.hasOwn(ranks, faction) ? ranks[faction][languageIndex] : [];
  const names = hunterRanks[languageIndex];
  if (!company) return names;
  return names.slice(0, 3).flatMap(rank => [1, 2, 3, 4, 5].map(number =>
    spanish ? rank + ' · campana ' + number : rank + ' · bell ' + number));
}
