/* Regional trade and retail references for Adventurers. Prices are in Bits, in
   Frontier / Heartland / South / Ice order. Ranges use [low, high] and a null
   upper bound means "and up". Missing quotes are null. Flows list documented
   regional imports and exports, including trade via the Gate and Coral Courts. */
'use strict';
window.KalvatarTradeCatalog = (() => {
 const goods = [
  {id:'ale', name:['Ale, a mug','Cerveza, un tarro'], aliases:['beer','small ale','cerveza floja'], prices:[1,1,2,2], source:'the-great-flows'},
  {id:'black-ale', name:['Ironfort black ale','Cerveza negra de Fuerte de Hierro'], aliases:['beer','ale'], prices:[1,[2,3],null,null], source:'trade-of-the-northern-frontier'},
  {id:'heather-ale', name:['Tarvan heather ale','Cerveza de brezo tarvana'], aliases:['beer','ale'], source:'trade-of-the-northern-frontier'},
  {id:'honey', name:['Honey','Miel'], source:'food-of-the-islands', note:['Used in Heartland saltknots.','Se usa en los nudos de sal del Corazón Central.']},
  {id:'nails', name:['Iron nails','Clavos de hierro'], aliases:['nail','clavos','clavo','hardware','ferretería'], source:'coins-and-prices', note:['Used in barter on the outer Frontier.','Se usan para el trueque en la Frontera exterior.']},
  {id:'riding-horse', name:['Riding horse','Caballo de silla'], aliases:['horses','caballos','mount','mounts','montura','monturas'], prices:[600,[800,1000],null,null], source:'trade-of-the-northern-frontier', place:['Northreach studs and Goldwind','Criaderos de Confín del Norte y Ventoro']},
  {id:'warhorse', name:['Faust warhorse','Caballo de guerra Faust'], aliases:['horses','caballos','warhorses','war horse','war horses'], prices:[4000,[6000,10000],null,null], source:'trade-of-the-northern-frontier', place:['Faust remounts and Goldwind','Remontas de los Faust y Ventoro']},
  {id:'timber', aliases:['wood','lumber','madera','beam','beams','viga','vigas']},
  {id:'mast-pine', aliases:['wood for masts','mast lumber','madera para mástiles','pine','pino','mast','mástil']},
  {id:'ironwood', aliases:['hard wood','keel lumber','madera dura','hardwood','quilla','keel']},
  {id:'heartcedar', name:['Heartcedar, a plank','Cedro de corazón, una tabla'], aliases:['cedar wood','cedar lumber','madera de cedro','cedar','cedro'], prices:[null,null,10,null], source:'trade-of-the-southern-wilds'},
  {id:'cedar-chest', name:['Heartcedar chest','Arcón de cedro de corazón'], aliases:['cedar','cedro'], prices:[null,3000,null,null], source:'luxuries-of-the-isles', place:['Goldwind','Ventoro']},
  {id:'coffee-pound', name:['Coffee, a pound','Café, una libra'], prices:[30,20,4,50], source:'the-great-flows'},
  {id:'greymoor-coffee', name:['Greymoor coffee, a pound','Café de Greymoor, una libra'], prices:[null,30,null,null], source:'luxuries-of-the-isles', place:['Goldwind','Ventoro']},
  {id:'chocolate', name:['Drinking chocolate, one cup','Chocolate para beber, una taza'], aliases:['hot chocolate','chocolate caliente'], prices:[null,10,null,null], source:'luxuries-of-the-isles', place:['Goldwind coffeehouses','Casas de café de Ventoro']},
  {id:'white-candle', name:['White candle from Frosthold oil, one candle','Vela blanca de aceite de Bastión de Escarcha, una vela'], aliases:['candles','velas'], related:['wax candle','wax candles','beeswax candle','vela de cera','velas de cera'], prices:[null,2,null,null], source:'silverport', place:['Goldwind','Ventoro'], relatedNote:['Wax candles have no documented quote. This is an oil candle.','Las velas de cera no tienen precio documentado. Esta es de aceite.']},
  {id:'tallow-candle', name:['Tallow candle','Vela de sebo'], aliases:['candles','velas'], source:'below', note:['Used in trade Below, where prices are counted in hours of light.','Se comercia en Abajo, donde los precios se cuentan en horas de luz.']},
  {id:'long-night-candle', name:['Long-Night Candle','Vela de la Larga Noche'], source:'frosthold'},
  {id:'whale-oil-pint', name:['Whale oil, a pint','Aceite de ballena, una pinta'], prices:[6,5,4,1], source:'the-great-flows'},
  {id:'lamp-oil', name:['Fine lamp oil','Aceite fino para lámparas'], source:'trade-of-the-central-heartland'},
  {id:'furs-pelt', name:['Furs, one pelt','Pieles, una piel'], prices:[10,40,null,10], source:'trade-of-the-northern-frontier'},
  {id:'sealskin', name:['Sealskin','Piel de foca'], source:'trade-of-the-icy-expanse'},
  {id:'hornwork', name:['Horn-work, a cup','Artesanía en cuerno, una copa'], prices:[2,10,null,null], source:'trade-of-the-northern-frontier'},
  {id:'wine-bottle', name:['Sunhold table wine, a bottle','Vino de mesa de Bastión del Sol, una botella'], prices:[5,3,6,10], source:'the-great-flows'},
  {id:'continental-wine', name:['Continental wine','Vino continental'], source:'trade-of-the-northern-frontier'},
  {id:'sunhold-vintage', name:['Fine Sunhold vintage, a bottle','Gran cosecha de Bastión del Sol, una botella'], aliases:['wine','vino'], prices:[null,[100,1000],null,null], source:'luxuries-of-the-isles'},
  {id:'kellum', name:['Kellum, a tot','Kellum, un trago'], prices:[1,3,2,1], source:'the-great-flows', note:['The Ice trade entry quotes ordinary kellum at 1 Bit a tot.','La entrada comercial de la Extensión Helada cotiza el kellum común a 1 Ola por trago.']},
  {id:'goldcask', name:['Goldcask kellum, a bottle','Kellum Goldcask, una botella'], prices:[null,500,null,null], source:'luxuries-of-the-isles'},
  {id:'icebrand-bottle', name:['Icebrand, a bottle','Ardehielo, una botella'], prices:[null,20,null,4], source:'trade-of-the-icy-expanse'},
  {id:'icebrand-reserve', name:['Icebrand clear reserve, a bottle','Reserva clara de ardehielo, una botella'], prices:[null,200,null,null], source:'luxuries-of-the-isles', place:['Goldwind','Ventoro']},
  {id:'ice', prices:[null,null,10,0], source:'trade-of-the-icy-expanse'},
  {id:'brightleaf-brick', name:['Brightleaf, a brick','Hoja clara, un ladrillo'], prices:[15,[6,10],15,20], source:'the-great-flows'},
  {id:'brightleaf-cup', name:['Brightleaf, a cup','Hoja clara, una taza'], prices:[1,1,1,1], source:'coins-and-prices', note:['Common island price.','Precio común de las islas.']},
  {id:'southleaf-twist', name:['Southleaf pipeweed, a twist','Hoja del sur para pipa, un rollo'], prices:[null,3,1,null], source:'trade-of-the-southern-wilds'},
  {id:'cacao-pound', name:['Cacao, a pound','Cacao, una libra'], aliases:['cocoa'], prices:[null,15,2,null], source:'trade-of-the-southern-wilds'},
  {id:'lemon', name:['Lemon, one fruit','Limón, una fruta'], aliases:['lemons','limones','citrus','cítricos'], prices:[1,1,null,3], quotes:{2:['Five for 1 Bit','Cinco por 1 Ola']}, source:'the-great-flows'},
  {id:'fishbread', name:['Fishbread, one portion','Panpescado, una porción'], aliases:['pan de pescado'], prices:[1,1,1,1], source:'food-of-the-islands', note:['Common island price.','Precio común de las islas.']},
  {id:'saltknot', name:['Saltknot, one roll','Nudo de sal, uno'], aliases:['bread','pan','saltknots','nudos de sal'], prices:[1,1,1,1], source:'jobs-and-wages', note:['Common island price.','Precio común de las islas.']},
  {id:'wrackcandy', name:['Wrackcandy','Dulce de alga'], aliases:['honeywrack','candied honeywrack'], source:'food-of-the-islands'},
  {id:'eggs', name:['Eggs, a dozen','Huevos, una docena'], aliases:['egg','huevo'], prices:[null,null,1,null], source:'trade-of-the-southern-wilds'},
  {id:'saurians', name:['Status saurian','Saurio de prestigio'], aliases:['saurians','saurios','saurio','mount','montura'], prices:[null,[10000,null],null,null], source:'trade-of-the-central-heartland'},
  {id:'bellowback', name:['Bellowback','Lomobramo'], aliases:['saurian','saurio','livestock','ganado'], prices:[null,null,300,null], source:'trade-of-the-southern-wilds'},
  {id:'saurian-meat', name:['Saurian meat','Carne de saurio'], source:'trade-of-the-southern-wilds'},
  {id:'saurian-hide', name:['Saurian hides','Pieles de saurio'], source:'trade-of-the-southern-wilds'},
  {id:'saurian-teeth', name:['Saurian teeth','Dientes de saurio'], source:'trade-of-the-southern-wilds'},
  {id:'plumes', name:['Plumes and fine feathers','Plumas finas y penachos'], source:'trade-of-the-southern-wilds'},
  {id:'feather-cape', name:['Worked feather cape','Capa de plumas trabajadas'], prices:[null,2500,500,null], source:'trade-of-the-southern-wilds', place:['Southern tribes and Goldwind','Tribus del sur y Ventoro']},
  {id:'swiftcrest', name:['Champion-blood Swiftcrest','Crestaveloz de linaje campeón'], aliases:['saurian','saurio','mount','montura'], prices:[null,null,500000,null], source:'luxuries-of-the-isles', place:['Jakupur','Jakupur']},
  {id:'great-auroc', name:['Great-auroc','Gran auroc'], aliases:['aurocs','livestock','ganado'], prices:[[50000,null],null,null,null], source:'luxuries-of-the-isles'},
  {id:'linen', name:['Linen','Lino'], aliases:['cloth','tela'], source:'trade-of-the-northern-frontier'},
  {id:'wool', name:['Wool','Lana'], aliases:['cloth','tela'], quotes:{3:['Twice the Goldwind price','El doble del precio de Ventoro']}, source:'trade-of-the-icy-expanse'},
  {id:'silk', name:['Silk','Seda'], aliases:['cloth','tela'], source:'trade-of-the-central-heartland'},
  {id:'kelp-silk', name:['Kelp-silk, a bolt','Seda de alga, una pieza'], aliases:['silk','seda'], prices:[null,2000,null,null], source:'trade-of-the-coral-courts'},
  {id:'reef-purple', name:['Reefpurple, a vial','Púrpura de arrecife, un vial'], aliases:['reef purple','dye','tinte','murex'], prices:[null,3000,null,null], source:'trade-of-the-coral-courts'},
  {id:'pearl', name:['Perfect pearl','Perla perfecta'], aliases:['pearls','perlas'], prices:[null,[1000,50000],null,null], source:'trade-of-the-central-heartland'},
  {id:'black-pearl', name:['Black pearl','Perla negra'], aliases:['pearls','perlas'], prices:[null,[100000,null],null,null], source:'trade-of-the-coral-courts', place:['Land buyers','Compradores en tierra']},
  {id:'coral', name:['Coral','Coral'], source:'trade-of-the-coral-courts'},
  {id:'reef-stone', name:['Living reef-stone','Piedra viva de arrecife'], source:'trade-of-the-coral-courts'},
  {id:'shell', name:['Rare shells and shell-craft','Conchas raras y artesanía en concha'], source:'trade-of-the-coral-courts'},
  {id:'deep-materials', name:['Deep-sea materials and salvage','Materiales y rescates de aguas profundas'], source:'trade-of-the-coral-courts'},
  {id:'sapphire', name:['Sapphire','Zafiro'], aliases:['gem','gems','gemas','sapphires','zafiros'], prices:[null,[2000,200000],null,null], source:'trade-of-the-central-heartland'},
  {id:'jade', name:['Worked jade','Jade trabajado'], prices:[null,[500,50000],[100,5000],null], source:'trade-of-the-southern-wilds', place:['Southern makers and Goldwind','Artesanos del sur y Ventoro']},
  {id:'gold', name:['River gold, by weight','Oro de río, por peso'], source:'trade-of-the-southern-wilds'},
  {id:'silver', name:['Silver','Plata'], source:'trade-of-the-northern-frontier'},
  {id:'silverwork', name:['Silverwork','Platería'], source:'trade-of-the-coral-courts'},
  {id:'brass', name:['Brass and worked brass','Latón y latón trabajado'], source:'trade-of-the-coral-courts'},
  {id:'bronze', name:['Bronze','Bronce'], source:'trade-of-the-coral-courts'},
  {id:'ivory', name:['Ivory and scrimshaw','Marfil y grabados en hueso'], prices:[null,[100,5000],null,10], source:'trade-of-the-icy-expanse'},
  {id:'whalebone', name:['Whalebone','Hueso de ballena'], source:'trade-of-the-icy-expanse'},
  {id:'kraken-salvage', name:['Kraken’s Maw salvage','Rescates de las Fauces del Kraken'], source:'trade-of-the-icy-expanse'},
  {id:'perfume', name:['Silverport scent, a vial','Perfume de Puerto Plata, un vial'], prices:[null,[500,5000],null,null], source:'trade-of-the-central-heartland'},
  {id:'pocchin-perfume', name:['True Pocchin perfume, a vial','Perfume pocchin auténtico, un vial'], source:'luxuries-of-the-isles', note:['20 to 200 Anchors per vial. The Atlas gives no regional split.','De 20 a 200 Anclas por vial. El Atlas no desglosa este precio por región.']},
  {id:'incense', name:['Incense','Incienso'], source:'trade-of-the-central-heartland'},
  {id:'herbs', name:['Garden herbs','Hierbas de huerto'], source:'trade-of-the-central-heartland'},
  {id:'medicine', name:['Medicinal herbs and remedies','Hierbas medicinales y remedios'], aliases:['medicine','medicina','dream herbs','hierbas de sueño'], quotes:{3:['Twice the Goldwind price','El doble del precio de Ventoro']}, source:'trade-of-the-icy-expanse'},
  {id:'salve', name:['Sporrn salve, one pot','Ungüento sporrn, un tarro'], aliases:['medicine','medicina'], prices:[null,50,30,null], source:'trade-of-the-southern-wilds', place:['Southern makers and Goldwind','Artesanos del sur y Ventoro']},
  {id:'pepper', name:['Spices and fire-pepper, a pouch','Especias y pimienta de fuego, una bolsa'], aliases:['spice','pepper','especia','pimienta'], prices:[null,10,1,null], source:'trade-of-the-southern-wilds', place:['Southern growers and Goldwind','Cultivadores del sur y Ventoro']},
  {id:'stone', name:['Quarried stone','Piedra de cantera'], source:'trade-of-the-central-heartland'},
  {id:'coal', name:['Coal, a cartload','Carbón, una carreta'], prices:[null,10,null,null], source:'trade-of-the-central-heartland', place:['Westwatch','Atalaya del Oeste']},
  {id:'steel', name:['Steel','Acero'], aliases:['continental steel','acero continental'], source:'trade-of-the-northern-frontier'},
  {id:'tools', name:['Worked metal and tools','Metal trabajado y herramientas'], aliases:['tool','hardware','ferretería'], quotes:{2:['50% above Goldwind','50 % más que en Ventoro']}, source:'trade-of-the-southern-wilds'},
  {id:'jewelry', name:['Jewelry','Joyería'], aliases:['jewellery','joyas'], source:'trade-of-the-central-heartland'},
  {id:'firearms', name:['Firearms','Armas de fuego'], aliases:['gun','guns','armas'], quotes:{0:['50% above Goldwind','50 % más que en Ventoro'],2:['Twice Goldwind, more upriver','El doble de Ventoro, más río arriba']}, source:'trade-of-the-southern-wilds'},
  {id:'aurelion-pistol', name:['Fine-work Aurelion pistol','Pistola fina de Aurelion'], aliases:['firearms','armas de fuego'], prices:[null,[20000,null],null,null], source:'luxuries-of-the-isles'},
  {id:'cannon', name:['Ship’s long gun','Cañón largo naval'], aliases:['cannon','cañones','artillery','artillería','war-iron'], prices:[null,30000,null,null], source:'trade-of-the-central-heartland', place:['Everfall','Caída Eterna']},
  {id:'obsidian', name:['Obsidian','Obsidiana'], source:'trade-of-the-central-heartland'},
  {id:'glass-pane', name:['Window glass, one pane','Vidrio de ventana, un panel'], prices:[20,10,null,null], quotes:{2:['Twice the Goldwind price','El doble del precio de Ventoro']}, source:'trade-of-the-central-heartland'},
  {id:'lamp-glass', name:['Lamp glass','Vidrio de lámpara'], quotes:{3:['Twice the Goldwind price','El doble del precio de Ventoro']}, source:'trade-of-the-icy-expanse'},
  {id:'lamp', name:['Lamps and lanterns','Lámparas y faroles'], aliases:['lamp','lantern','lámpara','farol'], source:'trade-of-the-central-heartland'},
  {id:'harbor-light', name:['Harbor-light','Luz de puerto'], aliases:['lighthouse','faro','lantern','farol'], prices:[null,20000,null,null], source:'trade-of-the-central-heartland'},
  {id:'books', name:['Book','Libro'], aliases:['books','libros'], prices:[null,[100,1000],null,null], quotes:{2:['Twice the Goldwind price','El doble del precio de Ventoro']}, source:'trade-of-the-central-heartland'},
  {id:'broadsheets', name:['Broadsheets','Hojas impresas'], source:'trade-of-the-central-heartland'},
  {id:'chart', name:['Printed chart','Carta de navegación impresa'], aliases:['maps','mapas','chart','charts'], prices:[null,500,null,null], source:'trade-of-the-central-heartland'},
  {id:'star-chart', name:['Star charts','Cartas estelares'], source:'trade-of-the-central-heartland'},
  {id:'lens', name:['Lenses','Lentes'], source:'trade-of-the-central-heartland'},
  {id:'spyglass', name:['Highspire spyglass','Catalejo de Aguja Alta'], aliases:['telescope','telescopio'], prices:[null,10000,null,null], source:'luxuries-of-the-isles'},
  {id:'clocks', name:['Clocks','Relojes'], source:'trade-of-the-northern-frontier'},
  {id:'bell', name:['Ship’s bell','Campana de barco'], aliases:['bells','campanas'], prices:[null,500,null,null], source:'trade-of-the-central-heartland'},
  {id:'music-box', name:['Music boxes','Cajas de música'], source:'trade-of-the-central-heartland'},
  {id:'ships', name:['Ships','Barcos'], aliases:['ship','vessel','vessels','barco','buque','buques'], source:'trade-of-the-central-heartland'},
  {id:'rope', name:['Rope','Cuerda'], aliases:['cordage','cabos','cuerdas'], quotes:{3:['Twice the Goldwind price','El doble del precio de Ventoro']}, source:'trade-of-the-icy-expanse'},
  {id:'seafood', name:['Fresh seafood','Mariscos frescos'], source:'trade-of-the-central-heartland'},
  {id:'krysta-raw', name:['Raw Krysta','Krysta en bruto'], quotes:{1:['Broker’s price plus the Registry’s tenth','Precio del corredor más el diezmo del Registro'],2:['Broker’s price plus the Registry’s tenth','Precio del corredor más el diezmo del Registro']}, source:'trade-of-the-southern-wilds'},
  {id:'krysta-worked', name:['Registered Krysta, a refined focus','Krysta registrada, un foco refinado'], aliases:['worked Krysta','Krysta labrada'], prices:[null,[5000,30000],null,null], quotes:{0:['Heartland price plus the Gate-Tithe','Precio del Corazón más el diezmo de la Puerta']}, source:'trade-of-the-central-heartland'},
  {id:'charms', name:['Small charms and workings','Encantos y artificios pequeños'], aliases:['charms','magic items','objetos mágicos'], prices:[null,[5000,10000],null,null], source:'trade-of-the-central-heartland'},
  {id:'stormglass', name:['Stormglass','Vidrio de tormenta'], prices:[null,[500,5000],null,null], source:'luxuries-of-the-isles', place:['Stormreach','Confín de Tormentas']}
 ];

 // This complements the four regional trade entries with the routes through
 // the Coral Courts and Ironfort’s Gate described in The Great Flows.
 const flows = {
  'northern-frontier': {
   imports:'wine wine-bottle continental-wine coffee coffee-pound brightleaf brightleaf-brick sugar citrus lemon cotton cloth linen grain glass glass-pane lamp books clocks whale-oil whale-oil-pint krysta-worked firearms steel great-auroc silver ambergris'.split(' '),
   exports:'riding-horse warhorse salt salt-fish furs furs-pelt timber mast-pine iron tartan hornwork heather-ale woad black-ale kellum wool krysta-worked whale-oil ambergris'.split(' ')
  },
  'central-heartland': {
   imports:'krysta-raw coffee coffee-pound greymoor-coffee cacao cacao-pound cotton sugar furs furs-pelt timber mast-pine ironwood whale-oil whale-oil-pint ambergris jade gold woad reef-purple riding-horse warhorse saurians iron salt salt-fish kelp-silk pearl black-pearl coral reef-stone shell deep-materials icebrand icebrand-bottle icebrand-reserve ivory'.split(' '),
   exports:'krysta-worked charms books broadsheets chart lamp harbor-light wine wine-bottle sunhold-vintage brightleaf brightleaf-brick silk incense perfume lamp-oil white-candle seafood herbs stone coal tools jewelry firearms aurelion-pistol cannon obsidian glass glass-pane lamp-glass pearl shell sapphire star-chart lens spyglass bell brass silver silverwork bronze music-box ships grain cloth medicine rope'.split(' ')
  },
  'southern-wilds': {
   imports:'tools firearms salt wine wine-bottle books cloth glass glass-pane brightleaf brightleaf-brick ice salt-fish riding-horse warhorse iron whale-oil frostcured'.split(' '),
   exports:'saurians bellowback swiftcrest saurian-meat eggs saurian-hide saurian-teeth plumes feather-cape coffee coffee-pound greymoor-coffee southleaf southleaf-twist sugar cotton cacao cacao-pound jade gold timber ironwood heartcedar cedar-chest sap medicine salve pepper citrus lemon krysta-raw grain'.split(' ')
  },
  'icy-expanse': {
   imports:'grain timber iron steel wool rope brightleaf brightleaf-brick lamp-glass glass glass-pane medicine salve kellum citrus lemon salt coffee coffee-pound'.split(' '),
   exports:'whale-oil whale-oil-pint ambergris furs furs-pelt sealskin ivory whalebone frostcured icebrand icebrand-bottle icebrand-reserve ice kraken-salvage'.split(' ')
  },
  coral: {
   imports:'bell music-box glass glass-pane silver silverwork brass bronze'.split(' '),
   exports:'pearl black-pearl coral reef-stone kelp-silk reef-purple shell deep-materials'.split(' ')
  },
  assios: {
   imports:'krysta-worked riding-horse warhorse salt-fish whale-oil ambergris'.split(' '),
   exports:'steel continental-wine books firearms great-auroc silver'.split(' ')
  }
 };
 return {goods, flows};
})();
