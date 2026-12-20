// The mock narrator: deterministic, offline, free. It reads the same bounded context a model would and returns
// the same JSON, so the whole loop (validation, engine, saves, budgets) runs without any paid API.
// Its usage report carries the token count the equivalent model prompt would have had, so playtests with
// the mock show what a live narrator would cost.
import { buildPrompt } from './prompt.mjs';
import { suggest } from '../engine.mjs';

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const VERBS = {
  activity: ['attend','watch','show','performance','asiste','espectaculo','funcion','observa'],
  buy: ['buy', 'purchase', 'pay for', 'compr', 'pagar'],
  travel: ['sail', 'travel', 'passage', 'voyage', 'ship to', 'navega', 'viaj', 'zarp', 'pasaje'],
  rest: ['rest', 'sleep', 'bed', 'inn', 'descans', 'dorm', 'cama', 'posada'],
  look: ['look', 'observe', 'around', 'survey', 'mira', 'observ', 'alrededor'],
  move: ['go to', 'walk to', 'head to', 'make my way', 've a', 'voy a', 'camina', 'dirig'],
  talk: ['talk', 'speak', 'chat', 'habl', 'convers', 'charl'],
  recruit: ['join', 'recruit', 'travel with', 'come with', 'acompa', 'unete', 'viaja conmigo'],
  wait: ['wait', 'espera'],
  dismiss: ['part ways', 'dismiss', 'separ', 'despid'],
  quest: [],
};
const RISKS = [
  [/\b(climb|jump|swim|lift|force|break|trep|salt|nad|levant|forz|romp)/, { skill: 'athletics', dc: 13, stakes: 'harm' }],
  [/\b(sneak|hide|steal|pickpocket|escond|sigil|rob|hurt)/, { skill: 'stealth', dc: 13, stakes: 'opportunity' }],
  [/\b(lie|bluff|deceive|mient|engan|enga)/, { skill: 'deception', dc: 13, stakes: 'trust' }],
  [/\b(persuade|convince|haggle|bargain|convenc|persuad|regate)/, { skill: 'persuasion', dc: 13, stakes: 'trust' }],
  [/\b(search|investigate|examine|inspect|busc|investig|examin|inspecc)/, { skill: 'investigation', dc: 13, stakes: 'time' }],
  [/\b(listen|watch|spot|notice|escuch|vigil|not[ae])/, { skill: 'awareness', dc: 10, stakes: 'none' }],
];

const T = {
  en: {
    pause: 'You take a breath and let the moment settle.',
    nothing: 'You try it. The world shrugs, and the moment passes.',
    move: s => `You make your way to ${s.replace(/^The /, 'the ')}.`,
    buy: (item, price) => `You count out ${price} and take ${item}.`,
    travel: (to, days) => `The passage takes ${days} ${days === 1 ? 'day' : 'days'} of sea and weather before you come ashore at ${to}.`,
    rest: 'You take a bed for the night and wake rested at the first bell.',
    wait: 'Time passes.',
    talk: n => `${n} talks with you a while.`,
    recruit: n => `${n} shoulders a bag and falls in beside you.`,
    dismiss: n => `You and ${n} part ways, for now.`,
    recover: 'You come to, aching and slow, but alive.',
    restore: 'Darkness, then the memory of firmer ground: you are back where your story last stood safe.',
    success: i => `You try${i ? ` to ${i}` : ''}, and it works.`,
    failure: i => `You try${i ? ` to ${i}` : ''}, and it does not go your way.`,
  },
  es: {
    pause: 'Respiras hondo y dejas que el momento se asiente.',
    nothing: 'Lo intentas. El mundo se encoge de hombros y el momento pasa.',
    move: s => `Te diriges ${s.replace(/^El /, 'al ').replace(/^(La|Los|Las) /, (m, a) => 'a ' + a.toLowerCase() + ' ').replace(/^(?!al |a )/, 'a ')}.`,
    buy: (item, price) => `Cuentas ${price} y te llevas ${item}.`,
    travel: (to, days) => `La travesía dura ${days} ${days === 1 ? 'día' : 'días'} de mar y de tiempo antes de desembarcar en ${to}.`,
    rest: 'Tomas una cama para la noche y despiertas con la primera campana, ya con fuerzas.',
    wait: 'El tiempo pasa.',
    talk: n => `${n} conversa contigo un rato.`,
    recruit: n => `${n} se echa una bolsa al hombro y camina a tu lado.`,
    dismiss: n => `Tú y ${n} se separan, por ahora.`,
    recover: 'Recobras el sentido. Todo duele y te cuesta moverte, pero sigues con vida.',
    restore: 'Oscuridad, y luego el recuerdo de un suelo más firme: vuelves al último lugar donde tu historia estuvo a salvo.',
    success: () => 'Lo intentas y te sale bien.',
    failure: () => 'Lo intentas y no sale como esperabas.',
  },
};

function usageFor(kind, ctx) {
  const p = buildPrompt(kind, ctx);
  return { provider: 'mock', model: 'mock-1', purpose: kind, inputTokens: p.estimate.inputTokens, cachedInputTokens: 0, outputTokens: Math.round(p.maxOutputTokens / 3), costMicro: 0, latencyMs: 0, estimated: true };
}

export function createMockNarrator() {
  return {
    id: 'mock-1',
    live: false,
    async interpret(ctx) {
      const text = fold(ctx.input?.inCharacter ?? ctx.action.text);
      if (!text.trim()) return { proposal: { affordance: null, intent: '', check: null }, usage: usageFor('interpret', ctx) };
      // Only explicit work acceptance, never a question about wages or an offer to help.
      if (/^(?:i accept|i take|i work|i join|i load|i unload|i negotiate|acepto|tomo|trabajo|me uno|cargo|descargo|negocio)\b/.test(text) && /\b(?:work|job|shift|labor|porter|cargo|unload|load|trabajo|jornada|estibador|peon|mercancia|carga|descarga)\b/.test(text) && !text.includes('?')) {
        const id = /negotiat|negoci|regate/.test(text)?'work:negotiate':/heavy|pesad/.test(text)?'work:heavy':/half.day|media jornada|(?:4|four|cuatro) horas?/.test(text)?'work:half-day':/two hours|(?:2|dos) horas?/.test(text)?'work:two-hours':/one hour|an hour|(?:1|una) hora/.test(text)?'work:hour':/meal|comida|30 min|media hora/.test(text)?'work:meal':/porter|dockside|estibador/.test(text)?'work:porter':'work:labor';
        const job = ctx.affordances.find(a => a.id === id);
        if (job) return { proposal: { affordance: job.id, intent: job.label, check: null }, usage: usageFor('interpret', ctx) };
      }
      let best = null, bestScore = 0;
      for (const a of ctx.affordances) {
        if (a.kind === 'work' || a.id === 'look:meal') continue; // Food searches are routed authoritatively by the engine.
        const verb = (VERBS[a.kind] || []).some(v => text.includes(v)) ? 2 : 0;
        const words = fold(a.label).split(/[^a-z0-9]+/).filter(w => w.length > 3 && !['your', 'with', 'tuya', 'para', 'days', 'dias', 'bits', 'olas'].includes(w));
        const hits = words.filter(w => text.includes(w)).length;
        const score = verb + hits;
        if (score > bestScore && (verb > 0 ? hits > 0 || ['look', 'wait', 'rest'].includes(a.kind) : hits >= 2)) { best = a; bestScore = score; }
      }
      if (best) return { proposal: { affordance: best.id, intent: best.label, check: null }, usage: usageFor('interpret', ctx) };
      const risk = RISKS.find(([re]) => re.test(text));
      const check = risk ? { ...risk[1], mode: 'normal', reason: 'uncertain action' } : null;
      return { proposal: { affordance: null, intent: String(ctx.action.text).slice(0, 120), check }, usage: usageFor('interpret', ctx) };
    },

    async narrate(ctx) {
      const t = T[ctx.language] || T.en, r = ctx.resolution, a = r.affordance;
      const npcName = id => ctx.npcs.find(n => n.id === id)?.name || '';
      const npcId = a && /^(talk|meet|recruit|dismiss):/.test(a.id) ? a.id.split(':').slice(1).join(':') : null;
      if (r.oocOnly) {
        const where = ctx.place.site?.name || ctx.place.name;
        const names = ctx.npcs.map(n => n.name).join(', ');
        const narration = ctx.language === 'es' ? `Fuera de personaje: estás en ${where}.${names ? ' Aquí están: ' + names + '.' : ''} El narrador de prueba no puede responder preguntas abiertas.` : `Out of character: you are at ${where}.${names ? ' Present: ' + names + '.' : ''} The offline mock cannot answer open-ended questions.`;
        return { proposal: { narration, speaker: null, choices: [], proposals: [], summary: '' }, usage: usageFor('narrate', ctx) };
      }
      if(r.direction){const narration=ctx.language==='es'?'Se oyen pasos que se detienen cerca. Una voz desconocida pregunta por alguien que pueda ayudar; aún puedes decidir si prestar atención.':'Footsteps pause nearby. An unfamiliar voice asks for someone who can help; you can decide whether to pay attention.';return {proposal:{narration,speaker:null,choices:[],proposals:[{type:'event',text:narration}],summary:narration.slice(0,120)},usage:usageFor('narrate',ctx)};}
      let narration = r.authored || '', speech;
      if(r.appraisalItem&&ctx.krystaAppraisal){
        const raw=ctx.krystaAppraisal.comparables[0].text;
        narration+=' '+(ctx.language==='es'?'Referencia del Atlas: '+raw+'. El precio de esta pieza depende de su tamaño, pureza y trabajo; el narrador de prueba no fija una estimación.':'Atlas reference: '+raw+'. This piece’s value depends on size, purity and craftsmanship; the offline mock does not calculate an estimate.');
      }
      if(a?.kind==='talk'&&/^(?:talk|meet):/.test(a.id)&&npcId&&(/^(?:hello|hi|hey|good morning|good afternoon|good evening|hola|buenas|buenos dias|buenas tardes|buenas noches)[!.?]*$/u.test(fold(ctx.input?.inCharacter).trim())||ctx.conversation.addressed?.greeting===true)){
        const greet=npcId==='canon:emma-lindholm'?(ctx.language==='es'?'Emma levanta la vista y sonríe. «¡Bien! Una cara nueva. ¿Qué te trae por Goldwind?»':'Emma looks up with a smile. “Well! A new face. What brings you to Goldwind?”'):
          npcId.startsWith('local:food:')?(ctx.language==='es'?'«¡Buenas! ¿Vienes con hambre o solo por conversación?»':'“Welcome! Hungry, or just here for a good chat?”'):
          npcId==='local:oswin'?(ctx.language==='es'?'«¡Hola! Perdona las cuentas. ¿Qué necesitas?»':'“Hello! Excuse the tallies. What can I do for you?”'):
          (ctx.language==='es'?'«Hola. ¿Qué te trae por aquí?»':'“Hello. What brings you here?”');
        narration=(r.authored?r.authored+' ':'')+greet;
        // The greeting is the final complete quote, and its speaker is known.
        if(ctx.npcs.some(n=>n.id===npcId))speech=[{index:[...narration.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)].length-1,npc:npcId}];
      }
      const proposals = [];
      if(a?.id.startsWith('recruit:local:contact:')&&a.npc){
        narration=ctx.language==='es'?'«Claro, voy contigo.»':'“Of course, I’ll come with you.”';
        proposals.push({type:'companion_join',npc:a.npc});speech=[{index:0,npc:a.npc}];
      }
      if((a?.id.startsWith('lodging:invite:')||a?.id.startsWith('home:invite:'))&&a.npc){
        narration=ctx.language==='es'?'«Sí, podemos conversar allí en privado.»':'“Yes, we can talk there in private.”';
        proposals.push({type:'room_guest',npc:a.npc});
        speech=[{index:0,npc:a.npc}];
      }
      if (!narration) {
        if (!a&&r.information) narration=ctx.language==='es'?'Puedes preguntar por las opciones y decidir después; aún no has aceptado ni pagado nada.':'You can ask about the options and decide afterwards; you have not agreed to or paid for anything.';
        else if (!a) narration = r.check ? (r.check.success ? t.success('') : t.failure('')) : ctx.action.text ? t.nothing : t.pause;
        else if (a.kind === 'look') narration = ctx.lore[0]?.text?.split(/(?<=[.!?])\s/)[0] || t.pause;
        else if (a.kind === 'move') narration = t.move(ctx.place.site?.name || ctx.place.name);
        else if (a.kind === 'buy') narration = t.buy(r.delta.items[0]?.name?.[ctx.language] || '', `${-r.delta.bits} ${ctx.language === 'es' ? 'Olas' : 'Bits'}`);
        else if (a.kind === 'travel') narration = t.travel(ctx.place.name, Math.round(r.delta.minutes / 1440));
        else if (a.kind === 'rest') narration = t.rest;
        else if (a.kind === 'talk') narration = t.talk(npcName(npcId));
        else if (a.kind === 'recruit') narration = t.recruit(npcName(npcId));
        else if (a.kind === 'dismiss') narration = t.dismiss(npcName(npcId));
        else if (a.kind === 'recover') narration = t.recover;
        else if (a.kind === 'restore') narration = t.restore;
        else narration = t.wait;
      }
      if (a?.kind === 'look' && ctx.lore[0]) proposals.push({ type: 'discover', ref: ctx.lore[0].ref });
      if (a?.kind === 'talk' && npcId) proposals.push({ type: 'npc_memory', npc: npcId, text: 'Talked with the player.' });
      if (r.check && !r.check.success && r.check.stakes === 'harm') proposals.push({ type: 'harm', amount: 1, condition: 'bruised' });
      const choices = suggest(ctx.affordances, 4).map(x => ({ id: x.id, label: x.label }));
      return {
        proposal: { narration, speaker: npcId && ctx.npcs.some(n => n.id === npcId) ? npcId : null, ...(speech?{speech}:{}), choices, proposals, summary: (a?.label || ctx.action.text || '').slice(0, 120) },
        usage: usageFor('narrate', ctx),
      };
    },
  };
}

