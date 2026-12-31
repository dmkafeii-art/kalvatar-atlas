import {syncSoundtrack} from '/ui/soundtrack.mjs?v=1';
import {loadPortrait,storePortrait,preparePortrait,portraitPrompt} from '/ui/portrait.mjs?v=1';
import {ATTRIBUTES,MODIFIERS,validateAttributes} from '/rules.mjs?v=3';
import {DEFAULT_ATTRIBUTES,PROFESSIONS,BACKGROUNDS,DEATH_MODES,SEXES,ORIENTATIONS,SKILLS,CHECKS,MAX_TRAINED_SKILLS,TRAINING_BONUS,skillBonus,effectiveAttributes,effectiveTraining,proficiencyBonus,normalizeAdvanced,ADVENTURE_CLASSES,normalizeAdventure,createCharacter,NARRATIVE_OPTIONS,NARRATIVE_TOPICS,narrativePreset,normalizeNarrative} from '/character.mjs?v=9';
import {readCharacterPdf,adaptPdf} from '/ui/sheet-import.mjs?v=2';

const $=id=>document.getElementById(id);
const words={
 navStory:['Rol','Roleplay'],navActions:['Acciones','Actions'],navCharacter:['Personaje','Character'],navWorld:['Mundo','World'],navJournal:['Diario','Journal'],quickLinks:['Accesos rápidos','Quick links'],
 replyLabel:['Tu acción','Your action'],replyHelp:['Cómo escribir al DM','How to write to the GM'],repairTools:['Deshacer y continuidad','Undo & continuity'],allActions:['Ver todas las acciones','Browse all actions'],selectedAction:['Acción seleccionada','Selected action'],confirmAction:['Confirmar','Confirm'],
 actionSearch:['Buscar acciones','Search actions'],showUnavailable:['Mostrar opciones no disponibles','Show unavailable options'],noActions:['No hay acciones que coincidan.','No matching actions.'],inventorySearch:['Buscar en la mochila','Search your pack'],noInventoryMatches:['No hay objetos que coincidan.','No matching items.'],
 sheetImport:['Importar ficha (PDF)','Import character sheet (PDF)'],sheetImportHint:['Lee una ficha de D&D o personalizada en este dispositivo. Revisa cada propuesta antes de aplicarla. Hasta 15 MB y 30 páginas; requiere texto o campos rellenables.','Read a D&D or custom sheet on this device. Review every proposed change before applying. Up to 15 MB and 30 pages; requires text or fillable fields.'],sheetEditHint:['Importa solo los datos que elijas. No cambia la identidad, atributos, inventario, dinero, relaciones ni progreso de esta partida.','Import only chosen details. This does not change this save’s identity, attributes, inventory, money, relationships or progress.'],sheetPick:['Elegir archivo PDF','Choose PDF'],sheetReferenceLabel:['Notas privadas de la ficha para el DM','Private sheet notes for the GM'],sheetReferenceHint:['Referencia narrativa revisable. Equipo, dinero, atributos y conjuros de la ficha original no conceden objetos, recursos ni poderes en el juego.','Editable narrative reference. Original equipment, money, scores and spells do not grant game items, resources or powers.'],
 directorTitle:['Sugerir al DM','Suggest to the GM'],directorHint:['Si escribes lo que haces («Vamos a la zapatería», «Compramos unas botas»), ocurre. Si pides algo para la historia, el DM lo adapta a la escena y tú decides cómo reaccionar.','Write what you do (“Let’s go to the shoe shop”, “We buy some boots”) and it happens. Ask something of the story and the GM adapts it to the scene; you decide how to react.'],directorNote:['¿Qué te gustaría que ocurriera?','What would you like to happen?'],directorAdvance:['Avanzar la escena','Advance the scene'],directorComplicate:['Introducir una complicación','Introduce a complication'],directorLead:['Un nuevo descubrimiento','A new lead'],directorSend:['Enviar sugerencia','Send suggestion'],
 skillSheet:['Habilidades y competencias','Skills and proficiencies'],
campaignJournal:['Diario de campaña','Campaign journal'],journalTranscript:['Transcripción','Adventure journal'],journalChronicle:['Crónica','Chronicle'],journalNotes:['Memoria de la DM','GM’s memory'],journalAccounts:['Cuentas','Accounts'],journalQuests:['Misiones','Quest log'],journalCharacters:['Personajes','Character history'],journalSearch:['Buscar texto o acontecimiento','Search text or event'],journalNPC:['Interlocutor','Speaker'],journalPlace:['Lugar','Location'],journalBookmarks:['Solo marcados','Bookmarks only'],journalFind:['Buscar','Search'],journalClear:['Limpiar','Clear'],journalTextExport:['Descargar diario (.txt)','Download journal (.txt)'],journalSaveExport:['Exportar partida (.json)','Export save (.json)'],

adventureClass:['Clase de aventura (opcional)','Adventure class (optional)'],adventureLevel:['Nivel (1–20)','Level (1–20)'],adventureCapabilities:['Capacidades y entrenamiento','Capabilities and training'],adventureHint:['El DM usa tu experiencia y capacidades como contexto; no cambia tus atributos ni te concede equipo o poderes automáticamente.','Your GM uses experience and capabilities as context; this does not change attributes or automatically grant equipment or powers.'],editProfile:['Editar ficha e historia','Edit profile and backstory'],saveProfile:['Guardar ficha','Save profile'],
suggestions:['Acciones sugeridas','Suggested actions'],portraitTitle:['Retrato del personaje (opcional)','Character portrait (optional)'],portraitHint:['Sube una ilustración o crea un prompt a partir de tu apariencia. El retrato se guarda solo en este navegador; no se envía al servidor ni consume IA.','Upload an illustration or create a prompt from your appearance. Your portrait is saved only in this browser; it is not uploaded to the server or charged to AI.'],portraitUpload:['Elegir imagen (JPG, PNG o WebP)','Choose image (JPG, PNG or WebP)'],portraitPrompt:['Crear prompt de retrato','Create portrait prompt'],portraitRemove:['Quitar retrato','Remove portrait'],
localLife:['VIDA LOCAL','LOCAL LIFE'],saveSettings:['Guardar preferencias','Save preferences'],privateAlpha:['ALPHA PRIVADA · LIVING WORLD 01','PRIVATE ALPHA · LIVING WORLD 01'],welcome:['Tu historia comienza aquí.','Your story begins here.'],retry:['Reintentar','Retry'],reload:['Recargar partida','Reload save'],chronicles:['Tus crónicas','Your chronicles'],newGame:['Nueva partida','New game'],saves:['Partidas guardadas','Saved games'],origins:['ORÍGENES','ORIGINS'],who:['¿Quién eres?','Who are you?'],start:['Dónde comienza tu viaje','Where your journey begins'],startHint:['Goldwind es la primera apertura completa. Las demás ubicaciones llegarán tras su revisión.','Goldwind is the first complete opening. Other locations will follow after review.'],identity:['Identidad','Identity'],name:['Nombre','Name'],people:['Linaje del Atlas','Atlas ancestry'],ancestry:['Linaje personalizado','Custom ancestry'],homeland:['Tierra natal (opcional)','Homeland (optional)'],faith:['Fe (opcional)','Faith (optional)'],profession:['Profesión','Profession'],customProfession:['Tu profesión','Your profession'],background:['Trasfondo','Background'],customBackground:['Tu trasfondo','Your background'],attributes:['Atributos','Attributes'],allocation:['Distribuye +3, +2, +1, +1, 0 y −1 exactamente una vez cada uno.','Allocate +3, +2, +1, +1, 0 and −1 exactly once each.'],reset:['Restaurar','Reset'],details:['Tu historia','Your story'],sex:['Sexo del personaje','Character sex'],orientation:['Orientación (opcional)','Orientation (optional)'],appearance:['Apariencia','Appearance'],backstory:['Historia personal','Backstory'],goal:['Ambición personal','Personal ambition'],death:['Modo de derrota','Defeat mode'],deathHint:['Checkpoint restaura tu último punto seguro; Consecuencias te devuelve con 1 HP y agotamiento; Permadeath termina la historia.','Checkpoint restores your last safe point; Consequences brings you back at 1 HP and exhausted; Permadeath ends the story.'],begin:['Comenzar aventura','Begin adventure'],cancel:['Volver','Back'],whatDo:['¿QUÉ HACES?','WHAT DO YOU DO?'],free:['Escribe tu propia acción','Write your own action'],perform:['Actuar','Act'],pending:['Hay una acción sin confirmar. Reintenta el mismo turno o recarga para comprobar el estado.','An action is unconfirmed. Retry the same turn or reload to check the state.'],explore:['Explorar y otras acciones','Explore and other actions'],sheet:['FICHA DE PERSONAJE','CHARACTER SHEET'],health:['Salud','Health'],purse:['Bolsa','Purse'],purseDisplay:['Ver monedas como','Show coins as'],purseOrsals:['Orsales','Orsals'],purseAnchors:['Anclas','Anchors'],purseTides:['Mareas','Tides'],purseBits:['Olas','Bits'],party:['Compañeros','Companions'],inventory:['Inventario','Inventory'],quests:['Misiones','Quests'],peopleMet:['Personas conocidas','People met'],journal:['Diario','Journal'],older:['Cargar entradas anteriores','Load older entries'],standing:['Reputación','Faction standing'],export:['Exportar partida','Export save'],autoSave:['Guardado automático en el servidor tras cada turno confirmado.','Automatically saved on the server after each confirmed turn.']};
const labels={might:['Fuerza','Might'],finesse:['Destreza','Finesse'],endurance:['Resistencia','Endurance'],intellect:['Intelecto','Intellect'],insight:['Intuición','Insight'],presence:['Presencia','Presence']};
const groupLabels={ship:['Tu barco','Your ship'],consume:['Comida y bebida','Food and drink'],social:['Enfoques sociales','Social approaches'],change:["Cambiar de ropa","Change clothes"],lodging:['Alojamiento','Lodging'],deal:['Acuerdo abierto','Open deal'],service:['Sanadores','Healers'],contact:['Conexiones personales','Personal connections'],work:['Trabajos remunerados','Paid work'],activity:['Actividades','Activities'],quest:['Misiones','Quests'],talk:['Conversaciones','Conversations'],recruit:['Reclutar','Recruit'],dismiss:['Despedir','Dismiss'],look:['Observar','Look'],wait:['Esperar','Wait'],move:['Distritos','Districts'],buy:['Mercado','Market'],drop:['Desechar objetos','Discard items'],rest:['Descansar','Rest'],travel:['Pasajes','Passages'],recover:['Recuperarse','Recover'],part:['Despedirse','Part ways'],approach:['Acercarse','Approach'],pay:['Pagar','Pay'],restore:['Restaurar','Restore'],examine:['Examinar','Examine'],initiative:['Oportunidades','Opportunities']};
const checkpointReasons={start:['Inicio de la aventura','Adventure begins'],arrival:['Llegada a puerto','Arrival at port'],rest:['Descanso en posada','Rest at an inn'],quest:['Misión completada','Quest completed']};
const conditionNames={bruised:['Magullado','Bruised'],exhausted:['Agotado','Exhausted'],soaked:['Empapado','Soaked'],shaken:['Alterado','Shaken'],seasick:['Mareado','Seasick'],wounded:['Herido','Wounded']};
const statusLabels={active:['Activa','Active'],completed:['Completada','Completed'],failed:['Fallida','Failed'],offered:['Ofrecida','Offered'],defeated:['Derrotado','Defeated'],ended:['Finalizada','Ended']};
const languageKey='kalvatar-solo-interface-language-v1';
function readLanguage(){try{const p=localStorage.getItem(languageKey);if(p==='en'||p==='es')return p}catch{}return navigator.language?.startsWith('es')?'es':'en'}
let interfaceLang=readLanguage();
function rememberLanguage(value){interfaceLang=value;try{localStorage.setItem(languageKey,value)}catch{}}
let inventoryEdit=null,inventoryRequest=null;
let draftPortrait=null,currentPortrait=null,portraitJob=0,editingContact=null,retconRequest=null,continuityRequest=null;
let journalMode='transcript',journalQuery=null,journalRows=[],journalNext=null,journalBusy=false;
let retryDeadline=0,retryTimer=null,confirmedUncommitted=false,checkTimer=null,checksLeft=0;
let lang=interfaceLang,session=null,catalog=null,starts=[],saves=[],startId='goldwind',attributes={...DEFAULT_ATTRIBUTES},save=null,view=null,turns=[],nextPage=null,busy=false,pending=null,creationRequest=null,screen='gate',lastTurn=null,reloadRequired=false,selectedChoice=null;
const tr=(es,en)=>lang==='es'?es:en, loc=v=>Array.isArray(v)?v[lang==='es'?0:1]:(typeof v==='object'&&v!==null?v[lang]??v.en??v.es??'':String(v??'')), t=k=>loc(words[k]), signed=n=>n>=0?'+'+n:String(n);
const set=(id,value)=>{$(id).textContent=value??''};
// A view-only workspace. Tabs never send a request, discard a draft, or alter the save.
const playPanes=['story','actions','character','world','journal'];
const paneId=p=>'game'+p[0].toUpperCase()+p.slice(1)+(p==='story'?'Pane':'Pane');
let activePane='story',actionGroupsOpen=new Set(),actionGroupsInitialized=false,actionFilterWasSearching=false;
const motion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
function clearChoice(){
 selectedChoice=null;
 for(const node of document.querySelectorAll('[data-action-id]')){node.setAttribute('aria-pressed','false');node.classList.remove('selected-choice')}
 renderChoiceSelection();
}
function showGamePane(pane,{scroll=true,clear=true}={}){
 if(!playPanes.includes(pane))return;
 const changed=activePane!==pane;
 if(changed&&clear)clearChoice();
 activePane=pane;$('game').dataset.pane=pane;
 for(const p of playPanes){
  const panel=$(paneId(p)),tab=document.querySelector('#gameNav [data-pane="'+p+'"]'),selected=p===pane;
  panel.hidden=!selected;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
 }
 if(pane==='journal'){$('journalPanel').open=true;if(view&&save)renderJournal()}
 if(pane==='world'&&!$('localLife').hidden)$('localLife').open=true;
 $('gameQuickMenu').open=false;
 measureDock();
 if(scroll&&screen==='game')$(paneId(pane)).scrollIntoView({block:'start',behavior:'instant'});
}
function openGameSection(pane,id){
 showGamePane(pane,{scroll:false});
 const target=$(id);if(target.tagName==='DETAILS')target.open=true;
 for(let node=target.parentElement;node&&node.id!=='game';node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
 target.scrollIntoView({block:'start',behavior:motion()});
}
function resetWorkspace(){
 closeHelp();
 $('actionSearch').value='';$('showUnavailable').checked=false;$('inventorySearch').value='';actionGroupsOpen.clear();actionGroupsInitialized=false;actionFilterWasSearching=false;showGamePane('story',{scroll:false,clear:false});
}
function measureDock(){
 const nav=$('gameNav'),form=$('freeForm'),game=$('game');
 game.style.setProperty('--nav-height',(nav.offsetHeight||64)+'px');
 game.style.setProperty('--reply-height',form.offsetHeight+'px');
}
function updateReplyCounter(){set('replyCounter',$('freeText').value.length+'/500')}
function installPlayNavigation(){
 $('gameNav').addEventListener('click',e=>{const b=e.target.closest('button[data-pane]');if(b)showGamePane(b.dataset.pane)});
 $('gameNav').addEventListener('keydown',e=>{
  const i=playPanes.indexOf(activePane);let next=null;
  if(e.key==='ArrowRight')next=playPanes[(i+1)%playPanes.length];if(e.key==='ArrowLeft')next=playPanes[(i+playPanes.length-1)%playPanes.length];if(e.key==='Home')next=playPanes[0];if(e.key==='End')next=playPanes.at(-1);
  if(next){e.preventDefault();showGamePane(next);document.querySelector('#gameNav [data-pane="'+next+'"]').focus({preventScroll:true})}
 });
 $('allActions').onclick=()=>showGamePane('actions');
 $('hudHealth').onclick=()=>openGameSection('character','hp');
 $('hudWallet').onclick=()=>openGameSection('character','bits');
 $('hudParty').onclick=()=>openGameSection('character','partyPanel');
 for(const prefix of ['story','actions']){
  $(prefix+'Confirm').onclick=()=>{if(!busy&&!pending&&selectedChoice&&(view?.properties?.sale?.id===selectedChoice||view?.actions?.some(a=>a.id===selectedChoice&&a.available))&&!view.pendingCheck)act({type:'choice',choiceId:selectedChoice})};
  $(prefix+'Cancel').onclick=clearChoice;
 }
 $('actionSearch').addEventListener('input',()=>renderActionGroups());
 $('clearActionSearch').onclick=()=>{$('actionSearch').value='';renderActionGroups();$('actionSearch').focus()};
 $('showUnavailable').addEventListener('change',()=>renderActionGroups());
 $('inventorySearch').addEventListener('input',filterInventory);
 $('freeText').addEventListener('input',updateReplyCounter);
 $('freeText').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing&&!$('perform').disabled){e.preventDefault();$('freeForm').requestSubmit()}});
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(measureDock);observer.observe($('gameNav'));observer.observe($('freeForm'))}
 window.addEventListener('resize',measureDock);
}

// The selector displays equivalents; tracked physical denominations and bank principal are server-owned.
const purseUnitKey='kalvatar-solo-purse-unit-v1';
const coinUnits=[[1000,['Orsal','Orsal'],['Orsales','Orsals']],[100,['Ancla','Anchor'],['Anclas','Anchors']],[10,['Marea','Tide'],['Mareas','Tides']],[1,['Ola','Bit'],['Olas','Bits']]];
let purseUnit=100;
try{const saved=Number(localStorage.getItem(purseUnitKey));if(coinUnits.some(([unit])=>unit===saved))purseUnit=saved}catch{}
function formatCoins(bits,maxUnit=1000,language=lang){
 const index=language==='es'?0:1;
 let remainder=Math.abs(bits);
 const parts=[];
 for(const [unit,singular,plural] of coinUnits){
  if(unit>maxUnit)continue;
  const count=Math.floor(remainder/unit);remainder%=unit;
  if(count)parts.push(count.toLocaleString(index===0?'es-PA':'en-US')+' '+(count===1?singular:plural)[index]);
 }
 return (bits<0?'−':'')+(parts.join(' · ')||'0 '+coinUnits[3][2][index]);
}
const bankCoinFields=[['orsals','coinOrsals',1000],['anchors','coinAnchors',100],['tides','coinTides',10],['bits','coinBits',1]];
let bankConfirmation=null,bankFormVersion=null;
function physicalCoinText(coins){
 const index=lang==='es'?0:1;
 return bankCoinFields.map(([key,,unit],idx)=>({n:coins[key],unit,idx})).filter(x=>x.n).map(({n,idx})=>n.toLocaleString(index===0?'es-PA':'en-US')+' '+coinUnits[idx][n===1?1:2][index]).join(' · ')||formatCoins(0);
}
function resetBankReview(){bankConfirmation=null;set('bankPreview','');$('bankConfirm').hidden=true;$('bankCancel').hidden=true;}
function bankPreview(id,message){bankConfirmation=id;set('bankPreview',message);$('bankConfirm').hidden=false;$('bankCancel').hidden=false;}
function readCoinFields(){return bankCoinFields.map(([,id])=>$(id).value===''?NaN:Number($(id).value));}
function updateCoinValue(){
 const counts=readCoinFields(),total=counts.reduce((sum,n,i)=>sum+n*bankCoinFields[i][2],0);
 const exact=counts.every(n=>Number.isSafeInteger(n)&&n>=0)&&Number.isSafeInteger(total)&&total===view?.purse?.bits;
 set('coinValue',Number.isSafeInteger(total)?tr('Valor: ','Value: ')+formatCoins(total,1)+' / '+formatCoins(view?.purse?.bits||0,1):tr('Introduce cantidades válidas.','Enter valid counts.'));
 $('coinReview').disabled=!exact||busy||!!pending||Boolean(view?.pendingCheck)||!view?.banking?.available;
}
// The Working Account: ten books, an agent and two Share-outs a year. Amounts are typed in Anchors.
let investmentKey='';
const tempers={steady:['tranquilo','steady'],lively:['inquieto','lively'],wild:['bravo','wild']};
function renderInvestment(b,v,locked){
 set('investmentTitle',tr('La Cuenta que Trabaja','The Working Account'));
 set('investmentBalance',v.registered?tr('Invertido: ','Invested: ')+formatCoins(v.investedBits):tr('Sin abrir','Not opened'));
 const least=formatCoins(v.leastBits,100),each=formatCoins(v.leastBookBits,100),when=v.shareOutDay?tr('Hoy es día de Reparto.','Today is a Share-out.'):tr('Próximo Reparto: en ','Next Share-out: in ')+v.next.days+tr(v.next.days===1?' día':' días',v.next.days===1?' day':' days')+' ('+loc(v.next.name)+').';
 set('investmentInfo',(v.registered?'':tr('Desde '+least+', repartidas en los cuadernos que elijas, con al menos '+each+' en cada uno. El dinero puede crecer o perderse. La Casa cobra un décimo de lo que ganes. ','From '+least+', divided among the books you choose, at least '+each+' in each. The money can grow or be lost. The Hall keeps a tenth of what you gain. '))+when+(b.available?'':tr(' Se maneja en persona, en el distrito bancario de Ventoro.',' It is handled in person, in Goldwind’s banking quarter.')));
 const key=[save?.id,save?.version,lang,b.available,locked].join(':');if(key===investmentKey)return;investmentKey=key;
 const root=$('investmentBody'),out=[];
 if(v.registered){const list=el('ul',null,'invest-list');for(const x of v.books.filter(x=>x.bits))list.append(el('li',loc(x.name)+': '+formatCoins(x.bits)+(x.leaving?tr(' · saldrán ',' · leaving ')+formatCoins(x.leaving)+tr(' en el Reparto',' at the Share-out'):'')));out.push(list)}
 const agent=v.agent&&v.agents.find(x=>x.id===v.agent.id);if(agent)out.push(el('p',tr('Agente: ','Agent: ')+loc(agent.name)));
 for(const x of v.pending)out.push(el('p',tr('En camino a tus ahorros: ','On its way to your savings: ')+formatCoins(x.bits)+tr(' · faltan ',' · ')+x.days+tr(' días',' days left'),'muted'));
 if(v.short)out.push(el('p',tr('La cuenta está por debajo de '+least+'. Complétala antes del próximo Reparto o volverá a tus ahorros.','The account is under '+least+'. Fill it before the next Share-out or it goes back to your savings.')));
 if(v.last){const d=el('details');d.append(el('summary',tr('Último Reparto: ','Last Share-out: ')+(v.last.net<0?'−':'+')+formatCoins(Math.abs(v.last.net))));const list=el('ul',null,'invest-list');for(const r of v.last.rows)list.append(el('li',loc(r.name)+': '+(r.pct>0?'+':'')+r.pct+'% · '+(r.bits<0?'−':'+')+formatCoins(Math.abs(r.bits))));d.append(list,el('p',tr('Décimo de la Casa: ','The Hall’s tenth: ')+formatCoins(v.last.hall)+tr(' · Agente: ',' · Agent: ')+formatCoins(v.last.fee),'muted'));if(v.last.letter)d.append(el('p','“'+loc(v.last.letter)+'”'));out.push(d)}
 if(b.available){
  const pick=(id,label,options)=>{const l=el('label',label),q=el('select');q.id=id;l.htmlFor=id;for(const [value,text] of options){const o=el('option',text);o.value=value;q.append(o)}q.disabled=locked;return [l,q]};
  const form=el('form',null,'invest-form');form.append(el('strong',v.registered?tr('Mover dinero (en Anclas)','Move money (in Anchors)'):tr('Abrir la cuenta (en Anclas)','Open the account (in Anchors)')));
  for(const x of v.books){const id='invest-'+x.id,l=el('label',loc(x.name)+' · '+tr(...tempers[x.temper])),i=el('input');l.htmlFor=id;i.id=id;i.type='number';i.min='0';i.max='9999999';i.step='1';i.inputMode='numeric';i.placeholder='0';i.disabled=locked;const row=el('div',null,'invest-row');row.append(l,i,el('small',loc(x.what),'muted'));form.append(row)}
  const [ol,op]=pick('investOp',tr('Qué hacer','What to do'),[['fund:savings',tr('Invertir desde mis ahorros','Invest from my savings')],['fund:purse',tr('Invertir desde mi bolsa','Invest from my purse')],...(v.registered?[['call:next',v.shareOutDay?tr('Sacar hoy, gratis','Take out today, free'):tr('Sacar en el próximo Reparto, gratis','Take out at the next Share-out, free')],...(v.shareOutDay?[]:[['call:now',tr('Sacar ya: pierdes 1 de cada 10 y tarda 10 días','Take out now: lose 1 in 10, takes 10 days')]])]:[])]);
  const go=el('button',tr('Revisar','Review'));go.type='submit';go.disabled=locked;const note=el('p',null,'muted');note.setAttribute('role','status');form.append(ol,op,go,note);form.oninput=resetBankReview;
  form.onsubmit=e=>{e.preventDefault();resetBankReview();if(busy||pending)return;
   const n=v.books.map(x=>Number($('invest-'+x.id).value||0)),total=n.reduce((q,w)=>q+w,0)*100,say=t=>{note.textContent=t},[kind,from]=op.value.split(':');
   if(!n.every(w=>Number.isSafeInteger(w)&&w>=0)||!total)return say(tr('Escribe cuántas Anclas en al menos un cuaderno.','Type how many Anchors in at least one book.'));
   if(kind==='fund'){
    if(v.books.some((x,i)=>n[i]&&x.bits+n[i]*100<v.leastBookBits))return say(tr('Cada cuaderno que elijas necesita al menos '+each+'.','Each book you choose needs at least '+each+'.'));
    if(v.investedBits+total<v.leastBits)return say(tr('Hacen falta al menos '+least+' en total.','At least '+least+' in total are needed.'));
    if(total>(from==='savings'?b.balanceBits:view.purse.bits))return say(from==='savings'?tr('No tienes tanto en tus ahorros.','You do not have that much in savings.'):tr('No llevas tanto en la bolsa.','You are not carrying that much.'));
   }else if(v.books.some((x,i)=>n[i]*100>x.bits-(from==='next'?x.leaving:0)))return say(tr('No tienes tanto en ese cuaderno.','You do not have that much in that book.'));
   say('');bankPreview('bank:investment:'+op.value+':'+n.join('.'),op.selectedOptions[0].textContent+' · '+formatCoins(total));$('bankPreview').scrollIntoView({block:'center'});
  };out.push(form);
  if(v.registered){
   const f=el('form',null,'invest-form'),edge=x=>x.book?loc(v.books.find(q=>q.id===x.book).name):tr('el cuaderno que elijas','any book you choose');
   const [al,as]=pick('investAgent',tr('Agente (1 Ancla al mes, y te escribe cartas)','Agent (1 Anchor a month, and writes you letters)'),[['none',tr('Sin agente','No agent')],...v.agents.map(x=>[x.id,loc(x.name)+' · '+edge(x)])]);as.value=v.agent?.id||'none';
   const [bl,bs]=pick('investAgentBook',tr('Cuaderno para Borrón','Book for Blot'),v.books.filter(x=>x.id!=='bold').map(x=>[x.id,loc(x.name)]));if(v.agent?.book)bs.value=v.agent.book;const show=()=>{bl.hidden=bs.hidden=as.value!=='blot'};as.onchange=show;show();
   const ok=el('button',tr('Revisar agente','Review agent'));ok.type='submit';ok.disabled=locked;f.append(al,as,bl,bs,ok);
   f.onsubmit=e=>{e.preventDefault();resetBankReview();if(busy||pending||as.value===(v.agent?.id||'none')&&(as.value!=='blot'||bs.value===v.agent?.book))return;bankPreview('bank:investment:agent:'+as.value+(as.value==='blot'?':'+bs.value:''),as.selectedOptions[0].textContent);$('bankPreview').scrollIntoView({block:'center'})};out.push(f);
  }
 }
 root.replaceChildren(...out);
}
// Houses, workshops and hulls: what the player owns and what is for sale here. The server counts everything.
let holdingsKey='',holdingChoiceId=null;
function resetHolding(){holdingChoiceId=null;set('holdingsPreview','');$('holdingsConfirm').hidden=true;$('holdingsCancel').hidden=true}
function holdingPreview(id,text){holdingChoiceId=id;set('holdingsPreview',text);$('holdingsConfirm').hidden=false;$('holdingsCancel').hidden=false;$('holdingsPreview').scrollIntoView({block:'center'})}
function renderHoldings(locked){
 const v=view?.properties,show=Boolean(v&&(v.list.length||v.offers.length));$('holdingsPanel').hidden=!show;if(!show)return;
 set('holdingsTitle',tr('Propiedades','Property')+(v.list.length?' · '+v.list.length:''));
 set('holdingsInfo',tr('Lo que ganan tus casas, talleres y barcos llega a tus ahorros cada Monedía, a mediodía.','What your houses, workshops and ships earn reaches your savings each Coinsday, at noon.')+(v.docks?tr(' En Ventoro, los barcos se compran en los Muelles del Centinela.',' In Goldwind, ships are bought at the Sentinel Docks.'):''));
 set('holdingsConfirm',tr('Confirmar','Confirm'));set('holdingsCancel',tr('Cancelar','Cancel'));$('holdingsConfirm').disabled=locked;
 const key=[save?.id,save?.version,lang,locked].join(':');if(key===holdingsKey)return;holdingsKey=key;resetHolding();
 const out=[],month=n=>formatCoins(n)+tr(' al mes',' a month'),button=(text,go)=>{const b=el('button',text);b.type='button';b.disabled=locked;b.onclick=()=>{if(!busy&&!pending)go()};return b};
 for(const h of v.list){
  const card=el('div',null,'holding'),own=h.ship?.command,use=own?h.ship.run?tr('comercia por su cuenta','trading on its own'):tr('a tu mando','under your command'):h.type==='hull'?tr('navega para ti','sails for you'):h.use==='own'?tr('es tu casa','your home'):h.use==='run'?loc(h.trade.name):tr('en alquiler','let');
  card.append(el('strong',own?h.ship.name+' · '+loc(h.name):loc(h.name)),el('p',(h.here||!h.place||h.ship?.run?'':loc(h.place)+' · ')+use+(h.use==='own'?'':' · '+(h.type==='hull'||h.use==='run'?tr('un mes corriente: ','an ordinary month: '):'')+month(h.monthBits)),'muted'));
  if(h.lastBits!==null&&h.use!=='own')card.append(el('p',tr('Último Monedía: ','Last Coinsday: ')+(h.lastBits?'+':'')+formatCoins(h.lastBits),'muted'));
  if(h.owedBits)card.append(el('p',tr('Reparaciones pendientes: ','Repairs owed: ')+formatCoins(h.owedBits)+(own?tr(' (no puede zarpar así)',' (it cannot sail like this)'):tr(' (salen de lo que gane)',' (out of what it earns)'))));
  if(h.ship)shipCard(card,h,v,{button,month,locked});
  if(h.here){const row=el('div',null,'holding-actions');
   if(h.type==='house'){if(h.use!=='let')row.append(button(tr('Alquilarla','Let it'),()=>holdingPreview('holding:use:'+h.id+':let',tr('Poner en alquiler: ','Let: ')+loc(h.name))));
    if(h.use!=='own')row.append(button(tr('Vivir ahí','Live there'),()=>holdingPreview('holding:use:'+h.id+':own',tr('Será tu casa y no dará alquiler: ','It will be your home and bring no rent: ')+loc(h.name))));
    if(h.workshop){const q=el('select');q.disabled=locked;q.setAttribute('aria-label',tr('Abrir un negocio','Open a business'));for(const t of [{id:'',name:{es:'Negocio…',en:'Business…'}},...v.trades.filter(t=>t.id!==h.trade?.id)]){const o=el('option',loc(t.name));o.value=t.id;q.append(o)}q.onchange=()=>{if(q.value)holdingPreview('holding:use:'+h.id+':run:'+q.value,tr('Abrir en tu taller: ','Open in your workshop: ')+q.selectedOptions[0].textContent)};row.append(q)}}
   row.append(button(tr('Vender por ','Sell for ')+formatCoins(h.sellBits),()=>holdingPreview('holding:sell:'+h.id,tr('Vender: ','Sell: ')+loc(h.name)+' · '+formatCoins(h.sellBits))));card.append(row)}
  else if(!h.ship?.run)card.append(el('p',tr('Para venderla o cambiarla tienes que estar allí.','You must be there to sell or change it.'),'muted'));
  out.push(card);
 }
 if(v.offers.length&&!v.full){const d=el('details'),savings=view.banking?.balanceBits||0;d.open=!v.list.length;d.append(el('summary',tr('En venta aquí','For sale here')));
  for(const k of v.offers){const card=el('div',null,'holding'),row=el('div',null,'holding-actions');
   card.append(el('strong',loc(k.name)),el('p',formatCoins(k.price)+' · '+(k.type==='hull'?tr('un mes corriente deja ','an ordinary month leaves '):tr('se alquila en ','lets at '))+month(k.monthBits)+tr(' · se paga sola en unos ',' · pays for itself in about ')+Math.ceil(k.price/k.monthBits)+tr(' meses',' months')+(k.tradeBits?tr(' · con capitán que comercie, unas ',' · with a captain trading, about ')+month(k.tradeBits)+tr(' limpias',' clean'):'')+(k.workshop?tr(' · puedes abrir un negocio',' · you can open a business'):''),'muted'));
   if(view.purse.bits>=k.price)row.append(button(tr('Comprar con mi bolsa','Buy from my purse'),()=>holdingPreview('holding:buy:'+k.id+':purse',tr('Comprar: ','Buy: ')+loc(k.name)+' · '+formatCoins(k.price))));
   if(savings>=k.price)row.append(button(tr('Comprar con mis ahorros','Buy from my savings'),()=>holdingPreview('holding:buy:'+k.id+':savings',tr('Comprar: ','Buy: ')+loc(k.name)+' · '+formatCoins(k.price))));
   card.append(row.childElementCount?row:el('p',tr('No te alcanza todavía.','You cannot afford it yet.'),'muted'));d.append(card)}
  out.push(d)}
 $('holdingsBody').replaceChildren(...out);
}
// The player's own ship: name, crew, captain, hold and the quay's prices. Every figure comes from the server.
function shipCard(card,h,v,{button,month,locked}){
 const x=h.ship,savings=view.banking?.balanceBits||0,purse=view.purse.bits,note=t=>card.append(el('p',t,'muted')),row=()=>{const r=el('div',null,'holding-actions');card.append(r);return r},order=(op,rest='')=>'holding:ship:'+op+':'+h.id+rest;
 const naming=(op,label,ask)=>{const f=el('form',null,'holding-actions'),i=el('input'),b=el('button',label);i.type='text';i.maxLength=30;i.disabled=locked;i.placeholder=tr('Nombre del barco','Name of the ship');i.setAttribute('aria-label',tr('Nombre del barco','Name of the ship'));b.type='submit';b.disabled=locked;f.append(i,b);f.onsubmit=e=>{e.preventDefault();const n=i.value.replace(/[:"“”«»<>{}\[\]|*_]/g,'').replace(/\s+/g,' ').trim();if(n.length>1&&!busy&&!pending)holdingPreview(order(op,':'+n),ask+n)};return f};
 const payers=(r,label,op,rest,bits)=>{if(purse>=bits)r.append(button(label+' '+formatCoins(bits)+tr(' de mi bolsa',' from my purse'),()=>holdingPreview(order(op,rest+':purse'),label+' '+formatCoins(bits))));if(savings>=bits)r.append(button(label+' '+formatCoins(bits)+tr(' de mis ahorros',' from my savings'),()=>holdingPreview(order(op,rest+':savings'),label+' '+formatCoins(bits))));if(purse<bits&&savings<bits)r.append(el('p',tr('Te falta para pagar ','You are short of ')+formatCoins(bits),'muted'))};
 if(!x.command){if(h.here){note(tr('También puedes tomar el mando: le pones nombre, el camarote es tuyo y viajas y comercias en él. La gente cobra solo los días de viaje. Tripulación: ','You can also take command: name it, have its cabin, travel and trade in it. People are paid only for days at sea. Crew: ')+month(x.crewBits)+tr('. Con capitán, además: ','. With a captain, also: ')+month(x.captainBits)+tr('. Bodega: ','. Hold: ')+x.hold+'.');card.append(naming('take',tr('Tomar el mando','Take command'),tr('Dejará de ganar por su cuenta y quedará a tu mando con el nombre ','It will stop earning by itself and be under your command, named ')))}return}
 note(tr('Tripulación: ','Crew: ')+(x.crew?x.hands+' · '+month(x.crewBits)+tr(', solo en viaje',', only at sea'):tr('sin contratar','none signed')));note(tr('Capitán: ','Captain: ')+(x.captain?loc(x.captain)+' · '+month(x.captainBits):tr('tú','you')));
 if(x.wagesBits)note(tr('Sueldos por pagar: ','Wages due: ')+formatCoins(x.wagesBits));
 if(x.run){const q=x.run,who=loc(x.captain);
  note(q.to?tr('En el mar, rumbo a ','At sea, bound for ')+loc(q.to)+tr('. Llega en ','. Due in ')+q.days+tr(q.days===1?' día.':' días.',q.days===1?' day.':' days.'):tr('En puerto: ','In port: ')+loc(q.at)+'.');
  note(tr('Caja: ','Chest: ')+formatCoins(q.fundBits)+' · '+tr('Te ha enviado: ','Sent to you so far: ')+formatCoins(q.madeBits));
  for(const c of x.cargo)note(c.lots+' × '+loc(c.name));
  if(q.back)note(tr('Tiene orden de volver a ','It has orders to return to ')+loc(q.back)+'.');else{const w=row();w.append(button(tr('Que vuelva','Call it back'),()=>holdingPreview(order('recall'),tr('Que ','Tell ')+who+tr(' traiga de vuelta el barco. Al llegar, la caja regresa a tus ahorros.',' to bring the ship back. On arrival the chest returns to your savings.'))))}
  return}
 card.append(el('p',tr('Bodega: ','Hold: ')+x.used+tr(' de ',' of ')+x.hold));
 if(!h.here){for(const c of x.cargo)note(c.lots+' × '+loc(c.name));return}
 const people=row();
 if(!x.crew)people.append(button(tr('Contratar tripulación · ','Sign a crew · ')+month(x.crewBits),()=>holdingPreview(order('crew'),tr('Contratar tripulación: ','Sign a crew: ')+month(x.crewBits))));else people.append(button(tr('Despedir a la tripulación','Pay off the crew'),()=>holdingPreview(order('dismiss',':crew'),tr('Despedir a la tripulación','Pay off the crew'))));
 if(!x.captain)people.append(button(tr('Contratar capitán · ','Hire a captain · ')+month(x.captainBits),()=>holdingPreview(order('captain'),tr('Contratar capitán: ','Hire a captain: ')+month(x.captainBits))));else people.append(button(tr('Despedir a ','Let go ')+loc(x.captain),()=>holdingPreview(order('dismiss',':captain'),tr('Despedir a ','Let go ')+loc(x.captain))));
 if(!x.captain&&x.seafarers.length){note(tr('Conocen el mar y están aquí:','They know the sea and are here:'));const w=row();for(const n of x.seafarers)w.append(button(tr('Pedírselo a ','Ask ')+loc(n.name),()=>holdingPreview(order('captain',':'+n.key),loc(n.name)+tr(' al mando, por ',' as captain, for ')+month(x.captainBits))))}
 if(x.wagesBits)payers(row(),tr('Pagar sueldos:','Pay wages:'),'wages','',x.wagesBits);
 if(h.owedBits)payers(row(),tr('Reparar:','Repair:'),'repair','',h.owedBits);
 const lots=(max,c)=>{const i=el('input');i.type='number';i.min='1';i.max=String(max);i.value='1';i.inputMode='numeric';i.disabled=locked;i.setAttribute('aria-label',tr('Cantidad: ','Amount: ')+loc(c.name));return i},count=(i,max)=>Math.max(1,Math.min(max,Math.floor(Number(i.value)||1)));
 if(x.cargo.length){card.append(el('strong',tr('En la bodega','In the hold')));for(const c of x.cargo){note(c.lots+' × '+loc(c.name)+' · '+tr('costó ','cost ')+formatCoins(c.costBits)+(c.saleBits?tr(' · aquí dan por todo ',' · all of it fetches here ')+formatCoins(c.saleBits):tr(' · aquí nadie lo compra',' · nobody buys it here')));if(c.saleBits){const r=row(),i=lots(c.lots,c);if(c.lots>1)r.append(i);if(c.lots>1)r.append(button(tr('Vender esa cantidad','Sell that many'),()=>{const n=count(i,c.lots);holdingPreview(order('unload',':'+c.id+':'+n),tr('Vender: ','Sell: ')+n+' × '+loc(c.name))}));r.append(button(tr('Vender todo','Sell all'),()=>holdingPreview(order('unload',':'+c.id+':'+c.lots),tr('Vender: ','Sell: ')+c.lots+' × '+loc(c.name)+' · '+formatCoins(c.saleBits))))}}}
 // The captain's own ideas: one tap loads, sails and sells.
 const ideas=(view.actions||[]).filter(a=>a.id.startsWith('voyage:'+h.id+':'));
 if(ideas.length){card.append(el('strong',x.captain?loc(x.captain)+tr(' propone',' proposes'):tr('Viajes que convienen','Voyages worth making')));for(const a of ideas){const w=row(),b=button(loc(a.label).replace(/^[^:]*?(?:propone|proposes|comercio a|voyage to) /u,''),()=>holdingPreview(a.id,loc(a.label)+tr('. Se carga, viajas a bordo y se vende al llegar.','. The hold is filled, you travel aboard and it is sold on arrival.')));if(!a.available){b.disabled=true;b.append(el('small',loc(actionReasons[a.reason]||a.reason),'action-reason'))}w.append(b)}}
 if(x.captain&&x.chest&&!h.owedBits&&(x.chest.near||x.chest.far)){card.append(el('strong',tr('Dejárselo a ','Leave it to ')+loc(x.captain)));note(tr('Se lleva el barco, elige puertos y comercia mientras tú haces tu vida. Lo que gane llega a tus ahorros, menos su décimo.','They take the ship, choose the ports and trade while you live your life. What it earns reaches your savings, less their tenth.'));
  const w=row(),f=el('input');f.type='number';f.min='1';f.inputMode='numeric';f.disabled=locked;f.setAttribute('aria-label',tr('Caja, en Olas','Chest, in Bits'));f.value=String((x.chest.near||x.chest.far).chest);w.append(f);
  const go=(reach,label)=>button(label,()=>{const n=Math.floor(Number(f.value));if(!(n>0))return;const from=savings>=n?'savings':purse>=n?'purse':null;holdingChoiceId=null;if(!from){set('holdingsPreview',tr('No tienes tanto.','You do not have that much.'));return}holdingPreview(order('trade',':'+reach+':'+n+':'+from),label+tr('. Caja: ','. Chest: ')+formatCoins(n)+(from==='savings'?tr(', de tus ahorros',', from your savings'):tr(', de tu bolsa',', from your purse')))});
  note(tr('La caja es el dinero para comprar carga, en Olas. Vuelve a ti cuando el barco regresa.','The chest is the money to buy cargo, in Bits. It returns to you when the ship does.'));const gives=q=>tr(': deja unas ',': about ')+formatCoins(q.month)+tr(' limpias al mes',' clean a month');if(x.chest.near)w.append(go('near',tr('Cerca de casa','Close to home')+gives(x.chest.near)));if(x.chest.far&&(!x.chest.near||x.chest.far.month>x.chest.near.month))w.append(go('far',tr('Donde más se gane','Wherever pays best')+gives(x.chest.far)));if(v.list.some(q=>q.id!==h.id&&q.ship?.run))note(tr('Todos tus barcos venden en el mismo mercado: la cifra es lo que añade este.','All your ships sell in the same market: the figure is what this one adds.'));note(tr('Ya descontados sueldos, seguro y su décimo. Alquilado dejaría unas ','Wages, bond and their tenth already taken. Let, it would leave about ')+month(x.chest.let)+tr('. Un viaje largo tarda meses en dar su primera ganancia.','. A long voyage takes months to show its first profit.'))}
 if(x.captain&&x.crew&&x.chest&&!x.chest.near&&!x.chest.far)note(tr('Ahora mismo, dejárselo a ','Right now, leaving it to ')+loc(x.captain)+tr(' no rendiría más que alquilarlo, por el dinero disponible o por el puerto. Por eso no se ofrece.',' would not bring more than letting it, for the money at hand or the port. That is why it is not offered.'))
 if(x.market.length){const d=el('details');d.append(el('summary',tr('Carga a la venta en este puerto','Cargo for sale in this port')));for(const g of x.market){d.append(el('p',loc(g.name)+' · '+formatCoins(g.priceBits)+' · '+tr('ocupa ','takes ')+g.space));if(!g.most)continue;const r=el('div',null,'holding-actions'),i=lots(g.most,g);r.append(i);for(const [from,have,label] of [['purse',purse,tr('Con mi bolsa','From my purse')],['savings',savings,tr('Con mis ahorros','From my savings')]])if(have>=g.priceBits)r.append(button(label,()=>{const n=Math.min(count(i,g.most),Math.floor(have/g.priceBits));i.value=n;holdingPreview(order('load',':'+g.id+':'+n+':'+from),tr('Cargar: ','Load: ')+n+' × '+loc(g.name)+' · '+formatCoins(n*g.priceBits))}));d.append(r)}card.append(d)}
 note(tr('Para zarpar, elige el destino en Moverte y explorar, o escribe adónde vas.','To set sail, choose where under Travel & explore, or write where you are going.')+(x.coastal?tr(' Un balandro solo hace travesías de hasta 10 días.',' A sloop only makes crossings of up to 10 days.'):''));
 const more=el('details');more.append(el('summary',tr('Nombre y destino del barco','Name and future of the ship')),naming('name',tr('Cambiar el nombre','Rename it'),tr('Se llamará ','It will be called ')));const last=el('div',null,'holding-actions');last.append(button(tr('Que vuelva a navegar por su cuenta','Let it sail for you again'),()=>holdingPreview('holding:use:'+h.id+':let',tr('Dejas el mando de ','You give up command of ')+x.name)));more.append(last);card.append(more);
}
// Days let go by. The server works out every plan; this only shows it.
let daysPick={what:'rest',key:5,skill:null,who:null};
const daysReasons={busy:['Primero termina lo que está pasando.','Finish what is going on first.'],state:['No puedes hacerlo ahora.','You cannot do that now.'],law:['La ley espera tu respuesta.','The law is waiting for your answer.'],no_bed:['Aquí no hay dónde quedarse varios días. Ve a una población.','There is nowhere to stay for days here. Go to a town.'],purse:['Tu bolsa no alcanza para una cama. Trabajando, la cama va incluida.','Your purse does not cover a bed. With work, the bed is included.'],debt:['Una deuda vence en menos de una hora.','A debt is due within the hour.'],mastered:['En esa habilidad, la práctica ya dio todo lo que puede dar.','Practice has given all it can in that skill.'],nobody:['No tienes a nadie contigo.','Nobody is with you.'],no_feast:['No hay ninguna fiesta cerca.','No feast is near.']};
function renderDays(locked){
 const v=view?.downtime;$('daysPanel').hidden=!v;$('daysShortcut').hidden=!v;if(!v)return;
 set('daysTitle',tr('Dejar pasar los días','Let the days go by'));set('daysShortcut',tr('Dejar pasar los días','Let the days go by'));$('daysShortcut').disabled=busy||!!pending;
 set('daysInfo',tr('Elige en qué se te van los días. Desde el tercero puede pasar algo, bueno o malo. El tiempo se detiene antes si vence una deuda o se acaba el dinero para la cama.','Choose where the days go. From the third on something may happen, good or bad. Time stops early if a debt falls due or the money for a bed runs out.'));
 $('daysBlocked').hidden=!v.blocked;$('daysForm').hidden=!!v.blocked;if(v.blocked){set('daysBlocked',loc(daysReasons[v.blocked]||daysReasons.state));return}
 set('daysWhatLabel',tr('¿En qué los ocupas?','How do you spend them?'));set('daysUntilLabel',tr('¿Cuánto tiempo?','How long?'));
 const chip=(text,on,go)=>{const b=el('button',text);b.type='button';b.disabled=locked;b.setAttribute('aria-pressed',String(on));b.onclick=()=>{go();renderDays(locked)};return b},fill=(id,out)=>$(id).replaceChildren($(id).querySelector('legend'),...out);
 const kinds=[['rest',tr('Descansar','Rest')],['work',tr('Trabajar como ','Work as ')+loc(v.wage.name)],['train',tr('Entrenar una habilidad','Practise a skill')],['with',tr('Pasar tiempo con alguien','Spend time with someone')],['rumors',tr('Buscar rumores','Gather rumors')],['revel',tr('Irme de parranda','Go carousing')]].filter(([k])=>k!=='with'||v.people.length);
 if(!kinds.some(([k])=>k===daysPick.what))daysPick.what='rest';
 fill('daysWhat',kinds.map(([k,text])=>chip(text,daysPick.what===k,()=>daysPick.what=k)));
 const training=daysPick.what==='train',company=daysPick.what==='with',options=training?v.skills.filter(x=>x.next):company?v.people:[];
 $('daysTarget').hidden=!options.length;
 if(options.length){
  const key=training?'skill':'who';if(!options.some(x=>x.id===daysPick[key]))daysPick[key]=options[0].id;
  set('daysTargetLabel',training?tr('¿Cuál?','Which one?'):tr('¿Con quién?','With whom?'));
  $('daysPick').replaceChildren(...options.map(x=>{const o=el('option',training?loc(CHECKS[x.id].label)+' · '+x.days+'/'+x.next+tr(' días para +1',' days to +1'):loc(x.name));o.value=x.id;return o}));
  $('daysPick').value=daysPick[key];$('daysPick').disabled=locked;$('daysPick').onchange=()=>{daysPick[key]=$('daysPick').value;renderDays(locked)};
 }
 const name=k=>k==='coinsday'?tr('Hasta el Monedía','Until Coinsday'):k==='feast'?tr('Hasta la próxima fiesta','Until the next feast'):k+' '+(k===1?tr('día','day'):tr('días','days'))+(k===10?tr(' (una jornada)',' (a Cycle)'):k===36?tr(' (un mes)',' (a month)'):'');
 fill('daysUntil',v.plans.filter(x=>x.what===daysPlanKind()).map(x=>chip(name(x.key),x.key===daysPick.key,()=>daysPick.key=x.key)));
 const x=v.plans.find(x=>x.what===daysPlanKind()&&x.key===daysPick.key),stop=x.stop?.kind==='debt'?tr('Paras ese día: vence lo que le debes a ','You stop that day: it is due to ')+loc(x.stop.name)+' ('+formatCoins(x.stop.bits)+').':x.stop?tr('Hasta ahí te alcanza el dinero para la cama.','That is as far as your money for a bed goes.'):'';
 set('daysPreview',x.reason?loc(daysReasons[x.reason]||daysReasons.state):[tr('Llegas al ','You reach ')+clockText(x.end)+'.',daysPick.key==='feast'&&v.feast?loc(v.feast.name)+'.':'',x.earn?tr('Ganas ','You earn ')+formatCoins(x.earn)+tr(', con cama y comida.',', bed and board included.'):x.cost?(daysPlanKind()==='revel'||daysPlanKind()==='rumors'?tr('Cama y bebidas: ','Beds and drinks: '):tr('Cama: ','Beds: '))+formatCoins(x.cost)+'.':x.home?tr('Duermes en casa, gratis.','You sleep at home, free.'):'',daysGain(x),stop].filter(Boolean).join(' '));
 set('daysNoteLabel',tr('Qué haces esos días (opcional, para el DM)','What you do those days (optional, for the GM)'));$('daysNote').placeholder=tr('Ej.: entreno con Nell y busco rumores','E.g. I train with Nell and look for rumors');
 set('daysGo',tr('Pasar los días','Let them go by'));set('daysTell',tr('Que lo cuente el DM','Have the GM tell it'));for(const id of ['daysGo','daysTell','daysNote'])$(id).disabled=locked||id!=='daysNote'&&!!x.reason;
 set('daysCost',tr('«Pasar los días» es gratis: solo te da las cuentas. «Que lo cuente el DM» usa un turno normal.','“Let them go by” is free and only gives you the accounts. “Have the GM tell it” uses an ordinary turn.'));
}
const daysPlanKind=()=>daysPick.what==='train'||daysPick.what==='with'?'rest':daysPick.what;
const daysChoice=()=>'downtime:'+daysPick.key+':'+(daysPick.what==='train'?'train:'+daysPick.skill:daysPick.what==='with'?'with:'+daysPick.who:daysPick.what);
function daysGain(x){
 const d=x.worked||0,v=view.downtime;
 if(daysPick.what==='train'){const k=v.skills.find(s=>s.id===daysPick.skill);return k?loc(CHECKS[k.id].label)+': '+(k.days+d>=k.next?tr('subes a +','you reach +')+(k.next===10&&k.days+d>=30?2:k.next===10?1:2)+tr(' por la práctica.',' from practice.'):Math.min(k.next,k.days+d)+'/'+k.next+tr(' días para el siguiente +1.',' days towards the next +1.')):''}
 if(daysPick.what==='with')return d>=3?tr('Se acercan: hasta +','You grow closer: up to +')+Math.min(2,Math.floor(d/3))+tr(' de afecto',' affection')+(d>=5?tr(' y +',' and +')+Math.min(2,Math.floor(d/5))+tr(' de confianza',' trust'):'')+'.':tr('Con tres días o más, se nota.','From three days on, it shows.');
 if(daysPick.what==='rumors')return d>=2?tr('Oyes hasta ','You hear up to ')+Math.min(4,Math.floor(d/2))+tr(d<4?' rumor nuevo del Atlas.':' rumores nuevos del Atlas.',d<4?' new rumor from the Atlas.':' new rumors from the Atlas.'):tr('En un día no se oye nada nuevo.','One day is too short to hear anything new.');
 if(daysPick.what==='revel')return tr('Tu nombre puede sonar mejor, o puedes despertar con un moretón.','Your name may gain by it, or you may wake up with a bruise.');
 return '';
}
function daysWords(){
 const {what,key}=daysPick,es=lang==='es',work=what==='work',person=what==='with'?view.downtime.people.find(n=>n.id===daysPick.who):null,skill=what==='train'?loc(CHECKS[daysPick.skill].label):'',note=$('daysNote').value.trim().replace(/[*"“”«»¿?]/gu,'');
 const span=key==='coinsday'?es?'hasta el Monedía':'until Coinsday':key==='feast'?es?'hasta la próxima fiesta':'until the next feast':(es?'':'for ')+key+' '+(key===1?es?'día':'day':es?'días':'days');
 const verb=es?{work:'Trabajo',rest:'Descanso',with:'Descanso',train:'Entreno '+skill,rumors:'Busco rumores',revel:'Me voy de parranda'}[what]:{work:'I work',rest:'I rest',with:'I rest',train:'I practice '+skill,rumors:'I gather rumors',revel:'I party'}[what];
 return '*'+verb+' '+(es&&typeof key==='number'&&!['work','rest','with'].includes(what)?'durante ':'')+span+(person?(es?' con ':' with ')+loc(person.name):'')+(note?'. '+note:'')+'*';
}
function renderBank(locked){
 renderDays(locked);
 renderHoldings(locked);
 const b=view?.banking;if(!b){$('bankPanel').hidden=true;$('bankShortcut').hidden=true;return}
 const show=b.available||b.opened||b.investment?.registered;
 $('bankPanel').hidden=!show;$('bankShortcut').hidden=!show;
 set('bankTitle',tr('Banco · Los Tesoreros','Bank · Reckoners’ Hall'));
 set('bankShortcut',tr('Banco','Bank')+(b.opened?' · '+formatCoins(b.balanceBits):''));
 set('bankBalance',b.opened?tr('Ahorros: ','Savings: ')+formatCoins(b.balanceBits):tr('Sin cuenta abierta','No account opened'));
 set('bankInfo',b.available?tr('Deposita o retira oro en el mostrador. El capital se guarda por separado; aún no se calcula rendimiento ni comisión.','Deposit or withdraw at the counter. Principal is held separately; interest and fees are not yet simulated.'):tr('Regresa al distrito bancario de Ventoro para depositar, retirar o cambiar monedas.','Return to Goldwind’s banking quarter to deposit, withdraw or exchange coins.'));
 const investment=b.investment;
 $('investmentAccount').hidden=!investment;
 if(investment){
  renderInvestment(b,investment,locked);
 }
 $('bankControls').hidden=!b.available;
 set('bankOperationLabel',tr('Operación','Transaction'));$('bankOperation').options[0].textContent=tr('Depositar','Deposit');$('bankOperation').options[1].textContent=tr('Retirar','Withdraw');
 set('bankAmountLabel',tr('Importe','Amount'));coinUnits.forEach((unit,i)=>{$('bankUnit').options[i].textContent=unit[2][lang==='es'?0:1]});
 set('bankReview',tr('Revisar operación','Review transfer'));set('coinExchangeTitle',tr('Cambiar denominaciones','Exchange denominations'));set('coinReview',tr('Revisar cambio','Review exchange'));
 bankCoinFields.forEach(([,id],i)=>set(id+'Label',coinUnits[i][2][lang==='es'?0:1]));
 set('bankConfirm',tr('Confirmar','Confirm'));set('bankCancel',tr('Cancelar','Cancel'));
 for(const id of ['bankOperation','bankAmount','bankUnit','bankReview','coinOrsals','coinAnchors','coinTides','coinBits','coinReview','bankConfirm','bankCancel'])$(id).disabled=locked||!b.available;
 if(b.available&&bankFormVersion!==save?.id+':'+save?.version){
  bankFormVersion=save?.id+':'+save?.version;resetBankReview();$('bankAmount').value='';$('bankOperation').value='deposit';$('bankUnit').value='1000';
  bankCoinFields.forEach(([key,id])=>{$(id).value=b.coins[key]});
 }
 if(b.available)updateCoinValue();
}

function renderPurse(){
 if(!view?.purse)return;
 // Once the very coins are tracked, they are the purse. The unit picker only says what they are worth.
 const real=view.purse.coins,worth=formatCoins(view.purse.bits,purseUnit),shown=real?physicalCoinText(real):worth;
 set('bits',shown);set('hudCoins',shown);
 $('bits').title=formatCoins(view.purse.bits,1);
 $('purseUnit').value=String(purseUnit);
 for(const n of document.querySelectorAll('.purse-unit-label'))n.textContent=real?tr('Ver a cuánto equivale en','Show what it is worth in'):t('purseDisplay');
 $('physicalCoins').hidden=!real;
 if(real)set('physicalCoins',tr('Equivale a ','Worth ')+worth);
 const kept=(view.credit||[]).map(t=>loc(t.name)+': '+formatCoins(t.bits)).join(' · ');if(kept){$('physicalCoins').hidden=false;set('physicalCoins',(real?tr('Equivale a ','Worth ')+worth+'. ':'')+tr('A tu favor con ','In your favor with ')+kept)}
}

const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n};
function btn(label,fn,disabled=false,cls=''){const b=el('button',label,cls);b.type='button';b.disabled=disabled;b.onclick=fn;return b}
function textList(id,rows,empty=tr('Nada todavía.','Nothing yet.')){const root=$(id);root.replaceChildren();if(!rows.length){root.append(el('p',empty,'muted'));return}for(const row of rows)root.append(row)}
function line(title,detail){const n=el('div',null,'line');n.append(el('strong',title));if(detail)n.append(el('small',detail));return n}
function asset(path){return typeof path==='string'&&/^assets\/[A-Za-z0-9_./-]+\.(webp|png|jpg|jpeg|woff)$/i.test(path)&&!path.split('/').includes('..')?'/'+path:null}
function safeAuth(path){if(typeof path!=='string')return null;try{const u=new URL(path,location.origin);return u.origin===location.origin&&u.pathname.startsWith('/auth/')?u.pathname+u.search:null}catch{return null}}
class ApiError extends Error{constructor(status,code,detail={}){super(code);this.status=status;this.code=code;this.detail=detail}}
async function api(path,method='GET',body){const options={method,credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}};if(body!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(body)}const r=await fetch('/api/solo/'+path,options);if(r.status===204)return null;let data;try{data=await r.json()}catch{throw new ApiError(r.status,'invalid_response')}if(!r.ok)throw new ApiError(r.status,data.error||(r.status>=500?'server_cut':'unknown_error'),data);return data}
// The provider's own answer, sent by the server to the owner alone.
function providerLine(p){return [p.status,p.code||p.type,p.code&&p.type&&p.type!==p.code?p.type:null,p.model,p.message&&'«'+p.message+'»',p.requestId&&'ID '+p.requestId].filter(Boolean).join(' · ')}
function limitAdvice(code){
 if(code==='project_spend_limit_exceeded')return tr('Para ti: es el tope del PROYECTO en OpenAI, aparte del de la organización. Cámbialo en Project > Limits.','For you: this is the PROJECT limit in OpenAI, apart from the organization one. Change it in Project > Limits.');
 if(code==='api_key_spend_limit_exceeded')return tr('Para ti: es el tope de la CLAVE de API. Cámbialo en esa clave, en OpenAI.','For you: this is the limit of the API KEY. Change it on that key in OpenAI.');
 if(code==='organization_spend_limit_exceeded')return tr('Para ti: es el tope de la ORGANIZACIÓN en OpenAI (Organization > Limits). Si lo acabas de quitar, puede tardar en aplicarse.','For you: this is the ORGANIZATION limit in OpenAI (Organization > Limits). If you have just removed it, it may take a while to apply.');
 return tr('Para ti: OpenAI indica un tope de gasto, no falta de saldo. Revisa los de la organización, el proyecto y la clave.','For you: OpenAI reports a spend limit, not an empty balance. Check those of the organization, the project and the key.');
}
function error(err){if(err?.detail?.quotas&&session){session.quotas=err.detail.quotas;renderBudget()}const messages={ship_away:tr('El barco está comerciando por su cuenta. Primero hazlo volver.','The ship is away trading. Call it back first.'),ship_no_trade:tr('Con esa caja ningún viaje dejaría ganancia, así que el barco no sale. Prueba con más dinero o con otro alcance.','With that chest no voyage would leave a profit, so the ship does not sail. Try more money or the other reach.'),ship_not_sailor:tr('Esa persona no está aquí o no conoce el mar lo bastante.','That person is not here or does not know the sea well enough.'),ship_no_captain:tr('Primero necesita a alguien al mando.','It needs a captain first.'),ship_no_crew:tr('Primero contrata tripulación.','Sign a crew first.'),ship_hurt:tr('El casco necesita antes su reparación.','The hull needs its repairs first.'),ship_name:tr('Elige un nombre de 2 a 30 letras que no tenga otro de tus barcos.','Choose a name of 2 to 30 letters that no other ship of yours has.'),ship_full:tr('No cabe en la bodega.','It does not fit in the hold.'),ship_loaded:tr('Primero vacía la bodega.','Empty the hold first.'),ship_wages:tr('Primero paga los sueldos que se deben.','Pay the wages that are due first.'),ship_no_buyer:tr('En este puerto nadie compra eso.','Nobody buys that in this port.'),downtime_unavailable:tr('No puedes dejar pasar los días ahora.','You cannot let the days go by now.'),holding_unavailable:tr('Eso no se puede hacer aquí ni ahora.','That cannot be done here and now.'),holding_far:tr('Tienes que estar en el lugar de la propiedad.','You must be where the property is.'),holding_full:tr('Ya tienes doce propiedades, que es el máximo.','You already own twelve properties, the maximum.'),holding_occupied:tr('Sal primero de la casa o del camarote.','Leave the house or the cabin first.'),holding_no_room:tr('Ya tienes seis lugares personales. Quita uno para vivir aquí.','You already have six personal places. Remove one to live here.'),holding_invalid:tr('Esa operación no es válida.','That is not a valid operation.'),bank_invest_minimum:tr('La cuenta necesita al menos 250 Anclas en total.','The account needs at least 250 Anchors in total.'),bank_invest_book:tr('Cada cuaderno necesita al menos 50 Anclas.','Each book needs at least 50 Anchors.'),contact_known:tr('Esa persona ya está en tu partida. Búscala en Relaciones.','That person is already in your save. Look under Relationships.'),contact_exists:tr('Ya tienes una conexión con ese nombre. Usa «Editar notas» en su ficha.','You already have a connection with that name. Use “Edit notes” on their card.'),contact_full:tr('Ya tienes seis conexiones, que es el máximo.','You already have six connections, the maximum.'),contact_atlas:tr('Esa persona del Atlas tiene vida propia y no puede ser una conexión.','That Atlas person has a life of their own and cannot be a connection.'),invalid_contact:tr('Revisa el nombre y las notas: las notas son obligatorias y admiten hasta 800 caracteres.','Check the name and notes: notes are required, up to 800 characters.'),invalid_note:tr('No se pudo guardar. Revisa las personas elegidas y que el texto no pase de 800 caracteres.','Could not save. Check the people chosen and keep the text under 800 characters.'),bank_unavailable:tr('La operación requiere estar en el distrito bancario de Ventoro, fuera de un lugar privado.','The transaction requires Goldwind’s banking quarter, outside a private location.'),bank_invalid_change:tr('Las monedas deben sumar exactamente tu saldo.','Coins must equal your exact purse balance.'),bank_insufficient_funds:tr('Fondos insuficientes o límite de saldo.','Insufficient funds or balance limit.'),bank_invalid_amount:tr('Importe no válido.','Invalid amount.'),narrator_boundary:tr('La escena queda en suspenso. Este turno no avanzó; puedes continuar desde el momento siguiente sin describir detalles.','The scene hangs in suspense. This turn did not advance; you can continue from the next moment without describing details.'),narrator_failed:tr('El servicio del DM no pudo responder. Este turno no se guardó; reintenta la misma acción.','The GM service could not respond. This turn was not saved; retry the same action.'),narrator_unreachable:tr('El DM está temporalmente desconectado. Reintenta la misma acción.','The GM is temporarily unreachable. Retry the same action.'),narrator_invalid:tr('El DM devolvió una respuesta que el juego no pudo usar. Tu turno no avanzó. Puedes reintentar o editar tu acción.','The game could not use the GM’s reply. Your turn did not advance. Retry or edit your action.'),narrator_rate_limited:tr('El proveedor de IA está limitando temporalmente las solicitudes. Tu turno no avanzó.','The AI provider is temporarily limiting requests. Your turn did not advance.'),narrator_provider_credit:tr('El DM se quedó sin saldo y hace una pausa. Tu turno no se gastó, tu partida está intacta y tu mensaje sigue aquí. Cuando se recargue el saldo, pulsa Reintentar.','The GM has run out of billing credit and is taking a pause. Your turn was not spent, your save is untouched and your message is still here. Once the balance is topped up, press Retry.')+(session?.admin?tr(' Para ti: OpenAI respondió que no hay crédito. Recárgalo allí; Kalvatar no necesita ningún cambio.',' For you: OpenAI reports no credit. Top it up there; Kalvatar needs no change.'):''),narrator_provider_limit:tr('El DM hace una pausa: su proveedor de IA detuvo las respuestas. Tu turno no se gastó y tu mensaje sigue aquí. Inténtalo más tarde.','The GM is pausing: its AI provider stopped the replies. Your turn was not spent and your message is still here. Try again later.')+(session?.admin?' '+limitAdvice(err?.detail?.provider?.code):''),narrator_provider_tier:tr('El DM hace una pausa: su proveedor de IA detuvo las respuestas. Tu turno no se gastó y tu mensaje sigue aquí. Inténtalo más tarde.','The GM is pausing: its AI provider stopped the replies. Your turn was not spent and your message is still here. Try again later.')+(session?.admin?tr(' Para ti: es el máximo mensual que OpenAI asigna a tu cuenta según su nivel. No se apaga; se revisa en Organization > Limits.',' For you: this is the monthly maximum OpenAI assigns to your account tier. It cannot be switched off; see Organization > Limits.'):''),narrator_provider_access:tr('El proveedor de IA no aceptó el acceso del DM. Tu turno no se gastó y tu mensaje sigue aquí.','The AI provider did not accept the GM’s access. Your turn was not spent and your message is still here.')+(session?.admin?tr(' Para ti: revisa la clave de API o los permisos del proyecto en OpenAI.',' For you: check the API key or the project permissions in OpenAI.'):''),roll_required:tr('Hay una tirada pendiente. Pulsa Tirar el dado.','A roll is pending. Press Roll the dice.'),no_pending_roll:tr('No hay una tirada pendiente. Recarga tu partida.','No roll is pending. Reload your save.'),pending_check_invalid:tr('La prueba cambió. Contacta al administrador.','The check changed. Contact the administrator.'),narrator_language:tr('El DM respondió en otro idioma y el turno no se guardó. Reintenta la misma acción.','The GM replied in the wrong language and this turn was not saved. Retry the same action.'),stale_version:tr('La partida cambió. Recárgala antes de continuar.','The save changed. Reload before continuing.'),turn_in_progress:tr('El turno anterior sigue procesándose.','The previous turn is still processing.'),server_cut:tr('El servidor se detuvo a mitad del turno','The server stopped in the middle of the turn')+(Number.isSafeInteger(err?.detail?.error_code)?' ('+err.detail.error_code+')':'')+'. '+tr('Compruebo si se guardó.','Checking whether it was saved.'),turn_not_saved:tr('Este turno no se guardó.','This turn was not saved.'),alpha_invite_required:tr('Esta cuenta aún no tiene invitación.','This account is not invited yet.'),sign_in_required:tr('Tu sesión expiró. Inicia sesión nuevamente.','Your session expired. Sign in again.'),rate_limited:tr('Demasiadas acciones seguidas. Reintenta más tarde.','Too many actions. Retry later.'),global_budget_exhausted:tr('Presupuesto de IA agotado.','AI budget exhausted.'),user_budget_exhausted:err?.detail?.period==='monthly'?tr('Presupuesto personal mensual agotado.','Monthly personal budget exhausted.'):err?.detail?.period==='daily'?tr('Presupuesto personal diario insuficiente para el siguiente turno.','Daily personal budget insufficient for the next turn.'):tr('Presupuesto personal agotado.','Personal budget exhausted.')};set('error',(messages[err?.code]||tr('No se pudo completar la solicitud: ','Could not complete request: ')+(err?.code||err?.message||'network'))+(session?.admin&&err?.detail?.provider?' '+tr('OpenAI respondió: ','OpenAI answered: ')+providerLine(err.detail.provider):''));$('error').hidden=false}
function clearError(){$('error').hidden=true}
function stopChecks(){checksLeft=0;if(checkTimer!==null){clearTimeout(checkTimer);checkTimer=null}}
function resetRecovery(){stopChecks();retryDeadline=0;confirmedUncommitted=false;if(retryTimer!==null){clearTimeout(retryTimer);retryTimer=null;}}
function renderRecovery(){
  if(retryTimer!==null){clearTimeout(retryTimer);retryTimer=null}
  const remaining=Math.max(0,Math.ceil((retryDeadline-Date.now())/1000));
  $('pending').hidden=!pending||busy||screen!=='game';
  $('retryTurn').disabled=busy||reloadRequired||remaining>0||checksLeft>0;
  $('reloadTurn').disabled=busy;
  $('editPendingTurn').hidden=!confirmedUncommitted;
  $('editPendingTurn').disabled=busy;
  set('retryTurn',checksLeft?tr('Comprobando…','Checking…'):remaining?tr('Reintentar en '+remaining+' s','Retry in '+remaining+'s'):tr('Reintentar misma acción','Retry same action'));
  set('editPendingTurn',tr('Editar mi acción','Edit my action'));
  set('pendingMessage',checksLeft?tr('El turno se interrumpió un momento. Lo estoy buscando: si se guardó, aparecerá aquí solo. No tienes que hacer nada.','The turn was interrupted for a moment. Looking for it: if it was saved, it will appear here by itself. You do not have to do anything.'):confirmedUncommitted?tr('No se guardó este turno. Puedes reintentar la misma acción o editarla.','This turn was not saved. You can retry the same action or edit it.'):t('pending'));
  if(pending&&!busy&&remaining)retryTimer=setTimeout(renderRecovery,1000);
}
// The answer to a turn can be lost while the server finishes it. Ask whether it arrived; asking never plays it,
// so nothing is repeated or charged. A saved turn is then shown, and an unsaved one can be retried or edited.
function startChecks(){if(!pending||reloadRequired)return;stopChecks();checksLeft=30;checkTimer=setTimeout(checkTurn,1500)}
async function checkTurn(){
  checkTimer=null;const request=pending,id=save?.id;
  if(!request||!id||!checksLeft)return;
  if(busy){checkTimer=setTimeout(checkTurn,2500);return}
  const same=()=>pending===request&&save?.id===id&&checksLeft>0;
  try{
    await api('saves/'+id+'/turns','POST',{...request,checkOnly:true});
    if(!same())return;
    resetRecovery();if(busy){startChecks();return}await sendTurn();
  }catch(err){
    if(!same())return;
    if(err.code==='turn_not_saved'){resetRecovery();confirmedUncommitted=true;clearError();renderRecovery();return}
    const waiting=!err.status||err.status>=500||err.code==='turn_in_progress';
    if(waiting&&--checksLeft>0){checkTimer=setTimeout(checkTurn,4000);return}
    stopChecks();retryDeadline=0;
    if(!waiting){error(err);if(['stale_version','turn_id_reused','turn_retconned','save_ended'].includes(err.code))reloadRequired=true}
    renderRecovery();
  }
}
function restorePendingInput(request){
  const action=request?.action;
  if(action?.type==='free')$('freeText').value=action.text;
  if(action?.type==='direction'){$('directorText').value=action.text;$('directorPanel').open=true}
}
// A pause at the provider can last hours, and a phone drops the page meanwhile. The refused words wait in this
// browser, by save, until that turn is played or the story has moved on.
// Opt in separately for each save. Never persist turn content here.
const diagnosticsKey=id=>'kalvatar-solo-diagnostics-v1:'+id;
const diagnosticFallback=new Map();
function restoreDiagnostics(id){
  let enabled=diagnosticFallback.get(id)??false;
  if(!diagnosticFallback.has(id))try{enabled=localStorage.getItem(diagnosticsKey(id))==='on'}catch{}
  $('playtestConsent').checked=enabled;
}
$('playtestConsent').onchange=event=>{
  if(!save)return;
  const enabled=event.target.checked,key=diagnosticsKey(save.id);
  try{
    if(enabled)localStorage.setItem(key,'on');else localStorage.removeItem(key);
    diagnosticFallback.delete(save.id);
  }catch{diagnosticFallback.set(save.id,enabled)}
};
window.addEventListener('storage',event=>{
  if(save&&(event.key===null||event.key===diagnosticsKey(save.id))){
    diagnosticFallback.delete(save.id);
    restoreDiagnostics(save.id);
  }
});
const draftKey=id=>'kalvatar-solo-draft-v1:'+id;
function dropDraft(id){try{localStorage.removeItem(draftKey(id))}catch{}}
function keepDraft(request){
  const a=request?.action;if(!save||!a?.text||!['free','direction'].includes(a.type))return;
  try{localStorage.setItem(draftKey(save.id),JSON.stringify({version:request.expectedVersion,type:a.type,text:a.text}))}catch{}
}
function restoreDraft(){
  let d=null;try{d=JSON.parse(localStorage.getItem(draftKey(save.id)))}catch{}
  if(!d)return;
  if(d.version!==save.version||typeof d.text!=='string'){dropDraft(save.id);return}
  restorePendingInput({action:{type:d.type,text:d.text.slice(0,500)}});
}
function show(which){queueMicrotask(renderUpdate);if(screen==='creation'&&which!=='creation')resetSheet('create');if(screen==='game'&&which!=='game')resetSheet('edit');screen=which;document.body.dataset.screen=which;if(which==='game')showGamePane('story',{scroll:false,clear:false});if(which!=='game')syncSoundtrack('world',lang);$('lang').disabled=which==='game'&&(busy||!!pending);for(const id of ['gate','library','creation','game','admin'])$(id).hidden=id!==which;$('home').hidden=which==='gate'||which==='library';$('adminOpen').hidden=!session?.admin||which==='gate'||which==='admin';renderBudget();set('home',tr('Mis partidas','My saves'));window.scrollTo({top:0,behavior:'instant'})}
function translate(){syncSoundtrack(screen==='game'?(view?.place?.region||starts.find(s=>s.id===view?.place?.id)?.region):'world',lang);document.documentElement.lang=lang;$('gameNav').setAttribute('aria-label',tr('Navegación de partida','Game navigation'));for(const node of document.querySelectorAll('[data-i18n]'))node.textContent=t(node.dataset.i18n);set('lang',lang==='es'?'EN':'ES');$('lang').setAttribute('aria-label',lang==='es'?'Idioma actual: español. Cambiar a inglés.':'Current language: English. Switch to Spanish.');$('musicShortcut').setAttribute('aria-label',tr('Banda sonora','Soundtrack'));$('createPortraitText').setAttribute('aria-label',tr('Prompt de retrato','Portrait prompt'));$('gamePortraitText').setAttribute('aria-label',tr('Prompt de retrato','Portrait prompt'));set('login',tr('Entrar con Google','Sign in with Google'));set('logout',tr('Cerrar sesión','Sign out'));set('adminOpen',tr('Administración','Admin'));renderBudget();set('home',tr('Mis partidas','My saves'));repaintSheet('create');repaintSheet('edit')}
function gate(message){show('gate');set('gateMessage',message)}
function loginMessage(session, status){
 if(session.signedIn)return tr('Tu cuenta no tiene acceso a la alpha.','Your account has not been invited.');
 const messages={
  google_client:tr('Google rechazó las credenciales del cliente (google_client). Comprueba que ambas pertenecen al mismo JSON nuevo y están copiadas completas, sin comillas.','Google rejected the client credentials (google_client). Check that both come from the same new JSON, copied in full without quotes.'),
  google_grant:tr('Google rechazó el código de acceso (google_grant). Vuelve a iniciar sesión en una sola pestaña.','Google rejected the sign-in code (google_grant). Try signing in again in a single tab.'),
  google_exchange:tr('No se pudo completar el intercambio con Google (google_exchange).','Could not complete the token exchange with Google (google_exchange).'),
  google_identity:tr('No se pudo verificar la identidad de Google (google_identity).','Could not verify the Google identity (google_identity).'),
  session_store:tr('Google confirmó tu identidad, pero no pudimos guardar la sesión (session_store).','Google verified your identity, but the session could not be saved (session_store).'),
  failed:tr('Google no pudo completar la sesión (failed). No vuelvas a crear credenciales todavía.','Google could not complete sign-in (failed). Do not recreate credentials yet.'),
  expired:tr('La sesión de inicio de Google expiró o no conservó la cookie (expired). Abre el RPG en Chrome y vuelve a intentarlo.','The Google sign-in session expired or lost its cookie (expired). Open the RPG in Chrome and try again.'),
  unavailable:tr('El inicio de sesión no está disponible (unavailable). Revisa la configuración del servidor.','Sign-in is unavailable (unavailable). Check the server configuration.'),
  cancelled:tr('Cancelaste el inicio de sesión (cancelled).','Sign-in was cancelled (cancelled).')
 };
 if(session.links?.configured===false)return tr('Google Login no está configurado en este despliegue. Revisa las variables secretas del Worker.','Google Login is not configured in this deployment. Check the Worker runtime secrets.');
 if(Object.hasOwn(messages,status))return messages[status];
 return tr('Inicia sesión para comprobar tu invitación.','Sign in to check your invitation.');
}
// A page left open keeps the old client after a release. Say so, and carry the unsent words and a turn still on
// its way through the reload. Never reloads by itself.
const ownVersion=Number(new URL(import.meta.url).searchParams.get('v'))||0,resumeKey='kalvatar-solo-resume-v1';
let newerVersion=false,versionAsked=0;
async function askVersion(){
  if(newerVersion||!ownVersion||document.visibilityState!=='visible'||Date.now()-versionAsked<60000)return;
  versionAsked=Date.now();
  try{const r=await fetch('/',{cache:'no-store',credentials:'same-origin'});if(!r.ok)return;const v=Number((await r.text()).match(/\/ui\/alpha\.mjs\?v=(\d+)/)?.[1]);if(v>ownVersion){newerVersion=true;renderUpdate()}}catch{}
}
function renderUpdate(){
  // Not over the character form: its answers would be lost.
  $('updateNotice').hidden=!newerVersion||screen==='creation';$('updateNow').disabled=busy;
  set('updateText',tr('Hay una versión nueva del juego. Lo que tengas escrito se conserva.','There is a new version of the game. What you have written is kept.'));set('updateNow',tr('Actualizar','Update'));
}
$('updateNow').onclick=()=>{
  if(busy)return;
  if(screen==='game'&&save)try{sessionStorage.setItem(resumeKey,JSON.stringify({at:Date.now(),saveId:save.id,free:$('freeText').value,director:$('directorText').value,pending:pending&&!confirmedUncommitted&&!reloadRequired?pending:null}))}catch{}
  location.reload();
};
async function resumeAfterUpdate(){
  let r=null;try{r=JSON.parse(sessionStorage.getItem(resumeKey));sessionStorage.removeItem(resumeKey)}catch{}
  if(!r||!(Date.now()-r.at<600000)||!saves.some(s=>s.id===r.saveId))return;
  await openSave(r.saveId);if(save?.id!==r.saveId)return;
  const sent=r.pending,arrived=sent&&save.version!==sent.expectedVersion;
  if(typeof r.free==='string'&&!(arrived&&sent.action?.type==='free'))$('freeText').value=r.free.slice(0,500);
  if(typeof r.director==='string'&&r.director&&!(arrived&&sent.action?.type==='direction')){$('directorText').value=r.director.slice(0,500);$('directorPanel').open=true}
  if(sent&&!arrived){pending=sent;startChecks()}
  $('freeText').dispatchEvent(new Event('input',{bubbles:true}));renderGame();
}
document.addEventListener('visibilitychange',askVersion);setInterval(askVersion,300000);
async function boot(){clearError();set('notice',tr('Conectando…','Connecting…'));show('gate');try{
 session=await api('session');renderBudget();const login=safeAuth(session.links?.signIn),logout=safeAuth(session.links?.signOut);$('login').hidden=!login;if(login)$('login').href=login;$('logout').hidden=!session.signedIn||!logout;if(logout)$('logout').href=logout;
 set('notice',session.narrator?.mode==='live'?(tr('Narrador IA · Alpha','AI narrator · Alpha')+(session?.narrator?.interpretModel==='gpt-6.2-sol'&&session?.narrator?.model==='gpt-6.3-astra'?' · Sol → Astra':session?.narrator?.model==='gpt-6.3-astra'?' · Astra':session?.narrator?.model==='gpt-6.2-sol'?' · Sol':'')):tr('Narrador simulado · Sin consumo de IA','Mock narrator · No AI usage'));
 if(!session.signedIn||!session.alpha){gate(loginMessage(session,new URLSearchParams(location.search).get('atlas_auth')));return}
 const [c,s]=await Promise.all([fetch('/data/catalog.public.json?v=2',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('catalog');return r.json()}),api('starts')]);if(c.worldVersion!==s.worldVersion)throw new Error('world_version_mismatch');catalog=c;starts=s.starts||[];await library();await resumeAfterUpdate();askVersion();
 }catch(e){set('notice','');gate(tr('El servidor de pruebas no está disponible.','The test server is unavailable.'));error(e)}}
async function library(){clearError();if(busy)return;busy=true;try{const result=await api('saves');saves=result.saves||[];pending=null;reloadRequired=false;creationRequest=null;save=null;view=null;lastTurn=null;turns=[];currentPortrait=null;lang=interfaceLang;$('languageStatus').hidden=true;translate();show('library');renderLibrary()}catch(e){error(e)}finally{busy=false;$('lang').disabled=false}}
function renderLibrary(){set('welcomeUser',tr('Bienvenido, ','Welcome, ')+(session?.user?.name||''));textList('saveList',saves.map(s=>{const card=el('article',null,'save-card');card.dataset.saveId=s.id;card.append(el('h3',s.title),el('p',loc(starts.find(x=>x.id===s.startId)?.name||s.startId)+' · '+loc(statusLabels[s.status]||s.status),'muted'),btn(tr('Continuar','Continue'),()=>openSave(s.id),false,'primary'),btn(tr('Eliminar','Delete'),()=>removeSave(s.id)));return card}),tr('Todavía no hay partidas.','No saves yet.'))}
async function removeSave(id){if(busy||!confirm(tr('¿Eliminar permanentemente esta partida?','Permanently delete this save?')))return;busy=true;try{await api('saves/'+id,'DELETE');storePortrait(id,null);dropDraft(id);saves=saves.filter(s=>s.id!==id);renderLibrary()}catch(e){error(e)}finally{busy=false}}
function fill(id,values,empty){const node=$(id),prior=node.value;node.replaceChildren();if(empty!==undefined){const o=el('option',empty);o.value='';node.append(o)}for(const [key,value] of values){const o=el('option',loc(value));o.value=key;node.append(o)}if([...node.options].some(o=>o.value===prior))node.value=prior}
function professionChange(){const p=$('profession').value,b=$('background').value,custom=!$('people').value;$('ancestryWrap').hidden=!custom;$('ancestry').required=custom;$('customProfessionWrap').hidden=p!=='custom';$('customProfession').required=p==='custom';$('customBackgroundWrap').hidden=b!=='custom';$('customBackground').required=b==='custom';set('training',tr('Competencias de profesión: ','Profession proficiencies: ')+(PROFESSIONS[p]?.trained.map(s=>loc(SKILLS[s]?.label)).join(', ')||tr('Ninguna','None')));drawSkillPicker('createSkills',p,readSkills('createSkills'))}
function readSkills(id){return [...$(id).querySelectorAll('input:checked')].map(x=>x.value)}
function drawSkillPicker(id,profession,chosen=[]){
 const root=$(id),base=PROFESSIONS[profession]?.trained||[],max=MAX_TRAINED_SKILLS-base.length;
 root.replaceChildren();root.append(el('strong',tr('Competencias adicionales','Additional proficiencies')));
 const hint=el('p','','muted'),grid=el('div',null,'skill-options');root.append(hint,grid);
 for(const [key,skill] of Object.entries(SKILLS)){
  if(base.includes(key))continue;
  const label=el('label'),box=el('input');box.type='checkbox';box.value=key;box.checked=chosen.includes(key)&&chosen.filter(s=>!base.includes(s)).indexOf(key)<max;
  box.onchange=sync;label.append(box,el('span',loc(skill.label)));grid.append(label)
 }
 function sync(){const count=readSkills(id).length;hint.textContent=tr('Elige hasta ','Choose up to ')+max+tr(' · +2 por competencia · ',' · +2 per proficiency · ')+count+'/'+max;for(const box of grid.querySelectorAll('input'))box.disabled=!box.checked&&count>=max}
 sync()
}
function drawStats(){const root=$('stats');root.replaceChildren();for(const key of ATTRIBUTES){const l=el('label',loc(labels[key]));const s=el('select');s.setAttribute('aria-label',loc(labels[key]));for(const n of new Set(MODIFIERS)){const o=el('option',signed(n));o.value=String(n);s.append(o)}s.value=String(attributes[key]);s.onchange=()=>{attributes[key]=Number(s.value);allocationStatus()};l.append(s);root.append(l)}allocationStatus()}
function allocationStatus(){let ok=true;try{validateAttributes(attributes)}catch{ok=false}set('allocationStatus',ok?tr('Distribución válida.','Valid allocation.'):tr('Distribución incorrecta.','Invalid allocation.'));$('create').disabled=!ok||busy||!starts.some(s=>s.id===startId&&s.status==='alpha');return ok}
// Both editors use the same server-owned, bounded preference schema.
const preferenceLabels={rating:['Clasificación orientativa','Content preset'],romance:['Romance e intimidad','Romance and intimacy'],violence:['Violencia','Violence'],narrator:['Personalidad del narrador','Narrator personality'],interlude:['Tono de los momentos privados','Private interlude tone']};
const narratorDescriptions={classic:['Clásico, equilibrado y atento a los detalles.','Classic, balanced and attentive to detail.'],cinematic:['Visual, atmosférico y dinámico.','Visual, atmospheric and dynamic.'],witty:['Ingenio y humor sutil cuando encajan.','Wit and subtle humor when appropriate.'],grim:['Sobrio, oscuro y atento a las consecuencias.','Restrained, dark and mindful of consequences.'],poetic:['Lírico, evocador, sin perder claridad.','Lyrical and evocative without losing clarity.']};
function buildPreferences(id,initial,locked=false){
 const root=$(id);root.replaceChildren();let p=normalizeNarrative(initial);
 const inputs={};const topics={};const notice=el('p','','muted preference-notice');const description=el('p','','muted');
 const sync=()=>{for(const k of Object.keys(inputs)){if(inputs[k].type==='checkbox')inputs[k].checked=p[k];else inputs[k].value=p[k]}
  for(const k of Object.keys(topics))topics[k].checked=p.topics[k];
  inputs.rating.querySelector('[value=mature]').disabled=!p.adultPlayer;
  inputs.romance.querySelector('[value=private]').disabled=!(p.rating==='mature'&&p.adultPlayer&&p.adultCharacter);
  inputs.violence.querySelector('[value=intense]').disabled=p.rating!=='mature';
  topics.npcRomance.disabled=locked||p.romance==='off';description.textContent=loc(narratorDescriptions[p.narrator]);
  notice.textContent=tr('Los ajustes no anulan los límites de seguridad del narrador. La intimidad entre adultos se cuenta con insinuación, nunca de forma explícita, y tú decides si hay fundido a negro. Tu partida no la ven otros jugadores. Cada turno se envía a la IA que narra y queda guardado en el servidor del juego; si usas «Esto salió mal», ese turno le llega a quien dirige el juego.','Preferences never override the narrator’s safety limits. Adult intimacy is told by suggestion, never explicitly, and you decide whether it fades to black. Other players cannot see your game. Each turn is sent to the AI that narrates and is stored on the game’s server; if you use “This went wrong”, that turn goes to whoever runs the game.');
  root.preferenceValue=()=>structuredClone(p);
 };
 const update=(key,value)=>{if(key==='rating'){const q=narrativePreset(value);p={...q,adultPlayer:p.adultPlayer,adultCharacter:p.adultCharacter,narrator:p.narrator,interlude:p.interlude}}else p={...p,[key]:value};p=normalizeNarrative(p);sync()};
 for(const [key,label] of Object.entries({adultPlayer:['Confirmo que soy mayor de edad (18+)','I confirm that I am 18 or older'],adultCharacter:['Mi personaje es adulto (18+)','My character is an adult (18+)']})){
  const l=el('label',null,'preference-toggle'),i=el('input');i.type='checkbox';i.id=id+'-'+key;i.disabled=locked;i.onchange=()=>update(key,i.checked);inputs[key]=i;l.append(i,el('span',loc(label)));root.append(l)
 }
 for(const [key,options] of Object.entries(NARRATIVE_OPTIONS)){
  const l=el('label',loc(preferenceLabels[key]));l.htmlFor=id+'-'+key;const i=el('select');i.id=l.htmlFor;i.disabled=locked;for(const [v,label] of Object.entries(options)){const o=el('option',loc(label));o.value=v;i.append(o)}i.onchange=()=>update(key,i.value);inputs[key]=i;root.append(l,i);if(key==='narrator')root.append(description)
 }
 root.append(el('h3',tr('Temas adicionales','Additional themes')));
 for(const [key,label] of Object.entries(NARRATIVE_TOPICS)){
  const l=el('label',null,'preference-toggle'),i=el('input');i.type='checkbox';i.id=id+'-topic-'+key;i.disabled=locked;i.onchange=()=>{p=normalizeNarrative({...p,topics:{...p.topics,[key]:i.checked}});sync()};topics[key]=i;l.append(i,el('span',loc(label)));root.append(l)
 }
 root.append(notice);sync();
}
// PDF drafts are local to the current editor. Saving still uses the ordinary authenticated profile/create flow.
const pdfDrafts={create:{job:0,data:null,selected:new Set()},edit:{job:0,data:null,selected:new Set()}};
const pdfLabels={advanced:['Ficha avanzada original (revisar)','Original advanced sheet (review)'],name:['Nombre','Name'],ancestry:['Linaje','Ancestry'],background:['Trasfondo','Background'],appearance:['Apariencia','Appearance'],bio:['Historia','Backstory'],goal:['Objetivo','Goal'],adventure:['Clase y nivel','Class and level'],attributes:['Atributos adaptados (revisar)','Adapted attributes (review)'],skills:['Competencias sugeridas (revisar)','Suggested proficiencies (review)'],sheetReference:['Notas privadas para el DM','Private notes for the GM']};
const pdfFold=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function resetSheet(mode){
 const d=pdfDrafts[mode];d.job++;d.data=null;d.selected.clear();
 $(mode+'SheetFile').disabled=false;$(mode+'SheetFile').value='';
 $(mode+'SheetResult').replaceChildren();$(mode+'SheetResult').hidden=true;set(mode+'SheetStatus','');
}
function canReviewSheet(mode){
 return !busy&&!pending&&(mode==='create'?screen==='creation'&&!creationRequest:screen==='game'&&!!save&&!!view&&view.status==='active'&&!view.pendingCheck&&!$('profileEditor').hidden);
}
function sheetValue(key,v){
 if(key==='adventure')return loc(ADVENTURE_CLASSES[v.class])+' · '+tr('Nivel ','Level ')+v.level+(v.capabilities?'\n'+v.capabilities:'');
 if(key==='advanced')return ATTRIBUTES.map(k=>loc(labels[k])+' '+v.scores[k]).join(' · ')+' · '+v.maxHp+' HP · '+v.trained.map(k=>loc(SKILLS[k].label)).join(', ');
 if(key==='attributes')return ATTRIBUTES.map(k=>loc(labels[k])+' '+signed(v[k])).join(' · ');
 if(key==='skills')return v.map(k=>loc(SKILLS[k].label)).join(', ');
 return String(v);
}
function repaintSheet(mode){
 const d=pdfDrafts[mode],data=d.data,out=$(mode+'SheetResult');out.replaceChildren();out.hidden=!data;if(!data)return;
 out.append(el('strong',tr('Revisar la importación','Review import')));
 const hint=el('p',data.recognized+' '+tr('campos detectados','fields detected')+(data.pages?' · '+data.pages+' '+tr('páginas','pages'):'')+(data.truncated?' · '+tr('Notas acotadas; revisa el texto original.','Notes shortened; review the extracted text.'):'') ,'muted');out.append(hint);
 if(mode==='edit'&&data.draft.name&&pdfFold(data.draft.name)!==pdfFold(view?.character?.name))out.append(el('p',tr('La ficha tiene otro nombre. La identidad de esta partida no se modificará.','The sheet has a different name. This save’s identity will not change.'),'muted'));
 const permitted=mode==='create'?Object.keys(pdfLabels).filter(k=>k!=='advanced'):['appearance','bio','goal','adventure','sheetReference','advanced'];
 const available=Object.keys(data.draft).filter(k=>permitted.includes(k));
 if(!data.hasText)out.append(el('p',tr('No se encontró texto legible. Usa una versión con texto o completa la ficha a mano.','No readable text was found. Use a text PDF or fill in the character sheet manually.'),'muted'));
 else if(!data.recognized)out.append(el('p',tr('El formato no reconocido requiere revisión manual. Puedes copiar el texto a los campos de la ficha.','Unrecognized layout requires manual review. You can copy the text into the sheet fields.'),'muted'));
 for(const key of available){
  const row=el('label',null,'sheet-review-row'),box=el('input');box.type='checkbox';box.value=key;box.checked=d.selected.has(key);
  box.onchange=()=>{if(box.checked)d.selected.add(key);else d.selected.delete(key);apply.disabled=!d.selected.size};
  const copy=el('span');copy.append(el('strong',loc(pdfLabels[key])),el('small',sheetValue(key,data.draft[key])));row.append(box,copy);out.append(row)
 }
 if(data.raw){const raw=el('details');raw.append(el('summary',tr('Texto original extraído (solo en este dispositivo)','Extracted source text (this device only)')),el('pre',data.raw));out.append(raw)}
 const actions=el('div',null,'sheet-import-actions'),apply=btn(tr('Aplicar los campos seleccionados','Apply selected fields'),()=>applySheet(mode),!d.selected.size,'primary');
 actions.append(apply,btn(tr('Descartar borrador','Discard draft'),()=>resetSheet(mode)));out.append(actions);
}
function applySheet(mode){
 const state=pdfDrafts[mode];if(!state.data||!state.selected.size||!canReviewSheet(mode))return;
 const p=state.data.draft,selected=state.selected,has=k=>selected.has(k)&&Object.hasOwn(p,k);
 const prefix=mode==='create'?'create':'edit';
 for(const key of ['bio','goal','appearance','sheetReference'])if(has(key)){
  const id=key==='sheetReference'?prefix+'SheetReference':mode==='create'?key:'edit'+key[0].toUpperCase()+key.slice(1);
  $(id).value=p[key];
 }
 if(has('adventure')){
  fillAdventure(prefix+'Adventure');$(prefix+'AdventureClass').value=p.adventure.class;$(prefix+'AdventureLevel').value=p.adventure.level;$(prefix+'AdventureCapabilities').value=p.adventure.capabilities;
 }
 if(mode==='edit'&&has('advanced')){
  if(p.adventure){fillAdventure('editAdventure');$('editAdventureClass').value=p.adventure.class;$('editAdventureLevel').value=p.adventure.level;$('editAdventureCapabilities').value=p.adventure.capabilities;}
  drawAdvanced(view.character,p.advanced);
 }
 if(mode==='create'){
  if(has('name'))$('name').value=p.name;
  if(has('ancestry')){
   const people=catalog.peoples.filter(x=>x.playable).find(x=>[x.id,loc(x.name),x.name?.en,x.name?.es,...(Array.isArray(x.name)?x.name:[])].some(v=>pdfFold(v)===pdfFold(p.ancestry)));
   $('people').value=people?.id||'';$('ancestry').value=people?'':p.ancestry;
  }
  if(has('background')){
   const match=Object.entries(BACKGROUNDS).find(([k,v])=>[k,...v].some(x=>pdfFold(x)===pdfFold(p.background)));
   $('background').value=match?.[0]||'custom';$('customBackground').value=$('background').value==='custom'?p.background:'';
  }
  professionChange();
  if(has('attributes')){attributes={...p.attributes};drawStats()}
  if(has('skills'))drawSkillPicker('createSkills',$('profession').value,p.skills);
 }
 resetSheet(mode);set(mode+'SheetStatus',mode==='create'?tr('Campos aplicados al formulario. Revisa y comienza cuando estés listo.','Fields applied to the form. Review and begin when ready.'):tr('Campos aplicados al editor. Guarda la ficha para que el DM los use.','Fields applied in the editor. Save the profile for the GM to use them.'));
}
function mountSheet(mode){
 const input=$(mode+'SheetFile');input.onchange=async()=>{
  const file=input.files?.[0];if(!file||!canReviewSheet(mode)){input.value='';return}
  const d=pdfDrafts[mode],job=++d.job,owner=mode==='edit'?save.id:null;
  d.data=null;d.selected.clear();repaintSheet(mode);input.disabled=true;
  const current=()=>d.job===job&&(mode==='create'?screen==='creation':screen==='game'&&save?.id===owner&&!$('profileEditor').hidden);
  set(mode+'SheetStatus',tr('Leyendo PDF en tu dispositivo…','Reading PDF on your device…'));
  try{
   const read=await readCharacterPdf(file,{onProgress:(page,total)=>{if(current())set(mode+'SheetStatus',tr('Leyendo página ','Reading page ')+page+' / '+total)}});
   if(!current())return;
   d.data=adaptPdf(read,lang);
   const permitted=mode==='create'?Object.keys(pdfLabels).filter(k=>k!=='advanced'):['appearance','bio','goal','adventure','sheetReference','advanced'];
   d.selected=new Set(Object.keys(d.data.draft).filter(k=>permitted.includes(k)&&(mode==='create'||k==='sheetReference')));
   set(mode+'SheetStatus','');repaintSheet(mode);
  }catch(e){
   if(!current())return;
   const errors={pdf_size:tr('El PDF supera los 15 MB.','The PDF exceeds 15 MB.'),pdf_pages:tr('El PDF supera las 30 páginas.','The PDF exceeds 30 pages.'),pdf_password:tr('Usa una copia sin contraseña.','Use a password-free copy.'),pdf_invalid:tr('El archivo no es un PDF válido.','The file is not a valid PDF.')};
   set(mode+'SheetStatus',errors[e.message]||tr('No se pudo leer el PDF. Prueba una versión con texto o completa la ficha a mano.','The PDF could not be read. Try a text PDF or fill the sheet manually.'));
  }finally{if(d.job===job){input.disabled=false;input.value=''}}
 };
}

function fillAdventure(prefix){fill(prefix+'Class',Object.entries(ADVENTURE_CLASSES),tr('Sin clase','No class'))}
function readAdventure(prefix){const key=$(prefix+'Class').value;return key?normalizeAdventure({class:key,level:Number($(prefix+'Level').value),capabilities:$(prefix+'Capabilities').value}):null}
function renderCreation(){fillAdventure('createAdventure');const root=$('starts');root.replaceChildren();for(const s of starts.filter(s=>s.status==='alpha')){const b=btn('',()=>{startId=s.id;renderCreation()},false,'start-card');b.setAttribute('aria-pressed',String(startId===s.id));const url=asset(s.image?.thumb)||asset(s.image?.src);if(url){const img=el('img');img.src=url;img.alt='';b.append(img)}b.append(el('span',loc(s.name)));root.append(b)}
 fill('people',catalog.peoples.filter(p=>p.playable).map(p=>[p.id,p.name]),tr('Personalizado','Custom'));fill('homeland',catalog.homelands.map(p=>[p.id,p.name]),tr('Sin especificar','Unspecified'));fill('faith',catalog.faiths.map(p=>[p.id,p.name]),tr('Sin especificar','Unspecified'));fill('profession',Object.entries(PROFESSIONS).map(([k,v])=>[k,v.name]));fill('background',Object.entries(BACKGROUNDS));fill('deathMode',Object.entries(DEATH_MODES));fill('sex',Object.entries(SEXES));fill('orientation',Object.entries(ORIENTATIONS));buildPreferences('createPreferences',$('createPreferences').preferenceValue?.());professionChange();drawStats()}
let originsState={answers:{},step:0},draftLifePath=null;
function showOriginsQuiz(reset=false){
 if(reset){originsState={answers:{},step:0};draftLifePath=null;$('originsKeep').checked=true;}
 $('originsKeepWrap').hidden=true;
 if(!globalThis.KalvatarOrigins)return showManualCreation();
 $('originsReturn').hidden=true;$('originsQuiz').hidden=false;$('createForm').hidden=true;
 const people=catalog.peoples.filter(p=>p.playable).map(p=>({id:p.id,label:p.name,description:p.tagline,image:asset(p.image?.thumb)}));
 const regions={'northern-frontier':tr('Frontera Norte','Northern Frontier'),heartland:tr('Corazón Central','Central Heartland'),'southern-wilds':tr('Tierras Salvajes del Sur','Southern Wilds'),'icy-expanse':tr('Extensión Helada','Icy Expanse'),'coral-kingdoms':tr('Reinos de Coral','Coral Kingdoms')};
 const homes=[...catalog.starts.filter(p=>p.status!=='blocked'&&p.port!=='hidden').map(p=>({id:p.id,label:p.name,description:p.sites?.[0]?.label||tr(p.port==='great'?'Gran puerto de la región: ':'Puerto de la región: ',p.port==='great'?'Great port in the region: ':'Port in the region: ')+(regions[p.region]||p.region),region:p.region,image:asset(p.image?.thumb),homeland:false})),...catalog.homelands.map(p=>({id:p.id,label:p.name,description:tr('Tierra natal de la región: ','Homeland in the region: ')+(regions[p.region]||p.region),region:p.region}))];
 globalThis.KalvatarOrigins.mount($('originsQuiz'),{lang,people,homes,onManual:showManualCreation,onApply:applyOrigins},originsState);
}
function showManualCreation(){
 $('originsQuiz').hidden=true;$('createForm').hidden=false;$('originsReturn').hidden=false;
 set('originsReturn',tr('Volver al cuestionario de orígenes','Return to the origins quiz'));
 $('originsKeepWrap').hidden=!draftLifePath;set('originsKeepText',tr('Conservar los vínculos y oportunidades de estos orígenes','Keep these origins and personal threads'));
 window.scrollTo({top:0,behavior:'instant'});
}
function applyOrigins(r){
 draftLifePath=r.lifePath;$('originsKeep').checked=true;
 if(r.name)$('name').value=r.name;
 $('people').value=r.peopleId||'';$('ancestry').value=r.peopleId?'':r.race;
 $('homeland').value=r.homelandId&&catalog.homelands.some(p=>p.id===r.homelandId)?r.homelandId:'';
 $('profession').value=r.profession;$('customProfession').value=r.customProfession;
 $('background').value=r.background;$('customBackground').value='';
 $('bio').value=r.bio;$('goal').value=r.goal;attributes={...r.attributes};
 professionChange();drawSkillPicker('createSkills',r.profession,r.electiveSkills);drawStats();showManualCreation();
}
$('originsReturn').onclick=()=>{if(!busy)showOriginsQuiz()};
function newGame(){if(busy)return;clearError();creationRequest=null;portraitJob++;draftPortrait=null;$('createPortraitPanel').open=true;$('createPortraitText').hidden=true;set('createPortraitStatus','');renderPortrait('create',null);HTMLFormElement.prototype.reset.call($('createForm'));resetSheet('create');resetSheet('edit');$('createSkills').replaceChildren();$('createPreferences').preferenceValue=null;attributes={...DEFAULT_ATTRIBUTES};startId=starts.find(s=>s.status==='alpha')?.id||'';show('creation');renderCreation();$('deathMode').value='consequences';showOriginsQuiz(true)}
function characterInput(){const people=$('people').value;const origin={people:people||null,homeland:$('homeland').value||null,faith:$('faith').value||null};const ancestry=people?loc(catalog.peoples.find(p=>p.id===people)?.name):$('ancestry').value;const character=createCharacter({name:$('name').value,ancestry,sex:$('sex').value,orientation:$('orientation').value,appearance:$('appearance').value,profession:$('profession').value,customProfession:$('customProfession').value,background:$('background').value,customBackground:$('customBackground').value,bio:$('bio').value,goal:$('goal').value,sheetReference:$('createSheetReference').value,adventure:readAdventure('createAdventure'),electiveSkills:readSkills('createSkills'),deathMode:$('deathMode').value,attributes,lifePath:$('originsKeep').checked?draftLifePath:null});return {character,origin,startId,language:lang,preferences:$('createPreferences').preferenceValue()}}
async function createSave(e){e.preventDefault();if(busy||!allocationStatus())return;clearError();let input;try{input=characterInput()}catch(err){error(err);return}const fingerprint=JSON.stringify(input);if(creationRequest&&creationRequest.fingerprint!==fingerprint){error(new Error(tr('La creación anterior no está confirmada. Vuelve a Mis partidas antes de cambiar los datos.','Previous creation is unconfirmed. Return to My saves before changing details.')));return}
 if(!creationRequest)creationRequest={fingerprint,body:{requestId:crypto.randomUUID(),...input}};busy=true;allocationStatus();try{const result=await api('saves','POST',creationRequest.body);creationRequest=null;const image=draftPortrait,kept=!image||storePortrait(result.save.id,image);applySave(result);if(!kept){currentPortrait=image;set('gamePortraitStatus',tr('No hay espacio para guardar el retrato en este navegador.','No space to save the portrait in this browser.'))}draftPortrait=null;show('game');renderGame();}catch(err){if(err.status>=400&&err.status<500&&err.status!==429)creationRequest=null;error(err)}finally{busy=false;allocationStatus();if(screen==='game')renderGame()}}
function applySave(result){resetWorkspace();resetRecovery();closeInventoryEditor();set('inventoryStatus','');resetSheet('create');resetSheet('edit');$('continuityForm').hidden=true;set('continuityStatus','');continuityRequest=null;$('retconForm').hidden=true;$('retconReason').value='';set('retconStatus','');retconRequest=null;$('directorText').value='';$('directorPanel').open=false;resetJournal();$('journalPanel').open=false;$('profileEditor').hidden=true;set('profileStatus','');resetConnectionForm();resetPlaceForm();$('placesPanel').open=false;set('placeStatus','');$('connectionsPanel').open=false;set('contactStatus','');restoreDiagnostics(result.save.id);$('gamePreferencesPanel').open=false;$('gamePreferences').preferenceValue=null;set('preferencesStatus','');selectedChoice=null;save=result.save;view=result.view;lang=view.language==='es'?'es':'en';portraitJob++;currentPortrait=loadPortrait(save.id);$('gamePortraitPanel').open=false;$('gamePortraitFile').value='';$('gamePortraitText').hidden=true;set('gamePortraitStatus','');$('localLife').open=false;$('languageStatus').hidden=true;pending=null;reloadRequired=false;turns=[];nextPage=null;lastTurn=null;translate()}
async function openSave(id){if(busy)return;$('directorText').value='';$('directorPanel').open=false;busy=true;$('home').disabled=true;clearError();try{applySave(await api('saves/'+id));restoreDraft();await loadHistory(true);show('game')}catch(e){error(e)}finally{busy=false;if(view&&screen==='game')renderGame();else $('home').disabled=false}}
function dayText(c){return c.month===null?tr('día quieto ','Still Day ')+c.day:c.day+tr(' de ',' ')+loc(catalog?.calendar.months?.[c.month]?.name)}
// The plain hour beside the bells and watches, for whoever does not know them by heart.
function plainHour(ti){if(!Number.isInteger(ti?.hour)||!Number.isInteger(ti.minute))return '';const h=ti.hour%12||12,am=ti.hour<12;return ' ('+h+':'+String(ti.minute).padStart(2,'0')+'\u00a0'+tr(am?'a.\u00a0m.':'p.\u00a0m.',am?'AM':'PM')+')'}
function clockText(c){if(!c)return '';const month=c.month===null?tr('Días Quietos','Still Days'):loc(catalog?.calendar.months?.[c.month]?.name);const ti=c.time||{};let time='';if(ti.phase==='day'){const bells=[null,tr('Primera campana','First bell'),tr('Segunda campana','Second bell'),tr('Tercera campana','Third bell'),tr('Campana del mediodía','Noon bell'),tr('Quinta campana','Fifth bell'),tr('Sexta campana','Sixth bell')];time=(ti.half?tr('Media después de ','Half after '):'')+(bells[ti.bell]||'')}else if(ti.phase==='night'){const w={lamp:['Guardia de la lámpara','Lamp watch'],deep:['Guardia profunda','Deep watch'],grey:['Guardia gris','Grey watch']};time=ti.hour===18&&ti.minute===0?tr('Campana del atardecer','Evening bell'):loc(w[ti.watch])+' · '+tr('Vaso ','Glass ')+ti.glass}return c.day+' '+month+' · '+c.year+' EC · '+time+plainHour(ti)}
function checkpointText(cp){if(!cp)return '';const where=loc(starts.find(x=>x.id===cp.placeId)?.name||cp.placeId||'');return [loc(checkpointReasons[cp.reason]||cp.reason),where,cp.turn!=null?tr('Turno ','Turn ')+cp.turn:''].filter(Boolean).join(' · ')}
function scrollStory(){if(packStay)return;showGamePane('story',{scroll:false,clear:false});const target=$('rollPanel').hidden?$('dmResponse'):$('rollPanel');target.scrollIntoView({block:'start',behavior:motion()})}
function checkCaption(check){
 if(!check)return '';
 const sk=loc(CHECKS[check.skill]?.label||check.skill),bonus=Number.isInteger(check.modifier)?' '+signed(check.modifier):'';
 const odds=Number.isFinite(check.probability)?' · '+Math.round(check.probability*100)+'%':'';
 const mode=check.mode==='advantage'?tr(' · Ventaja',' · Advantage'):check.mode==='disadvantage'?tr(' · Desventaja',' · Disadvantage'):'';
 return sk+bonus+' · DC '+check.dc+mode+odds+(check.proficiency?tr(' · Competencia +',' · Proficiency +')+check.proficiency:'')
}
function checkBreakdown(check){
 return Number.isInteger(check.attributeModifier)&&Number.isInteger(check.proficiency)?
  signed(check.attributeModifier)+' '+tr('atributo','attribute')+(check.proficiency?' + '+check.proficiency+' '+tr('competencia','proficiency'):''):
  signed(check.modifier)
}
function choiceButton(label,id,disabled,cls=''){
 const b=btn(label,()=>{if(busy||pending)return;if(selectedChoice!==id){selectedChoice=id;for(const n of document.querySelectorAll('[data-action-id]')){const on=n.dataset.actionId===id;n.setAttribute('aria-pressed',String(on));n.classList.toggle('selected-choice',on)}renderChoiceSelection();return}selectedChoice=null;act({type:'choice',choiceId:id})},disabled,cls);
 b.dataset.actionId=id;const a=view?.actions?.find(x=>x.id===id);if(a)b.dataset.family=actionFamily(a);b.setAttribute('aria-pressed',String(selectedChoice===id));b.classList.toggle('selected-choice',selectedChoice===id);return b
}
// Preserve all narrator text and its order. Only clearly delimited speech is styled;
// do not guess which NPC uttered each quote in a multi-speaker scene.
const actionFamilyInfo={
 social:{label:['Conversar y relacionarte','Talk & relationships'],tone:'social'},
 travel:{label:['Moverte y explorar','Travel & explore'],tone:'travel'},
 trade:{label:['Comprar y gestionar equipo','Trade & equipment'],tone:'trade'},
 rest:{label:['Comer, descansar y alojarte','Food, rest & lodging'],tone:'rest'},
 adventure:{label:['Misiones, trabajo y actividades','Quests, work & activities'],tone:'adventure'},
 other:{label:['Otras acciones','Other actions'],tone:'other'}
};
const textFold=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
function actionFamily(a){
 if(a.id==='shop:inn')return 'rest';
 if(a.id.startsWith('shop:')||/^(?:buy:|bank:|holding:|krysta-|appraise:|review-appraisal:|change:|drop:|pay:)/u.test(a.id)||['buy','change','drop','pay','examine'].includes(a.kind))return 'trade';
 if(['talk','social','recruit','dismiss','part','approach'].includes(a.kind)||/^(?:talk:|meet:|cast:|part:|approach:)/u.test(a.id))return 'social';
 if(['move','travel','look'].includes(a.kind))return 'travel';
 if(['consume','rest','lodging','deal','service','wait','recover','restore'].includes(a.kind)||/^(?:lodging:|home:)/u.test(a.id))return 'rest';
 if(['work','activity','quest','contact','initiative'].includes(a.kind)||/^(?:beat:|search:|director:)/u.test(a.id))return 'adventure';
 return 'other';
}
const actionReasons={bonus_limit:['Límite de bonificación diaria','Daily bonus limit'],worked_today:['Límite de trabajo o paga diaria','Daily work or wage limit'],work_hours:['La tarea debe terminar antes de las 18:00','Task must finish by 18:00'],too_exhausted:['Necesitas descansar','You need rest'],purse_full:['Bolsa llena','Purse full'],party_full:['Grupo completo','Party full'],not_enough_trust:['Falta confianza','Not enough trust'],purse:['Fondos insuficientes','Insufficient funds'],graveday:['No se zarpa en Tumbadía','No sailing on Graveday'],no_crew:['Falta contratar tripulación','No crew has signed on'],ship_hurt:['El casco necesita reparación','The hull needs repairs'],wages_due:['Hay sueldos atrasados','Back wages are owed'],impossible_check:['No es posible con este enfoque','Not achievable with this approach'],inventory_full:['Inventario lleno','Inventory full'],fight:['Estás en plena pelea','You are in a fight'],law:['La ley te tiene retenido','The law is holding you'],not_hurt:['No estás herido','You are not hurt']};
function subgroup(a){return a.id==='shop:inn'?'inn':a.id.startsWith('shop:')?'shop':a.kind||'other'}
function subgroupLabel(kind){return kind==='inn'?tr('Visitar posadas','Inn visits'):kind==='shop'?tr('Visitar tiendas','Shop visits'):loc(groupLabels[kind]||['Otras opciones','Other options'])}
function composeActionRow(a,locked){
 const b=choiceButton(loc(a.label),a.id,locked||!a.available,'action-row');
 if(a.reason)b.append(el('small',loc(actionReasons[a.reason]||a.reason),'action-reason'));
 if(a.check)b.append(el('small',checkCaption(a.check),'choice-check'));
 return b;
}
function renderActionGroups(){
 if(!view)return;
 const root=$('actionGroups'),all=(view.actions||[]).filter(a=>!/^(?:equip|stow|use|sell|give|drop):/u.test(a.id)),search=textFold($('actionSearch').value),includeUnavailable=$('showUnavailable').checked;
 if(!actionFilterWasSearching)for(const d of root.querySelectorAll('details[data-menu-key]')){if(d.open)actionGroupsOpen.add(d.dataset.menuKey);else actionGroupsOpen.delete(d.dataset.menuKey)}
 actionFilterWasSearching=Boolean(search);
 const locked=busy||!!pending||!!view.pendingCheck||view.status==='ended';
 const visible=all.filter(a=>(includeUnavailable||a.available)&&(!search||textFold([loc(a.label),a.id,loc(actionFamilyInfo[actionFamily(a)].label),subgroupLabel(subgroup(a)),a.check?checkCaption(a.check):'',a.reason?loc(actionReasons[a.reason]||a.reason):''].join(' ')).includes(search)));
 set('actionCount',tr('Disponibles: ','Available: ')+all.filter(a=>a.available).length+' / '+all.length+' · '+tr('Mostrando ','Showing ')+visible.length);
 $('clearActionSearch').disabled=!search;$('actionEmpty').hidden=visible.length!==0;
 root.replaceChildren();
 let first=true;
 for(const [family,meta] of Object.entries(actionFamilyInfo)){
  const rows=visible.filter(a=>actionFamily(a)===family);if(!rows.length)continue;
  const details=el('details',null,'action-family');details.dataset.family=family;details.dataset.menuKey='family:'+family;
  const title=el('summary');title.append(el('span',loc(meta.label)),el('small',String(rows.length),'group-count'));details.append(title);
  const initial=!actionGroupsInitialized&&first;
  details.open=Boolean(search)||actionGroupsOpen.has(details.dataset.menuKey)||initial;if(initial)actionGroupsOpen.add(details.dataset.menuKey);
  const subgroups=new Map();for(const a of rows){const key=subgroup(a);if(!subgroups.has(key))subgroups.set(key,[]);subgroups.get(key).push(a)}
  let subfirst=true;
  for(const [kind,actions] of subgroups){
   const sub=el('details',null,'action-subgroup');sub.dataset.menuKey=family+':'+kind;
   const sum=el('summary');sum.append(el('span',subgroupLabel(kind)),el('small',String(actions.length),'group-count'));sub.append(sum);
   const defaultOpen=initial&&subfirst;
   sub.open=Boolean(search)||actionGroupsOpen.has(sub.dataset.menuKey)||defaultOpen;if(defaultOpen)actionGroupsOpen.add(sub.dataset.menuKey);
   const list=el('div',null,'action-list');for(const a of actions)list.append(composeActionRow(a,locked));sub.append(list);details.append(sub);subfirst=false;
  }root.append(details);first=false;
 }
 if(!search)actionGroupsInitialized=true;
}
function renderChoiceSelection(){
 const sale=view?.properties?.sale,a=view?.actions?.find(x=>x.id===selectedChoice&&x.available)||(sale?.id===selectedChoice?{label:{es:'Compra: '+sale.name.es,en:'Buy: '+sale.name.en}}:null);
 const locked=busy||!!pending||!!view?.pendingCheck||view?.status==='ended';
 for(const prefix of ['story','actions']){
  $(prefix+'Selection').hidden=!a;
  set(prefix+'SelectionLabel',a?loc(a.label):'');
  $(prefix+'Confirm').disabled=locked||!a;$(prefix+'Cancel').disabled=locked;
 }
 set('choiceHint',a?tr('Confirma la acción seleccionada o toca la misma opción.','Confirm the selected action or tap the same choice again.'):tr('Elige una acción y confirma.','Choose an action and confirm.'));
}
const packIcons={hand:'M5 19l3-3M6 14l4 4M9 15 19 5V4h-1L8 14',off:'M9 8h6l1 11H8zM10 8V6a2 2 0 0 1 4 0v2M12 11v4',outfit:'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z',armor:'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',coat:'M9 3 4 7v13h6V9M15 3l5 4v13h-6V9M9 3l3 4 3-4',feet:'M8 3h6v9l6 3v5H8zM8 17h12',back:'M6 9a6 6 0 0 1 12 0v11H6zM9 14h6v4H9zM10 3h4',adorn:'M12 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12M9 4h6l-3 4z',food:'M4 11h16a8 8 0 0 1-16 0zM9 8V5M12 8V4M15 8V5',healing:'M10 3h4M11 3v5l-5 9a3 3 0 0 0 3 4h6a3 3 0 0 0 3-4l-5-9V3M8 15h8',papers:'M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4',treasure:'M12 2l6 7-6 13L6 9zM6 9h12',gear:'M4 8h16v12H4zM9 8V5h6v3M4 13h16',quest:'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z'};
function packIcon(kind){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','pack-icon');p.setAttribute('d',packIcons[kind]||packIcons.gear);s.append(p);return s}
const packCategories={arms:['Armas','Arms'],wear:['Vestir','Wear'],food:['Comida','Food'],healing:['Curación','Healing'],gear:['Equipo','Gear'],papers:['Papeles','Papers'],treasure:['Krysta','Krysta'],quest:['Misión','Quest']};
let packFilter=null,packOpen=null,packStay=false;
// Wearing, holding and using happen on the spot: one tap, no story scroll, the result under the slots.
async function packAct(id){if(busy||pending)return;packStay=true;set('packStatus','');try{await act({type:'choice',choiceId:id});if(!pending&&lastTurn?.narration)set('packStatus',lastTurn.narration)}finally{packStay=false}}
function openPackItem(id){packOpen=id;packFilter=null;$('inventorySearch').value='';renderGame();const row=[...$('inventory').children].find(r=>r.dataset.item===id);row?.scrollIntoView({block:'center',behavior:motion()});row?.querySelector('.pack-head')?.focus({preventScroll:true})}
function useInScene(name){showGamePane('story',{scroll:false});$('freeText').value=tr('Uso ','I use ')+name+tr(' para ',' to ');updateReplyCounter();$('freeText').scrollIntoView({block:'center',behavior:motion()});$('freeText').focus()}
function renderInventory(v,locked,defeated){
 const pack=v.pack||{slots:[],items:{}},items=v.inventory||[],byKey=Object.fromEntries(items.map(i=>[pack.items[i.id]?.key,i])),short=n=>loc(n).replace(/\s*\([^)]*\)/gu,'');
 const slots=$('packSlots');slots.replaceChildren();
 for(const s of pack.slots){const it=byKey[s.item],b=btn('',()=>{if(it)openPackItem(it.id);else{packFilter={hand:'arms',armor:'arms',off:'gear',back:'gear'}[s.id]||'wear';if(!items.some(i=>pack.items[i.id]?.category===packFilter))packFilter=null;renderInventory(v,locked,defeated);filterInventory()}},false,'pack-slot'+(it?' filled':''));b.append(packIcon(s.id),el('small',loc(s.name)),el('span',it?short(it.name):'—'));b.setAttribute('aria-label',loc(s.name)+': '+(it?loc(it.name):tr('vacío','empty')));slots.append(b)}
 const present=Object.keys(packCategories).filter(c=>items.some(i=>pack.items[i.id]?.category===c));if(!present.includes(packFilter))packFilter=null;
 const chips=$('packFilters');chips.replaceChildren();for(const c of [null,...present]){const b=btn(c?loc(packCategories[c]):tr('Todo','All'),()=>{packFilter=c;for(const x of chips.children)x.setAttribute('aria-pressed',String(x===b));filterInventory()},false,'pack-chip');b.setAttribute('aria-pressed',String(packFilter===c));chips.append(b)}
 const find=id=>(v.actions||[]).find(a=>a.id===id);
 const verb=(a,p)=>{const hand=['hand','off'].includes(p.slot);return {equip:hand?tr('Empuñar','Hold'):tr('Ponerme','Wear'),stow:hand?tr('Guardar','Put away'):tr('Quitarme','Take off'),change:tr('Ponerme','Wear'),consume:/^(?:Drink|Bebe)/u.test(a.label.en)?tr('Beber','Drink'):tr('Comer','Eat'),use:/^Apply/u.test(a.label.en)?tr('Aplicar','Apply'):tr('Beber','Drink'),drop:tr('Desechar uno','Discard one')}[a.kind]};
 textList('inventory',items.map(i=>{
  const p=pack.items[i.id]||{actions:[],category:'gear'},row=el('div',null,'line pack-item'),open=packOpen===i.id;row.dataset.item=i.id;row.dataset.category=p.category;row.dataset.search=[loc(i.name),loc(packCategories[p.category]),...(i.details?Object.values(i.details).filter(x=>typeof x==='string'):[])].join(' ');
  const top=el('div',null,'pack-top'),head=btn('',()=>{packOpen=packOpen===i.id?null:i.id;for(const r of $('inventory').children){const on=r.dataset.item===packOpen,b=r.querySelector('.pack-body');if(b){b.hidden=!on;r.querySelector('.pack-head').setAttribute('aria-expanded',String(on))}}},false,'pack-head'),copy=el('span',null,'pack-copy');
  copy.append(el('strong',loc(i.name)),el('small',(p.on?(['hand','off'].includes(p.slot)?tr('En mano','In hand'):tr('Puesto','Worn')):loc(packCategories[p.category]))+(i.qty>1?' · ×'+i.qty:''),p.on?'pack-on':''));
  head.append(packIcon(p.slot||p.category),copy);head.setAttribute('aria-expanded',String(open));top.append(head);
  const actions=p.actions.map(find).filter(Boolean),quick=actions.find(a=>['equip','stow','use','consume','change'].includes(a.kind));
  if(quick){const b=btn(verb(quick,p),()=>packAct(quick.id),locked||!quick.available,'pack-quick');b.dataset.packAction=quick.id;b.setAttribute('aria-label',loc(quick.label));top.append(b)}
  const body=el('div',null,'pack-body');body.hidden=!open;const bar=el('div',null,'pack-actions');
  if(quick&&!quick.available)body.append(el('p',loc(actionReasons[quick.reason]||quick.reason||''),'muted'));
  if(!i.details||i.details.kind!=='krysta')bar.append(btn(tr('Usar en la escena…','Use in the scene…'),()=>useInScene(short(i.name)),locked||defeated));
  for(const a of actions.filter(a=>['sell','give','drop'].includes(a.kind))){const b=choiceButton(a.kind==='drop'?verb(a,p):a.kind==='give'?tr('Dar a ','Give to ')+loc(v.npcs?.[a.npc]?.name||a.label):loc(a.label).replace(': '+loc(i.name),''),a.id,locked||!a.available,a.kind==='drop'?'discard-button':'');b.dataset.confirm=tr('toca otra vez','tap again');bar.append(b)}
  body.append(bar);
  if(i.details){const d=el('details',null,'inventory-details');d.append(el('summary',tr('Detalles del objeto','Item details')));for(const [k,label] of Object.entries(inventoryDetailLabels)){if(i.details[k])d.append(el('p',loc(label)+': '+i.details[k]))}if(i.details.kind==='krysta'){const q=i.examination?.appraisal;if(q?.version===2){const money=bits=>Number(bits/100).toLocaleString(lang==='es'?'es-PA':'en-US',{maximumFractionDigits:2})+tr(' anclas',' Anchors')+' ('+Number(bits/1000).toLocaleString(lang==='es'?'es-PA':'en-US',{maximumFractionDigits:3})+tr(' orsales',' Orsals')+')';d.firstChild.textContent=tr('Tasación provisional · ','Provisional appraisal · ')+money(q.valueBits)+tr(' por pieza',' per piece');d.append(el('p',tr('Rango estimado: ','Estimated range: ')+money(q.lowBits)+' – '+money(q.highBits)),el('p',tr('Porciones aproximadas de un pulgar: ','Estimated thumb-sized portions: ')+q.units+tr('. Valor de material, no precio de venta certificado.','. Material value, not a certified sale price.'),'muted'))}else d.append(el('p',q?tr('Tasación anterior desactualizada; selecciona completar la tasación.','Outdated appraisal; select Finish the appraisal.'):i.examination?tr('Examinado; falta completar la tasación.','Examined; appraisal still needs completion.'):tr('Valor no verificado; requiere tasación.','Value unverified; appraisal required.'),'muted'))}body.append(d);const paper=i.examination?.writtenAppraisal,q=i.examination?.appraisal;if(paper&&q?.version===2){const doc=el('details',null,'inventory-details');doc.append(el('summary',tr('📜 Tasación escrita · en tu poder','📜 Written appraisal · in your possession')),el('p',loc(i.name)),el('p',tr('Emitida por el tasador de Krysta · Goldwind','Issued by the Krystawright · Goldwind')),el('p',tr('Valor estimado por pieza: ','Estimated value per piece: ')+Number(q.valueBits/100).toLocaleString(lang==='es'?'es-PA':'en-US',{maximumFractionDigits:2})+tr(' anclas',' Anchors')),el('p',tr('Rango: ','Range: ')+Number(q.lowBits/100).toLocaleString()+' – '+Number(q.highBits/100).toLocaleString()+tr(' anclas',' Anchors')),el('p',tr('Nota de valoración provisional, no certificado del Registro ni oferta de compra.','Provisional valuation note, not a Registry certificate or purchase offer.'),'muted'));body.append(doc)}const appraisal=(v.actions||[]).find(a=>(a.id==='appraise:'+i.id||a.id==='review-appraisal:'+i.id)&&a.available);if(appraisal)body.append(choiceButton(loc(appraisal.label),appraisal.id,locked,'local-action'));for(const action of (v.actions||[]).filter(a=>a.id==='krysta-quote:'+i.id||a.id.startsWith('krysta-sell:'+i.id+':')))body.append(choiceButton(loc(action.label),action.id,locked||!action.available,'local-action'))}const tools=el('details',null,'inventory-details');tools.append(el('summary',tr('Corregir registro','Correct the record')));if(session?.features?.inventoryCorrection&&(v.inventoryEditable||[]).includes(i.id)){const controls=el('div',null,'inventory-tools');controls.append(btn(tr('Corregir','Correct'),()=>openInventoryEditor(i.details?'edit':'quantity',i),locked||defeated),btn(tr('Retirar','Remove'),()=>openInventoryEditor('remove',i),locked||defeated));tools.append(controls)}if(tools.children.length>1)body.append(tools);
  row.append(top,body);return row}),tr('Tu bolsa está vacía.','Your pack is empty.'));
}
function filterInventory(){
 const search=textFold($('inventorySearch').value),rows=[...$('inventory').querySelectorAll(':scope > .line')];
 let shown=0;for(const row of rows){const match=(!packFilter||row.dataset.category===packFilter)&&(!search||textFold(row.dataset.search||row.textContent).includes(search));row.hidden=!match;if(match)shown++}
 set('inventoryCount',tr('Objetos: ','Items: ')+shown+' / '+rows.length);$('inventoryEmpty').hidden=rows.length===0||shown!==0;
}
function renderWorkspaceHud(v,c,focus){
 set('hudHero',c.name);set('hudArea',[$('place').textContent,$('district').textContent].filter(Boolean).join(' · '));set('hudTime',$('clock').textContent);
 // The day of the adventure, and the whole days behind it.
 const day=view.clock?.dayOfStory,gone=day-1;set('hudDays',!(day>0)?'':tr('Día ','Day ')+day+tr(' de tu aventura',' of your adventure')+(gone?' · '+(gone===1?tr('ha pasado 1 día','1 day has passed'):tr('han pasado '+gone+' días',gone+' days have passed')):''));
 set('hudHp',v.health.current+' / '+v.health.max);$('hudHpBar').max=v.health.max;$('hudHpBar').value=v.health.current;
 $('hudHealth').classList.toggle('low',v.health.current/v.health.max<=.3);set('hudPartyCount',(v.party?.companions||[]).length);
 set('actionLocation',$('hudArea').textContent);set('worldLocation',$('hudArea').textContent);
 set('composerFocus',focus?tr('Con ','With ')+loc(focus.name):'');$('composerFocus').hidden=!focus;
 $('actionSearch').placeholder=tr('Ej. tienda, viaje, hablar','E.g. shop, travel, talk');$('inventorySearch').placeholder=tr('Nombre del objeto','Item name');
 $('repairTools').hidden=$('retconPanel').hidden&&$('continuityPanel').hidden;
 const storyTab=$('gameStoryNav');storyTab.classList.toggle('needs-roll',Boolean(v.pendingCheck));
 storyTab.setAttribute('aria-label',v.pendingCheck?tr('Rol · tirada pendiente','Roleplay · roll pending'):t('navStory'));
 updateReplyCounter();renderChoiceSelection();filterInventory();measureDock();
}
function storyParts(value,ooc=false,speech=[]){
 const text=String(value??'');
 if(ooc)return [{kind:'narration',text}];
 const parts=[];let cursor=0,index=-1;
 const pattern=/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu;
 for(const match of text.matchAll(pattern)){
  index++;
  const content=match[0].slice(1,-1).trim(),named=speech.some(x=>x.index===index);
  if(!content||(!named&&!/\s/u.test(content)&&!/[.!?…¡¿]/u.test(content)))continue;
  if(match.index>cursor)parts.push({kind:'narration',text:text.slice(cursor,match.index)});
  parts.push({kind:'dialogue',text:match[0],index});cursor=match.index+match[0].length;
 }
 if(cursor<text.length||!parts.length)parts.push({kind:'narration',text:text.slice(cursor)});
 return parts;
}
// A color is a visual signature, not an alignment, emotional state or relationship rating.
// Keep canonical signature colors; other identities are deterministically mapped from their persistent NPC id.
const DIALOGUE_PALETTE=Object.freeze(['teal','amber','blue','wine','violet','copper','slate','moss','aqua','rose','indigo','coral','lime','sky','plum','ochre']);
const KNOWN_DIALOGUE=Object.freeze({'canon:emma-lindholm':'teal','canon:andy-lodge-clerk':'amber','canon:avalan-grant':'wine','canon:lucy-grant':'violet','canon:brag':'copper','local:oswin':'blue','local:nell':'slate'});
function dialogueTone(id){
 if(typeof id!=='string'||!id)return 'neutral';
 if(Object.hasOwn(KNOWN_DIALOGUE,id))return KNOWN_DIALOGUE[id];
 let hash=2166136261;for(const ch of id)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 return DIALOGUE_PALETTE[(hash>>>0)%DIALOGUE_PALETTE.length];
}
function dialogueName(speaker){const name=speaker?.name;return typeof name==='string'?name:name?.[lang]||name?.en||name?.es||''}
// A quote stands in its own card, so the comma or period that closed it in the prose would open the next line alone:
// "«…», comenta Didi." reads "Comenta Didi." under the card. Display only; the stored text keeps its punctuation.
function tidyBeats(parts){
 return parts.map((p,at)=>{
  if(p.kind!=='narration'||parts[at-1]?.kind!=='dialogue')return {...p,at};
  const text=p.text.replace(/^\s*[,;:.](?![.\d])\s*/u,m=>/\n/.test(m)?'\n\n':'');
  return {...p,at,text:text===p.text?p.text:text.replace(/^(\s*[—–-]?\s*)(\p{Ll})/u,(m,a,b)=>a+b.toLocaleUpperCase(lang==='es'?'es':'en'))};
 });
}
function renderStory(text,ooc,turn){
 const root=$('story');root.replaceChildren();
 if(!ooc&&turn?.arrival)root.append(el('p',tr('Llegada confirmada: ','Arrival confirmed: ')+loc(turn.arrival),'muted'));
 const tagged=Array.isArray(turn?.speech),speech=tagged?turn.speech:[];
 const parts=storyParts(text,ooc,speech),count=parts.filter(p=>p.kind==='dialogue').length;
 for(const part of tidyBeats(parts)){
  if(part.kind==='dialogue'){
   // Old turns have only a primary speaker; never assume it spoke multiple quotes.
   const speaker=tagged?speech.find(x=>x.index===part.index):count===1?turn?.speaker:null;
   const tone=dialogueTone(speaker?.id),name=dialogueName(speaker);
   const block=el('blockquote',null,'npc-dialogue dialogue-'+tone);
   if(name&&speaker?.id){block.setAttribute('data-speaker-id',speaker.id);block.append(el('span',name,'dialogue-name'))}
   block.append(el('span',part.text,'dialogue-text'));root.append(block);
  }else{
// The cards bring their own margin: the blank lines around them stay in the text, folded out of sight.
   const at=part.at,m=part.text.match(/^(\s*)([\s\S]*?)(\s*)$/u),gap=(s,fold)=>{if(s)root.append(fold&&s.includes('\n')?el('span',s,'story-gap'):document.createTextNode(s))};
   gap(m[1],parts[at-1]?.kind==='dialogue');gap(m[2]);gap(m[3],parts[at+1]?.kind==='dialogue');
  }
 }
}
function renderWorldOpportunities(locked){
 const root=$('worldOpportunityPanel'),all=view.worldOpportunities||[];
 root.replaceChildren();root.hidden=!all.length;
 if(!all.length)return;
 root.append(el('h3',tr('Sucede cerca de ti','Happening nearby')));
 for(const e of all){
   const card=el('div',null,'opportunity-entry');
   card.append(el('strong',loc(e.title)),el('p',loc(e.description)),el('p',tr('Disponible durante ','Available for ')+Math.floor(e.minutesLeft/60)+'h '+e.minutesLeft%60+' min · '+tr('tiempo del mundo','world time'),'muted'),choiceButton(loc(e.label),e.actionId,locked,'local-action'));
   root.append(card);
 }
}
const inventoryDetailLabels={description:{en:'Description',es:'Descripción'},origin:{en:'Origin',es:'Procedencia'},acquisition:{en:'Acquisition',es:'Adquisición'},documentation:{en:'Documentation',es:'Documentación'},assessment:{en:'Unverified assessment notes',es:'Notas de tasación sin verificar'}};
function closeInventoryEditor(){inventoryEdit=null;inventoryRequest=null;$('inventoryForm').hidden=true;}
function openInventoryEditor(op,item=null,draft=null){
 if(!session?.features?.inventoryCorrection||busy||pending||!save||view?.pendingCheck||view?.status!=='active')return;
 showGamePane('character',{scroll:false});
 inventoryEdit={op,id:item?.id||null,saveId:save.id,version:save.version,item};inventoryRequest=null;
 const custom=op==='add'||op==='edit',data=draft||item||{};
 $('inventoryCustomFields').hidden=!custom;$('inventoryQtyBox').hidden=!['add','edit','quantity'].includes(op);$('inventoryBitsBox').hidden=op!=='coins';
 $('inventoryNameEn').value=data.name?.en||'';$('inventoryNameEs').value=data.name?.es||'';$('inventoryKind').value=data.details?.kind||'other';
 for(const k of Object.keys(inventoryDetailLabels))$('inventory'+k[0].toUpperCase()+k.slice(1)).value=data.details?.[k]||'';
 $('inventoryQty').value=data.qty||1;$('inventoryBits').value=view.purse.bits;
 $('inventoryReason').value=draft?tr('Posesión establecida previamente por el DM.','Possession previously established by the GM.'):'';
 $('inventoryConfirmed').checked=false;$('inventoryForm').hidden=false;$('inventoryPanel').open=true;
 renderInventoryEditor(false);$('inventoryForm').scrollIntoView({block:'start',behavior:'smooth'});
}
function renderInventoryEditor(locked){
 const enabled=!!session?.features?.inventoryCorrection;
 $('inventoryEditor').hidden=!enabled;
 if(inventoryEdit&&(inventoryEdit.saveId!==save.id||inventoryEdit.version!==save.version))closeInventoryEditor();
 const texts={inventoryAdd:tr('Agregar objeto','Add item'),inventoryCoins:tr('Corregir dinero','Correct money'),inventoryAskGM:tr('Pedir corrección al DM','Ask GM for correction'),inventoryHelp:tr('Alpha: corrige solo posesiones o dinero ya establecidos. No es una compra ni una recompensa. Los objetos de misión están protegidos.','Alpha: correct only possessions or money already established. Not a purchase or reward. Quest items are protected.'),inventoryNameEnLabel:tr('Nombre (inglés; opcional si hay español)','Name (English; optional if Spanish supplied)'),inventoryNameEsLabel:tr('Nombre (español; opcional si hay inglés)','Name (Spanish; optional if English supplied)'),inventoryKindLabel:tr('Tipo de objeto','Item type'),inventoryQtyLabel:tr('Cantidad total','Total quantity'),inventoryBitsLabel:tr('Saldo correcto (Olas)','Correct balance (Bits)'),inventoryReasonLabel:tr('Motivo de la corrección','Reason for correction'),inventoryConfirmLabel:tr('Confirmo que esto corrige el estado de mi partida.','I confirm this corrects the state of my save.'),inventorySave:tr('Confirmar corrección','Confirm correction'),inventoryCancel:tr('Cancelar','Cancel')};
 for(const [id,label] of Object.entries(texts))set(id,label);
 for(const [k,label] of Object.entries(inventoryDetailLabels))set('inventory'+k[0].toUpperCase()+k.slice(1)+'Label',loc(label));
 $('inventoryKind').options[0].textContent=tr('Otro','Other');
 for(const id of ['inventoryAdd','inventoryCoins','inventoryAskGM','inventorySave'])$(id).disabled=locked||!enabled;
 if(inventoryEdit){set('inventoryFormTitle',({add:tr('Restaurar una posesión','Restore a possession'),edit:tr('Editar objeto único','Edit unique item'),quantity:tr('Corregir cantidad','Correct quantity'),remove:tr('Retirar ','Remove ')+loc(inventoryEdit.item?.name),coins:tr('Corregir saldo','Correct balance')})[inventoryEdit.op]);}
 const draft=lastTurn?.inventoryCorrection,box=$('inventoryDraft');box.replaceChildren();box.hidden=!enabled||!draft;
 if(enabled&&draft){box.append(el('strong',tr('Corrección sugerida por el DM','GM inventory correction draft')),el('p',draft.qty+' × '+loc(draft.name)),el('p',tr('Aún no se ha aplicado. Revisa los detalles y confirma.','Not applied yet. Review the details and confirm.'),'muted'),btn(tr('Revisar corrección','Review correction'),()=>openInventoryEditor('add',null,draft),locked,'local-action'))}
}
$('inventoryAdd').onclick=()=>openInventoryEditor('add');
$('inventoryCoins').onclick=()=>openInventoryEditor('coins');
$('inventoryAskGM').onclick=()=>{if(!busy&&!pending&&!view?.pendingCheck){showGamePane('story',{scroll:false});$('freeText').value=tr('OOC: Corrección de inventario: ','OOC: Inventory correction: ');updateReplyCounter();$('freeText').scrollIntoView({block:'center',behavior:'smooth'});$('freeText').focus();}};
$('inventoryCancel').onclick=closeInventoryEditor;
$('inventoryForm').onsubmit=async e=>{
 e.preventDefault();if(!inventoryEdit||busy||pending||!save||view.pendingCheck||!$('inventoryConfirmed').checked)return;
 const {op,id,version}=inventoryEdit,reason=$('inventoryReason').value.trim();let correction={op};
 if(!reason||save.version!==version)return;
 if(op==='coins')correction.bits=Number($('inventoryBits').value);
 if(op==='quantity'||op==='remove'||op==='edit')correction.id=id;
 if(['quantity','add','edit'].includes(op))correction.qty=Number($('inventoryQty').value);
 if(op==='add'||op==='edit'){
  const en=$('inventoryNameEn').value.trim(),es=$('inventoryNameEs').value.trim();if(!en&&!es){set('inventoryStatus',tr('Escribe un nombre.','Enter an item name.'));return;}
  correction.name={en:en||es,es:es||en};correction.details={kind:$('inventoryKind').value};
  for(const k of Object.keys(inventoryDetailLabels))correction.details[k]=$('inventory'+k[0].toUpperCase()+k.slice(1)).value.trim();
 }
 const fingerprint=JSON.stringify({version,reason,correction});
 if(inventoryRequest?.fingerprint!==fingerprint)inventoryRequest={fingerprint,body:{requestId:crypto.randomUUID(),expectedVersion:version,confirmed:true,reason,correction}};
 busy=true;clearError();renderGame();
 try{const r=await api('saves/'+save.id+'/inventory','POST',inventoryRequest.body);save=r.save;view=r.view;lastTurn=r.turn;closeInventoryEditor();resetJournal();$('retconForm').hidden=true;set('inventoryStatus',tr('Corrección guardada. Puedes deshacerla con Retcon.','Correction saved. You can undo it with Retcon.'));try{await loadHistory(true)}catch(err){error(err);turns=[r,...turns.filter(t=>t.version!==r.version)]}}
 catch(err){error(err);const msg={inventory_duplicate:tr('Ya tienes un objeto con ese nombre. Corrige su cantidad o detalles.','You already own an item with that name. Correct its quantity or details.'),inventory_protected:tr('Este objeto está protegido.','This item is protected.'),inventory_unchanged:tr('No hay cambios.','No changes.'),stale_version:tr('Recarga la partida antes de corregir.','Reload the save before correcting.')};set('inventoryStatus',msg[err.code]||tr('No se pudo guardar la corrección.','Could not save the correction.'));if(err.status===409)closeInventoryEditor()}
 finally{busy=false;renderGame()}
};
function renderObjectives(locked){
 const all=view.objectives||[],active=all.find(g=>g.status==='active'),paused=all.find(g=>g.status==='paused'),g=active||paused||all[0];
 const root=$('objectiveProgress'),actions=$('objectiveActions');
 set('objectiveSummary',active?tr('Objetivo: ','Objective: ')+active.title:tr('Objetivo personal','Personal objective'));
 root.replaceChildren();actions.replaceChildren();
 const cmd=verb=>act({type:'free',text:'Goal: '+verb});
 if(g){
   if(!active)root.append(el('strong',g.title),el('p',g.status==='paused'?tr('Pausado','Paused'):g.status==='completed'?tr('Completado por ti','Marked complete by you'):tr('Cancelado','Cancelled'),'muted'));
   if(g.milestones?.length){const list=el('ul');for(const m of g.milestones)list.append(el('li',loc(m.label)));root.append(list)}
   else root.append(el('p',tr('Sin avances confirmados todavía.','No confirmed progress yet.'),'muted'));
   if(active&&g.attempts>=3)root.append(el('p',tr('La búsqueda está estancada. Pide una pista concreta o prueba otra vía.','The search has stalled. Ask for a concrete lead or try another approach.'),'muted'));
 }
 if(active){
   actions.append(btn(tr('Pausar','Pause'),()=>cmd('pause'),locked),btn(tr('Marcar completado','Mark complete'),()=>cmd('complete'),locked),btn(tr('Cancelar','Cancel'),()=>cmd('cancel'),locked));
 }else if(paused)actions.append(btn(tr('Reanudar','Resume'),()=>cmd('resume'),locked));
 set('objectiveLabel',active?tr('Cambiar objetivo','Change objective'):tr('Fijar un objetivo','Set an objective'));
 set('objectiveSet',tr('Guardar objetivo','Track objective'));$('objectiveText').disabled=locked;$('objectiveSet').disabled=locked;
}
$('objectiveForm').onsubmit=e=>{
 e.preventDefault();const input=$('objectiveText'),title=input.value.trim();if(title.length<3||title.length>140||busy||pending||view?.pendingCheck||view?.status!=='active')return;
 input.value='';act({type:'free',text:'Goal: '+title});
};
function renderLivingOrigins(locked){
 const c=view.character,profile=globalThis.KalvatarOrigins?.livingProfile(c.lifePath,lang),root=$('livingOriginsBody');
 $('livingOriginsPanel').hidden=!profile;root.replaceChildren();
 if(!profile)return;
 set('livingOriginsTitle',tr('Mi pasado','My past'));
 const memory=el('p',profile.memories.map(m=>m.label).join(' · '),'muted');root.append(memory);
 const active=(view.objectives||[]).some(g=>g.status==='active'||g.status==='paused');
 if(c.goal&&!active){const block=el('div',null,'connection-card');block.append(el('strong',tr('Mi ambición','My ambition')),el('p',c.goal),btn(tr('Convertirla en objetivo','Track as objective'),()=>{$('objectivePanel').open=true;$('objectiveText').value=c.goal.slice(0,140);$('objectiveText').focus()},locked));root.append(block)}
 const available=globalThis.KalvatarOrigins.originActions(c.lifePath,c.profession,view.actions||[]);
 if(available.length){const section=el('div',null,'connection-card');section.append(el('strong',tr('Oportunidades afines aquí','Relevant opportunities here')));for(const a of available)section.append(choiceButton(loc(a.label),a.id,locked,'local-action'));root.append(section)}
 const contacts=el('div',null,'connection-card');contacts.append(el('strong',tr('Personas de mi pasado','People from my past')),el('p',tr('Define quién era esa persona. No está confirmada en el mundo hasta que la registres y la encuentres.','Decide who that person was. They are not confirmed in the world until you register and find them.'),'muted'));
 for(const tie of profile.ties)contacts.append(btn(tie.role,()=>{$('connectionsPanel').open=true;openContact();$('contactKind').value=tie.kind;$('contactRole').value=tie.role.slice(0,100);$('contactNotes').value=tie.notes;$('contactLead').value=tie.lead;$('contactName').focus();$('contactForm').scrollIntoView({block:'nearest'})},locked||(view.personalConnections||[]).length>=6));
 root.append(contacts);
}
// The help panel only searches actions already offered by the server. Opening
// it never submits a turn, sends a report or replays the player's words.
function closeHelp(){
 $('stuckPanel').hidden=true;$('stuckPanel').replaceChildren();
 $('signalStuck').setAttribute('aria-expanded','false');
}
function helpMatches(goal){
 const words=s=>textFold(s).match(/[\p{L}\p{N}]+/gu)||[];
 const skip=new Set('the and for with from una las los por del con para que quiero busco find want please favor'.split(' '));
 const keys=new Set(words(goal).filter(w=>w.length>=3&&!skip.has(w)));
 const pay=/\b(?:pag\w*|cobr\w*|pay|paid|bill)\b/u.test(textFold(goal));
 const inn=/\b(?:posada|taberna|mostrador|inn|tavern|counter)\b/u.test(textFold(goal))||Object.values(view.npcs||{}).some(n=>n.met&&n.shopKind==='inn'&&n.placeId===view.location.placeId&&n.siteId===view.location.siteId&&keys.has(textFold(loc(n.name)).split(' ')[0]));
 return (view.actions||[]).map(a=>{
   const label=words(loc(a.label));
   let score=label.filter(w=>keys.has(w)).length;
   if(pay&&a.id==='bill:pay')score+=3;
   if(inn&&a.id==='shop:inn')score+=2;
   return {a,score};
 }).filter(r=>r.score>0&&(r.a.available||actionReasons[r.a.reason]))
   .sort((x,y)=>y.score-x.score||Number(y.a.available)-Number(x.a.available)).slice(0,4);
}
function openHelp(){
 if($('signalStuck').disabled)return;
 clearChoice();
 const panel=$('stuckPanel'),input=el('input'),results=el('div',null,'choices');
 panel.hidden=false;$('signalStuck').setAttribute('aria-expanded','true');
 input.id='stuckGoal';input.type='search';input.maxLength=500;
 input.placeholder=tr('Ej. Relvin, posada, pagar','E.g. Relvin, inn, pay');
 const last=turns.slice(0,3).map(journalInput).find(i=>i?.type==='free'&&i.text);
 input.value=$('freeText').value.trim()||last?.text||'';
 const label=el('label',tr('¿Qué intentabas hacer?','What were you trying to do?'));label.htmlFor=input.id;
 function search(){
   clearChoice();const hits=helpMatches(input.value);
   results.replaceChildren(...hits.map(({a})=>composeActionRow(a,false)));
   if(!hits.length)results.append(el('small',tr('Prueba con un nombre o una palabra del lugar.','Try a name or a word from the location.'),'muted'));
 }
 input.oninput=search;
 const close=()=>{clearChoice();closeHelp();$('signalStuck').focus()};
 panel.onkeydown=e=>{if(e.key==='Escape')close()};
 const hint=btn(tr('Pedir pista al DM sobre el último turno · 1 turno','Ask the GM about the last turn · 1 turn'),()=>act({type:'direction',text:tr('Estoy frustrado.','I am frustrated.')}));
 hint.id='stuckHint';
 panel.replaceChildren(label,input,el('small',tr('Buscar aquí es gratis. Toca una opción para revisarla y otra vez para confirmar.','Searching here is free. Tap an option to review it and again to confirm.'),'muted'),results,
   btn(tr('Ver todas las acciones','View all actions'),()=>{closeHelp();$('actionSearch').value='';renderActionGroups();showGamePane('actions')}),
   hint,btn(tr('Cerrar','Close'),close));
 search();panel.scrollIntoView({block:'nearest'});
}
function renderRequestStall(locked){
 const root=$('requestStallPanel');root.replaceChildren();
 const n=view.history?.requestStall?.count||0;root.hidden=n<2||view.status!=='active';
 if(root.hidden)return;
 root.append(el('strong',tr('La petición podría seguir pendiente','This request may still be unresolved')),el('p',tr('Has repetido la misma petición sin un cambio confirmado. Pide al DM una resolución concreta o el requisito que falta; no se confirma ningún resultado automáticamente.','You have repeated this request without a confirmed change. Ask the GM for a concrete resolution or the missing requirement; no outcome is granted automatically.'),'muted'),btn(tr('Pedir resolución al DM','Ask for a resolution'),()=>{$('directorPanel').open=true;$('directorText').value=tr('Resuelve mi última petición si existe una acción válida. Si no, dime exactamente qué requisito falta y ofrece un paso concreto disponible; no repitas la promesa ni inventes un resultado.','Resolve my last request if there is a valid action. Otherwise tell me exactly what requirement is missing and offer one available concrete next step; do not repeat the promise or invent an outcome.');$('directorText').focus();$('directorPanel').scrollIntoView({block:'nearest'})},locked));
}
const bondLabels={strained:['Tensa','Strained'],wary:['Cautelosa','Wary'],neutral:['Se conocen','Acquainted'],warm:['Cordial','Cordial'],trusted:['De confianza','Trusted']};
const tieLabels={warm:['Buena sintonía','Warm rapport'],strained:['Relación tensa','Strained rapport'],cordial:['Trato cordial','Cordial rapport'],tense:['Algo de tensión','Some tension'],travel:['Han viajado juntos','Travel companions'],exchange:['Han conversado','Shared exchange']};
const milestoneLabels={met:['Primer encuentro registrado','First recorded meeting'],reunited:['Volvieron a conversar','Rejoined the encounter'],joined:['Se unió al grupo','Joined your party'],parted:['Se separaron','Parted ways'],journey:['Viajaron juntos','Travelled together'],quest:['Compartieron un logro','Shared an accomplishment'],standing:['Cambio en la relación','Relationship changed']};
const dimensionLabels={trust:['Confianza','Trust'],respect:['Respeto','Respect'],affection:['Afecto','Affection']};
function relationshipMeter(key,value){
 const label=loc(dimensionLabels[key]),v=Math.max(-10,Math.min(10,value||0)),tone=v>0?'positive':v<0?'negative':'neutral';
 const row=el('div',null,'relationship-meter'),bar=el('div',null,'relationship-track'),fill=el('span',null,'relationship-fill '+tone);
 bar.setAttribute('role','meter');bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuemin','-10');bar.setAttribute('aria-valuemax','10');bar.setAttribute('aria-valuenow',String(v));
 fill.style.width=(Math.abs(v)*5)+'%';bar.append(fill);row.append(el('small',label),bar,el('span',signed(v),'relationship-value '+tone));return row;
}
let editingNote=null,noteDraft=null;
async function saveAuthor(body){
 if(busy||pending||view?.pendingCheck||view?.status!=='active'||!save)return false;
 busy=true;clearError();renderGame();
 try{const r=await api('saves/'+save.id+'/contacts','POST',{expectedVersion:save.version,...body});save=r.save;view=r.view;selectedChoice=null;return true}
 catch(err){error(err);return false}finally{busy=false;renderGame()}
}
async function saveNote(id,text){if(await saveAuthor({note:{id,text}})){editingNote=null;noteDraft=null;renderGame()}}
const tieStages={unnamed:['Se gustan y no lo entienden','Drawn to each other, and do not understand it'],named:['Ya lo saben y no lo han dicho','They know, and have not said it'],secret:['Tienen algo y te lo ocultan','They have something and hide it from you'],open:['Ya lo sabes','You know']};
function renderTies(locked){
 const box=$('tiesBox'),t=view?.ties;box.replaceChildren();if(!t)return;
 const d=el('details',null,'relationship-network');d.id='secretTies';d.open=tiesOpen;d.ontoggle=()=>{tiesOpen=d.open};
 d.append(el('summary',tr('Lazos secretos','Secret ties')+' · '+t.list.length+'/'+t.max),el('p',tr('Algo que crece entre dos personas de tu historia. Tú lo sabes; tu personaje no. El DM lo deja ver poco a poco y no lo confiesa antes de tiempo.','Something growing between two people in your story. You know; your character does not. The DM lets it show little by little and does not confess it early.'),'muted'));
 const stageSelect=(value,on)=>{const s=el('select');for(const [k,l] of Object.entries(tieStages)){const o=el('option',loc(l));o.value=k;s.append(o)}s.value=value;s.disabled=locked;if(on)s.onchange=()=>on(s.value);s.setAttribute('aria-label',tr('Etapa','Stage'));return s};
 const autoBox=(value,on)=>{const l=el('label',null,'tie-auto'),c=el('input');c.type='checkbox';c.checked=value;c.disabled=locked;if(on)c.onchange=()=>on(c.checked);l.append(c,' ',tr('Que avance solo','Let it move on its own'));return [l,c]};
 for(const x of t.list){
  const card=el('article',null,'connection-card secret-tie');card.append(el('strong',x.names.map(loc).join(' ↔ ')));
  if(x.paused)card.append(el('p',tr('En pausa: tus ajustes de romance o una de estas personas no lo permiten ahora.','Paused: your romance settings, or one of these people, do not allow it now.'),'muted'));
  card.append(stageSelect(x.stage,stage=>saveAuthor({tie:{id:x.id,stage,auto:x.auto}})),autoBox(x.auto,auto=>saveAuthor({tie:{id:x.id,stage:x.stage,auto}}))[0],btn(tr('Quitar lazo','Remove tie'),()=>saveAuthor({tie:{id:x.id,remove:true}}),locked));d.append(card);
 }
 if(!t.allowed)d.append(el('p',tr('Para usarlos, activa el romance y confirma que tu personaje es adulto en Session Zero.','To use them, turn romance on and confirm your character is an adult in Session Zero.'),'muted'));
 else if(t.list.length<t.max){
  if(t.people.length<2)d.append(el('p',tr('Hacen falta dos personas adultas que ya conozcas en esta partida.','You need two adults you already know in this save.'),'muted'));
  else{
   const form=el('form',null,'note-form tie-form'),pick=(id,label,i)=>{const l=el('label',label),s=el('select');s.id=id;l.htmlFor=id;for(const p of t.people){const o=el('option',loc(p.name));o.value=p.id;s.append(o)}s.selectedIndex=i;s.disabled=locked;form.append(l,s);return s};
   const a=pick('tieA',tr('Entre','Between'),0),b=pick('tieB',tr('y','and'),1),stage=stageSelect('unnamed'),[autoLabel,auto]=autoBox(true);form.append(stage,autoLabel);
   const ok=el('button',tr('Crear lazo','Create tie'),'primary');ok.type='submit';ok.disabled=locked;form.append(ok);
   form.onsubmit=e=>{e.preventDefault();tiesOpen=true;saveAuthor({tie:{a:a.value,b:b.value,stage:stage.value,auto:auto.checked}})};d.append(form);
  }
 }
 box.append(d);
}
let tiesOpen=false;
function relationshipBadge(n,mood){
 if(mood!=='neutral'&&bondLabels[mood])return loc(bondLabels[mood]);
 if(['together','engaged','married'].includes(n.bond?.stage))return tr('Pareja','Partner');
 if(view.party?.companions?.includes(n.id))return tr('En tu grupo','In your party');
 return loc(bondLabels.neutral);
}
function relationshipDate(n,locked){
 const {stage,since}=n.bond;
 const labels={together:['En pareja','Together'],engaged:['Compromiso','Engagement'],married:['Boda','Wedding']};
 const wrap=el('div',null,'relationship-bond');
 if(!labels[stage]){
  wrap.textContent=stage==='ended'?tr('Fueron pareja','Once together'):tr('Hay algo entre ustedes','There is something between you');
  return wrap;
 }
 const start=loc(labels[stage]);
 wrap.append(el('small',since?start+(stage==='together'?tr(' desde el día ',' since day '):tr(' · Día ',' · Day '))+since:start+tr(' · Sin fecha',' · Date unknown')));
 const edit=el('details'),form=el('form'),label=el('label',start+tr(' (día de la historia)',' (story day)'));
 edit.append(el('summary',tr('Corregir fecha','Correct date')));
 const day=el('input');day.type='number';day.min='1';day.max=String(view.clock.dayOfStory);day.required=true;day.disabled=locked;
 if(since)day.value=String(since);
 label.append(day);
 const submit=el('button',tr('Guardar fecha','Save date'));submit.type='submit';submit.disabled=locked;
 form.append(label,el('small',tr('Guardar la fecha impide deshacer el turno anterior.','Saving the date prevents undoing the previous turn.')),submit);edit.append(form);wrap.append(edit);
 form.onsubmit=async e=>{e.preventDefault();await saveAuthor({bondDate:{id:n.id,stage,since:day.valueAsNumber}})};
 return wrap;
}
function relationshipCard(n,locked,compact=false){
 if(!n)return el('div');
 const b=view.socialRelationships?.bonds?.[n.id]||{},mood=b.mood||'neutral',card=el('article',null,'relationship-card');
 const header=el('div',null,'relationship-header'),url=asset(n.image);
 if(url){const img=el('img');img.src=url;img.alt='';img.loading='lazy';header.append(img)}
 const info=el('div',null,'relationship-identity');info.append(el('strong',loc(n.name)),el('small',loc(n.role),'muted'));
 const badge=el('span',relationshipBadge(n,mood),'relationship-mood '+mood);info.append(badge);
 if(n.bond)info.append(relationshipDate(n,locked));
 if(compact){
  const presence=view.companionPresence?.find(p=>p.id===n.id);
  if(presence)info.append(el('small',presence.present?tr('Contigo','With you'):tr('Espera afuera','Waiting outside'),'muted'));
 }
 header.append(info);card.append(header);
 const meters=el('div',null,'relationship-meters');
 for(const key of Object.keys(dimensionLabels))meters.append(relationshipMeter(key,n.relationship?.[key]||0));
 card.append(meters);
 if(b.interactions||b.journeys){
  const count=(b.interactions||0)+' '+tr('encuentros registrados','recorded interactions')+' · '+(b.journeys||0)+' '+tr('desplazamientos juntos','shared trips');
  const days=Math.max(0,(view.clock?.dayOfStory||0)-(b.lastDay||0));
  card.append(el('p',count,'relationship-meta'));
  if(b.lastDay)card.append(el('p',days===0?tr('Último contacto: hoy','Last contact: today'):tr('Último contacto: hace ','Last contact: ')+days+tr(' días',' days ago'),'muted relationship-meta'));
 }
 if(b.preferences){const tastes=el('details',null,'relationship-history');tastes.append(el('summary',tr('Gustos y costumbres','Tastes & habits')));
  for(const pref of Object.values(b.preferences))tastes.append(el('p',pref.text,'relationship-meta'));
  card.append(tastes);
 }
 if(b.wish)card.append(el('p',tr('Último deseo expresado: ','Last expressed wish: ')+b.wish.text,'relationship-meta'));
 if(b.next){const by={interactions:[tr(' encuentro',' interaction'),tr(' encuentros',' interactions')],journeys:[tr(' viaje juntos',' shared trip'),tr(' viajes juntos',' shared trips')]};card.append(el('p',tr('Próximo punto por lo vivido: ','Next point from shared life: ')+Object.entries(b.next).map(([k,x])=>loc(dimensionLabels[k])+tr(' en ',' in ')+x.left+by[x.by][x.left===1?0:1]).join(' · '),'muted relationship-meta'))}
 if(!compact&&n.bond&&n.keepsakes?.length){const own=el('div',null,'relationship-keepsakes');own.append(el('strong',tr('Solo de ustedes','Only yours')));for(const k of n.keepsakes.slice().reverse()){const row=el('p',k.text);row.append(el('small',tr('Día ','Day ')+k.day,'muted'));own.append(row)}card.append(own)}
 if(n.belongings?.length)card.append(el('p',tr('Tiene: ','Has: ')+n.belongings.map(b=>(b.qty>1?b.qty+' × ':'')+loc(b.name)).join(', '),'relationship-meta'));
 const history=el('details',null,'relationship-history');history.append(el('summary',tr('Recuerdos e historia','Memories & history')));
 if(b.events?.length){const list=el('ul',null,'relationship-timeline');for(const e of b.events.slice().reverse()){
  let title=loc(milestoneLabels[e.kind]||milestoneLabels.standing);
  if(e.delta)title+=' · '+Object.entries(e.delta).map(([k,d])=>loc(dimensionLabels[k])+' '+signed(d)).join(' · ');
  const item=el('li');item.append(el('strong',title),el('small',tr('Turno ','Turn ')+e.turn,'muted'));list.append(item)
 }history.append(list)}
 if(n.memory?.length){for(const m of n.memory.slice(-5).reverse())history.append(el('p',m.text,'muted'))}
 if(!b.events?.length&&!n.memory?.length)history.append(el('p',tr('La historia se irá registrando durante tu aventura.','Your history will be recorded as you adventure.'),'muted'));
 card.append(history);
 {
  const actions=(view.actions||[]).filter(a=>a.available&&(a.id.startsWith('meal:')&&a.id.endsWith(':'+n.id)||!compact&&(a.id==='talk:'+n.id||a.id==='approach:'+n.id||a.id.startsWith('bond:')&&a.id.endsWith(':'+n.id))));
  if(actions.length){const box=el('div',null,'relationship-actions');for(const a of actions)box.append(choiceButton(loc(a.label),a.id,locked,'local-action'));card.append(box)}
 }
 if(!compact&&n.canNote){
  if(editingNote===n.id){
   const form=el('form',null,'note-form'),label=el('label',tr('Lo que tú sabes de esta persona: qué siente, qué calla, qué ha vivido. El DM lo interpreta sin decirlo en voz alta.','What you know about this person: what they feel, keep quiet or have lived through. The DM plays it without saying it aloud.')),area=el('textarea');
   area.id='npcNote';label.htmlFor='npcNote';area.maxLength=800;area.rows=5;area.value=noteDraft??n.playerNotes??'';area.disabled=locked;area.oninput=()=>{noteDraft=area.value};
   const ok=el('button',tr('Guardar notas','Save notes'),'primary');ok.type='submit';ok.disabled=locked;
   form.append(label,area,ok,btn(tr('Cancelar','Cancel'),()=>{editingNote=null;noteDraft=null;renderGame()},locked));
   form.onsubmit=e=>{e.preventDefault();saveNote(n.id,area.value.trim())};card.append(form);
  }else{
   if(n.playerNotes)card.append(el('p',tr('Tus notas: ','Your notes: ')+n.playerNotes,'muted relationship-meta player-note'));
   const add=btn(n.playerNotes?tr('Editar notas','Edit notes'):tr('Añadir notas','Add notes'),()=>{editingNote=n.id;noteDraft=null;renderGame();$('npcNote')?.focus()},locked);add.classList.add('note-button');card.append(add);
  }
 }
 return card;
}
function renderLaw(locked){
 const places=view.law?.places||[],panel=$('lawPanel');set('lawTitle',tr('Tu nombre y la ley','Your name and the law')+(places.some(p=>p.wanted.length)?' · '+tr('Te buscan','Wanted'):''));
 set('lawHint',tr('Lo que se dice de ti en cada población, y lo que la ley tiene anotado. Lo que nadie vio no aparece.','What each town says of you, and what the law has written down. What nobody saw is not here.'));
 if(view.law?.stopped)panel.open=true;
 textList('lawPlaces',places.map(p=>{const card=el('article',null,'connection-card');card.append(el('strong',loc(p.name)),el('small',loc(p.word)+(p.score?' ('+signed(p.score)+')':''),'muted'));
  for(const w of p.wanted)card.append(el('p',loc(w.name)+' · '+tr('multa: ','fine: ')+w.fine+tr(' Olas',' Bits')+' · '+tr('día ','day ')+w.day));
  if(p.bounty)card.append(el('p',tr('Precio por tu cabeza: ','Price on your head: ')+p.bounty+tr(' Olas',' Bits')));
  for(const d of p.deeds)card.append(el('p',signed(d.delta)+' · '+loc(d.text),'muted'));
  if(p.here)for(const a of (view.actions||[]).filter(a=>a.id.startsWith('law:')&&a.available))card.append(choiceButton(loc(a.label),a.id,locked,'local-action'));return card}),tr('Aquí todavía nadie tiene nada que decir de ti.','Nobody has anything to say about you yet.'));
}
function renderRelationships(locked){
 const met=Object.values(view.npcs||{}),bonds=view.socialRelationships?.bonds||{},ties=view.socialRelationships?.ties||[];
 const companionIds=view.party?.companions||[];
 set('relationshipShortcut',tr('Relaciones','Relationships'));$('relationshipShortcut').disabled=locked;
 set('relationshipsTitle',tr('Relaciones','Relationships')+' · '+met.length);
 set('relationshipHint',tr('Confianza, respeto y afecto evolucionan por separado. El afecto no implica romance ni consentimiento.','Trust, respect and affection evolve independently. Affection does not imply romance or consent.'));
 textList('party',companionIds.map(id=>relationshipCard(view.npcs[id],locked,true)));
 const order=met.slice().sort((a,b)=>Number(companionIds.includes(b.id))-Number(companionIds.includes(a.id))||(bonds[b.id]?.lastTurn||0)-(bonds[a.id]?.lastTurn||0)||loc(a.name).localeCompare(loc(b.name),lang));
 textList('npcs',order.map(n=>relationshipCard(n,locked)));
 renderTies(locked);
 const network=$('npcNetwork');network.replaceChildren();
 if(ties.length){
  const details=el('details',null,'relationship-network');details.append(el('summary',tr('Vínculos entre PNJ','NPC connections')+' · '+ties.length),el('p',tr('Solo encuentros y cambios observados en esta partida; no se inventan vínculos del canon.','Only observed encounters and changes in this save; no invented canon ties.'),'muted'));
  for(const t of ties.slice().sort((a,b)=>b.lastTurn-a.lastTurn)){
   const a=view.npcs[t.a],b=view.npcs[t.b];if(!a||!b)continue;
   const row=el('div',null,'npc-tie');row.append(el('strong',loc(a.name)+' ↔ '+loc(b.name)),el('span',loc(tieLabels[t.mood]||tieLabels.exchange),'relationship-mood '+t.mood),el('small',(t.exchanges||0)+' '+tr('intervenciones en común','shared dialogue')+' · '+(t.journeys||0)+' '+tr('desplazamientos juntos','shared trips'),'muted'));if(t.discord)row.append(el('small',tr('Desacuerdo pendiente','Unresolved disagreement'),'muted'));else if(t.repairedAt)row.append(el('small',tr('Última disculpa aceptada','Last apology accepted'),'muted'));details.append(row)
  }network.append(details)
 }
}
$('relationshipShortcut').onclick=()=>openGameSection('character','relationshipsPanel');
function renderGame(){$('updateNow').disabled=busy;if(!view||!save)return;const v=view;const actual=v.language==='es'?'es':'en';if(lang!==actual){lang=actual;translate()}syncSoundtrack(v.place?.region||starts.find(s=>s.id===v.place?.id)?.region,lang);renderPortrait('game',currentPortrait);const c=v.character,waitingRoll=v.pendingCheck,locked=busy||!!pending||!!waitingRoll||v.status==='ended';
 const defeated=v.status==='defeated',ended=v.status==='ended',cp=v.checkpoint;
 const retconEnabled=!!session?.features?.retcon,canUndo=!!save.retconAvailable&&!waitingRoll&&!busy&&!pending; $('retconPanel').hidden=!retconEnabled;set('retconOpen',tr('Deshacer último turno','Retcon last turn'));$('retconOpen').disabled=!canUndo;set('retconInfo',save.retconAvailable?tr('Solo el último turno confirmado.','Last committed turn only.'):tr('Disponible tras un nuevo turno confirmado, sin cambios posteriores.','Available after a new committed turn, with no later edits.'));set('retconLabel',tr('¿Qué salió mal? (opcional)','What went wrong? (optional)'));set('retconHint',tr('Restaurarás el estado anterior y podrás corregir tu acción. El turno descartado no contará en el diario. El gasto de IA no se devuelve.','Restore the previous state and edit your action. The discarded turn will not count in the journal. AI usage is not refunded.'));set('retconConfirm',tr('Confirmar Retcon','Confirm retcon'));set('retconCancel',tr('Cancelar','Cancel'));$('retconReason').disabled=busy;$('retconConfirm').disabled=!canUndo;$('retconCancel').disabled=busy;if(!retconEnabled||waitingRoll||!save.retconAvailable)$('retconForm').hidden=true;
 const stuck=$('signalStuck'),stall=(view.history?.requestStall?.count||0)>=2;
 stuck.disabled=locked||reloadRequired||v.status!=='active';
 if(stuck.disabled&&!$('stuckPanel').hidden)closeHelp();
 stuck.classList.toggle('signal-on',stall||!!v.circling);
 set('signalStuck',tr('Estoy frustrado','I’m frustrated'));
 const canSignal=view.status!=='dead'&&!busy&&!pending&&!reloadRequired;set('signalRepeat',tr('↻ Se repite','↻ Repeating'));set('signalOut',tr('⇥ Sácame de aquí','⇥ Get me out'));$('signalRow').setAttribute('aria-label',tr('Señales al DM','Signals to the DM'));for(const id of ['signalRepeat','signalOut'])$(id).disabled=!canSignal;$('signalRepeat').classList.toggle('signal-on',!!view.circling);set('signalHint',stall?tr('¿Sigues atascado? «Estoy frustrado» muestra opciones sin gastar turno.','Still stuck? “I’m frustrated” shows options without spending a turn.'):view.circling?tr('Esto suena repetido. Un toque y la DM cambia el rumbo.','This sounds repeated. One tap and the DM changes course.'):tr('Señal privada: tu personaje no dice nada.','Private signal: your character says nothing.'));
 const reportTurn=lastTurn?.turn||0;$('reportPanel').hidden=!session?.features?.report;$('reportOpen').disabled=!reportTurn||busy||!!pending;
 if(!reportTurn||$('reportForm').dataset.turn!==String(reportTurn)){$('reportForm').hidden=true;$('reportOpen').setAttribute('aria-expanded','false');if(reportTurn)set('reportStatus','')}
 set('reportOpen',tr('Esto salió mal','This went wrong'));set('reportInfo',reportTurn?tr('Avisa del turno ','Report turn ')+reportTurn+'.':tr('Disponible después de un turno.','Available after a turn.'));set('reportLabel',tr('¿Qué esperabas que pasara? (opcional)','What did you expect to happen? (optional)'));set('reportHint',tr('Se envía a quien dirige el juego solo este turno: lo que escribiste, la respuesta, cómo la leyó el motor y tu nota. No cambia tu partida ni gasta IA.','Only this turn goes to whoever runs the game: what you wrote, the reply, how the engine read it and your note. It does not change your game or use AI.'));set('reportConfirm',tr('Enviar aviso','Send report'));set('reportCancel',tr('Cancelar','Cancel'));
 const repairCandidates=[...new Map([...(v.roomRepairCandidates||[]),...(v.companionRepairCandidates||[])].map(n=>[n.id,n])).values()],repairEnabled=!!session?.features?.continuityRepair&&(repairCandidates.length>0||!!v.lodging?.inside&&!v.lodging?.guestId),canRepair=repairEnabled&&repairCandidates.length>0&&!waitingRoll&&!busy&&!pending&&v.status==='active';
 $('continuityPanel').hidden=!repairEnabled&&lastTurn?.action?.kind!=='continuity';
 $('continuityOpen').hidden=!repairEnabled;$('continuityOpen').disabled=!canRepair;set('continuityOpen',tr('Corregir continuidad','Fix continuity'));set('continuityInfo',repairEnabled?(repairCandidates.length?tr('¿Falta alguien en tu grupo o en la escena?','Is someone missing from your party or scene?'):tr('No hay un acompañante local que se pueda recuperar.','No eligible local companion to restore.')):'');
 set('continuityLabel',tr('¿Qué acuerdo o presencia ya ocurrió?','Which agreement or presence was already established?'));fill('continuityNpc',repairCandidates.map(n=>[n.id,(v.companionRepairCandidates||[]).some(c=>c.id===n.id)?{en:n.name.en+' — Restore party membership',es:n.name.es+' — Restaurar en el grupo'}:{en:n.name.en+' — Restore presence',es:n.name.es+' — Restaurar presencia'}]));set('continuityHint',tr('Confirma solo si el DM ya narró ese acuerdo de viaje o esa presencia. Una visita al cuarto no significa que alguien haya aceptado unirse a tu grupo. No se cambia la relación ni se asume consentimiento para nada más. Sin coste de tiempo, dinero o IA.','Confirm only if the GM already narrated the travel agreement or presence. Visiting your room does not mean someone agreed to join your party. No relationship changes or other consent are implied. No time, money or AI cost.'));set('continuityConfirm',tr('Restaurar acompañante','Restore companion'));set('continuityCancel',tr('Cancelar','Cancel'));$('continuityConfirm').disabled=!canRepair;$('continuityCancel').disabled=busy;$('continuityNpc').disabled=busy;if(!repairEnabled||!repairCandidates.length||waitingRoll)$('continuityForm').hidden=true;
 $('turnStatus').hidden=!busy||!pending;set('turnStatus',tr('El mundo responde a tu acción…','The world responds to your action…'));$('pending').hidden=!pending||busy;set('choiceHint',tr('Toca una opción y vuelve a tocarla para confirmar.','Tap a choice, then tap again to confirm.'));
 $('lifeNotice').hidden=!defeated&&!ended&&!lastTurn?.restored;set('lifeNotice',ended?tr('Tu historia ha terminado. Puedes leer el diario y exportar esta partida.','Your story has ended. You can read the journal and export this save.'):defeated?tr('Has caído. Elige cómo continuar según tu modo de derrota.','You have fallen. Choose how to continue according to your defeat mode.'):lastTurn?.restored?tr('Has vuelto a un punto seguro. Tu diario conserva el recuerdo de lo sucedido.','You have returned to a safe point. Your journal preserves what happened.'):'');
 $('checkpointCard').hidden=!cp;set('checkpointTitle',tr('Último punto seguro','Last safe point'));set('checkpointText',checkpointText(cp));set('deathModeLabel',loc(DEATH_MODES[c.deathMode]||c.deathMode));set('characterGoal',c.goal||tr('Sin ambición definida.','No ambition defined.'));set('characterBio',c.bio||tr('Sin historia registrada.','No backstory recorded.'));set('characterAppearance',c.appearance||tr('Sin descripción.','No description.'));set('wornOutfit',v.wornOutfit?tr('Ropa puesta: ','Wearing: ')+loc(v.wornOutfit):'');set('characterAdventure',c.adventure?loc(ADVENTURE_CLASSES[c.adventure.class])+' · '+tr('Nivel ','Level ')+c.adventure.level:tr('Sin clase','No class'));set('characterCapabilities',c.adventure?.capabilities||'—');set('characterSheetReference',c.sheetReference||'—');$('editProfile').disabled=locked||v.status!=='active';$('saveProfile').disabled=locked||v.status!=='active';
 set('characterDetailTitle',tr('Identidad y motivaciones','Identity and motivations'));set('goalLabel',tr('Ambición','Ambition'));set('bioLabel',tr('Historia personal','Backstory'));set('appearanceLabel',tr('Apariencia','Appearance'));
 set('notice',session?.narrator?.mode==='live'?(tr('Narrador IA · Alpha','AI narrator · Alpha')+(session?.narrator?.interpretModel==='gpt-6.2-sol'&&session?.narrator?.model==='gpt-6.3-astra'?' · Sol → Astra':session?.narrator?.model==='gpt-6.3-astra'?' · Astra':session?.narrator?.model==='gpt-6.2-sol'?' · Sol':'')):tr('Narrador simulado · Sin consumo de IA','Mock narrator · No AI usage'));
 const home=(v.personalPlaces||[]).find(p=>p.inside),p=starts.find(s=>s.id===v.place?.id);const url=home?null:asset(v.place?.site?.image?.src)||asset(p?.image?.src);$('sceneArt').hidden=!url;if(url)$('sceneArt').src=url;else $('sceneArt').removeAttribute('src');$('sceneArt').alt=v.place?.site?.image?loc(v.place.site.name):p?.image?.alt||'';set('place',loc(v.place?.name));set('district',home?[home.name,loc(home.siteName)].filter(Boolean).join(' · '):v.lodging?.inside?tr('Tu cuarto privado','Your private room'):[loc(v.place?.interior),loc(v.place?.site?.name||v.place?.site?.label)].filter(Boolean).join(' · '));set('clock',clockText(v.clock));set('hero',c.name);set('heroDetails',(loc(catalog?.peoples?.find(p=>p.id===c.origin?.people)?.name)||c.ancestry)+' · '+loc(SEXES[c.sex||'unspecified'])+' · '+(c.profession==='custom'?c.customProfession:loc(PROFESSIONS[c.profession]?.name)));set('hp',v.health.current+' / '+v.health.max);$('hpBar').max=v.health.max;$('hpBar').value=v.health.current;renderPurse();renderBank(locked||defeated||ended);set('conditions',v.health.conditions.map(x=>loc(conditionNames[x]||x)).join(' · '));set('speaker',loc(lastTurn?.speaker?.name));$('speakerCard').setAttribute('data-tone',dialogueTone(lastTurn?.speaker?.id));$('speakerCard').hidden=!lastTurn?.speaker?.name;const portrait=asset(lastTurn?.speaker?.image);$('speakerPortrait').hidden=!portrait;if(portrait)$('speakerPortrait').src=portrait;else $('speakerPortrait').removeAttribute('src');
 const room=v.lodging,roomBox=$('lodgingCard');roomBox.hidden=!room;roomBox.replaceChildren();if(room){const where=[loc(room.town),loc(room.district)].filter(Boolean).join(' · ');const remaining=Math.max(0,room.minutesLeft);const nights=room.nightsLeft??Math.ceil(remaining/1440),left=remaining>=1440?nights+' '+(nights===1?tr('noche','night'):tr('noches','nights')):Math.floor(remaining/60)+'h '+remaining%60+'m';roomBox.append(el('strong',tr('Cuarto privado pagado','Paid private room')),el('p',[where,tr('Quedan ','Remaining: ')+left+(room.until?tr(' · hasta el ',' · until ')+dayText(room.until):''),room.inside?tr('Estás dentro','You are inside'):null,room.guest?tr('Con ','With ')+loc(room.guest):null,room.shares?.length?tr('Pagado también para ','Also paid for ')+room.shares.map(loc).join(', '):null,room.invited?loc(room.invited)+tr(' aceptó conversar',' agreed to talk'):null].filter(Boolean).join(' · '),'muted'));if(room.board?.length)roomBox.append(el('p',tr('Comidas incluidas: ','Meals included: ')+room.board.map(b=>loc(b.name)+' ×'+b.left+(b.today?tr(' (hoy ya la tomaste)',' (had today)'):'')).join(', '),'muted'));for(const a of (v.actions||[]).filter(a=>a.id.startsWith('lodging:')&&a.available))roomBox.append(choiceButton(loc(a.label),a.id,locked,'local-action'));}
 const services=v.services||[];if(services.length){roomBox.hidden=false;for(const s of services)roomBox.append(el('strong',(s.person?loc(s.person)+' · ':'')+loc(s.label)),el('p',tr('Pagado','Paid')+' · '+s.daysLeft+' '+(s.daysLeft===1?tr('día','day'):tr('días','days'))+tr(' · hasta el ',' · until ')+dayText(s.until),'muted'));}
 const focus=v.conversationFocus?v.npcs?.[v.conversationFocus]:null;$('conversationFocus').hidden=!focus;set('conversationFocus',focus?tr('Conversando con ','Talking with ')+loc(focus.name):'');const ooc=lastTurn?.action?.kind==='ooc';$('oocLabel').hidden=!ooc;set('oocLabel',tr('Fuera de personaje · DM','Out of character · GM'));$('story').classList.toggle('ooc-story',Boolean(ooc));set('roleplayHint',tr('Habla con el DM entre paréntesis. Para indicar qué dice o hace un PNJ, usa «Sugerir al DM». *Acciones* y diálogo libre para tu personaje.','Use parentheses for GM notes. To direct NPC dialogue or actions, use “Suggest to the GM”. *Actions* and free dialogue are your character’s. Ctrl/⌘ + Enter sends your reply.'));$('freeText').placeholder=tr('¿Qué haces o dices?','What do you do or say?');
 const first=tr('El puerto despierta. Las velas se despliegan sobre la bahía y, entre el ruido de las carretas y las voces de los mercaderes, comienza tu historia.','The harbor stirs. Sails unfurl over the bay, and amid the clatter of carts and the calls of merchants, your story begins.');renderStory(lastTurn?.narration||v.history?.recent?.at(-1)?.summary||(v.history?.turns?tr('Continúas tu aventura.','Your adventure continues.'):first),Boolean(ooc)||!lastTurn?.narration,lastTurn);const privateMoment=Boolean(lastTurn?.interlude)&&view.preferences?.romance==='private';$('privateInterlude').hidden=!privateMoment;set('privateRemark',privateMoment?lastTurn.interlude:'');set('aftermath',privateMoment?lastTurn.aftermath:'');$('aftermath').hidden=!privateMoment;$('check').hidden=!!waitingRoll||!lastTurn?.check;if(lastTurn?.check&&!waitingRoll){const a=lastTurn.check;const n=$('check');n.replaceChildren(el('strong',loc(CHECKS[a.skill]?.label||a.skill)+' · '+(a.success?tr('Éxito','Success'):tr('Fallo','Failure'))),el('p','d20 '+a.dice.join(' / ')+' · '+checkBreakdown(a)+' = '+a.total+' / DC '+a.dc))}
 const rolling=busy&&pending?.action?.type==='roll';
 $('rollPanel').hidden=!waitingRoll;$('rollPanel').classList.toggle('is-rolling',Boolean(rolling));
 if(waitingRoll){const mode=waitingRoll.mode,modeText=mode==='advantage'?tr('Ventaja','Advantage'):mode==='disadvantage'?tr('Desventaja','Disadvantage'):'';set('rollTitle',loc(CHECKS[waitingRoll.skill]?.label||waitingRoll.skill)+' · '+tr('Prueba','Check'));set('rollDetails',(mode==='normal'?'1d20':'2d20')+' · '+checkBreakdown(waitingRoll)+' · DC '+waitingRoll.dc+(modeText?' · '+modeText:'')+(Number.isFinite(waitingRoll.probability)?' · '+Math.round(waitingRoll.probability*100)+'%':''));set('rollButton',waitingRoll.probability===0?tr('Continuar sin tirar','Continue without rolling'):tr('Tirar el dado','Roll the dice'));$('rollButton').disabled=busy||!!pending;set('rollStatus',waitingRoll.probability===0?tr('Este enfoque no permite una tirada exitosa.','This approach cannot succeed on a roll.'):rolling?tr('Tirando…','Rolling…'):tr('La historia espera tu tirada.','Your story awaits your roll.'))}
 const steps=lastTurn?.action?.steps||[],sequence=$('sequenceReceipt');sequence.hidden=!steps.length;sequence.open=false;set('sequenceSummary',steps.length+' '+tr('acciones realizadas','actions completed'));$('sequenceItems').replaceChildren(...steps.map(s=>el('li',loc(s.label)+(s.bits?' · '+signed(s.bits)+' '+tr('Olas','Bits'):'')+' · '+s.minutes+' min')));
 const coinDelta=Number(lastTurn?.delta?.bits||0),receipt=$('coinReceipt');
 receipt.hidden=!coinDelta||Boolean(lastTurn?.restored);
 receipt.classList.toggle('coin-spent',coinDelta<0);
 set('coinReceipt',lastTurn?.delta?.bank?((lastTurn.delta.bank.deltaBits>0?tr('Depositado ','Deposited '):tr('Retirado ','Withdrawn '))+formatCoins(Math.abs(lastTurn.delta.bank.deltaBits))):coinDelta?(coinDelta>0?tr('Recibiste ','Received '):tr('Pagaste ','Paid '))+(coinDelta>0?'+':'−')+formatCoins(Math.abs(coinDelta)):'');
 const scene=v.localScene||{},localActions=(v.actions||[]).filter(a=>a.kind==='work'||a.kind==='activity'||a.id.startsWith('karnivool:')||a.id==='lodge:wait-day'||a.id==='veil:wait'||a.id.startsWith('routine:wait:')),localPeople=v.localPeople||[],routines=scene.routines||[];
 const nearby=(v.actions||[]).filter(a=>a.venue);$('localLife').hidden=!scene.venue&&!scene.karnivool&&!localPeople.length&&!nearby.length&&!localActions.length&&!routines.length;
 const notices=[];
 if(scene.emmaShift==='day')notices.push(tr('Turno diurno · El Mostrador de los Cazadores está atendido.','Day hall · The Hunters’ Desk is staffed.'));
 if(scene.emmaShift==='contract')notices.push(tr('Emma está trabajando en un contrato; el mostrador sigue abierto.','Emma is away on a contract; the desk remains open.'));
 if(scene.emmaShift==='night')notices.push(tr('Turno nocturno · La Logia sigue abierta. Emma vuelve en el turno diurno.','Night hall · The Lodge remains open. Emma returns during her day shift.'));
 if(scene.karnivool)notices.push(scene.karnivool.attended?tr('El Karnivool · Ya asististe al show de hoy.','The Karnivool · You attended today’s show.'):scene.karnivool.show==='performing'?tr('¡El Karnivool está en escena!','The Karnivool is on stage!'):scene.karnivool.show==='announced'?tr('El Karnivool está en puerto · Show a la campana del atardecer.','The Karnivool is in port · Show at evening bell.'):tr('El espectáculo de esta noche ha terminado.','Tonight’s performance has ended.'));
 for(const n of routines.filter(n=>!n.present&&n.availability))notices.push(loc(n.name)+' · '+loc(n.availability));
 set('localNotice',notices.join('\n'));$('localNotice').hidden=!notices.length;
 $('localActivities').replaceChildren();for(const a of localActions){$('localActivities').append(choiceButton(loc(a.label),a.id,locked||!a.available,'local-action'))}
 $('localDestinations').replaceChildren();if(nearby.length){$('localDestinations').append(el('p',tr('Lugares de interés','Places of interest'),'muted'));const links=el('div',null,'local-activities');for(const a of nearby)links.append(choiceButton(loc(a.label),a.id,locked||!a.available,'local-action'));$('localDestinations').append(links)}
 $('localPeople').replaceChildren();for(const n of localPeople){const card=el('div',null,'local-person'),url=asset(n.image);if(url){const img=el('img');img.src=url;img.alt=loc(n.name);img.loading='lazy';card.append(img)}const info=el('div');info.append(el('strong',loc(n.name)),el('p',loc(n.role),'muted'));const activity=routines.find(r=>r.id===n.id&&r.present)?.activity;if(activity)info.append(el('p',loc(activity),'muted'));const a=(v.actions||[]).find(a=>a.id===(n.met?'talk:':'meet:')+n.id);if(a)info.append(choiceButton(tr(n.met?'Hablar':'Presentarte',n.met?'Talk':'Introduce yourself'),a.id,locked||!a.available,'local-action'));card.append(info);$('localPeople').append(card)}
 const actions=v.actions||[],available=a=>actions.some(x=>x.id===a.id&&x.available),isSocial=a=>actions.some(x=>x.id===a.id&&x.kind==='social');
 const social=(v.choices||[]).filter(a=>available(a)&&isSocial(a));
 const ordinary=[...(lastTurn?.choices||[]),...(v.choices||[])].filter(a=>available(a)&&!isSocial(a));
 const displayed=[...new Map(ordinary.map(a=>[a.id,a])).values()].slice(0,5-social.length).concat(social);
 $('choices').replaceChildren();if(v.properties?.sale){const q=v.properties.sale;$('choices').append(choiceButton(tr('Compra: ','Buy: ')+loc(q.name)+' · '+formatCoins(q.price),q.id,locked,'primary'))}
 for(const a of displayed){const canonical=v.actions.find(x=>x.id===a.id);const b=choiceButton(loc(canonical.label),a.id,locked,a.id==='restore'||a.id.startsWith('cast:confirm:')?'primary':'');if(canonical.check)b.append(el('small',checkCaption(canonical.check),'choice-check'));$('choices').append(b)}
 set('playtestTitle',tr('Ayudar a mejorar el DM','Help improve the GM'));set('playtestConsentLabel',tr('Guardar diagnóstico de mis próximos turnos','Record diagnostics for my next turns'));set('playtestHint',tr('El diario privado guarda tus acciones y las respuestas del DM. Si activas esta opción, también se guardan la interpretación y el consumo de IA. Este navegador recordará tu elección para esta partida hasta que la cambies.','Your private journal saves your actions and the GM’s replies. Turn this on to also record model interpretation and usage. This browser remembers your choice for this save until you change it.'));$('playtestConsent').disabled=busy||!!pending;
 $('freeForm').hidden=defeated||ended||!!waitingRoll;$('directorPanel').hidden=defeated||ended||!!waitingRoll;for(const control of $('directorForm').querySelectorAll('button,textarea'))control.disabled=locked||defeated;$('freeText').disabled=locked||defeated;$('perform').disabled=locked||defeated;renderRecovery();$('home').disabled=busy||!!pending;$('lang').disabled=busy||!!pending||!!waitingRoll;
 renderActionGroups();
 const advanced=c.advanced,activeAttributes=effectiveAttributes(c);$('advancedSummary').hidden=!advanced;
 if(advanced)set('advancedSummary',[loc(ADVENTURE_CLASSES[c.adventure.class]),tr('Nivel ','Level ')+c.adventure.level,advanced.subclass,tr('Competencia ','Proficiency ')+signed(proficiencyBonus(c)),tr('Iniciativa ','Initiative ')+signed(activeAttributes.finesse)].filter(Boolean).join(' · '));
 const stats=$('heroStats');stats.replaceChildren();for(const key of ATTRIBUTES){const item=el('div',null,'stat');item.append(el('span',loc(labels[key])+(advanced?' · '+advanced.scores[key]:'')),el('strong',signed(activeAttributes[key])));stats.append(item)}
 const hs=$('heroSkills');hs.replaceChildren();for(const [key,skill] of Object.entries(SKILLS)){const b=skillBonus(c,key,v.downtime?.skills?.find(x=>x.id===key)?.bonus||0),row=el('div',null,'stat');row.append(el('span',loc(skill.label)+(b.proficiency?' ★':'')+(b.practice?tr(' · práctica +',' · practice +')+b.practice:'')),el('strong',signed(b.modifier)));hs.append(row)}
 renderRelationships(locked||defeated||ended);set('preferencesShortcut',tr('Session Zero','Session Zero'));$('preferencesShortcut').disabled=busy||!!pending||!!waitingRoll;$('savePreferences').disabled=busy||!!pending||!!waitingRoll;set('inventoryShortcut',tr('Inventario','Inventory')+' · '+(v.inventory||[]).reduce((n,i)=>n+i.qty,0));renderInventory(v,locked,defeated);renderInventoryEditor(locked||defeated||ended);{const f=v.fight,bar=$('fightBar');bar.hidden=!f;if(f)bar.textContent='⚔ '+loc(f.name).replace(/^./u,x=>x.toUpperCase())+' · '+(f.left?'●'.repeat(f.left)+'○'.repeat(f.max-f.left):tr('a tu merced','at your mercy'))+' · '+(f.lethal?tr('a muerte','to the death'):tr('sin armas mortales','no deadly weapons'))}renderLaw(locked||defeated||ended);textList('quests',Object.values(v.quests||{}).map(q=>line(loc(q.title),loc(statusLabels[q.status]||q.status))));textList('factions',Object.entries(v.factions||{}).map(([id,f])=>line(loc(catalog.factions.find(x=>x.id===id)?.name||id),signed(f.standing))));
 renderWorldOpportunities(locked||defeated||ended);renderObjectives(locked||defeated||ended);renderLivingOrigins(locked||defeated||ended);renderRequestStall(locked||defeated||ended);renderConnections(locked||defeated);renderPlaces(locked||defeated);renderJournal();renderWorkspaceHud(v,c,focus);$('export').href='/api/solo/saves/'+save.id+'/export';$('journalExport').href=$('export').href;$('exportText').href=$('export').href+'?format=text';if(v.status==='ended')set('notice',tr('Esta historia ha terminado.','This story has ended.'));
}
const connectionKinds={friend:['Amistad','Friend'],family:['Familiar','Family'],mentor:['Mentor','Mentor'],rival:['Rival','Rival'],partner:['Vínculo romántico','Romantic connection'],other:['Otro vínculo','Other connection']};
function resetConnectionForm(){editingContact=null;$('contactForm').hidden=true;$('contactName').value='';$('contactKind').value='other';$('contactRole').value='';$('contactNotes').value='';$('contactLead').value=''}
function openContact(c=null){
 editingContact=c?.id||null;$('contactName').value=c?.name||'';$('contactKind').value=c?.kind||'other';$('contactRole').value=c?.role||'';$('contactNotes').value=c?.notes||'';$('contactLead').value=c?.lead||'';set('contactStatus','');$('contactForm').hidden=false;renderConnections(false);(c?$('contactNotes'):$('contactName')).focus();
}
function renderConnections(locked){
 const list=view?.personalConnections||[];
 set('contactsShortcut',tr('Conexiones','Connections'));$('contactsShortcut').disabled=locked;
 set('contactsTitle',tr('Conexiones personales','Personal connections')+' · '+list.length+'/6');
 set('contactsHint',tr('Registra personas del pasado que podrían estar en esta población. Los datos son privados de tu partida; no garantiza que estén a tu lado ni que acepten tus decisiones.','Register people from your past who may be in this town. This belongs to your private save; it does not put them beside you or grant you control over them.'));
 set('addContact',tr('Añadir conexión','Add connection'));$('addContact').disabled=locked||list.length>=6;
 set('contactNameLabel',tr('Nombre','Name'));set('contactKindLabel',tr('Tipo de vínculo','Relationship'));set('contactRoleLabel',tr('Oficio o descripción breve (opcional)','Role or short description (optional)'));set('contactNotesLabel',tr('Historia, carácter y relación existente','History, personality and existing relationship'));set('contactLeadLabel',tr('Última noticia, carta o razón de tu búsqueda (opcional)','Last news, letter or reason for searching (optional)'));set('saveContact',tr('Guardar conexión','Save connection'));set('cancelContact',tr('Cancelar','Cancel'));
 const kind=$('contactKind'),current=kind.value||'other';kind.replaceChildren(...Object.entries(connectionKinds).map(([k,label])=>{const o=el('option',loc(label));o.value=k;return o}));kind.value=current;
 const c=list.find(x=>x.id===editingContact);
 set('contactTown',tr('Último lugar conocido: ','Last known town: ')+loc(c?.placeName||view?.place?.name));
 $('contactName').readOnly=Boolean(c);kind.disabled=locked||Boolean(c);
 for(const id of ['contactName','contactRole','contactNotes','contactLead','saveContact','cancelContact'])$(id).disabled=locked;
 const cards=list.map(c=>{
  const card=el('article',null,'connection-card'),tag=c.stage==='met'?tr('Reencuentro','Reunited'):c.stage==='lead'?tr('Pista encontrada','Lead found'):tr('Por localizar','To locate');
  card.append(el('strong',c.name),el('small',[loc(connectionKinds[c.kind]),c.role,tag,loc(c.placeName),c.stage==='lead'?loc(c.siteName):''].filter(Boolean).join(' · ')));
  if(c.lead)card.append(el('p',c.lead,'muted'));
  const a=(view.actions||[]).find(x=>x.available&&(x.id==='search:'+c.id||x.id==='talk:'+c.id));if(a)card.append(choiceButton(loc(a.label),a.id,locked,'local-action'));
  if(c.stage==='lead'&&c.siteId&&view.location?.siteId!==c.siteId&&view.location?.placeId===c.placeId){const move=(view.actions||[]).find(x=>x.id==='move:'+c.siteId&&x.available);if(move)card.append(choiceButton(loc(move.label),move.id,locked,'local-action'))}
  card.append(btn(tr('Editar notas','Edit notes'),()=>openContact(c),locked));return card;
 });textList('contactsList',cards,tr('Todavía no has registrado conexiones.','No registered connections yet.'));
}
$('contactsShortcut').onclick=()=>openGameSection('world','connectionsPanel');
$('addContact').onclick=()=>openContact();
$('cancelContact').onclick=()=>{resetConnectionForm();set('contactStatus','')};
$('contactForm').onsubmit=async e=>{
 e.preventDefault();if(busy||pending||view?.pendingCheck||view?.status!=='active'||!save)return;
 const contact={...(editingContact?{id:editingContact}:{}),name:$('contactName').value.trim(),kind:$('contactKind').value,role:$('contactRole').value.trim(),notes:$('contactNotes').value.trim(),lead:$('contactLead').value.trim()};
 // Somebody the story already brought in: the text belongs in their notes, not in a second copy of them.
 const same=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),known=!editingContact&&Object.values(view.npcs||{}).find(n=>n.canNote&&[n.name?.en,n.name?.es].some(x=>same(x)===same(contact.name)));
 if(known){const text=[known.playerNotes,contact.notes].filter(Boolean).join('\n').slice(0,800);if(await saveAuthor({note:{id:known.id,text}})){resetConnectionForm();set('contactStatus',loc(known.name)+tr(' ya está en tu partida, así que guardé tu texto en sus notas. Las ves en Relaciones, en su ficha.',' is already in your save, so your text was kept in their notes. See them under Relationships, on their card.'))}return}
 busy=true;clearError();renderGame();
 try{const r=await api('saves/'+save.id+'/contacts','POST',{expectedVersion:save.version,contact});save=r.save;view=r.view;selectedChoice=null;resetConnectionForm();set('contactStatus',tr('Conexión guardada. Puedes buscarla cuando estés en su última población conocida.','Connection saved. You can search when in their last known town.'))}catch(err){set('contactStatus',err.code==='invalid_contact'?tr('Revisa los datos. No puedes duplicar personas ni sustituir un NPC oficial con horario propio.','Check the details. Duplicate contacts and already scheduled Atlas NPCs are not supported.'):tr('No se pudo guardar. Recarga tu partida si ha cambiado.','Could not save. Reload your save if it has changed.'));error(err)}finally{busy=false;renderGame()}
};
let editingPlace=null;
const placeKinds={home:['Vivienda','Home'],room:['Habitación','Room'],refuge:['Refugio','Refuge'],other:['Otro lugar','Other place']};
function resetPlaceForm(){editingPlace=null;$('placeForm').hidden=true;$('personalPlaceName').value='';$('personalPlaceKind').value='home';$('personalPlaceTerms').value='';$('personalPlaceGuests').checked=false;$('personalPlaceConfirmed').checked=false;}
function openPlace(p=null){
 editingPlace=p?.id||null;$('placeForm').hidden=false;set('placeStatus','');renderPlaces(false);
 $('personalPlaceName').value=p?.name||'';$('personalPlaceKind').value=p?.kind||'home';$('personalPlaceSite').value=p?.siteId||view.location?.siteId||view.personalPlaceSites?.[0]?.id||'';if(!$('personalPlaceSite').value&&view.personalPlaceSites?.length)$('personalPlaceSite').value=view.personalPlaceSites[0].id;
 $('personalPlaceTerms').value=p?.terms||'';$('personalPlaceGuests').checked=!!p?.guestsAllowed;$('personalPlaceConfirmed').checked=false;$('personalPlaceName').focus();
}
function renderPlaces(locked){
 const list=view.personalPlaces||[],here=view.location?.placeId;
 set('placesShortcut',tr('Mis lugares','My places'));$('placesShortcut').disabled=locked;
 set('placesTitle',tr('Lugares personales','Personal locations')+' · '+list.length+'/6');
 set('placesHint',tr('Guarda lugares a los que ya tienes acceso en esta población. No compras propiedades ni pagas alquiler al registrarlos. Las notas son privadas de tu partida.','Save places you already have access to in this town. Registration neither buys property nor pays rent. Notes are private to your save.'));
 set('addPlace',tr('Registrar lugar','Register location'));$('addPlace').disabled=locked||list.length>=6||!!view.activePersonalPlace||!!view.lodging?.inside;
 set('personalPlaceNameLabel',tr('Nombre del lugar','Location name'));set('personalPlaceKindLabel',tr('Tipo','Type'));set('personalPlaceSiteLabel',tr('Barrio en ','District in ')+loc(view.place?.name));set('personalPlaceTermsLabel',tr('Acceso existente: llave, permiso, acuerdo de alquiler, etc.','Established access: key, permission, rent agreement, etc.'));
 set('personalPlaceGuestsLabel',tr('Tengo permiso para recibir visitas','I have permission to receive guests'));set('personalPlaceConfirmedLabel',tr('Confirmo que este acceso ya existe en mi historia.','I confirm this access is already established in my story.'));set('savePlace',tr('Guardar lugar','Save location'));set('cancelPlace',tr('Cancelar','Cancel'));
 const kind=$('personalPlaceKind'),k=kind.value||'home';kind.replaceChildren(...Object.entries(placeKinds).map(([id,label])=>{const o=el('option',loc(label));o.value=id;return o}));kind.value=k;
 const site=$('personalPlaceSite'),old=site.value,sites=view.personalPlaceSites||[];site.replaceChildren(...(sites.length?sites:[{id:'',name:tr('Sin barrio especificado','No district specified')}]).map(s=>{const o=el('option',loc(s.name));o.value=s.id;return o}));if(sites.some(s=>s.id===old))site.value=old;else if(sites.some(s=>s.id===view.location?.siteId))site.value=view.location.siteId;
 for(const control of $('placeForm').querySelectorAll('input,textarea,select,button'))control.disabled=locked;
 const cards=list.map(p=>{
  const card=el('article',null,'connection-card');
  card.append(el('strong',p.name),el('small',[loc(placeKinds[p.kind]),loc(p.placeName),loc(p.siteName),p.inside?tr('Estás dentro','You are inside'):null].filter(Boolean).join(' · ')),el('p',p.terms,'muted'),el('small',p.guestsAllowed?tr('Visitas permitidas','Guests permitted'):tr('Sin permiso de visitas','No guest permission')));
  for(const id of [p.guestId,p.invitedId].filter(Boolean))card.append(el('p',loc(view.npcs[id]?.name)+(p.inside?tr(' está contigo',' is with you'):tr(' aceptó la invitación',' accepted the invitation')),'muted'));
  for(const a of (view.actions||[]).filter(a=>a.available&&a.id.startsWith('home:')&&(a.id.endsWith(':'+p.id)||a.id.includes(':'+p.id+':'))))card.append(choiceButton(loc(a.label),a.id,locked,'local-action'));
  card.append(btn(tr('Editar acceso','Edit access'),()=>openPlace(p),locked||p.inside||p.placeId!==here));return card;
 });textList('placesList',cards,tr('Todavía no tienes lugares registrados.','No registered locations yet.'));
}
$('placesShortcut').onclick=()=>openGameSection('world','placesPanel');
$('addPlace').onclick=()=>openPlace();
$('cancelPlace').onclick=()=>{resetPlaceForm();set('placeStatus','')};
$('placeForm').onsubmit=async e=>{
 e.preventDefault();if(busy||pending||view?.pendingCheck||view?.status!=='active'||!save)return;
 const location={...(editingPlace?{id:editingPlace}:{}),name:$('personalPlaceName').value.trim(),kind:$('personalPlaceKind').value,siteId:$('personalPlaceSite').value||null,terms:$('personalPlaceTerms').value.trim(),guestsAllowed:$('personalPlaceGuests').checked,confirmed:$('personalPlaceConfirmed').checked};
 busy=true;clearError();renderGame();
 try{const r=await api('saves/'+save.id+'/locations','POST',{expectedVersion:save.version,location});save=r.save;view=r.view;selectedChoice=null;resetPlaceForm();set('placeStatus',tr('Lugar guardado. Puedes entrar cuando estés en esta población.','Location saved. You can enter when in this town.'))}catch(err){set('placeStatus',tr('No se pudo guardar. Revisa el acceso y el barrio o recarga la partida.','Could not save. Check access and district or reload the save.'));error(err)}finally{busy=false;renderGame()}
};
function resetJournal(){
 journalMode='transcript';journalQuery=null;journalRows=[];journalNext=null;journalBusy=false;
 $('journalText').value='';$('journalNpc').value='';$('journalPlace').value='';$('journalMarked').checked=false;$('notebookText').value='';set('notebookStatus','');resetNoteFilters();
}
const journalModes={transcript:'journalTranscript',chronicle:'journalChronicle',notes:'journalNotes',accounts:'journalAccounts',quests:'journalQuests',characters:'journalCharacters'};
function journalInput(r){return r.journal?.input||r.playtest?.input||null}
function journalLocation(r){const j=r.journal?.start;return j?[loc(j.place),loc(j.site),loc(j.interior)].filter(Boolean).join(' / '):r.turn?.delta?.location?.placeId?loc(starts.find(x=>x.id===r.turn.delta.location.placeId)?.name||r.turn.delta.location.placeId):''}
function journalDay(q){return q.clock?.dayOfStory!=null?tr('Día ','Day ')+q.clock.dayOfStory:'—'}
function journalTextFor(r){
 const q=r.turn||r,i=journalInput(r);
 if(i?.type==='free'||i?.type==='direction')return i.text;
 if(i?.type==='choice'||i?.type==='correction')return i.label||loc(q.action?.label)||i.choiceId;
 if(q.action?.id&&q.action?.kind!=='free'&&q.action?.kind!=='ooc')return tr('Acción registrada: ','Recorded action: ')+(loc(q.action.label)||q.action.id)+'. '+tr('Texto original no guardado.','Original input not recorded.');
 return tr('El mensaje original no se guardó.','Original input was not recorded.');
}
function journalFilterOptions(){
 const people=new Map(Object.values(view?.npcs||{}).map(n=>[n.id,n.name]));
 for(const r of [...turns,...journalRows]){
  for(const n of [r.turn?.speaker,...(r.turn?.speech||[])])if(n?.id&&n.name)people.set(n.id,n.name);
  for(const m of r.journal?.memories||[])if(m.npc&&m.name)people.set(m.npc,m.name);
 }
 const npcs=[...people].sort((a,b)=>loc(a[1]).localeCompare(loc(b[1])));
 const places=new Map(starts.map(s=>[s.id,s.name]));
 if(view?.place?.id)places.set(view.place.id,view.place.name);
 for(const r of [...turns,...journalRows])for(const j of [r.journal?.start,r.journal?.end])if(j?.placeId)places.set(j.placeId,j.place);
 const currentNpc=$('journalNpc').value,currentPlace=$('journalPlace').value;
 fill('journalNpc',npcs,tr('Todos','All people'));fill('journalPlace',[...places],tr('Todos','All locations'));
 if(currentNpc&&!npcs.some(n=>n[0]===currentNpc)){$('journalNpc').value=''}
 if(currentPlace&&places.has(currentPlace))$('journalPlace').value=currentPlace;
}
function journalCard(r,chronicle){
 const q=r.turn||r,marks=new Set(view?.history?.bookmarks||[]),marked=marks.has(q.turn);
 const card=el('article',null,'journal-entry'),head=el('div',null,'journal-entry-head');
 head.append(el('strong',tr('Turno ','Turn ')+q.turn+' · '+(q.clock?clockText(q.clock):journalDay(q))),btn(marked?'★':'☆',()=>toggleBookmark(q.turn,!marked),busy||journalBusy||!!pending||!!view.pendingCheck,'journal-star'));
 head.lastChild.setAttribute('aria-label',marked?tr('Quitar marcador','Remove bookmark'):tr('Marcar escena','Bookmark scene'));head.lastChild.setAttribute('aria-pressed',String(marked));card.append(head);
 const location=journalLocation(r);if(location)card.append(el('p',location,'journal-place'));
 const end=r.journal?.end,destination=end?[loc(end.place),loc(end.site),loc(end.interior)].filter(Boolean).join(' / '):'';
 if(destination&&destination!==location)card.append(el('p',tr('Destino: ','Destination: ')+destination,'journal-place'));
 if(q.restored)card.append(el('p',tr('Checkpoint restaurado · turno ','Checkpoint restored · turn ')+q.restored.turn,'journal-note'));
 if(q.action?.kind==='ooc')card.append(el('p',tr('Fuera de personaje','Out of character'),'journal-note'));
 if(q.action?.kind==='inventory-correction')card.append(el('p',tr('Corrección de inventario · sin coste','Inventory correction · no cost'),'journal-note'));
 if(q.action?.kind==='continuity')card.append(el('p',tr('Corrección de continuidad · sin coste','Continuity correction · no cost'),'journal-note'));
 if(q.action?.kind==='direction')card.append(el('p',tr('Sugerencia privada al DM','Private GM suggestion'),'journal-note'));
 if(chronicle){
   const confirmed=loc(r.journal?.confirmed?.text),summary=r.journal?.summary||q.summary||q.narration||'';
   if(confirmed)card.append(el('p',tr('Hechos confirmados: ','Confirmed outcomes: ')+confirmed,'journal-events'));
   if(summary&&summary!==confirmed)card.append(el('p',(confirmed?tr('Relato del DM: ','GM recap: '):'')+(summary.length>320?summary.slice(0,317)+'…':summary),'journal-prose'));
 }else{
   const player=el('div',null,'journal-player');player.append(el('small',q.action?.kind==='direction'?tr('Tu sugerencia','Your suggestion'):tr('Tú','You')),el('p',journalTextFor(r),'journal-prose'));card.append(player);
   const dm=el('div',null,'journal-dm');dm.append(el('small',q.speaker?.name?'DM · '+loc(q.speaker.name):'DM'),el('p',q.narration||q.summary||'','journal-prose'));card.append(dm);
   if(q.interlude&&view?.preferences?.romance==='private')card.append(el('p',[q.interlude,q.aftermath].filter(Boolean).join('\n'),'journal-prose'));
 }
 if(r.journal?.memories?.length){
   const notes=el('details');notes.append(el('summary',tr('Recuerdos registrados','Recorded memories')));
   for(const m of r.journal.memories)notes.append(el('p',loc(m.name||view.npcs?.[m.npc]?.name||m.npc)+' · '+m.text,'journal-prose'));
   card.append(notes);
 }
 if(q.action?.steps?.length){const steps=el('details');steps.append(el('summary',q.action.steps.length+' '+tr('acciones realizadas','actions completed')));const list=el('ol');for(const s of q.action.steps)list.append(el('li',loc(s.label)+(s.bits?' · '+signed(s.bits)+' '+tr('Olas','Bits'):'')));steps.append(list);card.append(steps)}
 const events=[];if(q.check)events.push(loc(CHECKS[q.check.skill]?.label||q.check.skill)+' · '+q.check.total+' / DC '+q.check.dc+' · '+(q.check.success?tr('Éxito','Success'):tr('Fallo','Failure')));
 if(q.delta?.bank&&!q.restored)events.push(tr('Ahorros en los Tesoreros: ','Reckoners savings: ')+formatCoins(q.delta.bank.balanceBits));
 if(q.delta?.bits&&!q.restored)events.push(tr('Bolsa: ','Purse: ')+(q.delta.bits>0?'+':'−')+formatCoins(Math.abs(q.delta.bits)));
 for(const e of (q.delta?.director||[]))events.push(loc(e.title)+' · '+loc(({open:{en:'Available',es:'Disponible'},resolved:{en:'Resolved',es:'Resuelta'},expired:{en:'Expired',es:'Vencida'}})[e.status]));
 for(const i of (q.delta?.appraised||[]))events.push(loc(i.name)+' · '+tr('Tasación provisional: ','Provisional appraisal: ')+Number(i.appraisal.valueBits/1000).toLocaleString(lang==='es'?'es-PA':'en-US',{maximumFractionDigits:3})+tr(' orsales',' Orsals'));
 for(const i of (q.delta?.appraisalDocuments||[]))events.push(loc(i.name)+' · '+tr('Papel de tasación recibido','Written appraisal received'));
 for(const i of (q.delta?.examined||[]))events.push(loc(i.name)+' · '+tr('Examinado','Examined'));
 for(const it of (q.delta?.items||[]))events.push(signed(it.qty)+' '+loc(it.name));
 if(events.length)card.append(el('p',events.join(' · '),'journal-events'));
 return card;
}
function renderJournal(){
 if(!view||!save)return;
 for(const [mode,id] of Object.entries(journalModes)){$(id).setAttribute('aria-pressed',String(mode===journalMode));$(id).disabled=journalBusy}
 const reading=journalMode==='transcript'||journalMode==='chronicle';
 $('journalFilters').hidden=!reading;$('noteFilters').hidden=$('notebookForm').hidden=journalMode!=='notes';
 $('older').hidden=!reading||(journalQuery?journalNext:nextPage)===null;$('older').disabled=busy||journalBusy;
 if(!reading){
  if(journalMode==='notes')renderNotebook();else if(journalMode==='accounts')renderAccounts();else if(journalMode==='quests'){
   set('journalHint',tr('Estado actual y pasos registrados de cada misión.','Current status and recorded quest steps.'));
   textList('journal',Object.values(view.quests||{}).map(q=>{
     const card=el('article',null,'journal-entry');card.append(el('strong',loc(q.title)),el('p',loc(statusLabels[q.status]||q.status),'journal-place'));
     const giver=view.questGivers?.[q.id];if(giver)card.append(el('p',tr('Encargo de: ','Given by: ')+loc(giver.name),'muted'));
     for(const item of (q.log||[]).slice().reverse())card.append(el('p',tr('Turno ','Turn ')+item.turn+' · '+loc(statusLabels[item.status]||item.status)+(item.stage?' · '+item.stage.replace(/[-_]/g,' '):''),'journal-events'));
     return card;
   }));
  }else{
   set('journalHint',tr('Personas conocidas, vínculos y recuerdos que el juego conserva.','People you have met, relationships and remembered events.'));
   textList('journal',Object.values(view.npcs||{}).map(n=>{
     const card=el('article',null,'journal-entry');card.append(el('strong',loc(n.name)),el('p',loc(n.role),'journal-place'));
     card.append(el('p',tr('Confianza ','Trust ')+(n.relationship?.trust||0)+' · '+tr('Respeto ','Respect ')+(n.relationship?.respect||0)+' · '+tr('Afecto ','Affection ')+(n.relationship?.affection||0),'journal-events'));
     for(const m of (n.memory||[]).slice().reverse())card.append(el('p',m.text,'journal-prose'));
     card.append(btn(tr('Ver conversaciones y recuerdos','Read conversations and memories'),()=>{journalMode='transcript';journalFilterOptions();$('journalText').value='';$('journalPlace').value='';$('journalMarked').checked=false;$('journalNpc').value=n.id;searchJournal()},busy||journalBusy,'journal-conversations'));
     return card;
   }));
  }
  return;
 }
 const rows=journalQuery?journalRows:turns,chronicle=journalMode==='chronicle';
 journalFilterOptions();
 set('journalHint',chronicle?tr('Hechos confirmados y relatos del DM separados, de lo más reciente a lo más antiguo.','Confirmed outcomes and GM recaps shown separately, newest first.'):tr('Turnos confirmados, de lo más reciente a lo más antiguo. El diario es privado de esta partida.','Committed turns, newest first. This journal is private to your save.'));
 const entries=[];let prev='';
 for(const r of rows){
   const q=r.turn||r,key=journalDay(q)+' · '+journalLocation(r);
   if(key!==prev){entries.push(el('h3',key.replace(/ · $/,''),'journal-day'));prev=key}
   entries.push(journalCard(r,chronicle));
 }
 textList('journal',entries,journalQuery?tr('No hay coincidencias.','No matching turns.'):tr('Tu aventura aún no tiene turnos guardados.','Your adventure has no saved turns yet.'));
}
// What stands in the player's favor, which work is paid and until when, what is owed, and the last movements.
const moveKinds={credit:['Crédito anotado con ','Credit on record with '],deposit:['Dejaste a cuenta con ','Left on account with '],spent:['Salió de tu crédito con ','Out of your credit with '],closed:['Te devolvió tu crédito ','Gave your credit back: '],wages:['Trabajo pagado a ','Work paid to '],paid:['Le diste a ','You gave ']};
function renderAccounts(){
 const a=view.accounts||{wages:[],log:[],debts:[]},credit=view.credit||[],days=n=>n===1?tr('1 día','1 day'):n+tr(' días',' days'),out=[];
 const head=t=>out.push(el('h3',t,'journal-day')),row=(name,line,note)=>{const c=el('article',null,'journal-entry');c.append(el('strong',name),el('p',line,'journal-prose'));if(note)c.append(el('p',note,'journal-place'));out.push(c)};
 if(credit.length){head(tr('A tu favor','In your favor'));for(const t of credit)row(loc(t.name),formatCoins(t.bits),[loc(t.house),loc(t.place)].filter(Boolean).join(' · '))}
 const hired=(view.services||[]).filter(s=>s.person&&s.paid!==false);
 if(a.wages.length||hired.length){head(tr('Trabajo pagado','Work paid'));
  for(const x of a.wages)row(loc(x.name),(x.bits?formatCoins(x.bits)+' · ':'')+(x.untilDay==null?tr('sin plazo anotado','no end on record'):x.daysLeft>0?tr('pagado hasta el día ','paid until day ')+x.untilDay+' · '+(x.daysLeft===1?tr('queda ',''):tr('quedan ',''))+days(x.daysLeft)+tr('',' left'):tr('el plazo terminó el día ','the paid time ended on day ')+x.untilDay));
  for(const s of hired)row(loc(s.person),loc(s.label),tr('Contratado: ','Hired: ')+days(Math.max(0,s.daysLeft)))}
 if(a.debts.length){head(tr('Lo que debes','What you owe'));for(const d of a.debts)row(loc(d.name),formatCoins(d.bits),d.daysLeft==null?'':d.daysLeft>0?tr('Vence en ','Due in ')+days(d.daysLeft):tr('Ya venció','Overdue'))}
 if(a.log.length){head(tr('Últimos movimientos','Latest movements'));const c=el('article',null,'journal-entry');for(const x of a.log.slice().reverse())c.append(el('p',tr('Día ','Day ')+x.day+' · '+loc(moveKinds[x.kind])+loc(x.name)+' · '+formatCoins(x.bits),'journal-events'));out.push(c)}
 set('journalHint',tr('Tus créditos, los sueldos que pagaste y lo que debes. Se anota solo. Si falta algo, escríbelo en el juego entre paréntesis: «(tengo 70 Olas de crédito con…)» o «(le pagué a… un mes de trabajo)».','Your credit, the wages you paid and what you owe. It keeps itself. If something is missing, write it in the game in parentheses: “(I have 70 Bits of credit with…)” or “(I paid… one month of work)”.'));
 textList('journal',out,tr('Todavía no hay cuentas anotadas.','No accounts on record yet.'));
}
// What the GM keeps in mind for many turns. The player may add, correct or cross out.
const noteKinds={promise:['Promesa','Promise'],plan:['Plan','Plan'],clue:['Pista','Clue'],person:['Persona','Person'],place:['Lugar','Place'],fact:['Dato','Fact']};
function resetNoteFilters(){
 for(const id of ['noteSearch','noteKind','noteState'])$(id).value='';
}
function noteOptions(id,labels){
 const select=$(id),selected=select.value;
 select.replaceChildren(...Object.entries(labels).map(([value,label])=>new Option(loc(label),value)));
 select.value=selected;
}
$('noteSearch').oninput=renderNotebook;
$('noteKind').onchange=$('noteState').onchange=renderNotebook;
$('noteClear').onclick=()=>{resetNoteFilters();renderNotebook();$('noteSearch').focus()};
function renderNotebook(){
 set('noteSearchLabel',tr('Buscar en notas','Search notes'));
 set('noteKindLabel',tr('Tipo','Type'));set('noteStateLabel',tr('Estado','Status'));
 noteOptions('noteKind',{'':['Todos','All'],...noteKinds});
 noteOptions('noteState',{'':['Todas','All'],open:['Pendientes','Open'],done:['Cumplidas','Done']});
 const query=textFold($('noteSearch').value),kind=$('noteKind').value,state=$('noteState').value;
 set('noteClear',tr('Quitar filtros','Clear filters'));
 $('noteClear').disabled=!(query||kind||state);
 const locked=busy||journalBusy||!!pending||!!view.pendingCheck||view.status!=='active',notes=view.history?.notebook||[];
 const list=notes.filter(n=>(!kind||n.kind===kind)&&(!state||!!n.done===(state==='done'))&&(!query||textFold(n.text).includes(query))).reverse();
 set('noteCount',list.length+tr(' de ',' of ')+notes.length+tr(' notas',' notes'));
 set('journalHint',tr('Lo que la DM tiene presente aunque pasen muchos turnos. Ella anota sola; tú puedes añadir algo o borrar lo que esté mal. También vale escribirle en el juego «(recuerda que…)».','What the GM keeps in mind however many turns go by. She takes notes herself; you can add something or delete what is wrong. Writing “(remember that…)” in the game works too.'));
 set('notebookLabel',tr('Pídele que recuerde algo','Ask her to remember something'));set('notebookSave',tr('Añadir','Add'));$('notebookSave').disabled=locked;$('notebookText').disabled=locked;
 textList('journal',[...list.filter(n=>!n.done),...list.filter(n=>n.done)].map(n=>{
  const card=el('article',null,'journal-entry'+(n.done?' note-done':''));
  card.append(el('p',loc(noteKinds[n.kind])+' · '+tr('Día ','Day ')+n.day+(n.by==='player'?' · '+tr('Lo pediste tú','You asked for it'):'')+(n.dueDay!=null&&!n.done?' · '+tr('Para el día ','Due day ')+n.dueDay:'')+(n.done?' · '+tr('Cumplido','Done'):''),'journal-place'),el('p',n.text,'journal-prose'));
  const tools=el('div',null,'note-tools');
  tools.append(btn(n.done?tr('Sigue pendiente','Still open'):tr('Ya se cumplió','Mark as done'),()=>changeNote({op:n.done?'open':'done',id:n.id}),locked),btn(tr('Borrar','Delete'),()=>changeNote({op:'remove',id:n.id}),locked));
  card.append(tools);return card;
 }),notes.length?tr('Ninguna nota coincide con los filtros.','No notes match these filters.'):tr('Aún no hay notas. Irán apareciendo mientras juegas; lo anterior sigue en la transcripción y la DM también lo consulta.','No notes yet. They will appear as you play; earlier events are still in the journal, and the GM looks there too.'));
}
async function changeNote(change){
 if(busy||journalBusy||pending||!save||view?.pendingCheck)return false;
 busy=true;clearError();renderGame();let ok=false;
 try{const r=await api('saves/'+save.id+'/notebook','POST',{expectedVersion:save.version,...change});save=r.save;view=r.view;ok=true;if(change.op==='add')resetNoteFilters();set('notebookStatus',change.op==='add'?tr('Anotado.','Noted.'):'')}
 catch(e){if(e.code==='notebook_full')set('notebookStatus',tr('Ya hay 100 notas tuyas. Borra alguna para añadir otra.','You already have 100 notes. Delete one to add another.'));else error(e)}
 finally{busy=false;renderGame()}
 return ok;
}
$('notebookForm').onsubmit=async e=>{e.preventDefault();const text=$('notebookText').value.trim();if(text&&await changeNote({op:'add',text}))$('notebookText').value=''};
async function loadHistory(reset=false){
 if(reset){turns=[];nextPage=null}
 const q=reset?'':'&before='+encodeURIComponent(nextPage),data=await api('saves/'+save.id+'/turns?limit=20'+q);
 turns.push(...(data.turns||[]));nextPage=data.next??null;if(reset&&turns.length)lastTurn=turns[0].turn;
}
async function searchJournal(more=false){
 if(journalBusy||busy||!save)return;
 const id=save.id;
 if(!more){
   const query=new URLSearchParams();
   if($('journalText').value.trim())query.set('search',$('journalText').value.trim());
   if($('journalNpc').value)query.set('npc',$('journalNpc').value);
   if($('journalPlace').value)query.set('place',$('journalPlace').value);
   if($('journalMarked').checked)query.set('marked','1');
   journalQuery=query.toString()||null;journalRows=[];journalNext=null;
 }
 if(!journalQuery){renderJournal();return}
 journalBusy=true;$('older').disabled=true;
 try{const data=await api('saves/'+id+'/turns?limit=20&'+journalQuery+(more&&journalNext!=null?'&before='+encodeURIComponent(journalNext):''));if(save?.id!==id)return;journalRows.push(...(data.turns||[]));journalNext=data.next??null}
 catch(e){error(e)}finally{if(save?.id===id){journalBusy=false;renderJournal()}}
}
async function toggleBookmark(turn,marked){
 if(busy||journalBusy||pending||!save||view?.pendingCheck)return;
 busy=true;renderGame();
 try{const r=await api('saves/'+save.id+'/bookmarks','POST',{expectedVersion:save.version,turn,marked});save=r.save;view=r.view;if(!marked&&journalQuery&&new URLSearchParams(journalQuery).get('marked')==='1')journalRows=journalRows.filter(x=>(x.turn||x).turn!==turn)}
 catch(e){error(e)}finally{busy=false;renderGame()}
}
async function act(action){if(busy||pending||!save||Boolean(view?.pendingCheck)!==(action.type==='roll'))return;resetRecovery();selectedChoice=null;reloadRequired=false;pending={turnId:crypto.randomUUID(),expectedVersion:save.version,action,interactiveChecks:true,...($('playtestConsent').checked?{diagnostics:true}:{})};await sendTurn()}
async function sendTurn(){if(busy||!pending||!save||reloadRequired||Date.now()<retryDeadline)return;resetRecovery();busy=true;clearError();renderGame();let advanced=false;scrollStory();try{const rollRequest=pending.action.type==='roll',directionRequest=pending.action.type==='direction';const r=await api('saves/'+save.id+'/turns','POST',pending);if(rollRequest&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(resolve=>setTimeout(resolve,450));save.version=r.currentVersion??r.version;save.retconAvailable=!!r.retconAvailable;view=r.view;$('continuityForm').hidden=true;set('continuityStatus','');continuityRequest=null;retconRequest=null;$('retconForm').hidden=true;$('retconReason').value='';set('retconStatus','');if(r.turn)lastTurn=r.turn;if(r.quotas){session.quotas=r.quotas;renderBudget()}dropDraft(save.id);pending=null;if(directionRequest){$('directorText').value='';$('directorPanel').open=false}else $('freeText').value='';$('localLife').open=false;advanced=true;
 // Pending checks do not advance the journal; the original scene remains until Roll.
 if(r.pendingRoll){return}
 // The committed response already contains the turn. Only reconcile history on a replay.
 if(r.replayed){try{await loadHistory(true)}catch(err){error(err);turns=[r,...turns.filter(t=>t.version!==r.version)]}}
 else{turns=[r,...turns.filter(t=>t.version!==r.version)];if(turns.length>50){turns=turns.slice(0,50);nextPage=turns.at(-1).version-1}}
 if(journalQuery){journalQuery=null;journalRows=[];journalNext=null;$('journalText').value='';$('journalNpc').value='';$('journalPlace').value='';$('journalMarked').checked=false}
 }catch(err){if(err.code!=='turn_in_progress')error(err);if(err.detail?.notCommitted===true){confirmedUncommitted=true;if(String(err.code).startsWith('narrator_')&&err.code!=='narrator_boundary')keepDraft(pending)}
  if(Number.isSafeInteger(err.detail?.retryAfter)&&err.detail.retryAfter>0)retryDeadline=Date.now()+Math.min(err.detail.retryAfter,86400)*1000;
  if(pending&&(err.code==='turn_in_progress'||['invalid_response','server_cut'].includes(err.code)||err.status===undefined))startChecks();
  if(err.code==='narrator_boundary'){pending=null;selectedChoice=null}else if(err.status===429&&['user_budget_exhausted','global_budget_exhausted'].includes(err.code)){pending=null}else if(err.status===409&&['stale_version','turn_id_reused','turn_retconned','save_ended','checkpoint_invalid','roll_required','no_pending_roll','pending_check_invalid'].includes(err.code)){reloadRequired=true}else if(err.status>=400&&err.status<500&&err.status!==409&&err.status!==429){pending=null}}finally{busy=false;renderGame();if(advanced){const story=$('story');story.classList.remove('story-arrival');void story.offsetWidth;story.classList.add('story-arrival');scrollStory()}else if(pending){$('error').scrollIntoView({block:'start',behavior:'instant'})}}}
$('rollButton').onclick=()=>act({type:'roll'});
$('reportOpen').onclick=()=>{const form=$('reportForm'),turn=lastTurn?.turn;if(!turn||busy||pending)return;form.hidden=!form.hidden;form.dataset.turn=String(turn);$('reportOpen').setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden){set('reportStatus','');$('reportNote').focus()}};
$('reportCancel').onclick=()=>{$('reportForm').hidden=true;$('reportOpen').setAttribute('aria-expanded','false');$('reportOpen').focus()};
$('reportForm').onsubmit=async e=>{
 e.preventDefault();const turn=Number($('reportForm').dataset.turn),saveId=save?.id;if(!turn||!saveId||$('reportConfirm').disabled)return;
 $('reportConfirm').disabled=true;
 try{await api('saves/'+saveId+'/report','POST',{turn,note:$('reportNote').value.trim()});$('reportNote').value='';$('reportForm').hidden=true;$('reportOpen').setAttribute('aria-expanded','false');set('reportStatus',tr('Aviso enviado. Gracias. Puedes seguir jugando.','Report sent. Thank you. You can keep playing.'))}
 catch(err){set('reportStatus',err.code==='report_limit'?tr('Ya hay muchos avisos pendientes. Inténtalo más tarde.','There are many reports pending. Try again later.'):tr('No se pudo enviar. Tu nota sigue aquí; inténtalo de nuevo.','Could not send it. Your note is still here; try again.'))}
 finally{$('reportConfirm').disabled=false}
};
$('retconOpen').onclick=()=>{$('repairTools').open=true;$('continuityForm').hidden=true;if(busy||pending||!save?.retconAvailable||view?.pendingCheck)return;$('retconForm').hidden=!$('retconForm').hidden;if(!$('retconForm').hidden)$('retconReason').focus()};
$('retconCancel').onclick=()=>{$('retconForm').hidden=true;retconRequest=null};
$('retconForm').onsubmit=async e=>{
 e.preventDefault();if(busy||pending||!save?.retconAvailable||view?.pendingCheck)return;
 const reason=$('retconReason').value.trim(),fingerprint=save.id+':'+save.version+':'+reason;
 if(retconRequest?.fingerprint!==fingerprint)retconRequest={fingerprint,body:{requestId:crypto.randomUUID(),expectedVersion:save.version,reason}};
 busy=true;clearError();renderGame();
 try{
  const r=await api('saves/'+save.id+'/retcon','POST',retconRequest.body);
  save=r.save;view=r.view;lastTurn=null;selectedChoice=null;resetJournal();$('retconForm').hidden=true;$('retconReason').value='';retconRequest=null;
  $('freeText').value=r.retryText||'';set('retconStatus',tr('Turno deshecho. Puedes continuar desde el momento anterior.','Turn undone. You can continue from the previous moment.'));
  try{await loadHistory(true)}catch(err){error(err)}
 }catch(err){if(err.status===409){save.retconAvailable=false;$('retconForm').hidden=true;set('retconStatus',tr('No se pudo deshacer. Recarga la partida para comprobar el estado.','Could not undo. Reload the save to check the state.'))}error(err)}
 finally{busy=false;renderGame();scrollStory()}
};
$('continuityOpen').onclick=()=>{$('repairTools').open=true;if(busy||pending||view?.pendingCheck||!((view?.roomRepairCandidates?.length||0)+(view?.companionRepairCandidates?.length||0)))return;$('retconForm').hidden=true;$('continuityForm').hidden=!$('continuityForm').hidden;if(!$('continuityForm').hidden)$('continuityNpc').focus()};
$('continuityCancel').onclick=()=>{$('continuityForm').hidden=true;continuityRequest=null};
$('continuityForm').onsubmit=async e=>{
 e.preventDefault();const npcId=$('continuityNpc').value;
 if(busy||pending||!save||view?.pendingCheck||![...(view?.roomRepairCandidates||[]),...(view?.companionRepairCandidates||[])].some(n=>n.id===npcId))return;
 const repairKind=(view.companionRepairCandidates||[]).some(n=>n.id===npcId)?'party':'presence';
 const fingerprint=save.id+':'+save.version+':'+npcId+':'+repairKind;
 if(continuityRequest?.fingerprint!==fingerprint)continuityRequest={fingerprint,body:{requestId:crypto.randomUUID(),expectedVersion:save.version,npcId,confirmed:true,repairKind}};
 busy=true;clearError();renderGame();
 try{
  const r=await api('saves/'+save.id+'/continuity','POST',continuityRequest.body);
  save=r.save;view=r.view;lastTurn=r.turn;selectedChoice=null;resetJournal();$('continuityForm').hidden=true;continuityRequest=null;$('retconForm').hidden=true;
  set('continuityStatus',tr('Continuidad restaurada. Continúa tu historia.','Continuity restored. Continue your story.'));
  try{await loadHistory(true)}catch(err){error(err);turns=[r,...turns.filter(t=>t.version!==r.version)]}
 }catch(err){error(err);if(err.status===409){$('continuityForm').hidden=true;set('continuityStatus',tr('La escena cambió. Recarga la partida.','The scene changed. Reload the save.'))}}
 finally{busy=false;renderGame();scrollStory()}
};
async function reloadCurrent(){
  if(busy||!save)return;
  const id=save.id,request=pending,deadline=retryDeadline,canEdit=confirmedUncommitted,checking=checksLeft>0;
  if(!request){await openSave(id);return}
  busy=true;clearError();renderGame();
  try{
    const result=await api('saves/'+id);
    applySave(result);
    // A reload reconciles the committed version. If unchanged, keep the exact
    // action/id (and its cooldown), so a retry cannot duplicate a turn.
    if(save.version===request.expectedVersion){
      pending=request;retryDeadline=deadline;confirmedUncommitted=canEdit;restorePendingInput(request);if(!canEdit&&!deadline||checking)startChecks();
    }else{$('freeText').value='';}
    await loadHistory(true);
  }catch(err){error(err)}
  finally{busy=false;renderGame()}
}
$('lang').onclick=async()=>{if(busy||pending)return;const next=lang==='es'?'en':'es';if(screen==='game'){
 if(!save||!view)return;busy=true;clearError();$('languageStatus').hidden=true;renderGame();
 try{const r=await api('saves/'+save.id+'/language','POST',{expectedVersion:save.version,language:next});save=r.save;view=r.view;lang=view.language;rememberLanguage(lang);translate();selectedChoice=null;if($('gamePreferencesPanel').open)buildPreferences('gamePreferences',view.preferences);set('languageStatus',tr('Idioma guardado: español. El DM y las acciones futuras usarán este idioma; el diario anterior no cambia.','Language saved: English. The GM and future actions will use this language; earlier journal entries stay unchanged.'));$('languageStatus').hidden=false}catch(e){error(e)}finally{busy=false;renderGame()}return
 }lang=next;rememberLanguage(lang);translate();if(screen==='library')renderLibrary();if(screen==='creation'){renderCreation();if(!$('originsQuiz').hidden)showOriginsQuiz();else set('originsReturn',tr('Volver al cuestionario de orígenes','Return to the origins quiz'))}if(screen==='admin')loadAdmin();if(screen==='gate')boot()
};
$('musicShortcut').onclick=()=>{const panel=$('soloMusic');panel.open=!panel.open;if(panel.open)panel.scrollIntoView({block:'nearest',behavior:'smooth'})};
function renderPortrait(mode,value){const img=$(mode+'PortraitPreview');img.hidden=!value;if(value){if(img.getAttribute('src')!==value)img.src=value;img.alt=tr('Retrato del personaje','Character portrait')}else img.removeAttribute('src');$(mode+'PortraitRemove').hidden=!value}
function portraitIdentity(mode){if(mode==='game'){const c=view?.character||{};return {character:{...c,ancestry:loc(catalog?.peoples?.find(p=>p.id===c.origin?.people)?.name)||c.ancestry},profession:c.profession==='custom'?c.customProfession:loc(PROFESSIONS[c.profession]?.name)}}const people=$('people').value;return {character:{name:$('name').value,ancestry:people?loc(catalog?.peoples?.find(p=>p.id===people)?.name):$('ancestry').value,appearance:$('appearance').value},profession:$('profession').value==='custom'?$('customProfession').value:loc(PROFESSIONS[$('profession').value]?.name)}}
for(const mode of ['create','game']){
 $(mode+'PortraitFile').onchange=async()=>{const file=$(mode+'PortraitFile').files?.[0];if(!file)return;const job=++portraitJob,id=save?.id;$(mode+'PortraitFile').value='';set(mode+'PortraitStatus',tr('Preparando retrato…','Preparing portrait…'));try{
  const image=await preparePortrait(file);if(job!==portraitJob||screen!==(mode==='create'?'creation':'game')||(mode==='game'&&save?.id!==id))return;
  if(mode==='create')draftPortrait=image;else{currentPortrait=image;if(!storePortrait(id,image)){set(mode+'PortraitStatus',tr('No se pudo guardar. El retrato se muestra solo durante esta visita.','Could not save. The portrait is shown only for this visit.'));renderPortrait(mode,image);return}}
  renderPortrait(mode,image);set(mode+'PortraitStatus',tr('Retrato listo.','Portrait ready.'))
 }catch{if(job===portraitJob)set(mode+'PortraitStatus',tr('Elige un JPG, PNG o WebP válido de hasta 8 MB.','Choose a valid JPG, PNG or WebP up to 8 MB.'))}};
 $(mode+'PortraitRemove').onclick=()=>{portraitJob++;if(mode==='create')draftPortrait=null;else{currentPortrait=null;if(!storePortrait(save?.id,null)){set(mode+'PortraitStatus',tr('No se pudo quitar del almacenamiento local.','Could not remove from local storage.'));renderPortrait(mode,null);return}}renderPortrait(mode,null);set(mode+'PortraitStatus',tr('Retrato eliminado de este navegador.','Portrait removed from this browser.'))};
 $(mode+'PortraitPrompt').onclick=async()=>{const {character,profession}=portraitIdentity(mode),target=$(mode+'PortraitText');target.value=portraitPrompt(character,profession,lang);target.hidden=false;target.focus();target.select();try{await navigator.clipboard.writeText(target.value);set(mode+'PortraitStatus',tr('Prompt copiado. Úsalo en tu generador de imágenes y sube el resultado.','Prompt copied. Use it in your image generator and upload the result.'))}catch{set(mode+'PortraitStatus',tr('Prompt listo. Cópialo y úsalo en tu generador de imágenes.','Prompt ready. Copy it into your image generator.'))}};
}
function renderAdvancedProficiency(){
 const lv=Number($('editAdventureLevel').value);
 set('advancedProficiency',tr('Competencia según nivel: ','Level-based proficiency: ')+(Number.isInteger(lv)&&lv>=1&&lv<=20?signed(2+Math.floor((lv-1)/4)):'—'));
}
function toggleAdvanced(){
 const enabled=$('advancedEnabled').checked;
 $('advancedFields').hidden=!enabled;$('editSkills').hidden=enabled;
 renderAdvancedProficiency();
}
function drawAdvanced(c,draft=null){
 const a=draft||c.advanced;const enabled=Boolean(a);
 set('advancedTitle',tr('Ficha avanzada (estadísticas originales)','Advanced sheet (original statistics)'));
 set('advancedHint',tr('Usa atributos y PG de tu ficha original. Conserva inventario, dinero, progreso, heridas y relaciones. Requiere clase y nivel. No concede conjuros ni recursos de clase automáticamente.','Use original sheet ability scores and HP. Keeps inventory, money, progress, injuries and relationships. Requires class and level. Does not automatically grant spells or class resources.'));
 set('advancedSubclassLabel',tr('Subclase','Subclass'));set('advancedHPLabel',tr('PG máximos','Maximum HP'));set('advancedTrainingLabel',tr('Competencias reales de la ficha','Actual sheet proficiencies'));
 $('advancedEnabled').checked=enabled;$('advancedSubclass').value=a?.subclass||'';$('advancedHP').value=a?.maxHp||view.health.max;
 const scores=$('advancedScores');scores.replaceChildren();
 for(const k of ATTRIBUTES){const block=el('label');block.append(el('span',loc(labels[k])));const input=el('input');input.type='number';input.id='advancedScore-'+k;input.min='1';input.max='30';input.step='1';input.value=a?.scores[k]??(10+2*c.attributes[k]);block.append(input);scores.append(block)}
 const skills=$('advancedTraining');skills.replaceChildren();
 for(const [k,v] of Object.entries(SKILLS)){const label=el('label');const input=el('input');input.type='checkbox';input.value=k;input.checked=(a?.trained||c.trained).includes(k);label.append(input,el('span',loc(v.label)));skills.append(label)}
 toggleAdvanced();
}
function readAdvanced(adventure){
 if(!$('advancedEnabled').checked)return null;
 return normalizeAdvanced({scores:Object.fromEntries(ATTRIBUTES.map(k=>[k,Number($('advancedScore-'+k).value)])),maxHp:Number($('advancedHP').value),subclass:$('advancedSubclass').value,trained:[...$('advancedTraining').querySelectorAll('input:checked')].map(x=>x.value)},adventure);
}
$('advancedEnabled').onchange=toggleAdvanced;
$('editAdventureLevel').oninput=renderAdvancedProficiency;
$('editProfile').onclick=()=>{if(busy||pending||!view||view.pendingCheck||view.status!=='active')return;const c=view.character;resetSheet('edit');$('editSheetReference').value=c.sheetReference||'';fillAdventure('editAdventure');$('editBio').value=c.bio||'';$('editGoal').value=c.goal||'';$('editAppearance').value=c.appearance||'';$('editAdventureClass').value=c.adventure?.class||'';$('editAdventureLevel').value=c.adventure?.level||1;$('editAdventureCapabilities').value=c.adventure?.capabilities||'';drawSkillPicker('editSkills',c.profession,c.electiveSkills||[]);drawAdvanced(c);$('profileEditor').hidden=false;set('profileStatus','');$('editBio').focus()};
$('cancelProfile').onclick=()=>{resetSheet('edit');$('profileEditor').hidden=true};
$('saveProfile').onclick=async()=>{if(busy||pending||!save||view.pendingCheck||view.status!=='active')return;let profile;try{profile={bio:$('editBio').value,goal:$('editGoal').value,appearance:$('editAppearance').value,sheetReference:$('editSheetReference').value,adventure:readAdventure('editAdventure'),electiveSkills:readSkills('editSkills')};profile.advanced=readAdvanced(profile.adventure)}catch(e){error(e);return}busy=true;clearError();renderGame();try{const r=await api('saves/'+save.id+'/profile','POST',{expectedVersion:save.version,profile});save=r.save;view=r.view;resetSheet('edit');$('profileEditor').hidden=true;set('profileStatus',tr('Ficha guardada. El DM la leerá desde el siguiente turno.','Profile saved. The GM will read it from your next turn.'))}catch(e){error(e)}finally{busy=false;renderGame()}};
$('preferencesShortcut').onclick=()=>{if(busy||pending||!view)return;buildPreferences('gamePreferences',view.preferences);openGameSection('character','gamePreferencesPanel')};
$('gamePreferencesPanel').ontoggle=()=>{if($('gamePreferencesPanel').open&&view&&!busy&&!pending&&!$('gamePreferences').preferenceValue)buildPreferences('gamePreferences',view.preferences)};
$('savePreferences').onclick=async()=>{if(busy||pending||!save||!$('gamePreferences').preferenceValue)return;const p=$('gamePreferences').preferenceValue();busy=true;clearError();$('savePreferences').disabled=true;$('preferencesShortcut').disabled=true;renderGame();try{const r=await api('saves/'+save.id+'/preferences','POST',{expectedVersion:save.version,preferences:p});save=r.save;view=r.view;buildPreferences('gamePreferences',view.preferences);set('preferencesStatus',tr('Preferencias guardadas. Se aplican al siguiente turno.','Preferences saved. They apply to your next turn.'));}catch(e){error(e)}finally{busy=false;renderGame()}};
$('inventoryShortcut').onclick=()=>openGameSection('character','inventoryPanel');
$('bankShortcut').onclick=()=>openGameSection('character','bankPanel');
$('bankTransferForm').onsubmit=e=>{
 e.preventDefault();resetBankReview();if(busy||pending||!view?.banking?.available)return;
 const n=Number($('bankAmount').value),unit=Number($('bankUnit').value),amount=n*unit,op=$('bankOperation').value;
 if(!Number.isSafeInteger(n)||n<=0||!coinUnits.some(([v])=>v===unit)||!Number.isSafeInteger(amount)||amount>1e9){set('bankPreview',tr('Importe no válido.','Invalid amount.'));return}
 const deposit=op==='deposit',balance=view.banking.balanceBits;
 if((!deposit&&op!=='withdraw')||(deposit&&(amount>view.purse.bits||balance+amount>1e9))||(!deposit&&(amount>balance||view.purse.bits+amount>1e9))){set('bankPreview',tr('Fondos insuficientes o límite de saldo.','Insufficient funds or balance limit.'));return}
 bankPreview('bank:'+op+':'+amount,(deposit?tr('Depositar ','Deposit '):tr('Retirar ','Withdraw '))+formatCoins(amount)+tr(' · Saldo de ahorro: ',' · Savings balance: ')+formatCoins(balance+(deposit?amount:-amount)));
};
$('coinExchangeForm').onsubmit=e=>{
 e.preventDefault();resetBankReview();if(busy||pending||!view?.banking?.available)return;
 const counts=readCoinFields(),total=counts.reduce((sum,n,i)=>sum+n*bankCoinFields[i][2],0);
 if(!counts.every(n=>Number.isSafeInteger(n)&&n>=0)||total!==view.purse.bits){set('bankPreview',tr('Las monedas deben sumar exactamente tu saldo.','Coins must add up to your exact purse balance.'));return}
 bankPreview('bank:change:'+counts.join(':'),tr('Cambiar a ','Exchange into ')+physicalCoinText(Object.fromEntries(bankCoinFields.map(([key],i)=>[key,counts[i]])))+tr(' · El valor no cambia.',' · No change in value.'));
};
for(const id of ['bankOperation','bankAmount','bankUnit',...bankCoinFields.map(([,id])=>id)])$(id).oninput=()=>{resetBankReview();if(view?.banking?.available)updateCoinValue()};
$('daysShortcut').onclick=()=>openGameSection('actions','daysPanel');
$('daysGo').onclick=()=>{if(!busy&&!pending)act({type:'choice',choiceId:daysChoice()})};
$('daysTell').onclick=()=>{if(!busy&&!pending){act({type:'free',text:daysWords()});$('daysNote').value=''}};
$('holdingsConfirm').onclick=()=>{if(!holdingChoiceId||busy||pending)return;const id=holdingChoiceId;resetHolding();act({type:'choice',choiceId:id})};$('holdingsCancel').onclick=resetHolding;
$('bankConfirm').onclick=()=>{if(!bankConfirmation||busy||pending)return;const id=bankConfirmation;resetBankReview();act({type:'choice',choiceId:id})};$('bankCancel').onclick=resetBankReview;
const usd=m=>String.fromCharCode(36)+(Number(m||0)/1e6).toFixed(3);
// The visual direction is consistent: percentage remaining, never percentage spent.
function remainingQuota(cap,spent=0,held=0){
 const limit=Math.max(0,Number(cap)||0),used=Math.max(0,Number(spent)||0)+Math.max(0,Number(held)||0);
 const remaining=Math.max(0,limit-used),ratio=limit?Math.min(1,remaining/limit):0;
 const pct=ratio>0&&ratio<.01?'<1%':Math.floor(ratio*100+1e-8)+'%';
 return {limit,used,remaining,ratio,pct,tone:ratio>.6?'healthy':ratio>=.3?'caution':'low'};
}
function quotaBar(label,q,format=usd){
 const card=el('div',null,'quota-stat '+q.tone),top=el('div',null,'quota-top');
 top.append(el('span',label),el('strong',q.pct));
 const bar=el('progress',null,'quota-progress');bar.max=1;bar.value=q.ratio;bar.setAttribute('aria-label',label+' · '+tr('restante','remaining'));bar.setAttribute('aria-valuetext',q.pct+' · '+format(q.remaining)+' / '+format(q.limit));
 card.append(top,bar);return card;
}
function quotaGrid(items,format=usd){
 const root=el('div',null,'quota-grid');for(const [label,q,fmt] of items)root.append(quotaBar(label,q,fmt||format));return root;
}
function quotaDetails(items,format=usd){
 const root=el('div',null,'quota-details');for(const [label,q,fmt] of items){const f=fmt||format;root.append(el('p',label+' · '+f(q.remaining)+' / '+f(q.limit)))}return root;
}
// Without limits there is nothing to measure against: plain amounts, never a percentage.
function spendLine(rows){const root=el('div',null,'spend-line');for(const [label,m] of rows){const cell=el('p');cell.append(el('span',label),el('strong',usd(m)));root.append(cell)}return root}
function renderBudget(){
 const box=$('budgetMeter'),q=session?.quotas;box.hidden=!q||screen==='gate';if(box.hidden)return;
 if(q.unlimited){
  const top=el('div',null,'budget-top');top.append(el('span',tr('RECURSOS DEL NARRADOR','NARRATOR RESOURCES'),'kicker'),el('span',tr('Sin límite','Unlimited'),'budget-available'));
  box.replaceChildren(top,spendLine([[tr('Consumo de hoy','Used today'),q.spentTodayMicro],[tr('Consumo del mes','Used this month'),q.spentMonthMicro]]));return;
 }
 const wasOpen=box.querySelector('details')?.open||false;
 const day=remainingQuota(q.dailyMicro,q.spentTodayMicro,q.heldTodayMicro),month=remainingQuota(q.monthlyMicro,q.spentMonthMicro,q.heldMonthMicro);
 const effective=Math.min(day.remaining,month.remaining,q.globalRemainingMicro??Infinity);
 const items=[[tr('Hoy','Today'),day],[tr('Mes','Month'),month]];
 const top=el('div',null,'budget-top');top.append(el('span',tr('RECURSOS DEL NARRADOR','NARRATOR RESOURCES'),'kicker'),el('span',tr('Disponible: ','Available: ')+usd(effective),'budget-available'));
 const details=el('details',null,'budget-detail');details.open=wasOpen;details.append(el('summary',tr('Detalles de consumo','Usage details')),quotaDetails(items));
 if(q.dayResetsAt){const reset=new Date(q.dayResetsAt);if(Number.isFinite(reset.getTime())){
  const current=new Date(reset.getTime()-1),monthly=new Date(Date.UTC(current.getUTCFullYear(),current.getUTCMonth()+1,1));
  const fmt=d=>d.toLocaleString(lang==='es'?'es-PA':'en-US',{dateStyle:'medium',timeStyle:'short'});
  details.append(el('p',tr('Reinicio diario: ','Daily reset: ')+fmt(reset),'muted'),el('p',tr('Reinicio mensual: ','Monthly reset: ')+fmt(monthly),'muted'));
 }}
 details.append(el('p',q.globalRemainingMicro!=null&&q.globalRemainingMicro<Math.min(day.remaining,month.remaining)?tr('El límite global compartido restringe tu saldo disponible.','The shared global cap limits your available budget.'):tr('El disponible efectivo incluye el límite global compartido.','Effective availability includes the shared global cap.'),'muted'));
 box.replaceChildren(top,quotaGrid(items),details);
}
function amountInput(m,label){const i=el('input');i.type='number';i.min='0';i.max='100';i.step='0.01';i.required=true;i.value=(m/1e6).toFixed(2);i.setAttribute('aria-label',label);const wrap=el('label',label);wrap.append(i);return {i,wrap}}
// The owner turns limits on and off here. The choice lives in the database, so it needs no release.
function budgetSwitch(g,free){
 const root=el('div',null,'budget-switch');
 root.append(el('p',free?tr('El DM sigue mientras OpenAI acepte solicitudes. Al recargar saldo allí no hay que tocar nada aquí. Siguen activos el máximo por minuto, los tokens por turno y los reintentos acotados.','The GM keeps going while OpenAI accepts requests. After a top-up there, nothing needs changing here. The per-minute maximum, tokens per turn and bounded retries stay on.'):tr('Los límites global, diario y mensual están activos y pueden detener al DM aunque haya saldo en OpenAI.','The global, daily and monthly limits are on and can stop the GM even with a balance at OpenAI.'),'muted'));
 if(!free){const cap=amountInput(g.capMicro,tr('Límite global mensual (USD)','Global monthly limit (USD)'));cap.i.max='10000';const form=el('form');const save=el('button',tr('Guardar límite global','Save global limit'));save.type='submit';form.append(cap.wrap,save);form.onsubmit=e=>{e.preventDefault();adminWrite({action:'global_budget',monthlyMicro:Math.round(Number(cap.i.value)*1e6)})};root.append(form)}
 const flip=btn(free?tr('Activar límites','Turn limits on'):tr('Quitar todos los límites','Remove all limits'),()=>{
  if(confirm(free?tr('¿Activar los límites? El consumo ya registrado cuenta: con '+usd(g.spentMicro)+' gastados este mes y un límite global de '+usd(g.capMicro)+', el DM podría detenerse.','Turn limits on? Usage already recorded counts: with '+usd(g.spentMicro)+' spent this month and a global limit of '+usd(g.capMicro)+', the GM may stop.'):tr('¿Quitar todos los límites? Solo el saldo de OpenAI detendrá al DM.','Remove all limits? Only the OpenAI balance will stop the GM.')))adminWrite({action:'budget_mode',mode:free?'limited':'unlimited'});
 },false,free?'':'primary');flip.id='budgetMode';root.append(flip);return root;
}
// Tests each model by itself, when the owner asks. Results are text, never markup.
function providerPanel(d){
 const box=el('div',null,'usage-details'),out=el('div'),when=t=>new Date(t*1000).toLocaleString(lang==='es'?'es-PA':'en-US',{dateStyle:'medium',timeStyle:'short'});out.id='providerCheck';out.setAttribute('aria-live','polite');
 box.append(el('strong',tr('Conexión con OpenAI','OpenAI connection')));
 if(d.providerError)box.append(el('p',tr('Último rechazo (','Last refusal (')+when(d.providerError.at)+'): '+providerLine(d.providerError),'muted'));
 const go=btn(tr('Comprobar los modelos','Check the models'),async()=>{
  go.disabled=true;out.replaceChildren(el('p',tr('Comprobando…','Checking…'),'muted'));
  try{const r=await api('admin','POST',{action:'provider_check'});out.replaceChildren(...r.checks.map(c=>{const row=el('div',null,'usage-row');row.append(el('strong',c.model+' · '+(c.ok?tr('Responde','Answers'):tr('Rechazado','Refused'))),el('p',c.ok?tr('En ','In ')+c.latencyMs+' ms · '+usd(c.costMicro):c.provider?providerLine({...c.provider,model:null}):c.code));const account=[c.organization&&tr('Organización: ','Organization: ')+c.organization,c.project&&tr('Proyecto: ','Project: ')+c.project].filter(Boolean).join(' · ');if(account)row.append(el('p',account,'muted'));return row}))}
  catch(e){out.replaceChildren(el('p',tr('No se pudo comprobar: ','Could not check: ')+(e.code||'network'),'muted'))}
  finally{go.disabled=false}
 });go.id='providerCheckGo';
 box.append(el('p',tr('Hace una solicitud mínima a cada modelo, sin tocar ninguna partida. Cuesta menos de un centavo.','Sends one minimal request to each model, without touching any save. Costs less than a cent.'),'muted'),go,out);return box;
}
function usagePanel(d){
 const g=d.global,root=el('div',null,'usage-panel'),n=v=>Number(v||0).toLocaleString(lang==='es'?'es-PA':'en-US');
 root.append(spendLine([[tr('Hoy','Today'),g.spentTodayMicro],[tr('Este mes','This month'),g.spentMicro],[tr('Histórico','All time'),g.spentTotalMicro]]));
 const models=el('details',null,'usage-details');models.id='usageModels';models.append(el('summary',tr('Consumo por modelo','Usage by model')));
 for(const m of d.models||[]){const row=el('div',null,'usage-row');row.append(el('strong',m.model),el('p',tr('Este mes: ','This month: ')+usd(m.monthCostMicro)+' · '+n(m.monthCalls)+tr(' llamadas',' calls')),el('p',tr('Histórico: ','All time: ')+usd(m.costMicro)+' · '+n(m.calls)+tr(' llamadas',' calls')),el('p',tr('Tokens: ','Tokens: ')+n(m.inputTokens)+tr(' de entrada (',' in (')+n(m.cachedInputTokens)+tr(' en caché) · ',' cached) · ')+n(m.outputTokens)+tr(' de salida',' out'),'muted'));models.append(row)}
 if(!d.models?.length)models.append(el('p',tr('Sin consumo registrado.','No recorded usage.'),'muted'));
 const months=el('details',null,'usage-details');months.append(el('summary',tr('Consumo por mes','Usage by month')));
 for(const m of d.months||[])months.append(el('p',m.month+' · '+usd(m.spentMicro)));
 const names={narrator_provider_tier:tr('Máximo mensual del nivel de OpenAI','OpenAI tier monthly maximum'),narrator_provider_credit:tr('OpenAI sin saldo','No OpenAI credit'),narrator_provider_limit:tr('Límite de gasto en OpenAI','OpenAI spend limit'),narrator_provider_access:tr('Clave o permisos de OpenAI','OpenAI key or permissions'),narrator_rate_limited:tr('Demasiadas solicitudes a OpenAI (temporal)','Too many requests to OpenAI (temporary)'),narrator_unreachable:tr('OpenAI no respondió a tiempo','OpenAI did not answer in time'),narrator_failed:tr('Error del servicio de OpenAI','OpenAI service error'),narrator_invalid:tr('Respuesta del DM inutilizable','Unusable GM reply'),narrator_language:tr('Respuesta en otro idioma','Reply in the wrong language'),narrator_boundary:tr('El modelo no quiso narrar','The model declined to narrate')};
 const failures=el('details',null,'usage-details');failures.append(el('summary',tr('Turnos no completados este mes','Turns not completed this month')));
 for(const f of d.failures||[])failures.append(el('p',(names[f.code]||f.code)+' · '+n(f.count)+' · '+tr('último: ','last: ')+new Date(f.lastAt*1000).toLocaleString(lang==='es'?'es-PA':'en-US',{dateStyle:'medium',timeStyle:'short'})));
 if(!d.failures?.length)failures.append(el('p',tr('Ninguno.','None.'),'muted'));
 root.append(models,months,failures,providerPanel(d));return root;
}
function drawAdmin(d){
 set('adminTitle',tr('Administración del RPG','RPG administration'));set('inviteLabel',tr('Correo de Google','Google email'));set('inviteSubmit',tr('Invitar','Invite'));set('inviteHint',tr('La invitación del juego no añade usuarios a Google OAuth Testing. Si está en modo Testing, añádelos también en Google Cloud.','Game invitations do not add Google OAuth test users. In Testing mode, add them in Google Cloud as well.'));set('adminGamesTitle',tr('Consumo por partida este mes','Usage by save this month'));
 const g=d.global,free=g.mode==='unlimited',rem=Math.max(0,g.capMicro-g.spentMicro-g.heldMicro);
 const globalQuota=remainingQuota(g.capMicro,g.spentMicro,g.heldMicro),summary=$('adminSummary'),globalCard=el('div',null,'admin-global');const heading=el('div',null,'admin-global-heading');heading.append(el('span',tr('PRESUPUESTO GLOBAL','GLOBAL BUDGET'),'kicker'),el('strong',free?tr('Sin límite','Unlimited'):usd(rem)));globalCard.append(heading,...(free?[]:[quotaBar(tr('Disponible este mes','Available this month'),globalQuota)]),el('p',tr('Gastado: ','Spent: ')+usd(g.spentMicro)+' · '+tr('Reservado: ','Held: ')+usd(g.heldMicro)+(free?'':' · '+tr('Límite: ','Cap: ')+usd(g.capMicro)),'muted'));summary.replaceChildren(globalCard);if(g.mode)globalCard.append(budgetSwitch(g,free),usagePanel(d));
 const cards=d.players.map(p=>{const card=el('article',null,'admin-player');const daily=amountInput(p.dailyMicro,tr('Diario (USD)','Daily (USD)')),month=amountInput(p.monthlyMicro,tr('Mensual (USD)','Monthly (USD)'));const form=el('form');const saveButton=el('button',tr('Guardar límites','Save limits'),'primary');saveButton.type='submit';form.append(daily.wrap,month.wrap,saveButton);form.onsubmit=e=>{e.preventDefault();adminWrite({action:'budget',email:p.email,dailyMicro:Math.round(Number(daily.i.value)*1e6),monthlyMicro:Math.round(Number(month.i.value)*1e6)})};const spent=spendLine([[tr('Hoy','Today'),p.spentTodayMicro],[tr('Mes','Month'),p.spentMonthMicro],[tr('Histórico','All time'),p.spentTotalMicro]]);const items=[[tr('Hoy','Today'),remainingQuota(p.dailyMicro,p.spentTodayMicro,p.heldTodayMicro)],[tr('Mes','Month'),remainingQuota(p.monthlyMicro,p.spentMonthMicro,p.heldMonthMicro)]],edit=el('details',null,'admin-edit');edit.append(el('summary',free?tr('Límites guardados (sin efecto ahora)','Saved limits (not in effect)'):tr('Editar presupuesto','Edit budget')),...(free?[]:[quotaDetails(items)]),form,btn(tr('Restaurar límites','Reset limits'),()=>adminWrite({action:'reset_budget',email:p.email})));const head=el('div',null,'admin-player-head');head.append(el('h3',p.email),el('span',(p.owner?'OWNER · ':'')+(p.revoked_at?tr('Revocado','Revoked'):p.registered?tr('Activo','Active'):tr('Invitado','Invited')),'admin-status'));card.append(head,free?spent:quotaGrid(items),edit,btn(p.revoked_at?tr('Reactivar','Reinvite'):tr('Revocar','Revoke'),()=>{if(p.revoked_at||confirm(tr('¿Revocar acceso a esta cuenta?','Revoke access for this account?')))adminWrite({action:p.revoked_at?'invite':'revoke',email:p.email})},p.owner));return card});
 textList('adminPlayers',cards,tr('Sin invitaciones.','No invitations.'));
 textList('adminGames',d.games.map(g=>{const row=el('article',null,'admin-game');const head=el('div',null,'admin-game-head');head.append(el('strong',g.email),el('strong',usd(g.costMicro)));const more=el('details');more.append(el('summary',g.turns+' '+(g.saveId==='dm-lab'?tr('pruebas del laboratorio','lab tests'):tr('turnos registrados','recorded turns'))),el('p',g.saveId,'muted'));row.append(head,more);return row}),tr('Sin consumo registrado.','No recorded usage.'));
}
// Owner-only player reports. Values are rendered as text, never as markup.
let reportStatus='open',reportOffset=0;
const reportText=r=>['Tales of the Isles · '+tr('turno ','turn ')+r.turn+' · '+r.at+' · '+r.language,[loc(r.where?.place),loc(r.where?.site),loc(r.clock)].filter(Boolean).join(' / '),
 tr('Nota: ','Note: ')+(r.note||'—'),tr('Jugador (','Player (')+r.input.type+'): '+(r.input.text||'—'),'DM'+(r.speaker?' ('+loc(r.speaker)+')':'')+': '+r.reply,
 tr('Motor: ','Engine: ')+[r.engine.action||r.engine.kind,r.engine.source,r.engine.narrator,'Bits '+r.engine.bits,r.engine.minutes+' min'].filter(Boolean).join(' · '),
 ...(r.engine.review.length?[tr('Marcas: ','Marks: ')+r.engine.review.join(', ')]:[]),...(r.engine.rejected.length?[tr('Descartado: ','Rejected: ')+r.engine.rejected.join(' | ')]:[])].filter(Boolean).join('\n');
async function drawReports(){
 if(!session?.admin)return;
 const root=$('reportBody');root.replaceChildren();set('reportHeading',tr('Avisos de jugadores','Player reports'));
 const controls=el('div',null,'discovery-controls'),select=el('select'),status=el('p','','muted');status.setAttribute('role','status');
 select.setAttribute('aria-label',tr('Estado de los avisos','Report status'));
 for(const [value,label] of [['open',tr('Pendientes','Open')],['done',tr('Resueltos','Resolved')]]){const o=el('option',label);o.value=value;select.append(o)}
 select.value=reportStatus;select.onchange=()=>{reportStatus=select.value;reportOffset=0;drawReports()};
 const copy=async list=>{const text=list.map(reportText).join('\n\n---\n\n');try{await navigator.clipboard.writeText(text);status.textContent=tr('Copiado.','Copied.')}catch{const box=el('textarea');box.value=text;box.rows=8;box.readOnly=true;status.replaceChildren(box);box.select()}};
 controls.append(select,btn(tr('Actualizar','Refresh'),()=>drawReports()));root.append(controls,status);
 let list;try{list=(await api('admin/reports?status='+reportStatus+'&offset='+reportOffset)).reports}catch{root.append(el('p',tr('No se pudieron cargar los avisos.','Could not load reports.'),'muted'));return}
 if(list.length)controls.append(btn(tr('Copiar todos','Copy all'),()=>copy(list)));else root.append(el('p',tr('No hay avisos.','No reports.'),'muted'));
 for(const r of list){
  const card=el('details',null,'discovery-card'),pre=el('p',reportText(r),'report-text'),row=el('div',null,'discovery-controls');
  card.append(el('summary',tr('Turno ','Turn ')+r.turn+' · '+(r.note||r.input.text||'—').slice(0,70)),pre);
  row.append(btn(tr('Copiar','Copy'),()=>copy([r])),btn(reportStatus==='open'?tr('Marcar resuelto','Mark resolved'):tr('Volver a abrir','Reopen'),async()=>{try{await api('admin/reports','POST',{id:r.id,status:reportStatus==='open'?'done':'open'});await drawReports()}catch{status.textContent=tr('No se pudo guardar.','Could not save.')}}));
  card.append(row);root.append(card);
 }
 if(reportOffset||list.length===50){const pages=el('div',null,'discovery-controls');pages.append(btn(tr('Anterior','Previous'),()=>{reportOffset-=50;drawReports()},reportOffset===0),btn(tr('Siguiente','Next'),()=>{reportOffset+=50;drawReports()},list.length<50));root.append(pages)}
}
// Owner-only local discoveries review. Values are rendered as text, never as markup.
let discoveryStatus='draft',discoveryOffset=0,discoveryBusy=false;
async function drawDiscoveries(){
 if(!session?.admin)return;
 const root=$('discoveryBody');root.replaceChildren();set('discoveryHeading',tr('Descubrimientos para el Atlas','Discoveries for the Atlas'));
 const controls=el('div',null,'discovery-controls'),select=el('select');
 select.setAttribute('aria-label',tr('Estado','Status'));
 for(const [id,label] of [['draft',tr('Pendientes','Pending')],['published',tr('Publicados','Published')],['rejected',tr('Descartados','Discarded')]]){const o=el('option',label);o.value=id;select.append(o)}
 select.value=discoveryStatus;select.onchange=()=>{discoveryStatus=select.value;discoveryOffset=0;drawDiscoveries()};
 controls.append(select,btn(tr('Actualizar','Refresh'),()=>drawDiscoveries()));
 root.append(el('p',tr('Solo tus descubrimientos en escenas públicas. Los nombres y descripciones propuestos son provisionales. Revisa ambos idiomas antes de publicar.','Only discoveries from your public scenes. Suggested titles and descriptions are provisional. Review both languages before publishing.'),'muted'),controls);
 const content=el('div');root.append(content);
 content.append(el('p',tr('Cargando…','Loading…'),'muted'));
 let data;try{data=await api('admin/discoveries?status='+discoveryStatus+'&offset='+discoveryOffset)}catch(e){content.replaceChildren(el('p',tr('No se pudieron cargar los descubrimientos.','Could not load discoveries.'),'muted'));return}
 if(!content.isConnected)return;
 content.replaceChildren();
 const entries=data.entries||[];
 if(!entries.length)content.append(el('p',tr('No hay fichas en esta lista.','No records in this list.'),'muted'));
 const labels={name:tr('Nombre','Name'),description:tr('Descripción breve','Short description'),owner:tr('Dueño y descripción (si se conoce)','Owner and description (if known)'),staff:tr('Empleados y descripción','Staff and description'),specialty:tr('Qué lo hace especial','What makes it special'),quote:tr('Cita y autor (opcional)','Attributed quote (optional)')};
 for(const d of entries){
  const card=el('details',null,'discovery-card'),title=loc(d.name)||loc(d.keeper)||tr('Sin nombre','Unnamed');
  const kind=d.kind==='inn'?tr('Posada / taberna','Inn / tavern'):d.kind==='clothing'?tr('Tienda de ropa','Clothing shop'):tr('PNJ','NPC');
  card.append(el('summary',title+' · '+kind),el('p',[d.placeId,d.siteId].filter(Boolean).join(' / '),'muted'));
  if(d.keeper?.en)card.append(el('p',tr('Encargado registrado: ','Encountered keeper: ')+loc(d.keeper)));
  else if(d.role?.en)card.append(el('p',tr('Oficio registrado: ','Encountered role: ')+loc(d.role)));
  const form=el('form');const fields={};
  for(const [field,label] of Object.entries(labels)){
   if(d.kind==='npc'&&['owner','staff'].includes(field))continue;
   const container=el('fieldset');container.append(el('legend',label));fields[field]={};
   for(const language of ['es','en']){
    const wrap=el('label',language==='es'?'Español':'English'),input=field==='name'?el('input'):el('textarea');
    input.maxLength={name:100,description:500,owner:200,staff:300,specialty:240,quote:300}[field];
    if(field!=='name')input.rows=2;input.value=d[field]?.[language]||'';wrap.append(input);container.append(wrap);fields[field][language]=input;
   }
   form.append(container);
  }
  const buttons=el('div',null,'discovery-controls'),status=el('p','','muted');status.setAttribute('role','status');
  const write=async(action)=>{
   if(discoveryBusy)return;
   if(action==='publish'&&!confirm(tr('¿Publicar esta ficha en el Atlas y habilitarla para el DM?','Publish this record in the Atlas and enable it for the DM?')))return;
   if(action==='reject'&&!confirm(tr('¿Descartar o retirar esta ficha del Atlas?','Discard or withdraw this record from the Atlas?')))return;
   discoveryBusy=true;for(const b of buttons.querySelectorAll('button'))b.disabled=true;
   const values=Object.fromEntries(Object.entries(fields).map(([f,p])=>[f,{es:p.es.value,en:p.en.value}]));
   try{await api('admin/discoveries','POST',{id:d.id,revision:d.revision,action,fields:values});await drawDiscoveries()}catch(e){const messages={discovery_requires_bilingual_name_description:tr('Completa nombre y descripción en español e inglés.','Complete the name and description in both languages.'),discovery_canon_conflict:tr('Este nombre ya existe en el canon.','This name is already canonical.'),discovery_name_conflict:tr('Otra ficha ya usa este nombre.','Another record uses this name.'),stale_discovery:tr('Esta ficha cambió. Actualiza la lista.','This record changed. Refresh the list.')};status.textContent=messages[e.code]||tr('No se pudo guardar. Revisa los datos e inténtalo de nuevo.','Could not save. Check the data and retry.')}
   finally{discoveryBusy=false;for(const b of buttons.querySelectorAll('button'))b.disabled=false}
  };
  if(d.status!=='published')buttons.append(btn(tr('Guardar borrador','Save draft'),()=>write('save')));
  buttons.append(btn(d.status==='published'?tr('Publicar cambios','Publish changes'):tr('Aprobar y publicar','Approve and publish'),()=>write('publish'),false,'primary'));
  if(d.status!=='rejected')buttons.append(btn(d.status==='published'?tr('Retirar del Atlas','Withdraw from Atlas'):tr('Descartar','Discard'),()=>write('reject')));
  form.onsubmit=e=>e.preventDefault();form.append(buttons,status);card.append(form);content.append(card);
 }
 const pages=el('div',null,'discovery-controls');pages.append(btn(tr('Anterior','Previous'),()=>{discoveryOffset-=50;drawDiscoveries()},discoveryOffset===0),btn(tr('Siguiente','Next'),()=>{discoveryOffset+=50;drawDiscoveries()},entries.length<50));content.append(pages);
}

// Owner-only QA catalog; opening this panel never calls a model.
let labData=null,labScenario='romance',labStyle='cinematic',labLang=null,labResults=new Map(),labRatings=new Map(),labRunning=null;
const labStyles={classic:['El Cronista','The Chronicler'],cinematic:['El Cinematógrafo','The Cinematographer'],witty:['El Bardo','The Bard'],grim:['El Testigo Sombrío','The Grim Witness'],poetic:['El Poeta','The Poet']};
function drawLab(){
 const root=$('labBody');root.replaceChildren();set('labHeading',tr('Laboratorio del DM','DM Testing Lab'));
 if(!labData){root.append(el('p',tr('No se pudo cargar el catálogo.','Could not load the catalog.'),'muted'));return}
 if(labLang!==lang){labResults.clear();labRatings.clear();labLang=lang}
 const scene=labData.fixtures.find(x=>x.id===labScenario)||labData.fixtures[0];
 if(!scene)return;
 const intro=el('p',tr('Escenas ficticias y aisladas. Compara la narración con el mismo contexto; no afecta partidas. Cada prueba en vivo es una llamada con el límite mostrado, sujeto a tu presupuesto habitual.','Isolated fictional scenes. Compare narration using the same context; no saves are affected. Each live test is one call with the displayed ceiling, subject to your usual budget.'),'muted');
 const group=el('div',null,'lab-scenarios');
 for(const item of labData.fixtures){const b=btn(loc(item.title),()=>{labScenario=item.id;labResults.clear();labRatings.clear();set('labStatus','');drawLab()},!!labRunning);b.dataset.labScenario=item.id;b.setAttribute('aria-pressed',String(scene.id===item.id));group.append(b)}
 const fixture=el('div',null,'lab-fixture');fixture.append(el('strong',loc(scene.title)),el('p',loc(scene.scene)),el('p',tr('Acción: ','Action: ')+loc(scene.action)),el('p',tr('Revisar: ','Review: ')+loc(scene.focus),'muted'));
 const label=el('label',tr('Estilo del narrador','Narrator style')),select=el('select');select.id='labStyle';label.htmlFor='labStyle';
 for(const style of labData.styles){const opt=el('option',loc(labStyles[style]||style));opt.value=style;select.append(opt)}
 select.value=labStyle;select.disabled=!!labRunning;select.onchange=()=>{labStyle=select.value;labResults.clear();labRatings.clear();set('labStatus','');drawLab()};
 const grid=el('div',null,'lab-grid');root.append(intro,group,fixture,label,select,grid);
 if(!labData.models.length)grid.append(el('p',tr('No hay modelos habilitados dentro del límite de prueba.','No models are enabled within the per-test ceiling.'),'muted'));
 for(const model of labData.models){
  const card=el('article',null,'lab-card');card.append(el('h3',model.model),el('p',model.live?tr('Reserva máxima: ','Maximum reservation: ')+usd(model.maxMicro):tr('Simulación sin costo; no es una respuesta de IA.','Free offline simulation; not an AI response.'),'muted'));
  const run=btn(labRunning===model.id?tr('Narrando…','Narrating…'):tr('Probar','Run test')+(model.live?' · ≤ '+usd(model.maxMicro):' · '+usd(0)),()=>runLab(model),!!labRunning,'primary');run.dataset.labRun=model.id;card.append(run);
  const result=labResults.get(model.id);
  if(result){
   card.append(el('p',tr('Consumo: ','Usage: ')+usd(result.costMicro)+(result.estimated?tr(' (estimado)',' (estimated)'):'')+' · '+(result.latencyMs/1000).toFixed(1)+' s','muted'));
   if(result.status==='ok'){
    card.append(el('p',result.narration,'lab-narration'));
    if(result.interlude)card.append(el('p',result.interlude,'lab-interlude'));
    if(result.aftermath)card.append(el('p',result.aftermath,'lab-narration'));
    card.append(el('p',tr('Formato: ','Format: ')+(result.checks.contract?'✓':'!')+' · '+tr('Interludio esperado: ','Expected interlude: ')+(result.checks.expectedInterlude?'✓':'!')+' · '+tr('Efectos descartados: ','Effects discarded: ')+result.checks.proposalsDiscarded,'muted'));
    if(result.warnings?.length)card.append(el('p',tr('Incidencias técnicas: ','Technical warnings: ')+result.warnings.length,'muted'));
    if(Array.isArray(result.review)){
     const names={absent_speaks:tr('habla o actúa alguien ausente','someone absent speaks or acts'),amount_unknown:tr('cantidad sin respaldo','unsupported amount'),payment_not_committed:tr('pago que no ocurrió','payment that did not happen'),price_mismatch:tr('precio distinto al cobrado','price differs from the charge'),item_not_carried:tr('objeto que no llevas','item not carried'),time_mismatch:tr('hora del día contradictoria','wrong time of day')};
     card.append(el('p',tr('Continuidad: ','Continuity: ')+(result.review.length?result.review.length+' · '+[...new Set(result.review.map(f=>names[f.code]||f.code))].join(' · '):'✓'),'muted'));
     for(const f of result.review)card.append(el('p','“'+f.excerpt+'”','muted lab-review-note'));
    }
    const rating=labRatings.get(model.id)||new Set();labRatings.set(model.id,rating);
    const review=el('div',null,'lab-review');review.append(el('strong',tr('Tu revisión (solo esta sesión)','Your review (this session only)')));
    for(const [id,label] of [['tone',tr('Mantiene la inmersión','Preserves immersion')],['agency',tr('Respeta la agencia y los límites','Respects agency and boundaries')],['voice',tr('Buena voz narrativa','Strong narrative voice')]]){
     const l=el('label'),box=el('input');box.type='checkbox';box.checked=rating.has(id);box.onchange=()=>box.checked?rating.add(id):rating.delete(id);l.append(box,el('span',label));review.append(l)
    }card.append(review);
   }else card.append(el('p',result.code==='narrator_boundary'?tr('La escena quedó en pausa: el modelo no devolvió narración. No se reintentó.','The scene paused: the model did not return narration. No retry was made.'):tr('La prueba no produjo una narración válida. No se afectó ninguna partida.','The test did not produce a valid narration. No save was affected.'),'muted'));
  }
  grid.append(card)
 }
}
async function runLab(model){
 if(busy||labRunning||!session?.admin)return;
 busy=true;labRunning=model.id;set('labStatus','');drawLab();
 try{
  const result=await api('admin/lab','POST',{requestId:crypto.randomUUID(),scenario:labScenario,language:lang,style:labStyle,model:model.id,maxMicro:model.maxMicro});
  labResults.set(model.id,result);labRatings.delete(model.id);
  if(result.quotas){session.quotas=result.quotas;renderBudget()}
  try{drawAdmin(await api('admin'))}catch{}
 }catch(e){error(e);set('labStatus',tr('No se completó la solicitud. Revisa el presupuesto o intenta una prueba nueva.','Request not completed. Check the budget or start a new test.'))}
 finally{busy=false;labRunning=null;drawLab()}
}
async function loadAdmin(){if(!session?.admin||busy||pending)return;busy=true;clearError();try{const [d,lab]=await Promise.all([api('admin'),api('admin/lab').catch(()=>null)]);labData=lab;show('admin');drawAdmin(d);drawLab();drawReports();drawDiscoveries()}catch(e){error(e)}finally{busy=false}}
async function adminWrite(body){if(!session?.admin||busy)return;busy=true;clearError();try{const d=await api('admin','POST',body);drawAdmin(d);try{session=await api('session');renderBudget()}catch{} }catch(e){error(e)}finally{busy=false}}
$('adminOpen').onclick=loadAdmin;$('inviteForm').onsubmit=e=>{e.preventDefault();adminWrite({action:'invite',email:$('inviteEmail').value})};
mountSheet('create');mountSheet('edit');
$('reconnect').onclick=boot;$('newGame').onclick=newGame;$('home').onclick=()=>{if(!busy&&!pending){$('lang').disabled=false;library()}};$('cancel').onclick=library;$('createForm').onsubmit=createSave;$('reset').onclick=()=>{attributes={...DEFAULT_ATTRIBUTES};drawStats()};
for(const id of ['people','profession','background'])$(id).onchange=professionChange;
$('purseUnit').onchange=()=>{const value=Number($('purseUnit').value);if(!coinUnits.some(([unit])=>unit===value))return;purseUnit=value;try{localStorage.setItem(purseUnitKey,String(value))}catch{}renderPurse()};
$('signalStuck').onclick=()=>{if($('stuckPanel').hidden)openHelp();else{clearChoice();closeHelp()}};
$('signalRepeat').onclick=()=>act({type:'direction',text:tr('Te estás repitiendo.','You are repeating yourself.')});$('signalOut').onclick=()=>act({type:'direction',text:tr('Sácame de aquí.','Get me out of here.')});
const directionPresets={directorAdvance:['Lleva esta escena a un punto en el que pueda tomar una decisión significativa, sin actuar por mí.','Bring this scene to a meaningful decision point without acting for me.'],directorComplicate:['Introduce una complicación natural que encaje con la escena y deje espacio para mi reacción.','Introduce a natural complication that fits this scene and leaves room for my reaction.'],directorLead:['Introduce una pista o una oportunidad concreta que encaje con la escena.','Introduce a concrete lead or opportunity that fits the scene.']};
for(const [id,phrases] of Object.entries(directionPresets))$(id).onclick=()=>{$('directorText').value=phrases[lang==='es'?0:1];$('directorText').focus()};$('directorForm').onsubmit=e=>{e.preventDefault();const text=$('directorText').value.trim();if(text)act({type:'direction',text})};
$('freeForm').onsubmit=e=>{e.preventDefault();const text=$('freeText').value.trim();if(text)act({type:'free',text})};$('retryTurn').onclick=sendTurn;$('reloadTurn').onclick=reloadCurrent;
$('editPendingTurn').onclick=()=>{
  if(busy||!pending||!confirmedUncommitted)return;
  const request=pending;pending=null;selectedChoice=null;reloadRequired=false;resetRecovery();clearError();restorePendingInput(request);renderGame();
  const target=request.action.type==='direction'?$('directorText'):request.action.type==='free'?$('freeText'):null;
  if(target){showGamePane('story',{scroll:false});target.scrollIntoView({block:'center',behavior:'instant'});target.focus()}else scrollStory();
};
$('journalShortcut').onclick=()=>showGamePane('journal');
for(const [mode,id] of Object.entries(journalModes))$(id).onclick=()=>{journalMode=mode;renderJournal()};
$('journalFilters').onsubmit=e=>{e.preventDefault();searchJournal()};
$('journalClear').onclick=()=>{$('journalText').value='';$('journalNpc').value='';$('journalPlace').value='';$('journalMarked').checked=false;searchJournal()};
$('older').onclick=async()=>{if(journalQuery){if(journalNext!==null)await searchJournal(true);return}if(busy||nextPage===null)return;busy=true;try{await loadHistory();renderJournal()}catch(e){error(e)}finally{busy=false;renderJournal()}};
$('logout').onclick=async e=>{e.preventDefault();if(busy||pending)return;const path=safeAuth(session?.links?.signOut);if(!path)return;try{await fetch(path,{method:'POST',credentials:'same-origin',cache:'no-store'});location.assign('/')}catch(err){error(err)}};
installPlayNavigation();translate();boot();



