// Isolated, no database, no provider keys, no network. Language-lock and local portrait regression tests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
import {clearlyWrongLanguage,createProviderNarrator,ATTEMPTS_PER_CALL} from '../server/lib/narrator/provider.mjs';
import {loadPortrait,storePortrait,portraitPrompt,validPortrait} from '../ui/portrait.mjs';
let n=0;function ok(value,message){assert.ok(value,message);n++}
const en={narration:'You approach the door of the tavern, and the woman inside smiles at you. The sails sway in the wind above the harbor.'};
const es={narration:'Te acercas a la puerta de la taberna y la mujer que está dentro te mira con una sonrisa. El viento mueve las velas del puerto.'};
ok(clearlyWrongLanguage(es,'en'),'Spanish drift detected');
ok(clearlyWrongLanguage(en,'es'),'English drift detected');
ok(!clearlyWrongLanguage(en,'en')&&!clearlyWrongLanguage(es,'es'),'matching language accepted');
ok(!clearlyWrongLanguage({narration:'Goldwind. Emma Lindholm. Hola.'},'en'),'short proper names not classified');
ok(clearlyWrongLanguage({narration:en.narration+'\n\n'+es.narration},'en'),'wrong-language paragraph detected');
const base={language:'en',npcs:[],strangers:[],lore:[],affordances:[],recent:[],action:{type:'free',text:'Hola. ¿Cómo estás?'},conversation:{},inventory:[],quests:[]};
for(const language of ['en','es'])for(const kind of ['interpret','narrate']){const p=buildPrompt(kind,{...base,language});ok(p.system.includes('OUTPUT LANGUAGE LOCK: '+(language==='en'?'English (en)':'Spanish (es)'))&&p.system.length<=BUDGET[kind].system,'locked language in budget');ok(JSON.parse(p.turn).state.language===language,'language in turn')}
let calls=0;const mocked=createProviderNarrator({format:'openai',model:'fixture',apiKey:'fixture',pricing:{inputPerMTok:0,outputPerMTok:0},fetchImpl:async(_,request)=>{calls++;const p=JSON.parse(request.body);if(calls===2)ok(p.messages[2].content.includes('Wrong language'),'repair instructs language');return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(calls===1?es:en)}}],usage:{prompt_tokens:10,completion_tokens:10}}))}});
const reply=await mocked.narrate(base);ok(reply.proposal.narration===en.narration&&calls===ATTEMPTS_PER_CALL,'one bounded repair');
const bad=createProviderNarrator({format:'openai',model:'fixture',apiKey:'fixture',pricing:{inputPerMTok:0,outputPerMTok:0},fetchImpl:async()=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(es)}}],usage:{}}))});
await assert.rejects(()=>bad.narrate(base),e=>e.code==='narrator_language'&&e.usages.length===ATTEMPTS_PER_CALL);n++;
const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const id='s_'+'1'.repeat(32),other='s_'+'2'.repeat(32),image='data:image/jpeg;base64,abcd';
ok(validPortrait(image)&&!validPortrait('data:image/svg+xml;base64,abcd'),'only encoded JPEG accepted');
ok(storePortrait(id,image,storage)&&loadPortrait(id,storage)===image,'portrait persists locally');
ok(loadPortrait(other,storage)===null,'different save isolated');
ok(!storePortrait(id,'https://example.com/image.jpg',storage),'remote URL rejected');
ok(storePortrait(id,null,storage)&&loadPortrait(id,storage)===null,'portrait removed');
const prompt=portraitPrompt({name:'Ari',ancestry:'Human',appearance:'Dark hair',bio:'PRIVATE BIO',goal:'PRIVATE GOAL'},'Hunter','en');
ok(prompt.includes('Ari')&&prompt.includes('Dark hair')&&prompt.includes('Hunter')&&!prompt.includes('PRIVATE'),'prompt uses only selected appearance data');
const html=readFileSync(new URL('../ui/alpha.html',import.meta.url),'utf8');
ok(html.indexOf('id="freeForm"')<html.indexOf('id="suggestedActions"')&&html.indexOf('id="freeForm"')<html.indexOf('id="localLife"'),'composer precedes optional panels');
ok(/<details id="localLife" class="local-life" hidden>/.test(html),'local life collapsed by default');
ok(html.includes('id="soloMusicAudio" controls preload="none"')&&html.includes('id="gamePortraitFile"')&&html.includes('id="createPortraitFile"'),'in-game audio and both portrait interfaces');
console.log(n+' feedback regression assertions passed');
