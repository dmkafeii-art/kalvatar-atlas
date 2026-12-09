import { buildHouses, vocab as houseVocab } from './houses.mjs';
import { buildBestiary, vocab as beastVocab } from './bestiary.mjs';
import { buildPlaces, vocab as placeVocab } from './places.mjs';

export function buildAll() {
  const audit = [];
  const houses = buildHouses(audit);
  const beasts = buildBestiary();
  const carto = buildPlaces();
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
    'places.json': {
      schema: 1,
      about: {
        en: 'Cartography inventory of Kalvatar, built from the published Atlas: places, the coordinates the charts already have, the sea network of the Adventurers passage tool, other routes and rules the entries state, hazards, consistency checks, and which regions and cities most need detailed maps. No coordinate, distance or route is added here.',
        es: 'Inventario cartográfico de Kalvatar, construido con el Atlas publicado: lugares, las coordenadas que ya tienen los mapas, la red marítima de la herramienta de travesías de Aventureros, otras rutas y reglas que dicen las entradas, peligros, comprobaciones de coherencia, y qué regiones y ciudades necesitan más mapas detallados. Aquí no se añade ninguna coordenada, distancia ni ruta.',
      },
      vocab: placeVocab,
      ...carto,
    },
  };
}
