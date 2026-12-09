import { buildHouses, vocab as houseVocab } from './houses.mjs';

export function buildAll() {
  const audit = [];
  const houses = buildHouses(audit);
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
  };
}
