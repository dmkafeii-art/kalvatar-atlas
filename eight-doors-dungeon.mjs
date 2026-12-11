import {doorIds, doorRollKeys, resolveDoorRoll} from './eight-doors-rolls.mjs?v=2';

const roomTypes = {
 entrance: ['Entrance', 'Entrada'],
 landing: ['Landing', 'Rellano'],
 challenge: ['Obstacle', 'Obstáculo'],
 cache: ['Side chest', 'Cofre lateral'],
 objective: ['Objective', 'Objetivo'],
};
const entranceNote = [
 'Hang the company’s peg at camp. Ask the keeper of the lost-and-found ledger about the object in the deepest chest, then mark the entrance for the return.',
 'Cuelguen la clavija de la compañía en el campamento. Pregunten por el objeto del cofre más profundo en el registro de objetos perdidos y marquen la entrada para el regreso.',
];
const shortcutNote = [
 'From this side, the group can open and mark a passage back to room 1. Keep the original route in mind in case the passage is blocked.',
 'Desde este lado, el grupo puede abrir y marcar un paso a la sala 1. Conviene recordar la ruta original por si el paso se bloquea.',
];
const retreatNote = [
 'Sound the bell when the group recovers the object, or sooner if they linger. Run the event on the way back. At camp, take down the company’s peg and enter the recovered objects in the ledger.',
 'Haz sonar la campana cuando el grupo recupere el objeto, o antes si se demora. Juega el evento durante el regreso. En el campamento, retiren la clavija y anoten los objetos recuperados en el registro.',
];

function deck(door, field, random) {
 const keys = doorRollKeys(door, field);
 return () => resolveDoorRoll(keys.splice(Math.floor(random() * keys.length), 1)[0]).text;
}

export function generateDoorDungeon(door, depth = 2, random = Math.random) {
 if (!doorIds.includes(door)) return null;
 const floorCount = depth === 3 ? 3 : 2;
 const floor = deck(door, 'floor', random);
 const obstacle = deck(door, 'room', random);
 const chest = deck(door, 'find', random);
 const floors = [];
 const edges = [];
 const route = [];

 for (let level = 1; level <= floorCount; level++) {
  const start = level * 3 - 2;
  const end = start + 2;
  const last = level === floorCount;
  floors.push({
   level,
   description: floor(),
   rooms: [
    {id:start, title:roomTypes[level === 1 ? 'entrance' : 'landing'], text:level === 1 ? entranceNote : level === 2 ? shortcutNote : null},
    {id:start + 1, title:roomTypes.challenge, text:obstacle()},
    {id:end, title:roomTypes[last ? 'objective' : 'cache'], text:chest()},
   ],
  });
  edges.push([start, start + 1], [start + 1, end]);
  if (level > 1) edges.push([start - 2, start]);
  route.push(start, start + 1);
  if (last) route.push(end);
 }
 const shortcut = [4, 1];
 const retreat = [...route].reverse();
 const quickRetreat = [...retreat.slice(0, retreat.indexOf(shortcut[0]) + 1), shortcut[1]];
 return {floors, edges, route, shortcut, retreat, quickRetreat, turn:deck(door, 'turn', random)(), retreatNote};
}

export function dungeonConnections(dungeon, room) {
 return dungeon.edges.filter(edge => edge.includes(room)).map(edge => edge.find(id => id !== room)).sort((a,b) => a-b);
}

export function dungeonHandout(dungeon, title, url, t) {
 const path = rooms => rooms.join(' → ');
 return [
  '# ' + title,
  t('Dungeon outline · table suggestions', 'Plan de mazmorra · sugerencias de mesa'),
  url,
  '',
  t('Route in', 'Ruta de entrada') + ' · ' + path(dungeon.route),
  ...dungeon.floors.flatMap(({level,description,rooms}) => [
   '',
   '## ' + t('Floor', 'Piso') + ' ' + level,
   t(...description),
   ...rooms.map(({id,title,text}) => [
    '### ' + id + ' · ' + t(...title),
    text ? t(...text) : '',
    t('Connections', 'Conexiones') + ' · ' + dungeonConnections(dungeon,id).join(', '),
   ].filter(Boolean).join('\n')),
  ]),
  '',
  '## ' + t('Turn and retreat', 'Giro y regreso'),
  t(...dungeon.turn),
  t('Return shortcut', 'Atajo de regreso') + ' · ' + path(dungeon.quickRetreat),
  t('Original route', 'Ruta original') + ' · ' + path(dungeon.retreat),
  t(...dungeon.retreatNote),
 ].join('\n');
}
