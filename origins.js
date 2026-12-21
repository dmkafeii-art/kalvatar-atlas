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
 opt('unknown','Unknown or unconventional','Desconocido o poco convencional','The lives of your family are a mystery, or you had no conventional family.','La vida de tu familia es un misterio, o no tuviste una familia convencional.'),
 opt('dockwork','Dockworkers','Estibadores','Cargo, tides and long shifts paid for supper.','La carga, las mareas y las largas jornadas pagaban la cena.',['athletics','trade'],['endurance']),
 opt('inn','Innkeepers','Posaderos','Strangers brought news and stories to the family table.','Los viajeros traían noticias e historias a la mesa familiar.',['insight','persuasion']),
 opt('herd','Herders','Pastores','Animals, weather and lonely trails shaped their lives.','Los animales, el clima y los senderos solitarios marcaban sus vidas.',['survival','awareness']),
 opt('healer','Herbalists or healers','Herbolarios o sanadores','Remedies and tending to the sick supported the household.','Los remedios y el cuidado de los enfermos sostenían el hogar.',['medicine','lore']),
 opt('performer','Traveling performers','Artistas itinerantes','Their livelihood depended on crowds, timing and a good story.','Su sustento dependía del público, el momento y una buena historia.',['persuasion','deception']),
 opt('miners','Miners','Mineros','Stone, lamplight and careful hands defined their work.','La piedra, los candiles y las manos cuidadosas definían su oficio.',['athletics','investigation'])
];
const guardians=[
 opt('parents','Your parents','Tus padres','They taught you the small rituals of belonging.','Te enseñaron los pequeños rituales de pertenecer a un hogar.',['insight']),
 opt('kin','Relatives or clan','Familiares o clan','Extended kin shared the burdens and joys of raising you.','La familia extendida compartió las cargas y alegrías de tu crianza.',['survival','insight']),
 opt('orphanage','An orphanage','Un orfanato','You learned to share scarce comforts and form ties of your own.','Aprendiste a compartir las pocas comodidades y crear tus propios vínculos.',['insight','awareness'],['endurance']),
 opt('caretaker','A guardian or adoptive family','Un tutor o familia adoptiva','Someone chose to make room for you in their life.','Alguien decidió abrirte un espacio en su vida.',['insight']),
 opt('community','A community or order','Una comunidad u orden','Many hands guided your upbringing, each with different lessons.','Muchas manos guiaron tu crianza, cada una con lecciones distintas.',['lore','persuasion']),
 opt('alone','Mostly yourself','Principalmente por tu cuenta','Independence came early, along with its costs.','La independencia llegó pronto, junto con su precio.',['survival','awareness'],['endurance']),
 opt('crew','A ship’s crew','Una tripulación','A floating household learned to look after its youngest member.','Un hogar flotante aprendió a cuidar de su miembro más joven.',['navigation','insight']),
 opt('elder','A respected elder','Una persona mayor respetada','Their stories and quiet lessons gave you a sense of direction.','Sus relatos y enseñanzas discretas te dieron un rumbo.',['lore','insight']),
 opt('foster','A foster household','Un hogar de acogida','You found a temporary home marked by both kindness and uncertainty.','Encontraste un hogar temporal marcado por la bondad y la incertidumbre.',['insight','awareness']),
 opt('temple','A temple household','Una comunidad de templo','Care, responsibility and daily rituals shaped your early years.','El cuidado, la responsabilidad y los rituales diarios marcaron tus primeros años.',['medicine','lore'])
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
 opt('wander','On the road','En los caminos','Temporary homes and new horizons taught you to adapt.','Los hogares pasajeros y los horizontes nuevos te enseñaron a adaptarte.',['survival','navigation'],['endurance']),
 opt('inn','An inn or tavern','Una posada o taberna','You learned to distinguish a familiar face from a stranger with a story.','Aprendiste a distinguir una cara conocida de un extraño con una historia.',['insight','persuasion']),
 opt('caravan','With traveling traders','Con comerciantes itinerantes','Roads, temporary camps and bargaining were familiar.','Los caminos, los campamentos pasajeros y el regateo te eran familiares.',['trade','navigation']),
 opt('market','Market stalls','Los puestos de mercado','You watched prices, quick hands and everyday bargains.','Observabas los precios, las manos rápidas y los tratos cotidianos.',['trade','awareness']),
 opt('mines','Near quarries or mines','Cerca de canteras o minas','You learned to respect stone, tools and the darkness below.','Aprendiste a respetar la piedra, las herramientas y la oscuridad subterránea.',['craft','athletics']),
 opt('infirmary','An infirmary or herbal garden','Una enfermería o huerto medicinal','You helped with small tasks while others tended to the injured.','Ayudabas con pequeñas tareas mientras otros atendían a los heridos.',['medicine','craft']),
 opt('stage','Behind a traveling stage','Tras un escenario itinerante','You learned the value of timing, practice and reading a crowd.','Aprendiste el valor del ritmo, la práctica y entender al público.',['persuasion','insight'],['presence'])
];
const talents=[
 opt('strong','Strength and stamina','Fuerza y aguante','You could carry burdens and keep going when others tired.','Podías cargar peso y seguir cuando otros se cansaban.',['athletics'],['might','endurance']),
 opt('quick','Quick hands','Manos hábiles','Small objects and delicate tasks came naturally.','Los objetos pequeños y las tareas delicadas se te daban bien.',['craft','stealth'],['finesse']),
 opt('curious','Curiosity','Curiosidad','You noticed patterns and kept asking why.','Advertías patrones y seguías preguntando por qué.',['investigation','lore'],['intellect']),
 opt('observant','A keen eye','Una mirada atenta','You noticed the tracks, faces and details others missed.','Notabas huellas, rostros y detalles que otros pasaban por alto.',['awareness','insight']),
 opt('charming','A way with words','Facilidad de palabra','You knew how to listen, tell stories and win people over.','Sabías escuchar, contar historias y ganarte a la gente.',['persuasion','insight'],['presence']),
 opt('resourceful','Resourcefulness','Ingenio','When things went wrong you found another way.','Cuando algo salía mal, encontrabas otro camino.',['survival','deception'],['finesse']),
 opt('gentle','Care for others','Cuidado de otros','You learned to soothe hurts and recognize distress.','Aprendiste a aliviar heridas y reconocer la angustia.',['medicine','insight']),
 opt('direction','Finding your way','Orientarte','You remembered routes and landmarks after a single journey.','Recordabas rutas y puntos de referencia después de un solo viaje.',['navigation','awareness'],['intellect']),
 opt('bargain','Bargaining','Negociar','You could judge a fair exchange and spot a dubious bargain.','Sabías reconocer un trato justo y una oferta dudosa.',['trade','insight'],['presence']),
 opt('stories','Stories and performance','Relatos y actuación','You held attention with a tale or a well-timed gesture.','Captabas la atención con una historia o un gesto oportuno.',['persuasion','deception'],['presence']),
 opt('patient','Patience and precision','Paciencia y precisión','You were willing to practice until small details were right.','Practicabas hasta lograr que los pequeños detalles quedaran bien.',['craft','medicine'],['finesse']),
 opt('quiet','Moving unnoticed','Moverte sin llamar la atención','You knew when silence was more useful than words.','Sabías cuándo el silencio era más útil que las palabras.',['stealth','awareness'],['finesse'])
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
 opt('self','Self-taught','Aprendizaje autodidacta','Mistakes and small victories became your teachers.','Los errores y las pequeñas victorias fueron tus maestros.',['survival','investigation']),
 opt('cartographer','A cartographer','Un cartógrafo','Maps, bearings and the discipline of recording what you see.','Mapas, rumbos y la disciplina de registrar lo que ves.',['navigation','investigation']),
 opt('performer','A performer','Un artista','Timing, storytelling and reading an audience.','El ritmo, la narración y la lectura del público.',['persuasion','insight']),
 opt('priest','A priest or spiritual guide','Un sacerdote o guía espiritual','Ritual, careful listening and service.','El ritual, la escucha atenta y el servicio.',['lore','insight']),
 opt('mercenary','A former mercenary','Un antiguo mercenario','Preparing for hard journeys and knowing when to retreat.','Prepararse para viajes difíciles y saber cuándo retirarse.',['athletics','survival']),
 opt('relative','A skilled relative','Un familiar con experiencia','Practical lessons passed down through everyday work.','Lecciones prácticas transmitidas mediante el trabajo cotidiano.',['craft','insight']),
 opt('scribe','A scribe or clerk','Un escribiente','Records, correspondence and the importance of exact words.','Registros, correspondencia y la importancia de las palabras precisas.',['lore','investigation'])
];
const events=[
 opt('rescue','You helped someone in danger','Ayudaste a alguien en peligro','A moment when courage and care mattered.','Un momento en que importaron el valor y el cuidado.',['medicine','athletics']),
 opt('loss','You lost something dear','Perdiste algo querido','Loss changed what you held important.','Una pérdida cambió aquello que considerabas importante.',['insight'],['endurance']),
 opt('journey','Your first great journey','Tu primer gran viaje','Beyond familiar shores, the world became wider than you imagined.','Más allá de las costas conocidas, el mundo resultó más amplio de lo que imaginabas.',['navigation','survival']),
 opt('discovery','A remarkable discovery','Un descubrimiento notable','A mystery awakened a hunger to understand.','Un misterio despertó el deseo de comprender.',['investigation','lore']),
 opt('injustice','You witnessed injustice','Presenciaste una injusticia','You learned that law and justice need not be the same.','Aprendiste que la ley y la justicia no siempre coinciden.',['insight','persuasion']),
 opt('mistake','A costly mistake','Un error costoso','A failure taught you caution and the value of second chances.','Un fracaso te enseñó cautela y el valor de las segundas oportunidades.',['awareness','investigation']),
 opt('trade','Your first success','Tu primer éxito','A modest achievement proved that you could shape your own future.','Un logro modesto te demostró que podías construir tu propio futuro.',['trade','persuasion']),
 opt('ordinary','A quiet turning point','Un cambio silencioso','No disaster was needed; the wish for change was enough.','No hizo falta una desgracia: bastó el deseo de cambio.'),
 opt('escape','A narrow escape','Un escape por poco','You discovered how quickly a familiar situation could turn dangerous.','Descubriste lo rápido que una situación familiar podía volverse peligrosa.',['awareness','survival']),
 opt('debt','A debt or obligation','Una deuda u obligación','A promise or favor left you with something to settle.','Una promesa o favor te dejó algo por resolver.',['trade','insight']),
 opt('reunion','An unexpected reunion','Un reencuentro inesperado','Someone returned and brought old questions back with them.','Alguien regresó y trajo consigo antiguas preguntas.',['insight','persuasion']),
 opt('promise','A promise you made','Una promesa que hiciste','Your word became a reason to keep moving.','Tu palabra se convirtió en una razón para seguir adelante.',['insight'],['endurance']),
 opt('invitation','An invitation to a new life','Una invitación a otra vida','Someone offered you a chance to leave familiar shores.','Alguien te ofreció la oportunidad de dejar costas conocidas.',['navigation','persuasion']),
 opt('apprentice','An apprenticeship ended','Terminó tu aprendizaje','It was time to prove what you could do without your teacher.','Era hora de demostrar lo que podías hacer sin tu maestro.',['craft','investigation'])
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
 opt('freedom','Freedom','Libertad','Leave old obligations behind and build a life of your choosing.','Dejar atrás las antiguas obligaciones y construir una vida propia.'),
 opt('missing','Find someone missing','Encontrar a alguien desaparecido','Follow a lead and discover what became of someone important.','Seguir una pista y descubrir qué fue de alguien importante.'),
 opt('repay','Settle a debt or promise','Saldar una deuda o promesa','Make good on an obligation you chose to carry.','Cumplir una obligación que elegiste llevar contigo.'),
 opt('mastery','Master a craft','Dominar un oficio','Find teachers, practice and make something worth remembering.','Encontrar maestros, practicar y crear algo digno de recordar.'),
 opt('crew','Build a crew of your own','Formar tu propia tripulación','Find trustworthy companions and a shared purpose.','Encontrar compañeros de confianza y un propósito común.'),
 opt('duty','Serve a cause','Servir a una causa','Find a cause worth the work and stand by it.','Encontrar una causa que merezca el esfuerzo y defenderla.'),
 opt('reconcile','Reconcile with the past','Reconciliarte con el pasado','Return to a relationship or unresolved chapter on your own terms.','Volver a una relación o capítulo pendiente bajo tus propias condiciones.')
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
const LIFE_KEYS=['family','guardian','childhood','talent','mentor','event','ambition'];
function livingProfile(profile,lang='en'){
 if(!profile||LIFE_KEYS.some(k=>!profile[k]))return null;
 const L=(en,es)=>lang==='es'?es:en;
 const steps=questions(profile,{lang});
 const memories=LIFE_KEYS.map(k=>({id:k,label:resolve(steps.find(q=>q.id===k)?.options.find(o=>o.id===profile[k])?.label,lang)})).filter(x=>x.label);
 const memory=k=>memories.find(x=>x.id===k)?.label||'';
 const ties=[
  {kind:['parents','kin','caretaker','foster'].includes(profile.guardian)?'family':'friend',role:L('Someone from your childhood','Alguien de tu infancia'),notes:L('We knew one another during my childhood: ','Nos conocimos durante mi infancia: ')+memory('childhood')+'.',lead:L('I would like to find out where they are now.','Quisiera averiguar dónde se encuentra ahora.')},
  ...(profile.mentor==='self'?[]:[{kind:'mentor',role:memory('mentor'),notes:L('They helped shape my early training.','Me ayudó durante mi formación.'),lead:L('I would like to reconnect or ask for advice.','Quisiera retomar el contacto o pedirle consejo.')}]),
  {kind:'friend',role:L('Someone connected to your turning point','Alguien ligado a tu punto de inflexión'),notes:L('Our history is connected to: ','Nuestra historia está ligada a: ')+memory('event')+'.',lead:L('I want to understand what happened afterward.','Quiero saber qué ocurrió después.')}
 ];
 return {memories,ties};
}
// Only surface genuinely available engine actions; origins never unlock or perform them.
function originActions(profile,profession,actions=[]){
 if(!profile)return [];
 const tags=new Set([profile.family,profile.childhood,profile.talent,profile.mentor,profile.event,profile.ambition,profession]);
 const exact=new Set(),prefix=[];
 if(['dockwork','sea','docks','sailor','labor','farm','miners','mines','herd','guard','wealth','home','repay'].some(x=>tags.has(x))){exact.add('work:hour');exact.add('move:commons-harbor');}
 if(['hunter','guard','mercenary','renown','duty','protect'].some(x=>tags.has(x))){exact.add('lodge:board');exact.add('move:hunters-lodge');}
 if(['sea','docks','sailor','cartographer','direction','journey','explore','crew','caravan','wander'].some(x=>tags.has(x)))prefix.push('travel:');
 if(['trade','merchant','market','inn','caravan','craft','artisan','mastery','wealth'].some(x=>tags.has(x))){prefix.push('look:market','look:quote');exact.add('move:commons-harbor');}
 if(['performer','stage','stories'].some(x=>tags.has(x)))exact.add('move:veil-of-shadows');
 if(['missing','reconcile','belong','protect'].some(x=>tags.has(x)))prefix.push('search:local:contact:');
 return actions.filter(a=>a.available===true&&(exact.has(a.id)||prefix.some(p=>a.id.startsWith(p)))).slice(0,4);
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
 const lifePath=Object.fromEntries(LIFE_KEYS.filter(k=>selected[k]).map(k=>[k,selected[k].id]));
 return {lifePath,name:String(answers.name||'').trim().slice(0,60),race:label('race'),peopleId:answers.race==='custom'?null:answers.race,home:label('home'),homelandId:selected.home?.homeland===false||['unknown','custom'].includes(answers.home)?null:answers.home,profession,professionLabel:label('profession'),customProfession:profession==='custom'?label('profession').slice(0,100):'',background:bg,bio,goal,attributes,electiveSkills,trained:[...base,...electiveSkills],choices:steps.map(q=>({question:resolve(q.title,lang),answer:label(q.id)}))};
}
/* UI-only catalog helpers. Choices and character mechanics remain unchanged. */
const shortNames={
 race:pair('Heritage','Herencia'),home:pair('Homeland','Tierra natal'),family:pair('Family','Familia'),guardian:pair('Caregivers','Crianza'),childhood:pair('Childhood','Infancia'),talent:pair('Talent','Talento'),mentor:pair('Training','Formación'),event:pair('Turning point','Punto de inflexión'),profession:pair('Calling','Profesión'),ambition:pair('Ambition','Ambición')
};
const foldSearch=value=>String(value||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase().trim();
const CATALOG_PAGE_SIZE=6;
function catalogPage(options,query,page,lang='en'){
 const words=foldSearch(query).split(/\s+/).filter(Boolean);
 const filtered=options.filter(o=>words.every(w=>foldSearch(resolve(o.label,lang)+' '+resolve(o.description,lang)).includes(w)));
 const pages=Math.max(1,Math.ceil(filtered.length/CATALOG_PAGE_SIZE));
 const current=Math.min(Math.max(0,Number.isInteger(page)?page:0),pages-1);
 return {items:filtered.slice(current*CATALOG_PAGE_SIZE,(current+1)*CATALOG_PAGE_SIZE),total:filtered.length,pages,page:current};
}
function mount(root,ctx,state={answers:{},step:0}){
 const lang=ctx.lang==='es'?'es':'en', L=(a,b)=>lang==='es'?b:a;
 const a=state.answers;
 const elt=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
 const button=(label,callback,classes='')=>{const b=elt('button','ko-button '+classes,label);b.type='button';b.addEventListener('click',callback);return b};
 const hasAnswer=q=>q.options.some(o=>o.id===a[q.id])&&(a[q.id]!=='custom'||!!String(a[q.id+'Text']||'').trim());
 const answerLabel=q=>a[q.id]==='custom'?String(a[q.id+'Text']||'').trim():resolve(q.options.find(o=>o.id===a[q.id])?.label,lang);
 const imageFor=o=>{
  const src=o?.image;
  if(!src||! /^(?:\/)?assets\/[a-z0-9_./-]+\.(?:webp|jpg|jpeg|png)$/i.test(src)||src.split('/').includes('..'))return null;
  const img=elt('img','ko-art');img.src=src;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>{const parent=img.parentElement;img.remove();parent?.classList.remove('ko-has-art')};return img;
 };
 const go=(step,fromReview=false)=>{state.step=step;state.fromReview=fromReview;render(true)};
 const reviewOrMissing=()=>{const all=questions(a,ctx);const missing=all.findIndex(q=>!hasAnswer(q));go(missing<0?all.length:missing,missing>=0)};
 function answerList(steps,fromReview){
  const list=elt('div','ko-answer-list');
  steps.forEach((question,i)=>{
   if(!hasAnswer(question))return;
   const edit=button('',()=>{state.resumeStep=fromReview?null:state.step;go(i,fromReview)},'ko-answer');
   const num=elt('span','ko-answer-number',String(i+1).padStart(2,'0'));
   const copy=elt('span','ko-answer-copy');
   copy.append(elt('small','',resolve(shortNames[question.id],lang)),elt('strong','',answerLabel(question)));
   const action=elt('span','ko-answer-edit',L('Edit','Editar'));
   edit.setAttribute('aria-label',L('Edit ','Editar ')+resolve(shortNames[question.id],lang)+': '+answerLabel(question));
   edit.append(num,copy,action);list.append(edit);
  });return list;
 }
 function render(focus=false){
  root.replaceChildren();root.classList.add('ko-root');
  const steps=questions(a,ctx);
  if(state.step>=steps.length&&steps.some(q=>!hasAnswer(q)))state.step=steps.findIndex(q=>!hasAnswer(q));
  const q=steps[state.step], shell=elt('div','ko-shell');root.append(shell);
  const head=elt('header','ko-head'), top=elt('div','ko-top'), label=elt('div','ko-stage');
  label.append(elt('span','ko-kicker',q?resolve(shortNames[q.id],lang):L('Character ready','Personaje listo')),elt('span','ko-count',q?L('Question ','Pregunta ')+(state.step+1)+' / '+steps.length:L('10 / 10 answered','10 / 10 respuestas')));
  top.append(label);
  if(ctx.onManual)top.append(button(L('Manual / Import PDF','Manual / Importar PDF'),ctx.onManual,'ko-manual'));
  head.append(top);
  const progress=elt('div','ko-progress');progress.setAttribute('role','progressbar');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(steps.length));progress.setAttribute('aria-label',L('Questions answered','Preguntas respondidas'));
  const countAnswers=()=>{progress.setAttribute('aria-valuenow',String(steps.filter(hasAnswer).length));[...progress.children].forEach((seg,i)=>{seg.classList.toggle('ko-complete',hasAnswer(steps[i]));seg.classList.toggle('ko-current',i===state.step)})};
  for(const step of steps){const seg=elt('span','ko-segment');seg.setAttribute('aria-hidden','true');progress.append(seg)}
  countAnswers();head.append(progress);shell.append(head);
  const title=elt('h2','ko-title',q?resolve(q.title,lang):L('Your character','Tu personaje'));title.tabIndex=-1;shell.append(title);
  if(q){
   if(q.hint)shell.append(elt('p','ko-hint',resolve(q.hint,lang)));
   const previous=steps.filter((step,i)=>i!==state.step&&hasAnswer(step));
   if(previous.length){
    const overview=elt('details','ko-overview'),summary=elt('summary','',L('Your answers so far','Tus respuestas hasta ahora')+' · '+previous.length);
    overview.append(summary,answerList(steps,false));shell.append(overview);
   }
   const catalog=q.id==='race'||q.id==='home';
   const options=[...q.options];
   if(catalog){
    const priority=q.id==='race'?['humans','elves','half-elves','dwarves']:['goldwind'];
    const rank=id=>priority.includes(id)?priority.indexOf(id):['unknown','custom'].includes(id)?200:100;
    options.sort((x,y)=>rank(x.id)-rank(y.id)||resolve(x.label,lang).localeCompare(resolve(y.label,lang),lang));
   }
   const grid=elt('div','ko-options'+(catalog?' ko-catalog':''));grid.setAttribute('role','group');grid.setAttribute('aria-label',resolve(q.title,lang));
   const search=catalog?elt('input','ko-search'):null;
   const catalogBar=catalog?elt('div','ko-catalog-bar'):null;
   let page=0;
   if(catalog&&a[q.id]){const i=options.findIndex(o=>o.id===a[q.id]);page=Math.max(0,Math.floor(i/CATALOG_PAGE_SIZE))}
   const customWrap=elt('div','ko-custom'),customLabel=elt('label','ko-field-label',L('Your own answer','Tu propia respuesta')),custom=elt('input','ko-search');
   custom.type='text';custom.maxLength=q.id==='ambition'?250:80;custom.placeholder=L('Write your own…','Escribe tu opción…');custom.setAttribute('aria-label',customLabel.textContent);custom.value=a[q.id+'Text']||'';customLabel.append(custom);customWrap.append(customLabel);customWrap.hidden=a[q.id]!=='custom';
   const dock=elt('div','ko-dock'), selection=elt('div','ko-selection');selection.setAttribute('aria-live','polite');
   const controls=elt('div','ko-controls');
   const back=button(L('← Back','← Atrás'),()=>{if(state.step>0)go(state.step-1,state.fromReview)},'ko-secondary');back.disabled=state.step===0;
   const next=button((state.fromReview||Number.isInteger(state.resumeStep))?L('Save answer','Guardar respuesta'):state.step===steps.length-1?L('Review character','Ver personaje'):L('Continue →','Continuar →'),()=>{if(!hasAnswer(q))return;if(state.fromReview){reviewOrMissing();return}if(Number.isInteger(state.resumeStep)){const target=state.resumeStep;state.resumeStep=null;const missing=questions(a,ctx).findIndex((step,i)=>i<target&&!hasAnswer(step));go(missing<0?target:missing);return}go(state.step+1)},'ko-primary');
   controls.append(back,next);dock.append(selection,controls);
   const sync=()=>{
    next.disabled=!hasAnswer(q);customWrap.hidden=a[q.id]!=='custom';countAnswers();
    selection.textContent=hasAnswer(q)?answerLabel(q):L('Choose one answer','Elige una respuesta');
    selection.classList.toggle('ko-picked',hasAnswer(q));
    for(const c of grid.children)c.setAttribute('aria-pressed',String(c.dataset.option===a[q.id]));
   };
   const cards=options.map(o=>{
    const name=resolve(o.label,lang),description=resolve(o.description,lang);
    const card=button('',()=>{
     const before=a[q.id];a[q.id]=o.id;
     if(before!==o.id&&q.id==='family'&&a.family==='unknown'&&a.guardian==='parents')delete a.guardian;
     if(before!==o.id&&q.id==='guardian'&&a.childhood==='orphanage'&&a.guardian!=='orphanage')delete a.childhood;
     sync();if(o.id==='custom')custom.focus();
    },'ko-choice');
    card.dataset.option=o.id;card.setAttribute('aria-pressed',String(a[q.id]===o.id));
    const img=imageFor(o);if(img){card.classList.add('ko-has-art');card.append(img)}
    const copy=elt('div','ko-copy');copy.append(elt('strong','',name));if(description)copy.append(elt('span','',description));
    const mark=elt('span','ko-choice-mark');mark.setAttribute('aria-hidden','true');
    card.append(copy,mark);grid.append(card);return {card,option:o};
   });
   if(search){
    search.type='search';search.placeholder=q.id==='race'?L('Search peoples…','Buscar pueblos…'):L('Search homelands…','Buscar tierras natales…');search.setAttribute('aria-label',search.placeholder);search.autocomplete='off';
    const count=elt('span','ko-results');count.setAttribute('aria-live','polite');
    const pager=elt('div','ko-pager');
    const prev=button('‹',()=>{page--;showPage()},'ko-page'),forward=button('›',()=>{page++;showPage()},'ko-page');
    prev.setAttribute('aria-label',L('Previous choices','Opciones anteriores'));forward.setAttribute('aria-label',L('More choices','Más opciones'));pager.append(prev,forward);catalogBar.append(search,count,pager);shell.append(catalogBar);
    const empty=elt('div','ko-empty',L('No matches. Try another search.','No hay resultados. Prueba otra búsqueda.'));
    empty.hidden=true;
    function showPage(){
     const result=catalogPage(options,search.value,page,lang);page=result.page;
     const visible=new Set(result.items.map(o=>o.id));
     for(const c of cards)c.card.hidden=!visible.has(c.option.id);
     count.textContent=result.total?String(page*CATALOG_PAGE_SIZE+1)+'–'+String(Math.min((page+1)*CATALOG_PAGE_SIZE,result.total))+' / '+result.total:L('No results','Sin resultados');
     prev.disabled=page===0;forward.disabled=page>=result.pages-1;empty.hidden=result.total!==0;
    }
    search.addEventListener('input',()=>{page=0;showPage()});
    shell.append(customWrap,grid,empty);showPage();
   }else shell.append(customWrap,grid);
   custom.addEventListener('input',()=>{a[q.id+'Text']=custom.value;sync()});
   shell.append(dock);sync();
  }else{
   const result=derive(a,ctx), sheet=elt('div','ko-sheet');
   const hero=elt('section','ko-hero');
   const homeArt=imageFor(steps[1].options.find(o=>o.id===a.home)),raceArt=imageFor(steps[0].options.find(o=>o.id===a.race));
   const art=homeArt||raceArt;if(art){hero.classList.add('ko-has-art');hero.append(art)}
   const heroCopy=elt('div','ko-hero-copy'),nameLabel=elt('label','ko-field-label',L('Character name','Nombre del personaje')),name=elt('input','ko-name');
   name.type='text';name.maxLength=60;name.value=a.name||'';name.placeholder=L('Enter your name','Escribe tu nombre');name.addEventListener('input',()=>{a.name=name.value});nameLabel.append(name);heroCopy.append(nameLabel);
   const identity=elt('dl','ko-identity');for(const [key,value] of [[L('People','Pueblo'),result.race],[L('Homeland','Tierra natal'),result.home],[L('Calling','Profesión'),result.professionLabel]]){const cell=elt('div','ko-identity-cell');cell.append(elt('dt','',key),elt('dd','',value));identity.append(cell)}
   heroCopy.append(identity);hero.append(heroCopy);sheet.append(hero);
   const columns=elt('div','ko-sheet-columns'),story=elt('section','ko-sheet-panel ko-story');
   story.append(elt('h3','ko-section-title',L('Backstory','Historia personal')),elt('p','ko-bio',result.bio));
   const ambition=elt('div','ko-ambition');ambition.append(elt('h3','ko-section-title',L('Ambition','Ambición')),elt('p','ko-goal',result.goal));story.append(ambition);
   const living=livingProfile(result.lifePath,lang);
   if(living){const connections=elt('div','ko-ambition');connections.append(elt('h3','ko-section-title',L('Threads of your past','Hilos de tu pasado')),elt('p','ko-hint',L('Choose who you want to remember or find. These are possibilities, not established NPCs or rewards.','Elige a quién quieres recordar o buscar. Son posibilidades, no PNJ ni recompensas establecidos.')));for(const tie of living.ties){const line=elt('div','ko-identity-cell');line.append(elt('strong','',tie.role),elt('p','ko-hint',tie.lead));connections.append(line)}story.append(connections)}
   const mechanics=elt('section','ko-sheet-panel ko-mechanics');mechanics.append(elt('h3','ko-section-title',L('Suggested attributes','Atributos sugeridos')));
   const stats=elt('div','ko-stats');
   for(const k of Object.keys(attrNames)){
    const cell=elt('div','ko-stat'),v=result.attributes[k],bar=elt('div','ko-stat-bar');bar.setAttribute('aria-hidden','true');
    for(let i=-1;i<=3;i++){const seg=elt('i',i<=v?'ko-fill':'');bar.append(seg)}
    cell.append(elt('span','ko-stat-label',resolve(attrNames[k],lang)),bar,elt('strong','',(v>=0?'+':'')+v));stats.append(cell)
   }
   mechanics.append(stats,elt('h3','ko-section-title ko-skills-title',L('Suggested proficiencies','Competencias sugeridas')));
   const chips=elt('div','ko-chips');for(const k of result.trained){const chip=elt('span','',resolve(skillNames[k],lang));chips.append(chip)}mechanics.append(chips);
   if(!ctx.onApply)mechanics.append(elt('p','ko-hint ko-rules-note',L('Tales rules; adapt these suggestions to your tabletop system.','Reglas de Tales; adapta estas sugerencias a tu sistema de mesa.')));
   columns.append(story,mechanics);sheet.append(columns);shell.append(sheet);
   const history=elt('details','ko-history');history.append(elt('summary','',L('Edit your ten answers','Edita tus diez respuestas')),answerList(steps,true));shell.append(history);
   const dock=elt('div','ko-dock ko-final-dock'),controls=elt('div','ko-controls');
   controls.append(button(L('← Back','← Atrás'),()=>go(steps.length-1),'ko-secondary'));
   if(ctx.onApply)controls.append(button(L('Review & start','Revisar y comenzar'),()=>ctx.onApply(derive(a,ctx)),'ko-primary'));
   else controls.append(button(L('Download character','Descargar personaje'),()=>{
    const r=derive(a,ctx),content=[r.name||L('Kalvatar adventurer','Aventurero de Kalvatar'),r.race+' · '+r.home+' · '+r.professionLabel,r.bio,L('Ambition: ','Ambición: ')+r.goal,Object.keys(attrNames).map(k=>resolve(attrNames[k],lang)+': '+r.attributes[k]).join(' | '),r.trained.map(k=>resolve(skillNames[k],lang)).join(', '),...r.choices.map(x=>x.question+' — '+x.answer),L('Possible personal connections','Posibles vínculos personales'),...(livingProfile(r.lifePath,lang)?.ties||[]).map(t=>t.role+' — '+t.lead)].join('\n\n');
    const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'})),link=elt('a');link.href=url;link.download='kalvatar-character.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
   },'ko-primary'));
   dock.append(button(L('Start over','Empezar de nuevo'),()=>{if(!confirm(L('Clear these answers and start again?','¿Borrar estas respuestas y volver a empezar?')))return;for(const k of Object.keys(a))delete a[k];state.resumeStep=null;go(0)},'ko-restart'),controls);shell.append(dock);
  }
  if(focus){title.focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'instant'})}
 }
 render();return state;
}
globalThis.KalvatarOrigins=Object.freeze({mount,derive,questions,catalogPage,livingProfile,originActions});
})();
