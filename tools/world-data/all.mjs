import { buildHouses, vocab as houseVocab } from './houses.mjs';
import { buildBestiary, vocab as beastVocab } from './bestiary.mjs';

export function buildAll() {
  const audit = [];
  const houses = buildHouses(audit);
  const beasts = buildBestiary();
  return {
    'houses.json': {
      schema: 1,
      about: {
        en: 'Noble houses of Kalvatar, built from the published Atlas (entries.json and entries_es.json). Every value points to the text it comes from. No Game Master material.',
        es: 'Las casas nobles de Kalvatar, construidas con el Atlas publicado (entries.json y entries_es.json). Cada dato apunta al texto de donde sale. Sin material del Máster.',
      },
      vocab: houseVocab,
      houses,
      audit,
    },
    'bestiary.json': {
      schema: 1,
      about: {
        en: 'Creatures of Kalvatar, built from the published Atlas (entries.json, entries_es.json, statblocks.json and the Adventurers trade catalogue). Every value points to the text it comes from; gaps and inconsistencies are listed apart. Stat blocks are in English only, as the Atlas publishes them.',
        es: 'Las criaturas de Kalvatar, construidas con el Atlas publicado (entries.json, entries_es.json, statblocks.json y el catálogo de comercio de Aventureros). Cada dato apunta al texto de donde sale; los huecos y las incoherencias van aparte. Los stat blocks van solo en inglés, como los publica el Atlas.',
      },
      vocab: beastVocab,
      creatures: beasts.creatures,
      audit: beasts.audit,
    },
  };
}
