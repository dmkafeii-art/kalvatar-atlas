// Presentation-only regression checks against the actual hosted UI functions.
import { readFileSync } from 'node:fs';
import { makeCounter } from './server-helpers.mjs';
const counter=makeCounter(),ok=counter.assert;
const source=readFileSync(new URL('../ui/alpha.mjs',import.meta.url),'utf8');
const story=source.slice(source.indexOf('function storyParts'),source.indexOf('function renderGame'));
const meter=source.slice(source.indexOf('const usd='),source.indexOf('async function loadAdmin'));
class Node {
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.attrs={}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attrs[k]=v}
 querySelector(tag){return this.children.find(n=>n.tag===tag)}
}
const nodes={};const get=id=>nodes[id]??=new Node('div');
const session={quotas:{dailyMicro:2000000,spentTodayMicro:181000,monthlyMicro:10000000,spentMonthMicro:181000,globalRemainingMicro:791000,dailyTurns:150,turnsToday:31,dayResetsAt:'2026-12-16T00:00:00Z'}};
const el=(tag,v,cls)=>Object.assign(new Node(tag,v??''),{className:cls});
const tr=(es,en)=>en;
const set=(id,value)=>get(id).textContent=value;
const list=(id,rows)=>get(id).replaceChildren(...rows);
const actions=[];
const make=new Function('document','$','el','tr','session','screen','lang','set','textList','btn','adminWrite','confirm',story+meter+'\nreturn {storyParts,renderStory,remainingQuota,renderBudget,drawAdmin};');
const ui=make({createTextNode:v=>new Node('text',v)},get,el,tr,session,'game','en',set,list,(label,fn,disabled)=>Object.assign(new Node('button',label),{onclick:fn,disabled}),v=>actions.push(v),()=>true);
const text='Emma smiles. “Welcome to the Lodge.” Andy looks up. «¿Un contrato?» Then she says, "Of course."';
const parts=ui.storyParts(text);
ok(parts.map(x=>x.text).join('')===text,'story text and ordering preserved');
ok(parts.filter(x=>x.kind==='dialogue').length===3,'three quote forms');
ok(ui.storyParts(text,true).length===1,'pure OOC bypass');
ok(ui.storyParts('A sign says "Lodge".').length===1,'single quoted label remains plain');
ok(ui.storyParts('He starts, "Hello there.').length===1,'unclosed quote plain');
ok(ui.storyParts('Plain narration only.').length===1,'plain narration');
ui.renderStory(text,false);
ok(get('story').children.filter(x=>x.tag==='blockquote').length===3,'semantic quote blocks');
{const loose='Ella mira. «Un ancla», comenta Didi. «Mejor todavía».\n\nPor ahora, nada.';ui.renderStory(loose,false);const kids=get('story').children,flat=n=>n.tag==='text'?String(n.textContent??n.text??''):'';ok(!kids.some(k=>/^\s*[,.;:]/.test(flat(k)))&&ui.storyParts(loose).map(x=>x.text).join('')===loose,'no comma or period opens a line under a card, and the stored text is whole');}
ui.renderStory(text,true);ok(get('story').children.length===1&&get('story').children[0].tag==='text','OOC remains text');
ui.renderStory('“<img src=x onerror=alert(1)>”',false);
ok(get('story').children[0].children[0].tag==='span'&&get('story').children[0].children[0].className==='dialogue-text'&&get('story').children[0].children[0].textContent==='“<img src=x onerror=alert(1)>”','markup remains inert text');
const emma={id:'canon:emma-lindholm',name:{en:'Emma Lindholm',es:'Emma Lindholm'}},andy={id:'canon:andy-lodge-clerk',name:{en:'Andy',es:'Andy'}};
ui.renderStory('Emma smiles. “Hello there.” Andy waves. «¿Sí?»',false,{speech:[{index:0,...emma},{index:1,...andy}]});
let blocks=get('story').children.filter(x=>x.tag==='blockquote');
ok(blocks.length===2&&blocks[0].className.includes('dialogue-teal')&&blocks[1].className.includes('dialogue-amber'),'distinct explicit speaker colors');
ok(blocks[0].children[0].textContent==='Emma Lindholm'&&blocks[1].children[0].textContent==='Andy','known name per quote');
ok(blocks[0].attrs['data-speaker-id']===emma.id&&blocks[1].attrs['data-speaker-id']===andy.id,'persistent id per dialogue card');
const sentence='Emma smiles. “Hello there.” Andy waves. «¿Sí?»';
ok(get('story').children.map(n=>n.tag==='blockquote'?n.children.at(-1).textContent:n.textContent).join('')===sentence,'labels do not change or reorder narration and quoted text');
ui.renderStory('Andy answers. “Of course.” Emma grins. «¡Hola!» Andy laughs. “Again!”',false,{speech:[{index:0,...andy},{index:1,...emma},{index:2,...andy}]});
blocks=get('story').children.filter(x=>x.tag==='blockquote');
ok(blocks.map(b=>b.className).join('|')==='npc-dialogue dialogue-amber|npc-dialogue dialogue-teal|npc-dialogue dialogue-amber','alternating/repeated speakers retain their identity regardless of quote order or language');
ui.renderStory('A sign reads "Lodge". Andy says, "Yes".',false,{speech:[{index:1,...andy}]});
blocks=get('story').children.filter(x=>x.tag==='blockquote');
ok(blocks.length===1&&blocks[0].className.includes('dialogue-amber'),'short attributed dialogue and skipped label maintain quote indexes');
ui.renderStory('“Hello there.” “Good morning.”',false,{speaker:emma});
ok(get('story').children.every(x=>x.tag!=='blockquote'||x.className.includes('dialogue-neutral')),'ambiguous historical multi-speaker turn stays neutral');
ui.renderStory('“Hello there.”',false,{speaker:emma});
ok(get('story').children[0].className.includes('dialogue-teal'),'single historical primary speaker uses stable accent');
ui.renderStory('“Hello there.”',false,{speaker:emma,speech:[]});
ok(get('story').children[0].className.includes('dialogue-neutral')&&!get('story').children[0].attrs['data-speaker-id']&&get('story').children[0].children.length===1,'explicitly unattributed dialogue has no invented name or color');
ui.renderStory('“Hello there.”',true,{speech:[{index:0,...emma}]});
ok(get('story').children.every(x=>x.tag==='text'),'OOC never styled as dialogue');
const other={id:'local:someone',name:'A known stranger'};
ui.renderStory('“Welcome.”',false,{speech:[{index:0,...other}]});const color=get('story').children[0].className;
ui.renderStory('“Goodbye.”',false,{speech:[{index:0,...other}]});ok(get('story').children[0].className===color,'procedural speaker has stable signature');
ui.renderStory('«Adiós.»',false,{speech:[{index:0,id:other.id,name:'Un desconocido'}]});ok(get('story').children[0].className===color,'identity not display name or language sets color');
for(const [cap,spent,held,pct,tone] of [[2000000,181000,0,'90%','healthy'],[10000000,181000,0,'98%','healthy'],[150,31,0,'79%','healthy'],[100,40,0,'60%','caution'],[100,70,0,'30%','caution'],[100,71,0,'29%','low'],[100,99.9,0,'<1%','low'],[100,90,15,'0%','low'],[0,0,0,'0%','low']]){
 const q=ui.remainingQuota(cap,spent,held);ok(q.pct===pct&&q.tone===tone,'remaining percentage and state');
}
ui.renderBudget();const meterNode=get('budgetMeter');
ok(meterNode.children[0].children[1].textContent.includes('0.791'),'effective global balance');
ok(meterNode.children[1].children.length===2&&meterNode.children[1].children.map(x=>x.children[0].children[0].textContent).join('|')==='Today|Month','only two money bars even with legacy daily-turn fields');
ok(meterNode.children[2].open===false,'details initially collapsed');
meterNode.children[2].open=true;ui.renderBudget();ok(meterNode.children[2].open===true,'details state survives refresh');
ok(meterNode.children[2].children.some(x=>x.textContent.includes('Monthly reset')),'monthly reset');
const player={email:'tester@example.test',owner:false,registered:true,dailyMicro:500000,monthlyMicro:3000000,spentTodayMicro:400000,spentMonthMicro:450000,heldTodayMicro:10000,heldMonthMicro:10000};
ui.drawAdmin({global:{capMicro:1000000,spentMicro:200000,heldMicro:10000},players:[player,{...player,email:'owner@example.test',owner:true}],games:[{email:player.email,saveId:'test-save',costMicro:10000,turns:3}]});
ok(get('adminSummary').children[0].children[1].children[0].children[1].textContent==='79%','global remaining progress');
const card=get('adminPlayers').children[0];
ok(card.children[1].children[0].className.includes('low'),'player low quota color');
const edit=card.children[2];ok(edit.tag==='details','limits in collapsible editor');
const form=edit.children[2];form.children[0].children[0].value='0.75';form.onsubmit({preventDefault(){}});
ok(actions.at(-1).dailyMicro===750000&&actions.at(-1).email===player.email,'individual cap form retains microdollar conversion');
ok(get('adminPlayers').children[1].children[3].disabled===true,'owner revoke remains disabled');
ok(get('adminGames').children[0].children[1].tag==='details','save identifier tucked away');
console.log(counter.count+' polished UI assertions passed');
