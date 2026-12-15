// TEST FIXTURE, NOT CANON. Save-local placeholder content so the backend can prove the Alpha 01 loop end to end
// (character, Goldwind start, optional errand, recruitable companion, an item, travel, save and reload).
// Nova owns the real opening scenes and companions; replace this file's content, keep its shape.
// The two people and the errand exist only inside a save. Places, prices and routes come from the Atlas.
export default {
  id: 'goldwind-alpha',
  version: 1,
  placeholder: true,
  saveLocal: true,
  start: { placeId: 'goldwind', siteId: 'sovereign-harbor' },

  npcs: [
    {
      id: 'local:oswin', placeId: 'goldwind', siteId: 'sovereign-harbor', recruitable: false,
      name: { en: 'Oswin Tarrow', es: 'Oswin Tarrow' },
      role: { en: 'a harbor tally-clerk', es: 'un escribiente de cuentas del puerto' },
    },
    {
      id: 'local:nell', placeId: 'goldwind', siteId: 'sentinel-docks', recruitable: true, recruitTrust: 2,
      name: { en: 'Nell Brackwater', es: 'Nell Brackwater' },
      role: { en: 'a dockhand who wants to see more than one harbor', es: 'una estibadora que quiere conocer más de un puerto' },
    },
  ],

  items: {
    'local:tally-satchel': { name: { en: "Oswin's tally-satchel", es: 'La cartera de cuentas de Oswin' }, questItem: true },
  },

  quests: {
    'local:satchel': {
      title: { en: 'The tally-satchel', es: 'La cartera de cuentas' },
      giver: 'local:oswin',
      // The only coin this errand can ever pay, paid once.
      reward: { bits: 10, relationships: [{ npc: 'local:oswin', trust: 2 }] },
    },
  },

  beats: [
    {
      id: 'beat:oswin-ask', kind: 'talk', npc: 'local:oswin', minutes: 10,
      at: { placeId: 'goldwind', siteId: 'sovereign-harbor' }, when: { quest: { 'local:satchel': 'none' } },
      label: { en: 'Ask the flustered clerk what he has lost', es: 'Pregúntale al escribiente nervioso qué perdió' },
      keywords: ['clerk', 'oswin', 'lost', 'ask', 'escribiente', 'perdio', 'pregunt'],
      outcome: {
        text: {
          en: 'The clerk introduces himself as Oswin Tarrow. A satchel of cargo tallies slipped off a handcart on the way to the Sentinel Docks, and without it his day’s count will not balance. He offers a Tide to whoever brings it back.',
          es: 'El escribiente se presenta como Oswin Tarrow. Una cartera con cuentas de carga se cayó de una carretilla camino a los Muelles del Centinela, y sin ella su cuenta del día no cuadra. Ofrece una Marea a quien se la devuelva.',
        },
        effects: [
          { type: 'meet', npc: 'local:oswin' },
          { type: 'quest', quest: 'local:satchel', status: 'active', stage: 'search' },
          { type: 'npc_memory', npc: 'local:oswin', text: 'Asked the newcomer to look for the lost satchel.' },
        ],
      },
    },
    {
      id: 'beat:satchel-search', kind: 'quest', minutes: 30,
      at: { placeId: 'goldwind', siteId: 'sentinel-docks' }, when: { quest: { 'local:satchel': 'active:search' } },
      label: { en: 'Search the shipyard lanes for the satchel', es: 'Busca la cartera en los callejones del astillero' },
      keywords: ['search', 'satchel', 'look for', 'find', 'busca', 'cartera', 'encontrar'],
      check: { skill: 'investigation', dc: 13 },
      success: {
        text: {
          en: 'You find it wedged under a stack of planks, dry and buckled shut.',
          es: 'La encuentras atorada bajo una pila de tablones, seca y con la hebilla cerrada.',
        },
        effects: [
          { type: 'item_add', item: 'local:tally-satchel', qty: 1 },
          { type: 'quest', quest: 'local:satchel', status: 'active', stage: 'return' },
        ],
      },
      failure: {
        text: {
          en: 'It takes the better part of an hour and a slip into the shallows before you spot the strap floating by a slipway. Wet, but whole.',
          es: 'Te toma casi una hora y un resbalón al agua baja antes de ver la correa flotando junto a una grada. Mojada, pero entera.',
        },
        effects: [
          { type: 'time', minutes: 45 },
          { type: 'condition_add', condition: 'soaked' },
          { type: 'item_add', item: 'local:tally-satchel', qty: 1 },
          { type: 'quest', quest: 'local:satchel', status: 'active', stage: 'return' },
        ],
      },
    },
    {
      id: 'beat:satchel-return', kind: 'quest', npc: 'local:oswin', minutes: 10,
      at: { placeId: 'goldwind', siteId: 'sovereign-harbor' }, when: { quest: { 'local:satchel': 'active:return' }, has: 'local:tally-satchel' },
      label: { en: 'Return the satchel to Oswin', es: 'Devuélvele la cartera a Oswin' },
      keywords: ['return', 'give', 'oswin', 'satchel', 'devuelv', 'entreg', 'cartera'],
      outcome: {
        text: {
          en: 'Oswin counts the tallies twice, lets out a breath, and presses a silver Tide into your hand.',
          es: 'Oswin revisa las cuentas dos veces, suelta el aire y te pone una Marea de plata en la mano.',
        },
        effects: [
          { type: 'item_remove', item: 'local:tally-satchel', qty: 1 },
          { type: 'quest', quest: 'local:satchel', status: 'completed', stage: 'done' },
          { type: 'reward', quest: 'local:satchel' },
          { type: 'npc_memory', npc: 'local:oswin', text: 'The newcomer brought the satchel back with every tally in it.' },
        ],
      },
    },
    {
      id: 'beat:nell-crate', kind: 'talk', npc: 'local:nell', minutes: 20,
      at: { placeId: 'goldwind', siteId: 'sentinel-docks' }, when: { notMet: 'local:nell', notFlag: 'helped-nell-crate' },
      label: { en: 'Help the dockhand free a jammed crate', es: 'Ayuda a la estibadora a liberar una caja atascada' },
      keywords: ['help', 'dockhand', 'crate', 'nell', 'ayuda', 'estibadora', 'caja'],
      check: { skill: 'athletics', dc: 13 },
      success: {
        text: {
          en: 'Together you heave the crate free. The dockhand grins, wipes her hands, and says her name is Nell Brackwater.',
          es: 'Con un último tirón compartido, la caja se suelta. La estibadora sonríe, se limpia las manos y dice que se llama Nell Brackwater.',
        },
        effects: [
          { type: 'meet', npc: 'local:nell' }, { type: 'flag', flag: 'helped-nell-crate', value: true },
          { type: 'relationship', npc: 'local:nell', trust: 2 },
          { type: 'npc_memory', npc: 'local:nell', text: 'Helped free a jammed crate without being asked.' },
        ],
      },
      failure: {
        text: {
          en: 'The crate shifts, then bites your knuckles on the way down. The dockhand laughs, not unkindly, and tells you her name is Nell Brackwater.',
          es: 'La caja se mueve y luego te muerde los nudillos al bajar. La estibadora se ríe, sin malicia, y te dice que se llama Nell Brackwater.',
        },
        effects: [
          { type: 'meet', npc: 'local:nell' }, { type: 'flag', flag: 'helped-nell-crate', value: true },
          { type: 'health', delta: -1 },
          { type: 'condition_add', condition: 'bruised' },
          { type: 'relationship', npc: 'local:nell', trust: 1 },
          { type: 'npc_memory', npc: 'local:nell', text: 'Tried to help with a jammed crate and took a knock for it.' },
        ],
      },
    },
    {
      id: 'beat:nell-news', kind: 'talk', npc: 'local:nell', minutes: 10,
      at: { placeId: 'goldwind', siteId: 'sentinel-docks' }, when: { met: 'local:nell', quest: { 'local:satchel': 'completed' }, notFlag: 'told-nell' },
      label: { en: 'Tell Nell how the satchel turned up', es: 'Cuéntale a Nell cómo apareció la cartera' },
      keywords: ['tell', 'nell', 'satchel', 'cuent', 'cartera'],
      outcome: {
        text: {
          en: 'Nell listens with her chin on her fist. "Most people would have kept the Tide and the tallies both," she says.',
          es: 'Nell escucha con la barbilla apoyada en el puño. "Casi todos se habrían quedado con la Marea y con las cuentas", dice.',
        },
        effects: [
          { type: 'flag', flag: 'told-nell', value: true },
          { type: 'relationship', npc: 'local:nell', trust: 1, respect: 1 },
        ],
      },
    },
  ],
};
