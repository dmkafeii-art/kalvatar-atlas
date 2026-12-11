// Original session prompts grounded in the public entries for The Eight Doors.
// Keep existing result numbers stable so saved Expedition handouts keep their rolls.
const tables = {
 'hollow-chorus': {
  floor: [
   ['Wind whistles through a landing split into parallel tunnels. Each tunnel sounds a different note.', 'El viento silba en un rellano dividido en túneles paralelos. Cada túnel suena con una nota distinta.'],
   ['An old practice gallery has handholds at two heights. A gust sweeps the upper ledge first.', 'Una vieja galería de práctica tiene asideros a dos alturas. Las ráfagas barren primero la cornisa superior.'],
   ['A narrow ledge descends around an open shaft. The safest passing places are in pockets of dead air.', 'Una cornisa estrecha baja alrededor de un pozo abierto. Los mejores sitios para cruzarse quedan en rincones donde no sopla el viento.'],
   ['Bent iron and timbers bridge a chamber. The few planks that sound dull underfoot hold steady.', 'Hierros torcidos y maderos cruzan una cámara. Las pocas tablas que suenan apagadas bajo los pies se mantienen firmes.'],
  ],
  room: [
   ['Two stone lips face each other across a gap. Match the note on the far lip to open its door.', 'Dos bordes de piedra se enfrentan sobre un vacío. Imita la nota del borde opuesto para abrir su puerta.'],
   ['A shelf of bone whistles offers a range of pitches. The door answers only when two notes are held together.', 'Una repisa de silbatos de hueso ofrece varias notas. La puerta solo responde cuando dos suenan a la vez.'],
   ['A baffle swivels in the wind. Someone can hold it steady while the others cross the room.', 'Una pantalla gira con el viento. Alguien puede sostenerla mientras los demás cruzan la sala.'],
   ['An echo makes the safe opening sound farther away than it is. A dropped pebble gives away the nearer exit.', 'Un eco hace que la abertura segura parezca más lejana. Una piedrita al caer delata la salida más próxima.'],
  ],
  find: [
   ['A tin whistle wrapped in a scrap of sailcloth, with two finger holes plugged with wax.', 'Un silbato de hojalata envuelto en un retazo de vela, con dos orificios tapados con cera.'],
   ['A single child’s shoe with a shell sewn inside the heel.', 'Un zapato de niño con una concha cosida por dentro del talón.'],
   ['A ship’s signal flag cut in half. Its hem still holds the crew’s laundry marks.', 'Una bandera de señales de un barco partida por la mitad. El dobladillo aún conserva las marcas de lavandería de la tripulación.'],
   ['A short length of bright thread wound around a carver’s missing gauge.', 'Un trozo de hilo brillante enrollado en el calibrador perdido de un tallista.'],
  ],
  turn: [
   ['The camp bell rings. The note that opened the return door begins to rise in pitch.', 'Suena la campana del campamento. La nota que abrió la puerta de regreso empieza a subir de tono.'],
   ['The warning bell cuts through a lull. A fresh gust will make the low tunnel louder and the high tunnel harder to cross.', 'La campana de aviso rompe una calma. Otra ráfaga hará más ruidoso el túnel bajo y más difícil cruzar el alto.'],
   ['An answering chord travels up the shaft from below. Dust shows the way the air is about to reverse.', 'Un acorde responde desde el fondo del pozo. El polvo muestra hacia dónde está por invertirse la corriente.'],
   ['A door rattles as the bell rings. One last note may buy a way out if someone stays close enough to sound it.', 'Una puerta vibra al sonar la campana. Una última nota quizá permita la salida si alguien se queda lo bastante cerca para tocarla.'],
  ],
 },
 'downward-light': {
  floor: [
   ['A landing circles a dark central stair. One burning lamp holds the landing in place.', 'Un rellano rodea una escalera central a oscuras. Una sola lámpara encendida mantiene el rellano en su sitio.'],
   ['The stair descends past sealed windows. Through the fog, a lower lamp lights up the wrong window.', 'La escalera baja junto a ventanas selladas. A través de la niebla, una lámpara de abajo ilumina la ventana equivocada.'],
   ['A floor of oil cupboards has two stairwells, but the one behind the party is visible only by lamplight.', 'Un piso de armarios de aceite tiene dos escaleras, pero la que queda detrás del grupo solo se ve a la luz de una lámpara.'],
   ['A damp walkway descends around a lens that catches even a candle’s weak light. Dark sections have no visible exit.', 'Una pasarela húmeda baja alrededor de una lente que recoge hasta la luz débil de una vela. Los tramos oscuros no muestran salida.'],
  ],
  room: [
   ['Three lamps stand on separate plinths. Lighting them in order lets the party bring a shifting stair into view.', 'Tres lámparas descansan sobre pedestales separados. Encenderlas en orden permite ver una escalera que cambia de sitio.'],
   ['Pale moths gather above an open lamp. A second flame can draw them off while someone closes its shutter.', 'Unas polillas pálidas se juntan sobre una lámpara abierta. Una segunda llama puede distraerlas mientras alguien cierra su obturador.'],
   ['A hidden landing appears only in a polished reflector. Someone has to hold the lamp at the far wall for the others to see it.', 'Un rellano oculto solo aparece en un reflector pulido. Alguien tiene que sostener la lámpara junto al muro opuesto para que los demás lo vean.'],
   ['Several globes look intact, but a wet wick will not catch. A dry rag and a moment of still air could get the exit lamp lit.', 'Varios globos parecen intactos, pero una mecha mojada no prende. Un trapo seco y un momento sin corrientes podrían encender la lámpara de salida.'],
  ],
  find: [
   ['A wick trimmer with the initials filed off.', 'Unas tijeras de mecha con las iniciales limadas.'],
   ['A letter from a sailor, dry in its oilskin. The address has washed away.', 'Una carta de un marinero, seca dentro de su tela aceitada. La dirección se ha borrado con el agua.'],
   ['One of a pair of little glass beads used to mark a lamp’s oil level.', 'Una de dos cuentitas de vidrio que servían para marcar el nivel de aceite de una lámpara.'],
   ['A small mirror with a fogged edge and the clear print of a thumb at its center.', 'Un espejito con el borde empañado y la huella limpia de un pulgar en el centro.'],
  ],
  turn: [
   ['The camp bell sounds through the stone. The lamp nearest the return stair dims as the moths gather.', 'La campana del campamento suena a través de la piedra. La lámpara más cercana a la escalera de regreso se apaga poco a poco mientras llegan las polillas.'],
   ['The warning bell rings. An unlit landing slides out of line with the lit one below.', 'Suena la campana de aviso. Un rellano oscuro deja de alinearse con el iluminado de abajo.'],
   ['A draft puts the next wick out just as the bell sounds. There is time to carry a flame across or start back.', 'Una corriente apaga la siguiente mecha justo cuando suena la campana. Hay tiempo para llevar una llama al otro lado o emprender el regreso.'],
   ['The last lit landing trembles. On the climb back, the first person to stop hears a voice from a stair the party never took.', 'Tiembla el último rellano iluminado. Al subir, la primera persona que se detiene oye una voz desde una escalera que el grupo nunca tomó.'],
  ],
 },
 'swallowing-tree': {
  floor: [
   ['Roots split the galleries of a swallowed fort. A dry stone ledge faces a climb slick with sap.', 'Las raíces parten las galerías de un fuerte engullido. Una cornisa de piedra seca queda frente a una subida resbalosa de savia.'],
   ['A ring of hollows runs inside the trunk. Fresh cuts show where yesterday’s path closed.', 'Un anillo de huecos recorre el interior del tronco. Los cortes frescos muestran dónde se cerró el camino de ayer.'],
   ['The remains of a rampart lie between thick roots. The broadest route is filling with new shoots.', 'Los restos de una muralla quedan entre raíces gruesas. La ruta más ancha se está llenando de brotes.'],
   ['Stone lintels are caught high in the wood. A little sap could grow handholds from one to the next.', 'Unos dinteles de piedra han quedado atrapados en lo alto de la madera. Un poco de savia podría hacer brotar asideros entre ellos.'],
  ],
  room: [
   ['A cut stone cistern blocks the way. Smearing sap on one wall grows a ladder while leaving the narrow opening clear.', 'Una cisterna de piedra labrada bloquea el paso. Untar savia en una pared hace crecer una escalera y deja libre la abertura estrecha.'],
   ['A broken banner pole props a root above a crawlspace. Moving the pole would open space here and close the way behind.', 'Un asta rota sostiene una raíz sobre un paso bajo. Mover el asta abriría espacio aquí y cerraría el camino de atrás.'],
   ['A root bridge has grown around a loose stone slab. Someone on each side can lower the slab without cutting the bridge.', 'Un puente de raíces creció alrededor de una losa suelta. Una persona a cada lado puede bajar la losa sin cortar el puente.'],
   ['Three sap scars mark the walls. One still runs, but reaching it means climbing away from the exit.', 'Tres heridas de savia marcan las paredes. Una todavía gotea, pero llegar a ella implica trepar en dirección contraria a la salida.'],
  ],
  find: [
   ['A stone scraper with a handle polished by one person’s grip.', 'Un raspador de piedra con el mango pulido por la mano de una sola persona.'],
   ['A pair of knotted counting cords packed in waxed bark.', 'Dos cuerdas de cuentas anudadas, envueltas en corteza encerada.'],
   ['A faded strip of cloth marking the height of a child, with one last line unlabelled.', 'Una tira de tela descolorida con marcas de la altura de un niño. La última raya no tiene nombre.'],
   ['A broken carpenter’s square wrapped around a folded leaf that was used as a bookmark.', 'Una escuadra de carpintero rota que guarda una hoja doblada, usada como separador.'],
  ],
  turn: [
   ['The camp bell rings as the roots pull taut. A cut path remains open just long enough to choose what to carry.', 'Suena la campana del campamento y las raíces se tensan. Un camino cortado sigue abierto el tiempo justo para elegir qué cargar.'],
   ['A root bridge creaks toward the wall. A smear of sap on the far side might grow a new handhold before it folds away.', 'Un puente de raíces cruje hacia la pared. Untar savia al otro lado quizá haga crecer otro asidero antes de que el puente se pliegue.'],
   ['As the bell sounds, a familiar passage fills with shoots. The route marked on the way in can still be seen through them.', 'Al sonar la campana, un paso conocido se llena de brotes. La ruta marcada al entrar todavía se ve entre ellos.'],
   ['Sap stops running from the usual cut. An untested opening widens while the old return route begins to close.', 'La savia deja de correr por el corte de siempre. Una abertura sin explorar se ensancha mientras empieza a cerrarse la ruta vieja de regreso.'],
  ],
 },
 'drowned-parish': {
  floor: [
   ['A row of roofs stands above the lower lane. The roofs offer a way back when the lane goes under.', 'Una fila de techos queda por encima de la calle baja. Los techos ofrecen un regreso cuando la calle se cubra de agua.'],
   ['The catacomb stairs meet a courtyard with water marks halfway up its wall. Lower passages fill first.', 'Las escaleras de las catacumbas dan a un patio con marcas de agua a media pared. Los pasos bajos se llenan primero.'],
   ['An elevated walkway crosses between two streets. Water drains unevenly, leaving one end deep in silt.', 'Una pasarela elevada cruza entre dos calles. El agua sale de forma desigual y deja un extremo hundido en limo.'],
   ['A submerged arcade leads under a higher set of rooms. Only the upper route keeps a clear way back to the bell.', 'Una arcada sumergida pasa bajo unas salas elevadas. Solo la ruta alta conserva un regreso despejado hasta la campana.'],
  ],
  room: [
   ['A loose bench wedges open a stuck door, but the current will take it as the water comes back.', 'Un banco suelto mantiene abierta una puerta trabada, pero la corriente se lo llevará cuando vuelva el agua.'],
   ['A sacristy has a hatch above the water line and a chest below it. The high route takes both hands to climb.', 'Una sacristía tiene una escotilla sobre la marca del agua y un cofre debajo. Para trepar por la ruta alta hacen falta las dos manos.'],
   ['Two grated drains empty into the same cell. One sends up warm air and can be cleared before the cell fills.', 'Dos desagües con rejas desembocan en la misma celda. De uno sube aire tibio y se puede despejar antes de que la celda se llene.'],
   ['A chapel loft can be reached using a hanging cord. The cord belongs to a loose weight that will move when the tide lifts it.', 'Se puede llegar al altillo de una capilla por una cuerda colgante. La cuerda sujeta un peso suelto que se moverá cuando lo levante la marea.'],
  ],
  find: [
   ['A knucklebone die in a purse that still contains a little sand from somewhere dry.', 'Un dado de taba en una bolsa que todavía guarda un poco de arena de un lugar seco.'],
   ['A set of wooden house keys tied to three empty tags.', 'Un juego de llaves de madera atadas a tres etiquetas en blanco.'],
   ['A small brass chime with a strip of cloth tied around its clapper.', 'Una campanilla de latón con una tira de tela atada al badajo.'],
   ['A parcel of unsent letters that share the same date and lack a signature.', 'Un paquete de cartas que nunca se enviaron. Todas llevan la misma fecha y ninguna tiene firma.'],
  ],
  turn: [
   ['Over the returning tide, the camp’s warning bell sounds. Water is already coming up through the catacomb steps.', 'Sobre el ruido de la marea entrante suena la campana de aviso del campamento. El agua ya sube por los escalones de las catacumbas.'],
   ['The warning bell rings from the camp above. A floating plank has just cleared the upper doorway.', 'Suena la campana de aviso en el campamento de arriba. Una tabla flotante acaba de dejar libre el vano superior.'],
   ['The current turns across the lane before the group reaches its rope. A higher route remains within reach.', 'La corriente se invierte en medio de la calle antes de que el grupo alcance su cuerda. Todavía hay una ruta más alta al alcance.'],
   ['The camp bell sounds. The short path is under water and something loose is tapping against the steps to the roof.', 'Suena la campana del campamento. El atajo está bajo el agua y algo suelto golpea los peldaños que suben al techo.'],
  ],
 },
 'ember-throat': {
  floor: [
   ['A high gallery follows the forge vents. The lower branch opens when the lava falls on the exhale.', 'Una galería alta sigue los respiraderos de la forja. El ramal bajo se abre cuando la lava desciende con la exhalación.'],
   ['A ring of loading bays surrounds a low forge. The breath can be felt through the stone before it can be heard.', 'Un anillo de muelles de carga rodea una forja baja. El aliento se siente en la piedra antes de oírse.'],
   ['Soot lines divide the stair into high and low landings. A fresh line shows that the last breath rose a little farther.', 'Las marcas de hollín dividen la escalera en rellanos altos y bajos. Una línea reciente muestra que el último aliento subió un poco más.'],
   ['A platform above the old casting channels trembles on each inhale. Two routes out begin at different heights.', 'Una plataforma sobre los canales de colada tiembla con cada inhalación. Dos rutas de salida empiezan a distinta altura.'],
  ],
  room: [
   ['A dry casting trench offers a quick crossing on the exhale. A narrow ledge above it stays passable on the inhale.', 'Una zanja de colada seca ofrece un cruce rápido durante la exhalación. Una cornisa estrecha encima sigue transitable durante la inhalación.'],
   ['A rack of tongs blocks the upper door. Pulling it clear risks dropping metal into the shaft below.', 'Un bastidor de tenazas tapa la puerta alta. Apartarlo puede hacer caer metal al pozo de abajo.'],
   ['A relief vent whistles before the lava rises. One person can keep count there while the others cross below.', 'Un respiradero de alivio silba antes de que suba la lava. Una persona puede contar desde allí mientras las demás cruzan por abajo.'],
   ['A cooling slab bridges a low channel. Its far end can be raised to the dry steps if two people lift together.', 'Una losa de enfriamiento cruza un canal bajo. Dos personas juntas pueden levantar el otro extremo hasta los escalones secos.'],
  ],
  find: [
   ['A brass mold for a small key, wrapped in an apprentice’s scorched spare glove.', 'Un molde de latón para una llave pequeña, envuelto en el guante de repuesto chamuscado de un aprendiz.'],
   ['A tally of pieces promised to customers, with the last line still blank.', 'Una cuenta de piezas prometidas a clientes, con el último renglón todavía en blanco.'],
   ['A thumb-sized weight with two makers’ marks struck over one another.', 'Una pesa del tamaño de un pulgar con dos marcas de taller estampadas una sobre otra.'],
   ['A folded scrap of cloth that once held iron filings. The initials are still stitched into it.', 'Un trozo de tela doblado que antes guardaba limaduras de hierro. Todavía tiene unas iniciales bordadas.'],
  ],
  turn: [
   ['The camp bell interrupts the breath count. The lower crossing begins to glow before the next inhale.', 'La campana del campamento interrumpe la cuenta de los alientos. El cruce bajo empieza a brillar antes de la siguiente inhalación.'],
   ['The bell rings during an exhale. The shorter route opens now, but its far end is still too hot to touch.', 'Suena la campana durante una exhalación. La ruta corta se abre justo ahora, pero el otro extremo aún quema al tocarlo.'],
   ['A tremor shakes loose soot and hides the old high-water line. One stair goes higher and takes longer.', 'Un temblor suelta hollín y oculta la antigua marca de la lava. Una de las escaleras sube más y toma más tiempo.'],
   ['The warning reaches the gallery between breaths. A handrail twists against the steps, forcing a choice between clearing it and backing out.', 'El aviso llega a la galería entre alientos. Un pasamanos se tuerce sobre los escalones y obliga a decidir si despejarlo o retroceder.'],
  ],
 },
 'turning-house': {
  floor: [
   ['A workshop turns slowly around the central axle. Its marked exit lines up with the outer hall only briefly.', 'Un taller gira despacio alrededor del eje central. Su salida marcada solo se alinea un momento con la galería exterior.'],
   ['A ring of workbenches faces a revolving service corridor. The gaps between the benches lead to different doors as it moves.', 'Una ronda de bancos de trabajo da a un corredor de servicio giratorio. Los huecos entre los bancos llevan a puertas distintas conforme se mueve.'],
   ['Two levels rotate in opposite directions. Scuff marks show the one landing where their stairs can meet.', 'Dos niveles giran en sentidos opuestos. Unas marcas de roce señalan el único rellano donde pueden encontrarse las escaleras.'],
   ['Unfinished sleepers lie along a low loading track. An upper catwalk is longer but keeps a traveler clear of the benches.', 'Hay durmientes sin terminar a lo largo de un riel de carga bajo. Una pasarela superior es más larga, pero permite evitar los bancos.'],
  ],
  room: [
   ['A bench room has a marked line on every wall. Standing at the right mark puts the party beside the exit as the room swings around.', 'Un cuarto de bancos tiene una marca en cada pared. Pararse en la correcta deja al grupo junto a la salida cuando gire el cuarto.'],
   ['A sleeping warforged lies across a movable shelf. The shelf can be lowered without touching its body if someone reaches the catch.', 'Un forjado duerme atravesado sobre una repisa móvil. La repisa se puede bajar sin tocarlo si alguien llega al seguro.'],
   ['A turning rack has tools on one side and a handhold on the other. It can carry one person per pass.', 'Un bastidor giratorio tiene herramientas de un lado y un asidero del otro. Puede llevar a una persona cada vez que pasa.'],
   ['A loading hatch faces a blank wall until a wheel completes half a turn. Scribe marks show exactly when to push.', 'Una escotilla de carga da a una pared ciega hasta que una rueda completa media vuelta. Unas marcas grabadas indican cuándo empujar.'],
  ],
  find: [
   ['A winding key too small for the workshop’s machinery, sewn into the lining of a cap.', 'Una llave de cuerda demasiado pequeña para las máquinas del taller, cosida al forro de una gorra.'],
   ['Half a wooden toy with the other half sketched in pencil on its underside.', 'La mitad de un juguete de madera con la otra mitad dibujada a lápiz en la base.'],
   ['A tiny brass hinge bundled with a torn scrap of a repair bill.', 'Una bisagra diminuta de latón envuelta en un pedazo de factura de reparación.'],
   ['A thumb-worn leather tool roll with one pocket still turned inside out.', 'Un estuche de cuero para herramientas, gastado por el pulgar y con un bolsillo vuelto del revés.'],
  ],
  turn: [
   ['The camp bell rings as the axles slow. The return door has one more alignment before the housings slide apart.', 'Suena la campana del campamento y los ejes reducen la marcha. A la puerta de regreso le queda una alineación antes de que los soportes se desplacen.'],
   ['A service stair drifts out of line. Someone can ride the moving floor toward a different exit or signal the others to wait.', 'Una escalera de servicio pierde la alineación. Alguien puede seguir sobre el piso móvil hacia otra salida o hacer señas para que el resto espere.'],
   ['The bell sounds and a hanging chain goes slack. The route across the moving room is about to lose its handhold.', 'Suena la campana y se afloja una cadena colgante. El paso por el cuarto móvil está a punto de perder su asidero.'],
   ['A bench jolts against the exit as the bell sounds. Going around it is slower, but climbing over it puts the sleepers within reach.', 'Un banco se sacude contra la salida al sonar la campana. Rodearlo toma más tiempo, pero trepar por encima deja a los durmientes al alcance de la mano.'],
  ],
 },
 'thousand-faces': {
  floor: [
   ['A walk of masks surrounds a blocked central stair. Several faces are turned toward a wall with traces of an older opening.', 'Una galería de máscaras rodea una escalera central bloqueada. Varias caras miran hacia una pared con huellas de una antigua abertura.'],
   ['The temple’s lower passage breaks at a vanished span. A mask on a hook faces straight across it.', 'El paso bajo del templo se corta donde hubo un tramo de puente. Una máscara colgada en un gancho mira de frente al otro lado.'],
   ['A landing holds bare niches where masks were taken. Some still show which way their faces once looked.', 'Un rellano tiene nichos vacíos de los que se llevaron las máscaras. Algunos todavía muestran hacia dónde miraban sus rostros.'],
   ['A side gallery ends in two walls without doors. The shadows of doorframes fall across both.', 'Una galería lateral acaba en dos paredes sin puertas. Sobre ambas caen sombras de marcos.'],
  ],
  room: [
   ['A mask’s view shows a bridge over a gap. A companion without a mask can hold a line to keep track of the wearer.', 'La vista de una máscara muestra un puente sobre un vacío. Un compañero sin máscara puede sostener una cuerda para seguirle el rastro a quien la lleva.'],
   ['A doorway appears through one face. Through another, the same wall shows the steps back to this room.', 'Un rostro deja ver una puerta. A través de otro, la misma pared muestra los escalones de regreso a esta sala.'],
   ['A wall of masks stares at an empty niche. One face reveals the lost approach from the hallway, but the wearer starts to hesitate about taking it off.', 'Una pared de máscaras mira un nicho vacío. Un rostro revela el acceso perdido desde el corredor, pero a quien lo lleva le cuesta decidirse a quitárselo.'],
   ['An unmasked companion can see a narrow dry path across the room. The wearer’s view offers a shorter way through a wall.', 'Un compañero sin máscara puede ver una senda estrecha y seca por la sala. Quien lleva la máscara ve un atajo que atraviesa una pared.'],
  ],
  find: [
   ['A square of polished metal carried as a pocket mirror, with a familiar face scratched out on the back.', 'Un cuadrado de metal bruñido que servía de espejo de bolsillo, con un rostro familiar borrado a rayones por detrás.'],
   ['A strip of soft cloth with two carefully repaired ties.', 'Una tira de tela suave con dos cintas remendadas con cuidado.'],
   ['An unfinished portrait on a scrap of bark. Only the eyes have been painted in.', 'Un retrato sin terminar sobre un trozo de corteza. Solo tiene pintados los ojos.'],
   ['A lost earring caught in a little comb that still has all its teeth.', 'Un arete perdido enredado en un peine pequeño que aún tiene todos sus dientes.'],
  ],
  turn: [
   ['The camp bell rings. The mask still shows the old bridge, but its wearer stops answering to their own name.', 'Suena la campana del campamento. La máscara todavía muestra el puente viejo, pero quien la lleva deja de responder a su nombre.'],
   ['As the bell sounds, a path seen through a mask no longer ends where it did. The unmasked companion can still point back to the landing.', 'Al sonar la campana, un paso visto a través de una máscara deja de acabar donde acababa. El compañero sin máscara aún puede señalar el rellano.'],
   ['The warning bell reaches the far side of a wall that once had a door. The wearer must choose whether to keep the mask on until everyone crosses.', 'La campana de aviso llega al otro lado de un muro que antes tenía puerta. Quien lleva la máscara debe decidir si se la deja puesta hasta que todos crucen.'],
   ['A shadow falls across the room just as the bell sounds. The two readings of the return passage show it opening in opposite directions.', 'Una sombra cruza la sala justo cuando suena la campana. Las dos versiones del paso de regreso lo muestran abriéndose en direcciones opuestas.'],
  ],
 },
 'last-hall': {
  floor: [
   ['Frost seals the last steps down to a shield-lined hall. A warm passage would also thaw the hands on the shields.', 'La escarcha sella los últimos escalones hacia un salón flanqueado por escudos. Calentar el paso también descongelaría las manos que los sujetan.'],
   ['A stair runs under torches frozen in mid-flame. The ice is thinner at the outer rail and thicker by the inner door.', 'Una escalera pasa bajo antorchas congeladas a media llama. El hielo es más fino junto a la baranda exterior y más grueso en la puerta interior.'],
   ['Two galleries overlook a floor stopped in the middle of a charge. A low crossing puts the party closest to what would wake.', 'Dos galerías dan sobre un piso detenido en medio de una carga. Cruzar por abajo acerca al grupo a lo que despertaría.'],
   ['A side landing curves past figures frozen with their heads turned toward the main hall. There is enough room to edge along without lighting a fire.', 'Un rellano lateral pasa junto a figuras congeladas con la cabeza vuelta hacia el salón principal. Hay espacio para avanzar de lado sin encender fuego.'],
  ],
  room: [
   ['A frozen latch can be warmed without heating the door all at once. A figure on the far side braces it with both hands.', 'Un pestillo congelado se puede calentar sin entibiar toda la puerta de golpe. Una figura del otro lado la sostiene con ambas manos.'],
   ['Frost holds a stair rope to a carved post. Freeing it with a flame also exposes the frozen footprints underneath.', 'La escarcha pega una cuerda de escalera a un poste tallado. Soltarla con fuego también deja al descubierto las huellas congeladas de abajo.'],
   ['A narrow fireplace leads around a frozen clash. Warming the grate also warms the boots standing on the hearthstones.', 'Un hogar estrecho permite rodear un choque congelado. Calentar la rejilla también calienta las botas plantadas sobre las piedras del hogar.'],
   ['The group can thaw either a wide doorway or a low crawlspace. The wide doorway puts more of the battle within the fire’s reach.', 'El grupo puede descongelar una puerta ancha o un paso bajo. La puerta ancha deja una mayor parte de la batalla al alcance del fuego.'],
  ],
  find: [
   ['A small iron mitten clasp that left its pair behind.', 'Un broche pequeño de hierro para manopla que perdió su pareja.'],
   ['A family token folded into a strip of cloth. The stitch that once held it in place is broken.', 'Una ficha familiar doblada dentro de una tira de tela. La puntada que la sujetaba se rompió.'],
   ['A spoon with a name cut into the handle and carefully scored through.', 'Una cuchara con un nombre tallado en el mango y tachado con cuidado.'],
   ['A piece of a game board with two spare counters wedged into its frame.', 'Un pedazo de tablero de juego con dos fichas de repuesto metidas en el marco.'],
  ],
  turn: [
   ['The camp bell rings. Where the fire was left burning, a hand in the ice starts to close on its weapon.', 'Suena la campana del campamento. Donde quedó el fuego encendido, una mano en el hielo empieza a cerrarse sobre su arma.'],
   ['The warning bell sounds as meltwater reaches the next frozen figure. The retreat is still clear if the group leaves the torch behind.', 'Suena la campana de aviso cuando el agua del deshielo alcanza a la figura siguiente. El regreso sigue libre si el grupo deja la antorcha atrás.'],
   ['Frost crawls back across the near exit. Heating it again would free a shoulder that has just begun to move.', 'La escarcha vuelve a cubrir la salida cercana. Calentarla de nuevo liberaría un hombro que acaba de empezar a moverse.'],
   ['The bell rings as a thawing voice completes half a shout. The path behind is shorter, but it passes within reach of the thaw.', 'La campana suena cuando una voz que se descongela termina medio grito. El camino de atrás es más corto, pero pasa al alcance del deshielo.'],
  ],
 },
};

export const doorIds = Object.keys(tables);
export const doorRollLabels = {
 floor: ['Floor', 'Piso'],
 room: ['Room', 'Sala'],
 find: ['Chest find', 'Hallazgo en un cofre'],
 turn: ['Turn event', 'Evento del giro'],
};

function rollTable(door, field) {
 return Object.hasOwn(tables, door) && Object.hasOwn(doorRollLabels, field) ? tables[door][field] : null;
}

export function resolveDoorRoll(key) {
 const [door, field, roll, extra] = key.split('/');
 const table = rollTable(door, field);
 if (!table || extra !== undefined || !/^[1-9]\d*$/.test(roll)) return null;
 const text = table[Number(roll) - 1];
 return text ? {door, label: doorRollLabels[field], text} : null;
}

export function doorRollKeys(door, field) {
 const table = rollTable(door, field);
 return table ? table.map((_, index) => door+'/'+field+'/'+(index+1)) : [];
}

export function rollDoor(door, field, previous) {
 const choices = doorRollKeys(door, field).filter(key => key !== previous);
 return choices[Math.floor(Math.random()*choices.length)] ?? null;
}
