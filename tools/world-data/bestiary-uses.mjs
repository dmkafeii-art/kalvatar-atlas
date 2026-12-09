// Hand-read uses of the creatures, only where the Atlas says so. Built into data/bestiary.json.
// Refs as in houses-people.mjs ('s0.p0' = section 0, paragraph 0 of the creature's entry).
// tests/bestiary-check.mjs checks that each ref says it in English and in Spanish.
//
// mount: the text says people ride it.
// draught: the text says it carries loads, pulls or hauls for people.
// products: [material, ref] where the text says people take that material from it or raise it for that.
// A creature named in a passage without being used (a "bone whistle" near dolphins, "afraid of
// anything with scales") is not listed.

export default {
  aurocs: { mount: ['s0.p0', 's1.p0', 's8.p0'], draught: ['s1.p0'] },
  saurians: { mount: ['s4.p1'], draught: ['s4.p1'], products: [['meat', 's4.p0'], ['eggs', 's4.p0']] },
  tidesteed: { mount: ['s0.p0', 's4.p0'] },
  swordtooth: { mount: ['s0.p0', 's2.p0'] },
  swiftcrest: { mount: ['s0.p0', 's2.p0'] },
  glidetalon: { mount: ['s3.p0', 's4.p0'] },
  skyfin: { mount: ['s0.p0', 's4.p0'] },
  murkstrider: { mount: ['s0.p0', 's2.p0'] },
  songcrest: { mount: ['s1.p0'] },
  loamback: { mount: ['s4.p0'], draught: ['s0.p0', 's3.p0'] },
  mirehorn: { mount: ['s2.p0'], draught: ['s6.p0'], products: [['milk', 's0.p0'], ['cheese', 's0.p0'], ['dung', 's0.p0'], ['hide', 'f:Gives'], ['horn', 'f:Gives']] },
  altisaur: { draught: ['s0.p0', 's2.p0'] },
  moorhorn: { draught: ['s0.p0', 's4.p0'], products: [['wool', 's0.p0'], ['milk', 's0.p0'], ['hide', 's0.p0'], ['horn', 's0.p0'], ['cheese', 's3.p0']] },
  rimehound: { draught: ['s0.p0'] },
  'strider-crab': { draught: ['s0.p0', 's4.p0'] },
  haulbeetle: { draught: ['s4.p0'], products: [['shell', 's1.p0']] },
  'chartback-tortoise': { draught: ['s5.p1'] },
  grommoth: { draught: ['s1.p0'], products: [['wool', 's2.p0'], ['milk', 's2.p0'], ['cheese', 's2.p0']] },
  craghorn: { draught: ['s0.p0'] },
  packthumb: { draught: ['s0.p0', 's1.p0'] },
  'ferry-turtle': { draught: ['s0.p0'] },
  'roof-goats': { products: [['milk', 's0.p0'], ['cheese', 's0.p0'], ['wool', 's0.p0'], ['meat', 's0.p0']] },
  'oilfleece-sheep': { products: [['wool', 's0.p0'], ['wool', 's3.p0']] },
  'silverport-silkmoth': { products: [['silk', 's0.p0'], ['silk', 's3.p0']] },
  'reefpurple-whelk': { products: [['dye', 's0.p0'], ['dye', 's4.p0']] },
  'net-cormorant': { products: [['feathers', 's2.p2']] },
  bellowback: { products: [['meat', 's2.p0'], ['hide', 's2.p0'], ['eggs', 's2.p0']] },
  quillhen: { products: [['feathers', 's0.p0'], ['feathers', 's2.p0'], ['eggs', 's0.p0'], ['meat', 's0.p0']] },
  razorfin: { products: [['teeth', 's4.p0']] },
};
