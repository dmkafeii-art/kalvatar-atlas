// A small, conservative grammar for an explicit meal bought for another person.
// Questions, quoted dialogue, quantities and conditional orders are not commitments.
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/’/g,"'").trim();
export function parseMealOrder(text) {
  if (/[?¿"“”«»]/u.test(text)) return null;
  let t=fold(text).replace(/^\s*\*+|[*! .]+$/gu,'').trim()
    .replace(/^(?:(?:dm|gm|ooc):\s*|(?:please|por favor),?\s*)/u,'').replace(/,?\s*(?:please|por favor)$/u,'').trim();
  if (/\b(?:if|unless|maybe|perhaps|tomorrow|later|not|never|si|quizas|tal vez|manana|despues|no|nunca)\b/u.test(t)) return null;
  const ration=/\s*,?\s+(?:(?:and(?: then)?|while|y(?: luego)?|mientras)\s+|,\s*)(?:(?:i\s+)?(?:eat|have|consume|will eat)|i'll eat|(?:yo\s+)?(?:como|comer|comere|me como|me comere))\s+(?:my (?:own )?(?:travel )?rations?|one of my (?:own )?(?:travel )?rations|mis (?:propias )?raciones(?: de viaje)?|una de mis (?:propias )?raciones(?: de viaje)?)$/u;
  const ownRation=ration.test(t);
  t=t.replace(ration,'').trim();
  const verb=/^(?:(?:i (?:(?:want to|would like to|will|am going to) )?|i'll |i'd like to )?(?:buy|purchase|order|get)|(?:(?:quiero|quisiera|voy a) )?(?:comprar(?:le)?|compro|le compro|pedir(?:le)?|pido|le pido|ordeno))\s+/u;
  if(!verb.test(t)) return null;
  t=t.replace(verb,'').trim();
  const meal='(?:(?:a|one|un|una) )?(?:(?:decent|good|nice|proper|hearty|buen|buena|decente) )?(?:breakfast|common-table meal|meal|desayuno|comida(?: de mesa comun)?)(?: (?:decente|bueno|buena))?';
  if(new RegExp('^'+meal+'$','u').test(t))return null;
  const prefix=new RegExp('^'+meal+' (?:for|para|a) (.+)$','u');
  const suffix=new RegExp('^(?:a |for |para )?(.+?) '+meal+'$','u');
  const recipient=(t.match(prefix)||t.match(suffix))?.[1]?.trim();
  if(!recipient||/^(?:a|an|one|un|una|the road|el camino|llevar)$/u.test(recipient)||!/^[\p{L}][\p{L} '\-]*$/u.test(recipient)||/\b(?:and|or|y|o|both|two|three|four|five|six|dos|tres|cuatro|cinco|seis|another|other|otra|otro|me|myself|us|nosotros|nosotras|mi|mismo|misma|los|las|ambos|ambas|of|de|a couple|un par)\b/u.test(recipient))return null;
  return {recipient,ownRation};
}
