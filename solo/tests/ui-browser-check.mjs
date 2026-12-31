// Dependency-free Chromium CDP smoke test against the local solo Worker.
// No real credentials, external calls or paid narrator. The worker must be running.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtempSync,existsSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const base=process.env.SOLO_TEST_ORIGIN||'http://127.0.0.1:8788';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const profile=mkdtempSync(join(tmpdir(),'solo-ui-'));
let chrome,ws,seq=0,assertions=0;
const outstanding=new Map(),errors=[];
function check(x,msg){assert.ok(x,msg);assertions++}
async function until(fn,msg,ms=25000){const end=Date.now()+ms;do{try{const r=await fn();if(r)return r}catch{}await delay(150)}while(Date.now()<end);throw Error('Timeout: '+msg)}
async function rpc(method,params={}){const id=++seq;return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{outstanding.delete(id);reject(Error('CDP timeout: '+method))},15000);outstanding.set(id,{resolve:v=>{clearTimeout(timeout);resolve(v)},reject:e=>{clearTimeout(timeout);reject(e)}});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression){const r=await rpc('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
// Actual text PDF (no network, no fixture file or external dependency).
function sheetFixture(lines){
 const stream='BT /F1 12 Tf 15 TL 50 740 Td '+lines.map((line,i)=>(i?'T* ':'')+'('+line+') Tj').join(' ')+' ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return pdf;
}
async function uploadSheet(mode,lines){
 const pdf=sheetFixture(lines);
 await ev(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(pdf)}],'fixture.pdf',{type:'application/pdf'}));const input=document.getElementById('${mode}SheetFile');input.files=dt.files;input.dispatchEvent(new Event('change'));return true})()`);
 await waitVisible(mode+'SheetResult');
}
async function click(sel){await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b||b.disabled)throw Error('Missing/disabled '+${JSON.stringify(sel)});b.click();return true})()`)}
async function waitVisible(id){await until(()=>ev(`!!document.getElementById('${id}')&&!document.getElementById('${id}').hidden`),id)}
async function waitIdle(){await until(()=>ev("!document.querySelector('#home').disabled && document.querySelector('#pending').hidden"),'turn committed')}
async function action(id,holdRoll=false){const selector='[data-action-id="'+id+'"]:not(:disabled)';await until(()=>ev('!!document.querySelector('+JSON.stringify(selector)+')'),id);await click(selector);check(await ev(`document.querySelector(${JSON.stringify(selector)}).getAttribute('aria-pressed')==='true'`),'first tap selects '+id);await click(selector);await waitIdle();check(await ev("document.querySelector('#error').hidden"),'turn error '+id);if(!holdRoll&&await ev("!document.querySelector('#rollPanel').hidden")){await click('#rollButton');await waitIdle();check(await ev("document.querySelector('#error').hidden && !document.querySelector('#check').hidden"),'roll completed '+id)}}
try{
 const exe=process.env.CHROME_BIN||execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim();
 chrome=spawn(exe,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 const portFile=join(profile,'DevToolsActivePort');await until(()=>existsSync(portFile),'chrome port');
 const port=readFileSync(portFile,'utf8').split('\n')[0];
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&outstanding.has(m.id)){const p=outstanding.get(m.id);outstanding.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)});
 await rpc('Runtime.enable');await rpc('Page.enable');await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});await rpc('Page.navigate',{url:base+'/'});
 await waitVisible('library');check(await ev("document.querySelector('#notice').textContent.includes('Mock')||document.querySelector('#notice').textContent.includes('simulado')"),'mock only');
 if(await ev("document.documentElement.lang==='es'"))await click('#lang');
 await click('#adminOpen');await waitVisible('admin');
 // Limits off and on from the panel, no release: no percentage anywhere while they are off.
 await ev("window.confirm=()=>true");
 await until(()=>ev("!!document.querySelector('#budgetMode')"),'budget switch');check(await ev("document.querySelector('#budgetMode').textContent==='Remove all limits' && !!document.querySelector('#adminSummary progress')"),'limited mode keeps its bar');
 await click('#budgetMode');await until(()=>ev("document.querySelector('#budgetMode').textContent==='Turn limits on'"),'unlimited mode');
 check(await ev("document.querySelector('#adminSummary strong').textContent==='Unlimited' && !document.querySelector('#admin progress') && !document.querySelector('#budgetMeter progress') && document.querySelector('#budgetMeter').textContent.includes('Unlimited') && !/NaN|undefined|null/.test(document.querySelector('#adminSummary').textContent+document.querySelector('#adminPlayers').textContent)"),'unlimited shows amounts and no percentage');
 for(const width of [390,1280]){await rpc('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:800,deviceScaleFactor:1,mobile:width===390});check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'budget panel fits '+width);if(process.env.SHOT_DIR){const {writeFileSync}=await import('node:fs');await ev("document.querySelectorAll('.usage-details').forEach(d=>d.open=true);scrollTo(0,0)");writeFileSync(process.env.SHOT_DIR+'/admin-'+width+'.png',Buffer.from((await rpc('Page.captureScreenshot',{format:'png'})).data,'base64'))}}
 await click('#budgetMode');await until(()=>ev("document.querySelector('#budgetMode').textContent==='Remove all limits'"),'limits back on');
 // The owner's check of both models: each answer in its own words, as text, inside the screen.
 await ev("(()=>{const real=window.fetch.bind(window);window.fetch=(u,i)=>i?.method==='POST'&&String(i.body).includes('provider_check')?(window.fetch=real,Promise.resolve(new Response(JSON.stringify({at:1,checks:[{model:'sol',ok:true,latencyMs:640,costMicro:90,organization:'kalvatar'},{model:'astra',ok:false,code:'narrator_provider_limit',provider:{status:429,code:'project_spend_limit_exceeded',type:'insufficient_quota',message:'<b>limit</b> reached',requestId:'req_abc',model:'astra'}}]}),{status:200,headers:{'Content-Type':'application/json'}}))):real(u,i)})()");
 await click('#providerCheckGo');await until(()=>ev("document.querySelectorAll('#providerCheck .usage-row').length===2"),'both models checked');
 check(await ev("(()=>{const t=document.querySelector('#providerCheck').textContent;return /sol · Answers/.test(t)&&/astra · Refused/.test(t)&&t.includes('project_spend_limit_exceeded')&&t.includes('<b>limit</b>')&&document.documentElement.scrollWidth<=innerWidth})()"),'the original refusal is shown as text and fits');
 if(process.env.SHOT){const {writeFileSync}=await import('node:fs');await ev("document.querySelector('#providerCheckGo').scrollIntoView({block:'center'})");writeFileSync(process.env.SHOT,Buffer.from((await rpc('Page.captureScreenshot',{format:'png'})).data,'base64'))}
 await click('#dmLab summary');await click('[data-lab-scenario=privacy]');await click('[data-lab-run=mock]');
 await until(()=>ev("!!document.querySelector('#labBody .lab-narration')"),'offline lab result');
 check(await ev("document.querySelector('#labBody').textContent.includes('Intimacy') && document.querySelector('#labBody').textContent.includes('not an AI response')"),'lab fixture and mock clearly labelled');
 check(await ev("!!document.querySelector('#reportReview #reportBody select')"),'owner sees the report list');
 await click('[data-lab-scenario=continuity]');await click('[data-lab-run=mock]');
 await until(()=>ev("!!document.querySelector('#labBody .lab-narration')&&/Continuity: /.test(document.querySelector('#labBody').textContent)"),'continuity lab result');
 check(await ev("document.querySelector('#labBody').textContent.includes('Continuity: ✓')"),'offline continuity scene passes the narration review');
 await rpc('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'DM lab fits mobile viewport');
 await click('#lang');await until(()=>ev("document.querySelector('#labHeading').textContent==='Laboratorio del DM'"),'Spanish lab');await click('#lang');await until(()=>ev("document.querySelector('#labHeading').textContent==='DM Testing Lab'"),'English lab');
 await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});await click('#home');await waitVisible('library');await click('#newGame');await waitVisible('creation');
 check(await ev("!document.querySelector('#originsQuiz').hidden && document.querySelector('#createForm').hidden && !!document.querySelector('#originsQuiz [data-option=humans]')"),'origins starts with playable race');
 await rpc('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 check(await ev("document.querySelectorAll('#originsQuiz .ko-choice:not([hidden])').length===6 && document.documentElement.scrollWidth<=innerWidth+1 && getComputedStyle(document.querySelector('.ko-dock')).position==='sticky' && document.querySelector('.ko-primary').disabled"),'compact mobile catalog and persistent disabled continue');
 await click('#originsQuiz .ko-pager button:last-child');
 check(await ev("document.querySelector('.ko-results').textContent.startsWith('7–') && document.querySelectorAll('#originsQuiz .ko-choice:not([hidden])').length===6"),'catalog next page');
 await ev("(()=>{const field=document.querySelector('#originsQuiz .ko-search');field.value='humans';field.dispatchEvent(new Event('input'));return true})()");
 check(await ev("document.querySelector('#originsQuiz [data-option=humans]').hidden===false && document.querySelectorAll('#originsQuiz .ko-choice:not([hidden])').length<6"),'search narrows results');
 await ev("(()=>{const field=document.querySelector('#originsQuiz .ko-search');field.value='zzzz-no-match';field.dispatchEvent(new Event('input'));return true})()");
 check(await ev("!document.querySelector('.ko-empty').hidden && document.querySelector('.ko-primary').disabled"),'empty search state');
 await ev("(()=>{const field=document.querySelector('#originsQuiz .ko-search');field.value='';field.dispatchEvent(new Event('input'));return true})()");
 await click('#originsQuiz [data-option=humans]');
 check(await ev("document.querySelector('.ko-selection').textContent.includes('Human') && !document.querySelector('.ko-primary').disabled && document.querySelector('.ko-progress').getAttribute('aria-valuenow')==='1'"),'selected race stays visible in action dock');
 await click('#lang');
 check(await ev("document.querySelector('#originsQuiz .ko-title').textContent.includes('pueblo') && document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector('[data-option=humans]').getAttribute('aria-pressed')==='true'"),'Spanish mobile preserves selection');
 await click('#lang');
 await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 for(const answer of ['humans','goldwind','trade','orphanage','orphanage','quick','artisan','journey','hunter','home']){
  await click('#originsQuiz [data-option='+answer+']');await click('#originsQuiz .ko-primary');
 }
 check(await ev("document.querySelector('.ko-bio').textContent.includes('Goldwind') && document.querySelectorAll('.ko-stat').length===6 && document.querySelectorAll('.ko-chips span').length===4"),'ten choices yield character preview');
 await rpc('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector('.ko-hero .ko-name') && document.querySelectorAll('.ko-stat-bar').length===6"),'mobile final dossier');
 await click('.ko-history summary');await click('.ko-history .ko-answer:first-child');
 check(await ev("document.querySelector('.ko-title').textContent.includes('roots')"),'edit any response from final sheet');
 await click('#originsQuiz [data-option=elves]');await click('#originsQuiz .ko-primary');
 check(await ev("document.querySelector('.ko-bio').textContent.includes('Elves') && document.querySelector('.ko-bio').textContent.includes('Goldwind')"),'single edited answer returns directly to review without losing answers');
 await click('.ko-history summary');await click('.ko-history .ko-answer:first-child');await click('#originsQuiz [data-option=humans]');await click('#originsQuiz .ko-primary');
 await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 await click('#originsQuiz .ko-primary');
 check(await ev("!document.querySelector('#createForm').hidden && document.querySelector('#people').value==='humans' && document.querySelector('#background').value==='orphan' && document.querySelector('#bio').value.includes('Goldwind') && document.querySelectorAll('#createSkills input:checked').length===2 && !document.querySelector('#create').disabled"),'quiz applies valid editable RPG sheet');
 check(await ev("!document.querySelector('#originsKeepWrap').hidden && document.querySelector('#originsKeep').checked"),'review can retain or remove structured origins');
 await ev("document.querySelector('#name').value='Origins Smoke';true");
 await click('#create');await waitVisible('game');await waitIdle();
 check(await ev("!document.querySelector('#livingOriginsPanel').hidden && document.querySelector('#livingOriginsBody').textContent.includes('An orphanage')"),'saved profile appears in game');
 await click('#livingOriginsPanel summary');
 await ev("(()=>{const b=[...document.querySelectorAll('#livingOriginsBody button')].find(x=>x.textContent==='Someone from your childhood');b.click();return true})()");
 check(await ev("!document.querySelector('#contactForm').hidden && document.querySelector('#contactName').value==='' && document.querySelector('#contactKind').value==='friend' && document.querySelector('#contactNotes').value.includes('childhood')"),'origin connection is a draft, not an invented person');
 await click('#cancelContact');
 await click('#home');await waitVisible('library');await click('#newGame');await waitVisible('creation');
 await click('#originsQuiz .ko-manual');
 check(await ev("document.querySelector('#originsKeepWrap').hidden"),'manual character has no inherited quiz profile');
 await uploadSheet('create',['Character Name: UI Smoke','Backstory: An apprentice sailor','Equipment: Old silver dagger']);
 check(await ev("document.querySelector('#name').value==='' && !!document.querySelector('#createSheetResult input[value=name]')"),'local PDF extracts draft without changing character');
 await click('#createSheetResult button.primary');
 check(await ev("document.querySelector('#name').value==='UI Smoke' && document.querySelector('#bio').value==='An apprentice sailor' && document.querySelector('#createSheetReference').value.includes('Old silver dagger')"),'reviewed PDF fields applied');
 await ev("document.querySelector('#name').value='UI Smoke';const p=document.querySelector('#people');p.value='humans';p.dispatchEvent(new Event('change'));true");
 await ev("for(const skill of ['persuasion','deception']){const n=document.querySelector('#createSkills input[value='+skill+']');n.click()}true");
 check(await ev("document.querySelectorAll('#createSkills input:checked').length===2 && document.querySelector('#createSkills input[value=insight]').disabled"),'training picker capped at four total');
 check(await ev("document.querySelector('#createPortraitPanel').open"),'portrait explicitly offered at creation');
 await click('#createPortraitPrompt');check(await ev("document.querySelector('#createPortraitText').value.includes('UI Smoke')"),'portrait prompt uses character');
 await ev("(async()=>{const canvas=document.createElement('canvas');canvas.width=80;canvas.height=100;const ctx=canvas.getContext('2d');ctx.fillStyle='#335566';ctx.fillRect(0,0,80,100);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));const dt=new DataTransfer();dt.items.add(new File([blob],'fixture.png',{type:'image/png'}));const input=document.querySelector('#createPortraitFile');input.files=dt.files;input.dispatchEvent(new Event('change'));return true})()");
 await until(()=>ev("!document.querySelector('#createPortraitPreview').hidden"),'creation portrait processed');
 await click('#create');await waitVisible('game');await waitIdle();
 check(await ev("document.querySelectorAll('#budgetMeter .quota-progress').length===2 && !document.querySelector('#budgetMeter').innerText.includes('Turns')"),'only daily and monthly money bars, no turn limit');
 check(await ev("!document.querySelector('#gamePortraitPreview').hidden && document.querySelector('#gamePortraitPreview').src.startsWith('data:image/jpeg;')"),'portrait carried into the save');
 check(await ev("document.querySelector('#dmResponse #story') && document.querySelector('#dmResponse #speakerCard') && document.querySelector('#dmResponse #aftermath') && document.querySelector('#dmResponseLabel').textContent==='DM' && !document.querySelector('#dmResponse').contains(document.querySelector('#freeForm'))"),'unified DM response card with separate composer');
 check(await ev("!!(document.querySelector('#freeForm').compareDocumentPosition(document.querySelector('#localLife')) & Node.DOCUMENT_POSITION_FOLLOWING) && !document.querySelector('#localLife').open"),'composer before collapsed local life');
 // The live play workspace must be usable at phone size, not merely present in the DOM.
 await rpc('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await until(()=>ev("getComputedStyle(document.querySelector('#gameNav')).position==='fixed' && getComputedStyle(document.querySelector('#freeForm')).position==='fixed' && document.querySelector('#freeForm').getBoundingClientRect().bottom<=document.querySelector('#gameNav').getBoundingClientRect().top+1"),'mobile navigation and composer do not overlap');
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector('#gameNav').getBoundingClientRect().bottom<=innerHeight+1 && document.querySelector('#freeForm').getBoundingClientRect().top>0"),'mobile roleplay navigation and writing controls fit viewport');
 await ev("(()=>{const t=document.querySelector('#freeText');t.value='Unsaved roleplay draft';t.dispatchEvent(new Event('input'));return true})()");
 const beforeBrowseStory=await ev("document.querySelector('#story').textContent"),beforeBrowsePurse=await ev("document.querySelector('#bits').textContent");
 await click('#gameActionsNav');check(await ev("document.querySelector('#gameStoryPane').hidden && !document.querySelector('#gameActionsPane').hidden && document.querySelector('#gameActionsNav').getAttribute('aria-selected')==='true'"),'actions tab reveals one workspace');
 await ev("(()=>{const t=document.querySelector('#actionSearch');t.value='move:';t.dispatchEvent(new Event('input'));return true})()");
 check(await ev("!!document.querySelector('#actionGroups .action-family[open] .action-subgroup[open] [data-action-id=\"move:sentinel-docks\"]')"),'action search opens matching nested menus');
 await click('#actionGroups [data-action-id="move:sentinel-docks"]');
 check(await ev("!document.querySelector('#actionsSelection').hidden && !document.querySelector('#actionsConfirm').disabled"),'selection presents explicit confirmation');
 await click('#actionsCancel');check(await ev("document.querySelector('#actionsSelection').hidden && document.querySelector('#actionGroups [data-action-id=\"move:sentinel-docks\"]').getAttribute('aria-pressed')==='false'"),'cancel clears uncommitted selection');
 await click('#clearActionSearch');
 await click('#gameCharacterNav');check(await ev("!document.querySelector('#gameCharacterPane').hidden && document.querySelector('#inventoryPanel').open"),'character tab reveals sheet and pack');
 await ev("(()=>{const t=document.querySelector('#inventorySearch');t.value='dagger';t.dispatchEvent(new Event('input'));return true})()");
 check(await ev("Array.from(document.querySelectorAll('#inventory>.line')).some(n=>!n.hidden&&n.textContent.includes('Plain dagger')) && Array.from(document.querySelectorAll('#inventory>.line')).some(n=>n.hidden)"),'pack search filters inventory locally');
 await ev("(()=>{const t=document.querySelector('#inventorySearch');t.value='';t.dispatchEvent(new Event('input'));return true})()");
 await click('#gameWorldNav');check(await ev("!document.querySelector('#gameWorldPane').hidden && document.querySelector('#localLife').open"),'world tab presents local life');
 await click('#gameJournalNav');check(await ev("!document.querySelector('#gameJournalPane').hidden && document.querySelector('#journalPanel').open"),'journal tab opens campaign journal');
 await click('#gameStoryNav');check(await ev("document.querySelector('#freeText').value==='Unsaved roleplay draft' && document.querySelector('#replyCounter').textContent===document.querySelector('#freeText').value.length+'/500'"),'draft and counter survive navigation');
 check(await ev("document.querySelector('#story').textContent")===beforeBrowseStory && await ev("document.querySelector('#bits').textContent")===beforeBrowsePurse,'navigation, search and cancelled selection change neither story nor money');
 await ev("(()=>{const t=document.querySelector('#freeText');t.value='';t.dispatchEvent(new Event('input'));return true})()");
 await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1 && getComputedStyle(document.querySelector('#gameNav')).position==='sticky' && getComputedStyle(document.querySelector('#freeForm')).position!=='fixed'"),'desktop reading workspace fits viewport');
 check(await ev("document.querySelector('#soloMusicTrack').options.length===4 && document.querySelector('#soloMusicAudio').paused"),'four original tracks without autoplay');
 await click('#musicShortcut');check(await ev("document.querySelector('#soloMusic').open"),'music inside game');
 await click('#musicShortcut');
 await click('#lang');await until(()=>ev("document.documentElement.lang==='es' && !document.querySelector('#lang').disabled"),'save language switches to Spanish');
 check(await ev("document.querySelector('#languageStatus').textContent.includes('Idioma guardado') && document.querySelector('#freeText').placeholder.includes('Qué')"),'localized UI and status');
 check(await ev("document.querySelectorAll('#budgetMeter .quota-progress').length===2 && !document.querySelector('#budgetMeter').innerText.includes('Turnos')"),'Spanish money bars without daily turn limit');
 await click('#lang');await until(()=>ev("document.documentElement.lang==='en' && !document.querySelector('#lang').disabled"),'save language switches back');

 check(await ev("document.querySelector('#hero').textContent==='UI Smoke'"),'character rendered');
 await click('#preferencesShortcut');
 await until(()=>ev("!!document.querySelector('#gamePreferences-narrator')"),'Session Zero controls');
 await ev("(()=>{const n=document.querySelector('#gamePreferences-narrator');n.value='witty';n.dispatchEvent(new Event('change'));return true})()");
 await click('#savePreferences');await waitIdle();
 check(await ev("document.querySelector('#preferencesStatus').textContent.includes('Preferences saved')"),'preferences update without turn');
 check(await ev("document.querySelector('#gamePreferences-narrator').value==='witty'"),'narrator style visible');

 check(await ev("document.querySelector('#inventoryPanel').open && document.querySelector('#inventory').textContent.includes('Plain dagger')"),'starting inventory visible');
 check(await ev("!!document.querySelector('#inventoryShortcut') && !document.querySelector('#pronouns')"),'inventory shortcut and revised identity form');
 check(await ev("document.querySelector('#bits').textContent==='6 Tides'"),'starting purse uses Atlas denominations');
 await ev("(()=>{const n=document.querySelector('#purseUnit');n.value='1';n.dispatchEvent(new Event('change'));return true})()");
 check(await ev("document.querySelector('#bits').textContent==='60 Bits'"),'purse can show exact Bits without changing money');
 await click('#lang');await until(()=>ev("document.documentElement.lang==='es' && !document.querySelector('#lang').disabled"),'purse language Spanish');
 check(await ev("document.querySelector('#bits').textContent==='60 Olas'"),'localized denomination');
 await click('#lang');await until(()=>ev("document.documentElement.lang==='en' && !document.querySelector('#lang').disabled"),'purse language English');
 await ev("(()=>{const n=document.querySelector('#purseUnit');n.value='100';n.dispatchEvent(new Event('change'));return true})()");
 check(await ev("document.querySelector('#bits').textContent==='6 Tides'"),'purse returns to higher denominations');
 check(await ev("!!document.querySelector('#bankPanel')&&!!document.querySelector('#bankTransferForm')&&!!document.querySelector('#coinExchangeForm')&&!!document.querySelector('#investmentAccount')&&!!document.querySelector('#investmentBody')"),'banking and exact coin exchange controls are rendered');
 check(await ev("!document.querySelector('#checkpointCard').hidden && document.querySelector('#checkpointText').textContent.includes('Adventure begins')"),'initial checkpoint visible');
 check(await ev("document.querySelector('#deathModeLabel').textContent.length>0"),'death preference visible');
 check(await ev("document.querySelector('#lifeNotice').hidden && !document.querySelector('#freeForm').hidden"),'active adventure controls');
 // Advanced mode is explicit on an existing save, including the real persisted health.
 const baseHP=await ev("document.querySelector('#hpBar').max"),purseBeforeAdvanced=await ev("document.querySelector('#bits').textContent"),inventoryBeforeAdvanced=await ev("document.querySelector('#inventory').textContent");
 await ev("(()=>{const d=document.querySelector('#characterDetailTitle').parentElement;d.open=true;return true})()");
 await click('#editProfile');
 const oldClass=await ev("document.querySelector('#editAdventureClass').value"),oldLevel=await ev("document.querySelector('#editAdventureLevel').value");
 await ev("(()=>{document.querySelector('#editAdventureClass').value='fighter';document.querySelector('#editAdventureLevel').value='7';return true})()");
 await click('#advancedEnabled');
 await ev("(()=>{document.querySelector('#advancedHP').value='51';document.querySelector('#advancedScore-might').value='18';document.querySelector('#advancedTraining input[value=athletics]').checked=true;return true})()");
 await click('#saveProfile');await until(()=>ev("document.querySelector('#hpBar').max===51 && document.querySelector('#profileEditor').hidden"),'advanced profile persisted');
 check(await ev("document.querySelector('#heroStats').textContent.includes('18')&&document.querySelector('#advancedSummary').textContent.includes('Proficiency +3')"),'advanced scores and derived proficiency rendered');
 check(await ev("document.querySelector('#bits').textContent==="+JSON.stringify(purseBeforeAdvanced)+"&&document.querySelector('#inventory').textContent==="+JSON.stringify(inventoryBeforeAdvanced)),'profile edit preserves purse and equipment');
 await click('#editProfile');await click('#advancedEnabled');
 await ev("(()=>{document.querySelector('#editAdventureClass').value="+JSON.stringify(oldClass)+";document.querySelector('#editAdventureLevel').value="+JSON.stringify(oldLevel)+";return true})()");
 await click('#saveProfile');await until(()=>ev("document.querySelector('#hpBar').max==="+baseHP+" && document.querySelector('#profileEditor').hidden"),'legacy profile restored');
 await action('beat:oswin-ask');
 check(await ev("Array.from(document.querySelectorAll('#choices .choice-check')).some(n=>n.textContent.includes('Persuasion')&&n.textContent.includes('DC')&&n.textContent.includes('Proficiency +2'))"),'suggested action shows applicable check and proficiency');
 check(await ev("Array.from(document.querySelectorAll('#choices .choice-check')).some(n=>n.textContent.includes('Deception'))"),'deception suggested in conversation');
 await click('#gameActionsNav');await ev("(()=>{const t=document.querySelector('#actionSearch');t.value='move:';t.dispatchEvent(new Event('input'));return true})()");await click('#actionGroups [data-action-id=\"move:sentinel-docks\"]');await click('#actionsConfirm');await waitIdle();check(await ev("!document.querySelector('#gameStoryPane').hidden && document.querySelector('#error').hidden"),'explicit confirmation performs movement and returns to story');await click('#clearActionSearch');await action('beat:satchel-search',true);
 check(await ev("!document.querySelector('#rollPanel').hidden && document.querySelector('#check').hidden && document.querySelector('#freeForm').hidden"),'check waits for player, no result or second action');
 check(await ev("document.querySelector('#rollButton').textContent==='Roll the dice' && !document.querySelector('#rollButton').disabled"),'roll button is ready');
 check(await ev("!document.querySelector('#playtestConsent').checked"),'diagnostics start off for a new save');
 await click('#playtestConsent');
 const beforeRollStory=await ev("document.querySelector('#story').textContent"),beforeRollBits=await ev("document.querySelector('#bits').textContent");
 await rpc('Page.reload');await waitVisible('library');await click('.save-card .primary');await waitVisible('game');await waitIdle();
 check(await ev("!document.querySelector('#rollPanel').hidden && document.querySelector('#check').hidden"),'pending check survives reload');
 check(await ev("document.querySelector('#story').textContent")===beforeRollStory&&await ev("document.querySelector('#bits').textContent")===beforeRollBits,'no result or effects before Roll');
 check(await ev("document.querySelector('#playtestConsent').checked"),'diagnostics consent survives reopening after reload');
 await click('#rollButton');await waitIdle();
 check(await ev("document.querySelector('#playtestConsent').checked"),'diagnostics remain enabled across turns');
 await click('#playtestConsent');
 check(await ev("!document.querySelector('#check').hidden && document.querySelector('#rollPanel').hidden && !document.querySelector('#freeForm').hidden && !document.querySelector('#directorPanel').hidden"),'dice result visible only after Roll');
 await action('beat:nell-crate');await action('move:sovereign-harbor');await action('beat:satchel-return');check(await ev("document.querySelector('#checkpointText').textContent.includes('Quest completed')"),'quest checkpoint visible');await action('move:sentinel-docks');await action('beat:nell-news');await action('recruit:local:nell');
 check(await ev("document.querySelector('#party').textContent.includes('Nell Brackwater')"),'companion shown');
 check(await ev("!document.querySelector('#party').textContent.includes('Getting acquainted') && !document.querySelector('#npcs').textContent.includes('Getting acquainted')"),'met contacts and companions are already acquainted');
 check(await ev("!!document.querySelector('#party details')"),'companion memories visible');
 check(await ev("document.querySelectorAll('#party [role=meter]').length===3"),'three independent companion standing meters');
 check(await ev("!!document.querySelector('#npcs .relationship-card .relationship-history') && !!document.querySelector('#relationshipShortcut')"),'relationship histories and shortcut rendered');
 // The pack: one tap to hold or put away, without leaving the screen; two to part with something.
 await click('#gameCharacterNav');
 check(await ev("document.querySelectorAll('#packSlots .pack-slot').length===8 && document.querySelectorAll('#packSlots .filled').length>=3"),'places on the body, boots, clothes and pack already on');
 const shot=async(name,sel)=>{if(!process.env.SOLO_SHOTS)return;await ev(`(()=>{document.querySelector('${sel}').scrollIntoView({block:'start',behavior:'instant'});scrollBy(0,-90);return true})()`);await delay(250);const s=await rpc('Page.captureScreenshot',{format:'png'});(await import('node:fs')).writeFileSync(process.env.SOLO_SHOTS+name+'.png',Buffer.from(s.data,'base64'))};
 await click('[data-pack-action="equip:gear:dagger"]');await waitIdle();await until(()=>ev("!!document.querySelector('[data-pack-action=\"stow:gear:dagger\"]')"),'dagger held');
 check(await ev("!document.querySelector('#gameCharacterPane').hidden && document.querySelector('#packStatus').textContent.includes('Plain dagger') && document.querySelector('#packSlots .pack-slot').textContent.includes('Plain dagger')"),'held in one tap, result shown in place');
 await click('[data-item="gear:dagger"] .pack-head');check(await ev("!document.querySelector('[data-item=\"gear:dagger\"] .pack-body').hidden && document.documentElement.scrollWidth<=innerWidth+1"),'item opens and fits');
 await shot('pack','#inventoryPanel');
 await click('#packFilters .pack-chip:nth-child(2)');check(await ev("[...document.querySelectorAll('#inventory>.line')].filter(r=>!r.hidden).every(r=>r.dataset.category==='arms')"),'filter shows one kind');await click('#packFilters .pack-chip:nth-child(1)');
 await click('[data-item="gear:dagger"] .pack-actions button');check(await ev("document.querySelector('#freeText').value.startsWith('I use Plain dagger to') && !document.querySelector('#gameStoryPane').hidden"),'using something in the scene starts the player\'s own sentence');
 await ev("(()=>{const f=document.querySelector('#freeText');f.value='';f.dispatchEvent(new Event('input'));return true})()");
 await action('drop:gear:dagger');check(await ev("!document.querySelector('#inventory').textContent.includes('Plain dagger')"),'discard confirmed and applied');
 await action('buy:pl-6-1');check(await ev("document.querySelector('#inventory').textContent.includes('oilskin')"),'inventory shown');
 await action('move:hunters-lodge');check(await ev("document.querySelector('#sceneArt').src.includes('hunters-citadel')"),'Lodge art');
 if(await ev("!!document.querySelector('[data-action-id=\\\"meet:canon:emma-lindholm\\\"]:not(:disabled)')")){check(await ev("document.querySelector('#localPeople').textContent.includes('Emma Lindholm')"),'Emma local card');await action('meet:canon:emma-lindholm');check(await ev("document.querySelector('#speakerPortrait').src.includes('emma-lindholm')"),'Emma portrait')}
 await action('move:sentinel-docks');
 // Travel availability may vary with the canonical calendar; test travel when allowed.
 if(await ev("!!document.querySelector('[data-action-id=\"travel:duskmire-haven:deck\"]:not(:disabled)')")){await action('travel:duskmire-haven:deck');check(await ev("document.querySelector('#place').textContent.includes('Duskmire')"),'travel rendered')}
 const savedPlace=await ev("document.querySelector('#place').textContent"),savedBits=await ev("document.querySelector('#bits').textContent");
 await rpc('Page.reload');await waitVisible('library');await click('.save-card .primary');await waitVisible('game');await waitIdle();
 check(await ev("!document.querySelector('#playtestConsent').checked"),'diagnostics stay off after opt-out and reload');
 check(await ev("document.querySelector('#place').textContent")===savedPlace,'location persists');check(await ev("document.querySelector('#bits').textContent")===savedBits,'purse persists');
 check(await ev("!document.querySelector('#gamePortraitPreview').hidden && document.querySelector('#gamePortraitPreview').src.startsWith('data:image/jpeg;')"),'local portrait survives reload');
 check(await ev("document.documentElement.lang==='en'"),'saved language survives reload');
 check(await ev("!document.querySelector('#checkpointCard').hidden && document.querySelector('#checkpointText').textContent.length>0"),'checkpoint persists');
 await click('#contactsShortcut');check(await ev("document.querySelector('#connectionsPanel').open"),'connections shortcut opens panel');
 await click('#addContact');check(await ev("!document.querySelector('#contactForm').hidden"),'private connection editor appears');
 await ev("document.querySelector('#contactName').value='Iven Browser';document.querySelector('#contactKind').value='friend';document.querySelector('#contactRole').value='Traveler';document.querySelector('#contactNotes').value='An adult friend, warm and curious.';document.querySelector('#contactLead').value='A letter said they were in town.';true");
 await click('#saveContact');await waitIdle();
 check(await ev("document.querySelector('#contactsList').textContent.includes('Iven Browser') && document.querySelector('#contactStatus').textContent.includes('Connection saved')"),'contact registered from UI');
 check(await ev("document.querySelector('#bits').textContent")===savedBits,'registration does not spend coin');
 await action('search:local:contact:1');
 check(await ev("document.querySelector('#contactsList').textContent.includes('Lead found')"),'search clue is visible');
 const moveContact=await ev("document.querySelector('#contactsList [data-action-id^=\"move:\"]')?.dataset.actionId||null");if(moveContact)await action(moveContact);
 await action('search:local:contact:1');check(await ev("document.querySelector('#contactsList').textContent.includes('Reunited') && document.querySelector('#npcs').textContent.includes('Iven Browser')"),'reunion creates persistent participant');
 await action('talk:local:contact:1');
 await ev("document.querySelector('#freeText').value='Hello!';true");await click('#perform');await waitIdle();
 await rpc('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await ev("document.querySelector('#freeText').value='Unsent draft';true");await click('#reportOpen');
 check(await ev("!document.querySelector('#reportForm').hidden && document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector('#reportOpen').getAttribute('aria-expanded')==='true'"),'report form opens on a phone');
 await ev("document.querySelector('#reportNote').value='Expected another reply';true");await click('#reportConfirm');
 await until(()=>ev("document.querySelector('#reportForm').hidden && document.querySelector('#reportStatus').textContent.includes('sent')"),'report sent');
 check(await ev("document.querySelector('#freeText').value==='Unsent draft'"),'reporting keeps the draft');
 await ev("document.querySelector('#freeText').value='';true");await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 check(await ev("document.querySelector('#dmResponse [data-speaker-id=\"local:contact:1\"] .dialogue-name')?.textContent==='Iven Browser'"),'identified NPC dialogue nested in DM response');
 const contactTone=await ev("getComputedStyle(document.querySelector('#dmResponse [data-speaker-id=\"local:contact:1\"]')).borderInlineStartColor");
 check(await ev("getComputedStyle(document.querySelector('#speakerCard')).borderLeftColor")===contactTone,'speaker header shares dialogue signature');
 await rpc('Page.reload');await waitVisible('library');await click('.save-card .primary');await waitVisible('game');await waitIdle();await click('#contactsShortcut');
 check(await ev("document.querySelector('#contactsList').textContent.includes('Iven Browser') && document.querySelector('#contactsList').textContent.includes('Reunited')"),'reunion survives browser reload');
 check(await ev("getComputedStyle(document.querySelector('#dmResponse [data-speaker-id=\"local:contact:1\"]')).borderInlineStartColor")===contactTone,'same dialogue color after refresh');
 check(await ev("document.querySelector('#dmResponse [data-speaker-id=\"local:contact:1\"] .dialogue-name')?.textContent==='Iven Browser'"),'speaker label after refresh');
 await rpc('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'mobile width');
 await click('#journalShortcut');
 check(await ev("document.querySelector('#journalPanel').open && document.querySelector('#journal').textContent.includes('Hello!')"),'private transcript opens and retains exact player input');
 await ev("document.querySelector('#journalText').value='Hello!';document.querySelector('#journalNpc').value='local:contact:1';true");
 await click('#journalFilters button[type=submit]');
 await until(()=>ev("document.querySelectorAll('#journal .journal-entry').length===1 && document.querySelector('#journal').textContent.includes('Hello!')"),'server-filtered conversation');
 await click('#journal .journal-star');await waitIdle();
 check(await ev("document.querySelector('#journal .journal-star').getAttribute('aria-pressed')==='true'"),'persistent bookmark from journal');
 await click('#journalChronicle');check(await ev("document.querySelector('#journalChronicle').getAttribute('aria-pressed')==='true' && !document.querySelector('#journal .journal-player')"),'chronicle view');
 // Both memory systems share the Journal: notebook edits and historical NPC archives remain available.
 await click('#journalNotes');check(await ev("!document.querySelector('#notebookForm').hidden"),'GM notebook opens in merged journal');
 await ev("document.querySelector('#notebookText').value='Return the borrowed copper kettle.';true");
 await click('#notebookSave');await until(()=>ev("document.querySelector('#journal').textContent.includes('Return the borrowed copper kettle.') && !document.querySelector('#notebookSave').disabled"),'notebook entry saved');
 await click('#journal .note-tools button:first-child');await until(()=>ev("!!document.querySelector('#journal .note-done') && !document.querySelector('#notebookSave').disabled"),'notebook entry completed');
 await ev("document.querySelector('#noteSearch').value='CÓPPER KETTLE';document.querySelector('#noteSearch').dispatchEvent(new Event('input'));true");
 check(await ev("document.querySelectorAll('#journal .journal-entry').length===1 && !!document.querySelector('#journal .note-done')"),'note search ignores case and accents');
 await ev("document.querySelector('#noteState').value='open';document.querySelector('#noteState').dispatchEvent(new Event('change'));true");
 check(await ev("!document.querySelector('#journal .journal-entry')"),'open filter excludes a completed match');
 await click('#noteClear');
 check(await ev("!!document.querySelector('#journal .note-done') && !document.querySelector('#noteSearch').value"),'clearing filters restores notes');
 await click('#journal .note-tools button:first-child');await until(()=>ev("!document.querySelector('#journal .note-done') && !document.querySelector('#notebookSave').disabled"),'notebook entry reopened');
 await click('#journal .note-tools button:last-child');await until(()=>ev("!document.querySelector('#journal').textContent.includes('Return the borrowed copper kettle.') && !document.querySelector('#notebookSave').disabled"),'notebook entry removed');
 await click('#journalChronicle');await ev("document.querySelector('#journalText').value='';document.querySelector('#journalNpc').value='local:oswin';true");
 await click('#journalFilters button[type=submit]');await until(()=>ev("document.querySelector('#journal').textContent.includes('Confirmed outcomes:') && document.querySelector('#journal').textContent.includes('Recorded memories')"),'confirmed outcomes and archived NPC memories share the person-filtered chronicle');
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'combined memory UI fits mobile');
 check(await ev("/^(Day|Día) \\d+ /.test(document.querySelector('#hudDays').textContent)"),'HUD shows the day of the adventure');
 await click('#journalAccounts');check(await ev("document.querySelector('#journalAccounts').getAttribute('aria-pressed')==='true' && document.querySelector('#notebookForm').hidden && document.querySelector('#journalFilters').hidden && document.querySelector('#journal').textContent.length>5"),'accounts open in the journal');
 await click('#journalQuests');check(await ev("document.querySelector('#journal').textContent.includes('Completed') && document.querySelector('#journal').textContent.includes('Oswin')"),'quest log includes known giver and status');
 await click('#journalCharacters');check(await ev("document.querySelector('#journal').textContent.includes('Iven Browser') && document.querySelector('#journal .journal-conversations')"),'character history');
 await click('#journalTranscript');check(await ev("document.querySelector('#exportText').href.endsWith('/export?format=text')"),'readable export link');
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'journal fits mobile viewport');
 await click('#gameStoryNav');
 check(await ev("(()=>{const r=document.querySelector('#dmResponse').getBoundingClientRect(),s=document.querySelector('#dmResponse .npc-dialogue').getBoundingClientRect();return s.left>=r.left&&s.right<=r.right&&s.width>0})()"),'nested dialogue fits mobile response card');
 check(await ev("!document.querySelector('#directorPanel').hidden && !document.querySelector('#directorPanel').open && document.querySelector('#directorPanel summary').textContent==='Suggest to the GM'"),'private GM panel is optional and collapsed');
 await click('#signalStuck');
 check(await ev("!document.querySelector('#stuckPanel').hidden && document.querySelector('#signalStuck').textContent.includes('frustrated') && document.querySelector('#stuckHint').textContent.includes('1 turn')"),'private stuck help in English');
 await click('#signalStuck');
 await click('#directorPanel summary');await click('#directorComplicate');
 check(await ev("document.querySelector('#directorText').value.includes('natural complication') && document.querySelector('#freeText').value===''"),'director preset fills separate composer without player dialogue');
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'director fits mobile viewport');
 // A rejected model payload is known not to have committed. Preserve the draft.
 await ev("(()=>{const real=window.fetch.bind(window);window.fetch=(url,init)=>{if(typeof url==='string'&&url.endsWith('/turns')&&init?.method==='POST'){window.fetch=real;return Promise.resolve(new Response(JSON.stringify({error:'narrator_invalid',notCommitted:true}),{status:502}))}return real(url,init)};return true})()");
 await click('#directorSend');await until(()=>ev("!document.querySelector('#pending').hidden && !document.querySelector('#editPendingTurn').hidden"),'invalid narration recovery');
 check(await ev("document.querySelector('#error').textContent.includes('Your turn did not advance') && !document.querySelector('#error').textContent.includes('narrator_invalid')"),'invalid narration is explained');
 await click('#editPendingTurn');await waitIdle();
 check(await ev("document.querySelector('#directorText').value.includes('natural complication')"),'invalid reply retains draft');
 // Inject only synthetic provider failures; the third request goes to the mock
 // server. No paid calls, and the same retry id survives a save reload.
 await ev("(()=>{const real=window.fetch.bind(window);window.testRecoveryRequests=[];window.fetch=(url,init)=>{if(typeof url==='string'&&url.endsWith('/turns')&&init?.method==='POST'){window.testRecoveryRequests.push(JSON.parse(init.body));const n=window.testRecoveryRequests.length;if(n<=2)return Promise.resolve(new Response(JSON.stringify(n===1?{error:'narrator_provider_credit',notCommitted:true}:{error:'narrator_rate_limited',notCommitted:true,retryAfter:4}),{status:503}));window.fetch=real;}return real(url,init);};return true})()");
 await click('#directorSend');await until(()=>ev("!document.querySelector('#pending').hidden && !document.querySelector('#editPendingTurn').hidden"),'provider credit recovery');
 check(await ev("document.querySelector('#error').textContent.includes('Your turn was not spent') && document.querySelector('#error').textContent.includes('no change') && Object.keys(localStorage).some(k=>k.startsWith('kalvatar-solo-draft-v1:')) && document.querySelector('#directorText').value.includes('natural complication')"),'credit explanation and pending private note visible');
 await click('#editPendingTurn');await waitIdle();
 check(await ev("document.querySelector('#directorPanel').open && document.querySelector('#directorText').value.includes('natural complication') && !document.querySelector('#directorSend').disabled"),'edit uncommitted action unlocks composer without losing text');
 // The phone may drop the page before the balance is back: leaving and reopening the save brings the words back.
 await ev("document.querySelector('#directorText').value='';true");await click('#home');await waitVisible('library');await click('#saveList .primary');await waitVisible('game');await waitIdle();
 check(await ev("document.querySelector('#directorText').value.includes('natural complication')"),'the refused message waits with its save');
 await click('#directorSend');await until(()=>ev("!document.querySelector('#pending').hidden && document.querySelector('#retryTurn').disabled"),'throttle cooldown');
 check(await ev("document.querySelector('#retryTurn').textContent.includes('Retry in') && document.querySelector('#error').nextElementSibling.id==='pending' && document.documentElement.scrollWidth<=innerWidth+1"),'mobile recovery next to error, countdown respected');
 await click('#reloadTurn');await until(()=>ev("!document.querySelector('#pending').hidden && !document.querySelector('#reloadTurn').disabled"),'reconcile uncommitted save');
 check(await ev("document.querySelector('#directorText').value.includes('natural complication') && window.testRecoveryRequests.length===2"),'reload retains pending request rather than silently discarding it or resending');
 await until(()=>ev("!document.querySelector('#retryTurn').disabled"),'retry ready');
 await click('#retryTurn');await waitIdle();
 check(await ev("window.testRecoveryRequests.length===3 && window.testRecoveryRequests[1].turnId===window.testRecoveryRequests[2].turnId && JSON.stringify(window.testRecoveryRequests[1])===JSON.stringify(window.testRecoveryRequests[2])"),'same idempotent action sent after cooldown and reload');
 check(await ev("!Object.keys(localStorage).some(k=>k.startsWith('kalvatar-solo-draft-v1:')) && !document.querySelector('#directorPanel').open && document.querySelector('#story').textContent.includes('Footsteps pause nearby') && document.querySelector('#directorText').value===''"),'director advances scene and collapses after commit');
 // The phone loses the answer after the server saved the turn: it appears by itself, played once.
 await ev("(()=>{const real=window.fetch.bind(window);window.testLost=[];window.fetch=async(url,init)=>{if(typeof url==='string'&&url.endsWith('/turns')&&init?.method==='POST'){window.testLost.push(JSON.parse(init.body));if(window.testLost.length===1){await real(url,init);throw new TypeError('Failed to fetch')}}return real(url,init)};window.testUnlose=()=>{window.fetch=real};document.querySelector('#freeText').value='I smile and nod';return true})()");
 await ev("document.querySelector('#freeForm').requestSubmit();true");await until(()=>ev("document.querySelector('#pendingMessage').textContent.includes('appear here by itself') && document.querySelector('#retryTurn').disabled"),'lost answer is being checked');
 await until(()=>ev("window.testLost.length===3 && document.querySelector('#pending').hidden"),'saved turn recovered without a tap');await waitIdle();
 check(await ev("window.testLost[1].checkOnly===true && !window.testLost[2].checkOnly && new Set(window.testLost.map(r=>r.turnId)).size===1 && document.querySelector('#freeText').value==='' && document.querySelector('#error').hidden"),'the lost turn is asked for, shown and not repeated');
 // It never reached the server: say so, keep the words, and wait for the player.
 await ev("(()=>{window.testUnlose();const real=window.fetch.bind(window);let n=0;window.testSent=0;window.fetch=(url,init)=>{if(typeof url==='string'&&url.endsWith('/turns')&&init?.method==='POST'){window.testSent++;if(++n===1)return Promise.resolve(new Response(JSON.stringify({title:'Worker exceeded resource limits',status:503,error_code:1102}),{status:503,headers:{'Content-Type':'application/json'}}))}return real(url,init)};window.testUnlose=()=>{window.fetch=real};document.querySelector('#freeText').value='I nod once more';document.querySelector('#freeForm').requestSubmit();return true})()");
 await until(()=>ev("document.querySelector('#error').textContent.includes('(1102)') && document.querySelector('#retryTurn').disabled"),'a server cut is named and checked');
 check(await ev("/· .+ \\(\\d{1,2}:\\d{2}\\s[AP]M\\)$/.test(document.querySelector('#clock').textContent)"),'the plain hour stands beside the bells');
 await until(()=>ev("!document.querySelector('#editPendingTurn').hidden && !document.querySelector('#retryTurn').disabled"),'unsaved turn is reported');
 check(await ev("window.testSent===2 && document.querySelector('#pendingMessage').textContent.includes('was not saved') && document.querySelector('#freeText').value==='I nod once more'"),'an unsaved turn is never replayed on its own');
 await ev("window.testUnlose();true");await click('#editPendingTurn');await waitIdle();await ev("document.querySelector('#freeText').value='';true");
 // A page left open learns that a newer version is out, and the reload keeps the unsent words and the save.
 check(await ev("document.querySelector('#updateNotice').hidden"),'no notice while the page is current');
 await ev("(()=>{const real=window.fetch.bind(window),now=Date.now;window.fetch=(url,init)=>url==='/'?Promise.resolve(new Response('<script src=\"/ui/alpha.mjs?v=9999\">')):real(url,init);Date.now=()=>now()+61000;document.dispatchEvent(new Event('visibilitychange'));Date.now=now;document.querySelector('#freeText').value='Words I had not sent';window.testOld=true;return true})()");
 await until(()=>ev("!document.querySelector('#updateNotice').hidden"),'new version notice');
 check(await ev("(()=>{const r=document.querySelector('#updateNotice').getBoundingClientRect(),b=document.querySelector('#updateNow').getBoundingClientRect();window.scrollTo(0,900);const s=document.querySelector('#updateNotice').getBoundingClientRect();return r.width<=innerWidth&&b.height>=44&&s.top>=0&&s.top<60&&document.documentElement.scrollWidth<=innerWidth+1})()"),'notice fits the phone and stays in sight');
 await ev("document.querySelector('#updateNow').click();true");await until(()=>ev("!window.testOld && document.body.dataset.screen==='game' && document.querySelector('#freeText').value==='Words I had not sent'"),'same save and words after the update');await waitIdle();
 check(await ev("document.querySelector('#updateNotice').hidden && document.querySelector('#pending').hidden && !sessionStorage.getItem('kalvatar-solo-resume-v1')"),'updated page is quiet and keeps no copy');
 await ev("document.querySelector('#freeText').value='';true");
 check(await ev("!document.querySelector('#continuityOpen').hidden && !document.querySelector('#continuityOpen').disabled"),'companion correction available outside room');
 await click('#repairTools summary');await click('#continuityOpen');await ev("document.querySelector('#continuityNpc').value='local:contact:1';true");await click('#continuityConfirm');await waitIdle();
 check(await ev("document.querySelector('#party').textContent.includes('Iven Browser') && document.querySelector('#party').textContent.includes('With you')"),'restored contact shown as persistent companion');
 await click('#placesShortcut');check(await ev("document.querySelector('#placesPanel').open"),'personal locations panel opens on mobile');
 await click('#addPlace');await ev("document.querySelector('#personalPlaceName').value='Willow Cottage';document.querySelector('#personalPlaceKind').value='home';document.querySelector('#personalPlaceTerms').value='Already have permission and a key.';document.querySelector('#personalPlaceGuests').checked=true;document.querySelector('#personalPlaceConfirmed').checked=true;true");
 await click('#savePlace');await waitIdle();
 check(await ev("document.querySelector('#placesList').textContent.includes('Willow Cottage') && document.querySelector('#placeStatus').textContent.includes('Location saved')"),'owner registers established location');
 await action('home:enter:local:place:1:local:contact:1');
 check(await ev("document.querySelector('#district').textContent.includes('Willow Cottage') && document.querySelector('#party').textContent.includes('With you') && document.querySelector('#sceneArt').hidden"),'private location and guest rendered, no outdoor art');
 check(await ev("document.querySelector('#worldOpportunityPanel').hidden"),'living opportunities never display in private interiors');
 await rpc('Page.reload');await waitVisible('library');await click('.save-card .primary');await waitVisible('game');await waitIdle();
 check(await ev("document.querySelector('#district').textContent.includes('Willow Cottage') && document.querySelector('#party').textContent.includes('With you')"),'private interior survives reload');
 await click('#placesShortcut');await action('home:leave:local:place:1');
 check(await ev("!document.querySelector('#district').textContent.includes('Willow Cottage') && document.querySelector('#party').textContent.includes('With you') && document.documentElement.scrollWidth<=innerWidth+1"),'exit restores district and party; mobile fits');
 await click('#gameWorldNav');await click('#objectivePanel summary');await ev("document.querySelector('#objectiveText').value='Find the missing chart';true");
 await click('#objectiveSet');await waitIdle();
 check(await ev("document.querySelector('#objectiveSummary').textContent.includes('Find the missing chart')"),'player objective tracked from mobile panel');
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'objective panel fits mobile');
 await click('#objectiveActions button:first-child');await waitIdle();
 check(await ev("document.querySelector('#objectiveProgress').textContent.includes('Paused')"),'objective paused');
 await click('#objectiveActions button:first-child');await waitIdle();
 check(await ev("document.querySelector('#objectiveSummary').textContent.includes('Find the missing chart')"),'objective resumed');
 await click('#inventoryShortcut');await click('#inventoryAdd');
 await ev("document.querySelector('#inventoryNameEn').value='Browser test crystal';document.querySelector('#inventoryNameEs').value='Cristal de prueba';document.querySelector('#inventoryKind').value='krysta';document.querySelector('#inventoryDescription').value='Clear, unassessed';document.querySelector('#inventoryReason').value='Synthetic continuity test';document.querySelector('#inventoryConfirmed').checked=true;true");
 await click('#inventorySave');await waitIdle();
 check(await ev("document.querySelector('#inventory').textContent.includes('Browser test crystal') && document.querySelector('#inventoryStatus').textContent.includes('Correction saved') && document.documentElement.scrollWidth<=innerWidth+1"),'inventory correction persisted and fits mobile');
 await click('#lang');await until(()=>ev("document.documentElement.lang==='es' && !document.querySelector('#lang').disabled"),'companion UI Spanish');
 check(await ev("document.querySelector('#objectiveSummary').textContent.startsWith('Objetivo:')"),'objective UI localized');

 check(await ev("document.querySelector('#party').textContent.includes('Contigo') && document.documentElement.scrollWidth<=innerWidth+1"),'companion status localized and fits mobile');
 await click('#gameCharacterNav');await ev("document.querySelector('#inventoryPanel').open=true;true");
 check(await ev("document.querySelector('#packSlots').textContent.includes('Calzado') && document.documentElement.scrollWidth<=innerWidth+1"),'pack in Spanish fits mobile');await shot('movil','#inventoryPanel');
 await click('#gameStoryNav');const before=await ev("document.querySelector('#story').textContent");
 check(await ev("[...document.querySelectorAll('#signalRow button')].every(b=>!b.disabled&&b.offsetHeight>=44) && document.querySelector('#signalOut').textContent.includes('Sácame') && document.documentElement.scrollWidth<=innerWidth+1"),'signals to the DM in reach and in Spanish');
 await ev("document.querySelector('#freeText').value='posada';true");await click('#signalStuck');
 check(await ev("document.querySelector('#stuckGoal').value==='posada' && !document.querySelector('#stuckPanel').hidden && document.querySelector('#signalStuck').textContent==='Estoy frustrado' && document.documentElement.scrollWidth<=innerWidth+1"),'mobile help uses the draft and fits');
 await click('#signalStuck');
 check(await ev("document.querySelector('#freeText').value==='posada' && document.querySelector('#stuckPanel').hidden && document.querySelector('#story').textContent==="+JSON.stringify(before)),'closing help preserves the draft and story');
 await ev("document.querySelector('#freeText').value='';true");
 await shot('signal','#freeForm');await click('#signalRepeat');await waitIdle();check(await ev("document.querySelector('#error')?.hidden!==false || !document.querySelector('#error').textContent"),'a signal is one tap and no error');
 // A week at an inn, asked and paid for in the player's own words.
 const say=async text=>{await click('#gameStoryNav');await ev(`(()=>{const f=document.querySelector('#freeText');f.value=${JSON.stringify(text)};f.dispatchEvent(new Event('input'));return true})()`);await click('#perform');await waitIdle();return ev("document.querySelector('#story').textContent")};
 await action('shop:inn');
 const quoteText=await say('¿Cuánto cuesta una habitación por siete noches?');check(/7 noches/.test(quoteText)&&await ev("document.querySelector('#lodgingCard').hidden"),'a week is quoted, nothing sold: '+quoteText.slice(0,200));
 await say('Te pago las siete noches ahora.');check(await ev("document.querySelector('#lodgingCard').hidden"),'a week beyond the purse is refused');
 const paidText=await say('Entonces te pago tres noches.');check(await ev("!document.querySelector('#lodgingCard').hidden && /Quedan 3 noches/.test(document.querySelector('#lodgingCard').textContent) && /hasta el/.test(document.querySelector('#lodgingCard').textContent)"),'paid stay shows nights and last day: '+paidText.slice(0,200)+' | '+await ev("document.querySelector('#lodgingCard').textContent"));
 await click('#gameWorldNav');check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'lodging card fits mobile');
 if(process.env.SOLO_SHOT){await ev("document.querySelector('#lodgingCard').scrollIntoView({block:'center'});true");const s=await rpc('Page.captureScreenshot',{format:'png'});(await import('node:fs')).writeFileSync(process.env.SOLO_SHOT,Buffer.from(s.data,'base64'))}
 // Notes on somebody already known, from their card; a connection by their name goes there too; and a tie between two of them.
 const status=()=>ev("document.querySelector('#error').textContent");
 await click('#relationshipShortcut');await click('.note-button');await ev("document.querySelector('#npcNote').value='Le debe un favor a la guardia.';document.querySelector('#npcNote').dispatchEvent(new Event('input'));true");
 await shot('note','.note-form');await click('.note-form .primary');await waitIdle();
 check(await ev("document.querySelector('#npcs').textContent.includes('Tus notas: Le debe un favor') && !document.querySelector('#npcNote')"),'note kept on the card: '+await status());
 const knownName=await ev("document.querySelector('.player-note').closest('.relationship-card').querySelector('strong').textContent");
 await click('#contactsShortcut');await click('#addContact');await ev(`(()=>{document.querySelector('#contactName').value=${JSON.stringify(knownName)};document.querySelector('#contactNotes').value='Y no lo cuenta.';return true})()`);await click('#saveContact');await waitIdle();
 check(await ev("document.querySelector('#contactStatus').textContent.includes('ya está en tu partida') && document.querySelector('.player-note').textContent.includes('Y no lo cuenta.')"),'a connection by a known name becomes a note: '+await status());
 check(await ev("document.querySelector('#secretTies').textContent.includes('Session Zero') && !document.querySelector('.tie-form')"),'no ties with romance off, and the reason is told');
 await click('#preferencesShortcut');await until(()=>ev("!!document.querySelector('#gamePreferences').preferenceValue"),'preferences open');
 await ev("(()=>{const g=document.querySelector('#gamePreferences'),p=g.preferenceValue();g.preferenceValue=()=>({...p,rating:'pg13',romance:'light',adultPlayer:true,adultCharacter:true});return true})()");await click('#savePreferences');await waitIdle();
 await click('#relationshipShortcut');await ev("document.querySelector('#secretTies').open=true;true");await shot('ties','#secretTies');
 {await click('.tie-form .primary');await waitIdle();check(await ev("document.querySelectorAll('.secret-tie').length===1 && document.querySelector('#secretTies').textContent.includes('1/3')"),'tie created: '+await status());await shot('tie','#secretTies');
  await ev("(()=>{const s=document.querySelector('.secret-tie select');s.value='secret';s.onchange();return true})()");await waitIdle();check(await ev("document.querySelector('.secret-tie select').value==='secret'"),'stage by hand')}
 check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'notes and ties fit mobile');
 await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});check(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'desktop width');
 check(errors.length===0,'no JS exceptions: '+errors.join('; '));console.log(assertions+' browser assertions passed');
}finally{if(ws)ws.close();if(chrome){chrome.kill();await delay(300)}try{rmSync(profile,{recursive:true,force:true})}catch{}}

