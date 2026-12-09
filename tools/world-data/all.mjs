import { buildHouses, vocab as houseVocab } from './houses.mjs';
import { buildBestiary, vocab as beastVocab } from './bestiary.mjs';
import { buildPlaces, vocab as placeVocab } from './places.mjs';
import { buildEconomy, vocab as econVocab } from './economy.mjs';
import { buildTables, vocab as tableVocab } from './tables.mjs';

export function buildAll() {
  const audit = [];
  const houses = buildHouses(audit);
  const beasts = buildBestiary();
  const carto = buildPlaces();
  const econ = buildEconomy();
  const adventure = buildTables();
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
    'economy.json': {
      schema: 1,
      about: {
        en: 'Economy audit of Kalvatar, built from the published Atlas: coins, the Price List, every coin amount written in the entries (with its sentence in both languages), wages, fees and tolls, the trade catalogue’s documented quotes against its marked estimates, consistency checks, and gaps for Kafeii. Amounts are in Bits (1 Tide = 10, 1 Anchor = 100, 1 Orsal = 1,000).',
        es: 'Auditoría económica de Kalvatar, construida con el Atlas publicado: monedas, la Lista de precios, cada importe escrito en las entradas (con su frase en ambos idiomas), salarios, tasas y peajes, las cotizaciones documentadas del catálogo de comercio frente a sus estimaciones marcadas, comprobaciones de coherencia y huecos para Kafeii. Los importes van en Olas (1 Marea = 10, 1 Ancla = 100, 1 Orsal = 1.000).',
      },
      vocab: econVocab,
      ...econ,
    },
    'adventure-tables.json': {
      schema: 1,
      about: {
        en: 'Regional tables for play, built from the published Atlas: its hooks, rumours and travel notes by region, with their sources, and a smaller set of procedural suggestions written from Atlas facts, marked as not canon.',
        es: 'Tablas regionales para jugar, construidas con el Atlas publicado: sus ganchos, rumores y notas de viaje por región, con sus fuentes, y un grupo menor de sugerencias procedimentales escritas a partir de datos del Atlas, marcadas como no canon.',
      },
      vocab: tableVocab,
      ...adventure,
    },
  };
}
