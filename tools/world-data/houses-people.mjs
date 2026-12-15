// Hand-read people and kinship of the houses, taken only from the published Atlas.
// Built into data/houses.json by `node tools/world-data/build.mjs`; checked by `node tests/houses-check.mjs`.
//
// Refs: 's7.p3' = section 7, paragraph 3 of this house's entry; 's1.l6' = section 1, list item 6;
// 'f:Head' = the fact with that English label. Another entry: 'robin-faust#s0.p1'.
// Every name below must appear in the English and Spanish text of at least one of its refs
// (the check fails otherwise), and every kinship line must name both people in its ref
// (or be written in one of their own entries).
//
// roles: head, heir, heir-presumptive, next-of-blood, family (listed under "The family" or the
//   house's people, no kinship stated), kin (kinship to the house stated), cousin-of-house,
//   married-in, household (serves the house, not stated to be of the blood), struck (struck
//   from the house or disowned), adopted, founder, historical, external (not of the house).
// kin: [a, rel, b, ref, status?] with status 'implied' for a reading Kafeii approved (9 Dec 2026:
//   "take the decisions that make the most sense"), never shown as stated; rel parent (a is b's parent), sibling, spouse, cousin,
//   aunt-uncle (a is b's aunt or uncle), grandparent, adoptive-parent, adoptive-sibling.
// unnamed: kin the Atlas counts but does not name, from the named person's side
//   (kin: child, parent, sibling, spouse, grandparent, grandchild).
// ties: documented marriage or kinship between this house and another house or family
//   ({ house } for a house entry, { name } for a family without one, { entry } for a person).
// Nothing here is inferred from a shared surname: people listed together are only "family".

export default {
  'house-aldermere': {
    members: [
      { key: 'aelric', name: 'Aelric Aldermere', title: ['Lord', 'Lord'], roles: ['head', 'founder'], refs: ['f:Head', 's3.l0', 's1.l1'] },
      { key: 'ingrid', name: 'Ingrid Aldermere', title: ['Lady', 'Lady'], roles: ['married-in'], refs: ['s3.l1'] },
      { key: 'ithrel', name: 'Ithrel Aldermere', entry: 'ithrel-aldermere', roles: ['family'], refs: ['s3.l2'] },
      { key: 'jasper', name: 'Jasper Aldermere', roles: ['family', 'historical'], refs: ['s3.l3', 's1.l3'] },
      { key: 'emmeline', name: 'Emmeline Aldermere', also: ['Emma Lindholm'], entry: 'emma-lindholm', roles: ['family'], refs: ['s3.l4', 'emma-lindholm#f:Born'] },
      { key: 'isolde', name: 'Isolde Aldermere', entry: 'isolde-aldermere', roles: ['family'], refs: ['s3.l5'] },
      { key: 'elowen', name: 'Elowen Lindholm', entry: 'elowen-lindholm', roles: ['kin', 'external'], refs: ['s3.l6'] },
    ],
    kin: [
      ['aelric', 'spouse', 'ingrid', 's3.l1'],
      ['aelric', 'parent', 'ithrel', 's3.l2'],
      ['jasper', 'sibling', 'emmeline', 'emma-lindholm#s6.l3'],
      ['ithrel', 'sibling', 'emmeline', 'emma-lindholm#s6.l2'],
      ['isolde', 'sibling', 'emmeline', 'emma-lindholm#s6.l4'],
      ['ingrid', 'parent', 'emmeline', 'emma-lindholm#s6.l1'],
      ['elowen', 'parent', 'ingrid', 's3.l6'],
      ['elowen', 'grandparent', 'emmeline', 's3.l6'],
    ],
  },
  'house-alastor': {
    members: [
      { key: 'zephyros', name: 'Zephyros Alastor', roles: ['head'], refs: ['f:Head', 's7.p0', 's1.l7'] },
      { key: 'hyacinth', name: 'Hyacinth Alastor', entry: 'hyacinth-alastor', roles: ['heir'], refs: ['f:Heir', 's7.p1', 'hyacinth-alastor#f:Title'] },
      { key: 'xanthea', name: 'Xanthea', fullName: 'Xanthea Alastor', title: ['Lady', 'Dama'], roles: ['family'], refs: ['s7.p3', 's1.l6', 's9.p1'] },
      { key: 'merrick', name: 'Merrick', title: ['Ser', 'Ser'], roles: ['family', 'married-in'], refs: ['s7.p4', 's5.l1'] },
      { key: 'valthor', name: 'Valthor', roles: ['family'], refs: ['s7.p5', 's6.l3'] },
      { key: 'azrakel', name: 'Azrakel', fullName: 'Azrakel Alastor', roles: ['family'], refs: ['s7.p6', 's9.p2'] },
      { key: 'nemeia', name: 'Nemeia', fullName: 'Nemeia Alastor', roles: ['family'], refs: ['s7.p7', 's10.p2'] },
      { key: 'selena', name: 'Selena', roles: ['family'], refs: ['s7.p8'] },
      { key: 'agari', name: 'Agari', entry: 'agari', roles: ['household'], refs: ['s7.p9', 'agari#s0.p0'] },
      { key: 'lucan', name: 'Lucan Alastor', entry: 'lucan-alastor', roles: ['struck'], refs: ['lucan-alastor#s2.p0', 'lucan-alastor#f:Name'] },
      { key: 'alastor-tessarius', name: 'Alastor Tessarius', roles: ['founder', 'historical'], refs: ['s1.l0'] },
    ],
    kin: [
      ['zephyros', 'parent', 'xanthea', 's7.p3'],
      ['xanthea', 'parent', 'hyacinth', 's7.p1'],
      ['merrick', 'parent', 'hyacinth', 's7.p4'],
      ['xanthea', 'spouse', 'merrick', 's7.p3'],
    ],
    unnamed: [
      { of: 'zephyros', kin: 'grandparent', count: 1, ref: 's1.l4' },
    ],
    ties: [
      { house: 'house-veldane', kind: 'marriage', ref: 's8.p0' },
      { house: 'house-vol-kaern', kind: 'marriage-contract', status: 'rumor', ref: 's1.l7', note: 'The salons say a contract between the heir and Vol Kaern awaits a signature.' },
    ],
  },

  'house-blackstrand': {
    members: [
      { key: 'maera', name: 'Maera Blackstrand', title: ['Lady', 'Dama'], entry: 'maera-blackstrand', roles: ['head'], refs: ['f:Head', 's7.l0'] },
      { key: 'sabin', name: 'Sabin Blackstrand', also: ['Hera Seaworth'], entry: 'hera-seaworth', roles: ['kin'], refs: ['f:Notable kin', 's7.l1', 'hera-seaworth#f:Born'] },
    ],
    kin: [
      ['maera', 'aunt-uncle', 'sabin', 's7.l1'],
    ],
  },

  'house-caelvaron': {
    members: [
      { key: 'elyria', name: 'Elyria Caelvaron', title: ['Lady', 'Dama'], roles: ['head'], refs: ['f:Head', 's7.l0', 'f:Ruler of the century'] },
      { key: 'serenon', name: 'Serenon', roles: ['family'], refs: ['s7.l2'] },
      { key: 'lysandria', name: 'Lysandria', fullName: 'Lysandria Caelvaron', roles: ['family'], refs: ['s7.l3', 's1.l2', 'house-alastor#s9.p1'] },
      { key: 'thaelor', name: 'Thaelor', roles: ['family'], refs: ['s7.l4'] },
      { key: 'elira', name: 'Elira', roles: ['family'], refs: ['s7.l5', 's1.l2'] },
      { key: 'aenar', name: 'Aenar', title: ['Lord', 'Señor'], roles: ['family'], refs: ['s7.l6'] },
    ],
    kin: [
      ['aenar', 'cousin', 'elyria', 's7.l6'],
    ],
    unnamed: [
      { of: 'serenon', kin: 'child', count: 1, ref: 's7.l2' },
    ],
  },

  'house-emberheart': {
    members: [
      { key: 'calidra', name: 'Calidra Emberheart', title: ['Lady', 'Dama'], roles: ['head'], refs: ['f:Head', 's7.l0', 's1.l4'] },
      { key: 'ignatius', name: 'Ignatius', title: ['Lord', 'Señor'], roles: ['family'], refs: ['s7.l1', 's1.l4'] },
      { key: 'dio', name: 'Dio Emberheart', roles: ['heir'], refs: ['f:Heir', 's7.l2', 's1.l4'] },
      { key: 'ardent', name: 'Ardent', roles: ['family'], refs: ['s7.l4'] },
      { key: 'phoenix', name: 'Phoenix', roles: ['family'], refs: ['s7.l5'] },
      { key: 'caelum', name: 'Caelum', roles: ['family'], refs: ['s7.l6'] },
    ],
    kin: [
      ['calidra', 'parent', 'dio', 's7.l2'],
      // Calidra "leaves the speaking to her brother" (s7.l0); "Lord Ignatius speaks for the house" (s1.l4).
      ['ignatius', 'sibling', 'calidra', 's1.l4', 'implied'], ['ignatius', 'sibling', 'calidra', 's7.l0', 'implied'],
    ],
    unnamed: [
      { of: 'calidra', kin: 'sibling', count: 1, ref: 's7.l0' },
    ],
  },

  'house-faust': {
    members: [
      { key: 'johann', name: 'Johann Faust', title: ['Lord', 'Señor'], entry: 'johann-faust', roles: ['head'], refs: ['f:Head', 's7.p0', 's0.p2'] },
      { key: 'gavriel', name: 'Gavriel', fullName: 'Gavriel Faust', roles: ['family'], refs: ['s7.p2', 's9.p0'] },
      { key: 'eleanor', name: 'Eleanor', title: ['Lady', 'Dama'], roles: ['family'], refs: ['s7.p3'] },
      { key: 'wilhelm', name: 'Wilhelm', roles: ['family'], refs: ['s7.p4'] },
      { key: 'seraphina', name: 'Seraphina', roles: ['kin'], refs: ['s7.p5'] },
      { key: 'robin', name: 'Robin Faust', entry: 'robin-faust', roles: ['kin'], refs: ['s7.p5', 'robin-faust#s0.p1'] },
    ],
    kin: [
      ['seraphina', 'sibling', 'johann', 's7.p5'],
      ['seraphina', 'parent', 'robin', 's7.p5'],
      ['johann', 'aunt-uncle', 'robin', 's7.p5'],
      ['johann', 'aunt-uncle', 'robin', 'robin-faust#f:Uncle'],
      // "his brothers and sisters resent him" (s0.p2), and Seraphina is "the only sibling who stands with Johann".
      ['gavriel', 'sibling', 'johann', 's7.p2', 'implied'], ['gavriel', 'sibling', 'johann', 's0.p2', 'implied'],
      ['eleanor', 'sibling', 'johann', 's7.p3', 'implied'], ['eleanor', 'sibling', 'johann', 's0.p2', 'implied'],
      ['wilhelm', 'sibling', 'johann', 's7.p4', 'implied'], ['wilhelm', 'sibling', 'johann', 's0.p2', 'implied'],
    ],
    unnamed: [
      { of: 'johann', kin: 'sibling', count: null, ref: 's0.p2' },
      { of: 'gavriel', kin: 'child', count: 3, ref: 's7.p2' },
      { of: 'eleanor', kin: 'spouse', count: 1, ref: 's7.p3' },
      { of: 'eleanor', kin: 'child', count: 2, ref: 's7.p3' },
      { of: 'seraphina', kin: 'child', count: 7, named: ['robin'], ref: 's7.p5' },
      { of: 'johann', kin: 'child', count: 1, ref: 's9.p3', status: 'rumor' },
    ],
  },

  'house-greymoor': {
    members: [
      { key: 'imara', name: 'Imara Greymoor', title: ['Lady', 'Dama'], roles: ['head'], refs: ['f:Head', 's7.p0', 's1.l5'] },
      // Wages are paid "by the head of the house or her heir in person" (s6.l4); Aren stands beside her when she pays them.
      { key: 'aren', name: 'Aren', roles: ['kin', 'heir'], implied: ['heir'], refs: ['s7.p0', 's6.l4'] },
      { key: 'zyanya', name: 'Zyanya Greymoor', title: ['Fleetlord', 'Señora de Flota'], entry: 'zyanya-greymoor', roles: ['cousin-of-house'], refs: ['s7.p1', 's1.l5'] },
    ],
    kin: [
      ['imara', 'parent', 'aren', 's7.p0'],
    ],
  },

  'house-holst': {
    members: [
      { key: 'edran', name: 'Edran Holst', title: ['Lord', 'Señor'], entry: 'edran-holst', roles: ['head'], refs: ['f:Head', 's7.l0'] },
      { key: 'reinhardt', name: 'Reinhardt Holst', entry: 'reinhardt-holst', roles: ['struck'], refs: ['s7.l1', 's1.l1', 'reinhardt-holst#f:House'] },
      { key: 'corina', name: 'Corina Holst', roles: ['kin', 'historical'], deceased: true, refs: ['s1.l1', 'reinhardt-holst#s1.p1'] },
    ],
    kin: [
      ['corina', 'sibling', 'reinhardt', 's1.l1'],
      ['corina', 'sibling', 'reinhardt', 'reinhardt-holst#s1.p1'],
    ],
    unnamed: [
      { of: 'edran', kin: 'spouse', count: 1, deceased: true, ref: 's7.l0' },
      { of: 'edran', kin: 'child', count: 3, ref: 's7.l0' },
    ],
  },

  'house-kaldmark': {
    members: [
      { key: 'sten', name: 'Sten Kaldmark', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.p0', 's1.l3'] },
      { key: 'runa', name: 'Runa Kaldmark', title: ['Fleetlord', 'Señora de Flota'], entry: 'runa-kaldmark', roles: ['kin'], refs: ['s7.l0'] },
    ],
    kin: [
      ['runa', 'sibling', 'sten', 's7.l0'],
    ],
    unnamed: [
      { of: 'sten', kin: 'child', count: 2, ref: 's7.p0' },
    ],
    ties: [
      { name: 'Brennvar', kind: 'kin', ref: 's8.p0' },
    ],
  },

  'house-pelagar': {
    members: [
      { key: 'castor', name: 'Castor Pelagar', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.l0', 's1.l5'] },
      { key: 'ilsa', name: 'Ilsa Pelagar', roles: ['founder', 'historical'], refs: ['s1.l0', 's1.l1'] },
    ],
    kin: [],
    unnamed: [
      { of: 'castor', kin: 'child', count: 2, ref: 's7.l1' },
      { of: 'ilsa', kin: 'child', count: 2, ref: 's1.l0' },
      { of: 'ilsa', kin: 'spouse', count: 1, deceased: true, ref: 's1.l0' },
    ],
  },

  'house-quillane': {
    members: [
      { key: 'pellam', name: 'Pellam Quillane', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.l0'] },
    ],
    kin: [],
    unnamed: [
      { of: 'pellam', kin: 'child', count: 6, ref: 's7.l0' },
      { of: 'pellam', kin: 'parent', count: 1, ref: 's1.l3' },
    ],
  },

  'house-silverthorn': {
    members: [
      { key: 'silas', name: 'Silas Silverthorn', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.l0'] },
      { key: 'vivian', name: 'Vivian', title: ['Lady', 'Dama'], roles: ['family'], refs: ['s7.l2'] },
      { key: 'cedric', name: 'Cedric', roles: ['family'], refs: ['s7.l3'] },
      { key: 'elowen', name: 'Elowen', fullName: 'Elowen Silverthorn', entry: 'elowen-silverthorn', roles: ['family'], refs: ['s7.l4', 'elowen-silverthorn#f:House'] },
      { key: 'lucan', name: 'Lucan', roles: ['family'], refs: ['s7.l5'], note: 'Not Lucan Alastor (lucan-alastor), a different person.' },
    ],
    kin: [],
    unnamed: [
      { of: 'silas', kin: 'spouse', count: 1, deceased: true, ref: 's7.l0' },
    ],
  },

  'house-solenne': {
    members: [
      { key: 'aurelian', name: 'Aurelian Solenne', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.l0'] },
    ],
    kin: [],
    unnamed: [
      { of: 'aurelian', kin: 'child', count: 9, ref: 's7.l0' },
    ],
  },

  'house-starborn': {
    members: [
      { key: 'astraea', name: 'Astraea Starborn', title: ['Lady', 'Dama'], roles: ['head'], refs: ['f:Head', 's7.l0'] },
      { key: 'orion', name: 'Orion', title: ['Lord', 'Señor'], roles: ['family'], refs: ['s7.l2'] },
      { key: 'lyral', name: 'Lyral', roles: ['family'], refs: ['s7.l3'] },
      { key: 'cassiopeia', name: 'Cassiopeia', roles: ['family'], refs: ['s7.l4'] },
      { key: 'altair', name: 'Altair', roles: ['family'], refs: ['s7.l5'] },
      { key: 'relbic', name: 'Relbic', roles: ['family'], refs: ['s7.l6'] },
    ],
    kin: [],
    unnamed: [
      { of: 'astraea', kin: 'child', count: 2, ref: 's7.l0' },
    ],
  },

  'house-stormweaver': {
    members: [
      { key: 'elara', name: 'Elara Stormweaver', title: ['Lady', 'Dama'], roles: ['head'], refs: ['f:Head', 's7.p0'] },
      { key: 'corvus', name: 'Corvus', title: ['Lord', 'Señor'], roles: ['family'], refs: ['s7.l1'] },
      { key: 'vesper', name: 'Vesper', roles: ['family'], refs: ['s7.l2'], note: 'Not Vesper Zane (vesper-zane).' },
      { key: 'maelstrom', name: 'Maelstrom', roles: ['family'], refs: ['s7.l3'] },
      { key: 'isadora', name: 'Isadora', roles: ['family'], refs: ['s7.l4'] },
      { key: 'halcyra', name: 'Halcyra', roles: ['founder', 'historical'], refs: ['s1.l1'] },
      { key: 'taran', name: 'Taran', title: ['Lord', 'Señor'], roles: ['historical'], refs: ['s1.l2'] },
    ],
    kin: [
      ['halcyra', 'grandparent', 'taran', 's1.l2'],
    ],
    unnamed: [
      { of: 'elara', kin: 'spouse', count: 1, deceased: true, ref: 's7.p0' },
      { of: 'elara', kin: 'child', count: 2, deceased: true, ref: 's7.p0' },
      { of: 'elara', kin: 'grandchild', count: 11, ref: 's7.p0' },
    ],
  },

  'house-sunforge': {
    members: [
      { key: 'eamon', name: 'Eamon Sunforge', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.p0'] },
      { key: 'branwen', name: 'Branwen', title: ['Lady', 'Dama'], roles: ['family'], refs: ['s7.l1'] },
      { key: 'fergus', name: 'Fergus', roles: ['family'], refs: ['s7.l2'] },
      { key: 'niamh', name: 'Niamh', roles: ['family'], refs: ['s7.l3'] },
      { key: 'declan', name: 'Declan', roles: ['family'], refs: ['s7.l4'] },
    ],
    kin: [],
    unnamed: [
      { of: 'eamon', kin: 'child', count: 4, ref: 's7.p0' },
    ],
  },

  'house-vanris': {
    members: [
      { key: 'mortimer', name: 'Mortimer Vanris', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.p0', 's0.p2'] },
      { key: 'rodrick', name: 'Rodrick Vanris', title: ['Sir', 'Ser'], roles: ['kin', 'next-of-blood'], refs: ['f:Heir', 's7.p2', 's0.p2'] },
      { key: 'cassandra', name: 'Cassandra Dosslas', title: ['Lady', 'Dama'], roles: ['married-in'], refs: ['s7.p3', 's0.p2'] },
      { key: 'mortis', name: 'Mortis', roles: ['household'], refs: ['s7.p4'] },
      { key: 'gideon', name: 'Gideon', roles: ['household'], refs: ['s7.p5'] },
    ],
    kin: [
      ['rodrick', 'sibling', 'mortimer', 's0.p2'],
      ['rodrick', 'sibling', 'mortimer', 'f:Heir'],
      ['rodrick', 'sibling', 'mortimer', 's7.p2'],
    ],
    unnamed: [
      { of: 'mortimer', kin: 'spouse', count: 1, family: 'Daskell', ref: 's7.p0' },
      { of: 'mortimer', kin: 'parent', count: 1, ref: 's7.p0' },
      { of: 'cassandra', kin: 'spouse', count: 1, ref: 's7.p3' },
    ],
  },

  'house-varselis': {
    members: [
      { key: 'linus', name: 'Linus Varhall Varselis', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's8.p0', 's1.p5'] },
      { key: 'halsof', name: 'Halsof Varselis', entry: 'halsof-varselis', roles: ['heir'], refs: ['f:Heir', 's8.p1', 'halsof-varselis#f:Standing'] },
      { key: 'octavia', name: 'Octavia', title: ['Lady', 'Dama'], roles: ['family'], refs: ['s8.p3'] },
      { key: 'julius', name: 'Julius', fullName: 'Julius Varselis', roles: ['family'], refs: ['s8.p4', 's10.p3'] },
      { key: 'calista', name: 'Calista', roles: ['family'], refs: ['s8.p5'] },
      { key: 'aelius', name: 'Aelius', fullName: 'Aelius Varselis', roles: ['family'], refs: ['s8.p6', 's10.p4'] },
    ],
    kin: [
      ['linus', 'parent', 'halsof', 'halsof-varselis#f:Father'],
      ['linus', 'parent', 'halsof', 'halsof-varselis#s0.p1'],
    ],
    unnamed: [
      { of: 'halsof', kin: 'spouse', count: 1, family: 'Tamsor', ref: 's8.p1' },
      { of: 'halsof', kin: 'child', count: 1, ref: 's8.p1' },
    ],
  },

  'house-veldane': {
    members: [
      { key: 'mirabel', name: 'Mirabel Veldane', title: ['Lady', 'Dama'], roles: ['head'], refs: ['f:Head', 's7.p0', 's1.l4'] },
      { key: 'ottilie', name: 'Ottilie Veldane', title: ['Grand Dame', 'Gran Dama'], entry: 'ottilie-veldane', roles: ['family'], refs: ["f:The family's memory", 's7.p1'] },
    ],
    kin: [],
    unnamed: [
      { of: 'mirabel', kin: 'child', count: 6, ref: 's7.p0' },
    ],
    ties: [
      { house: 'house-alastor', kind: 'kin', ref: 's8.p0' },
      { house: 'house-vol-kaern', kind: 'marriage', ref: 's8.p0' },
      { entry: 'horace-goldspire', kind: 'marriage', ref: 's1.l4' },
    ],
  },

  'house-vol-kaern': {
    members: [
      { key: 'kastan', name: 'Kastan Vol Kaern', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's8.p0', 's1.l1'] },
      { key: 'vaela', name: 'Vaela Vol Kaern', title: ['Lady', 'Dama'], roles: ['heir-presumptive'], refs: ['f:Heir presumptive', 's8.p3'] },
      { key: 'nyssara', name: 'Nyssara', roles: ['family'], refs: ['s8.p4'] },
      { key: 'arkos', name: 'Arkos', title: ['Lord', 'Señor'], roles: ['kin'], refs: ['s8.p5'] },
      { key: 'draven', name: 'Draven', roles: ['family'], refs: ['s8.p6'] },
      { key: 'halthor', name: 'Halthor Vol Kaern', title: ['Lord', 'Señor'], roles: ['historical'], deceased: true, refs: ['s1.p4'] },
    ],
    kin: [
      ['vaela', 'sibling', 'kastan', 's8.p3'],
      ['vaela', 'sibling', 'kastan', 'f:Heir presumptive'],
      ['arkos', 'sibling', 'kastan', 's8.p5'],
    ],
    unnamed: [
      { of: 'vaela', kin: 'spouse', count: 1, family: 'Veldane', ref: 's8.p3' },
      { of: 'vaela', kin: 'child', count: 2, ref: 's8.p3' },
    ],
    ties: [
      { house: 'house-veldane', kind: 'marriage', ref: 's1.l1' },
    ],
  },

  'house-vossreth': {
    members: [
      { key: 'caldren', name: 'Caldren Vossreth', title: ['Lord', 'Señor'], roles: ['head'], refs: ['f:Head', 's7.l0'] },
    ],
    kin: [],
  },

  'house-wingate': {
    members: [
      { key: 'victoria', name: 'Victoria Wingate', title: ['Lady', 'Dama'], entry: 'victoria-wingate', roles: ['family'], refs: ['s6.l0', 'f:The siblings', 'victoria-wingate#f:Siblings'] },
      { key: 'henrietta', name: 'Henrietta Wingate', roles: ['family'], refs: ['s6.l1', 'f:The siblings'] },
      { key: 'evangeline', name: 'Evangeline Wingate', roles: ['family'], refs: ['s6.l2', 'f:The siblings'] },
      { key: 'edmond', name: 'Edmond Wingate', roles: ['family'], refs: ['s6.l3', 'f:The siblings'] },
      { key: 'lucy', name: 'Lucy Grant', also: ['Lucy Wingate'], entry: 'lucy-grant', roles: ['adopted'], refs: ['s6.l4', 'lucy-grant#f:Once'] },
      { key: 'avalan', name: 'Avalan Grant', entry: 'avalan-grant', roles: ['external'], refs: ['s6.l4', 'lucy-grant#f:Father'] },
    ],
    kin: [
      { group: ['victoria', 'henrietta', 'evangeline', 'edmond'], rel: 'sibling', ref: 'f:The siblings' },
      { group: ['victoria', 'henrietta', 'evangeline', 'edmond'], rel: 'sibling', ref: 'victoria-wingate#f:Siblings' },
      ['lucy', 'adoptive-sibling', 'edmond', 's6.l4'],
      ['lucy', 'adoptive-sibling', 'edmond', 'lucy-grant#f:Once'],
      ['avalan', 'adoptive-parent', 'lucy', 'lucy-grant#f:Father'],
    ],
  },
};
