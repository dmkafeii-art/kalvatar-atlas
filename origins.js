/* Kalvatar Origins — shared, deterministic life-path creator. Public data only. */
(() => {
'use strict';
const pair=(en,es)=>({en,es});
const opt=(id,en,es,de,ds,skills=[],attrs=[],extra={})=>({id,label:pair(en,es),description:pair(de,ds),skills,attrs,...extra});
const skillNames={awareness:pair('Awareness','Percepción'),investigation:pair('Investigation','Investigación'),persuasion:pair('Persuasion','Persuasión'),survival:pair('Survival','Supervivencia'),athletics:pair('Athletics','Atletismo'),navigation:pair('Navigation','Navegación'),lore:pair('Lore','Erudición'),trade:pair('Trade','Comercio'),stealth:pair('Stealth','Sigilo'),deception:pair('Deception','Engaño'),medicine:pair('Medicine','Medicina'),insight:pair('Insight','Intuición'),craft:pair('Craft','Artesanía')};
const skillAttr={awareness:'insight',investigation:'intellect',persuasion:'presence',survival:'insight',athletics:'might',navigation:'intellect',lore:'intellect',trade:'presence',stealth:'finesse',deception:'presence',medicine:'intellect',insight:'insight',craft:'finesse'};
const attrNames={might:pair('Might','Fuerza'),finesse:pair('Finesse','Destreza'),endurance:pair('Endurance','Resistencia'),intellect:pair('Intellect','Intelecto'),insight:pair('Insight','Intuición'),presence:pair('Presence','Presencia')};
const families=[
 opt('farm','Farmers','Agricultores','The seasons and the harvest set the rhythm of home.','Las estaciones y la cosecha marcaban el ritmo del hogar.',['survival','athletics'],['endurance']),
 opt('trade','Merchants','Mercaderes','Goods, bargains and distant markets shaped everyday life.','Las mercancías, los tratos y los mercados lejanos formaban parte del día a día.',['trade','persuasion']),
 opt('sea','Sailors or fishers','Marineros o pescadores','The household lived by tides, nets and voyages.','El hogar vivía de las mareas, las redes y las travesías.',['navigation','survival'],['endurance']),
 opt('craft','Artisans','Artesanos','The workshop rang with tools and the patience of skilled hands.','El taller resonaba con herramientas y la paciencia de manos expertas.',['craft','investigation']),
 opt('guard','Soldiers or guards','Soldados o guardias','Duty, watch bells and military discipline shaped the household.','El deber, las campanas de guardia y la disciplina marcaban el hogar.',['athletics','awareness']),
 opt('faith','People of faith','Gente de fe','Service, ritual and the care of others filled their days.','El servicio, los rituales y el cuidado de otros llenaban sus días.',['lore','medicine']),
 opt('noble','Nobility','Nobleza','A household of standing, obligations and expectations.','Una casa de posición social, obligaciones y expectativas.',['persuasion','insight']),
 opt('scholar','Scholars or scribes','Eruditos o escribientes','Books, careful records and curiosity were their livelihood.','Los libros, los registros cuidadosos y la curiosidad eran su sustento.',['lore','investigation']),
 opt('labor','Laborers','Trabajadores','Honest work carried the family from one day to the next.','El trabajo diario sostenía a la familia.',['athletics','craft'],['endurance']),
 opt('unknown','Unknown or unconventional','Desconocido o poco convencional','The lives of your family are a mystery, or you had no conventional family.','La vida de tu familia es un misterio, o no tuviste una familia convencional.')
];
const guardians=[
 opt('parents','Your parents','Tus padres','They taught you the small rituals of belonging.','Te enseñaron los pequeños rituales de pertenecer a un hogar.',['insight']),
 opt('kin','Relatives or clan','Familiares o clan','Extended kin shared the burdens and joys of raising you.','La familia extendida compartió las cargas y alegrías de tu crianza.',['survival','insight']),
 opt('orphanage','An orphanage','Un orfanato','You learned to share scarce comforts and form ties of your own.','Aprendiste a compartir las pocas comodidades y crear tus propios vínculos.',['insight','awareness'],['endurance']),
 opt('caretaker','A guardian or adoptive family','Un tutor o familia adoptiva','Someone chose to make room for you in their life.','Alguien decidió abrirte un espacio en su vida.',['insight']),
 opt('community','A community or order','Una comunidad u orden','Many hands guided your upbringing, each with different lessons.','Muchas manos guiaron tu crianza, cada una con lecciones distintas.',['lore','persuasion']),
 opt('alone','Mostly yourself','Principalmente por tu cuenta','Independence came early, along with its costs.','La independencia llegó pronto, junto con su precio.',['survival','awareness'],['endurance'])
];
const childhood=[
 opt('streets','City streets','Las calles de una ciudad','Alleys, markets and crowds taught you to read a city.','Los callejones, los mercados y las multitudes te enseñaron a leer una ciudad.',['stealth','awareness']),
 opt('fields','Fields and forests','Campos y bosques','You learned paths, weather and the demands of hard work.','Aprendiste los senderos, el clima y las exigencias del trabajo físico.',['survival','athletics'],['endurance']),
 opt('docks','Docks and ships','Muelles y barcos','Your world smelled of brine, ropes and tar.','Tu mundo olía a salitre, cabos y brea.',['navigation','athletics']),
 opt('barracks','Barracks and watch posts','Cuarteles y puestos de guardia','You grew used to drills and attentive observation.','Te acostumbraste a los ejercicios y a observar con atención.',['athletics','awareness']),
 opt('page','As a page or attendant','Como paje o asistente','You learned manners, patience and what people leave unsaid.','Aprendiste modales, paciencia y lo que la gente deja sin decir.',['persuasion','insight']),
 opt('temple','As a temple helper','Como ayudante de templo','Daily service brought prayer, learning and care for strangers.','El servicio diario trajo oración, aprendizaje y cuidado de desconocidos.',['medicine','lore']),
 opt('workshop','In a workshop','En un taller','A place where broken things could be made useful again.','Un lugar donde lo roto podía volver a ser útil.',['craft','investigation']),
 opt('books','Among books and lessons','Entre libros y lecciones','Questions were welcome and finding the answers took patience.','Las preguntas eran bienvenidas y hallar las respuestas exigía paciencia.',['lore','investigation']),
 opt('wander','On the road','En los caminos','Temporary homes and new horizons taught you to adapt.','Los hogares pasajeros y los horizontes nuevos te enseñaron a adaptarte.',['survival','navigation'],['endurance'])
];
const talents=[
 opt('strong','Strength and stamina','Fuerza y aguante','You could carry burdens and keep going when others tired.','Podías cargar peso y seguir cuando otros se cansaban.',['athletics'],['might','endurance']),
 opt('quick','Quick hands','Manos hábiles','Small objects and delicate tasks came naturally.','Los objetos pequeños y las tareas delicadas se te daban bien.',['craft','stealth'],['finesse']),
 opt('curious','Curiosity','Curiosidad','You noticed patterns and kept asking why.','Advertías patrones y seguías preguntando por qué.',['investigation','lore'],['intellect']),
 opt('observant','A keen eye','Una mirada atenta','You noticed the tracks, faces and details others missed.','Notabas huellas, rostros y detalles que otros pasaban por alto.',['awareness','insight']),
 opt('charming','A way with words','Facilidad de palabra','You knew how to listen, tell stories and win people over.','Sabías escuchar, contar historias y ganarte a la gente.',['persuasion','insight'],['presence']),
 opt('resourceful','Resourcefulness','Ingenio','When things went wrong you found another way.','Cuando algo salía mal, encontrabas otro camino.',['survival','deception'],['finesse']),
 opt('gentle','Care for others','Cuidado de otros','You learned to soothe hurts and recognize distress.','Aprendiste a aliviar heridas y reconocer la angustia.',['medicine','insight'])
];
const mentors=[
 opt('hunter','A Hunter or tracker','Un Hunter o rastreador','Tracking, preparedness and respect for danger.','Rastreo, preparación y respeto por el peligro.',['awareness','survival']),
 opt('sailor','A sailor or navigator','Un marinero o navegante','Reading winds, charts and the rhythm of a vessel.','Leer los vientos, las cartas y el ritmo de un navío.',['navigation','athletics']),
 opt('guard','A veteran or guard','Un veterano o guardia','Discipline, vigilance and the foundations of defense.','Disciplina, vigilancia y fundamentos de defensa.',['athletics','awareness'],['endurance']),
 opt('scholar','A teacher or scholar','Un maestro o erudito','Study, inquiry and the value of doubt.','Estudio, investigación y el valor de la duda.',['investigation','lore']),
 opt('merchant','A trader or broker','Un comerciante o corredor','Reading deals, people and the value of goods.','Leer tratos, personas y el valor de los bienes.',['trade','persuasion']),
 opt('healer','A healer or temple elder','Un sanador o mayor de templo','Care, remedies and the patience to listen.','Cuidados, remedios y la paciencia de escuchar.',['medicine','insight']),
 opt('artisan','A master artisan','Un maestro artesano','Precision, repair and the pride of making useful things.','Precisión, reparación y el orgullo de crear cosas útiles.',['craft','investigation']),
 opt('rogue','A streetwise mentor','Un mentor de la calle','Discretion and knowing when to walk away.','Discreción y saber cuándo marcharse.',['stealth','deception']),
 opt('self','Self-taught','Aprendizaje autodidacta','Mistakes and small victories became your teachers.','Los errores y las pequeñas victorias fueron tus maestros.',['survival','investigation'])
];
const events=[
 opt('rescue','You helped someone in danger','Ayudaste a alguien en peligro','A moment when courage and care mattered.','Un momento en que importaron el valor y el cuidado.',['medicine','athletics']),
 opt('loss','You lost something dear','Perdiste algo querido','Loss changed what you held important.','Una pérdida cambió aquello que considerabas importante.',['insight'],['endurance']),
 opt('journey','Your first great journey','Tu primer gran viaje','Beyond familiar shores, the world became wider than you imagined.','Más allá de las costas conocidas, el mundo resultó más amplio de lo que imaginabas.',['navigation','survival']),
 opt('discovery','A remarkable discovery','Un descubrimiento notable','A mystery awakened a hunger to understand.','Un misterio despertó el deseo de comprender.',['investigation','lore']),
 opt('injustice','You witnessed injustice','Presenciaste una injusticia','You learned that law and justice need not be the same.','Aprendiste que la ley y la justicia no siempre coinciden.',['insight','persuasion']),
 opt('mistake','A costly mistake','Un error costoso','A failure taught you caution and the value of second chances.','Un fracaso te enseñó cautela y el valor de las segundas oportunidades.',['awareness','investigation']),
 opt('trade','Your first success','Tu primer éxito','A modest achievement proved that you could shape your own future.','Un logro modesto te demostró que podías construir tu propio futuro.',['trade','persuasion']),
 opt('ordinary','A quiet turning point','Un cambio silencioso','No disaster was needed; the wish for change was enough.','No hizo falta una desgracia: bastó el deseo de cambio.')
];
const professions=[
 opt('hunter','Hunter aspirant','Aspirante a Hunter','You are learning to survive the wilds and earn your place.','Aprendes a sobrevivir en tierras salvajes y ganarte tu lugar.',['awareness','survival']),
 opt('sailor','Sailor','Marinero','You work with crews, cargo and the sea.','Trabajas con tripulaciones, carga y el mar.',['athletics','navigation']),
 opt('scholar','Scholar apprentice','Aprendiz erudito','You seek knowledge and learn the ways of research.','Buscas conocimiento y aprendes el oficio de investigar.',['investigation','lore']),
 opt('merchant','Merchant','Mercader','You make your way through bargaining and honest or difficult trade.','Te abres camino mediante los tratos y el comercio.',['persuasion','trade']),
 opt('smuggler','Smuggler','Contrabandista','You know hidden routes and the art of avoiding notice.','Conoces rutas ocultas y el arte de pasar inadvertido.',['stealth','deception']),
 opt('guard','Guard','Guardia','You earn a living through vigilance and physical readiness.','Te ganas la vida mediante la vigilancia y la preparación física.',['athletics','awareness']),
 opt('healer','Apprentice healer','Sanador aprendiz','You study wounds, remedies and people.','Estudias heridas, remedios y personas.',['medicine','insight']),
 opt('artisan','Artisan','Artesano','You make and repair what others need.','Fabricas y reparas lo que otros necesitan.',['craft','investigation']),
 opt('clerk','Clerk','Escribiente','You work with records, letters and careful details.','Trabajas con registros, cartas y detalles minuciosos.',['lore','investigation']),
 opt('custom','Another calling','Otra vocación','Define your own occupation.','Define tu propia ocupación.')
];
const ambitions=[
 opt('home','A secure home','Un hogar seguro','Build a life without fear of the next hungry day.','Construir una vida sin temor al próximo día de hambre.'),
 opt('wealth','Fortune and independence','Fortuna e independencia','Earn enough to live on your own terms.','Ganar lo suficiente para vivir bajo tus propias condiciones.'),
 opt('explore','Uncharted horizons','Horizontes desconocidos','Explore distant islands and discover what lies beyond.','Explorar islas lejanas y descubrir lo que aguarda más allá.'),
 opt('protect','Protect those you love','Proteger a tus seres queridos','Become someone your loved ones can rely on.','Convertirte en alguien con quien tus seres queridos puedan contar.'),
 opt('renown','An earned reputation','Una reputación merecida','Earn a name through deeds, not inheritance.','Ganarte un nombre con hechos, no por herencia.'),
 opt('truth','Answers to a mystery','Respuestas a un misterio','Uncover a truth that has remained beyond your reach.','Descubrir una verdad que ha permanecido fuera de tu alcance.'),
 opt('belong','A place to belong','Un lugar al cual pertenecer','Find a community or family of your own choosing.','Encontrar una comunidad o familia de tu propia elección.'),
 opt('freedom','Freedom','Libertad','Leave old obligations behind and build a life of your choosing.','Dejar atrás las antiguas obligaciones y construir una vida propia.')
];
const regionNames={ 'northern-frontier':pair('Northern Frontier','Frontera Norte'),'central-heartland':pair('Central Heartland','Corazón Central'),heartland:pair('Central Heartland','Corazón Central'),'coral-kingdoms':pair('Coral Kingdoms','Reinos de Coral'),'southern-wilds':pair('Southern Wilds','Tierras Salvajes del Sur'),'icy-expanse':pair('Icy Expanse','Extensión Helada'),'the-sea':pair('The sea','El mar')};
const resolve=(v,lang)=>typeof v==='string'?v:(v?.[lang]||v?.en||'');
function catalogChoices(items,lang,kind){
 const seen=new Set();
 return (items||[]).filter(x=>x.id&&!seen.has(x.id)&&seen.add(x.id)).map(x=>({...x,label:resolve(x.label||x.name,lang),description:resolve(x.description||x.tagline||regionNames[x.region]||x.region,lang),skills:[],attrs:[],kind}));
}
function questions(answers,ctx){
 const lang=ctx.lang==='es'?'es':'en';
 const own=(id,en,es,de,ds)=>opt(id,en,es,de,ds);
 return [
  {id:'race',title:pair('What are your roots?','¿A qué pueblo perteneces?'),hint:pair('Choose your race or people. Heritage shapes your story, not your suggested attributes.','Elige tu raza o pueblo. Tu herencia da forma a tu historia, no a los atributos sugeridos.'),options:[...catalogChoices(ctx.people,lang,'race'),own('custom','Another people','Otro pueblo','Describe your heritage.','Describe tu herencia.')]},
  {id:'home',title:pair('Where did your family come from?','¿De dónde venía tu familia?'),hint:pair('Choose a homeland, port, or the place you consider your roots.','Elige una tierra natal, un puerto o el lugar que consideras tus raíces.'),options:[...catalogChoices(ctx.homes,lang,'home'),own('unknown','Unknown','Desconocido','Your roots remain a mystery.','Tus raíces siguen siendo un misterio.'),own('custom','Somewhere else','Otro lugar','Name a place of your own.','Escribe un lugar de tu elección.')]},
  {id:'family',title:pair('How did your family make a living?','¿A qué se dedicaba tu familia?'),options:families},
  {id:'guardian',title:pair('Who raised you?','¿Quién te crio?'),options:answers.family==='unknown'?guardians.filter(x=>x.id!=='parents'):guardians},
  {id:'childhood',title:pair('Where did you spend your childhood?','¿Entre quiénes y dónde creciste?'),options:[...(answers.guardian==='orphanage'?[opt('orphanage','In the orphanage','En el orfanato','Its shared spaces and friendships shaped your earliest memories.','Sus espacios compartidos y amistades marcaron tus primeros recuerdos.',['insight','awareness'],['endurance'])]:[]),...childhood]},
  {id:'talent',title:pair('What came naturally to you?','¿En qué destacabas desde pequeño?'),options:talents},
  {id:'mentor',title:pair('Who taught you your first real skills?','¿Quién te enseñó tus primeras habilidades de verdad?'),options:[...mentors.filter(x=>x.id===({workshop:'artisan',docks:'sailor',barracks:'guard',temple:'healer',books:'scholar',streets:'rogue',fields:'hunter'}[answers.childhood])),...mentors.filter(x=>x.id!==({workshop:'artisan',docks:'sailor',barracks:'guard',temple:'healer',books:'scholar',streets:'rogue',fields:'hunter'}[answers.childhood]))]},
  {id:'event',title:pair('What changed your path?','¿Qué cambió el rumbo de tu vida?'),options:events},
  {id:'profession',title:pair('How do you make your way today?','¿A qué te dedicas ahora?'),options:professions},
  {id:'ambition',title:pair('What do you seek beyond the horizon?','¿Qué buscas más allá del horizonte?'),options:[...ambitions,own('custom','My own ambition','Mi propia ambición','Write your personal dream.','Escribe tu sueño personal.')]}
 ];
}
function derive(answers,ctx){
 const lang=ctx.lang==='es'?'es':'en', L=(a,b)=>lang==='es'?b:a;
 const steps=questions(answers,ctx), selected=Object.fromEntries(steps.map(q=>[q.id,q.options.find(o=>o.id===answers[q.id])]));
 const label=k=>answers[k]==='custom'?String(answers[k+'Text']||'').trim():resolve(selected[k]?.label,lang);
 const desc=k=>resolve(selected[k]?.description,lang);
 const score=Object.fromEntries(Object.keys(attrNames).map(k=>[k,0])), skillScores=Object.fromEntries(Object.keys(skillNames).map(k=>[k,0]));
 for(const q of steps){const o=selected[q.id];if(!o)continue;const weight=['talent','mentor','profession'].includes(q.id)?2:1;for(const s of o.skills||[]){skillScores[s]+=weight;score[skillAttr[s]]+=weight}for(const a of o.attrs||[])score[a]+=weight}
 const order=Object.keys(score).sort((a,b)=>score[b]-score[a]||Object.keys(score).indexOf(a)-Object.keys(score).indexOf(b));
 const attributes=Object.fromEntries(order.map((key,i)=>[key,[3,2,1,1,0,-1][i]]));
 const profession=selected.profession?.id||'custom',base=selected.profession?.skills||[];
 const electiveSkills=Object.keys(skillScores).filter(k=>!base.includes(k)).sort((a,b)=>skillScores[b]-skillScores[a]||score[skillAttr[b]]-score[skillAttr[a]]).slice(0,4-base.length);
 const bg=answers.guardian==='orphanage'?'orphan':answers.family==='noble'?'noble':answers.family==='craft'?'guild':answers.childhood==='wander'?'traveler':'commoner';
 const identity=L('People: ','Pueblo: ')+label('race')+'. '+(answers.home==='unknown'?L('My family’s origins are unknown.','Desconozco los orígenes de mi familia.'):L('My roots lie in ','Mis raíces están en ')+label('home')+'.');
 const family=L('Family background: ','Entorno familiar: ')+label('family')+'. '+desc('family');
 const upbringing=L('Raised by: ','Crianza: ')+label('guardian')+'. '+L('Childhood: ','Infancia: ')+label('childhood')+'. '+desc('childhood');
 const youth=L('Early talent: ','Talento temprano: ')+label('talent')+'. '+L('Training: ','Formación: ')+label('mentor')+'. '+desc('mentor');
 const turning=L('Turning point: ','Punto de inflexión: ')+label('event')+'. '+desc('event');
 const present=L('Today my occupation is ','Mi ocupación actual es ')+label('profession')+'.';
 const bio=[identity,family+' '+upbringing,youth,turning,present].join('\n\n').slice(0,1600);
 const goal=(answers.ambition==='custom'?label('ambition'):desc('ambition')).slice(0,300);
 return {name:String(answers.name||'').trim().slice(0,60),race:label('race'),peopleId:answers.race==='custom'?null:answers.race,home:label('home'),homelandId:selected.home?.homeland===false||['unknown','custom'].includes(answers.home)?null:answers.home,profession,professionLabel:label('profession'),customProfession:profession==='custom'?label('profession').slice(0,100):'',background:bg,bio,goal,attributes,electiveSkills,trained:[...base,...electiveSkills],choices:steps.map(q=>({question:resolve(q.title,lang),answer:label(q.id)}))};
}
function mount(root,ctx,state={answers:{},step:0}){
 const lang=ctx.lang==='es'?'es':'en', L=(a,b)=>lang==='es'?b:a;
 const a=state.answers;
 const elt=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
 const button=(label,callback,classes='')=>{const b=elt('button','ko-button '+classes,label);b.type='button';b.addEventListener('click',callback);return b};
 function render(focus=false){
  root.replaceChildren();root.classList.add('ko-root');
  const steps=questions(a,ctx),q=steps[state.step], shell=elt('div','ko-shell');root.append(shell);
  const top=elt('div','ko-top');top.append(elt('span','ko-kicker',L('A life in the Isles','Una vida en las islas')),elt('span','ko-count',q?L('Chapter ','Capítulo ')+(state.step+1)+' / '+steps.length:L('Your story','Tu historia')));shell.append(top);
  const progress=elt('progress','ko-progress');progress.max=steps.length;progress.value=q?state.step:steps.length;progress.setAttribute('aria-label',L('Creation progress','Progreso de creación'));shell.append(progress);
  const title=elt('h2','ko-title',q?resolve(q.title,lang):L('The road that brought you here','El camino que te trajo hasta aquí'));title.tabIndex=-1;shell.append(title);
  if(q){
   if(q.hint)shell.append(elt('p','ko-hint',resolve(q.hint,lang)));
   const grid=elt('div','ko-options');grid.setAttribute('role','group');grid.setAttribute('aria-label',resolve(q.title,lang));
   const search=q.options.length>12?elt('input','ko-search'):null;
   if(search){search.type='search';search.placeholder=L('Search places or peoples…','Busca lugares o pueblos…');search.setAttribute('aria-label',search.placeholder);shell.append(search)}
   const custom=elt('input','ko-search');custom.type='text';custom.maxLength=q.id==='ambition'?250:80;custom.placeholder=L('Write your own…','Escribe tu opción…');custom.setAttribute('aria-label',custom.placeholder);custom.value=a[q.id+'Text']||'';custom.hidden=a[q.id]!=='custom';
   const controls=elt('div','ko-controls'), next=button(L('Continue','Continuar'),()=>{if(!q.options.some(o=>o.id===a[q.id])||a[q.id]==='custom'&&!custom.value.trim())return;state.step++;render(true)},'ko-primary');
   const sync=()=>{next.disabled=!q.options.some(o=>o.id===a[q.id])||(a[q.id]==='custom'&&!custom.value.trim());custom.hidden=a[q.id]!=='custom'};
   const cards=q.options.map(o=>{const name=resolve(o.label,lang),description=resolve(o.description,lang),card=button('',()=>{const prior=a[q.id];a[q.id]=o.id;if(prior!==o.id&&q.id==='family'&&a.family==='unknown'&&a.guardian==='parents')delete a.guardian;if(prior!==o.id&&q.id==='guardian'&&a.childhood==='orphanage'&&a.guardian!=='orphanage')delete a.childhood;for(const c of grid.children)c.setAttribute('aria-pressed',String(c.dataset.option===o.id));sync();if(o.id==='custom')custom.focus()},'ko-choice');card.dataset.option=o.id;card.setAttribute('aria-pressed',String(a[q.id]===o.id));
     if(o.image&&/^(?:\/)?assets\/[a-z0-9_./-]+\.(?:webp|jpg|jpeg|png)$/i.test(o.image)&&!o.image.split('/').includes('..')){const img=elt('img','ko-art');img.src=o.image;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();card.append(img)}
     const copy=elt('div','ko-copy');copy.append(elt('strong','',name));if(description)copy.append(elt('span','',description));card.append(copy);grid.append(card);return {card,hay:(name+' '+description).toLowerCase()}});
   if(search)search.addEventListener('input',()=>{const value=search.value.toLowerCase().trim();for(const c of cards)c.card.hidden=!c.hay.includes(value)});
   custom.addEventListener('input',()=>{a[q.id+'Text']=custom.value;sync()});
   shell.append(grid,custom);if(state.step>0)controls.append(button(L('Back','Atrás'),()=>{state.step--;render(true)}));controls.append(next);shell.append(controls);sync();
  }else{
   const result=derive(a,ctx), name=elt('input','ko-search');name.type='text';name.maxLength=60;name.value=a.name||'';name.placeholder=L('Character name (optional here)','Nombre del personaje (opcional aquí)');name.setAttribute('aria-label',name.placeholder);name.addEventListener('input',()=>{a.name=name.value});shell.append(name);
   const sheet=elt('div','ko-sheet'), identity=elt('p','ko-identity',[result.race,result.home,result.professionLabel].filter(Boolean).join(' · '));sheet.append(identity,elt('h3','',L('Backstory','Historia personal')),elt('p','ko-bio',result.bio),elt('h3','',L('Ambition','Ambición')),elt('p','ko-bio',result.goal));
   sheet.append(elt('h3','',L('Suggested attributes','Atributos sugeridos')));const stats=elt('div','ko-stats');for(const k of Object.keys(attrNames)){const cell=elt('div','ko-stat');cell.append(elt('span','',resolve(attrNames[k],lang)),elt('strong','',(result.attributes[k]>=0?'+':'')+result.attributes[k]));stats.append(cell)}sheet.append(stats,elt('h3','',L('Suggested proficiencies','Competencias sugeridas')));const chips=elt('div','ko-chips');for(const k of result.trained)chips.append(elt('span','',resolve(skillNames[k],lang)));sheet.append(chips);if(!ctx.onApply)sheet.append(elt('p','ko-hint',L('These suggestions use the Tales rules. Adapt them to your tabletop system.','Estas sugerencias usan las reglas de Tales. Adáptalas a tu sistema de mesa.')));shell.append(sheet);
   const history=elt('details','ko-history');history.append(elt('summary','',L('Review your ten answers','Revisa tus diez respuestas')));result.choices.forEach((x,i)=>{const row=elt('div','ko-answer');row.append(elt('span','',x.question),button(x.answer,()=>{state.step=i;render(true)}));history.append(row)});shell.append(history);
   const controls=elt('div','ko-controls');controls.append(button(L('Back','Atrás'),()=>{state.step--;render(true)}));
   if(ctx.onApply)controls.append(button(L('Use this character · Review sheet','Usar este personaje · Revisar ficha'),()=>ctx.onApply(derive(a,ctx)),'ko-primary'));
   else {const download=button(L('Download character','Descargar personaje'),()=>{const r=derive(a,ctx),content=[r.name||L('Kalvatar adventurer','Aventurero de Kalvatar'),r.race+' · '+r.home+' · '+r.professionLabel,r.bio,L('Ambition: ','Ambición: ')+r.goal,Object.keys(attrNames).map(k=>resolve(attrNames[k],lang)+': '+r.attributes[k]).join(' | '),r.trained.map(k=>resolve(skillNames[k],lang)).join(', '),...r.choices.map(x=>x.question+' — '+x.answer)].join('\n\n');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const link=elt('a');link.href=url;link.download='kalvatar-character.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)},'ko-primary');controls.append(download)}
   shell.append(controls,button(L('Start a new story','Comenzar otra historia'),()=>{if(!confirm(L('Clear these answers and start again?','¿Borrar estas respuestas y volver a empezar?')))return;for(const k of Object.keys(a))delete a[k];state.step=0;render(true)},'ko-restart'));
  }
  if(ctx.onManual)shell.append(button(L('Create manually / Import PDF','Crear manualmente / Importar PDF'),ctx.onManual,'ko-manual'));
  if(focus){title.focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'instant'})}
 }
 render();return state;
}
globalThis.KalvatarOrigins=Object.freeze({mount,derive,questions});
})();
