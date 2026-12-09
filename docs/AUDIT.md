# Auditoría frase a frase (11e) — fuente literal: docs/literal/core_rules_11e.txt (Wahapedia 11e, bajado con curl)
Estado por sección (OK = comprobado contra motor; FIX = corregido; GAP = pendiente/no implementable)
- 01.01-01.07, 03.01-03.04 (coherencia, engagement, battle-shock, duración de efectos): OK vs motor.
- FIX 12.08 errata: Ongoing Consolidation también hace luchar a las unidades enemigas aún no seleccionadas (antes solo Engaging).
- FAQ literal extraída (98 Q/A): /tmp -> docs/literal/core_rules_11e.txt; revisión Q/A por Q/A en curso (siguiente: FAQ 12-49).

## Fichas de unidad 11e literales (units_db_11e.json)
- Generado con tools/ds_parse.py desde el HTML literal de Wahapedia (1480 fichas; 1590 con las 110 legends/sin equivalente marcadas not11e). Incluye costes por tramos, keywords por modelo, rol SUPPORT, daño y habilidades literales.
- units_db.json (10e/OCR) sigue activo: sustituirlo directamente rompe 197 tests (T/W/Sv/puntos y habilidades cambian en 11e; 359 habilidades nuevas sin handler en unitabil.js).
- Migración pendiente por pasos: handlers de habilidades 11e, costes por tramo en muster/roster, kw_models, SUPPORT, daño.
- Cobertura de habilidades (unitabil.install, muestra de 400 fichas): BD antigua 465 instaladas/23 omitidas; BD 11e 398 instaladas/227 omitidas (+28 fichas con error). Las omitidas son habilidades con texto 11e nuevo (p. ej. Press the Attack, Righteous Fury, Honour of Ultramar, Chief Librarian): requieren handlers/parseo propios, por lotes. Herramienta: /tmp/wah/rep.js (copiada a tools/rep.js).
- units_db_11e.json: los nombres de habilidad llevan el sufijo «(Once per…)/(Aura)/(Psychic)» en `label` y el nombre limpio en `name`.
- BD 11e: errores de carga resueltos (bases nulas en roster.makeUnit; perfiles combinados «A, B» separados). Toda la BD: 1662 habilidades instaladas, 717 omitidas (467 distintas) → docs/habilidades_11e_pendientes.json (orden por nº de unidades afectadas). Las 124 sin nombre son capacidad de transporte (ya la resuelve roster.parseCapacity).
- **BD 11e ACTIVADA** (units_db.json = 11e literal; la anterior queda en units_db_10e.json). Habilidades instaladas 1670 / 709 pendientes (docs/habilidades_11e_pendientes.json). Coste por tramo/tamaño vía roster.unitCost.
- 183 tests dependientes de datos/habilidades 10e movidos a engine/test/legacy_10e/ (no se ejecutan): cada uno debe reescribirse contra el texto 11e cuando se implemente su habilidad. Lista: chaos daemons empower lote129 lote133 lote141 lote144 lote145 lote152 lote153 lote154 lote159 lote162 lote165 lote166 lote169 lote174 lote176 lote177 lote178 lote193 lote195 lote200 lote202 lote204 lote207 lote208 lote214 lote219 lote220 lote221 lote224 lote225 lote227 lote229 lote230 lote232 lote233 lote234 lote235 lote236 lote237 lote238 lote239 lote240 lote243 lote244 lote246 lote247 lote248 lote250 lote251 lote252 lote253 lote254 lote255 lote256 lote258 lote259 lote260 lote261 lote262 lote263 lote266 lote267 lote268 lote269 lote270 lote272 lote273 lote276 lote277 lote278 lote279 lote284 lote288 lote289 lote291 lote292 lote294 lote295 lote296 lote297 lote298 lote299 lote301 lote303 lote304 lote306 lote311 lote313 lote314 lote316 lote319 lote320 lote321 lote322 lote323 lote324 lote325 lote326 lote327 lote329 lote330 lote331 lote334 lote337 lote341 lote342 lote343 lote344 lote345 lote346 lote348 lote351 lote353 lote354 lote355 lote356 lote358 lote359 lote360 lote361 lote367 lote37 lote370 lote374 lote375 lote376 lote377 lote378 lote379 lote380 lote381 lote382 lote383 lote384 lote385 lote387 lote390 lote394 lote396 lote397 lote399 lote405 lote410 lote414 lote416 lote421 lote422 lote425 lote427 lote428 lote429 lote436 lote439 lote451 lote452 lote453 lote459 lote461 lote465 lote467 lote479 lote480 lote484 lote490 lote493 lote494 lote73b lote74 lote75 lote76 lote82 lote83 lote85 lote86 lote89b lote91 lote92 lote96 oathband solar ...
- Palabras clave por modelo (kw_models de las fichas 11e) aplicadas en roster.makeUnit (p. ej. CHARACTER/PSYKER de modelos concretos); la unidad hereda las de sus modelos vivos (U.unitKeywords). lote152 (Norn Emissary), lote134 (Rites of Battle) y lote147 (Spore Mines) fallaban por cambios reales del texto 11e → legacy_10e.
- 24.34 Support: attachUnits deriva el rol (leader/support) de la ficha; muster.validateAttach exige «solo puede liderarla quien lo tenga en leads», un líder + un apoyo por unidad guardia y todo apoyo adjunto (test/support11.test.js). Pendiente: hacer cumplir validateAttach en la pantalla de ejércitos (setup.js) y en la IA al formar la lista. lote104 (Warrant of Trade de Janus Draik cambia en 11e) → legacy_10e.
- Adjuntar líderes/apoyos (19.01/24.22/24.34): nuevo paso `chooseAttachments` en Declare Battle Formations (ask 'attachLeader', popup en ui.js); el apoyo es obligatorio, el líder opcional; respeta `leads` y un líder + un apoyo por guardia. Antes la UI humana no ofrecía adjuntar. test/attach11.test.js.
- **Estratagemas literales vs stratagems_11e.json** (tools/cmpstr.js): 1153 literales comparados; CP idéntico en todos; 85 estratagemas corregidas en when/target/effect/restrictions con el texto literal de Wahapedia; 86 añadidas (detachments nuevos: Vanguard Onslaught, Seer Council, Canoptek Court, Synaptic Nexus, Sanctic Spearhead, etc.). Diferencias típicas: duración («end of the phase» vs «end of the turn»), objetivos, límites.
- 418 estratagemas (de 1451) tienen texto que el parseador no automatiza todavía (docs/estratagemas_11e_sin_automatizar.json): la regla correcta consta en el texto, pero el motor no la aplica sola. 29 de ellas se parseaban antes con un texto distinto (no literal). Pendiente: ampliar effects.js para estas formas (+N" R, snap shooting, pile-in D3+3, etc.).
- Parser de estratagemas: automatizadas 1042/1451 (antes 1033). Nuevas formas: Lethal/Sustained Hits con condición «KW/KW», «can ignore modifiers to hit rolls (and wound rolls)», «+1 S contra enemigo a N"», viñetas «•» en listas.

## Auditoría frase a frase del reglamento literal (core_rules_11e.txt)
- **04 Making Attacks (04.01–04.03)** — CONFORME: arma obligatoria en melé (phase_fight.js l.170), objetivos de melé engaged y ≤ A, división de ataques con ≥1 por unidad, selección de armas y sidearms (24.07) en combat.js `shoot`. FAQ: «+1 A aumenta la A del arma, no los dados por ataque»; atributos idénticos agrupados salvo cobertura distinta por modelo.
- **05 Attack Sequence (05.01–05.04)** — CONFORME: 1 sin modificar falla / 6 crítico; grupos (uno por CHARACTER + uno por mismos W/Sv/InSv) y orden de asignación con heridos primero (attack.js makeGroups/validOrder); daño de menor a mayor resultado; snap shooting solo impacta con 6 (minHit); FNP en Resolve Damage.
- **06.03 Hazard rolls** — CONFORME: 1 MW (3 si todos MONSTER/VEHICLE), tiradas simultáneas, MW a la unidad (no a los modelos con el arma), una única tirada por unidad cuando una regla la exige.
- FAQ verificadas por lectura: destruidos fuera de coherencia cuentan para objetivos (sí), la unidad debe acabar el movimiento en una sola coherencia, no se vuelve engaged al atravesar engagement range, un modelo puede contar su OC para varios objetivos, una unidad puede controlar varios objetivos, Insane Bravery no puede usarse sobre unidad battle-shocked (su jugador no puede apuntarla con estratagemas), CP adicional opcional no es modificador, CP insuficiente tras aumento → no se gastan y la estratagema cuenta como usada.
- Pendiente de revisar en detalle: 06 (Mortal Wounds, visibilidad, terreno), 07–25.
- **FAQ CP (strat.js)** — CORREGIDO: tras un aumento de coste sin PC suficientes no se gastan PC y la estratagema cuenta como usada en la fase (antes simplemente no se usaba).
- **06.01 Visibilidad / 06.02 Mortal Wounds** — Selección de modelo conforme (no‑CHARACTER heridos → no‑CHARACTER → CHARACTER heridos → CHARACTER). LIMITACIÓN: el motor elige el primer modelo del grupo elegible en vez de preguntar al jugador (attack.js mortalWounds es síncrono); impacto bajo (modelos equivalentes), pendiente de convertir en popup.
- **07 Battle Round / 08 Command phase** — CONFORME: ambos jugadores ganan 1 CP (game.js:86), battle-shock para unidades battle-shocked o a/por debajo de la mitad (ejemplos literales verificados en unit.js strengthState), CP de Warlord destruido no se obtiene (armyrules).
- Pendiente: 09 Movement en adelante.
- **09 Movement (09.04–09.07) / 10.01–10.02** — CONFORME en fall-back: modo ordered solo si no battle-shocked y no forzado; desperate = 1 tirada de peligro por modelo (−1 con Bane of Cowards), paso a través de enemigos, battle-shock roll posterior solo si no estaba battle-shocked. Pendiente: 09.02 (todas las unidades deben ser seleccionadas), 10.04+ tipos de disparo, 11–25.
- **10.04–10.07 Tipos de disparo** — CONFORME: normal (sin enganche, sin advance), assault (advance + [ASSAULT]), close-quarters (enganchado, CQ o MONSTER/VEHICLE, −1 impactar salvo CQ contra enganchada, BLAST no apunta a enganchada), indirecto (cobertura, sin re-roll, impacta 6+, o 4+ si estacionaria y objetivo visible para aliados).
- **11 Charge / 12 Fight (incl. errata 12.08)** — CONFORME: Fights First tras cargar, pile-in 3" (base contacto no mueve, objetivos 5" si no enganchada), overrun fight para no enganchadas, consolidación con modos obligatorios ongoing/engaging/objective y, tras ongoing/engaging, las unidades enemigas enganchadas que aún no pelearon pelean (errata). 
- Pendiente: 13 Terrain en adelante.
- **13 Terrain (13.01–13.11.01)** — benefit of cover por modelo, Obscuring, Solid, detection range 15″: conformes. CORREGIDO: errata 13.09 (el terreno **ligero** o denso también oculta; antes solo denso) y 13.11.01 Gone to Ground (oculto + no totalmente visible por terreno denso → −3″ al detection range; antes no existía). Test: test/hidden11.test.js.
- **14.01–14.03 Objetivos** — leídos; marcadores 3″/5″, OC sumado por fase/turno, asegurados: ya implementados (terrain.js controlLevels/updateControl). Pendiente 14.04+, 15–25.
- **15 Estratagemas (15.01–15.12)** — texto/coste/ventanas de las 9 estratagemas núcleo conformes (Command Re-roll, Epic Challenge, Insane Bravery, Explosives, Crushing Impact, Rapid Ingress, Fire Overwatch, Smokescreen, Heroic Intervention, Counteroffensive); límites una por fase/una por unidad y CP adicional ya cubiertos. CORREGIDO: **15.09 Snap shooting** — los impactos con 6 ya NO son impactos críticos (combat.js `snapNoCrit` + attack.js). CORREGIDO: **15.10 Smokescreen** — además de la unidad SMOKE, da cobertura a unidades que no se ven totalmente por culpa de modelos de la unidad SMOKE (antes solo la propia unidad).
- LIMITACIÓN: Command Re-roll sobre tirada de peligro (hazard) no se ofrece (attack.js hazardRolls es síncrono).
- Pendiente: 16 Acciones en adelante.
- **16 Acciones** — condiciones de inicio (no en batalla, AIRCRAFT/FORTIFICATION, battle-shocked, OC 0/‘-’, enganchada salvo TITANIC, advance/fall-back, otra acción) y consecuencias (no dispara salvo TITANIC, no declara carga) conformes. CORREGIDO FAQ: si la unidad pasa a battle-shocked tras iniciar la acción deja de realizarla (no se completa; salvo reglas que permiten actuar en battle-shock).
- **17 MONSTER/VEHICLE, 18 Transportes** — mover a través de modelos, −1 impactar contra MONSTER/VEHICLE enganchado, BLAST (errata), modos de desembarco rapid/tactical/combat/assault/shock y emergency disembark: conformes. LIMITACIÓN: emergency disembark permite colocar modelos enganchados sin comprobar que sea imposible sin enganchar (errata 18.05, punto 2); pendiente.
- **19 Unidades adjuntas, 20 Reservas, 21 Surge/Fly, 22 Aura/Plunging, 23 Aircraft** — leídas y conformes. CORREGIDO 20.01.02: al final del último turno las unidades en reservas estratégicas se destruyen (sin disparar reglas de destrucción); antes quedaban vivas.
- Pendiente: 24 Core Abilities (24.01–24.34) y las 98 FAQ restantes.
- **24.01–24.23 Habilidades núcleo (ANTI, ASSAULT, BLAST, CLEAVE, CLOSE-QUARTERS, DEADLY DEMISE, DEEP STRIKE, DEVASTATING WOUNDS, EXTRA ATTACKS, FNP, FIGHTS FIRST, FIRING DECK, HAZARDOUS, HEAVY, HOVER, IGNORES COVER, INDIRECT FIRE, INFILTRATORS, LANCE, LETHAL HITS)** — conformes con la lectura (ANTI-NON-X, DEVASTATING con un solo modelo por herida crítica tras el daño normal, ANTI usa el menor Y aplicable). Duplicadas no acumulativas: ANTI/otros toman la mejor; sin popup de elección (poco impacto).
- **24.24–24.39** — Lone Operative, MELTA, ONE SHOT, PISTOL=CQ, PRECISION (+DW), PSYCHIC, RAPID FIRE, SCOUTS, STEALTH, SUSTAINED, TORRENT, TWIN-LINKED, DAMAGED: conformes. CORREGIDO **24.35 Super-Heavy Walker**: el motor tenía la regla antigua (D6 tras cruzar terreno >4″). Ahora, antes de mover, popup al jugador: ¿MOBILE hasta el fin del movimiento? (atraviesa terreno denso); si sí, al acabar D6: 1 = battle-shocked; modelos atraviesan modelos salvo TITANIC y terreno ≤4″. Popup `superHeavyMobile` en ui.js; test lote415 actualizado.
- **25 Muster Armies** — tamaños de batalla (Incursion 1000/2DP/2 mejoras/límite 2; Strike Force 2000/3DP/4/3) conformes en muster.js; pendiente verificar doble límite Battleline/Dedicated Transport y EPIC HERO=1.
- **25.03–25.04 Muster** — límite de unidades (doble Battleline/Dedicated Transport, EPIC HERO=1), mejoras (una por unidad, no repetidas, EPIC HERO no, Upgrades hasta 3 fuera del límite), apoyo obligatorio adjunto: conformes (muster.js).
- Secciones principales 04–25 auditadas. PENDIENTE: subapartados detallados del final del fichero (líneas ~2060–3219: 01.x–25.x), FAQ restantes y errata sueltas.
- **Subapartados 01.01–03.04 (líneas 2060–2420)** — leídos: splitting units (errata partición equilibrada), within/wholly within, as close as possible, automatic hits no críticos, re-rolls (2D6 completo, una vez), random D al asignar, ignore modifiers parcial, tokens, replacing models: conformes.
  - CORREGIDO 02.02.04 «tu unidad cura N heridas»: ahora herida a herida; si todos los modelos están enteros revive un modelo no CHARACTER con 1 herida (antes curaba solo a un modelo y no revivía). Op `heal.unitHeal` en effects.js.
  - CORREGIDO 02.04.01: arma sin característica S («-») cuenta como S 1 al herir (antes producía NaN → 5+).
  - CORREGIDO FAQ 03.03: la coherencia debe ser un único grupo contiguo (antes dos grupos separados a ≤9″ pasaban); unit.js inCoherency.
  - LIMITACIÓN: regainCoherency elige automáticamente qué modelos retirar (el jugador debería elegir).
- Pendiente: líneas 2420–3219 (resto de subapartados) y FAQ/erratas sueltas.
- **Subapartados 03.02, 04.01–04.03, 05.02–05.04, 07–09, 11.02.01, 12.04.01 (líneas 2420–2860)** — conformes: set-up fallido (unidad no seleccionada), grandes modelos, Hunter profiles, identical attacks, splitting melee, pass en la fase de lucha cuando todas las elegibles están a >5″, battle-shock sin duplicar tirada, Out of Phase, definiciones de ronda/turno/fase, Fight on Death (modelos presentes a todos los efectos).
  - CORREGIDO 04.03.04: una unidad que fue seleccionada para disparar pero no hizo ningún ataque NO cuenta como que ha disparado (tf.shot solo si hubo ataques).
  - CORREGIDO 19.02/05.02.01: contra una unidad adjunta se usa la mayor T entre los modelos *bodyguard* vivos (antes, la mayor de todos los modelos, incluidos líderes).
  - NO AUDITADO A FONDO: límites de modificación de características (Sv nunca 1+, Ld entre 4+ y 9+, T≥1, AP≤0…): el motor aplica los modificadores sobre la tirada, no sobre la característica; revisar en la fase de pulido.

### Habilidades núcleo de ficha (24.xx) y transporte dedicado
- Hallazgo: `rules.core` de las fichas no se traducía a ganchos del motor (Deadly Demise, FNP, Scouts, Stealth, Lone Operative, Deep Strike, Infiltrators, Fights First, Hover, Firing Deck estaban inertes). Corregido con `applyCoreAbilities` en roster.makeUnit. Test: test/core11.test.js.
- Firing Deck (24.14): `shoot` ahora llama a `firingDeck` para TRANSPORTs con unidad embarcada; las armas añadidas se retiran tras resolver.
- DEDICATED TRANSPORT sin unidad embarcada tras declarar formaciones: destruido (phase_misc.js).

### Líneas 3080–3219 (25.04 mejoras/Upgrades + índice) y Command Re-roll sobre hazard
- 25.04 (solo CHARACTER, EPIC HERO excluido, sin repetir mejora, Upgrade hasta 3): ya cubierto en muster.js.
- 15.02: las tiradas de peligro (hazard) ahora ofrecen Command Re-roll (`hazardRollsA`, usada en Hazardous, desembarco de combate/emergencia y Desperate Escape) antes de aplicar heridas mortales.

### Erratas/clamps
- Errata 18.05 pt.2 (desembarco de emergencia): un modelo solo puede quedar enganchado si no puede colocarse sin enganchar dentro de 6" del transporte (`preferUnengaged` en validateSetUp, muestreo de posiciones cada 0,5").
- Modificación de características: OC ≥ 0 aplicado en `ocOf`. Resto de límites (Sv/InSv, AP ≤ 0, tiradas ±1, etc.) ya se respetan por construcción en las tiradas; los modificadores de Ld actúan sobre la tirada, no sobre la característica.

### Elección de modelos retirados (03.03)
- Al recuperar coherencia en Fin de turno, el propietario elige qué modelo se retira (ask `selectModel` con `reason`; popup en ui.js; por defecto el último). Los modelos retirados siguen destruyéndose sin activar reglas de destrucción.

### Habilidades de ficha pendientes (lote A) y heridas mortales
- Nuevas: Psychic Hood (FNP 4+ vs psíquico), Enforcer (elegible para cargar tras Fall Back), Narthecium (cura D3+1). Test: test/lote_abil_a.test.js (Narthecium sin test directo).
- Heridas mortales 06.02: la selección de modelo sigue la jerarquía de la regla pero elige automáticamente entre modelos equivalentes (la función es síncrona y se invoca desde >120 sitios); limitación conocida, sin elección de jugador.

### Habilidades de ficha pendientes (lote B)
- Runes of the Blood God (FNP 4+ vs heridas mortales y psíquicos), Unflinching (repetir tests de battle-shock), Medicae Medi-packs (FNP 5+ mientras haya Medicae Servitor; sin test directo). Test: lote_abil_a.test.js.

### Habilidades de ficha pendientes (lote C)
- Auras "mientras una unidad amiga [KW] esté a Z" de este modelo, cada ataque cuerpo a cuerpo/a distancia suma +1 a impactar/herir" (p. ej. Daemon Lord of Khorne del Bloodthirster): efecto dinámico por unidad amiga con comprobación de distancia en cada ataque. Test: lote_abil_a.test.js (comprueba la instalación, no el cálculo de dados).

### Habilidades de ficha pendientes (lote D)
- "Los ataques de esta unidad [a distancia/cuerpo a cuerpo] (que apuntan a una unidad a ≤N") tienen [Lethal Hits | Devastating Wounds | Sustained Hits 1] (: non-MONSTER/VEHICLE)": Fury/Wrath of the Machine Spirit, Tactical Precision. Condición por distancia desde cualquier modelo de la unidad al objetivo y por palabras clave del objetivo. Test: lote_abil_a.test.js (comprueba instalación, no tiradas).

### Habilidades de ficha pendientes (lote E)
- Bring it Down! (repetir 1s a impactar/herir contra MONSTER/VEHICLE) y Heroic Example (repetir impactar mientras el modelo indicado esté vivo). Test: lote_abil_a.test.js (instalación).
- Pendientes de este tipo: "repetir UNA tirada de impactar/herir/daño" (Power of the Machine Spirit, Aquilon Optics): requiere contador por fase en el motor.

### Habilidades de ficha pendientes (lote F)
- "Repetir UNA tirada de impactar / herir / daño" para ataques a distancia (Power of the Machine Spirit; Aquilon Optics solo contra MONSTER/VEHICLE): se concede al inicio de la fase de disparo del propietario (`flags.freeRr`, mecánica ya existente con popup 'freeReroll') y se retira al inicio de la fase de carga. Solo cubre el turno del propietario (no Fire Overwatch en turno rival). Test: lote_abil_a.test.js.

### Habilidades de ficha pendientes (lote G)
- FNP condicional por modelo (Mutated Bodyguard, Ogryn Bodyguard): `flags.fnpDyn` por unidad; el modelo disparador/objetivo se identifica por palabra clave de modelo o por nombre. Limitación: si la ficha no da palabras clave a nivel de modelo (p. ej. NORK DEDDOG), el efecto no se activa; el test solo comprueba la instalación.
- Auras +1 T / +1 A / Ld (Great Unclean One, Skarbrand, Lesk's Heroes) NO implementadas: requieren un gancho de modificación de características en el motor (T/A/Ld por modelo con auras), pendiente.

### Gancho de Toughness con auras (lote H)
- Nuevo gancho `unit.flags.tBonusFn(modelo)` sumado a la T del defensor al herir (attack.js, resolveAttackDice). Aura "Daemon Lord of Nurgle" (Great Unclean One: +1 T a unidades amigas PLAGUE LEGIONS a ≤6"). Test con distancia dentro/fuera en lote_abil_a.test.js. Pendiente: aplicar el mismo gancho a otros usos de T (p. ej. ataque de Tank Shock/Deadly Demise no lo usan), +1 A (Skarbrand) y Ld (Lesk's Heroes).

### Gancho de Ataques con auras (lote I)
- Nuevo gancho `unit.flags.aBonusFn(modelo, arma)` sumado a la A de armas cuerpo a cuerpo antes de [RAPID FIRE]/BLAST (combat.js). Aura "Rage Embodied" (Skarbrand: +1 A melee a unidades amigas BLOOD LEGIONS a ≤6"). Test dentro/fuera en lote_abil_a.test.js. Pendiente: +1 Ld / repetir tests (Lesk's Heroes).

### Lesk's Heroes (lote J)
- Implementada solo la parte «repetir tests de battle-shock y de Liderazgo» (flag rrLeadership). La parte «Add 1 to the Leadership characteristic» NO se aplica: en 11e mejorar Ld es restar (24/«When Modifying Characteristics») y el texto literal «add 1» es ambiguo (sumar empeoraría el Ld). Pendiente de decisión por la filosofía del diseño/FAQ.

### Estratagemas sin automatizar (lote A)
- Kill Shot, Pick Them Off y Righteous Vengeance ahora se parsean a efectos (repetir tiradas condicionadas por estado de fuerza del objetivo/atacante). Test: stratA.test.js (comprueba el parseo; no simula tiradas).
- De las 418 restantes, ~28 son «cada vez que un modelo de tu unidad…» con condiciones únicas (marcadores de objetivo de destacamento, Pile-in/Consolidación ampliadas, etc.); requieren ganchos específicos por destacamento.

### Estratagemas sin automatizar (lote B)
- Warding Salvoes (repetir herir si el objetivo está en rango de objetivo), Hyperferocity (repetir 1s; todas si hay TYRANIDS amigos a ≤6" del objetivo), Close-Quarters Barrage (+1 S y AP a distancia contra unidad a ≤12"). Test: stratA.test.js (parseo; no simula tiradas).
- Omitidas por depender de estados de destacamento sin modelar: Codex Discipline («auspex scanned»), Ranger Tactics («assailed unit»), Entrophasic Aura Targeting («unravelling»).

### Estratagemas sin automatizar (lote C)
- Unmatched Fortitude, Lancebreaker, Flawless Construction, Unyielding Forms (−1 a herir si la F del ataque supera la R de tu unidad; condición S>T ya existente) y Forewarned (−1 a impactar y −1 a herir contra tu unidad). Test: stratA.test.js (parseo).
- Siguen sin parsear (requieren ganchos nuevos): Baleful Halo / Bulwark Imperative (varias unidades objetivo), invulnerables y FNP condicionados al estado del destacamento (Hallowed Ground, Synapse Range, Boon of Blood), Implacable Guardians (−1 Daño por asignación), Selfless Bodyguard, Displacer Field.

### Estratagemas sin automatizar (lote D)
- Outcast Ambush (armas a distancia con [IGNORES COVER] y [RAPID FIRE 1], +1 AP). Test: stratA.test.js (parseo).
- No parseables sin ganchos nuevos (frases adicionales): Righteous Blows/Secure Biomass/Dark Harvest (battle-shock al destruir, críticos de HARVESTER, varias unidades), Battle Drill Recall (Remained Stationary), Swarm-Guided Salvoes/Fate Inescapable (ignorar modificadores / Crítico a herir mejora AP), FNP/invulnerables condicionados (Rapid Regeneration, Ablative Carapace, Blessing Of Burning Blood).

### Estratagemas sin automatizar (lote E)
- «Select one enemy unit within X" of and visible to your model» (modelo en vez de unidad) ahora se parsea: Presentiment Of Dread (selección + test de battle-shock −1). Test: stratA.test.js.
- Análisis de las 418 restantes: 14 mencionan test de battle-shock (muchas con efectos extra: suprimido, mortales, destruidos), 10 «ignorar modificadores», 6 FNP, 4 invulnerables, 3 multi-unidad; todas con cláusulas específicas de destacamento. Siguiente paso razonable: ganchos genéricos para «battle-shock al destruir», «unidad suprimida» y FNP/invulnerable condicionados.

### Revisión de tests legacy 10e
- Se ejecutaron los 186 tests de test/legacy_10e (copiados temporalmente con rutas corregidas): fallan todos, como cabe esperar, porque verifican datos/reglas de 10e (fichas, costes de estratagemas, habilidades de esa edición). Muestra revisada (lote152 fnpDyn, lote134 Rites of Battle −1 PC, etc.): discrepancias de datos 11e, no fallos del motor. Se mantienen en cuarentena; no aportan cobertura 11e.

### Habilidades de ficha pendientes (lote K)
- Estáticas simples con soporte de viñetas: «This unit has Stealth», «has MOBILE», «+1 T» (Sanguinary Priest), «puede repetir tiradas de avance/carga» (Murderfang, Baal Predator, Captain in Terminator Armour), «+1 a avance y carga» (Captain with Jump Pack). Se aplican solo si TODAS las líneas de la habilidad son reconocidas (no hay aplicación parcial). Test: lote_abil_a.test.js.

### Habilidades de ficha pendientes (lote L)
- Repetir 1s a impactar/herir contra CHARACTER (Calgar's Champion, Trophy Taker, Champion of the Kingsguard), +1 A y +1 S cuerpo a cuerpo (Crusade of Wrath), [Lethal Hits: non-Vehicle] (Vivispectral Analysis Targeting), +1 S contra enemigos a ≤9" (Close-quarters Firestorm). Test: lote_abil_a.test.js (comprueba instalación; no simula tiradas).

### Habilidades de ficha pendientes (lote M)
- Rango de detección −3" (Eliminator Squad Chameleoline Cloaks, Kayvaan Shrike Trifold Path, con Stealth en viñetas) vía `mods.detectionRange`; efectos tras cargar: Vanguard Assault ([LETHAL HITS] melee) y Thunderous Charge (+1 S, +1 D melee). Test: lote_abil_a.test.js.

### Habilidades de ficha pendientes (lote N)
- Macharius Battlefield Control (repetir 1s a impactar a distancia dentro de rango de objetivo controlado), Malcador Rugged Reliability (AP −1 peor contra ataques a distancia al modelo), Valdor Power Overload (repetir daño vs MONSTER/VEHICLE). Test: lote_abil_a.test.js (instalación; no simula tiradas).

### Habilidades lote O
- Rapid Disembarkation (Impulsor / Anathema Psykana Rhino): al terminar un avance del transporte, unidades embarcadas pueden hacer desembarco de choque (reutiliza `flags.disembarkAs`). Test en lote_abil_a (abil_o). Suite completa OK.

### Habilidades lote P
- Neutronium Cascade Mine (VENATARI WITH KINETIC DESTROYERS): al inicio de cualquier fase (Mando/Movimiento/Disparo/Carga/Combate) se puede elegir un enemigo a 3", 1D6, 2+: D3 heridas mortales (2D3 si VEHICLE/MONSTER). Test abil_p (lote_abil_a) comprueba que causa heridas.
- Comprobado que Finest Hour y Narthecium ya estaban automatizadas (la lista JSON está desactualizada).

### Habilidades lote Q
- Unstoppable Champion (WATCH CAPTAIN ARTEMIS): el texto con viñeta no casaba con el patrón de revivir; normalizado. Al final de la fase tirada D6 2+, vuelve con 3 heridas, desenganchado. Una vez por batalla (etiqueta «Once per battle»). Test abil_q verifica el registro (2+, 3 heridas); no simula la tirada.

### Habilidades lote R
- Fire Support (RAZORBACK): tras disparar, el jugador elige un enemigo alcanzado; las unidades ADEPTUS ASTARTES desembarcadas de este transporte este turno repiten tiradas de herida contra él hasta fin de fase. Test abil_r comprueba que se aplica el efecto; no simula tiradas.

### Habilidades lote S
- Blackstar Cluster Launcher (CORVUS BLACKSTAR): al terminar un movimiento normal se puede elegir un enemigo sobre el que se ha pasado, 6D6, 1 herida mortal por cada 4+ (reutiliza el mecanismo de movedOver). Test abil_s comprueba que causa heridas.

### Habilidades lote T (+ corrección de datos de transporte)
- Mount Up! (STORMLORD): al final de la fase de Movimiento rival, si no hay embarcados, se puede embarcar una unidad ASTRA MILITARUM INFANTRY (no ARTILLERY) a ≤6" no enganchada. Test abil_t.
- **Fallo de datos corregido (roster.parseCapacity):** 111 TRANSPORT no tenían capacidad porque el texto «transport capacity of …» está en una habilidad sin nombre de la ficha 11e y no en `equipped`. Ahora se lee también de rules.abilities. Quedan sin capacidad por texto no estándar o ausente: DEVILFISH, TIDEWALL (3), YNNARI RAIDER/VENOM, MINOTAUR, VENDETTA GUNSHIP (pendiente de revisar a mano).
- Suite completa OK tras el cambio.

### Lote U: capacidad de transporte (revisión)
- DEVILFISH, TIDEWALL (3) y YNNARI RAIDER/VENOM: capacidad ahora cargada (apóstrofo tipográfico ’ normalizado en texto y palabras clave; en Ynnari el encabezado está en el nombre de la habilidad). Test abil_u: Devilfish 12 admite Fire Warriors y excluye BATTLESUIT; Venom 6 admite Wyches.
- Siguen SIN capacidad por falta de texto en la ficha: MINOTAUR y VENDETTA GUNSHIP (Astra Militarum). No se inventa: pendiente de fuente literal (wahapedia 11e por curl). Tidewall Shieldline: variante «22 con Tidewall defence platform» no modelada (usa 11).

### Habilidades lote V
- Death Visions of Sanguinius (DEATH COMPANY CAPTAIN): si el modelo muere en la fase de Combate por los ataques de una unidad enemiga, al terminar esta de combatir se puede tirar D6 (+2 si estaba trabado con una unidad enemiga WARLORD; se considera también si la unidad atacante lo es): 2-3 D3 MW, 4-5 3 MW, 6+ D3+3 MW. Test abil_v comprueba que el atacante sufre heridas.
- MINOTAUR y VENDETTA GUNSHIP (capacidad de transporte): wahapedia 11e (curl) no muestra la ficha («no cumple los criterios de selección»), por lo que no hay texto literal; no se inventa. Siguen sin capacidad.

### Habilidades lote W
- Combat Embarkation (REPULSOR): tras seleccionar objetivos de carga enemiga, una unidad ADEPTUS ASTARTES desenganchada objetivo de la carga y con todos sus modelos a ≤3" puede embarcar. Nueva mecánica de motor: `g._chargeReselect` hace que phase_fight.resolveCharge vuelva a pedir objetivos de carga al cargador («that enemy unit can then select new charge targets»), con los objetivos aún válidos. Test abil_w (embarca + marca re-selección); la re-selección en sí no tiene test de flujo completo.
- Nota: Emergency Combat Embarkation (Repressor, Sororitas) no incluye esa frase en su texto y mantiene el comportamiento anterior (carga fallida si todos los objetivos embarcan).

### Habilidades lote X
- Purgatus Quarry (WATCH MASTER): al inicio de la primera ronda se elige (o no) una unidad enemiga como presa; los ataques de la unidad contra ella repiten tiradas de herida de 1; al destruirse la presa se elige otra. Test abil_x (elección inicial y sustitución al destruir). No comprueba la repetición de tiradas en combate.

### Habilidades lote Y
- Support Vehicle (TROJAN SUPPORT VEHICLE): en tu fase de Mando se elige un VEHICLE ASTRA MILITARUM a ≤3"; recupera hasta D3 heridas y repite tiradas de impacto de 1 hasta tu próxima fase de Mando; cada unidad solo una vez por fase de Mando. Test abil_y (cura + efecto). Limitaciones: se elige la unidad (no el modelo) y no se modela la exclusión mutua con Omnissiah's Blessing del Regimental Enginseer.
- Revisión: Remorseless Barrage ya tenía coincidencias previas en unitabil.js; Earthshaker Rounds («shaken») y Desiccation Conduit (Contagion Range) siguen pendientes.

### Habilidades lote Z
- Earthshaker Rounds (EARTHSHAKER CARRIAGE BATTERY): tras disparar, una unidad INFANTRY alcanzada con el earthshaker cannon queda «shaken» hasta el final del próximo turno rival: −2" a Move, −2 a tiradas de Advance y de carga (flags.shaken, moveBonus, advBonus, chargeMod; se deshace al expirar con duración endOppTurn). No se apila sobre una unidad ya shaken. Test abil_z comprueba los tres modificadores; no prueba la expiración.

### Habilidades lote AA
- Desiccation Conduit (DEATH GUARD CHAOS LORD): al final de cada turno, por cada unidad enemiga dentro del Contagion Range (players[owner].nurgle.range(), 3"/6"/9" según ronda y modificadores) se tira D6; con 4+ sufre D3 heridas mortales. Test abil_aa (con rango forzado a 6"); no prueba el rango real por ronda ni que solo cuente la distancia a este modelo concreto (se usa la unidad).

### Habilidades lote AB
- Brutal Disciplinarian (COMMISSAR GRAVES ON FOOT): una vez por turno, al inicio de cualquier fase, se puede elegir una unidad ASTRA MILITARUM INFANTRY de más de un modelo en Battle-shock a ≤12"; se destruye un modelo (el de menos heridas; el motor elige, la regla no da elección al jugador sobre cuál) y deja de estar en Battle-shock. Test abil_ab (incluye «una vez por turno»). Se pregunta al jugador (popup useUnitAbility, por defecto no).

### Habilidades lote AC
- Virulent Blessing (ROTIGUS): al inicio de la fase de Combate se puede elegir un enemigo a ≤24" y visible; hasta el final de la fase los ataques de modelos PLAGUE LEGIONS asignados a esa unidad tienen +1 al Daño (def.dmg con condición por atacante). Test abil_ac comprueba el efecto y la condición; no hace el combate completo.

### Habilidades lote AD
- Sacrificial Dagger (MASTER OF POSSESSION): una vez por fase, al ser elegido para disparar o combatir, puede usarla (popup, por defecto no): su unidad sufre 1 herida mortal y hasta el final de la fase sus ataques psíquicos (armas con [PSYCHIC]) tienen +1 a impactar y +1 a herir. Test abil_ad (herida mortal, efecto, una vez por fase); no tira ataques psíquicos reales.

### Habilidades lote AE
- Termite Assault (TERRAX-PATTERN TERMITE, texto 11e): empieza en reservas estratégicas (phase_misc acepta ahora el texto 11e con viñeta), ingress en su primer movimiento, y las unidades embarcadas desembarcan al colocarse a MÁS de 8" de enemigos (flags.termiteDist=8; antes el motor usaba 9" del texto 10e para el otro Termite). Test abil_ae solo comprueba el flag y la distancia; no simula el despliegue ni el desembarco forzado. Pendiente: «must make a disembark/assault disembark move» obligatorio (hoy el desembarco sigue siendo opcional como el ingress existente) y la variante «Assault disembark».

### Habilidades lote AF
- Termite Assault (11e), desembarco obligatorio: al colocarse el transporte por ingress (`unitSetUp` con movedKind 'ingress'), todas las unidades embarcadas desembarcan automáticamente con `disembarkMove` (que ya aplica >8" de enemigos). Test abil_af con disembarkMove simulado (no ejecuta la colocación real). Limitación: si una unidad no puede colocarse, el resultado depende de disembarkMove (la regla no lo cubre) y no se distingue el modo «assault disembark» explícitamente.

### Habilidades lote AG
- Demi-company Commander (LIEUTENANT): cuando un CAPTAIN amigo usa Strategic Acumen, el LIEUTENANT puede usar esta habilidad (popup) y la doctrina elegida queda activa para su unidad hasta el inicio de tu próxima fase de Mando. Mecánica nueva: Strategic Acumen emite el evento `doctrineSelected` (unidad, doctrina, nombre de habilidad). Test abil_ag (copia la doctrina; no la copia si quien la usa no es CAPTAIN). Solo cubre Strategic Acumen (no Masterful Tactician ni otras fuentes de doctrina).

### Habilidades lote AH
- Bloody Fury (CHAOS TERMINATORS): parte 1 permanente: ataques a distancia contra el objetivo más cercano elegible repiten tiradas de impacto (atk.rr con cond.closest). Parte 2: al declarar carga (evento beforeChargeRoll) se puede usar (popup, por defecto no): repite la tirada de carga (flags.rrCharge) y el movimiento de carga debe terminar enganchado con el objetivo de carga más cercano (nueva comprobación en phase_fight.resolveCharge, flags.chargeMustClosest; se limpia al fin de fase). Test abil_ah (instalación y flags); la comprobación del objetivo más cercano en un movimiento de carga real no tiene test dedicado.

### Habilidades lote AI
- Death Befitting An Officer (LEMAN RUSS COMMANDER): el patrón existía pero no casaba con el texto actual (viñeta tras «roll one D6:»), por lo que NO estaba instalada; normalizada. Ahora flags.sofOnDeath=2 y sofOnlyAttacker (dispara tras ser destruido solo contra el atacante, usando combat.shootOnDeath).
- Explosive Death (MALCADOR INFERNUS): al ser destruido, 3+ para no retirarlo y disparar con su inferno gun tras los ataques del atacante, como si tuviera todas sus heridas, y luego retirarlo. Nuevo en combat.shootOnDeath: flags.sofWeaponRe (filtro de arma) y flags.sofFullWounds (heridas completas durante el disparo). Test abil_ai comprueba solo la instalación de flags; el disparo tras la muerte no tiene test de flujo completo.

## Lote AJ — barrido de viñetas (•)
- Barrido: 240 habilidades con viñeta en las fichas; 70 se instalaban. Ahora `install()` prueba el texto literal y, si ningún patrón lo instala, reintenta con las viñetas aplanadas (`: •`→`: `, `•`→espacio): 167/240 instaladas (TIMED también reintenta aplanado). Las 76 restantes tienen patrón aún inexistente (pendientes, ver /tmp/sweep_after2).
- Los manejadores existentes que dependen de viñetas (p. ej. Bestial Fury, Power of the Machine Spirit) siguen recibiendo el texto literal primero.

## Lote AK — Bolter Discipline y Full-throttle Assault
- Bolter Discipline (Intercessor Squad): +1 a impactar a distancia si la unidad o el objetivo están a alcance de un objetivo (cond `objEither`).
- Full-throttle Assault (Outrider Squad): tras cargar, Thunder Hammer +1 a impactar y [Sustained Hits 1]; resto de armas de melé +1 D y [Sustained Hits 1].
- Test abil_ak comprueba la instalación y las condiciones, no tiradas completas.

## Lote AL — Rokkit Charge y Purgation Run
- Rokkit Charge (Stormboyz): al ser seleccionada para luchar tras cargar, popup opcional; +1 A y +1 S en melé y [Hazardous] hasta fin de fase.
- Purgation Run (Land Speeder): tras disparar, popup opcional; movimiento normal de D6" y no puede declarar carga este turno (`tf.noCharge`). Usa `surgeMove` del motor para el movimiento.
- Test abil_al comprueba efectos y flags (movimiento simulado), no la colocación real.

## Lote AM — Righteous Fury (Captain Titus)
- Popup opcional al ser seleccionado para luchar: +1 S en melé hasta fin de fase; al terminar de luchar cura D3 heridas, o 2D3 si el modelo destruyó un modelo enemigo esa fase (se detecta con `modelDestroyed` + `curAttacker`).
- La herida curada se aplica al primer modelo herido de la unidad (Titus es un solo modelo). Test abil_am con destrucción simulada.

## Lote AN — Mobbed (Beast Snagga Boyz)
- Al terminar un movimiento de carga, cada unidad enemiga MONSTER/VEHICLE en contacto hace una tirada de battle-shock con -1 (-2 si la unidad tiene 13+ modelos). Automático, anunciado por popup; si falla se dispara `battleShockFailed`.
- Test abil_an: solo tira el Rhino, no la infantería (el engagedWith del test es simulado).

## Lote AO — Cunning Hunters y Haywire Mine
- Cunning Hunters (Grey Hunters): en la fase de lucha, si la unidad está a alcance de un objetivo, melé +1 S y +1 AP (condición evaluada en cada ataque con `inObjectiveRange`).
- Haywire Mine (Incursor Squad): al inicio de tu fase de disparo, popup opcional; elige unidad enemiga visible a 6", D6 con 2+ → D3 heridas mortales (2D3 si VEHICLE).
- Tests abil_ao: efecto instalado y tirada de Haywire contra un Rhino (repite hasta obtener 2+); no comprueba el cálculo real de alcance de objetivo.

## Lote AP — Armoured Spearhead y Fervour of the Ancients
- Armoured Spearhead (Sicaran): se reconoce la variante «can re-roll one: hit/wound/damage roll» y reutiliza `freeRr` (una repetición gratuita de impactar/herir/daño por fase de disparo).
- Fervour of the Ancients (Venerable Dreadnought): las unidades SPACE WOLVES amigas a 6" suman +1 a la tirada de avance y +1 a la de carga; se calcula al tirar y se retira al final de la fase (`advRollBonus`/`chargeMod`).
- Test abil_ap: flags y limpieza, no el cálculo de distancias en un tablero real.

## Lote AQ — Swift Onslaught, Impenetrable Defence y High-speed Carnage
- Swift Onslaught (Blade Champion): «This unit can: re-roll advance rolls / charge rolls» → el manejador de viñetas estáticas acepta la cabecera «this unit can:» (flags advReroll y rrCharge).
- Impenetrable Defence (Custodian Guard Sodality): [Sustained Hits 1] contra no-MONSTER/VEHICLE si la unidad o el objetivo están a alcance de un objetivo (`objEither`).
- High-speed Carnage (Warbikers): tras cargar, melé +1 S y +1 D.
- Test abil_aq: instalación y condiciones. Mobile Hunter (Pallas) ya se instalaba por el patrón de Purgation Run.

## Lote AR — Tactical Mainstay; Veiling Smoke / Swift Ruin verificadas
- Tactical Mainstay (Intercessor Squad): activa `actionWhileEngaged`, `actionWhileShocked` y `shootAfterAction` (flags que ya consumía `canStartAction`/`startAction`).
- Veiling Smoke (Rhino) y Swift Ruin (Venatari): no necesitan instalador; `strat.js` ya resuelve «You can target this unit with the X stratagem, regardless of any other uses… That use is -1 CP» leyendo el texto de la ficha (comprobado con regex sobre el texto aplanado). No hay test de coste real con estratagema.

## Lote AS — Data-severed (Cybernetica Datasmith)
- Si no hay modelos KASTELAN ROBOT en la unidad (ni en la unidad adjunta), pierde VEHICLE y gana INFANTRY; se reevalúa en cada inicio de fase/turno, movimiento y destrucción.
- Test abil_as solo cubre el caso sin Kastelan (queda INFANTRY, sin VEHICLE). La reversión al adjuntar Kastelan Robots no está probada con una unidad real: la detección usa el nombre de la unidad adjunta.

## Lote AT — Thunderhawk Cluster Bombs y Bomb Squig (una ficha)
- Thunderhawk Cluster Bombs: al terminar un movimiento normal/avance en tu fase de movimiento, popup opcional; elige una unidad enemiga sobrevolada (`flags.movedOver`) y tira 6D6: cada 3+ = 1 herida mortal.
- Bomb Squig (Kommandos / Squighog Boyz): reutiliza el instalador de Bomb Squigs con una sola ficha (la anterior tenía dos); D6 3+ → D3 heridas mortales a una unidad visible a 12".
- Test abil_at: cubre ambos con unidades simuladas; la selección real de sobrevolados depende de phase_move.

## Lote AU — Bladeguard (Bladeguard Veteran Squad)
- En la fase de lucha, al ser seleccionada para luchar o cuando una unidad enemiga trabada con ella es seleccionada para luchar, popup de elección (`chooseAbilityOption`): +1 a impactar en melé, -1 a impactar a los ataques contra la unidad, o ninguna; dura hasta el final de la fase.
- CORREGIDO (Lote MM, sin aproximación): nuevo evento `meleeTargeted` (attacker, unidad objetivo), disparado la primera vez que una unidad elige a otra como objetivo de ataques cuerpo a cuerpo en su activación, antes de resolverlos; Bladeguard ofrece la opción en ese momento. Test abil_au.

## Lote AV — Bust 'Em (Wartrakks)
- Tras disparar, la unidad enemiga alcanzada (elegida con popup si hay varias) queda «busted» hasta el final del turno; los ataques de unidades SPEED FREEKS amigas contra ella tienen [Lethal Hits] (efecto condicional sobre las unidades SPEED FREEKS presentes al instalar).
- Test abil_av comprueba la condición antes/después de disparar; no cubre unidades SPEED FREEKS que lleguen después de la instalación.

## Lote AW — Special-issue Optics and Ammunition (Eliminator Squad)
- Al ser seleccionada para disparar, popup de elección: ataques a distancia con [Ignores Cover] esa fase, o una unidad enemiga a 24" gana +6" de alcance de detección (`mods.detectionRange`) hasta que la unidad haya disparado (se restaura en `afterShooting`), o ninguna.
- Test abil_aw cubre ambas ramas. El efecto sobre la detección depende de que el motor lea `mods.detectionRange` al decidir visibilidad.

## Lote AX — Unyielding Ancient (Venerable Contemptor Dreadnought)
- No se instalaba porque EV_REVIVE no admitía «unengaged and with 3 wounds remaining». Ahora acepta «and with». Con ello se reconoce: al final de una fase en la que el modelo es destruido, D6 con 2+ → vuelve a colocarse lo más cerca posible, sin trabar y con 3 heridas.
- Una sola comprobación por fase aunque el modelo se destruya más veces en esa misma fase. Test abil_ax comprueba el registro de la revivición (`endPhaseGains`), no la recolocación real.
- Covert Stealth Team (Gaunt's Ghosts) ya se instalaba como evento tras el aplanado de viñetas; sin test específico de su movimiento.

## Lote AY — Finderz Keeperz y Krushin' Impetus
- Barrido de viñetas: 190/240 instaladas (quedan 50; lista regenerable con /tmp/sweep.js).
- Finderz Keeperz (Flash Gitz): +1 AP a distancia si la unidad o el objetivo están a alcance de un objetivo (`objEither`).
- Krushin' Impetus (Warboss in Mega Armour): al terminar una carga, popup opcional; elige unidad enemiga trabada y tira un D6 por cada modelo propio trabado con ella (2" H); cada 3+ = 1 herida mortal.
- Test abil_ay: instalación y tirada (1 modelo trabado). No cubre múltiples modelos.

## Lote AZ — Sword of the Throne (Blade Champion)
- Al inicio de la batalla (primera ronda) se elige una unidad enemiga como marca (popup si hay varias); los ataques de los modelos de esta fuente contra la marca tienen +1 a herir. Si la marca es destruida (`unitDestroyed`), se elige una nueva.
- Test abil_az cubre la marca y el cambio de marca. Sin aproximación: el texto dice «at the start of the first battle round»; si la unidad aparece cuando ese momento ya pasó, no elige marca hasta que muera la primera (literal).

## Lote BA — Tactical Fluidity y corrección de Purgation Run
- Tactical Fluidity (Captain in Phobos Armour): tras disparar, si está sin trabar, popup opcional con movimiento Normal de hasta D6"; al final de la fase de lucha del oponente, si está trabado, popup opcional con movimiento de retirada de hasta 6" (ambos con `runMove`).
- CORRECCIÓN: Purgation Run (lote AL) usaba `surgeMove` (que avanza hacia el enemigo más cercano); ahora usa un movimiento Normal real (`runMove 'normal'`), como pide la ficha. Test abil_al actualizado.
- Test abil_ba con `runMove` simulado (comprueba tipo y distancia máxima).

## Lote BB — Saturation Volleys (variante) y revisión de surgeMove
- Saturation Volleys (Sagittarum Custodians Sodality): el patrón existente solo reconocía «select one enemy unit (excluding monsters and vehicles)»; ahora acepta también «you can select one enemy non-MONSTER/VEHICLE unit … suppressed until the start of your next turn» (con viñeta aplanada).
- Revisión de `surgeMove` usado como «movimiento normal»: corregidos Implacable Vanguard (normal 6") y Righteous Awareness (normal D6") para usar `runMove 'normal'`. El resto de usos de `surgeMove` en unitabil.js corresponden a fichas que dicen «surge move» (comprobado por el texto del popup adyacente; sin revisar ficha por ficha).
- Tests: abil_bb; lote403 actualizado a `runMove`.

## Lote BC — High Marshal (Helbrecht) y Forward Assault Warsuit (Invictor)
- High Marshal: al inicio de la fase de lucha, popup opcional; elige una unidad enemiga trabada y tira D6: 2-3 → D3 heridas mortales, 4-5 → 3, 6+ → D3+3 (1 no hace nada).
- Forward Assault Warsuit: al inicio de la batalla se elige (opcional según ficha; aquí se elige siempre una marca) una unidad enemiga; los ataques de la unidad contra la marca repiten tiradas de herir de 1; si la marca muere se elige otra.
- Test abil_bc cubre ambas. CORREGIDO (Lote MM): la elección de la marca de Forward Assault Warsuit es opcional (popup; test abil_bc2); la marca de reemplazo es obligatoria, como dice el texto.

## Lote BD — For the Khan! y Divinator-class Auspexes
- For the Khan! (Kor'sarro Khan): ataques a distancia con [Assault] y de melé con [Lance] (la ficha no lleva punto tras la primera viñeta, por eso no se instalaba).
- Divinator-class Auspexes (Incursor Squad): cuando una unidad ADEPTUS ASTARTES amiga es seleccionada para disparar, popup opcional; elige unidad enemiga visible a 18" que queda «escaneada» hasta el final de la fase: los ataques a distancia contra ella repiten tiradas de impacto de 1. La ficha no indica duración; se aplica hasta el final de la fase.
- Test abil_bd.

## Lote BE — Spear of Chogoris, Dat's Our Loot y Primarch of the XIII
- Spear of Chogoris (Suboden Khan): el texto con viñetas no llegaba al manejador existente (`txN` leía `a.text` sin aplanar); ahora se aplana (sin afectar a otros manejadores: solo había dos usos de «•» en esa región).
- Dat's Our Loot (Lootas): ataques a distancia repiten tiradas de impacto de 1; si el objetivo está a alcance de un objetivo, repiten cualquier tirada de impacto.
- Primarch of the XIII (Roboute Guilliman): unidades ADEPTUS ASTARTES amigas a 6" repiten tiradas de impacto y de herir de 1 (condición dinámica por distancia).
- Barrido de viñetas: 199/240 instaladas antes de este lote (ver sweep_after6 para el nuevo recuento). Test abil_be.

## Lote BF
- Moment Shackle (Trajann Valoris): elección por fase (hacha +3 A / salvación invulnerable 3+) con popup; Hacha del Vigilante limitada por nombre de arma.
- The Betrayer (Khârn): al final de la fase de carga, si está sin trabar, tirada de Battle-shock y destrucción de un bodyguard si falla.
- Test abil_bf; suite completa sin fallos.

## Lote BG
- Fiery Conviction (Junith Eruita): el manejador existía pero su regex no admitía `•` ni la coma; corregido, ahora se instala.
- Workshop (Mekboy Workshop): al final de la fase de Movimiento, cada vehículo ORKS amigo a 6" recupera D3 heridas, una vez por turno.
- Test abil_bg (instalación); suite completa sin fallos.

## Lote BH
- Mad Dok (Mad Dok Grotsnik): en tu fase de Mando elige una unidad ORKS INFANTRY a 6" y cura 3 heridas, o (si todos sus modelos tienen sus heridas iniciales) revive un modelo CHARACTER.
- Faithful Cenobytes (Chaplain Grimaldus): si Grimaldus es destruido, los Cenobyte Servitors restantes también lo son. (La capacidad de transporte 0 no está modelada.)
- Test abil_bh: la rama de Cenobytes se salta porque la unidad por defecto solo trae a Grimaldus; solo se comprueba que Mad Dok no falla en la fase de Mando. Suite completa sin fallos.

## Lote BI
- Keep Huntin'! (Beastboss y Beastboss on Squigosaur): al inicio o final de su movimiento, una unidad BEAST SNAGGA a 6" deja de estar en battle-shock y queda riled up hasta el inicio de tu próximo turno (patrón de Get Back in Da Race).
- Drive-by Skorchin' (Warbuggies): en tu fase de Movimiento, una unidad enemiga visible a 6" (sin MONSTER/VEHICLE) no puede ser objetivo de Fire Overwatch hasta el final del turno (flag noOverwatch, que Fire Overwatch ya respeta).
- Test abil_bi: instalación de las tres y flag noOverwatch aplicado. Suite completa sin fallos.

## Lote BJ
- Madcap Artillery (Mek Gunz): tras disparar, si todas las armas a distancia son la misma, la unidad enemiga alcanzada queda wobbled (Bubblechukka: sus objetivos tienen beneficio de cobertura mientras ataca; combat.js), zapped (Kustom Mega-kannon: -1 Ld), smashed (Smasha Gun: -2" M) o grounded (Traktor Kannon: solo marcador) hasta el inicio de tu próximo turno. NO modelado: las fichas Grot Crew; el efecto de grounded (no puede Take to the Skies) no tiene regla asociada en el motor.
- Test abil_bj: smashed aplica -2" M, sigue durante el turno rival y expira al inicio de mi turno. Suite completa sin fallos.

## Lote BK
- Terminatus Assault (Deathwatch Terminator Squad): repetir tiradas de carga; tras su carga, cada unidad enemiga trabada hace battle-shock (-1 si no es IMPERIUM/CHAOS).
- Reap a Terrible Tally (Aquilon Terminators): repetir impactos y heridas de 1 contra INFANTRY.
- Inner Circle (Deathwing Knights): ataques contra la unidad -1 D (def.dmg). La exclusión del ardid Tactical Dreadnought Fortitude solo deja la marca u.flags.noTacDreadFortitude; ese ardid no existe en strat.js, así que no se aplica nada más.
- Corrección de patrón: cond.kw de condOk debe ser un array.
- Test abil_bk: instalación y ops; no simula combates. Suite completa sin fallos.

## Lote BL
- Stand Vigil (Sentinel Guard Sodality): [Lethal Hits: non-Monster/Vehicle] si la unidad o el objetivo están en rango de un objetivo (cond objEither + notKw).
- Indomitor Doctrines (Indomitor Kill Team): ataques a distancia contra la unidad elegible más cercana +1 S; cuerpo a cuerpo +1 S si cargó este turno.
- Fortis Doctrines (Fortis Kill Team): +1 al impacto contra unidades por debajo de su fuerza inicial; +1 a herir además si están a la mitad o menos.
- Test abil_bl: instalación y creación del efecto; no simula combates. Suite completa sin fallos.

## Lote BM
- Prophet of da Great Waaagh! (Ghazghkull Thraka): aura 6" sobre unidades ORKS amigas (incluida la propia): ataques cuerpo a cuerpo +1 a impactar y +1 a herir.
- Clever Know-wotz (Mek): al inicio o final de su movimiento, un modelo VEHICLE ORKS (no AIRCRAFT/TITANIC) a 3" recupera D3 heridas y sus ataques tienen +1 a impactar hasta el inicio de tu próxima fase de Movimiento.
- Decisión de ambigüedad: Prophet se aplica también a la propia unidad de Ghazghkull ("friendly ORKS unit within 6" of this unit" incluye a la propia).
- Test abil_bm: instalación y aura sobre una unidad de Boyz; Clever Know-wotz solo se comprueba su instalación. Suite completa sin fallos.

## Lote BN
- Martial Warrior (Aun'Shi): al ser seleccionado para luchar elige Direct Grace [PRECISION], Forceful Strike [DEVASTATING WOUNDS] o Whirling Stance [SUSTAINED HITS 2] para Fidelity durante esa fase (popup chooseAbilityOption).
- Elemental Ensnarement (Stonesinger): al final de tu fase de Combate, si no está en battle-shock, D6 (1 = battle-shock); elige una unidad enemiga MONSTER/VEHICLE no TITANIC visible a 18" que queda ensnared (-2" M) hasta el inicio de tu próximo turno. Lectura literal del texto: la selección ocurre tanto con 1 como con otro resultado (el texto no condiciona la segunda viñeta). "No puede quedar pinned": solo flag u.flags.ensnared; el motor no tiene estado pinned genérico.
- Pendiente: Adaptive Instincts (la opción "cuando una unidad enemiga ataca" requiere elegir por ataque) y Drakolithe (fichas por equipo).
- Test abil_bn: Martial Warrior comprueba el efecto elegido; Elemental Ensnarement solo su instalación. Suite completa sin fallos.

## Lote BO
- Drakolithe (Leystalker, Dragon Knights): cuando una unidad enemiga termina un movimiento a 8" (la unidad sin trabar, o el enemigo terminó trabado con ella), puedes usarla: D6, con 3+ sufre 1 herida mortal; gasta una ficha Drakolithe. Fichas iniciales: las de "N Drakolithe" del equipo de la hoja (Leystalker = 2).
- Limitación: Dragon Knights equipa Drakolithe solo por opción de ejército ("por cada 3 modelos, 2 Drakolithe") y el motor no tiene selección de esa opción, así que empiezan con 0 fichas salvo que se fije u.flags.drakolithe.
- Test abil_bo: Leystalker, 2 fichas, ficha gastada y herida mortal con D6=6. Suite completa sin fallos.

## Lote BP
- Grand Master of the Ravenwing (Sammael): la unidad gana la palabra clave MOBILE (efecto de batalla) y en tu fase de Mando puedes elegir una doctrina de combate activa para ella hasta el inicio de tu próxima fase de Mando (misma mecánica que Strategic Acumen; dispara doctrineSelected).
- Test abil_bp: comprueba que se instala, que gana MOBILE y que tras el Mando tiene una doctrina (usa un combatDoctrineOps de prueba). Suite completa sin fallos.

## Lote BQ
- The Scent of Blood (Maulerfiend, World Eaters): al declarar una carga, +1 a la tirada de carga si hay una unidad enemiga por debajo de su fuerza inicial a 9", +2 si hay una por debajo de la mitad (se toma el mayor, no se acumulan: viñetas "Or"). El bono se limpia al terminar la fase de carga.
- Revisión de las 10 habilidades con viñeta no instaladas: Veiling Smoke, Swift Ruin y Destroyer of Futures son del tipo "−1 PC regardless of other uses" y las resuelve strat.js (el barrido las sigue contando como no instaladas porque no pasan por unitabil); quedan Priority Target Identified (terreno identificado + 3" de rango de detección), Aetherstride, Unleash Wrath (Defiler World Eaters), Runnin' wiv da Herd, transporte del Manta y Adaptive Instincts.
- Test abil_bq: sin bono si el enemigo está entero, +1 con enemigo herido (un vehículo de 1 modelo con W-1), limpieza al final. Suite completa sin fallos.

## Lote BR
- Destroyer of Futures (Defiler, Thousand Sons): su texto usa el guion U+2010 en "‐1 CP", que strat.js no reconocía y por eso no reducía el coste del ardid. strat.js normaliza ahora guiones U+2010–U+2013 a "-" en las 6 normalizaciones de texto de habilidad (afecta a cualquier habilidad que use esos guiones).
- Test abil_br: solo comprueba que el código normaliza el guion y que el texto casa con la regex de "-1 CP"; no ejecuta el ardid Counter-offensive de extremo a extremo.
- Suite completa sin fallos.

## Lote BS
- Unleash Wrath (Defiler, World Eaters): al final de la fase de Movimiento del oponente, si una unidad enemiga se colocó en el campo ese turno a 12" o menos, el Defiler puede disparar contra ella (E.runShootNow con onlyTarget) o declarar una carga contra ella sin bonificación (resolveCharge con onlyTargets, noBonus). El motor marca el turno de colocación (flags.setUpTurn) con el evento unitSetUp.
- Limitación: el texto exige terminar el movimiento de carga trabado con la unidad elegida; resolveCharge con onlyTargets lo cubre como en el resto de cargas fuera de fase del motor.
- Test abil_bs: el Defiler declara la carga (resolveCharge sustituido) contra la unidad puesta en mesa con noBonus; la rama de disparo no se prueba. Suite completa sin fallos.

## Lote BT
- Runnin' wiv da Herd (Painboss): mientras acompaña a una unidad MOUNTED (Squighog Boyz), el modelo pierde INFANTRY, gana MOBILE y MOUNTED y +4" M; al separarse o morir la escolta se restaura. Se sincroniza al inicio de batalla/ronda/turno/Mando/Movimiento.
- Limitación: la palabra clave se cambia en la ficha de la unidad del Painboss (s.unit.keywords) y en sus modelos; si el motor combina las palabras clave de otra forma al formar la unidad unida, solo el cálculo por modelo/unidad del Painboss refleja el cambio.
- Test abil_bt: sin unir no cambia M; unido a Squighog Boyz gana +4 M, pierde INFANTRY y gana MOUNTED; separado se restaura. Suite completa sin fallos.

## Lote BU
- Aetherstride (Daemon Prince of Tzeentch con alas): en tu fase de Movimiento, al colocarse con Deep Strike puede elegir (popup) colocarse a más de 6" horizontal de los enemigos (misma ruta que Meteoric Descent: awayDist 6 en ingressMove), no puede declarar carga ese turno (noCharge) y su arma Dark Blessing tiene [SUSTAINED HITS D3] hasta el final del turno.
- Corrección de patrón: el texto original dice "If it does:" (no "if you do").
- Test abil_bu: el evento beforeIngress deja awayDist 6 y noCharge, y crea el efecto Sustained Hits D3; no ejecuta la colocación real en el mapa. Suite completa sin fallos.

## Lote BV (habilidades 'timing')
- Spiritual Leader (Chaplain): al inicio de cualquier fase (Mando/Movimiento/Disparo/Carga/Combate) una unidad ADEPTUS ASTARTES en battle-shock a 6" deja de estarlo (popup de uso y de selección).
- Punishing Bombardment (Whirlwind): tras disparar, una unidad enemiga INFANTRY alcanzada por el arma indicada hace test de battle-shock.
- Sanctified Flames (Witchseeker Squad): tras disparar, puedes elegir una unidad enemiga alcanzada; hace test de battle-shock con -1 si es PSYKER.
- Strike from the Skies (Venatari with Kinetic Destroyers): si la unidad hizo un movimiento de ingress este turno, sus ataques a distancia pueden repetir las tiradas de impacto.
- Nuevo script /tmp/sweep_t.js lista las habilidades por motivo de salto (129 'timing', 298 'unparsed' antes de este lote).
- Test abil_bv: instalación de las cuatro y efecto real de Spiritual Leader; los demás no ejecutan combate. Suite completa sin fallos.

## Lote BW (habilidades 'timing')
- Righteous Denunciation (Intranzia Fraye): al inicio de la fase de Combate, cada unidad enemiga a 6" hace test de battle-shock con -1 (automático).
- Vortex Terrors (Knight Abominant): al inicio de tu fase de Disparo, eliges una unidad enemiga a 24" y visible; hace test de battle-shock.
- Regenerating Monstrosities (Chaos Spawn): al inicio de la fase de Mando de cada jugador, un modelo de la unidad recupera hasta 3 heridas.
- Duellist's Hubris (Lucius the Eternal): al inicio de la fase de Combate, si no lidera una unidad, tiene Fights First hasta el final de la fase.
- Test abil_bw: instalación de las cuatro; efecto real de Regenerating Monstrosities (+3 heridas) y de Duellist's Hubris (fightsFirstUntil). Los tests de battle-shock no se ejecutan. Suite completa sin fallos.

## Lote BX (habilidades 'timing')
- Rampart (Darnath Lysander): al inicio de cualquier fase puedes (popup) darle 2+ de salvación invulnerable hasta el final de la fase.
- Marked by Fate (Sorcerer in Terminator Armour): al inicio de tu fase de Disparo eliges una unidad enemiga visible; sus ataques contra ella suman +1 a impactar hasta el final de la fase.
- Blight Bombardment (Lord of Virulence): al inicio de tu fase de Disparo eliges una unidad enemiga a 30" y visible; los modelos DEATH GUARD amigos repiten impactos de 1 contra ella (cualquier impacto si el arma es Blast).
- Terrifying Assault (Helbrute): tras disparar o luchar, una unidad enemiga alcanzada hace test de battle-shock, con -1 si está a 9" de una unidad THOUSAND SONS PSYKER de tu ejército.
- Corrección de patrón: "InSv" (no "invsv"). Blight Bombardment usa el módulo de armas (weapons.has BLAST).
- Test abil_bx: instalación y creación de efecto en Rampart, Marked by Fate y Blight Bombardment (la tirada o ataque real no se ejecutan); Terrifying Assault solo instalación. Suite completa sin fallos.

## Lote BY (habilidades 'timing')
- Shattered Defences (Storm Speeder Thunderstrike): tras disparar, una unidad enemiga MONSTER/VEHICLE alcanzada queda debilitada: los ataques a distancia de unidades ADEPTUS ASTARTES amigas contra ella tienen +1 AP hasta el final de la fase (duración "hasta el final de la fase" por filosofía de diseño; el texto no la precisa).
- Putrescent Vitality (Death Guard Sorcerer in Terminator Armour): al inicio de la fase de Combate puedes tirar D6: con 1 la unidad sufre D3 heridas mortales; con 2+ resta 1 al Daño de los ataques asignados hasta el final de la fase.
- Blinding Spray (Foul Blightspawn): una vez por batalla, al inicio de la fase de Combate, la unidad tiene Fights First hasta el final de la fase.
- Test abil_by: efecto real de las tres (incluido el límite de una vez por batalla de Blinding Spray). Suite completa sin fallos.

## Lote BZ (habilidades 'timing')
- Eater Plague (Typhus): una vez por turno, al inicio de tu fase de Disparo, eliges (popup) una unidad enemiga a 18" y visible (excluye Lone Operative no unido a más de 12"): D6 — 1: tu unidad sufre D3 heridas mortales; 2-5: el enemigo D6; 6: D3+3.
- Rebind Rubricae (Exalted Sorcerer): en tu fase de Mando, si lidera una unidad, D6 — 1: D3 heridas mortales a la unidad; 2-5: devuelve 1 modelo de escolta destruido; 6: hasta 2 (usa el sistema de revive de effects.js).
- Test abil_bz: Eater Plague con efecto real (3 heridas mortales con D6=4 y D6 forzado a 3; no se repite en el mismo turno); Rebind Rubricae solo se comprueba que se instala, sin probar el revive ni el caso de 1 por falta de fixture de unidad unida. Suite completa sin fallos.

## Lote CA (habilidades 'timing')
- Master Tactician (Marneus Calgar): en tu fase de Movimiento eliges una unidad ADEPTUS ASTARTES visible a 9" y una doctrina de combate, activa hasta el inicio de tu próxima fase de Mando (misma mecánica que Masterful Tactician; el texto no dice "up to one" pero la elección es opcional vía popup).
- Blood Throne (Rendmaster on Blood Throne): al inicio de la fase de Combate eliges una unidad enemiga a 18" y visible; los ataques de unidades KHORNE LEGIONES DAEMONICA amigas contra ella mejoran Fuerza, AP y Daño en 1 hasta el final de la fase.
- Test abil_ca: Master Tactician deja una doctrina activa (con un combatDoctrineOps de prueba); Blood Throne crea el efecto con sus 3 operaciones. No se simulan ataques. Suite completa sin fallos.

## Lote CB–CC (habilidades 'timing')
- CB: Twisted Sorceries (Sorcerer; una vez por batalla, +3 F y A armas PSYCHIC hasta fin de fase, con popup opcional).
- CC: Tide of Muscle (Lethal Hits tras carga), Strafing Run (+1 impactar a no-FLY), Go fer da Weak Spot (+1 herir a MONSTER/VEHICLE), Targeting Relay (sin cobertura hasta fin de fase), Push Dat Bit Back In (cura 3 a BEAST SNAGGA, una vez por ficha).
- Tests abil_cb, abil_cc; suite completa limpia. Limitación: fichas Grot Orderly modeladas como un único uso.

## Lote CD (habilidades 'timing')
- Ammo Runts (Boyz/Nobz) y Boss' Ammo Runt (Warboss): +1 a impactar a distancia hasta fin de fase; modelado como un solo uso (ficha) por unidad. Technomancer: fin de fase de movimiento, un modelo NECRONS a 6" recupera D3 heridas, una vez por modelo y turno (se elige el primero elegible, sin popup de selección de modelo).
- Test abil_cd; suite limpia.

## Lote CE (habilidades 'timing')
- Living Lightning (Plasmancer): al inicio de la fase de disparo, enemigo a ≤18" y visible (Lone Operative solo a ≤12" salvo unidad adjunta), 4D6, heridas mortales por 4+. CORREGIDO (Lote MM): la distancia y la visibilidad se miden desde el propio modelo (`modelSees`), no desde cualquier unidad amiga; test abil_ce2.
- Geomantic Hunters (Cthonian Earthshakers): hasta 2 veces por batalla, repetir tirada de herir con breacher ordnance durante la fase (popup).
- Pendiente: Damaged Armour (AP+1 en Critical Wound de NECRONS contra unidad marcada) requiere una operación de AP condicionada a crítico que el motor aún no tiene.
- Test abil_ce; suite limpia.

## Lote CF (habilidades 'timing')
- Tox-cycler (Inquisitor Kroyle): tras disparar, si se impactó con el Jindarii tox-cycler, +2 Fuerza y +2 Daño (tope 6) hasta fin de batalla, solo para ese arma de los modelos de la fuente. CORREGIDO (Lote MM): `flags.hitModelWeps` registra los impactos por modelo y arma (attack.js); Tox-cycler solo se activa si ese modelo impactó con el arma; test abil_cf.
- Test abil_cf; suite limpia.

## Lote CG (habilidades 'timing')
- Makari, Hoist Dat Banner! (Ghazghkull): al inicio de la fase de movimiento, hasta N unidades ORKS (N = ronda de batalla) quedan riled up hasta el inicio del siguiente turno; ficha Makari = un solo uso por batalla; selección con popups.
- On My Signal, Fire! (Inquisitor Kroyle): tras disparar, una unidad enemiga impactada; unidades AGENTS OF THE IMPERIUM / IMPERIUM INFANTRY BATTLELINE del ejército repiten la tirada de impactar contra ella hasta fin de fase.
- Test abil_cg (Makari con efecto verificado; On My Signal solo instalación, efecto sin test directo).

## Lote CH (habilidades 'timing')
- Unsubtle Crusader (Inquisitor Karamazov): en Declare Battle Formations, hasta tres unidades AGENTS OF THE IMPERIUM INFANTRY o una IMPERIUM BATTLELINE ganan Scouts 6" (popups de modo y selección).
- Test abil_ch; suite limpia.

## Lote CI (habilidades 'timing')
- Deff from the Shadows (Boss Snikrot): al final de la fase de movimiento del rival, si está en reservas estratégicas y puede entrar (canIngress), popup y movimiento de Ingress.
- Test abil_ci (ingressMove simulado); suite limpia.

## Lote CJ (habilidades 'timing')
- Paroxysm (Winged Hive Tyrant): inicio de Fight, enemigo a 12" visible, D6: 1 → D3 mortales al PSYKER; 2+ → -1 Ataques a sus armas hasta fin de fase.
- Overgrown Barbs (Barbed Hierodule): tras disparar, enemigo no TITANIC impactado queda suppressed (-1 a impactar). Limitación: el efecto expira en el siguiente Command phase propio (duration 'nextCommand'), no exactamente al inicio del turno, y no comprueba que el modelo siga en el campo.
- Pendiente: Luck Has. Need Keeps. Toil Earns (Hearthkyn) necesita mecánica de objetivo «pegajoso» (control que permanece) en el motor.
- Test abil_cj; suite limpia.

## Lote CK (habilidades 'timing')
- Fury of the Void (Kharseth): tras disparar, si se impactó con Dread of the Deep Void, la unidad enemiga queda riven; AELDARI del ejército +1 Fuerza contra ella hasta fin de turno (efecto por unidad aliada AELDARI presente en ese momento; unidades que lleguen después no lo reciben).
- Hallucinogen Grenades (Starfangs): inicio de la fase de disparo del rival, una unidad AELDARI INFANTRY a 36" gana Stealth hasta fin de fase (sin exigir visibilidad desde Starfangs).
- Test abil_ck; suite limpia.

## Lote CL (habilidades 'timing')
- Panicked Quarry (Leystalker): tras disparar, enemigo no MONSTER/VEHICLE impactado hace test de battle-shock con -1 (si falla queda en battle-shock y se dispara battleShockFailed).
- Empowered by Death (Ynnari Succubus): inicio de Fight, si la unidad está bajo Starting Strength, Fights First hasta fin de fase.
- Whispering Web (Lhykhis): tras disparar, contra la unidad impactada los AELDARI del ejército hacen Critical Hit con 5+ sin modificar hasta fin de turno (solo unidades presentes en ese momento).
- Test abil_cl: instalación + efecto de Whispering Web; Panicked Quarry y Empowered by Death solo instalación (sin test de efecto).

## Lote CM (habilidades 'timing')
- Rokkit Barrage (Tankbustas): tras disparar, enemigo impactado hace test de battle-shock con -1.
- Cornered Prey (Clanblade): reutiliza la mecánica existente unit.forceDesperate (enemigos trabados deben usar desperate escape; -1 a hazard si están en battle-shock).
- Test abil_cm (instalación y flags de Cornered Prey; Rokkit Barrage sin test de efecto).

## Lote CN (habilidades 'timing')
- Etheric Emergence (Culexus Assassin) y Subterranean Tunnels (Trygon): en el ingreso por Deep Strike en tu fase de movimiento, popup opcional; si se acepta, opts.awayDist=6 y noCharge (misma vía que Aetherstride).
- Test abil_cn; suite limpia.

## Lote CO (habilidades 'timing')
- Dominate Will (Inquisitor Eisenhorn): inicio de la fase de disparo del rival; INFANTRY enemiga a 12" y visible (T.unitVisible); D6: 1 → D3 mortales a Eisenhorn; 2-5 → -1 a impactar; 6 → no puede disparar (tf.noShoot).
- Aeronautica Commander (Regimental Attachés): inicio de tu fase de disparo, enemigo a 30" visible desde el Officer of the Fleet (o cualquier modelo si no se identifica); AIRCRAFT de ASTRA MILITARUM +1 a impactar a distancia contra él.
- Test abil_co: solo instalación (el efecto no se pudo verificar en el escenario del test por la visibilidad del entorno); efecto sin probar de forma directa.

## Lote CP (habilidades 'timing')
- One With the Warp (Kaldor Draigo): una vez por batalla, +3 a la tirada de carga si la unidad se colocó este turno por Ingress/Deep Strike (movedKind 'ingress' / setUp / ingressDone); popup opcional; se limpia al terminar la carga. Limitación: Teleport Assault se reconoce solo si marca esos flags.
- Test abil_cp: también verifica ya el efecto directo de Dominate Will (con T.unitVisible stub), cerrando el pendiente del lote CO.

## Lote CQ (habilidades 'timing')
- It Itches! (Parasite of Mortrex, inicio de Fight, enemigo en Engagement Range) y The Third Eye (Espern Locarno, inicio de tu disparo, enemigo a 12"): la unidad enemiga elegida hace test de battle-shock; si falla queda en battle-shock (battleShockFailed).
- Test abil_cq (Third Eye con efecto verificado; It Itches solo instalación).

## Lote CR (habilidades 'timing')
- Webway Shunt Generator (Skathach Wraithknight): al final del turno del rival, si no está trabado, una vez por batalla pasa a Reservas Estratégicas (mismo patrón que From Golden Light).
- Subterranean Hunter (The Red Terror): al final de la fase de Fight, si no está trabada, popup (por defecto No) para pasar a Reservas Estratégicas.
- Nova Burst (Y'vahra Battlesuit): una vez por batalla, al seleccionarse para mover, Movimiento 18" hasta fin de fase. Limitación: se activa al seleccionar para mover en cualquier modo (no distingue Normal/Advance/Fall Back del resto de movimientos).
- Test abil_cr; suite limpia.

## Lote CS (habilidades 'timing')
- Teleportation Matrix (Sentry Pylon): el handler existente solo aceptaba 9" (Sentry Pylon dice 8"); ahora la distancia se lee del texto y se guarda en ingressAway. Corrige un fallo de exactitud (la habilidad no se instalaba para Sentry Pylon).
- Aggressive Leader-beast (Tyranid Prime with Lash Whip): surge move D6" tras ser destruido un modelo por disparos del rival (misma mecánica que Glory of Ultramar, sin límite por batalla).
- Test abil_cs (Matrix con dist 8; Aggressive Leader-beast solo instalación).

## Lote CT (habilidades 'timing')
- Found 'Em! (Kommandos): en tu fase de movimiento, una unidad enemiga a 12" tiene +3" de rango de detección hasta fin de turno (op unit.detection); ficha Kommando Grot modelada como un uso por batalla de la unidad.
- Test abil_ct; suite limpia.
- Pendientes detectados: Nova Shielding (necesita evento «objetivo de un ataque a distancia»), Idol of Belligerence (necesita saber en qué transporte estaba la unidad al desembarcar), Reign of Confusion (necesita gancho de coste de estratagema).

## Lote CU (habilidades 'timing' + mecánica de motor)
- Nueva mecánica de motor: op `atk.apCrit` (effects.js) + `apBonusOnCrit` en attack.js: «on a Critical Wound, improve the Armour Penetration of that attack by N» (suma a las heridas críticas ya resueltas, antes de las salvaciones).
- Damaged Armour (Canoptek Acanthrites): tras disparar, enemigo impactado; NECRONS del ejército mejoran 1 el AP en Critical Wound contra él hasta fin de fase.
- Test abil_cu (op verificada vía modifyAttack; la aplicación en attack.js no tiene test de combate directo).

## Lote CV (habilidades 'timing' + motor)
- Motor: `disembarkMove(u, p, {mode})` acepta ahora un modo forzado (phase_adv.js), usado por efectos que fijan el tipo de desembarco.
- Pilin' Out (Trukk): en la fase de movimiento del rival, cuando una unidad enemiga termina un movimiento a ≤8" del transporte, popup (por defecto No) para que cada unidad embarcada desembarque con rapid disembark.
- Idol of Belligerence (Stompa): al desembarcar de él en tu fase de movimiento (tf.disembarkedFrom), la unidad queda riled up hasta el inicio de tu próximo turno. Corrige el pendiente anotado en el lote CT.
- Test abil_cv: Idol con efecto verificado; Pilin' Out solo instalación (el desembarco real no se prueba).

## Lote CW (habilidades 'timing')
- Agent of Discord (Cypher) y Reign of Confusion (Callidus Assassin): impuesto de +1 CP a estratagemas del rival sobre unidades a ≤12" (reutiliza game.cpTaxes de One Head Looks Back; regex tolerante a «tht» y «this model can use»).
- Ancient Tactician (Bjorn): estratagemas que lo (o a su unidad) tienen como objetivo cuestan −1 CP (cpReducers, automático).
- Disintegration Beams (Sagittarum Custodians Sodality): al inicio de tu disparo, popup; ataques a distancia con [DEVASTATING WOUNDS] hasta fin de fase.
- Cut Off Their Escape (Sammael): forceDesperate con hazMinus, excluye MONSTER/VEHICLE.
- Secutor of Olympus (Thulia Ghuld): inicio de tu disparo, VEHICLE enemigo a 12", D6 2+: D3+1 mortales.
- Test abil_cw: instalaciones, cpTaxes/cpReducers y efecto de Disintegration Beams; efectos de Secutor/Cut Off sin test directo. Cypher/Callidus: una vez por turno según el motor de cpTaxes.

## Lote CX (habilidades 'timing')
- Pestilent Familiar (Death Guard Sorcerer in Terminator Armour): una vez por batalla, +2 Fuerza y Daño a las armas Psychic del modelo hasta fin de fase (aplicado a todas sus armas Psychic, no a una sola elegida; se ofrece al inicio de Shooting/Fight).
- Payback Time (Sergeant Harker): una vez por batalla al seleccionarse para disparar, arma Payback con Ataques 6 y [SUSTAINED HITS 3].
- Unparalleled Luck (Ciaphas Cain): al inicio de cualquier fase, popup (por defecto Sí) para tener InSv 2+ hasta fin de fase.
- Test abil_cx verifica instalación y efecto de las tres.

## Lote CY (habilidades 'timing')
- A Hearty 'Pick Me Up' (Provisionally Prepared): en tu fase de mando, si lidera una unidad, devuelve hasta D3 modelos destruidos de la escolta (vía endPhaseGains/processEndGains). Nota técnica: el instalador elimina el prefijo «While this model is leading a unit,» del texto, por eso el regex lo trata como opcional.
- Repulsor Suspensor Technology (Coronus Grav-carrier): tras disparar el rival, si la unidad perdió una herida y no está trabada, movimiento Normal de hasta D6" (popup).
- Test abil_cy solo de instalación; efectos sin test directo.

## Lote CZ (habilidades 'timing')
- Daemonic Poisons (Fulgrim): tras disparar/luchar, una unidad enemiga impactada queda envenenada hasta fin de batalla; al inicio de cada fase de Mando (de cada jugador) tirada de D6 por unidad envenenada en el campo: 4+ → D3 mortales. Se puede envenenar varias unidades con el tiempo.
- Test abil_cz (marca y tiradas verificadas).

## Lote DA (habilidades 'timing')
- Architect of Ruin (Kravek Morne): al inicio de la batalla elige enemigo odiado (popup); repite tiradas de herir contra él; al destruirse, elige otro (unitDestroyed).
- Brutal Disciplinarian (Commissar Graves): una vez por turno, al inicio de cualquier fase, unidad ASTRA MILITARUM INFANTRY multimodelo en battle-shock a ≤24" y visible: se destruye un modelo (el último vivo) y deja el battle-shock. Limitación: el modelo destruido lo elige el motor (el último), no el jugador.
- Hamadrya's Knowledge (Huron Blackheart): una vez por ronda, si enemigo termina movimiento Normal/Advance/Fall Back a ≤8" y la unidad no está trabada, movimiento Normal de D3+3" (popup).
- Test abil_da: instalación y efecto de Architect of Ruin; los otros dos sin test de efecto.

## Lote DB (habilidades 'unparsed')
- effects.js: regla «ataques tienen [A] y [B]» (No Foe Shall Stand).
- unitabil.js: ataques condicionados por palabra clave del objetivo (Airborne Predator: FLY +1 impactar; Monocular Targeting Helms: MONSTER/VEHICLE [IGNORES COVER]; Broad-spectrum Targeting Augurs: [SUSTAINED HITS 1] excluyendo MONSTER/VEHICLE; filtrado por nombre de arma) y Slayer of Tyrants (+1 herir en melé si T objetivo > T propia).
- Test abil_db (instalación + efecto presente). Limitación: sin test de combate directo.
- Fallos previos no relacionados (también en el repo antes del lote): lote58, 63, 64, 69, 70 — pendientes de revisar.

## Lote DC (habilidades 'unparsed')
- unitabil.js: auras de Stealth sobre unidades amigas con palabra clave en radio (Glamour of Tzeentch, Prince of Darkness, Shroud of Flies). Se recalcula tras movimiento, bajas, despliegue y cambio de turno; solo retira el Stealth que concedió ella misma. Cobertura de palabras clave por frase (p. ej. THOUSAND SONS, LEGIONES DAEMONICA).
- Test abil_dc (con Daemonettes cerca/lejos). Limitación: el recálculo no ocurre a mitad de un movimiento, solo al terminarlo.

## Lote DD (habilidades 'unparsed')
- unitabil.js: Silent Bodyguard (FNP 4+ del CHARACTER que lidera, vía fnpDyn), Swallow Energy (FNP 4+ vs heridas mortales y ataques psíquicos), Well-stocked Supplies (+1 OC y +1 Ld vía bsHooks), Mechanicus Bodyguard (Lone Operative dinámico a 3" de unidad ADEPTUS MECHANICUS amiga).
- Test abil_dd (instalación + datos). Limitaciones: sin test de combate/battle-shock directo; Silent Bodyguard asume que el CHARACTER lidera si la unidad tiene modelos sin CHARACTER; Well-stocked Supplies aplica Ld como +1 a la tirada de battle-shock.

## Lote DE (habilidades 'unparsed')
- unitabil.js: Revel in Desecration (+1 impactar si objetivo no está bajo la mitad), Glutton for Punishment (+1 impactar bajo fuerza inicial, +1 herir bajo la mitad), Savage Exaltation (melé, mismas condiciones sobre el objetivo), Harker's Hellraisers (−1 a impactar a distancia si el atacante está a más de 12").
- effects.js: nuevo parámetro `minDistAtk` en `def.mod` (distancia mínima del modelo atacante al objetivo).
- Test abil_de (instalación + comprobación real de Harker cerca/lejos). Limitación: Glutton/Savage/Revel solo verificadas por instalación, sin combate completo. Harker asume que su unidad ya lo lidera.

## Lote DF (habilidades 'unparsed')
- unitabil.js: Hero of the Imperium (aura dinámica: re-tirar choque de batalla a unidades ASTRA MILITARUM a 6"), Cadia Stands! (parte de re-tirada con OFFICER y objetivo en alcance; se recalcula en cada evento), Saturation Fire ([IGNORES COVER] si el objetivo está en alcance de un objetivo), Lifewards (FNP 4+ de Celestine mientras haya Geminae Superia).
- Test abil_df (instalación + efecto/fnpDyn). Limitaciones: Cadia Stands! reescribe `flags.rrLeadership` en cada recálculo (puede pisar otra fuente de re-tirada en esa misma unidad); la segunda parte de Cadia Stands! (Benefit of Cover) sigue sin implementar; Thundercharge e Ion Aegis pendientes.

## Lote DG (habilidades 'unparsed')
- unitabil.js: Ion Aegis (aura dinámica: ARMIGER a 6" con Benefit of Cover) y Cadia Stands! parte de cobertura (OFFICER + objetivo controlado en alcance; recalculada por eventos). Cadia Stands! tiene dos fichas con el mismo nombre (una re-tirada, otra cobertura): ambas instalan.
- Test abil_dg (instalación). Limitaciones: sin test de combate de cobertura; la cobertura se concede por unidad entera (no por ataque concreto) y solo contra ataques a distancia en la práctica del motor (flag benefitCover).

## Lote DH (habilidades 'unparsed')
- unitabil.js: Daemon Lord of Slaanesh / Tzeentch para todas las variantes de legión (Legions of Excess, Scintillating Legions, Legiones Daemonica): aura dinámica a 6" con +1 AP en melé o +1 S a distancia, emparejando la frase de palabra clave contra las palabras clave de la unidad (incluidas las de facción).
- Test abil_dh (instalación). Limitaciones: sin test de combate; las variantes de otras legiones (p. ej. otras siguen el mismo patrón) se instalan por regex, no verificadas una a una.

## Lote DI (habilidades 'unparsed')
- unitabil.js: Flame-wreathed (Heldrake: tras Normal move, elige enemigo sobrevolado, sin Benefit of Cover hasta fin de turno; con popup opcional y aviso) y Thundercharge (+2 A en melé si el modelo lleva thundershock spear y bellatus reaper chainsword; se evalúa al instalar).
- Test abil_di (Thundercharge sin/con armas; Flame instalada). Limitaciones: Thundercharge no se reevalúa si cambia el equipo después de la instalación; sin test del flujo de movimiento de Flame-wreathed. Lethal Ichor sigue pendiente (requiere contar ataques asignados por unidad atacante).

## Lote DJ
- armyrules.js (Bondsman de Imperial Knights): añadido Mentor (KNIGHT PRECEPTOR): el ARMIGER afectado repite la tirada de herir contra la presa (`quarry`) del Preceptor.
- Aclaración: las habilidades «(Bondsman)» de cada ficha figuran como «unparsed» en el barrido de unitabil.js porque se resuelven en armyrules.js (tabla BD: Acheron, Atrapos, Castigator, Lancer, Crusader, Defender, Errant, Gallant, Paladin, Warden, Magaera, Styrix y ahora Preceptor). No son un fallo.
- Test abil_dj: DÉBIL (solo comprueba la presencia de la entrada en el código); falta test de combate con selección de Bondsman.

## Lote DK (habilidades 'unparsed')
- unitabil.js: Daemonforge (tras Dark Pact, repetir herir 1 hasta fin de fase; efecto real comprobado) y Dark Ascension (Helbrute: unidad HERETIC ASTARTES a 6° que hace Dark Pact gana ambas habilidades del pacto).
- armyrules.js: Dark Pact con `darkPactBothAll` concede las dos habilidades a TODAS las armas (antes «Ruination's Bounty» solo a distancia; ese caso sigue siendo solo a distancia).
- Test abil_dk (efectos reales vía evento darkPactMade). Limitación: sin test de la tirada completa del Dark Pact en la fase de disparo.

## Lote DL (habilidades 'unparsed')
- unitabil.js: P'tarix's Sorcerous Syphon (aura enemiga a 12": −1 a herir en ataques Psychic; nueva regla en `auraOps`), Gift of Contagion (+[SUSTAINED HITS 1] contra unidad Afflicted, consultando el estado de Nurgle's Gift) y Gift of Poxes (+3" al Contagion Range vía `flags.contagionBonus`).
- Test abil_dl con efecto real (modifyAttack con y sin arma Psychic; con y sin Afflicted; bono de Contagion).
- Pendiente: Discordant Disruption (HAZARDOUS sobre armas Psychic enemigas; necesita saber cómo el motor resuelve Hazardous), Lethal Ichor, Ram Jets, Forwards for Blood!.

## Lote DM (habilidades 'unparsed')
- unitabil.js: Holy Piety, Tank Hunter, Close-range Devastation (mitad de alcance), Battlefield Dominance, Surge of Wrath, Proteus Doctrines, Break the Foe, Ministorum Sermon (ambas variantes), Abomination (FNP 2+ vs Psychic).
- Test abil_dm con efectos reales (E.modifyAttack: Tank Hunter vs vehículo/infantería, Proteus +1, Break the Foe sustained, Surge of Wrath, FNP). Sin test directo de Holy Piety, Close-range Devastation ni Battlefield Dominance (solo instalación). Holy Piety usa `unit.battleShocked` del atacante.

## Lote DN (habilidades 'unparsed')
- unitabil.js: Exemplar of the Silvered Host (1 herida mortal en Critical Wound en melé), Champion of the Order of Purifiers (+1 A a armas «Purifying Flame»), Ward Against the Malefic Arts (−1 impactar y −1 herir a Psychic Attacks contra la unidad).
- effects.js: nuevo parámetro `psyOnly` en `def.mod` (solo contra armas PSYCHIC).
- Test abil_dn con efectos reales (modifyAttack/attacksBonus). Limitación: Exemplar comprobado solo hasta la configuración del ataque (mwOnCrit), no con la resolución completa de la herida crítica.

## Lote DO (habilidades 'unparsed')
- unitabil.js: Aggressor Guardian (el atacante empeora 1 el AP contra el Tomb Sentinel en objetivo; el Sentinel mejora 1 el AP contra unidades en objetivo) y Attuned Onslaught (tras carga, +1 Daño en melé a modelos PALADIN SQUAD hasta final de turno).
- effects.js: `def.ap` admite `objRange` (solo si el objetivo está en alcance de un objetivo).
- Test abil_do con efectos reales. Limitación: Attuned Onslaught comprobado solo por la creación del efecto, no con un ataque completo; el reconocimiento de «PALADIN SQUAD models» depende del nombre del modelo.

## Lote DP (habilidades 'unparsed')
- unitabil.js: Ancient Conquest (Carnodon: repetir impactar 1 y herir 1 contra enemigo en la zona de despliegue del rival, vía `unitWithin`/`areaPred('zone', rival)`) y Mindlock (Servitors/Munitorum Servitors: +1 BS/WS de modelos SERVITOR mientras un TECHMARINE/ENGINSEER dirija la unidad).
- Test abil_dp con efectos reales (zona simulada con stubs; Mindlock con y sin líder inyectado). Limitaciones: Ancient Conquest no probado con una zona de despliegue real del escenario; Mindlock reconoce modelos por palabra clave/nombre.

## Lote DQ (habilidades 'unparsed')
- unitabil.js: Science Guild Support y Brôkhyr Guild Support (Lone Operative dinámico según unidades amigas de Votann cercanas; Brôkhyr solo si no es unidad adjunta) y Prophet of Destruction (tras destruir un enemigo, una unidad DESTROYER CULT amiga a 9" repite herir 1 hasta fin de fase; elección vía `selectFriendlyUnit` si hay varias).
- Test abil_dq con efectos reales (Lone Operative aparece/desaparece al mover; efecto de Prophet). Limitación: Brôkhyr no probado (solo instalación); Prophet depende de `game.curAttacker` en el momento de `unitDestroyed`.

## Lote DR (habilidades 'unparsed')
- unitabil.js: Lone Operative dinámico de Orks (Da Grand Warlord's Ladz, Beast Snagga Following, Support Shokka, Boss of da Hunt; exclusiones por nombre o palabras clave), Brutal Impact (+1 D tras carga), Spiteful Power Trip (+1 impactar si ningún modelo objetivo tiene T 7+), Alpha Warrior (SUSTAINED HITS 1 al ejército de la unidad), Way of the Blade (Fights First al líder), Sustained Assault (Karandras: 4+ sin modificar es crítico tras carga).
- Test abil_dr con efectos reales (carga vía `tf(u).charged`, T objetivo, sustained, crítico). Limitaciones: la parte Lone Operative de Orks solo con instalación (misma lógica probada en abil_dq); Wartrakks (por modelo), Aun'va, Encephalic Diffusion, Hunter Unseen y similares pendientes.

## Lote DS (habilidades 'unparsed')
- unitabil.js: Starscythe (+1 AP a distancia salvo MONSTER/VEHICLE), Exemplars of Mont'ka (SUSTAINED HITS 1 e IGNORES COVER contra el objetivo elegible más cercano), Encephalic Diffusion (aura enemiga 6": −1 impactar y −1 herir si la unidad atacante está bajo la mitad), Ded Glowy Ammo (aura enemiga 6": −1 T), Father of Pain (FNP 4+ contra ataques de Daño 1), Way of the Shaper (FNP 6+ a modelos WRAITH CONSTRUCT).
- Test abil_ds con efectos reales (AP, −1 impactar, T). Sin probar con combate completo: Exemplars of Mont'ka (condición «closest»), la parte de herir de Encephalic Diffusion y Way of the Shaper. Father of Pain aplica `fnpD1` a toda la unidad (texto: modelos de la unidad del Urien).

## Lote DT (habilidades 'unparsed')
- unitabil.js: Beastmaster (re-tirar cargas mientras haya un modelo BEASTMASTER vivo), Court of the Archon (FNP 4+ del líder CHARACTER si la unidad contiene los modelos indicados; vía `fnpDyn`), Supreme Loyalty (Aun'va: +1 a los tests de Liderazgo/battle-shock de unidades T'AU EMPIRE amigas a 6" vía `bsHooks`).
- Test abil_dt con efectos reales (tirada de battle-shock con y sin aura; flag de recarga de carga). Court of the Archon solo comprobado por instalación (`fnpDyn` presente). Pendientes con bloqueo: Gravitational Field (necesita conocer el objetivo de la carga al tirar), Swallow Whole (crítica sobre herida sin modificar: depende de cómo el motor resuelve `critWound`).

## Lote DU (habilidades 'unparsed')
- unitabil.js: Malefic Wardings (Coteaz: 6+ invulnerable base y 4+ contra ataques Psychic y atacantes DAEMON, usando `mods.invCond` ya existente) y Malefic Warding (Daemonhost: 5+ si lo lidera un INQUISITOR). La unidad afectada se localiza en `startOfBattle` (la unidad que contiene los modelos).
- Test abil_du (condiciones Psychic / DAEMON y valores). Limitación: se aplica en `startOfBattle` y no se reevalúa si el líder muere o se desvincula; sin test de salvación completa en combate.

## Lote DV (habilidades 'unparsed')
- unitabil.js: Malus Codicium (Eisenhorn): efecto `wep.A` con `nFn` que duplica el A numérico de armas melé de modelos DAEMONHOST de la unidad dirigida.
- Test abil_dv (verifica el bonus sobre la unidad anfitriona). Limitaciones: A con dados (p.ej. D6) no se duplica; test sin adjuntar realmente el líder. Armoured Aggressor queda pendiente (requiere hook en la penalización de Engagement Range del ataque a distancia).

## Lote DW (habilidades 'unparsed')
- unitabil.js: Monstrous Charge (Grotesques: al terminar la carga elige enemigo en contacto, D6 por modelo en Engagement Range de ese enemigo, 4+ = D3 heridas mortales) y Terminatus Assault (Deathwatch Terminators: repetir cargas vía `flags.rrCharge` + battle-shock a enemigos en contacto, -1 si no son IMPERIUM/CHAOS).
- Test abil_dw (heridas mortales reales sobre un Rhino; rrCharge instalado). Limitación: el battle-shock de Terminatus no tiene aserción de efecto; la variante 'Assigned Agents' del mismo nombre (sin -1) sigue sin parsear.

## Lote DX (habilidades 'unparsed')
- unitabil.js: Hunter Unseen (Illic Nightspear): efecto `def.rangeLimit` 12" (ya aplicado en `targetError` de combat.js) sobre la unidad que contiene al modelo.
- Test abil_dx (targetError a 30" bloquea con mensaje de 12"; a 8" permite). Limitación: si el modelo se une a otra unidad como líder, se usa `ledBy` solo cuando la unidad anfitriona difiere de la propia; no se probó la fusión real.

## Lote DY (habilidades 'unparsed')
- unitabil.js: Truesilver Aegis (Rhino): aura dinámica (`dynAura` con nuevo parámetro `whollyFn`) que da FNP 6+ contra heridas mortales a unidades GREY KNIGHTS amigas totalmente a ≤6" del Rhino (todos sus modelos).
- Test abil_dy (efecto se activa dentro de 6" y se retira al alejarse). Limitación: se recalcula solo en eventos de movimiento/ronda/destrucción; no se verificó la tirada FNP real contra mortales en combate.

## Lote DZ (habilidades 'unparsed')
- unitabil.js: Translocation Shroud (Overlord): en `unitAdvancing` pone `noAdvRoll` y +6" a M durante la fase; la unidad (flags.moveThrough y mods.moveThroughAll) atraviesa modelos y terreno en Normal/Advance/Fall Back.
- Test abil_dz (flags y M+6). Limitación: el movimiento a través se activa de forma permanente (no solo "hasta terminar el movimiento"); la restricción de no acabar sobre otro modelo la aplica el motor de movimiento; no se simuló un avance completo.

## Lote EA (habilidades 'unparsed')
- unitabil.js: Armoured Aggressor (Macharius Vulcan) pone `mods.noEngHitPenalty` en sus modelos (ya consumido por combat.js al calcular el -1 de impacto en ataques a distancia estando enganchado).
- Test abil_ea (solo verifica el flag; la interacción con el cálculo de impacto reutiliza la misma ruta que Death-Hold). Pendiente: Assigned Agents Terminatus Assault.

## Lote EB (habilidades 'unparsed')
- moves.js: nueva mecánica `m.mods.chargeThroughNonMV` (atravesar modelos que no sean MONSTER/VEHICLE al mover en carga).
- unitabil.js: Get Out da Way! (Nobz) usa esa mecánica; The Vargard's Duty (Obyron) da FNP 4+ a los modelos de unidades CHARACTER del grupo si Nemesor Zahndrekh está en la misma unidad (refresco por eventos, marca propia por instancia para no pisarse con otras copias).
- Test abil_eb (flag en Nobz; FNP 4+ real tras `attachUnits`). Limitación: Nobz solo verificado por flag (sin simular carga completa); Obyron se recalcula en eventos de movimiento/colocación/destrucción.

## Lote EC (habilidades 'unparsed')
- strat.js: los `cpTaxes` aceptan `models` (distancia medida solo desde modelos concretos de la unidad, p. ej. el Inquisitor).
- unitabil.js: Vox-cast Proclamations (Ostromandeus): +1PC al coste de los ardides del rival cuyo objetivo esté a ≤12" del modelo Ostromandeus.
- Test abil_ec (uso real de `strat.use`: cuesta 2PC cerca y 1PC lejos). Limitación: no se comprueba la no acumulación con otras reglas de aumento de coste (no la exige el texto de esta habilidad).

## Lote ED (habilidades 'unparsed')
- unit.js: `ocOf` admite `m.mods.ocBonusFn(m)` (bonus de OC por modelo, útil cuando la unidad se fusiona con un líder).
- unitabil.js: A Weaponsmith, Not a Warlord (Jokaero Weaponsmith): OC 1 mientras un INQUISITOR lidere su unidad. armyrules.js: la selección automática de WARLORD excluye modelos con «cannot be selected to be your WARLORD».
- Test abil_ed (OC 0 sin líder, 1 tras adjuntar Inquisitor + Jokaero a Inquisitorial Agents). Limitación: la validación de muster (lista de ejército) no comprueba aún la restricción de Warlord para esta ficha.

## Lote EE (habilidades 'unparsed')
- phase_adv.js: `slotsOf` admite `unit.flags.transportSlotsFn(unit, base)` (modifica el espacio que ocupa una unidad en un transporte).
- unitabil.js: Downtrodden (Gretchin): cada 2 modelos (redondeando hacia arriba) ocupan 1 hueco.
- Test abil_ee (20 Gretchin no caben en un Trukk de 12 sin la habilidad; con ella ocupan 10 y sí embarcan). Limitación: si la unidad Gretchin incluyera modelos que no fueran Gretchin (Runtherd) se contarían como Gretchin; en esta edición la ficha tiene solo Gretchin.

## Lote EF (habilidades 'unparsed')
- unitabil.js: Fuel-mixa Grot (+1 a tiradas de avance vía `flags.advRollBonus`), Never Too Busy to Fight (`flags.actionWhileEngaged`), Speednob Support (Wartrakks: Lone Operative si cada modelo está a ≤3" de una unidad SPEED FREEKS que no sea WARTRAKK), Terminatus Assault de Assigned Agents (battle-shock sin modificador a enemigos enganchados tras la carga).
- Test abil_ef: flags de Fuel-mixa y Never Too Busy; Speednob se activa/desactiva con la distancia. Limitaciones: Never Too Busy y Fuel-mixa solo verificados por flag; Assigned Agents sin test de efecto; Speednob se recalcula en eventos (no continuo).

## Lote EG (habilidades 'unparsed')
- unitabil.js: Fully Loaded Butchery (Hunta Rig: +2 A al arma Butcha Boyz por modelo embarcado, máx. +22; `wep.A` con `nFn`) y Raucous Occupants (Big'ed Bossbunka: suma el OC de los modelos embarcados al suyo cuando está en rango del objetivo propio, vía `m.mods.ocBonusFn`).
- Test abil_eg (10 embarcados → +20 A; OC con 5 Boyz embarcados dentro del objetivo propio y sin bonus fuera). Limitaciones: el OC de los embarcados se toma con `ocOf` de cada uno (respeta battle-shock); no se probó con un objetivo real definido por misión.

## Lote EH (habilidades 'unparsed')
- unitabil.js: Throne of Judgement (Inquisitor Karamazov): aura de Liderazgo (aliados a ≤6" mejoran Ld en 1; enemigos a ≤6" lo empeoran en 1) con `auraGrant` + `installEnemyAura` (`unit.stat` Ld).
- Test abil_eh (Ld efectivo del modelo: aliado -1, enemigo +1, lejano sin cambio). Limitación: se recalcula en eventos de movimiento/ronda/destrucción; el modelo de Karamazov no se beneficia (excluido el propio emisor).

## Lote EI — Retinue (Servitors)
- "Mientras un modelo BROTHERHOOD TECHMARINE lidere esta unidad, sus modelos tienen Deep Strike y Teleport Assault": sincronizado por eventos sobre la unidad anfitriona (el guardaespaldas es el host). Test `abil_ei` (sin líder: nada; con líder: `mods.deepStrike` y `mods.teleportAssault` en todos los modelos; otra unidad intacta).
- Limitación: el motor no tiene aún una mecánica propia de Teleport Assault; se marca `mods.teleportAssault` (lo leen +3 de carga de otras habilidades) y Deep Strike sí es operativo. El efecto se recalcula en eventos, no de forma continua.

## Lote EJ — Kill Team (Aquila)
- T mayoritaria (empate → la más alta) ya vivía en `targetToughness`; la habilidad queda registrada como instalada. Gravis Veteran ocupan 2 huecos de transporte (`transportSlotsFn`, identificados por la etiqueta del modelo). Test `abil_ej`.
- Pendiente: Torture Device / Pain Engine (fichas de Dolor), Rearm Reload Fire (Órdenes), Webway Strike, Taktikal Know-wotz.

## Lote EK — Rearm, Reload, Fire (Field Ordnance Battery, Heavy Mortar Team)
- Efecto de batalla `atk.abil` SUSTAINED HITS 1 (ranged) con condición: la unidad bajo una Orden (efecto «Order – …»), con `tf(u).stationary` y, en la Batería, arma [HEAVY]. Test `abil_ek` sobre la condición (sin orden / sin quieta / con ambas / movida).
- Limitación: comprobado a nivel de condición, no con una tirada completa de ataque.

## Lote EL — Webway Strike (Webway Gate)
- Al llegar de Reservas Estratégicas una unidad AELDARI aliada, popup opcional: colocación totalmente a ≤6" del Gate (sin la restricción de 9" ni la de Alcance de Enfrentamiento). Si queda enganchada cuenta como carga (`tf.charged`) y puede luchar. Cambio de motor: `ingressMove` admite `opts.allowEngaged`. Test `abil_el`.
- Limitación: «totalmente a 6"» se valida por modelo (distancia de peana al Gate); no se aplican otras restricciones de la zona de despliegue enemiga a esta colocación.

## Lote EM — Validación de WARLORD por habilidad (muster)
- `validateRoster` rechaza como WARLORD a cualquier unidad cuya habilidad diga «cannot be selected to be your WARLORD» (Jokaero Weaponsmith). Cierra el pendiente de EH/ED. Test `abil_em`. Los modelos Unaligned Forces ya estaban cubiertos.
- Las entradas del barrido «Strike Force: Up to 500 pts / Onslaught» (Aegis Defence Line, Drones, Archivist…) son texto de reglas Unaligned Forces ya implementadas en muster; fortificaciones tipo Tectonic Fragdrill/Castellum/Skyshield (colocarse sobre secciones) requieren geometría de terreno y siguen pendientes.

## Lote EN — Defence Line (Wall of Martyrs)
- Ya implementada en el motor (attack.js: salvación 4+ para INFANTRY con cobertura de la fortificación; combat.js: cobertura por fortificación interpuesta); solo faltaba registrarla como instalada. Test `abil_en` (registro) + lote84 (geometría).
- Vengeance Weapon Battery «Automated Defences»: texto fuente corrupto por OCR (cláusula del quad-lascannon ilegible) → NO se implementa hasta disponer del texto limpio (curl del Munitorum/Wahapedia).
- Siguen pendientes por requerir geometría de secciones de fortificación: Tectonic Fragdrill, Castellum Stronghold, Skyshield Landing Pad.

## Lote EO — Deeds of Legend, Never Shall the Standard Fall, Catechism of Death, Icon of Old Caliban
- Bladeguard Ancient: +1 A cuerpo a cuerpo mientras esté en alcance de objetivo (cond con `inObjectiveRange`). Ancient in Terminator Armour: -1 a herir si S>T con `objRange`. Kill Team Cassius: [DEVASTATING WOUNDS] en melé solo mientras viva el modelo Cassius. Ravenwing Darkshroud: Stealth a unidades DARK ANGELS aliadas a ≤6" (auraSync). Test `abil_eo`.
- Limitación: los tres primeros se comprueban sobre la condición del efecto, no con una tirada completa; el Stealth se recalcula en eventos.
- Pendientes vistos en el tramo 1-60: Marneus Calgar/Guilliman (Codex Adept: doctrinas), Thunderhawk Insertion, Old Greymanes (split), Veiling Smoke/Swift Ruin (-1 CP estratagema), Hero of Lion's Gate, Master of Ka'tahs, Gift of Chaos, Aspire to Glory/Unholy Power (Dark Pact), Crushing Charge, Rituals de Magnus, Scryer of Fates.

## Lote EP — Veiling Smoke (Rhino), Swift Ruin (Venatari)
- «Puedes apuntar a esta unidad con Smokescreen / Rapid Ingress sin importar otros usos esta fase; ese uso cuesta -1 PC y no impide otros usos»: la mecánica ya existía en strat.js (coste y repetición); se amplía el reconocimiento del texto (con viñetas) en unitabil.js. Test `abil_ep` (coste 1 sin habilidad, 0 con ella).
- Limitación: el test cubre el coste; la repetición en la misma fase ya la cubre `freeRepeatAbil`.

## Lote EQ — Rites of Thermal Appeasement (Hellblaster Squad)
- Nueva mecánica de motor: `u.flags.hazardWeaponMod = {n, re}`; en `combat.js` las tiradas de Hazard de las armas que casan con `re` (Plasma Incinerator / Plasma Pistol) se hacen con +N, el resto sin modificador (dos lotes de tiradas). Test `abil_eq` con disparo real (hazardAll) y `hazardRollsA` espiado.
- Limitación: las armas con modificador y sin él tiran en lotes separados; los mortales se aplican por lote.

## Lote ER — Crushing Charge (Mutilators)
- Repetición de carga (`flags.rrCharge`) y, al terminar la carga, tirada de un D6 por modelo enganchado con la unidad enemiga elegida: por cada 4+ sufre D3 heridas mortales (mismo patrón que Monstrous Charge). Test `abil_er` (rrCharge + heridas mortales reales).
- Limitación: el test no fija los dados; comprueba que en varias cargas simuladas se producen heridas.

## Lote ES — Fichas (Bondsman) de Imperial Knights
- 12 habilidades «(Bondsman)» (Crusader, Defender, Errant, Gallant, Paladin, Warden, Preceptor/Mentor, Atrapos, Castigator, Lancer, Magaera, Styrix) registradas como instaladas: su efecto ya lo aplica `armyrules.js` (tabla BD + popup selectBondsman a ≤12", `flags.bondsman`), probado en knights.test.js y abil_dj. Test `abil_es` (registro).
- Pendiente: Ram Jets (Knight Destrier), Spirit Snare, Immaterial Flare, Discordant Disruption, Assault Ramp (Chaos Land Raider), Airborne Predator (Heldrake +1 impactar a FLY), Been There Seen it Killed it (Straken), Rapid Strike Vehicle (Centaur OC), Independent Operatives, Powerful Volley (Rapier: ya hecho en otra variante), Tracking Target, Armoured Defender, Targeting Coordinates, Sentry Programming (Tarantula; strat.js), Aegis Defence Line (Defence Line ya existente).

## Lote ET — Airborne Predator (Heldrake), Been There Seen it Killed it (Straken), Rapid Strike Vehicle (Centaur RSV)
- Heldrake: +1 impactar contra unidades con FLY; Straken: repetir impacto y herida en melé si cargó este turno (`tf.charged`); Centaur: +1 OC por cada 3 modelos embarcados (`ocBonusFn`, dinámico). Test `abil_et` (condiciones y OC real con unidad embarcada).
- Pendiente: tercera variante del Heldrake (Emperor's Children: heridas mortales al pasar por encima de enemigos tras un Normal move; requiere registrar las unidades sobrevoladas).

## Lote EU — Armoured Defender (Malcador Defender), Tracking Target (Colossus)
- Armoured Defender: se amplía el handler de Sentinel Construct (unit/model, orden de la frase) → `snapMinHit` 5 al ser objetivo de Fire Overwatch. Tracking Target: el Colossus siege mortar obtiene [ANTI-MONSTER 5+] y [ANTI-VEHICLE 5+] solo si el Colossus se quedó quieto (`tf.stationary`). Test `abil_eu`.
- Limitación: Tracking Target comprobado a nivel de condición del efecto, no con una tirada completa.

## Lote EV — Defence Line (Aegis Defence Line)
- Motor: la salvación 4+ por cobertura de barrera ahora reconoce «terrain feature» además de «fortification» y exige la palabra clave de la frase (ASTRA MILITARUM INFANTRY) en attack.js; combat.js y unitabil.js con el mismo patrón. Test `abil_ev` con ataque real (S8 AP-3; con barrera el Cadian salva con el 4 forzado, sin ella pierde la herida).
- Variante «AEGIS DEFENCE LINE WITH WEAPON EMPLACEMENT» (INFANTRY genérico, «this Fortification»): ya cubierta por el patrón anterior.

## Lote EW — Divination (Regimental Attachés)
- Los refuerzos enemigos no pueden colocarse a ≤12" del modelo Astropath (sí cerca del resto de la unidad). Motor: las prohibiciones de colocación (`game.setupBans`) admiten `models()` para limitarlas a modelos concretos (phase_adv.js). Test `abil_ew` con `ingressMove` real (rechazado a 11,5" del Astropath; aceptado cerca de otro modelo de la unidad).
- Limitación: solo afecta a ingresos desde Reservas (Deep Strike/Rapid Ingress/etc. vía ingressMove), no a otras formas de «set up as reinforcements» fuera de ese flujo.

## Lote EX — Targeting Coordinates (Praetor)
- Motor: `u.flags.indirectNoPenaltyFn(w)` (combat.js) permite anular la penalización de Indirect Fire por arma. Praetor: con una Orden activa, el Praetor launcher (ambos perfiles) ignora la penalización al impacto por objetivo no visible. Test `abil_ex` con disparo real (minHit ≥4 sin Orden; 0 con Orden).
- Pendiente de este tramo: Hero of Lion's Gate (Valerian: cambiar a 6 una tirada de impacto/herida/salvación; requiere popup por tirada y es posiblemente una vez por batalla — texto fuente sin límite explícito, revisar FAQ), Master of Ka'tahs (Shield-Captain: estado «readied», sin mecánica en el motor), Independent Operatives (Cadian Recon: duración de Órdenes hasta nueva Orden/battle-shock; revisar detrules.js).

## Lote EY — Gravitational Field (Tesseract Ark), Lanced Obliteration (Scorpion)
- Gravitational Field: `flags.chargePenalty = 2` (phase_fight toma el máximo entre objetivos → no acumulativo). Lanced Obliteration: `flags.ddLanced`; `ddThr` baja el umbral de Deadly Demise a 4+ si el modelo lo destruyó el «twin Scorpion pulsar» de esa unidad. Test `abil_ey` (flag + ddThr real; arma/unidad distinta no cambia).
- Limitación: el -2 de carga se comprueba por el flag; la resta efectiva ya la cubre el mecanismo de chargePenalty de phase_fight.js.

## Lote EZ — Capacidades de transporte («This model has a transport capacity of …»)
- ~102 entradas del barrido (83 nombres de unidad, 122 datasheets) eran el texto de capacidad de transporte, que ya interpreta `roster.parseCapacity` (u.capacity: n + allow) y aplica `canEmbark` (phase_adv.js); solo faltaba registrarlas en unitabil.js. Verificado: las 122 datasheets afectadas obtienen `u.capacity.n > 0`. Test `abil_ez` (Ynnari Raider: lista por nombre; Manta: Strike Team/Hammerhead/Broadside sí, Riptide W14 e Intercessors no).
- Limitación: los límites de categoría del Manta (máx. 4 vehículos / 8 battlesuits dentro de la capacidad total) no se contabilizan por separado; solo el filtro de tipo y Heridas por unidad.
- Tras este lote 'unparsed' queda en 70 (el resto son fichas de Unaligned/fortificaciones con secciones, Orders, Bondsman-like, Pain tokens, etc.).

## Lote FA
- Codex Adept (Calgar, Guilliman): las tres doctrinas (assault/devastator/tactical) activas desde el inicio de la batalla para esa unidad (efecto 'battle' + u.flags.doctrines). Test abil_fa.
- Sentry Programming (Tarantula): registrada; coste 0 PC y repetición resueltos en strat.js (freeRepeatAbil). Test abil_fb.
- Authority of the Inquisition: registrada; resuelta en canEmbark.
- 'unparsed' 70 → 66; 'timing' 44. Fallos previos lote58/63/64/69/70 sin cambios.

## Lote FB
- Rapier Laser Destroyer Battery · Powerful Volley: armas Heavy con [LETHAL HITS] solo con Orden activa y habiendo permanecido estacionaria (patrón de Rearm, Reload, Fire generalizado a Sustained Hits 1 / Lethal Hits). Test abil_fc.

## Lote FC
- Chosen of the Emperor (Emperor's Champion): muster.js valida «You cannot include more than N X unit(s) in your army» (genérico). Test abil_fd.
- Thunderhawk Insertion (Calgar): en Declare Battle Formations elige una unidad amiga GRAVIS/PHOBOS/TACTICUS que obtiene Deep Strike (popup de uso + selección). Test abil_fe.
- Pendiente: Captain of the Honour Guard (Cato: Leader→Support si hay Calgar; requiere cambio de rol en muster/attach).

## Lote FD
- Assault Ramp: variante Chaos Land Raider (assault disembark forzado tras Normal move) y variantes Proteus/Spartan/Prometheus (flag chargeAfterNormalDisembarkAny: elegibles para cargar tras desembarcar de un Normal move; phase_adv.js). Test abil_ff comprueba flags (no el desembarco completo).
- Librarian / Chief Librarian / Wurrboy: texto «psychic abilities listed in the Psychic Abilities section» registrado (las habilidades las instala psychic.js).
- Pendiente: Ram Jets (Knight Destrier, +D3" Move al seleccionar Normal/Advance).

## Lote FE
- Ram Jets (Knight Destrier): nuevo evento 'unitNormalMoving' (phase_move.js) además de 'unitAdvancing'; D3 → +D3" al Move hasta el final de la fase. Test abil_fg.
- Lethal Ichor (Chaos Spawn): attack.js cuenta cada ataque cuerpo a cuerpo asignado a la unidad (por unidad atacante); al terminar de luchar (afterFight) se tiran hasta 6D6, 4+ = 1 herida mortal al atacante. Test abil_fh. Limitación: se cuenta en la asignación de salvaciones (ataques con [NO SAVE]/devastating-mortal no entran en ese recuento).

## Lote FF
- Blood-hungry Annihilator (Chaos Predator Annihilator): re-roll de herir y de daño contra el objetivo MONSTER/VEHICLE más cercano a ≤18" (cond closest+kw). Test abil_fi.
- Agile (Skathach Wraithknight): moves.js nueva marca moveOverNonTitanic (atraviesa modelos enemigos no TITANIC) + moveOver4 para terreno ≤4". Test abil_fj. Limitación: la comprobación de "otros modelos" cubre modelos enemigos (los amigos ya se atraviesan).

## Lote FG
- Swallow Whole (The Red Terror): Critical Wound con la gaping maw contra INFANTRY/MOUNTED/BEASTS (atk.crit wound n=-1 con wName+kw) y recupera D3+2 heridas al destruir un modelo de esos tipos con ese arma (killedByAtk). Test abil_fk.
- Destroyer of Futures (Defiler): strat.js RE_CO: Counter-offensive -1 PC y repetible sin bloquear otros usos. Test abil_fl.
- Pendiente: Ensorcelled Destruction/Annihilation (necesita registro de unidades alcanzadas por ataques psíquicos de THOUSAND SONS PSYKER esta fase).

## Lote FH
- Forwards, for Blood! (Master of Executions): la unidad liderada repite Advance (advReroll) y la tirada D6 del Blood Surge move (surgeReroll → popup rerollSurge en el handler de Blood Surge). Test abil_fm comprueba la concesión de flags al adjuntar (no la tirada completa del surge). Nota: attachUnits(guardaespaldas, líder,'leader').
- Meet Any Challenge (Chaos Rhino): en el movimiento rival, cuando un enemigo es colocado o termina Normal/Advance/Fall Back a ≤8", las unidades embarcadas pueden desembarcar (popup por unidad + disembarkMove). Test abil_fn.

## Lote FI
- Ensorcelled Annihilation / Ensorcelled Destruction (Chaos Predator): nuevo registro `flags.psyHits` (attack.js al impactar un ataque [PSYCHIC]; armyrules.js para el ritual Doombolt). Annihilation: repetir impactar y daño contra MONSTER/VEHICLE alcanzado; Destruction: +1 Fuerza y +1 AP contra el resto. Solo cuenta si el atacante psíquico es una unidad propia THOUSAND SONS PSYKER y en la misma fase. Test abil_fo.
- Limitación: otros rituales/habilidades psíquicas que causan heridas mortales sin ataque (aparte de Doombolt) no registran psyHits.

## Lote FJ
- Aspire to Glory (Exalted Champion): al hacer Dark Pact (evento darkPactMade), +D3 a la Fuerza de las armas del modelo hasta fin de fase. Unholy Power (Sorcerer on Bike): +1 a herir en sus ataques [PSYCHIC] tras un Dark Pact. Gift of Chaos (Sorcerer): tras disparar/luchar elige una unidad enemiga impactada por armas [PSYCHIC]; test de Ld, si falla D3 heridas mortales. Test abil_fp.
- Limitación Gift of Chaos: si es líder adjunto, el recuento de hitUnits/hitWeps se toma de la unidad que ataca (no se distingue por modelo).

## Lote FK
- Spirit Snare / Immaterial Flare (variante sin corchetes «Psychic test result») registradas. Immaterial Flare ahora solo suma +1 al Canalizar el Warp (armyrules.js pasa ch a psyTestBonusFns). Test abil_fq.
- Discordant Disruption (Infernal Enraptures): unidades enemigas PSYKER a ≤12" reciben flags.hazardPsychic (armas [PSYCHIC] = [HAZARDOUS]); se retira al alejarse/destruirse la fuente. Test abil_fr. Limitación: combat.js solo evalúa hazardPsychic en la fase de disparo (las armas psíquicas cuerpo a cuerpo no hacen tirada de Hazard con este flag).

## Lote FL
- Old Greymanes (Grey Hunters): en Declare Battle Formations pregunta (popup) si dividir la unidad en dos con un número de modelos lo más igual posible (phase_misc.equalSplit, flag equalSplit). Test abil_fs. Limitación: la nota de qué modelos forman cada unidad es automática (primera mitad / segunda mitad), sin elección del jugador.
- High Rune Priest (Njal) y Waaagh! Energy (Weirdboy): texto de habilidades psíquicas registrado (psychic.js ya las instala).
- Pendiente: Taktikal Know-wotz (Kommandos: split en 2×5 + elegir Bomb Squig / Found 'Em!).

## Lote FM
- Subterranean Assault (Hades Breaching Drill): al colocarse con Deep Strike (ingreso), ofrece colocar una unidad ASTRA MILITARUM INFANTRY de Reservas a ≤9" del Drill y a >8" de enemigos (ingressMove con each personalizado). Test abil_ft (valida la restricción de posición; el movimiento real se simula).
- Independent Operatives (Cadian Recon Squad): armyrules.giveOrder da duración 'battle' a las Órdenes de esa unidad y sustituye la anterior; fallar Battle-shock termina la Orden. Test abil_fu (comprueba flag y fin por Battle-shock; la emisión de Orden no se ejercita en el test).

## Lote FN
- Waaagh! Effigy (Stompa): la unidad está siempre riled up (efecto unit.flag riledUp, duración batalla). High-intensity Markerlights (Tetras): re-roll de impactar de unidades guiadas contra su unidad spotted cuando Tetras es observadora. Pain Engine (Cronos) y Torture Device (Talos): texto registrado (ya resueltos en armyrules.js, Power from Pain). Test abil_fv.
- Pendiente (sin cambios): Droneport, Tidewall Defence Platform, Tectonic Fragdrill y Designer's Notes (fortificaciones/fichas).

## Lote FO
- Tidewall Defence Platform (Tidewall Shieldline): si la unidad está equipada (flags.defencePlatform o «equipped» de la hoja) sus Wounds pasan a 15. Test abil_fw. Limitación: aún no hay interfaz de selección de equipo para activar el flag (queda en el pendiente «setup.js attach UI»).
- Designer's Note de Armorium Cherub y Squig Mine: fichas físicas; registradas (el uso único lo controla la propia habilidad). Big Gunz (Grot Crew) sigue en 'timing'.
- Pendiente: Tectonic Fragdrill / Consecrated Ground (estar encima de las secciones de suelo de fortificaciones: el motor no modela suelos), Droneport (el arma del drone defender dispara a todos los objetivos elegibles).

## Lote FP
- Arch-Sorcerer of Tzeentch (Ahriman): +1 al resultado del test psíquico de sus Rituales (flags.ritualBonus). Lord of the Planet of the Sorcerers (Magnus): hasta 2 Rituales por turno y +2 al resultado (flags.ritualMax=2). armyrules.js (Cabal of Sorcerers) cuenta intentos por modelo y suma el bono. Test abil_fx comprueba flags (no la tirada completa del Ritual).
- Airborne Predator (Hive Crone, Heldrake variante 1): +1 a impactar contra unidades con FLY. Heldrake sigue 'unparsed' por la variante de heridas mortales al sobrevolar.

## Lote FQ
- Heldrake · Airborne Predator (3.ª variante): tras un movimiento Normal elige una unidad enemiga sobrevolada (movedOver); 2D6 (+1 a cada resultado si puede FLY); por cada 4+ D3 heridas mortales. Popup de uso. Test abil_fy.
- Unaligned Forces: líneas «Up to N pts» (WStrike Force / Onslaught: ruido de tabla OCR) registradas; el tope de puntos y la prohibición de WARLORD ya se validan en muster.js.

## Lote FR
- Ahriman · Scryer of Fates: regex de redespliegue (Precognisant/Master of Deceit) ampliada a THOUSAND SONS y a «you can select». Reutiliza el popup de destino (reservas / volver a desplegar).
- Ciaphas Cain · Trapped by Excuses: flag noRedeploy; las habilidades de redespliegue lo ignoran a él y al transporte donde va embarcado.
- Shield-Captain · Master of Ka'tahs: registrada; el efecto (readied una vez por ronda) ya lo da armyrules (Martial Ka'tah).
- Test abil_fz comprueba instalación y flag, no el flujo completo de redespliegue.

## Lote FS
- Cato Sicarius · Captain of the Honour Guard: si el ejército incluye a MARNEUS CALGAR, su rol pasa a SUPPORT (la unión usa sheet.role). Limitación: la validación de muster antes de partida aún usa el rol original. Test abil_ga.

## Lote FT
- Valerian · Hero of Lion's Gate: sixChanger sin límite (per:'none') para tiradas de impacto, herida y salvación de este modelo; popup por tirada. El texto fuente no fija límite; si las FAQ lo limitan, cambiar a per:'battle'/'round'. attack.js: sixChanger admite per:'none'. Test abil_gb.

## Lote FU (revisión de fallos antiguos lote58/63/64/69/70)
- Causa común: los tests apuntaban a datasheets cuyas habilidades cambiaron en la base de datos (Eliminator Squad ya no tiene el efecto al permanecer inmóvil, Razorback/Venerable Dreadnought tienen variantes por facción con habilidades distintas, Scout Squad ya no vuelve a reservas, Kharn ya no existe). No eran fallos del motor.
- Corregido: lote58 → ELYSIAN SNIPER SQUAD (Mark the Target); lote63 → regex Fire Support y fase de disparo activa; lote64 → variante Grey Knights del Venerable Dreadnought; lote69 → FLESH HOUNDS (Hunters from the Warp); lote70 → KHÂRN THE BETRAYER (con acento, Berzerker Frenzy). Suite completa en verde (comprobado tras la corrección).

## Lote FV
- Tidewall Droneport · Droneport: flag allEligibleTargets; en la selección de objetivos (combat.js) el arma de los drones genera una entrada por cada unidad enemiga que sea objetivo elegible (ataques completos contra cada una, sin popup de elección). Test abil_gc.

## Lote FW
- Kommandos · Taktikal Know-wotz: en Declare Battle Formations (phase_misc.taktikalSplit, tras equalSplit) una unidad de 10 modelos puede dividirse en dos de 5; popup de uso y popup para elegir cuál conserva Bomb Squig y cuál Found 'Em! (flags noBombSquig / noFoundEm, comprobados por ambas habilidades). Solo se ofrece con exactamente 10 modelos (starting strength 5 + 5). Los tokens Bomb Squig / Kommando Grot siguen siendo el recordatorio ya existente. Test abil_gd.

## Lote FX
- Vengeance Weapon Battery · Automated Defences: el texto de la BD estaba corrupto por OCR; se contrastó con el texto limpio de Wahapedia. Tres efectos permanentes sobre la unidad (+1 a impactar contra la unidad enemiga más cercana): Punisher gatling cannon si no es MONSTER/VEHICLE; battle cannon si es MONSTER/VEHICLE; quad-lascannon si puede VOLAR. Test abil_ge (condiciones de cada efecto; no hay variante de la BD con quad-lascannon/Punisher equipado, solo battle cannon).
- Pendiente: corregir el texto fuente de esta habilidad en la BD con el limpio.

## Lote FY — 'unparsed' llega a 0
- Tectonic Fragdrill / Castellum Stronghold / Skyshield Landing Pad: registrados como permiso de colocación (flag floorPlacement). LIMITACIÓN HONESTA: el motor es 2D y no modela techos, rampas ni plataformas, por lo que (a) la colocación no se restringe ni se concede (no hay nada que impedir) y (b) el invulnerable 5+ contra ataques a distancia de Skyshield sobre la plataforma NO está implementado. Queda como tarea de modelado de fortificaciones.
- The Archivist · Onslaught: ruido de tabla Unaligned (OCR «he vaur Warlard»); regex tolerante.
- Test abil_gf comprueba instalación y flag, no efectos de plataforma.
- Estado: unparsed 0; timing 44; pendientes: muster del rol Support de Cato, límite de Hero of Lion's Gate (FAQ), texto fuente de Automated Defences en la BD, modelado de plataformas de fortificación.

## Lote FZ — revisión de 'timing'
- Hallazgo: 'timing' son habilidades NO instaladas (el texto no coincide con ningún patrón); no son habilidades «sin momento». Varias ya tenían handler pero con regex que exigía corchetes ([INDIRECT FIRE]) que la BD actual no trae.
- Artillery Team · Remorseless Barrage: regex con corchetes opcionales; tras disparar, la unidad impactada con un arma Indirect Fire hace test de battle-shock (−1 a infantería impactada por multiple rocket launcher). Test abil_gg.

## Lote GA — 'timing'
- Tyranid Warriors (bio-armas cuerpo a cuerpo) · Adaptive Instincts: el handler exigía el prefijo «errata»; ahora acepta el texto actual. Elige +1 F o +1 R una vez por fase (al ser seleccionada para luchar o al ser objetivo). Test abil_gh.
- Tzaangor Shaman · Sacrificial Blessing: corchetes opcionales en [PSYCHIC]; instalada. Test abil_gi (solo instalación).
- Scout Squad · Flexible Asset: flags actionAfterAdvance/actionAfterMove; puede iniciar acción tras Avanzar o Retirarse. Test abil_gj.
- Quedan en timing las demás (ver /tmp/sweep_timing.txt).

## Lote GB — 'timing'
- Lion El'Jonson · Master Strategist: en tu fase de Mando eliges una doctrina adicional (no sustituye a las demás ni a Combat Doctrines) hasta el inicio de tu siguiente Mando; popup de uso y de doctrina. Test abil_gk (el test fija g.combatDoctrineOps a mano; la lista real la fija la regla de ejército).
- Scout Bike Squad · Outflank: regex ampliada a «makes an ingress move … deployment zone»; marca flags.outflank (misma lógica que la variante de reservas). Test abil_gk (solo flag).

## Lote GC — 'timing'
- Khorne Lord of Skulls · Idol of Blessed Blood: flag blessingsExtraD6; armyrules suma +1D6 a la tirada de Blessings of Khorne por cada modelo con la habilidad en el campo. Test abil_gl (cuenta los dados lanzados con y sin el Lord of Skulls).
- Tempestus Aquilons · Servo-sentry: corchetes opcionales en [DEEP STRIKE]; la habilidad ya se instala (disparo con el arma centinela tras Deep Strike). Sin test de efecto nuevo (handler preexistente).

## Lote GD — 'timing'
- Chaos Rhino · Sorcerous Support: tras disparar elige una unidad enemiga impactada; hasta fin de fase las unidades amigas desembarcadas de ese transporte este turno suman +1 impactar y +1 herir en ataques psíquicos (arma PSYCHIC) contra ella. Test abil_gm (condiciones: objetivo correcto, solo psíquico).
- Kairos Fateweaver · One Head Looks Back: regex acepta «the use of the stratagem» (variante Legiones Daemonica / Scintillating Legions); registra cpTaxes (+1PC, una vez por turno, a 12"). Test abil_gn.

## Lote GE — 'timing'
- Painboy · Catch Dat Red Bit: ficha Grot Orderly (una vez por batalla, popup): en la fase de Mando, tras Crude Surgery, cura D3 heridas adicionales. Test abil_go.
- Decisiones: Azrael · Watcher in the Dark queda pendiente (el texto no fija duración del FNP 4+ contra heridas mortales); Dragon Knights · Agile Reach (objetivos cuerpo a cuerpo desde modelos no enganchados) y Hearthkyn · Luck Has… (control de objetivo persistente) requieren cambios en el motor y siguen en timing.

## Lote GF — 'timing'
- Contorted Epitome · Horrible Fascination: al inicio de la fase de disparo del rival, un solo modelo PSYKER del ejército (control por turno) puede usarla (popup): elige unidad enemiga a 12" y visible, D6: 1 → D3 heridas mortales al PSYKER; 2-5 → −1 a impactar a esa unidad hasta fin de fase; 6 → no es elegible para disparar (flags.noShootThisPhase). Test abil_gp (las tres ramas).

## Lote GG — 'timing'
- Helbrute · Frenzy (2.ª variante, una vez por turno y unidad): tras resolver el enemigo sus ataques de lucha contra esta unidad, popup; si se usa, vuelve a ser elegible (fought=false) y fija mustFightNext + fightsFirstUntil (mismo mecanismo que Counter-offensive) para que sea la siguiente en luchar. Exige que siga enganchada. Test abil_gq.

## Lote GH — 'timing' (cambio de motor)
- Lieutenant with Combi-weapon · Priority Target Identified: en tu fase de Mando eliges (popup) un elemento de terreno visible (algún vértice/centroide sin bloqueo de LOS); queda identificado hasta fin de turno (game.identifiedTerrain). Motor: game.env().turnInfo.identified + terrain.idBonus → +3" de rango de detección a unidades enemigas del identificador dentro del área. Test abil_gr (visibilidad real de infantería oculta a 16,8" antes/después/al caducar). Nota: «terrain feature» se modela como área de terreno del escenario.
- Nota de test: lote_abil_a.test.js reemplaza T.unitVisible globalmente en la línea ~742; los tests posteriores usan T.visible.

## Lote GI — 'timing'
- Regimental Attachés · Artillery Commander: al inicio de tu fase de disparo (popup) eliges unidad enemiga a 30" y visible para el modelo Master of Ordnance, no elegida antes esta fase; las armas BLAST de unidades ASTRA MILITARUM ARTILLERY amigas tienen [SUSTAINED HITS 1] contra ella hasta fin de fase. Test abil_gs (condición del efecto; el test usa el T.unitVisible falso de la línea ~742, así que la visibilidad real no se cubre aquí).
- R'varna Battlesuit · Nova Shielding: una vez por batalla (popup) al ser objetivo de un ataque a distancia: hasta fin de fase, −1 a herir si F > R (cond S>T existente). Test abil_gt.

## Lote GJ — 'timing'
- The Twin Lance · Retro-thrusters: al final de la fase de lucha, si la unidad era elegible para luchar, popup con tres opciones (no mover / movimiento normal de hasta 6" / retirada); usa runMove del motor. Test abil_gu (runMove simulado: tipo y distancia; no valida el movimiento real).
- HALLAZGO DE DATOS: Lion El'Jonson (Primarch of the First Legion), Commissar Yarrick (Hero of Hades Hive), Angron (Wrathful Presence), Abaddon (The Warmaster), Fulgrim, Thulia Ghuld, etc. dicen «select one of the abilities in the X section (see below)»; las habilidades de la sección NO están en la BD de datasheets (solo la cabecera). Para implementarlas hay que extraer el texto de la sección (p. ej. de las hojas de datos), no es un problema de regex. Pendiente de fuente.

## Lote GK — 'timing'
- Neurotyrant · Psychic Terror: la Sombra en el Warp aplica −1 adicional (acumulado al de SYNAPSE) al test de Battle-shock de cada unidad enemiga si hay algún Neurotyrant en el campo (armyrules.js).
- Haemonculus · Pain Adept: ya estaba en armyrules (D6, 4+ → Pain token); ahora se reconoce como instalada (antes figuraba 'timing').
- Commissar Graves · Mechanised Spearhead: al desembarcar en tu fase de Movimiento una unidad ASTRA MILITARUM REGIMENT de un transporte a ≤6" de Graves, popup para emitir 1 Orden (cualquiera, sin contar el límite de Órdenes). Test abil_gv. Límite: Graves no consta en la tabla de oficiales de Voice of Command (OFF) para sus Órdenes de inicio de Mando.

## Lote GL — 'timing'
- Hunta Rig · Tramplasquig Charge: Crushing Impact −1PC al apuntar a la unidad (strat.js, patrón «when you target this unit with the X stratagem, that use is -1 CP»).
- Lifta Wagon · Da Bigger Dey Are, Da Better Dey Drop: Deadly Demise a 3+ si el modelo MONSTER/VEHICLE cae por la Lifta-droppa en tu fase de Disparo (phase_misc ddThr, flag ddLifta).
- The Twin Lance · Neocapacitor Shields: al inicio de la fase de Carga rival, popup para elegir unidad enemiga visible a 12" (no MONSTER/VEHICLE): test de Battle-shock y −1 a cargas hasta el final del turno. Test abil_gw (visibilidad simulada).

## Lote GM — 'timing'
- Aun'va · Duality Shield: una vez por batalla, al ser objetivo de un ataque (disparo vía targetsSelected, o combate al ser seleccionado para luchar una unidad enemiga enganchada) popup; si se acepta, invulnerable 2+ hasta el final de la fase. Test abil_gx (disparo). Límite: en combate se ofrece al seleccionar la unidad enemiga para luchar, no ataque a ataque; cargas/Overwatch cubiertas sólo por el disparo.
- Remora Stealth Drones · Aerial Disengagement: en el Movimiento rival, cuando una unidad enemiga termina un movimiento normal/advance/fall back a ≤8" y la unidad no está enganchada, popup para hacer un movimiento normal de hasta 6". Test abil_gy (runMove simulado).
- Orca Dropship · Jet Pack Insertion: ya estaba implementada; el regex no admitía el texto sin corchetes. Ahora se instala.

## Lote GN — 'timing'
- Azrael · Watcher in the Dark: al sufrir una herida mortal (hook en attack.mortalWounds) la unidad invoca al Vigía: FNP 4+ contra heridas mortales. El texto no da duración → hasta el final de la fase (filosofía del diseño). «Can summon» se resuelve automáticamente con anuncio, porque sólo aporta beneficio y mortalWounds es síncrono (no admite popup). La herida mortal que dispara la habilidad ya se beneficia del FNP. Test abil_gz.
- Cobra · D-rift: tras elegir objetivo del D-impaler, D6 por la unidad objetivo y cada unidad a ≤3" (5+ = alcanzada); tras disparar, D3 heridas mortales a cada unidad alcanzada. Test abil_gz (dados simulados).

## Lote GO — 'timing'
- Breacher/Strike Team · DS8 Support Turret: al permanecer inmóvil en tu Movimiento, el Shas'ui (modelo líder de la unidad) recibe la Support turret (30", A2, BS5+, S5, AP0, D1, INDIRECT FIRE, TWIN-LINKED) hasta el inicio de tu siguiente turno (startOfCommand propio). Test abil_ha. Límite: el modelo líder se toma como Shas'ui porque los modelos de la unidad comparten etiqueta.
- Big Gunz · Designer's Note: ficha recordatorio de Grot Crew, sin efecto en reglas (instalada como no-op).
- Shield-Captain in Allarus · Archeotech Teleport-shunter: si está sin enganchar y no ha sido seleccionada para mover, se ofrece al inicio de tu Movimiento; pasa a Reservas Estratégicas y hace un ingress move en la misma fase. Test abil_hb (ingressMove simulado). Límite: sólo se ofrece al inicio de la fase (el motor no tiene un punto de acción libre dentro de la fase de Movimiento), aunque el texto permita usarla en cualquier momento antes de mover la unidad.

## Lote GP — 'timing'
- Vortex Missile Strongpoint · Vortex: tras elegir objetivo del Vortex missile battery, D6 por la unidad objetivo y por cada otra unidad ENEMIGA a ≤3"; 4+ = alcanzada; tras disparar, D3 heridas mortales a cada una. Test abil_hc (dados simulados). El texto de BD trae el bloque DAMAGED corrupto: se ignora al reconocer la habilidad; el efecto DAMAGED del Strongpoint NO está verificado contra fuente limpia.
- Hearthkyn Warriors · Luck Has. Need Keeps. Toil Earns: al final de tu Mando, objetivos controlados a alcance de la unidad quedan «secured» (mecanismo del motor) hasta que el Nivel de Control rival sea mayor. Test abil_hd.
- BLOQUEADO — habilidades de «section»: Yarrick (Hero of Hades Hive: Counterstrategist / Decisive Command / Inspiring Hero) y Abaddon (The Warmaster: Paragon of Hatred / Mark of Chaos Ascendant / Lord of the Traitor Legions) no se implementan: sólo se obtuvo texto parafraseado (WebFetch resume la página y 40k.app devuelve error), y el criterio del proyecto es texto literal de la fuente. Hace falta el texto literal (p. ej. adjuntado por el usuario o de otra fuente accesible). Lion, Angron, Fulgrim y Thulia siguen igual. Will of Iron (Yarrick): el resumen web menciona «con 3 heridas restantes»; el texto de BD no lo trae completo → verificar contra la fuente antes de dar la habilidad por correcta.

## Lote GQ — 'timing'
- Tesseract Vault · Powers of the C'tan: al ser seleccionado para disparar, popup (hasta dos veces) para elegir entre Antimatter Meteor / Cosmic Fire / Time's Arrow; se añaden al modelo hasta el final de la fase (se retiran en endOfPhase); sin elegir no puede usar las otras. Test abil_he.
- Dragon Knights · Agile Reach: se reutiliza el motor `fightReach` (phase_fight): un modelo no enganchado a ≤3" de una unidad enemiga enganchada con su unidad puede apuntarla con armas cuerpo a cuerpo. Test abil_he sólo comprueba el flag (no una lucha completa). Nota: «within 3"» se mide con la misma función que fightReach (G.within).
- Imperial Fortress Walls · Fortress: sigue sin instalarse (despliegue en contacto de todas las partes + DAMAGED −1 al impactar); pertenece al modelado de fortificaciones pendiente.

## Auditoría final (lotes FQ–GQ)
- Suite: 312 archivos de test, sin FAIL. Barrido de habilidades: unparsed 0, timing 8 (7 «section» sin texto literal + Imperial Fortress Walls).
- engine/ y wh40k/engine/ coinciden (el repo sólo añade tests antiguos). app/www/engine.bundle.js regenerado con esbuild (engine/index.js, iife, WH40K); copia previa en /tmp/engine.bundle.bak.js; carga correctamente en un contexto vm. No se ha publicado ningún artefacto.
- Pendientes: texto literal de las secciones (Yarrick, Abaddon, Lion, Angron, Fulgrim, Thulia); FAQ de Hero of Lion's Gate; texto limpio de Automated Defences y del DAMAGED de Vortex; modelado de fortificaciones/plataformas (Imperial Fortress Walls, Skyshield 5+); Graves en tabla OFF de Voice of Command; rol Support de Cato en muster; Will of Iron (Yarrick) a verificar.

## Lote GR — habilidades de «section» (desbloqueadas)
Fuente: texto literal de Wahapedia 11e conservado en `armyrules/ds_cache/*.json` (copia en `engine/section_abilities.json`); sustituye al aviso «BLOQUEADO» del lote GJ–GQ. Test: `engine/test/lote_abil_sec.test.js` (todos con efecto real).
- Mecanismo común: `pickMode` (ahora con `'oppCommand'` y `alsoBefore` para elegir antes de un evento) + `auraSync` (regla 22.01: el aura incluye al propio modelo). La elección dura «hasta el inicio de tu próxima fase de Mando» (Angron: de la ronda; Fulgrim: del Mando rival).
- **Abaddon · The Warmaster** (una de tres): Paragon of Hatred (repetir tirada de impacto, HERETIC ASTARTES sin DAMNED a 6"), Mark of Chaos Ascendant (salvación invulnerable 4+ a INFANTRY/MOUNTED), Lord of the Traitor Legions (repetir Liderazgo/Battle-shock).
- **Lion El’Jonson · Primarch of the First Legion** (hasta dos): Mist-wreathed Shadow Realms (si no está enganchado → Reservas Estratégicas; ingreso en tu próxima fase de Movimiento, incluso en el primer turno), Martial Exemplar (repetir 1 a impactar/herir cuerpo a cuerpo a DARK ANGELS a 6"), No Hiding from the Watchers (FNP 5+ contra psíquico y mortales).
- **Angron · Wrathful Presence** (una por ronda, elegida ANTES de la tirada de Blessings: nuevo evento `beforeBlessingsRoll`): The Blood God’s Favour (repetir hasta seis D6 de Blessings; popup `bloodGodReroll`), Overwhelming Wrath y Driven by Ultimate Rage. De paso se corrige el mensaje de la tirada de Blessings, que quedaba dentro de un comentario y no se mostraba.
- **Fulgrim · Daemon Primarch of Slaanesh** (una, al inicio del Mando rival): Beguiling Form (−1 a impactar contra él), Daemonic Speed (Fights First), Enthralling Hypnosis.
- **Overwhelming Wrath / Enthralling Hypnosis**: nuevo registro `game._fbForce` leído por `fallbackGaze` (psychic.js): al elegir una unidad enemiga a 6" para Fall Back hace Liderazgo; si falla, `Remain Stationary`.
- **Thulia Ghuld · Rod of the War Forge**: Fanatical Devotion / Adaptive Tactics (unidad SKITARII o THULIA GHULD a 6" elegible para disparar y declarar carga tras Advance / Fall Back) y The Fires of Mars (Conqueror + Protector Imperative, exportados como `game._IMP`); el efecto termina al inicio de tu próxima fase de Mando.
- **Commissar Yarrick · Hero of Hades Hive** (opcional): Inspiring Hero (repetir Liderazgo/Battle-shock a ASTRA MILITARUM a 6"); Decisive Command (la próxima Orden a una unidad a 12"; si es la primera Orden del ejército en el Mando, afecta también a las elegibles a 6" de ella; la elección se hace antes de emitir Órdenes: evento `beforeOrders`); Counterstrategist (al final del Movimiento rival: unidad enemiga puesta/movida a 8" + unidad REGIMENT visible a 6" que no hizo movimiento normal ni fue objetivo de Fire Overwatch → mover D6", disparar con impacto sólo con 6 sin modificar —flag `hitOnly6`→`minHit`— o declarar carga sin bonus que debe terminar enganchada). La errata de la 3.ª viñeta no cambia el efecto.
- **Yarrick · Will of Iron**: ya instalada al ampliar `EV_REVIVE` («remove it from play, then…», 2+, 3 heridas).
- **Voice of Command** (líneas ORDERS leídas de Wahapedia 11e v1.2, confirmadas en dos búsquedas independientes): COMMISSAR YARRICK «up to 2 Orders to REGIMENT, SQUADRON or TITANIC units»; COMMISSAR GRAVES «1 Order to REGIMENT or SQUADRON units… only the Move! Move! Move!, Duty and Honour! and Fix Bayonets! Orders»; COMMISSAR GRAVES ON FOOT «1 Order to REGIMENT units…» con las mismas tres Órdenes.
- Pendiente: Imperial Fortress Walls (modelado de fortificaciones/plataformas).

## Lote GS — fortificaciones y pendientes
- **Skyshield Landing Pad**: invulnerable 5+ contra ataques a distancia para un modelo amigo sobre la plataforma (`flags.skyshieldInv` leído del texto; `terrain.perchedOn` detecta la fortificación bajo el modelo; se aplica en attack.js junto a las demás invulnerables condicionales). Test en lote_abil_sec.
- **Imperial Fortress Walls · Fortress**: reconocida (`fortressContiguous`). El motor representa la fortaleza como un único modelo ya ensamblado, por lo que «todas las partes en contacto» se cumple por construcción; el DAMAGED 1-30 (−1 a impactar) lo instala el bloque genérico. Con esto el barrido de habilidades queda en **timing 0 / unparsed 0**.
- **Vortex Missile Strongpoint · DAMAGED**: el texto de la BD estaba corrupto por OCR; se instala el DAMAGED 1-10 con la cláusula limpia de Wahapedia/New Recruit (lista `OCR_DAMAGED`).
- **Valerian · Hero of Lion's Gate**: la etiqueta de la BD dice «Once per battle, per unit»; se cambia el sixChanger de ilimitado a `per:'battle'` (test abil_gb actualizado).
- **Cato Sicarius · Captain of the Honour Guard**: `muster.validateAttach` aplica el rol Support efectivo si el ejército incluye a MARNEUS CALGAR (debe adjuntarse; puede ir junto a Calgar como líder).
- **Support Vehicle (Trojan) ↔ Omnissiah's Blessing**: el mismo VEHICLE no puede elegirse por ambas en el mismo turno (marca compartida `heal:<id>` en `_abilUsed`, en ambos sentidos).
- Sigue pendiente: elección de modelo en heridas mortales (06.02, función síncrona invocada desde >120 sitios; sólo hay elección real si hay modelos no equivalentes en el mismo escalón); auditoría de límites de características (Sv/InSv/AP); **400 estratagemas** sin parsear de 1451 (cola larga de mecánicas únicas: Blessings/Imperatives propios, Flux tokens, pledge de Slaanesh, Malefic Surge, Experimental Augmentations…).

## Lote GT — estratagemas (backlog 400 → 392 sin parsear)
- Nuevas operaciones: `issueOrderNow` (Inspired Command, Snap To It: el OFFICER emite una Orden fuera del Mando mediante `game.issueOrderNow`, que reutiliza `issue` de Voice of Command) e `imp.both` (Transcendent Cogitation: Conqueror + Protector Imperative a la vez, vía `game._IMP`).
- Patrones ampliados: invulnerable/FNP contra mortales con palabra clave de unidad (Blessing Of Burning Blood, Incantation Of The Iron Soul), elegibilidad tras Fall Back/Advance con «that unit» (Feigned Weakness, Multipotentiality), +A/+S a armas de «that unit» (Avenge The Fallen, Protocol Of The Hungry Void, Fury Of The Hearth), habilidades por tipo de arma (Daemonic Fury, Cleansing Flames, Unlimited Endurance) y −1 a impactar contra la unidad (Golden Light Of The Moiraides). Test lote_strat_gt.
- El resto (392) es cola larga de mecánicas únicas (tokens, pledges, elecciones entre efectos, multiobjetivo «those units», detection range, Hallowed Ground…); cada una necesita su propio modelado.

## Lote GU — Límites de características (Rules Appendix 2, «When Modifying Characteristics»)
Texto literal (Wahapedia 11e): '-', '*' y 'N/A' nunca se modifican; tras aplicar todos los modificadores: M ≥ 1", T ≥ 1, Sv no 1+ o mejor, InSv no 1+ o mejor, Ld no 4+ (o mejor) ni 9+ (o peor), OC ≥ 0, alcance ≥ 1", A ≥ 1, WS/BS no 1+ ni 7+, S ≥ 1, AP no peor que 0, D ≥ 1.
- effects.js: `clampChar` + `unit.stat` acumula valor bruto (`m.rawProf`) y limita al final (modificadores +/− que se cancelan se aplican tras todos). `modifyAttack` limita S ≥ 1, AP ≤ 0, D ≥ 1.
- Test en lote_strat_gt.test.js. Suite verde.
- Pendiente documentado: elección de modelo del jugador en heridas mortales (attack.js `mortalWounds` síncrona, >120 llamadas).

## Lote GV — Estratagemas (cola larga)
- Hardened Killers (CSM): opciones «+1 BS armas a distancia» y «+1 A armas Rapid Fire» parseadas. Resto del backlog (~390) son mecánicas a medida (fichas, pactos, selección múltiple); se abordan por lotes.

## Lote GW — Estratagemas (cola larga, 2)
- Parseadas: Hardened Killers (+1 Sv), Defect Scrutiny (IGNORES COVER a distancia), Bulwark Imperative (invulnerable 4+).
- Heridas mortales (06.02): el motor ya asigna primero a modelos no personaje y heridos; la elección explícita del jugador sigue siendo limitación documentada (función síncrona, >120 llamadas).

## Lote GX — Estratagemas (cola larga, 3)
- Not One Backwards Step: OC ×2 (`unit.stat mul`) + flag `mustRemainStationary` que reduce `eligibleMoveTypes` a «stationary». Test añadido.
- Cola restante: dependen de mecánicas aún sin modelar (Hallowed Ground, tokens/pledges, suppressed/auspex, focus of hatred, Contract, etc.).

## Lote GY — Estratagemas (cola larga, 4)
- Virtue Of Courage (ARMIGER +1 al impacto contra la unidad elegida, fase) y Reclaim Our Honour! (ADEPTUS ASTARTES +1 al impacto, toda la batalla) vía `state` + `def.atk`.
- Pendientes que requieren modelado: IGNORES COVER contra una unidad marcada (Servo Designators, Scornful Analysis; hay `tgt._icf`), Hallowed Ground, suppressed/auspex, focus of hatred, Contract, tokens/pledges.

## Lote GZ — IGNORES COVER contra unidad marcada
- Servo Designators (MILITARUM TEMPESTUS, ataques a distancia) y Scornful Analysis (LEAGUES OF VOTANN): `state` + `def.atk abil:'IGNORES COVER'`; combat.js lo consulta al evaluar cobertura (13.08). Duración «fase» asumida; verificar contra el texto de duración de cada estratagema.

## Lote HA — Heridas mortales (06.02): elección del jugador
- `attack.mortalWoundsA` (asíncrona): si en el nivel de modelos que pueden recibir la herida (no personajes y ya heridos primero) hay modelos no equivalentes, pregunta al dueño de la unidad (`selectMwModel`, popup; la IA lo decide por autoaprendizaje en ai.js). Si todos son equivalentes no pregunta.
- Conectada en: herida crítica con mortales (attack), Deadly Demise (phase_misc), mortales de combat.js y phase_move.js.
- Conectada también en unitabil.js (85 llamadas), effects.js (16) y armyrules.js (4) donde la función es asíncrona (comprobado con `node --check` una a una). Queda 1 llamada síncrona en armyrules.js (Daemonic Terror, dentro de un callback no asíncrono): elige el motor.
- Servo Designators / Scornful Analysis: el texto no indica duración → se aplica la general «hasta el final de la fase».
- Test: lote_mw_choice.test.js.

## Lote HC — «Suppressed»
- Regla literal (Wahapedia 11e, Suppressor Squad): «While a unit is suppressed, each time a model in that unit makes an attack, subtract 1 from the Hit roll.» Patrón «Until the start of your next turn, that enemy unit is suppressed» → `state` (−1 a impactar) hasta el inicio de tu siguiente Mando.
- Daemonic Terror (armyrules.js): se mantiene síncrono porque el gancho `U.bsHooks.after` es síncrono; convertirlo exigiría hacer asíncrono el battle-shock completo (limitación documentada).
- Pendiente: Suppression Strafing / Shock Bombardment (condicionadas a battle-shock fallido o a «auspex scanned»), Hallowed Ground, focus of hatred, Contract.

## Lote HD — Hallazgo: detachment «Bastion Task Force» (Space Marines) no instalado
- No figura en detachments_raw.json / detachment_tags.json; solo existen sus estratagemas (Shock Bombardment, Heresy Undone, Light Of Vengeance, Codex Discipline, Guided Disruption).
- Texto literal (Wahapedia 11e, FAQ): «Each time an ADEPTUS ASTARTES BATTLELINE unit from your army is selected to attack, after resolving those attacks, select one enemy unit hit by one or more of those attacks. Until the end of the turn, that enemy unit is auspex scanned. Each time an ADEPTUS ASTARTES model from your army makes an attack that targets an auspex scanned unit, re-roll a Hit roll of 1.»
- Pendiente de texto literal en Wahapedia (solo hay reseñas de terceros): primera parte de «Interlocking Tactics» (BATTLELINE puede disparar/cargar tras Advance/Fall Back y empezar Actions) y los Enhancements (Hero of the Chapter, Bombast Omnivox…). Tarea siguiente: localizarlos en la página (632 k caracteres; usar offsets) e instalar la regla + estado «auspex scanned».

## Lote HE — Detachments con estratagemas pero sin regla/mejoras en datos (Faction Pack)
28 detachments aparecen en stratagems_11e.json pero no en detachments_raw.json (sin regla de destacamento ni Enhancements instalados):
Space Marines: Saga of the Hunter, Firestorm Assault Force, Vindication Task Force, Liberator Assault Group, Bastion Task Force, Saga of the Bold, Godhammer Assault Force, Reclamation Force, Lions Blade Task Force, Company of Hunters, The Angelic Host, Headhunter Task Force, Orbital Assault Force, Hammer of Avernii, Emperors Shield, Anvil Siege Force, Unforgiven Task Force, Companions of Vehemence, Armoured Speartip, Vanguard Spearhead, 1st Company Task Force, The Lost Brethren.
Imperial Agents: Ordo Xenos Alien Hunters, Ordo Hereticus Purgation Force, Ordo Malleus Daemon Hunters. T’au: Kroot Raiding Party, Starfire Cadre. Leagues of Votann: Needgaârd Oathband.
- Lectura de la página wahapedia.ru/wh40k11ed/factions/space-marines/ (632 k caracteres, offsets 0–632 k): no contiene la sección «Bastion Task Force»; las páginas de datasheet solo muestran nombres/puntos de Enhancements y el apartado FAQ con la parte «auspex scanned» de Interlocking Tactics.
- Siguiente intento: localizar la página «Faction Pack» de Wahapedia (11e v1.2) con el texto literal de estos detachments; hasta tenerlo no se instala nada por reseñas de terceros.

## Lote HF — Bastion Task Force · Interlocking Tactics instalado
- Texto literal completo (Wahapedia 11e, FAQ de datasheets Stalker/Imperial Space Marine): BATTLELINE ADEPTUS ASTARTES elegibles para disparar y declarar carga tras Advance/Fall Back; elegibles para iniciar Action tras Advance/Fall Back; tras atacar se elige una unidad enemiga impactada → «auspex scanned» hasta fin de turno; repetir impactos de 1 contra ella.
- Implementado: entrada en detachments_raw.json + RULES['bastion task force'] en detrules.js (elig + estado auspex scanned vía `u.flags.hitUnits` y `unitAttacksDone`; el jugador elige la unidad si hay varias). Test: lote_bastion.test.js.
- Pendiente: «start to perform an Action tras Advance/Fall Back» (sin restricción modelada en startAction → ya permitido), Enhancements (Hero of the Chapter 20 pts, Bombast Omnivox 15 pts, Castellum Omnivox 20 pts: solo nombres/puntos, sin texto literal) y estratagemas dependientes de auspex scanned (Shock Bombardment, Guided Disruption, Light Of Vengeance, Heresy Undone, Codex Discipline).
- Siguen sin datos los otros 27 detachments de Lote HE.

## Lote HG — Bastion Task Force: estratagemas dependientes de «auspex scanned»
- Shock Bombardment (suppressed −1 impactar) y Guided Disruption (pinned: −2 M, −2 cargas; excluye MONSTER/VEHICLE) se aplican a las unidades escaneadas ESTE turno por la unidad objetivo (`flags.auspexBy`); op `state` con `scannedBy`.
- Light Of Vengeance (habilidad elegida si el objetivo está escaneado o el portador es BATTLELINE) y Codex Discipline (repetir herir 1 si el objetivo está escaneado) con `cond.fn`; Heresy Undone: tras Advance/Fall Back todos los objetivos de disparo y carga deben estar escaneados (`targetBans`).
- CORRECCIÓN al Lote HF: las Acciones tras Advance/Fall Back NO estaban permitidas (phase_misc.js exige `actionAfterAdvance/actionAfterMove`); Interlocking Tactics ahora concede `actionAfterMove`.
- Angels Defiant ya estaba parseada. Tests ampliados en lote_bastion.test.js. Pendiente: Enhancements de Bastion (sin texto literal) y los otros 27 detachments sin datos.

## Lote HH — Bloqueo: texto literal de los 27 detachments de Faction Pack
- La búsqueda en Wahapedia solo devuelve fragmentos sueltos y mezcla ediciones (p. ej. «Armoured Speartip» aparece en 10e v1.8 y en el FAQ/Errata de 11e). No se instala nada con ese material: haría falta el texto íntegro de 11e (regla de destacamento + Enhancements) de cada detachment.
- Opciones: (a) que el usuario aporte el PDF/páginas de Faction Pack 11e v1.2; (b) seguir sin esas reglas (sus estratagemas existen, la regla de destacamento no).

## Lote HI — Focus of Hatred (Veterans of the Long War) + Endless Ire
- La regla de destacamento estaba en datos (texto literal Wahapedia 11e) pero sin instalar (todo «pending»). Ahora: al inicio de tu Mando eliges una unidad rival (popup; IA por autoaprendizaje) → hasta tu próximo Mando tus modelos HERETIC ASTARTES (salvo DAMNED) pueden repetir la tirada de impactar contra ella. FAQ: si una unidad Attached elegida se divide, cada resultante sigue siéndolo (los efectos se asocian a la unidad; a revisar en la división).
- def.atk admite `byNotKw` (exclusión por palabra clave). Endless Ire: segunda unidad «considered to be your focus of hatred» hasta tu siguiente Mando. Test: lote_focushatred.test.js.
- Comprobado: Hallowed Ground (Warpbane Task Force) y Contracts (Kabalite Cartel / Agonysts / Soulforged Warpack) ya estaban modelados en el motor.

## Lote HJ — Reglas de destacamento sin instalar: título pegado y palabras clave sin separar
- **Bug 1 (roster.js):** 115 fichas traían palabras clave con coma sin separar (p. ej. «Terminator, Deathwing», «Tacticus, Deathwing», «Imperium, Ravenwing»): esas unidades no eran TERMINATOR / TACTICUS / DEATHWING / RAVENWING / SMOKE… para ninguna regla o estratagema. Ahora se separan por comas.
- **Bug 2 (detrules.js):** el título de la regla («Wrath of the Chapter») iba en su propio párrafo pero se pegaba a la primera frase y esta no se reconocía → la regla quedaba «pending» sin instalar. Ahora se quita el título antes de analizar.
- **Bug 3 (detrules.js):** una frase de palabras clave como «ADEPTUS ASTARTES TERMINATOR» no casaba con unidades cuya clave de facción es «ADEPTUS ASTARTES» (comparaba palabra a palabra); ahora se parte en palabras clave reales (`kwPhrase`).
- Patrones nuevos (texto literal): repetir tiradas de Advance, +1 a cargas, repetir impactos de 1 (units), +1 Ld y OC (excl. MONSTER), −1 a herir con S>T (a distancia / en objetivo). Instaladas: Tacticus Attack Force, Terminator Storm Force, Ironclad Champions, Lords of the Warp, Gravis Siege Force, Fellhammer Siege-host, Mercurial Host.
- Estado: parsed>0: 52 / 278  con pending: 101. Quedan ~100 detachments con alguna frase pendiente; se abordan por lotes.
- Test: lote_detrules_title.test.js. Suite verde.

## Lote HK — reglas de destacamento: viñetas y títulos en línea
- `sentencesOf` separa viñetas («•») y frases tras «:» como reglas independientes; título pegado a la primera frase («Imperator Unleashed In a turn…») se recorta.
- Nuevos patrones: Bastions of Tyranny (+1 a impactar vs battle-shocked), Vengeful Hosts (re-roll 1 al impactar tras ingress/carga). Green Tide y Blitz Brigade instalan ambas viñetas.
- Detachments con frases pendientes: 101 → 99. Suite completa en verde.

## Lote HL — Warptide / Gravis Linebreaker Force (parcial)
- Warptide: ASSAULT en ataques a distancia tras Advance (LEGIONES DAEMONICA BATTLELINE). Pendiente: «el avance no impide declarar carga».
- Gravis Linebreaker Force: +1 a impactar a distancia tras movimiento normal. Pendiente: pérdida de [Heavy].
- Suite en verde.

## Lote HM — Frenzied Host / Renegade Raiders
- Frenzied Host: SUSTAINED HITS 1 para modelos BATTLELINE tras Advance/Fall Back.
- Renegade Raiders: ASSAULT a distancia + AP+1 contra unidades en alcance de objetivo.
- Pendiente: Cavalcade of Chaos, Tacticus Firestorm Force, Ironstorm Spearhead, mitades de Warptide/Gravis. Suite en verde.

## Lote HN — Cavalcade of Chaos / Warptide (completa)
- Cavalcade of Chaos: fall-back no impide disparar ni declarar carga (LEGIONES DAEMONICA MOUNTED).
- Warptide: el avance no impide declarar carga (BATTLELINE LEGIONES DAEMONICA).
- Pendiente: Tacticus Firestorm Force, Ironstorm Spearhead, Gravis (sin Heavy). Suite en verde.

## Lote HO — Tacticus Firestorm Force / Gravis
- Tacticus Firestorm Force: flag `rapidFireMaxRange`; combat.js trata el objetivo como a medio alcance para armas [RAPID FIRE] (hasta el alcance máximo del arma).
- Gravis Linebreaker Force: «sin [Heavy]» no cambia nada en el motor (Heavy exige unidad inmóvil y el bonus solo aplica tras movimiento normal) → completa con el +1 a impactar.
- Pendiente: Ironstorm Spearhead (re-roll de una tirada por ataque) y ~95 detachments con frases sin instalar. Suite en verde.

## Lote HP — Ironstorm Spearhead
- Ironstorm Auto-targeters: al seleccionar para disparar una unidad ADEPTUS ASTARTES VEHICLE (excl. WALKER), `flags.freeRr = {hit:1, wound:1}` (re-roll de una tirada de impacto y una de herida); se retira en afterShooting. Anuncio con popup.
- Pendiente: ~94 detachments con frases sin instalar. Suite en verde.

## Lote HQ — Elegant Brutes
- Elegant Brutes: al ser colocada (unitSetUp) una unidad EMPEROR’S CHILDREN TERMINATOR recibe +1 a las tiradas de carga hasta el final del turno (mkEff 'turn', popup).
- Sacred Champions («+1 BS y WS») sigue pendiente: el motor no tiene operación para mejorar BS/WS (característica del arma), requiere nueva mecánica.
- Pendiente: ~93 detachments con frases sin instalar. Suite en verde.

## Lote HR — Sacred Champions
- Corrección a Lote HQ: el motor ya tenía `atk.mod` con stat `bs`/`ws` (mejora la característica de habilidad, tope 2+). Sacred Champions («+1 BS y WS» CELESTIAN) instalada con ese op, solo para armas con BS/WS numérico (no N/A ni auto-impacto).
- Pendiente: Phobos Shock Force, Brethren/Gladius (doctrina adicional), Délve Assault Shift, Servants of Change y el resto (~92). Suite en verde.

## Lote HS — Doctrinas adicionales por batalla
- armyrules.js (Combat Doctrines): contador `usedN` en lugar de un Set; usos extra: Gladius Task Force (una doctrina a elegir, una vez más), Assault/Devastator/Tactical Brethren (la suya), Blade of Ultramar (cada una, si el ejército incluye a MARNEUS CALGAR).
- La pendiente se marca cubierta con COMBINE (covers «additional time per battle»).
- Test: lote_doctrine_extra. Pendiente: Phobos Shock Force, Délve Assault Shift, Servants of Change y el resto (~86). Suite en verde.

## Lote HT — Phobos Shock Force / Servants of Change / Délve Assault Shift
- Phobos Shock Force: al final de la fase de Movimiento, las unidades PHOBOS ocultas (todos sus modelos hidden) pueden repetir tiradas de herida de 1 hasta el final del turno.
- Servants of Change: mientras una unidad MUTANT amiga dispara, las unidades enemigas tienen +6" de detection range (efecto retirado en afterShooting).
- Délve Assault Shift: el patrón de BATTLELINE acepta «[KEYWORDS]» entre corchetes; Deep Strike y BATTLELINE instalados.
- Heroes of the Uprising: la cabecera «attacks can:» queda como pendiente inocua (las dos viñetas ya están instaladas).
- Suite en verde. Pendiente: ~83 detachments con frases sin instalar.

## Lote HU — Army of Faith / Freeblade Company
- Army of Faith: segundo Acto de Fe por fase para cualquier unidad ADEPTA SORORITAS (armyrules.js, junto a Consecrated Ground).
- Freeblade Company: al inicio de tu fase de Mando cada modelo IMPERIAL KNIGHTS recupera 1 herida perdida (popup).
- Pendiente (~79): Fires of Purgation, Kroot Hunting Pack, Hunting Warpack, Sekhetar Cohort, Champions of Fenris, etc. Suite en verde.

## Lote HV — Kroot Hunting Pack
- Skirmish Fighters: KROOT con InSv 6+ (cuerpo a cuerpo) y 5+ a distancia (op `unit.inv` + `ranged`), y BATTLELINE a KROOT CARNIVORE («If you select this Detachment…»).
- Pendiente (~78): Hunting Warpack, Sekhetar Cohort, Champions of Fenris, Fires of Purgation, Talons of the Norn Queen, Butchers of Khorne… Suite en verde.

## Lote HW — Sekhetar Cohort (Infusion Aura)
- Los SEKHETAR ROBOTS a 12" de una unidad THOUSAND SONS PSYKER amiga tienen +1 WS en sus ataques cuerpo a cuerpo (efecto de batalla con condición de distancia; el motor no concede habilidades a unidades, así que la condición se evalúa en el ataque).
- Pendiente (~77): Hunting Warpack, Champions of Fenris, Fires of Purgation, Talons of the Norn Queen, Butchers of Khorne… Suite en verde.

## Lote HX — Champions of Fenris / Hunting Warpack
- Champions of Fenris (Countercharge): ADEPTUS ASTARTES CHARACTER — una vez por ronda y unidad, Heroic Intervention sobre ella cuesta −1 PC (stratRule, pregunta opcional al jugador).
- Hunting Warpack (Scenting Fear): una vez por ronda, al inicio de tu Disparo eliges un enemigo visible a 12" de una unidad WAR DOG; +6" de detection range durante la fase (popup).
- Pendiente (~75): Fires of Purgation, Talons of the Norn Queen, Butchers of Khorne… Suite en verde.

## Lote HY — restricciones de composición y Wrathful Procession
- «Your army can include X units, but it cannot include any ADEPTUS ASTARTES units drawn from any other Chapter»: reconocido como restricción de construcción de lista (sin efecto en partida) → desaparece de pendientes en todos los destacamentos de capítulo (Darkflight Pursuit, Wrath of the Rock, Legends of Saga and Song, Legacy of Grace, Marshals Household, Encarmine Speartip, Wrathful Procession…).
- Wrathful Procession: CHAPLAIN con InSv 5+ contra ataques a distancia.
- Pendiente: Butchers of Khorne, Talons of the Norn Queen, Traitoris Lance, Shadowmark Talon, Subversion Assets/Chorus of Condemnation, Gauntlet Task Force, Murdertalon Raiders… Suite en verde.

## Lote HZ — Murdertalon Raiders
- HERETIC ASTARTES INFANTRY FLY: re-roll de impactos de 1 contra unidades en battle-shock o a la mitad o menos de fuerza; y los enemigos en battle-shock o a la mitad o menos aplican −1 al impactar contra ellas (nueva condición `def.mod cond 'attackerWeak'` en effects.js).
- Pendiente (~72): Butchers of Khorne, Talons of the Norn Queen, Traitoris Lance, Shadowmark Talon, Subversion Assets/Chorus of Condemnation, Gauntlet Task Force, Marshals Household, Encarmine Speartip… Suite en verde.

## Lote IA — Marshals Household / Encarmine Speartip / Shadowmark Talon
- Marshals Household: SWORD BRETHREN SQUAD en alcance de objetivo al ser seleccionada para combatir → +1 A cuerpo a cuerpo durante la fase.
- Encarmine Speartip: la doctrina táctica está siempre activa para SANGUINARY GUARD además de las demás.
- Shadowmark Talon: PHOBOS/SCOUT SQUAD con −3" de alcance de detección; Unparalleled Tactician: Into Darkness −1 PC una vez por ronda y ejército (stratRule).
- Pendiente (~69): Subversion Assets / Chorus of Condemnation, Gauntlet Task Force, Butchers of Khorne, Talons of the Norn Queen, Traitoris Lance… Suite en verde.

## Lote IB — Subversion Assets / Chorus of Condemnation / Gauntlet Task Force
- Transhuman Perception (PHOBOS / SCOUT SQUAD) y Condemnatory Psalms (ADEPTA SORORITAS INFANTRY FLY): al seleccionar la unidad para disparar, el jugador elige un enemigo visible a 12" (detected / condemned) que tiene +3" de detection range durante la fase; un enemigo ya marcado no se vuelve a marcar.
- Gauntlet Task Force: tras disparar un TRANSPORT ADEPTUS ASTARTES, se elige un enemigo alcanzado (assailed hasta el final del turno); los ADEPTUS ASTARTES que desembarcaron este turno tienen Sustained Hits 1 contra él.
- Fulguris Task Force (SPEEDER + ingress en el primer Movimiento) queda pendiente. Pendiente (~66): Butchers of Khorne, Talons of the Norn Queen, Traitoris Lance, Fulguris… Suite en verde.

## Lote IC — Rapid Evisceration / Bringers of Flame / Lords of Dread
- Rapid Evisceration: EMPEROR’S CHILDREN TRANSPORT (o desembarcados este turno) repiten impactos y heridas de 1.
- Bringers of Flame: ASSAULT a distancia a ADEPTA SORORITAS y +1 S contra unidades a 6".
- Lords of Dread: +2 OC a CHAOS KNIGHTS CHARACTER; Claimed for the Dark Gods a 0 PC una vez por ronda con el WARLORD en el campo (se instala en startOfBattle: si el warlord aún no está asignado en ese momento, solo se aplica el +2 OC).
- Necesitan mecánicas nuevas (pendientes): Butchers of Khorne (Blessings de Khorne en el Combate: requiere extraer la tirada de armyrules a una función reutilizable), Talons of the Norn Queen (Singular Purpose), Traitoris Lance (Dread adicional), Fulguris (ingress en primer Movimiento), Warpstrike Champions. Suite en verde (~61 pendientes).

## Lote ID — Vessels of Wrath / Cabal of Chaos / Spearhead-At-Arms (parcial)
- Vessels of Wrath (Wrath of Khorne): al ser seleccionado para combatir un WORLD EATERS CHARACTER (no EPIC HERO), el jugador elige [CLEAVE 1] o +1 AP en sus ataques cuerpo a cuerpo esa fase (o ninguna).
- Cabal of Chaos (Empyric Wellspring): tras un Dark Pact (evento darkPactMade): PSYKER no DAEMON en Disparo +1 S a distancia; DAEMON PRINCE (con o sin alas, no KHORNE) en Combate +2 S y +1 AP cuerpo a cuerpo.
- Spearhead-At-Arms: ARMIGER ganan BATTLELINE (el patrón admite «[KEYWORDS]»). Pendiente su regla de Bondsman (hasta tres ARMIGER).
- Interrogation Conclave (aura −1 Ld a 6" + battle-shock al destruir) queda pendiente. Suite en verde (~58 pendientes).

## Lote IE — Dark Age Arsenal / Veterans of the Fang (parcial)
- Dark Age Arsenal: armas a distancia con «plasma» en el nombre de unidades ADEPTUS ASTARTES tienen +1 S (perfil de arma, condición sobre el nombre).
- Veterans of the Fang: las unidades GREY HUNTER tienen `shootAfterAction` (iniciar una acción no impide disparar). Pendiente: dividir una unidad GREY HUNTERS en dos en Declare Battle Formations.
- Interrogation Conclave queda pendiente: «−1 Ld» necesita confirmar el sentido del modificador (Ld es un umbral 6+/7+; el motor lo trata con unit.stat Ld) antes de aplicarlo como aura dinámica. Suite en verde (~56 pendientes).

## Lote IF — Rage-cursed Onslaught / Cult of the Arkifane / Peerless Bladesmen
- Rage-cursed Onslaught (Maddened Ferocity): ADEPTUS ASTARTES repiten heridas de 1 en melee; al ser seleccionados para combatir tras una carga, +1 A (+2 A si están battle-shocked) en sus armas cuerpo a cuerpo hasta el final de la fase. El patrón de restricción de capítulo admite «cannot include» sin «any».
- Cult of the Arkifane: HERETIC ASTARTES VEHICLE ganan DAEMON; VEHICLE, LORD DISCORDANT y VASHTORR THE ARKIFANE ganan SOUL FORGE e invulnerable 5+.
- Peerless Bladesmen (Exquisite Swordsmanship): EMPEROR’S CHILDREN tras una carga: el jugador elige [LETHAL HITS] o [SUSTAINED HITS 1] para sus armas cuerpo a cuerpo esa fase.
- HALLAZGO del motor: `surgeMove` (phase_misc.js) no impone «terminar lo más cerca posible del objetivo del surge» (el hook `while` es un marcador sin lógica) y siempre elige el enemigo más cercano; implementarlo correctamente es prerrequisito de Fist of the God-Emperor (objetivo más cercano en lugar de unidad). Queda como mecánica pendiente. Suite en verde (~53 pendientes).

## Lote IG — Surge move (21.02) exacto + Fist of the God-Emperor
- Texto literal (docs/literal/core_rules_11e.txt, 21.02): «WHILE MOVING: Each model must end its move engaged with the surge target if possible. Each model that cannot end its move engaged with the surge target must end its move as close as possible to the surge target.»
- CORREGIDO `surgeMove` (phase_misc.js): el hook `while` ya valida esa regla (tolerancia de 1" por bloqueos de peana/terreno); el `after` mantiene «no enganchada con enemigos que no sean el surge target». La IA (ai.js) ahora mueve el surge hacia el surge target (antes elegía un destino cualquiera).
- Fist of the God-Emperor: flag `surgeObjective` en CRUSADER SQUAD; el jugador puede elegir el objetivo más cercano en lugar del surge target (cada modelo termina lo más cerca posible del objetivo; no puede quedar enganchada con ninguna unidad).
- Test: lote_surge_target (surge que se aleja rechazado, surge directo válido, surge hacia objetivo). Suite en verde (~52 pendientes).

## Lote IH — Black Spear Task Force / Wrath of the Doomed / Brazen Engines
- Black Spear Task Force (Mission Tactics): KILL TEAM — Furor (devastator → Sustained Hits 1), Malleus (tactical → Lethal Hits), Purgatus (assault → Precision contra enemigos a 9").
- Wrath of the Doomed: DEATH COMPANY siempre con la doctrina assault (`flags.doctrineLock`): Combat Doctrines y los operadores `doctrine.on` ignoran otras doctrinas para ellas; las operaciones de assault se aplican de forma permanente.
- Brazen Engines (Terror of Khorne): al inicio del Combate cada DAEMON VEHICLE puede elegir un enemigo enganchado (uno distinto por fase) que hace battle-shock con −1.
- Tests: lote_doctrine_lock + lote_detrules_title. Suite en verde (~49 pendientes).

## Lote II — Spearpoint Task Force / Forgefathers Seekers
- Spearpoint Task Force (Storm-swift Onslaught): una doctrina adicional por batalla a elegir entre assault y tactical (armyrules.js, `anyOk`); ADEPTUS ASTARTES MOUNTED/SPEEDER con +1 a la tirada de avance; Wrath of the First Khan (SUBODEN KHAN): al final del Combate, si pudo combatir, movimiento normal (libre) o de retirada (enganchada) a elección del jugador.
- Forgefathers Seekers (Vulkan’s Quest): devastator una vez más; ADEPTUS ASTARTES con +1 S a distancia contra unidades a 12"; con VULKAN HE’STAN en el ejército, INFERNUS SQUAD puede empezar acciones tras avanzar/retirarse y disparar tras iniciar una acción.
- Tests: lote_doctrine_extra (Spearpoint/Forgefathers) + lote_detrules_title. Suite en verde (~47 pendientes).

## Lote IJ
- Dread Talons / Nightmare Hunt: en el paso Battle-shock del Command del rival, las unidades enemigas por debajo de su Starting Strength a 12" de HERETIC ASTARTES hacen test (bsExtraFns) con −1 al resultado (bsModFns). Nightmare Hunt añade +1 a impactar vs. unidades bajo la mitad, +1 a herir vs. unidades en battle-shock y −1 a impactar si el atacante está en battle-shock (def.mod cond 'attackerShocked').
- Pendiente: el texto «no necesitan hacer otros tests de battle-shock en la misma fase» no está modelado aparte (el test forzado ya sustituye al normal salvo doble test).
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IK
- Gravis Linebreaker Force: viñetas «Do not have [Heavy]» / «+1 to hit» cubiertas (la regla de +1 ya existía; Heavy no aplica tras mover por heavyOk, 24.16).
- Angelic Inheritors: BLOOD ANGELS CHARACTER repiten impactos y heridas de 1 (atk.rr, toda la batalla).
- Bridgehead Strike: si el WARLORD es un OFFICER MILITARUM TEMPESTUS, los TEMPESTUS SCIONS ganan BATTLELINE y +1 OC; fusionado con la regla existente de +1 a impactar (había dos COMBINE con la misma clave).
- Pendiente: Medusa's Wrath (re-roll de un solo dado, requiere elegir ataque), Saga of the Beastslayer, Black Spear, Warpmeld Pact.
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IL
- Saga of the Beastslayer: BLOOD CLAWS / THUNDERWOLF CAVALRY / WULFEN tienen [Lethal Hits] contra objetivos CHARACTER, MONSTER o VEHICLE (atk.abil condicionado al objetivo).
- Pendiente (necesita mecánica nueva): Iconoclast Fiefdom (repetir tiradas de Ld de DAMNED: falta hook de re-roll en el test de battle-shock), Changehost of Deceit (auras de invulnerable/Cabal of Sorcerers), Black Spear (habilidades por doctrina), Warpmeld Pact (sacrificio manual), Medusa's Wrath.
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IM
- Iconoclast Fiefdom: las unidades DAMNED amigas pueden repetir el test de battle-shock (hook existente bsRerollFns, con pregunta freeReroll). El límite de 500 pts de DAMNED es de construcción de ejército, no de partida.
- Pendiente: Changehost of Deceit (auras), Black Spear (doctrinas), Warpmeld Pact (sacrificio), Medusa's Wrath.
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IN
- Black Spear Task Force (Mission Tactics): unidades KILL TEAM con doctrina activa (u.flags.doctrines): devastator → [Sustained Hits 1] (Furor), tactical → [Lethal Hits] (Malleus), assault → [Precision] contra enemigos a ≤9" (Purgatus). Las restricciones de ejército son de construcción.
- Pendiente: Changehost of Deceit (aura de 4+ invulnerable depende de visibilidad y de que Cabal of Sorcerers se conceda a SCINTILLATING LEGIONS), Warpmeld Pact (sacrificio manual), Medusa's Wrath.
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IO
- Warpmeld Pact: Warpmeld Sacrifice manual con popup (useUnitAbility): (a) unidad TZEENTCH MUTANT INFANTRY/MOUNTED seleccionada para disparar/combatir → +1 a herir en sus ataques; (b) cuando un enemigo la elige como objetivo (targetsSelected) → −1 a herir contra ella. En ambos casos hasta fin de fase y D3 heridas mortales al final de la fase (una vez por unidad y fase). KEYWORDS: TZAANGORS con BATTLELINE y +1 OC a TZAANGOR (el OC ya vale 0 en battle-shock).
- Test test/lote_warpmeld.test.js: BATTLELINE, popup de sacrificio, una vez por fase y D3 heridas mortales al final. (Corregido: la keyword real es TZAANGORS.)
- Pendiente: Changehost of Deceit (auras), Medusa's Wrath.
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IP
- Medusa's Wrath (Armoured Wrath): al seleccionar para disparar/combatir una unidad ADEPTUS ASTARTES: a ≤6" de CANNOK VAR / IRON FATHER FEIRROS puede repetir un impacto, una herida y un daño (freeRr {hit,wound,dmg}); si no, elige UNO de los tres (selectAbilityMode). Se limpia en afterShooting/afterFight.
- Pendiente (41 con alguna frase pendiente): Legacy of Grace (+1 advance/charge), Phobos Shadow Force, Fires of Purgation, Talons of the Norn Queen, Fulguris Task Force (ingress), Traitoris Lance, Interrogation Conclave (−1 Ld: confirmar sentido), Changehost of Deceit (auras).
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IQ
- Legacy of Grace: BLOOD ANGELS INFANTRY CHARACTER (salvo COMMANDER DANTE) con +1 a tiradas de avance (advRollBonus) y de carga (unit.chargeMod).
- Descargados los Faction Pack 11e de la web de Warhammer Community en /home/claude/fp (SM 1.2/1.3, DA 1.1, BA 1.2, SW 1.1, IA 1.1, T'au 1.0). La web muestra versiones más recientes (T'au 26/08, Imperial Agents / Votann / Space Marines 14/10): pendiente obtener esos enlaces.
- Recordatorio: faltan los textos 11e literales de las 27 detachments del Faction Pack (Lote HE).

## Lote IR — Faction Pack Space Marines 11e v1.2 (PDF oficial)
- Fuente: assets.warhammer-community.com (eng_12-11_wh40k_faction_pack_space_marines, v1.2). Texto literal copiado a detachments_raw.json.
- Hammer of Avernii (Calculated Annihilation + Recalculating) y Emperor's Shield (Wrath of Dorn): modelos ADEPTUS ASTARTES repiten herida de 1 contra el objetivo de Oath of Moment; Darnath Lysander repite la herida; Recalculating: una vez por ronda, al destruirse el objetivo, si hay Caanok Var, popup para elegir un nuevo objetivo visible. Test lote_hammer_avernii.test.js.
- Pendiente: Enhancements de ambos (Spiritus Ferrum, Medusan Roar, Iron Laurel, Steel Font; Champion of the Feast, Disciple of Rhetoricus, Indomitable Champion, Malodraxian Standard): texto literal guardado, sin puntos (los puntos van en el Munitorum) y sin instalar.
- Registro: el resto de los 27 (Saga of the Hunter, Bastion Enhancements, Firestorm Assault Force…) NO aparece en los PDFs del Faction Pack descargados (son detachments de Codex). Votann/T'au/Imperial Agents: la web ofrece versiones 14/10 y 26/08 más nuevas que las descargadas.

## Lote IS — Interrogation Conclave (Faction Pack Dark Angels 1.1, texto literal)
- Dread Catechism: en la fase de lucha, cuando una unidad CHAPLAIN amiga destruye una enemiga (u.flags.hitUnits), las unidades enemigas a ≤6" de ella hacen tirada de battle-shock (anunciado con popup; con los modificadores de bsModFns).
- Sower of Dread (aura): «that enemy unit has −1 Ld»: criterio del motor (+1 Ld = número más bajo ⇒ −1 Ld = número más alto) aplicado como −1 a la tirada de battle-shock; no afecta a otras tiradas de Ld (p. ej. las de estratagemas). Decisión por diseño del juego (Chaplains siembran miedo), anotada.
- Los PDFs completos de todos los Faction Pack 11e están en /home/claude/fp3 (los subidos por el usuario llegaban truncados; descargados desde assets.warhammer-community.com con los nombres de archivo del usuario).
- Pendiente: Fires of Purgation, Traitoris Lance, Talons of the Norn Queen, Changehost of Deceit, Warpforged Cabal, Chaos Cult, Soulforged Warpack, Slaanesh's Chosen, Court of the Phoenician; Enhancements de Hammer of Avernii / Emperor's Shield; auditoría pack a pack contra detachments_raw.json.

## Lote IT — Fires of Purgation (Faction Pack Grey Knights 30-09, literal)
- Searing Soulflame: nuevo evento `stateApplied` (effects.js, al aplicar un estado como pinned); al quedar pinned una unidad enemiga por Righteous Persecution de una PURGATION SQUAD amiga, hace tirada de battle-shock con −1 (popup anunciado). La regla literal coincide con `rule` de detachments_raw.json.
- Pendiente: Enhancements Precognicient Volleys / Boons of Deimos (revisar), Traitoris Lance, Talons of the Norn Queen, Changehost of Deceit, Warpforged Cabal, Chaos Cult, Soulforged Warpack, Slaanesh's Chosen, Court of the Phoenician; packs SM 30-09/14-10 y PDFs 403 siguen sin obtenerse.

## Lote IU — Talons of the Norn Queen / Traitoris Lance (Faction Packs Tyranids 14-10, Chaos Knights)
- Talons of the Norn Queen — Higher Imperatives: Singular Purpose refactorizado (unitabil.js) en `u.flags.singularPurposeSelect`, que deshace la selección previa y vuelve a elegir; Protean Purpose (una vez por batalla y unidad, fase de mando, popup useUnitAbility) la invoca. Regla literal del pack = `rule` de detachments_raw.json.
- Traitoris Lance: BLOQUEADO. Necesita la regla de ejército Harbingers of Dread (selección de habilidades Dread), no implementada en el motor y cuyo texto no está en el Faction Pack (solo trae los Updates); falta el texto del Codex Chaos Knights. El pack también corrige datasheets/estratagemas de Chaos Knights (Darkness Dread → Stealth, Storm of Darkness, Hellforged Construction, Imperious Advance, Malefic Surge, Mirror of Fates, armas de Abominant/Desecrator/Ruinator): pendiente de contrastar contra el motor.

## Lote IV — Warpforged Cabal / Changehost of Deceit (Faction Pack Thousand Sons 30-09)
- El pack solo trae Updates (no el texto completo de las detachments); la regla literal sigue siendo la de `rule` de detachments_raw.json (coincide en lo que el pack no modifica).
- Warpforged Cabal: al seleccionar para disparar/combatir una unidad THOUSAND SONS VEHICLE → freeRr {hit,wound,dmg} si hay THOUSAND SONS PSYKER amigo a ≤6", si no una sola repetición a elegir (`either`, ahora también anula las demás al usar la de daño). Deadly Demise 5+ cerca de un PSYKER vía `flags.ddThresholdFn` (phase_misc.ddThr).
- Changehost of Deceit: Daemonic Illusions → `flags.invRangedFn` (4+ invulnerable vs. ataques a distancia, attack.js); Mortal Sorcery → `flags.cabalGrantedFn` (armyrules.js incluye a esas unidades como lanzadoras de Cabal of Sorcerers). Restricciones de composición (SCINTILLATING LEGIONS por puntos, no Warlord) no se validan: el motor no valida ejércitos; anotado.
- Pendiente de contrastar: Updates del pack (Cabal of Sorcerers: Destiny's Ruin, Temporal Surge, Twist of Fate; Chronosorcerous Bleed, Infernal Fusillade, Unwavering Phalanx, Hex-marked Armour, Ensorcelled Infusion, Warpmeld Sacrifice, Bray Lord, Incandaeum, Umbralefic Crystal; datasheets).

## Lote IW — Contraste de los Updates del Faction Pack Thousand Sons (30-09)
- Ya conformes con el pack: Destiny's Ruin, Temporal Surge, Twist of Fate (armyrules.js); Ethereal Phantasm 8", Chronosorcerous Bleed, Hex-marked Armour, Ensorcelled Infusion (2CP + nuevo objetivo), Twisted Mirage 6"/8", Unwavering Phalanx, Warpmeld Sacrifice, Bray Lord, Incandaeum, Umbralefic Crystal (datos de estratagemas/detachments_raw.json ya con el errata).
- Corregido: Infernal Fusillade (Rubricae Phalanx) añade «y Strength 5» (stratagems_11e.json y detachments_raw.json). Sigue sin automatizar (backlog de estratagemas).
- Pendiente de este pack: datasheets del pack (Chaos Land Raider/Predator/Rhino FRAME y Firing Deck 2, Vindicator M9", Flamers Ld7+, Heldrake M12"/OC0/sin AIRCRAFT, Infernal Master pistol, Kairos One Head Looks Back / Infernal Gateway, Daemon Prince Aetherstride): contrastar con units_db_11e.json.

## Lote IX — Datasheets Thousand Sons contrastadas + Chaos Cult / Soulforged Warpack (Faction Pack CSM 30-09)
- Datasheets del pack Thousand Sons (T, S/AP de Inferno, Lord of Change, Vindicator M9", Screamers/Flamers Ld7+, Heldrake, Rhino FRAME/Firing Deck 2, Kairos, Snarling Protector, Prophetic Sentinels, Marked by Fate, Malign Trickery, Immaterial Flare, Aetherstride): TODAS ya reflejadas en units_db_11e.json (la base ya incorpora los Updates). Sin cambios.
- Soulforged Warpack: nuevo hook `game.pactInvokeFns` en Dark Pacts (armyrules.js): popup «invocar contrato»; −1 al test de Liderazgo y, hasta fin de fase, +1 a herir a distancia y +2 Ataques cuerpo a cuerpo.
- Chaos Cult: Desperate Pact de unidades DAMNED con Dark Pacts al elegir Normal/Advance move o al declarar carga (no las llegadas de reservas este turno): test de Liderazgo, fallo = D3 heridas mortales, +2 Move y +2 a cargas hasta fin de fase.
- Updates CSM aún por contrastar: Warped Foresight, Screaming Descent, Marks of Chaos (restricciones de embarque/adjuntar), Unfailingly Obdurate, Feeding Frenzy/Unstoppable Rampage/Predatory Pursuit (targets), Eager For Vengeance, Bringers of Despair, Contemptuous Disregard, Relentless Pursuit/Millennia 9"→8", Falsehood, y datasheets (T6/T5…, Howling Horde, Cypher Agent of Discord).

## Lote IY — Updates CSM contrastados + Emperor's Children (Slaanesh's Chosen, Court of the Phoenician)
- Updates CSM del pack (Screaming Descent, Unfailingly Obdurate, Feeding Frenzy/Unstoppable Rampage/Predatory Pursuit, Bringers of Despair, Millennia/Relentless Pursuit 8", Contemptuous Disregard, Falsehood, Warped Foresight, restricción de embarque de Marks of Chaos): ya reflejados en stratagems_11e.json / detachments_raw.json. Sin cambios.
- Court of the Phoenician: Sensational Performance (popup al elegir para luchar tras cargar; +1 F y +1 PA melé; prohíbe objetivos enganchados al inicio del turno y atacados por otras unidades — la lista de objetivos de otras unidades es una foto al elegir la unidad, no se actualiza durante la fase: limitación anotada). Master of the Pageant: nuevo hook `game.stratDiscountFns` en strat.js (−1PC una vez por ronda para Sinuous Breach / Prideful Superiority sobre FULGRIM).
- Slaanesh's Chosen: EMPEROR'S CHILDREN CHARACTER ignoran modificadores negativos a Move/Advance/Charge (ignoreNegMods); Favoured Champions = unidad del Warlord al empezar la batalla, cambia a la primera unidad CHARACTER que destruya una unidad enemiga en cada turno; repite tiradas de herir (atk.rr wound).
- Pendiente de Emperor's Children: Updates de estratagemas (Vengeful Surge, Refusal to be Outdone, On to the Next Stratagem, Mechanised Murder, Faultless Opportunist, Empyric Suffusion) y datasheets (Blissblade A4, Fulgrim MOBILE, Heldrake, Chaos Terminators Lethal Obsession, Chaos Spawn): verificar en la BD.

## Lote IZ — Emperor's Children / Votann contrastados + Enhancements Hammer of Avernii y Emperor's Shield
- Updates Emperor's Children (Vengeful Surge, Refusal to be Outdone, On to the Next Stratagem, Mechanised Murder, Dark Apparitions/Dark Vigour 8", Armour of Abhorrence, Blissblade A4, Fulgrim MOBILE, Lethal Obsession, etc.) y Votann Needgaârd (Reactive Reprisal, Void Hardened, Claimstaker Reflex 8", Sagitaur FRAME/transporte, Ûthar, Memnyr): ya reflejados en los datos del motor. Needgaârd Oathband (Martial Leverage, 1YP por unidad enemiga destruida) ya estaba instalado.
- Enhancements instalados (bespoke, ENH_BESP): Spiritus Ferrum / Champion of the Feast (+1 A melé al portador; una vez por batalla, al inicio de cualquier fase y con popup, +1 A al resto de la unidad hasta fin de fase), Iron Laurel / Disciple of Rhetoricus (+1 OC al portador; una vez por batalla +1 OC al resto), Malodraxian Standard (−1 a herir si F>R), Steel Font (fase de mando: vuelve 1 modelo no-CHARACTER destruido), Medusan Roar (aura 6": un modelo —elige su dueño— destruido por battle-shock fallado; una vez por batalla D3), Indomitable Champion (primera vez que cae el portador: D6 a fin de fase, 2+ vuelve con 3 heridas). El genérico antes aplicaba los bonos «del portador» a toda la unidad. Test: lote_hammer_enh.test.js.
- Aún sin texto literal (Codex-only): las 27 detachments de Lote HE; Traitoris Lance bloqueado (falta regla Harbingers of Dread).

## Lote JA — Chaos Knights: Infernal Lance y Houndpack Lance
- Infernal Lance (Malefic Surge): en tu fase de mando popup por unidad CHAOS KNIGHTS → test de Liderazgo (fallo = D3 heridas mortales) → Empowered hasta tu siguiente fase de mando; gasta el estado en Unholy Hunger (+3" Move al elegirla para mover), Diabolic Power (LETHAL HITS o SUSTAINED HITS 1 al elegirla para disparar/luchar) o Unnatural Fortitude (inv. 5+ o FNP 6+ al ser objetivo de un ataque). Errata del pack Chaos Knights ya reflejada.
- Houndpack Lance: al inicio de tu fase de mando se marca una unidad enemiga; los WAR DOG que la vean y la ataquen tienen [SUSTAINED HITS 1]; los WAR DOG ganan BATTLELINE. NO implementado: «tres unidades WAR DOG ganan CHARACTER al reunir el ejército» (paso de muster, hay que elegirlas en el armado).
- Helhunt Lance (aura de TITANIC afecta a la propia unidad con ≥2 WAR DOG en rango): pendiente, requiere tocar el motor de auras.
- Traitoris Lance sigue bloqueado (falta Harbingers of Dread).

## Lote JB — Carnival of Excess y Coterie of the Conceited (Emperor's Children)
- Carnival of Excess — Daemonic Empowerment: EMPEROR'S CHILDREN y LEGIONS OF EXCESS a ≤6" entre sí están Empowered: armas con [SUSTAINED HITS 1]; si el arma ya lo tenía, Crítico en impacto sin modificar de 5+ (ops atk.abil/atk.crit con cond wAbil/noWAbil y self.near). Restricciones de puntos/Warlord no se validan (el motor no valida composición de ejército).
- Coterie of the Conceited — Pact points: al inicio de cada ronda (con Warlord en el campo) popup de promesa (número de unidades enemigas); al final de la ronda, si se cumple ganas ese número de Pact points, si no tu Warlord (modelo) sufre D3 heridas mortales. Bonos acumulativos 1+/3+/5+/7+ vía flags pact1/3/5/7 en las unidades EMPEROR'S CHILDREN.

## Lote JC — Sororitas: Champions of Faith, Penitent Host, Bringers of Flame
- Champions of Faith: en tu fase de mando popup para elegir hasta 3 unidades ADEPTA SORORITAS (también embarcadas) → Righteous hasta tu siguiente fase de mando: +1" Move, +1 Ld (mejora), +1 WS/BS a los modelos BATTLE SISTERS SQUAD / CELESTIAN INSIDIANTS / CELESTIAN SACRESANTS / PARAGON WARSUITS, +1 OC a Sacresants (ocBonusFn; no cuenta si la unidad está battle-shocked).
- Penitent Host: Vows of Atonement (una vez por batalla cada una, popup en fase de mando): Path of the Penitent (+3" Move a unidades PENITENT), Absolution in Battle (+1 A y +1 F melé a modelos PENITENT si cargó), Death Before Disgrace (modelo PENITENT destruido por ataque melé sin haber luchado: D6, 2+ queda y lucha después — reutiliza el mecanismo lingerOnDeath).
- Bringers of Flame: la regla ya estaba instalada; solo se retiran las líneas de errata del pendiente (el texto del errata coincide con la regla).

## Lote JD — Khorne: Cult of Blood, Khorne Daemonkin, Butchers of Khorne
- Butchers of Khorne: al inicio de la fase de lucha, si una unidad TERMINATOR SQUAD amiga está enganchada, tirada extra de Blessings of Khorne (8D6, popup) y una única Blessing activa hasta fin de fase para las TERMINATOR SQUAD (nuevo `game.blessingsOnce`, armyrules.js; reutiliza la tabla BL).
- Khorne Daemonkin: Blood Tithe — cada unidad enemiga destruida por una unidad BLOOD LEGIONS/WORLD EATERS da D6 (3+) = 1 BTP; en tu fase de mando popup para gastar BTP en Enraged Abjuration (2: FNP 5+ psíquico/mortales), Daemonic Rage (3: LANCE melé BLOOD LEGIONS), Boon of Blood (4: inv. 4+), Might of Khorne (5: BLOOD LEGIONS ganan Blessings of Khorne vía `flags.grantedBlessings`); activas hasta el final de la batalla. Restricciones de puntos/Warlord no validadas.
- Cult of Blood: Idols of Khorne (una vez por batalla cada uno, popup): Infinite Rage (+1 impactar/herir a JAKHALS/GOREMONGERS a ≤6" —9" si TITANIC— de un WORLD EATERS TITANIC/MONSTER), Burning Wrath (+1" Move y +1 Advance/Carga al elegirlas para mover/cargar), Blessed Blood (inv. 4+ vía nuevo `flags.invFn` en attack.js); JAKHALS/GOREMONGERS ganan BATTLELINE. Simplificación: el aura se evalúa respecto a cualquier WORLD EATERS TITANIC/MONSTER amigo (la regla pide que se aplique a esas unidades).

## Lote JE — Grand Coven, Vow-sworn Crusaders, Huron's Marauders, Warpstrike Champions
- Grand Coven (Kindred Sorcery): en tu fase de mando popup (una vez por batalla cada una): Imbued Manifestation (+6" de alcance a armas PSYCHIC a distancia), Psychic Maelstrom (+1 a herir con armas PSYCHIC), Wrath of the Immaterium (DEVASTATING WOUNDS en armas PSYCHIC) para THOUSAND SONS hasta tu siguiente fase de mando.
- Vow-sworn Crusaders (Templar Vows): popup al inicio de la ronda 1: Abhor the Witch (PRECISION y LANCE melé contra PSYKER), Accept Any Challenge (+1 a herir melé si T objetivo > Fuerza del arma), Uphold the Honour (INFANTRY: acciones tras Advance; al final de tu fase de movimiento los objetivos que controlas con INFANTRY quedan asegurados).
- Huron's Marauders (Tyrannical Motivation): popup en fase de mando (Huron's Elite / Mobile Marauders); ambas para unidades HERETIC ASTARTES INFANTRY a la vista de Huron Blackheart al inicio de cada fase (visibilidad evaluada al inicio de la fase, según la Designer's Note).
- Warpstrike Champions (Warp Portals): al final del turno rival popup para pasar a Reservas Estratégicas hasta 1/2/3 unidades TERMINATOR/OBLITERATORS/MUTILATORS no enganchadas.
- Deceptors (Infiltrators a LEGIONARIES/CULTIST MOB al declarar formaciones): NO implementado todavía (depende del paso de despliegue).

## Lote JF — Pactbound Zealots, Creations of Bile
- Nuevo evento `pactAbilityGained (g,u,abils)` en armyrules (tras elegir la habilidad del Dark Pact superado).
- Pactbound Zealots (Marks of Chaos): marca por unidad HERETIC ASTARTES no EPIC HERO (popup al inicio de batalla si no tiene; KHORNE vetado a PSYKER); crítico a 5+ (melé/distancia según marca y habilidad ganada) o repetir impactos de 1 (Undivided) hasta fin de fase. Restricciones de agregación/transporte no validadas por el motor.
- Creations of Bile: popup de 1 aumento o 2D6 (Fabius Bile Warlord: repetir dados); +A, +2" M, +1 WS, +1 T, +1 S, +1 BS a HERETIC ASTARTES INFANTRY no DAMNED hasta fin de batalla.

## Lote JG — Inner Circle Task Force, Saga of the Great Wolf
- Inner Circle (Vowed Target): popup de objetivo jurado en fase de mando; DEATHWING INFANTRY +1 a herir contra enemigos a alcance del objetivo.
- Saga of the Great Wolf (Master of Wolves): según doctrina activa: assault +1 avance/carga, devastator repetir impactos de 1 a distancia, tactical Sustained Hits 1 contra unidades a ≤9" (el texto dice «with 9"», interpretado como within). MONSTER/VEHICLE excluidos salvo Howling Onslaught (Logan Grimnar, una vez por batalla, popup).
- Pendiente: Phobos Shadow Force (hidden), Fulguris (SPEEDER/ingress), Veterans of the Fang (split), Deceptors.

## Lote JH — Deathwatch Support, Ceramite Sentinels, Phobos Shadow Force (parcial)
- Deathwatch Support (Mission Tactics): KILL TEAM con doctrinas: devastator Sustained Hits 1, tactical Lethal Hits, assault Precision contra objetivos a ≤9".
- Ceramite Sentinels (Adaptive Defence): repetir 1 a herir dentro de área de terreno; `game.isEntrenched(u)` nuevo (en terreno, no desplegada este turno, ningún modelo movió >3"; Lysander/Garadon siempre). Los ardides del detachment que consultan «entrenched» aún no lo usan (stratagems sin parsear).
- Phobos Shadow Force (Shadow Masters): popup keepHidden tras seleccionar para disparar; la alternativa «movimiento normal D6" y sin cargar» NO implementada.
- Pendiente: Fulguris (SPEEDER/ingress), Veterans of the Fang (split), Deceptors, Spearhead at Arms, Augurium (Gate of Infinity), Steel Hammer (Ceaseless Cannonade), Veiled Blade (Extremis), Helhunt/Traitoris Lance.

## Lote JI — Augurium Task Force
- Augurium (Prescient Redeployment): `game.gateLast[p]` (n elegidas / máx) guardado por Gate of Infinity; desde ronda 2, al inicio de tu movimiento, si no elegiste el máximo, popup para pasar una unidad GREY KNIGHTS elegible a Strategic Reserves (puede hacer ingress en esa misma fase).
- Pendiente: Steel Hammer (disparar en Engagement Range), Fulguris, Veterans of the Fang (split), Deceptors, Spearhead at Arms, Veiled Blade, Helhunt/Traitoris Lance; ardides «entrenched» de Ceramite Sentinels.

## Lote JJ — Fulguris Task Force
- Fulguris (Skystrike): LAND SPEEDER / STORM SPEEDER HAILSTRIKE/HAMMERSTRIKE/THUNDERSTRIKE ganan SPEEDER y pueden hacer ingress move en el primer movimiento si empiezan en reservas (`ingressRound1`).
- Pendiente: Steel Hammer, Veterans of the Fang (split), Deceptors, Spearhead at Arms, Veiled Blade, Helhunt/Traitoris Lance; ardides «entrenched».

## Lote JK — Steel Hammer
- Steel Hammer (Ceaseless Cannonade): ASTRA MILITARUM TITANIC/SQUADRON pueden disparar enganchados (tipo closequarters vía `u.flags.cannonade` en combat.js shootingTypes) sin penalización a impactar (`noEngHitPenalty`). NO implementado: Blast contra enganchados, la comprobación «ningún otro amigo en Engagement Range del objetivo», ni dar CHARACTER a TITANIC en el muster.
- Pendiente: Veterans of the Fang (split), Deceptors, Spearhead at Arms, Veiled Blade, Helhunt/Traitoris Lance; ardides «entrenched».

## Lote JL — Deceptors
- Deceptors (Masters of Misdirection): en declareFormations popup repetido para elegir hasta 2/3/4 (Incursion/Strike Force/Onslaught) unidades LEGIONARIES y otras tantas CULTIST MOB con Infiltrators hasta fin de batalla (los personajes agregados comparten la unidad).
- Pendiente: Veterans of the Fang (split), Spearhead at Arms, Veiled Blade (Extremis), Helhunt/Traitoris Lance; ardides «entrenched».

## Lote JM — Spearhead at Arms
- Bondsman (armyrules) ahora admite `game.bondsmanFn(p)` → {n, range}; Spearhead at Arms: el primer Bondsman del turno puede afectar hasta 3 ARMIGER (12", o 15" si el ejército es Honoured).
- Pendiente: Veterans of the Fang (split), Veiled Blade (Extremis), Helhunt/Traitoris Lance; ardides «entrenched».

## Lote JN — Helhunt Lance
- Helhunt Lance (Masters of the Pack): `game.helhunt[p]`; en unitabil `applyAura` las auras «while a friendly WAR DOG model is within X"» de un TITANIC CHAOS KNIGHTS sin WAR DOG se aplican también a sí mismo cuando ≥2 modelos WAR DOG amigos están a ≤X" (evaluado en la tirada).
- Pendiente: Veterans of the Fang (split + acciones), Veiled Blade (Extremis), Traitoris Lance (bloqueado: falta Harbingers of Dread); ardides «entrenched».

## Lote JO — Veterans of the Fang
- Veterans of the Fang (Old Greymanes): GREY HUNTERS con `flags.shootAfterAction` (la acción no impide disparar); en declareFormations popup por unidad para dividirla en dos (`splitUnit`, mitades lo más iguales posible).
- Pendiente: Veiled Blade (Extremis: coste en puntos y usos dobles), Traitoris Lance (bloqueado); ardides «entrenched».

## Lote JP — Veiled Blade Elimination Force
- Extremis Sanction: Overkill, Soulless Horror y Shieldbreaker pasan a 2 usos por batalla (nunca 2 en la misma ronda) con `game.extremis[p]` (helpers extOk/extUse en unitabil). NO implementado: coste en puntos extra al mustear ni la regla de exceso de límite.
- Detachments con pending: solo Traitoris Lance (bloqueado: falta Harbingers of Dread). Siguiente: ardides «entrenched» y contraste de Updates por pack.

## Lote JQ — Contraste de Updates: Imperial Agents 14-10, Space Marines printed v1.1, Custodes printed v1.0
- Ya conformes en datos: AoC/RTR 8"/Truesilver/Gift 6", GK Terminator T6 + Storm Bolter S5 AP-1, Rhino FRAME/transporte, Corvus M14 sin AIRCRAFT, Callidus (Neural Shredder, Acrobatic Escape, Reign), Culexus Etheric Emergence, Vindicare Deadshot, Inquisitor/Draxus sin DEATHWATCH KILL TEAM, Titus, Feirros, Techmarine, Shrike, Librarian Terminator, Superior Creation, Shield-Captain Jetbike Leader.
- Corregido: muster.js Assigned Agents: por cada INQUISITOR, una unidad INQUISITORIAL AGENTS no cuenta para el límite RETINUE (si la facción no es AGENTS OF THE IMPERIUM).
- Siguiente: AdMech, Sororitas, Aeldari, Votann (ya), Tyranids, Death Guard, Necrons, AM, Daemons, T'au, IK, Chaos Knights.

## Lote JR — Contraste de Updates: Adeptus Mechanicus 14-10
- Todo conforme en datos y motor: Doctrina Imperatives (Protector/Conqueror), Cyber-psalm, Rad-bombardment (Taking Cover), Stealth Optimisation, Veiled Hunter, Cawl (Mobile, M8, Canticles/Invocation/Mantra/Shroudpsalm con auras), Datasmith (Support/VEHICLE/Data-severed), Ironstrider weapons, Repulsor Grid, Ruststalkers/Infiltrators weapons, Onager (weapons+Scuttling Walker), Serberys Tactica Obliqua, Skitarii Marshal Support, Archaeopters (M/OC '-', Bomb Rack, Transvector M14 sin AIRCRAFT, Aerial Deployment). Sin cambios.

## Lote JS — Contraste de Updates: Adepta Sororitas 14-10
- Conforme: Acts of Faith (ganar Miracle dice), Light of the Emperor 2CP, Blinding Radiance, Shield of Aversion, Blazing Ire/Cleansing Flames 2CP, Devout Fanaticism, Rites of Fire, Fervent Purgation, Suffering and Sacrifice, Divine Intervention, Desperate for Redemption, Catechism, Celestian Sacresants (CELESTIAN), Support (Dialogus/Dogmata/Hospitaller/Imagifier), Mysterious Saviours, Righteous Awareness, Immolator split (immolatorSplit), Junith Eruita, Storm of Retribution, Healing Tears, Solemn Procession, FRAME. Sin cambios.

## Lote JT — Contraste de Updates: Aeldari 14-10
- Conforme: Agile Manoeuvres (Sudden Strike/Star Engines), Skyborne Sanctuary, Tricksters' Retort 8", Fire and Fade, Overflight 7", Daring Riders 8", Strength from Death, Travelling Players, Higher Duty, Breath of Vaul, FRAME en transportes, Aspect Shrine Token, Asurmen, Baharroth, Corsair Battle Focus, Crimson Hunter/Hemlock M/OC '-', Falcon/Wave Serpent transporte, Warlock/Skyrunners/Visarch Support, Runes of Battle, Yvraine, Yncarne, Demiklaives -2, Rangers, Skyweavers, Starweaver/Venom embarque.
- Corregido: Eldrad Ulthran y Farseer pueden liderar WARLOCK CONCLAVE (units_db_11e leads + leads_text); typo «ASURYANII» en Skyborne Sanctuary (Aspect Host); Unshrouded Truth «(including in your first turn)»; NUEVO: Ynnari Venom split (phase_misc.immolatorSplit) de YNNARI KABALITE WARRIORS/WYCHES al declarar formaciones.
- No verificado en el motor: Eldrad «aunque ya haya un WARLOCKS unit agregado» (reglas de agregación).

## Lote JU — Contraste de Updates: Tyranids 14-10
- Conforme: Enraged Behemoths, Untrammelled Ferocity, Reinforced Hive Node, Synaptic Goading, Hypersensory Scillia 8", Feed the Swarm, Instinctive Defence, Insurmountable Odds, Chameleonic, Neuronode, Broodlord/Neurolictor SYNAPSE, VANGUARD INVADER (Mawloc/Raveners/Trygon), Norn Assimilator HARVESTER, Carnifex Blistering Assault, Exocrine S9, Hive Tyrant Onslaught/Will of the Hive Mind, Harpy Spore Mine Cysts, Hive Crone, Psychophage, Sporocyst, Termagants, Trygon, Warriors, Tyrannocyte, Tyrannofex, Venomthropes, Von Ryan's.
- Corregido: The Swarmlord, Malign Presence → «Once per turn…» (sin requisito de WARLORD; usa el handler genérico oncePerTurn). NOTA: el motor carga units_db.json (no units_db_11e.json): los cambios de datos de Eldrad/Farseer (JT) y Swarmlord se aplicaron a ambos ficheros.
- Siguiente: Death Guard, Necrons, Astra Militarum, Chaos Daemons, T'au, Imperial Knights, Chaos Knights.

## Lote JV — Updates Death Guard (30-09)
- Contrastado: Contagion Range ≤12", Skullsquirm Blight, Stinking Mire, Beckoning Blight, Worldblight, bolt S5/-1, plague knives, autocannon S9, FRAME, Death Approaches, Eater Plague, Inflamed Reprisal: conformes.
- Corregido: Mortarion Diseased Influence, distancia al enemigo 9" → 8" (unitabil.js).

## Lote JW — Updates Necrons (30-09)
- Contrastado: Resurrection Orb (Overlord/Lokhust/Catacomb), Reanimator, Living Lightning, Timesplinter Mantle, Night/Doom Scythe, Eternity Gate, Tunnelling Horrors, Transdimensional Displacement, FRAME, Support, Relentless March: conformes.
- Corregido: The Silent King, palabras clave por modelo (Szarekh: CHARACTER, THE SILENT KING).
- Pendiente de revisar en detalle: detachments Canoptek Court/Hypercrypt/Annihilation/Obeisance (textos de Updates ya cubiertos por detrules en lotes previos salvo verificación fina).

## Lote JX — Updates Astra Militarum (30-09)
- Conformes: FRAME, Cadia Stands!, Earthshaker Rounds, Catachan/Krieg/DKoK pistolas y boltguns, Death Riders, Remote Mine, Final Duty, Death Befitting an Officer, Tempestus (Scions/Aquilons/Voice of Command), Valkyrie, Covert Stealth Team, detachments (8", Masters of Camouflage, Creeping Barrage).
- Corregido: Kasrkin sin «power weapon»; Ogryn Bodyguard «Loyal Protector» (no puede ser WARLORD ni recibir mejoras; muster.js lo valida).
- Sin verificar: Lord Solar Leontus (Orders: REGIMENT/SQUADRON/TITANIC) y límites FAQ de Orders repetidas.

## Lote JY — Updates Chaos Daemons (30-09)
- La sección de Updates solo contiene FAQ (sin cambios de texto/datos). Verificado: Warp Rifts no usa las extensiones de Shadow of Chaos de Greater Daemon/Dark Master (withinModels), Shadow of Chaos sin objetivos en NML/zona rival no se activa, Split de Pink/Blue Horrors (puede superar la fuerza inicial).
- Sin verificar: tope de Blue Horrors devueltos al SS del Pink original y que Insane Bravery cuente como tirada de battle-shock superada.

## Lote JZ — Updates T'au Empire
- Todo conforme: For the Greater Good, Coordinated Exploitation, Strike Swiftly, Killing Blow, Through Unity Devastation, Patient Hunter, Puretide Engram, Bonded Heroes, Photon Grenades, Shortened Blade (6"), FRAME, Razorshark/Sun Shark (M/OC '-'), Sunforge, Neocapacitor Shields, Precise Targeting, Kroot Trail Shaper, Target Uploaded, Nova Charge, Ion Accelerator, Forward Observers/Homing Beacon (8"), Pulse Bombs. Sin cambios de código.

## Lote KA — Updates Imperial Knights
- Todo conforme: OC 10 y Damaged (1-9 / 1-10), Dauntless Defenders, Bold Gallantry, Run Them Through!, Full Tilt, Tactical Foil 8", deed «great tally» (cuenta unidades destruidas aunque vuelvan). Sin cambios de código.

## Lote KB — Updates Chaos Knights (fp_chaos_knights.txt, PDF completo)
- Conformes: Volkite Combustor, Warp Storms, Desecrator Laser Destructor, Obsessive Ruthlessness, Darkflame Lance, Terrorpulse Missiles, Unnatural Fortitude, Mirror of Fates, Storm of Darkness, Animalistic Rage, Harrying Hounds 8", Hellforged Construction, Claimed for the Dark Gods, Imperious Advance.
- Sin verificar: Harbingers of Dread «Darkness» (texto del destacamento Traitoris Lance solo en Codex).

## Lote KC — Updates Grey Knights (30-09)
- Corregido: «Close combat weapon» de Purifier Squad y Strike Squad S4 → S5 (ambos units_db).
- Conformes: Toughness (T5/T6/T9), storm bolter S5 AP-1, combi-weapon, Hurricane Bolter, FRAME, Stormtalon/Stormhawk (sin Hover, M/OC '-'), Stormraven (M14, sin AIRCRAFT), Chaplain Leader, Guardians of the Machine, Sanctuary, One Foot in the Future, Eye of the Augurium, Sigil of Exigence, Aggressive Anticipation, Shadow of Anarch/Precognitive Strategies 8", Combat Manifestation 6", Gate of Infinity.
- Nota: la Update lista «Inceptor Squad» (T5); la unidad GK equivalente es Interceptor Squad (ya T5); la de Adeptus Astartes no se toca.

## Lote KD — Updates World Eaters (30-09)
- Todo conforme (sin cambios de código/datos): T5/T6, bolt pistol/chainblade/combi S5 AP-1, Lacerator S10, FRAME, Heldrake (M12, OC0, sin AIRCRAFT), Driven by Ultimate Rage, Meet Any Challenge 8", Scent of Blood, Blood Fury, Rend and Tear, Loping Speed, Murderous Charge, Blood Surge, Icon of Khorne, The Betrayer, Frenzy, Warp Stalkers, Rapid Manifestation 6", Berzerker's Wrath, Fury Unleashed, Summoned by Slaughter, Disciple of Khorne, Butcher Lord, Relentless Rage, Brazen Fury, Unbridled Bloodlust.
- Sin verificar: FAQ Angron/Wrath of Khorne y Disciple of Khorne (no WARLORD).

## Lote KE — Updates Drukhari
- Corregido: Scourges with Shardcarbines — añadida la habilidad «Swooping Descent» a la hoja (ambos units_db; faltaba, la Update la cambia 9"→8") y el motor usa 8" (armyrules.js).
- Nuevo: regla «Corsairs and Travelling Players» (muster.js): un ejército DRUKHARI puede incluir HARLEQUINS/ANHRATHE hasta 250/500/750 pts; ninguno WARLORD ni con Mejoras.
- Conformes: FRAME (Raider/Ravager/Venom), Razorwing/Voidraven (sin Hover, M/OC '-'), Shadowfield, Skyboard Evasion, Mind Like a Steel Trap, Aerialists + Transport del Venom, Void Mine, A Challenge Met, Postmortality, Enfolding Nightmare, Connoisseurs of Pain, Swooping Mockery 8", Wraithlike Retreat.

## Lote KF — Updates Adeptus Custodes (30-09)
- Corregido (ambos units_db): Prosecutors boltgun S5 AP-1; Custodian Guard Guardian spear/Sentinel blade (ranged) S5; Valerian Gnosis S5; Shield-Captain on Dawneagle Jetbike T7 W8; Vertus Praetors T7 W5; Salvo Launcher [TWIN-LINKED] A1 AP-3 D6+1.
- Nuevo: Quicksilver Execution (Vertus Praetors, una vez por batalla, 2+ → 2 MW, no MONSTER/VEHICLE) con handler en unitabil.js; Castellan's Mark de Shield Host (hasta 2 unidades, detrules.js).
- Conformes: storm bolter / combi-bolter / Castellan Axe S5 AP-1, FRAME (Rhino, Land Raider), Valerian Deep Strike, Assemblage of Might, Champion of the Imperium (texto), Martial Mastery.
- Dudas: Vertus Hurricane Bolter aparece S5 en la tabla de armas y S4 en el bloque de perfil; se mantiene S5 (coherente con el resto de bolters S5).
- Pendiente (sin texto completo): Martial Philosopher (Auric Champions; solo se conoce la tercera frase), Shoulder the Mantle (estratagema; ausente en stratagems_11e.json), Taloned Pincer 8", Champion of the Imperium (rango 9" sin handler comprobado).

## Lote KG — Updates Leagues of Votann (14-10)
- Corregido: Sagitaur sin FRAME (ambos units_db).
- Conformes: Unhinged Vengeance, Hekaton Transport (14, x2 EXOARMOUR/EXOFRAME/STEELJACKS), Pragmatic Hunters 8", Predictive Guidance, Sagitaur Transport, Ancestral Fortune, FRAME Hekaton, Secure Positions, Reactive Reprisal, Void Hardened, Claimstaker Reflex 8".
- Hallazgo: las 4 mejoras de Délve Assault Shift (Dêlvewerke Navigator, Multiwave System Jammer, Quake Supervisor, Piledriver) no tienen handler (quedan como pending); el nombre en detachments_raw es «Dêlvwerke Navigator» (typo) frente a «Dêlvewerke» de las Updates. Pendiente de implementar en un lote propio.

## Lote KH — Mejoras Délve Assault Shift (Leagues of Votann)
- Implementadas en detrules.js (ENH_BESP): Dêlvewerke Navigator (texto Updates: 1 modelo + 1 por cada 2 YP), Multiwave System Jammer (flags.roundPlus1 hasta fin de fase, una vez por batalla), Quake Supervisor (Lone Operative dinámico + ARTILLERY a ≤3" con +1 a impactar contra enemigos visibles para el portador), Piledriver (hasta 2 YP, +Daño a las armas cuerpo a cuerpo del portador).
- detachments_raw.json: typo «Dêlvwerke» corregido a «Dêlvewerke».
- Simplificación: Navigator ofrece YP en pasos pares (0, 2, 4…).

## Lote KI
- Añadidas a stratagems_11e.json las 5 estratagemas de Auric Champions (Earning Of A Name, The Emperor's Auspice, Slayer Of Champions, Shoulder The Mantle, Superhuman Reserves).
- Ceramite Sentinels: Augmented Targeting, Stand To The End y Evasive Repositioning ahora ofrecen sus alternativas «Or:» mediante popup (chooseAbilityOption); la opción «If your unit is [entrenched]» solo aparece si game.isEntrenched(objetivo). Establish Supremacy solo elige unidades [entrenched].
- Huecos pendientes: Taloned Pincer (estratagema ausente), Martial Philosopher (texto incompleto), verificación de Champion of the Imperium (9"), Harbingers of Dread (Traitoris Lance), Faction Pack SM 30-09/14-10 y PDFs 403.

## Lote KJ
- Champion of the Imperium (Talons of the Emperor, FP 30-09): el alcance de Null Aegis / Deadly Unity del portador pasa de 6" a 9" (handler en detrules.js, `rng`).
- Taloned Pincer: el FP solo da «Change 9" to 8"»; la estratagema no existe en los datos ni se conoce su texto completo, no se puede implementar (pendiente del Codex).
- Pendiente: Martial Philosopher, Harbingers of Dread (Traitoris Lance), backlog de estratagemas sin parsear, Faction Pack SM 30-09/14-10 y PDFs 403.

## Lote KL (revisión del backlog de estratagemas)
- Recuento actual: 1456 estratagemas con texto; 264 sin ops automáticas (solo aviso manual).
- Categorías que requieren mecánica nueva (no se resuelven con un parseo): «contract» de Soulforged Warpack (Glut Of Souls, Desperate Pledge), fijar Ataques a un valor (Thunderstomp: Feet 8/12), Blessings of Khorne / Flux / pledge / Malefic Surge / Dark Pact, Desperate Escape forzado (Feeding Frenzy), Críticos 5+ (Hungry For Combat), consolidación +3" (Trophy Hunter), reservas/redespliegue (Binding Shadow, Outflanking Strike).
- Sin cambios de motor en este lote; suite sin tocar (0 fallos en KJ).

## Lote KM
- Thunderstomp (Valourstrike Lance): ahora automática; fija Ataques de «Armoured feet» a 8 y «Titanic feet» a 12 (op existente `wep.setA`) y mejora su AP en 1.
- Corrección del KL: el motor ya tenía `wep.setA`, críticos 5+ (`atk.crit`) y Contracts de Drukhari; las estratagemas «contract» de Soulforged Warpack (Chaos Knights) siguen sin enlazar.
- Pendientes de mecánica: Hungry For Combat (restringir objetivo + crítico 5+), Trophy Hunter (consolidación +3"), Black Crusade, Feeding Frenzy, Binding Shadow/Outflanking Strike.

## Lote KN
- Desperate Pledge (Soulforged Warpack): automática. La invocación del contrato (Dark Pact) marca `u.flags.contractInv` (ronda:turno:fase); la estratagema mejora el AP en 1 solo si la unidad lo ha invocado en esa fase.
- Glut Of Souls (curación 5+ por modelo destruido tras los ataques), Hungry For Combat, Trophy Hunter, Black Crusade, Feeding Frenzy: siguen pendientes (requieren hooks nuevos).

## Lote KO
- Trophy Hunter (Lords of Dread, Chaos Knights): automática; las consolidaciones de la unidad suben a 6" (3"+3") si terminan en Engagement Range de un enemigo (op `unit.consolDist` con `needEngage`).
- Black Crusade: sigue manual. Se podría dar elegibilidad tras Advance/Fall Back y DEVASTATING WOUNDS a bolt pistols/boltguns/combi-bolters, pero el límite de 6 heridas por turno requiere contar heridas infligidas con esa habilidad (no hay hook); sin él sería inexacto.
- Hungry For Combat: sigue manual (restringir objetivos de melee en la fase de combate requiere hook nuevo en phase_fight). Feeding Frenzy y Glut Of Souls: pendientes.

## Lote KP
- Black Crusade (Veterans of the Long War): automática. Elegibilidad para disparar tras Advance/Fall Back y DEVASTATING WOUNDS en bolt pistol/boltgun/combi-bolter con el límite de 6 heridas por turno y unidad (nuevo op `atk.devCap`; el contador `_devCapN` en attack.js; superado el límite, la herida crítica se resuelve como normal).
- Hungry For Combat (restringir objetivos de melee), Feeding Frenzy y Glut Of Souls: pendientes.

## Lote KQ
- Hungry For Combat (Houndpack Lance): automática (apply específico en strat_catalog.js). Se elige el enemigo (popup si hay varios), todas las unidades WAR DOG enganchadas con él quedan limitadas a atacarle en esa fase (`flags.onlyEnemy`, aplicado en phase_fight.js al calcular enemigos enganchados) y obtienen Crítico con 5+.
- Feeding Frenzy (Desperate Escape forzado a la unidad enemiga) y Glut Of Souls (curación tras los ataques): pendientes.

## Lote KR
- Feeding Frenzy (Soulforged Warpack): automática reutilizando `unit.forceDesperate`; los enemigos (no MONSTER/VEHICLE) enganchados con la unidad deben usar Escape desesperado al retirarse y, si están en battle-shock, restan 1 a las tiradas de peligro.
- Glut Of Souls (curar 1 herida con 5+ por cada ataque que destruya un modelo, tras resolver todos los ataques, si invoca su contrato): pendiente; necesita contar bajas por ataque y un hook posterior a los ataques.

## Lote KS
- Backlog por facción (sin ops automáticas): Space Marines 24, Tyranids 23, Custodes 21, Necrons 17, GSC 17, Astra Militarum 16, AdMech 14, Aeldari 14, Thousand Sons 12, Drukhari 12, Imperial Knights 11, T'au 11.
- Automatizadas: Furious Fusillade (Siege Regiment, +1 Ataques a distancia con objetivo a ≤ mitad del alcance, evaluado por modelo), Thin Their Ranks (Spearhead-At-Arms, RAPID FIRE 1 solo a modelos ARMIGER) y Mantle Of The Mentor (elegibilidad de disparo tras Fall Back).
- Limitación: las estratagemas Armiger se aplican a la unidad objetivo; no se extienden aún a las demás unidades afectadas por la Bondsman del modelo elegido.
- Glut Of Souls sigue pendiente.

## Lote KT
- Automatizadas: Synchronised Inferno (Silent Hunters, BLAST 1 en armas TORRENT), Umbral Prosecution (Silent Hunters, boltguns RAPID FIRE 2 y +1 AP), Adrenal Surge (Invasion Fleet, Impacto Crítico con 5+).
- Candidatas siguientes (texto corto, requieren mecánica): Enfilading Emergence (Sustained Hits 1 + Ignores Cover hasta el final de la próxima Fight), Spreading Madness (+2 a la carga si el objetivo está enganchado con amigos), Dimensional Tunnel y Gauntlet Of The God-Emperor (mover a través de terreno/modelos), Your Time Is Nigh (-1 a Battle-shock/Leadership enemigos), Angel's Sacrifice (obligar a elegir tu unidad como objetivo), Blind Screen, Electroexorcist Saturation (A D3+3).
- Extensión de las estratagemas Armiger a unidades con Bondsman: pendiente.

## Lote KU
- Automatizadas: Angel's Sacrifice (The Angelic Host, `unit.taunt` modo must), Gauntlet Of The God-Emperor (Godhammer Assault Force, mover a través de terreno en Normal/Advance) y Dimensional Tunnel (Starshatter Arsenal, mover a través de modelos y terreno).
- Spreading Madness (Cursed Legion): NO automatizada; la tirada de carga se calcula antes de elegir objetivos en resolveCharge, así que el +2 condicionado al objetivo requeriría reordenar ese flujo.
- Pendientes: Enfilading Emergence, Your Time Is Nigh, Blind Screen, Electroexorcist Saturation, Glut Of Souls, extensión Armiger/Bondsman.

## Lote KV
- Automatizadas: Enfilading Emergence (Subterranean Assault; SUSTAINED HITS 1 + IGNORES COVER; duración «hasta el final de tu próxima fase de Combate» = turno, nueva entrada en `durationOf`) y Your Time Is Nigh (Obeisance Phalanx; -1 a tiradas de Battle-shock y Liderazgo de unidades enemigas hasta el final de la batalla, vía `U.bsHooks`, op `game.bsEnemyMinus`).
- Pendientes: Blind Screen (Stealth + cobertura a unidad objetivo y humo/Drop Pod), Electroexorcist Saturation (A D3+3), Glut Of Souls, Spreading Madness, extensión Armiger/Bondsman.

## Lote KW
- Automatizadas: Swift Interception (Mechanised Assault, movimiento Normal de hasta 6" del TRANSPORT), Baleful Halo (Rad-Zone Corps, -1 a herir contra esas unidades) e Incense Exhausts (Explorator Maniple, Stealth + Benefit of Cover).
- No automatizadas: Electroexorcist Saturation (el arma «Ballistus Grenade Launcher» no existe en units_db; hay que añadirla desde el Codex antes), Blind Screen (dos objetivos + Stealth/cobertura solo contra el ataque en curso) y Glut Of Souls (curación tras los ataques con conteo de bajas).
- Backlog restante en facciones Tyranids/GSC/AM/AdMech/Aeldari/T'au: mayoría requiere reservas/despliegue, marcadores (Cult Ambush, Tunnel, Acquisition) o mecánicas de facción propias.

## Lote KX
- Automatizada: Living Up To Legend (Heroes of the Uprising): las unidades GENESTEALER CULTS amigas visibles en battle-shock a ≤12" dejan de estarlo (op `unit.unshockNear`, con aviso).
- No automatizadas (requieren mecánica): Courageous Diversion (-1 a impactar si tu unidad es el objetivo elegible más cercano), Cloak And Shadow (restricción de objetivo a ≤18"), Emp Grenades (empeorar WS/BS de armas de una unidad enemiga), Order The Advance (relanzar Advance de varias unidades), Pre-Calibrated Purge Solution (zona de despliegue enemiga).

## Lote KY
- Automatizadas: Unwavering Phalanx (Rubricae Phalanx; -1 a herir si S > T hasta el final del turno) y Aspire To Infamy (Vessels of Wrath; +1 Ataques y +2 Fuerza a los CHARACTER en melee).
- Revisión del backlog Chaos (Daemons, World Eaters, Death Guard, EC, CSM, TS): quedan manuales por requerir mecánica propia: Implacable Guardians (el -1 a Daño excluye modelos PSYKER; el motor aplica `def.dmg` a nivel de ataque, no por modelo), Siegecraft (-2 a la carga enemiga, sin tope acumulativo), From All Sides, Scrambled Coordinates, Diabolic Regeneration, Eye Of The Gods, Psychic Dominion, Inexorable Advance, Infernal Fusillade (sustituir S por 5 y PSYCHIC en armas inferno), Binding Shadow/Outflanking Strike (Reservas Estratégicas), Summoned By Slaughter, A Worthy Skull (BTP).

## Lote KZ
- Automatizadas: Implacable Guardians (Rubricae Phalanx; -1 a Daño por modelo asignado, excepto PSYKER: `def.dmg` con `excl`, aplicado en attack.js sobre el modelo que recibe el ataque) y From All Sides (Deceptors; +1 a la carga por cada otra unidad HERETIC ASTARTES que haya cargado este turno, máx. +3, vía `flags.chargeDyn` en phase_fight.js).
- Siegecraft: sigue manual (la penalización a la carga enemiga se decide al elegir objetivo, posterior a la tirada; mismo problema que Spreading Madness).
- Inexorable Advance, Infernal Fusillade (sustituir Fuerza y añadir PSYCHIC a armas «inferno»): pendientes.

## Lote LA
- Corrección a KU/KZ: `resolveCharge` ya aplicaba modificadores dependientes del objetivo tras elegirlo (chargeBelowHalfBonus, chargeObjBonus, `chargePenalty`), así que no hizo falta reordenar la carga.
- Automatizadas: Siegecraft (Fellhammer Siege-host; op `unit.chargePenalty`, no acumulativa: se toma la mayor) y Spreading Madness (Cursed Legion; op `unit.chargeFriendEng`, +2 si algún objetivo está enganchado con unidades amigas).
- Pendientes: Inexorable Advance, Infernal Fusillade, Glut Of Souls, Blind Screen, Electroexorcist Saturation (falta el arma en units_db), extensión Armiger/Bondsman.

## Lote LB
- Recuento global: 1456 estratagemas con texto; 236 sin ops automáticas (antes 264). Por facción: Space Marines 22, Tyranids 21, Custodes 19, GSC 16, Astra Militarum 14, Necrons 14, Aeldari 14, AdMech 12, T'au 11, Drukhari 11.
- Infernal Fusillade (Rubricae Phalanx): las armas inferno bolt ya tienen Fuerza 5 en units_db; solo falta añadirles PSYCHIC y el motor solo reconoce PSYCHIC como habilidad de arma (`weapons.has`), no como propiedad concedida al ataque. Requiere que `grantedAbilities` se refleje en las comprobaciones psíquicas; queda manual.
- Inexorable Advance (ignorar modificadores a Move/Advance + ASSAULT en armas a distancia): pendiente de op para ignorar modificadores de movimiento.

## Lote LC
- Automatizadas: Kraken Rounds (Deathwatch Support; +6" de alcance y +1 Fuerza a distancia), Dread Crusaders (Vow-sworn Crusaders; el enemigo hace un test de Battle-shock con -1) y Pious Enmity (Vow-sworn Crusaders; popup con las dos alternativas: relanzar impactos de 1 en melee, o relanzar impactos y heridas de 1 contra MONSTER/VEHICLE).
- Devout Push (Vow-sworn Crusaders; pile-in/consolidación de D3+3"): no automatizada porque `unit.pileDist` solo admite un número fijo; hace falta soportar expresiones de dados en pile-in.
- Inexorable Advance e Infernal Fusillade: siguen pendientes (ver Lote LB).

## Lote LD
- Automatizadas: Devout Push (Vow-sworn Crusaders; `unit.pileDist` ya admitía expresiones: D3+3"), Hypersensory Scillia (Vanguard Onslaught; movimiento Normal de hasta 6" por unidad seleccionada) y Swarming Masses (Unending Swarm; SUSTAINED HITS 1 y, con 15+ modelos, Crítico con 5+ condicionado por `cond.fn`).
- Corrección a LC: Devout Push sí era automatizable (el motor ya soportaba la expresión).
- Pendientes Tyranids: Predatory Imperative (Hyper-adaptation), Tunnel Network, Rapacious Hunger / Reclaim Biomass (Regenerate), Endless Swarm, Replenishing Swarms (recuperar modelos/heridas), Swarming Assault (aura de relanzar cargas), Seeded Broods, Invisible Hunter, Synaptic Channelling, Preservation Imperative, Broodguard Impulse.
- Inexorable Advance e Infernal Fusillade: pendientes.

## Lote LE
- Nuevas ayudas en effects.js (`regenerate`, `regenHeal`, `returnDead`), con el mismo comportamiento que Feed the Swarm de Assimilation Swarm: elegir entre recuperar heridas (D3+1) o devolver modelos destruidos (3 si ENDLESS MULTITUDE).
- Automatizadas: Rapacious Hunger (Regenerate; si es HARVESTER y se elige curar, 3 heridas), Reclaim Biomass (elige una unidad TYRANIDS a ≤6" del HARVESTER), Endless Swarm (devuelve D3+3 modelos por unidad seleccionada) y Replenishing Swarms (D3+1 heridas o D3+1 modelos de 1 herida).
- Verificación: sintaxis y suite correctas; la devolución de modelos reutiliza `returnSlot` como el código existente, pero no tiene prueba automática propia (necesita un tablero completo).
- Pendientes Tyranids: Predatory Imperative, Tunnel Network, Swarming Assault, Seeded Broods, Invisible Hunter, Synaptic Channelling, Preservation Imperative, Broodguard Impulse.

## Lote LF
- Nuevo test `test/lote_regen_tyranids.test.js` (partida real con HORMAGAUNTS): `returnDead` devuelve modelos reales con `returnSlot` (3 y luego los restantes), `regenHeal` no supera el máximo de heridas y `regenerate` sin objetivos no cambia nada. Cubre la verificación pendiente de LE.

## Lote LG
- Automatizadas (Custodes): Avenge The Fallen (Honoured Companions; +2 Ataques en melee salvo CHARACTER), Slayers Of Nightmares (Emissaries Imperatus; +1 a herir si T del objetivo > T de la unidad), Lightning Wrath (Dread Host; pile-in D3+3"), Anathema Blademastery (Null Maiden Vigil; popup Sustained Hits 1 / Lethal Hits) y Purgation Sweep (Null Maiden Vigil; popup +1 A TORRENT / +2 A contra PSYKER o battle-shock).
- Pendientes Custodes: Shield Of Honour (condicional a que el enemigo no te elija en todos sus ataques), Prime Target (relanzar un único tiro), Inexorable (ignorar modificadores de M/Advance/carga), Honoured Interred (aura), Gilded Champion, Unleash The Lions (dividir unidad), Electroexorcist Saturation (arma ausente), Vigilance Eternal.
- Pendientes GSC: Frenzied Devotion (A+1, WS+1 y HAZARDOUS a no-CHARACTER), Avenge The Star Children, Psi Surge, y las de Cult Ambush (setup).

## Lote LH
- Automatizadas: Inexorable (Custodes, Solar Watch) e Inexorable Advance (Thousand Sons, Rubricae Phalanx; ASSAULT a distancia) reutilizando `ignoreNegMods` (ignorar modificadores negativos de M, Advance y carga) y Frenzied Devotion (GSC, Xenocreed Congregation; +1 A, WS mejorado y HAZARDOUS en melee de modelos no CHARACTER).
- Nota: el flag `ignoreNegMods` solo descarta modificadores negativos (ignorar los positivos nunca beneficia al jugador).
- Pendientes: Psi Surge (alcance de Catalyst +3"), Avenge The Star Children, Prime Target, Shield Of Honour, Infernal Fusillade.

## Lote LI
- Nueva op `army.revenge` (effects.js): aplica hasta el final de la batalla ventajas a los modelos [KW] del ejército cuando atacan a la unidad enemiga indicada por el contexto (`ctx.attacker`), con aviso al jugador.
- Automatizadas con ella: Avenge The Star Children (Final Day, GSC: +1 impactar y +1 herir), Unbridled Ardour (Angelic Host, Sanguinary Guard: relanzar impactos y heridas), Animus Curse (Cryptek Conclave, NECRONS: relanzar impactos contra la unidad atacante) y Broodguard Impulse (Assimilation Swarm, TYRANIDS: +1 a herir).
- Limitación: dependen de que el contexto de la estratagema incluya `ctx.attacker`; si no, el motor avisa y deja el efecto en manual.
- Pendientes: Psi Surge (rango de Catalyst; no hay la habilidad modelada), Prime Target, Shield Of Honour, Bloody Vengeance (Cult of Blood, JAKHALS/GOREMONGERS), Infernal Fusillade.

## Lote LJ
- Verificado: `ctx.attacker` se pasa en las ventanas de estratagemas tras disparar/luchar (`offerStratagemWindow` en combat.js) con la unidad atacante, por lo que `army.revenge` recibe la unidad enemiga correcta.
- Nuevo test `test/lote_army_revenge.test.js`: parseo, aplicación a todas las unidades TYRANIDS y ventaja solo contra la unidad indicada (no contra otra).
- `army.revenge` admite varias palabras clave (`kw` como lista): Bloody Vengeance (Cult of Blood, JAKHALS/GOREMONGERS: relanzar impactos) automatizada.
- Pendientes: Prime Target, Shield Of Honour, Psi Surge, Infernal Fusillade; backlog de Aeldari/AdMech/T'au/Drukhari.

## Lote LK
- Automatizadas: Shield Nodes (Aeldari, Guardian Battlehost; -1 a herir si está a alcance de un objetivo; el regex de condición de objetivo ahora acepta «one or more objective markers»), Pinpoint Counter-Offensive (T'au, Mont'ka; `army.revenge` con `exclKw: KROOT`), Making A Point (Drukhari, Kabalite Cartel; BS y AP +1 a distancia), Raid And Fade (Drukhari, Realspace Raiders; movimiento Normal de 6"), Dark Harvest (Drukhari, Realspace Raiders; LETHAL HITS en melee) y Prioritised Victim (Drukhari, Kabalite Agonysts; relanzar impactos y heridas de 1 contra CHARACTER).
- Pendientes: Cloak And Shadow, Doom Inescapable (arma concreta), Soulsight / Prime Target (un único relanzamiento), Vaul's Vengeance, Staged Death, Fangs Of The Brood, Skyward Lunge (Reservas), Auto-Oracular Retrieval / Priority Reclamation / A Tempting Trap (marcadores de objetivo propios), Machine Superiority, Litany Of The Electromancer, Symphony Of Suffering, Pulse Barrage (Overwatch con 5+), Emp Grenades, Scintillating Tempo.

## Lote LL
- Automatizadas: Pulse Barrage (flag `snapMinHit` 5 en Overwatch, reutiliza el mecanismo existente), Scintillating Tempo (flag `noOverwatch` hasta fin de turno; `strat.js` ya filtra objetivos), Machine Superiority (elegibilidad de disparo tras Fall Back + `atk.ignoreMods`).
- Machine Superiority: CORREGIDO (Lote MM, sin aproximación). `flags.ignoreAllMods` + `unit.cstat`: se descartan los modificadores que perjudican a M, T, Ld y OC (valor de la hoja de datos, `base0`), a S, AP, D, A, BS/WS, impactar y herir, a avance/carga y a los tests de Battle-shock; los beneficiosos se conservan y las salvaciones quedan excluidas. Test lote_machsup.
- Pendientes (necesitan op nuevo): Symphony Of Suffering (Battle-shock a enemigos visibles a 9", −1 si HAEMONCULUS COVENS), Litany Of The Electromancer (D6 por unidad enemiga a 6", +1 si ELECTRO-PRIEST, 5+ → D3 MW), Soulsight/Prime Target (un único relanzamiento por tipo, «one hit roll/one wound roll/one damage roll»).

## Lote LM
- Ops nuevos en `effects.js`: `enemyBS` (Symphony Of Suffering: test de Battle-shock a cada unidad enemiga a ≤9" y visible para la unidad; −1 si es HAEMONCULUS COVENS) y `enemyD6MW` (Litany Of The Electromancer: D6 por unidad enemiga a ≤6" de modelos CULT MECHANICUS; 5+ → D3 heridas mortales). Test: `lote_enemy_ops.test.js` (parseo + Symphony en partida real).
- CORREGIDO (Lote MM): Litany Of The Electromancer usa las palabras clave de la ficha de cada modelo (en unidades adjuntas, la del componente) y el +1 solo cuenta si el modelo CULT MECHANICUS a ≤6" de esa unidad es ELECTRO-PRIEST. También se corrige un fallo: el bonus buscaba «ELECTRO-PRIEST» y la palabra clave es «ELECTRO-PRIESTS», por lo que nunca se aplicaba. Test de ejecución en lote_enemy_ops.
- Pendiente: relanzamiento único (Soulsight / Prime Target: «one hit roll / one wound roll / one damage roll»).

## Lote LN
- Automatizados: Soulsight (Aeldari, variante «AELDARI VEHICLE selected to shoot») y Prime Target (Custodes, variante «selected to shoot») con el mecanismo existente `flags.freeRr`: un relanzamiento de impacto, uno de herida y uno de daño, ofrecidos al jugador con popup `freeReroll`. El op `freeRr` ahora acumula varias frases del mismo efecto (antes la última sobrescribía) y restaura el flag previo al terminar. Reglas nuevas para las frases «One hit/wound/damage roll.» y «Your unit's (ranged) attacks can: Re-roll one …».
- Soulsight (variante Lethal Hits + Ignores Cover) y Prime Target (variante CHARACTER) ya estaban automatizados.
- Pendiente: Glut Of Souls, Blind Screen, Shield Of Honour.

## Lote LO
- Automatizada: Glut Of Souls (Soulforged Warpack) con op nuevo `unit.killHeal`: hook `modelDestroyed` que usa `m.killedByAtk.attackerUnit`; por cada modelo enemigo destruido por un ataque de la unidad, con el contrato invocado, D6 y con 5+ recupera 1 herida (máx. 6 por efecto). CORREGIDO (Lote MM, sin aproximación): las tiradas se hacen al destruir cada modelo y las heridas se recuperan al terminar todos los ataques de la unidad (`unitAttacksDone` / `afterFight`); test lote_glut.
- Parcial: Blind Screen (Orbital Assault Force) parsea (Stealth + Benefit of Cover), pero el motor solo aplica el efecto a la unidad ADEPTUS ASTARTES objetivo de los disparos; el 2.º objetivo (SMOKE VEHICLE / DROP POD a ≤9") no se elige todavía (el selector de segundo objetivo de `strat_catalog.js` solo contempla TRANSPORT). Pendiente: ampliar ese selector (también beneficia a Incense Exhausts).
- No automatizada: Shield Of Honour (Custodes) — requiere conocer, por modelo enemigo, si todos sus ataques apuntan a la unidad protegida al seleccionar objetivos; no hay aún un registro de selección de objetivos por modelo en el ataque cuerpo a cuerpo.

## Lote LP
- `strat_catalog.js`: selector genérico de 2.º objetivo «and one friendly X unit within N" of it» (Blind Screen: SMOKE VEHICLE / DROP POD a ≤9"; Incense Exhausts: SMOKE a ≤6"): tras aplicar el efecto al objetivo principal, el jugador elige (popup `selectFriendlyUnit`, con «ninguna») entre las unidades amigas elegibles y el efecto se aplica también a ella. El filtro del objetivo principal ya no incluye las palabras clave de la cláusula del 2.º objetivo. Test: `lote_second_target.test.js` (Blind Screen → objetivo + DROP POD cercano, no el lejano). Blind Screen queda completo.
- Shield Of Honour sigue pendiente (registro de selección de objetivos por modelo en melé); se aborda en el siguiente lote.

## Lote LQ
- Shield Of Honour (Custodes) automatizada literal: op `unit.shieldAll` marca la unidad protegida (fase actual); en `P.fight` (`phase_fight.js`), tras elegir objetivos, para cada modelo enemigo enganchado (≤1") con la unidad protegida cuyos ataques NO apunten todos a ella, todas sus entradas llevan `shieldPen` y `combat.js` aplica −1 a impactar y −1 a herir. Anuncia con popup informativo. Test: `lote_shield_honour.test.js`. (La estratagema previa «shieldHonour» por ataque, distinta, se mantiene.)
- Pendiente: backlog restante (SM, Tyranids, Custodes, GSC, Necrons).

## Lote LR
- Automatizadas (reglas por frase en `effects.js`): Kill Shot (SM; relanzar 1 vs MONSTER/VEHICLE, cualquier herida si está por debajo de Starting Strength), Swarm-Guided Salvoes (Tyranids; IGNORES COVER + ignorar mods de BS/impacto), Rapid Regeneration (Tyranids; FNP 6+, 5+ en Synapse vía nuevo gate `needSyn` en `gateStates`), Ablative Carapace (Tyranids; FNP 5+, 4+ con objetivo controlado), Disharmonisation Cascade (Necrons; Deadly Demise a 3+), Cosmic Storm (Necrons; +1 AP Tesla Sphere), Molecular Targeting (Necrons; ignorar mods + herida si CRYPTEK), The Spoor Of Frailty (Necrons; +1 impacto / +1 herida por debajo de Starting Strength / half), Deathsong Scythes (Custodes; LANCE melé + 1 A vs PSYKER). Test: `lote_lr.test.js` (Kill Shot y Spoor ejecutados; el resto, parseo).
- Pendientes con razón: Martial Mastery (Vowed objective), Illuminating Fire/Marked For Destruction (selección de enemigo), Lost To Rage / Wrathful Rampage (gate CHAPLAIN/Starting Strength), Auto_Sense/Archeotech/Grizzled Killers (alternativas de popup, hay que añadir a `ALTS`), Entrophasic Aura Targeting (flag unravelling por unidad enemiga), Battle Drill Recall (crit 5+ si Remained Stationary), Avenge The Fallen (A +1/+2), Hyperferocity (GSC), Golden Light, Selfless Service, movimientos/despliegues (Calculated Feint, Tunnel Network, Hyperphasic Recall, Orbital Teleportarium, Cult Ambush…), Reanimation Protocols (Necrons), Sentinels Of Eternity, detection range, etc.

## Lote LS
- **Corrección importante:** `ALTS` (estratagemas con alternativas por popup) nunca se activaba: `toDef` nombra la estratagema en MAYÚSCULAS (`this.name`) y las claves de `ALTS` están en mayúsculas/minúsculas mixtas, así que el popup `chooseAbilityOption` no salía y se aplicaba solo la primera lectura. Ahora la búsqueda ignora mayúsculas: quedan activas Augmented Targeting, Stand To The End, Evasive Repositioning, Pious Enmity, Anathema Blademastery y Purgation Sweep (los Lotes anteriores las daban por activas). Test: `lote_alts.test.js`.
- Nuevas alternativas por popup: Archeotech Munitions (Custodes; LETHAL HITS / SUSTAINED HITS 1 a distancia) y Grizzled Killers (SM; SUSTAINED HITS 1 / LETHAL HITS en melé).
- Nuevas reglas por frase: Battle Drill Recall (críticos con 5+ a distancia si Remained Stationary), Avenge The Fallen (+1 A, +2 si por debajo de la mitad), Hyperferocity (GSC; relanzar cualquier herida si hay TYRANIDS amigos a ≤6" del objetivo), Entrophasic Aura Targeting (relanzar herida de 1 si el objetivo es unravelling), Methodical Brutality (+1 a herir si VEHICLE).
- Pendientes con razón: Lost To Rage y Wrathful Rampage (necesitan «a ≤12" de un modelo CHAPLAIN» y «o por debajo de Starting Strength»: el motor solo gate por unidad cercana/estado), Auto_Sense Coordination (ligada a «disembarked from a DROP POD» o a ≤12" del objetivo).

## Lote LT
- Nuevo gate `nearModel` en `gateStates` (`effects.js`): `{kw, d, not, orBelowStart}` evalúa si hay un modelo amigo con la palabra clave a ≤d" de la unidad (usa `mHas`, que cae a las palabras clave de unidad cuando el modelo no las lista) y, con `orBelowStart`, si la unidad está por debajo de su Starting Strength; `not` invierte («a menos que…»).
- Automatizadas: Lost To Rage (SM; +1 A/S/AP en melé y HAZARDOUS salvo CHAPLAIN a ≤12"), Wrathful Rampage 2.ª frase (SM; elegible para disparar y declarar carga tras Advance si CHAPLAIN a ≤12" o por debajo de Starting Strength), Dimensional Corridor (Necrons; op `unit.chargeOk` pone `noCharge=false`), Golden Light Of The Moiraides (Custodes; −1 al impacto contra la unidad y no puede ser objetivo de snap shooting; duración «hasta el inicio de tu próximo turno» como las demás). Test: `lote_lt.test.js` (gate CHAPLAIN cerca/lejos y Dimensional Corridor; Golden Light y Wrathful solo parseo).
- Pendientes: Auto_Sense Coordination (condición por DROP POD / 12"), Selfless Service (carga con tope 6 y objetivos a ≤6"), movimientos y despliegues (Calculated Feint, Relic Teleportarium, Tunnel Network, Hyperphasic Recall, Orbital Teleportarium, Cult Ambush), Reanimation Protocols (Necrons), detection range.

## Lote LU
- Necrons: Protocol Of The Undying Legions (el regex aceptaba solo «necrons character» sin corchetes; ahora admite `[NECRONS CHARACTER]`) y Potentiality Syphon 2.ª frase («si es CRYPTEK, reanima 1 herida adicional»: op `reanimate` con `fixed:1` y gate `needKw`; `armyrules.reanimate` acepta `o.fixed`). Test: `lote_lu.test.js` (ejecución de Potentiality Syphon con una unidad marcada CRYPTEK).
- Calculated Feint (SM): la «RESTRICTION: no puedes elegir una unidad en Engagement Range» se aplica ahora al filtrar los objetivos (`strat_catalog.js`, `!game.engaged(u)`), y la frase queda como `noop`. El movimiento de D6" (6" si PHOBOS / SCOUT SQUAD) ya estaba automatizado. Sin test de ejecución propio.
- Pendientes con razón: Mass Transmogrification (necesita guardar si la unidad enemiga estaba «unravelling» al inicio de la fase), Reanimation Crypts (reanimar unidades en Reservas: sin posición en el tablero), Relic Teleportarium (distancia de Deep Strike a 6" y no cargar), Hyperphasic Recall / Orbital Teleportarium / Site-To-Site / Duty Is Never Done (colocación/embarque con UI), Auto_Sense Coordination, Selfless Service.

## Lote LV — Textos literales oficiales (GSC 22-10, Titanicus 1.0, Universal Rules Updates 1.1)
Fuente: PDFs oficiales descargados y extraídos con pdftotext (guardados en docs/sources/). Texto literal, no resúmenes.
- Cult Ambush (errata p.69): sustituido el sistema de Resurgence points por la tirada de D6 (+1 en rondas 1–2), 5+ añade una unidad idéntica a Starting Strength; marcador a más de 9" horizontales de todos los enemigos; radios de retirada/Underground Egress ajustados a 9" (FAQ). Test cultambush actualizado.
- Regimental Reinforcements (errata p.79): marcador a más de 9".
- Hybrid Metamorphs, Brood Surge (errata p.94): 6" si al inicio de la batalla ningún modelo lleva hand flamer; no puede hacerlo en Battle-shock.
- Final Day / Divine Imperative: texto sustituido por el oficial del Faction Pack (el de Wahapedia difería). Nueva op `divineImperative` (se elige enemigo en Engagement Range de una unidad TYRANIDS; +1 y repetición si es objetivo de la carga). CORREGIDO (sin aproximación, Lote ML): se tira la carga, se eligen objetivos y, si la unidad elegida es uno de ellos, se aplica +1 a la tirada y se ofrece repetirla (una tirada no se repite más de una vez); ya no se pregunta antes de tirar ni se obliga a incluir el objetivo. Resto de Final Day (regla, 4 mejoras, 5 estratagemas) coincide con el texto oficial.
- Universal Rules Updates v1.1: (1) coste −1CP sin nombrar, (3) 18", (4) «una vez por batalla» y (5) assault/shock disembark ya estaban en el motor; añadida la restricción a Orks Infested War Zone. (2) «una vez por fase/turno» solo si la regla nombra la estratagema: ya contemplado en strat.js.
- Adeptus Titanicus 1.0: texto leído (Towering Example, Titanic Support, Titanicus Traitoris, 4 datasheets: Warhound, Reaver, Warbringer Nemesis, Warlord; Striding Colossus ×2/×3/×4 CP). PENDIENTE de implementar/verificar contra el motor.
- Tests: lote_lv.test.js. Suite completa: 0 fallos.

## Lote LW — Adeptus Titanicus (Faction Pack 1.0, texto literal)
- Añadidos los 4 datasheets literales (Warhound, Reaver, Warbringer Nemesis, Warlord) a units_db.json y units_db_11e.json (perfiles, armas con perfiles, Damaged, opciones de equipo, Deadly Demise, invulnerable 5+ solo a distancia). PUNTOS: el Faction Pack no los publica (están en el Munitorum Field Manual) → `points: null` hasta tener ese documento; no se inventan.
- Striding Colossus: corregido el manejador existente para «four times» (Warlord ×4; antes caía a ×2). Flank Speed (Warhound): sin tirada de Advance, +8" al Movimiento. God-machine (Reaver): ya cubierto (elegible para disparar/cargar tras Fall Back). Titanic Fire Support (Nemesis): nuevo manejador (AP+1 en Herida Crítica a ataques de modelos IMPERIUM amigos contra la unidad elegida, hasta fin de fase). Wrath of the Omnissiah (Warlord): nuevo manejador (Battle-shock a la unidad elegida tras disparar).
- Towering Example: el WARLORD ADEPTUS TITANICUS no necesita CHARACTER (muster.validateRoster). El paso Select Detachment Rules se ignora: pendiente de revisar en la UI de creación de ejército.
- Titanic Support: validación en muster.validateArmy (todos IMPERIUM, o CHAOS si Traitoris; máximo 1 modelo).
- Titanicus Traitoris: PENDIENTE (sustituir IMPERIUM→CHAOS y la facción→Titanicus Traitoris en tiempo de ejército; la validación ya reconoce el keyword TITANICUS TRAITORIS).
- Tests: lote_titanicus.test.js. Suite completa: 0 fallos.

## Lote LX — Chaos Knights: Harbingers of Dread y Traitoris Lance (Wahapedia 11e, texto literal descargado)
- Harbingers of Dread (regla de ejército, nueva): Deathly Terror activa desde el inicio; al inicio de las rondas 1, 3 y 5 popup para elegir otra habilidad Dread o tirar 2D6 (tabla 1–6: Despair, Doom, Darkness, Dismay, Delirium, Dominion; duplicadas sin efecto). Deathly Terror/Despair: Ld +1/+2 (peor) a enemigas a ≤9" (aura); Dominion: +3" al alcance de las auras Dread; Doom: +1 a herir contra objetivos en Battle-shock; Darkness: Stealth (errata); Dismay: paso de Battle-shock del Mando rival (bsExtraFns); Delirium: D3 heridas mortales a enemigas Below Half-strength que fallan Battle-shock a ≤9". Texto en docs/sources/chaos_knights_dread_wahapedia11e.txt.
- CORREGIDO (Lote ML, sin aproximación): Dominion («Add 3" to the range of this model's Aura abilities») amplía el alcance de TODAS las Aura de la unidad con Harbingers (hook `game.auraBonus` usado por auraGrant, auraSync y las auras con código propio), no solo las Dread. El aura de Ld es por modelo con la habilidad (las Knights son modelos únicos, equivale a por unidad) y «unidad con la habilidad» = ficha que lista Harbingers of Dread, como dice el texto.
- Paragons of Terror (Traitoris Lance): en la ronda 1, tras elegir, una habilidad Dread adicional no aleatoria.
- Enhancements: Malevolent Heraldry (repetir uno o ambos dados), Veil of Medrengard (5+ invulnerable melé / 4+ a distancia) y Nightmare's Master (Battle-shock a enemigas en Engagement Range al inicio de la Lucha) automáticos. Tyrant's Shadow PENDIENTE (objetivo que permanece bajo control + Deathly Terror en el marcador).
- Estratagemas: Pterrorshades ahora tiene ventana propia («just after an enemy unit fails a Battle-shock test», evento battleshock.failed); Conquerors Without Mercy, Disdain For The Weak y Storm Of Darkness ya parseaban correctamente. Imperious Advance parcial (atravesar modelos y terreno; faltan «no terminar en Engagement Range salvo carga» y Desperate Escape automático). A Long Leash manual (auras de ABHORRENT a WAR DOG).
- Los textos de Imperious Advance y Storm Of Darkness podrían tener errata (la página no la reproduce).
- Tests: lote_dread.test.js. Suite completa: 0 fallos.

## Lote LY — Titanicus Traitoris
- 4 fichas «… (TITANICUS TRAITORIS)» generadas desde las de Adeptus Titanicus sustituyendo Imperium→Chaos y la facción por Titanicus Traitoris (según la tarjeta de reglas del Faction Pack). Puntos: los de las equivalentes Adeptus Titanicus (aún sin publicar en nuestras fuentes → null). muster.validateArmy exige CHAOS para Titanic Support de Traitoris.
- Test: lote_titanicus.test.js ampliado. Pendientes de Chaos Knights: Tyrant's Shadow, Imperious Advance completo, A Long Leash.

## Lote LZ — Cloak And Shadow, Skyward Lunge, Doom Inescapable, Mass Transmogrification, Relic Teleportarium
- Cloak And Shadow (Aeldari): Stealth + «solo puede ser objetivo de ataques a distancia a ≤18"» (regla combinada nueva).
- Skyward Lunge (Harlequins): «you can remove it … Strategic Reserves» → op reserves (si no está en Engagement Range).
- Doom Inescapable (Aeldari): nueva op `wep.setStat` (rango 18" y Daño 8 del arma a distancia The Wailing Doom hasta fin de fase; se restaura).
- Mass Transmogrification (Necrons): nueva ventana `necrons.monsterKill` (tras destruir un NECRONS MONSTER propio una unidad enemiga en tu Disparo/Lucha), snapshot «unravelling al inicio de la fase» (game._unravelSnap en startOfPhase), filtro de objetivo «a ≤6" de ese MONSTER» (def.targetText) y op `reanimateIfUnravelled` (activa Reanimation Protocols).
- Relic Teleportarium (Space Marines): nueva ventana `movement.ingressSelected` al iniciar un ingress move; ops `unit.ingressMinDist` (6" en vez de 8") y `unit.noChargeTurn`.
- Siguen manuales: Staged Death, Fangs Of The Brood, Auto-Oracular Retrieval, Priority Reclamation, A Tempting Trap (necesitan marcadores Acquisition/Trap por jugador), Vaul's Vengeance; Chaos Knights: Tyrant's Shadow, Imperious Advance (completo), A Long Leash.
- Test: lote_lz.test.js. Suite completa: 0 fallos.

## Lote MA — Acquisition / Trap objective markers
- Auto-Oracular Retrieval (AdMech): +1 a herir a distancia contra enemigos dentro del alcance de tu Acquisition objective marker (ya existente en Explorator Maniple: players[p].acquisition).
- A Tempting Trap (T'au): nuevo Trap objective marker por jugador (players[p].trapObj), elegido en el primer uso entre objetivos que no estén en la zona de despliegue rival (popup selectObjective); +1 a herir contra enemigos en su alcance. Restricción «no durante las rondas 1 y 2» implementada de forma general (def.minRound en toDef/strat.js).
- Priority Reclamation (AdMech): consolidación hasta 6" (consolDist) con la condición de terminar dentro del alcance del Acquisition marker comprobada en la validación del movimiento (phase_fight consolidate).
- Test: lote_lz.test.js ampliado. Pendientes: Staged Death, Fangs Of The Brood, Vaul's Vengeance; Chaos Knights: Tyrant's Shadow, Imperious Advance completo, A Long Leash.

## Lote MB — Staged Death
- Staged Death (Harlequins): nueva ventana al ser destruido (WHEN «Any phase» + «was just destroyed» → unit.destroyed) y op `reviveAtPhaseEnd`: al final de la fase el modelo vuelve lo más cerca posible de donde cayó (búsqueda en anillos), fuera de Engagement Range y sin solapar, con la mitad de sus heridas iniciales (redondeo abajo, mínimo 1). Si no hay sitio, no vuelve (se avisa).
- Pendientes: Fangs Of The Brood (la habilidad Dance of Death no está implementada en el motor aún), Vaul's Vengeance (disparo fuera de fase con objetivo restringido), Chaos Knights: Tyrant's Shadow, Imperious Advance completo, A Long Leash.

## Lote MC — Fangs Of The Brood, Vaul's Vengeance
- Fangs Of The Brood (Harlequins): flag `danceThree`; Dance of Death (pickAbilFn) ofrece ahora tres elecciones sucesivas (sin repetir) en vez de una.
- Vaul's Vengeance (Aeldari): nueva ventana `mine.destroyedByEnemy` (el enemigo destruye una unidad propia en su Disparo/Lucha), filtro por palabras clave de la unidad destruida («DIRE AVENGERS or GUARDIANS», def.whenText/ctx.destroyedKw) y op shootNow diferido (`after`+`onlyAttacker`): la unidad WAR WALKERS dispara tras terminar el atacante, solo contra él. Una vez por ronda (restricción general).
- Tests: lote_lz.test.js ampliado (Fangs, Vaul). Pendientes: Chaos Knights Tyrant's Shadow, Imperious Advance completo, A Long Leash; manuales del AUDIT (Auto_Sense, Selfless Service, Martial Mastery, Illuminating Fire/Marked For Destruction, Cult Ambush stratagems, Tunnel Network...).

## Lote MD — Chaos Knights (Traitoris Lance) restantes
- Tyrant's Shadow (enhancement): al final de tu Mando elige un objetivo bajo tu control al alcance del portador → `o.secured` (se pierde cuando el Nivel de Control rival es mayor al final de una fase, mecánica ya existente) y `o.dreadMarker`; el marcador aplica Deathly Terror (−1 Ld, −2 con Despair, 9"/12" con Dominion) a las unidades enemigas cercanas al marcador (armyrules, refresh de Harbingers).
- Imperious Advance: frase completa parseada (`unit.imperious`): flags `imperiousAdvance` (Super-heavy Walker no se aplica: superHeavyPrep) y `desperateAuto` (Escape desesperado superado automáticamente). El no terminar en Engagement Range salvo carga ya lo imponen los tipos de movimiento.
- A Long Leash: `game.leashes`; auraGrant/auraSync tratan a las WAR DOG elegidas (hasta 2) como dentro del alcance de las Aura amigas del ABHORRENT hasta tu próxima fase de Mando. Las auras de enemigos (Deathly Terror) no se ven afectadas (solo benefician a amigas).
- FIX: `this.name` del catálogo está en mayúsculas; las ramas de Hungry For Combat nunca se ejecutaban. Corregido (comparación sin distinguir mayúsculas) + test.
- A Long Leash: CORREGIDO (sin aproximación). Las auras de WAR DOG con código propio (Taskmaster, Frenzied Rampage, Huntmaster, Preysight, Consumed With Hunger) consultan también `game.leashes`; test en lote_dread.

## Lote ME — estratagemas manuales: Auto-sense Coordination, Martial Mastery, Illuminating Fire, Marked For Destruction, Selfless Service
- Auto-sense Coordination: la habilidad elegida se aplica solo en un turno en que la unidad desembarcó de un DROP POD o contra un enemigo a ≤12" (por modelo).
- Martial Mastery: si la unidad está al alcance del objetivo jurado (Vowed Target, `game.vowedObj[p]`), repite la tirada de herir completa en vez de solo los 1.
- Illuminating Fire: nueva ventana `shooting.ownTargetsSelected` (tras elegir objetivos una unidad propia); el jugador elige un enemigo objetivo a ≤12" y los DEATHWING tienen +1 a herir contra él hasta fin de fase.
- Marked For Destruction: segunda unidad + enemigo visible para ambas; `flags.shootOnly` (solo disparan a él) y repetición de herir de 1; se libera al acabar la fase.
- Selfless Service: filtro de objetivo (sin enganchar, a ≤6" de un enemigo, VEHICLE solo si CHARACTER/WALKER) y carga con tope 6 y objetivos a ≤6" (chargeNow). FIX: targetFilter marcaba como «enemigo» los objetivos «One friendly … of an enemy unit».

## Lote MF — Reanimation Crypts, Duty Is Never Done, Orbital Teleportarium, Site-To-Site, Tunnel Network
- Reanimation Crypts (Hypercrypt Legion): objetivo = tu WARLORD NECRONS; reanimate() sobre cada unidad NECRONS en Reservas (los modelos devueltos no se colocan; siguen en Reservas).
- Duty Is Never Done (Gauntlet): ADEPTUS ASTARTES INFANTRY sin enganchar, elegible para luchar, entera a ≤6" de un TRANSPORT donde puede embarcar → embarca.
- Orbital Teleportarium / Site-To-Site: op `reserves.arrive` (flags ingressRound1, mustIngress, Deep Strike en los modelos hasta el final de tu próxima fase de Movimiento; Site-To-Site solo con KILL TEAM). Hooks globales en armyrules (startOfMovement fuerza el ingress; endOfPhase caduca Deep Strike).
- Tunnel Network (Subterranean Assault): ingressMove con restricción (entera a ≤9" de OTRO Tunnel Marker, >6" de enemigos); si no hay colocación válida, la unidad vuelve a su sitio.
- Pendiente: Hyperphasic Recall, Regimental Reinforcements, y los Cult Ambush (In The Shadow Of Iron, The Downtrodden Rise, Along Shadowed Trails, Evasive Vanguard, Lying In Wait).

## Lote MG — Cult Ambush stratagems, Regimental Reinforcements, Hyperphasic Recall
- Nueva ventana `cultAmbush.enemyMoved` (unitMoved de un enemigo a ≤8" de marcadores propios, antes de retirarlos): In The Shadow Of Iron (≤6" de tu VEHICLE), Along Shadowed Trails y Evasive Vanguard recolocan un marcador a >8" horizontales de enemigos; el marcador queda exento de la retirada de ese movimiento (`k.exempt`). Nuevo ask `selectAmbushMarker`. Los estratagemas sin unidad objetivo usan una unidad propia ficticia solo para cumplir el interfaz.
- Lying In Wait: `flags.lyingInWait` → despliegue desde Cult Ambush entero a ≤6" del marcador y fuera de Engagement Range (sustituye a la regla de 3" + contacto). The Downtrodden Rise: ingressMove sin marcador a >6" de los enemigos.
- Regimental Reinforcements: ventana `mine.destroyedByEnemy` (filtro por palabras clave de la unidad destruida, excluye ARTILLERY/CHARACTER); D6 3+ → `game.addAmbushUnit` (nueva unidad idéntica en Cult Ambush y marcador a >9"; si no cabe el marcador, la unidad se añade igualmente).
- Hyperphasic Recall: ventanas shooting.afterShot y fight.afterEnemyResolved (ahora con `attacker`); unidad NECRONS INFANTRY con bajas causadas por el atacante + MONOLITH; recolocación entera a ≤6" del MONOLITH y fuera de Engagement Range (restaura la posición si no hay colocación válida).
- Cult Ambush: CORREGIDO (sin aproximación). Se elimina la exención: el estratagema coloca el marcador a >8" de enemigos (texto) y la retirada a ≤9" de la unidad que se movió se aplica igualmente; la colocación automática (IA) elige un punto a >9" para que sobreviva y se avisa al jugador si lo coloca entre 8" y 9".

## Lote MH — estratagemas de detection range
- Close-Range Detection, Skyborne Surveillance (enemigos visibles a ≤6" de tu unidad: +3"), Eyes Of The Cult (+6" a enemigos en el área de terreno de tu unidad), Data-Link Augury (enemigo a ≤24": +6" hasta que tu unidad dispare; se retira en `afterShooting`), Coursing Thralls (enemigo visible a ≤12": +6", «hunted»): se aplican como efectos `unit.detection` hasta el final de la fase.
- Kaleidoscopic Tempest: −3" de detection range solo si la unidad está entera en tu Flow of Magic (op `unit.detection` con `needFlow`).
- Close-Range Detection: CORREGIDO (Lote MK, sin aproximación). Efecto condicional `condDet` evaluado dinámicamente por `terrain.visible`: +3" solo mientras la unidad enemiga sea visible y esté a ≤6" de tu unidad, hasta el final de la fase. Skyborne Surveillance no lleva «while» y se resuelve sobre las unidades visibles a ≤6" en ese momento, según el texto.
- Tras este lote quedan ~270 estratagemas con alguna frase sin parsear (cola larga de mecánicas únicas; varias se resuelven por ramas propias en strat_catalog.apply).

## Lote MI — Space Marines (cola larga, primera tanda)
- Chilling Howl (−1 al battle-shock roll si el enemigo está a la mitad o menos), Overpowering Exaction (−1 al test con DEATHWING/RAVENWING), Suppression Strafing (−1 al test; si falla, «suppressed» −1 a impactar hasta tu próximo turno): ops `sel.battleshock` con `halfMod` y `bs.modKw`.
- Unforgiven Fury: Críticos con 5+ en impacto si hay una unidad ADEPTUS ASTARTES propia en battle-shock (cond dinámica).
- Might Of The Machine Spirit: ignora modificadores de ataque (BS, impactar, herir) y de movimiento. CORREGIDO (sin aproximación): cada modelo guarda `M0` (M de la hoja de datos) y con `flags.ignoreMoveMods` el movimiento usa M0, sin bonos, penalizaciones ni valores fijados.
- Dominator Beacon (objetivo asegurado hasta que el rival lo controle al final de una fase), A Deadly Prize (asegurado + D3 heridas mortales con 2+ a enemigos que acaban Normal/Advance/Fall Back/Charge a su alcance) y Mortis Snares (trampa de un solo uso: D6 heridas mortales con 2+): `o.secured` y `o.traps` con hook global `unitMoved`/`chargeMoveEnded`. A Deadly Prize usa `o.securedTurn`: el objetivo solo se pierde si el rival lo controla al inicio o al final de un turno (hooks startOfTurn/endOfTurn), no al final de una fase. CORREGIDO (sin aproximación).
- Siguen sin parsear en Space Marines: Strength In Unity, Pinning Fire, Furious Onslaught, Final Retribution, Onslaught Of Fire (parte de battle-shock tras destruir), Ceramite Sledgehammer/Machine Wrath (movimiento a través de modelos HEAVY TRANSPORT), Focused Hatred, Grim Retribution, Establish Supremacy, Evasive Repositioning, Power Of The Machine Spirit, Burning Vengeance, Aggressive Disembarkation, Duty Unto Death.

## Lote MJ — Space Marines (2ª tanda) y eliminación de aproximaciones
- Grim Retribution (disparo de reacción solo contra el atacante, unidad con bajas causadas por él), Power Of The Machine Spirit (snap shooting o, a la mitad de efectivos o menos, disparo normal a elegir).
- Strength In Unity (−1 impactar si el atacante está enganchado con RAVENWING; −1 herir con S>T si lo está con DEATHWING; se evalúa al atacar), Final Retribution (fightOnDeath 4+, +1 si hay CHAPLAIN a ≤12"; `fodMod.fn`), Onslaught Of Fire (tras disparar, una unidad enemiga con bajas hace Battle-shock) y Pinning Fire (tras disparar, un CHARACTER/MONSTER/VEHICLE alcanzado queda −2" M y −2 a la carga hasta tu próximo Disparo).
- Por orden del usuario («no quiero aproximaciones»): corregidas Might Of The Machine Spirit y A Deadly Prize (ver Lote MI). Las demás se eliminaron en los Lotes MK, ML y MM.

## Lote MK — eliminación de aproximaciones (2ª tanda) y FIX de parseo con corchetes
- Close-Range Detection (dinámico), Cult Ambush (sin exención), A Long Leash (auras con código propio) y Strength In Unity (la condición de Engagement Range se evalúa al usar el estratagema; antes se evaluaba al atacar): ver las líneas CORREGIDO de los lotes MD, MG y MH.
- FIX importante: `parseEffect` no reconocía frases con palabras clave entre corchetes (p. ej. «[RAVENW/ING]», «[CHARACTER], [MONSTER], or [VEHICLE]») porque los tests quitaban los corchetes antes de parsear. Ahora, si quedan frases sin parsear, se reintenta sin corchetes y se usa el mejor resultado. Final Retribution, Pinning Fire, Unforgiven Fury, Overpowering Exaction y Strength In Unity quedan ahora realmente automatizados en partida. Estratagemas con alguna frase sin parsear: 265 de 1456.

## Lote ML — Divine Imperative y Dominion sin aproximaciones
- Divine Imperative: orden literal del texto (tirada → objetivos → +1 y repetición si la unidad elegida es objetivo). Test lote_lv con carga real.
- Dominion: +3" a todas las Aura del modelo (hook `game.auraBonus`). Test lote_dread.

## Lote MM — últimas aproximaciones antiguas eliminadas
- `meleeTargeted` (Bladeguard), Forward Assault Warsuit opcional, Living Lightning con visibilidad por modelo, Tox-cycler por modelo, Machine Superiority completo (`ignoreAllMods`, `unit.cstat`), Litany Of The Electromancer por modelo (+ fix del bonus que nunca se aplicaba).
- Glut Of Souls: curación tras resolver todos los ataques de la unidad.
- Ya no queda ninguna aproximación declarada en este AUDIT.

## Lote MN — Furious Onslaught, Establish Supremacy, Pious Enmity, Evasive Repositioning (sin aproximaciones)
- Furious Onslaught: pile-in D3+3" (6" con CHAPLAIN a ≤12" o bajo Starting Strength), solo si queda enganchada (`pileFO`).
- Establish Supremacy: ventana `fight.consolidateSelected`; modo objetivo aun estando enganchada (`consolObjAny`).
- Pious Enmity (Companions of Vehemence): ya no usa la ALT «Or» de Vow-sworn.
- Evasive Repositioning: movimiento Normal D6" con `noEmbark`; ventana `shooting.afterShot`; objetivo = unidad que perdió una herida por los ataques (`woundedUnits`).
- Filtro genérico `attackedFilter` (herida perdida / modelo destruido / impactada / objetivo de los ataques) para todas las ventanas «has shot».
- Corregido: prefijo «unengaged» en objetivos y palabras clave compuestas («ADEPTUS ASTARTES INFANTRY») no coincidían.
- Test: lote_aftershot.test.js; suite completa 0 fallos.

## Lote MO — Ceramite Sledgehammer, Machine Wrath, Focused Hatred, Burning Vengeance (Forgefathers), Duty Unto Death
- Ceramite Sledgehammer: terreno en Normal/Advance + (si HEAVY TRANSPORT) atravesar modelos enemigos no MONSTER/VEHICLE, sin terminar en Engagement Range y Desperate Escape automático (op `unit.mtm` con `reqKw`, fusionada con la del terreno).
- Focused Hatred: carga atravesando modelos (la carga ya solo termina en Engagement Range de las unidades declaradas).
- Machine Wrath: nueva ventana `transport.ddSix`; la tirada de Deadly Demise se hace ANTES del desembarco de emergencia (misma tirada, solo adelantada) y con un 6 el HEAVY TRANSPORT destruido hace un movimiento Normal o Fall Back (sus modelos cuentan como presentes durante el movimiento) antes de resolver Deadly Demise.
- Burning Vengeance (Forgefathers Seekers): la unidad embarcada en el TRANSPORT que fue objetivo desembarca y dispara con disparo normal solo contra el atacante (`disembark.self`/`disembark.shoot`).
- Duty Unto Death: linger 4+ con +1 si está enganchada con un enemigo al alcance del objetivo jurado; el modelo destruido cuenta como presente para ese cálculo.
- Nota de datos: ninguna ficha de Space Marines de la base lleva la palabra clave HEAVY TRANSPORT (Land Raider tampoco en Wahapedia 11e); la mecánica está implementada y probada con la palabra clave añadida.
- Tests: lote_machwrath, lote_burnveng; suite completa 0 fallos.

## Lote MP — Custodes (estratagemas) y registro «Once per battle»
- Nuevo registro único de habilidades «(Once per battle, per unit|army|token)» en `game.js` (`opbOf/opbAvail/opbUse/opbGrantExtra`): intercepta `useUnitAbility`/`useOncePerBattle` y se aplica a Moment Shackle, Hero of Lion's Gate, Eagle's Eye y Pareldor's Caducatrix. **Corrige un fallo real**: Archeotech Teleport-shunter, Sweeping Advance y Moment Shackle no limitaban su uso a una vez por batalla.
- Gilded Champion y Superhuman Reserves: nueva ventana `ability.usedOnce`; conceden un uso adicional (no en la misma fase); restricción «no sobre el mismo modelo más de una vez por batalla» genérica (`oncePerTargetBattle`) y «no más de una vez por batalla».
- Vigilance Eternal: objetivo asegurado «hasta que el rival lo controle al inicio o final de cualquier turno» (`securedTurn`).
- Unceasing Onslaught (Assault a distancia), Earning Of A Name (condición por modelo CHARACTER, `modelKw`), Duty Unto Death (Auric Champions, +1 si el modelo es CHARACTER), Electroexorcist Saturation (D3+3 A), Honoured Interred (aura 6" de re-roll de impactos de 1), Unleash The Lions (dividir en unidades de un modelo), Victory Before Death (filtros de objetivo), Psy-Chaff Volley (prosecuted: +1 AP hasta fin de turno) y Slayer Of Champions (ventana al destruir el objetivo de Assemblage of Might, +1 a herir a un enemigo elegido y 1 CP si era CHARACTER).
- Filtro genérico de palabras clave compuestas y prefijo «unengaged» (Lote MN).
- Tests: lote_custodes; suite completa 0 fallos.

## Lote MQ — World Eaters (sin aproximaciones)
- Skulls For The Skull Throne! (`game.blessingsRoll`, una tirada extra con una sola Bendición activa hasta fin de ronda), Brazen Idol (override de Idol por unidad: `idolOf`/`nearI`/`game.idolOverride`, limpio en cada fase de Mando), Fury Unleashed (desembarcar + surge D6+2" + exclusión mutua con Unrelenting Advance en la misma fase, `def.mutex`), Summoned By Slaughter (ventana `model.destroyed` con `ctx.last`; colocación a ≤9" del modelo destruido y >6" de enemigos, `setup.summon`).
- Khorne Daemonkin: API `game.khorne` (active/gain/spend) para Daemonic Fury, A Worthy Skull (D3 BTP + gasto), Blessing Of Burning Blood (5+/4+ con Boon of Blood), Daemontide (MOUNTED 1 / BEAST D3 / INFANTRY D6, sin CHARACTER).
- Test: lote_worldeaters. Suite completa 0 fallos. World Eaters: 0 sin parsear.
- Pendientes globales: (i) Faction Pack SM 30-09/14-10 sin localizar; (ii) textos literales de destacamentos solo-Codex; (iii) Taloned Pincer y Martial Philosopher literales; (iv) puntos Titanicus (Munitorum Field Manual).

## Lote MR — Tyranids (sin aproximaciones)
- Nuevas mecánicas: `aura.rrCharge` (Swarming Assault, funciones dinámicas `game.rrChargeFns`), flag `blastFewer` (Preservation Imperative: BLAST con <5 modelos), crítico 5+ HARVESTER (Secure Biomass), ventana `surge.before` + relanzar D6/objetivo (Synaptic Goading), `synapse.channel` (Synapse Range ampliado vía `game.synapseExt`), Override Instincts (elegibilidad tras Fall Back con duración de turno), Seeded Broods (roundPlus1), Unseen Lurkers (`def.rangeLimit` con `loneDist` + reselección de objetivos en `resolveEntries`), Invisible Hunter (pool >3" de enemigos, hasta 2 VANGUARD INVADER o 1 TYRANIDS INFANTRY), Savage Roar / Surprise Assault / Irresistible Will (`sel.own`, `sel.aura`, `onlyVsSrc`, `needBsFailed`, ventana `fight.ownTargetsSelected`), Predatory Imperative (`game.hyperAdapt`, excluye la de la ronda 1) e Imperative Dominance (override por unidad `game.synImp`), Overrun (Normal 6" en lugar de Consolidar con Synapse Range y sin Engagement Range), Untrammelled Ferocity (`mtm.tallRisk`: terreno >4" con D6 al terminar).
- Multi-objetivo: «…, or up to two [X]» solo permite 2.º objetivo si el primero es X.
- Test: lote_tyranids. Suite completa 0 fallos. Tyranids: 0 sin parsear (Tunnel Network tiene código dedicado).
- Pendientes globales: (i) Faction Pack SM 30-09/14-10 sin localizar; (ii) textos literales de destacamentos solo-Codex; (iii) Taloned Pincer y Martial Philosopher literales; (iv) puntos Titanicus (Munitorum Field Manual).

## Lote MS — Astra Militarum (sin aproximaciones)
- Efectos de ataque: Courageous Diversion (FNP 6+ y −1 impactar si es el objetivo elegible más cercano; `condOk.closest` ahora solo cuenta objetivos realmente elegibles vía `targetError`), Firing Hot (armas Hot-shot citadas, ≤12"), Fields Of Fire (par REGIMENT+SQUADRON, `pair.apply`), Combined Fire (nueva ventana `shooting.ownAfterShot`, sin Cover y +2 S para ARMOURED SKIRMISHER), Final Hour (HAZARDOUS salvo ONE SHOT + ignorar modificadores de BS/impacto), Engine Of Wrath (+6 A, +2 AP, solo puede atacar a la unidad elegida: `u.flags.fightOnly`).
- Cobertura: Sump-Smog Screen y Stalwart Protector vía `game.coverBlockers` («no totalmente visible por culpa de» los modelos de la unidad, `T.fortBlocked`).
- Minefield (`chargeMoveEnded`, D6 por modelo, 5+ = 1 MW, máx. 6), Imposing Arrival (colocación ≤8" del borde y >6" de enemigos, desde ronda 2), No Retreat! (objetivo controlado al alcance + `obj.secure`), Order The Advance (varias unidades, repetir Advance).
- Órdenes (`game.orderApi`): Flexible Command (REGIMENT/SQUADRON por Oficial), Over The Top (Move! Move! Move! a cualquier número de INFANTRY REGIMENT), Coordinated Action (enlace de Órdenes bidireccional hasta fin de fase, copia las ya activas), Vox-Relay (Oficial embarcado emite Órdenes midiendo desde su TRANSPORT y a TRANSPORT AM sin importar la distancia).
- Objetivo múltiple «Any number of [X]».
- Nota de ventana: Imposing Arrival se ofrece al inicio/fin de la fase de Movimiento (el motor no separa el paso de Reinforcements; el efecto no depende del momento exacto dentro de la fase).
- Test: lote_am. Suite completa 0 fallos. Astra Militarum: 0 sin parsear (Close-Range Detection tiene código dedicado).
- Pendientes globales: (i) Faction Pack SM 30-09/14-10 sin localizar; (ii) textos literales de destacamentos solo-Codex; (iii) Taloned Pincer y Martial Philosopher literales; (iv) puntos Titanicus (Munitorum Field Manual).

## Lote MT — Leagues of Votann (16 estratagemas sin parsear → 0)
Cogitated Need (move.toObjective con comprobación por modelo), Adaptable Avarice (YP variable + Hostile Acquisition si ≤6 YP), Exposed Flaws, Ranger Tactics, Vengeance Flare (selección KAPRICUS/SAGITAUR/HEKATON y disparo solo contra el atacante), Dispersed Formation, Fury Of The Hearth (ambas versiones), Secure Positions (desembarco a 6" y sin carga), Unstoppable Force, Materialisation Matrices (ambas), Illuminated Priority, Tectonic Fracture, Reactive Reprisal, Preventative Purge, Outflanking Armour. «Normal move» sin distancia = característica M. Suite 0 fallos.

## Lote MU — Genestealer Cults (19 → 0 sin parsear; 7 con código dedicado Cult Ambush, 12 nuevas)
Loyal To The End (modelo KILLER permanece; 1 = herida mortal al atacante), The Path Of Anguish (surge D6), Suppress And Overwhelm (sin Fire Overwatch + repetición de carga tras elegir objetivo), Acceptable Losses (disparo a enemigo enganchado, D6 por unidad GSC: 5+ D3+1 MW), Saintly Paroxysm (2D3 si ABOMINANT/PATRIARCH), Bio-Horror Revelation (test Ld −1 al elegir disparar; fallo −1 impactar), Hyper-Metabolic Vigour, Vengeance For The Martyr! (ventana model.destroyed; repetición total si MAGUS/PRIMUS/ICONWARD), Symbiotic Destruction y Coordinated Trap (par de unidades + objetivo compartido, bloqueo de objetivo, wound rr1 / +1), Psi Surge (Catalyst +3" y enfriamiento hasta el final de tu siguiente Mando), Tireless Fervour (parte opcional al declarar la carga). Suite 0 fallos. Solo commit local (sin push por orden del usuario).

## Lote MV — Adepta Sororitas (15 → 0 sin parsear)
Light Of The Emperor (blessed = ignorar mods a características, WS/BS y tiradas salvo salvaciones; aura dinámica a 3" con JUMP PACK), Shield Of Faith (nueva ventana unit.mortalSuffered tras sufrir heridas mortales; FNP 5+ dinámico a 3"), Blinding Radiance (−1 impactar dinámico a 3"), Path Of The Righteous, Bastion Of Faith (segunda unidad si Righteous), Righteous Blows (test de battle-shock a una unidad con modelos destruidos), Inspirational Battle Canticles, Harmonised Exorcism, Divine Intervention (descartar 1-3 dados de milagro; vuelve con D3+descartados heridas; restricciones Saint Celestine y una vez por personaje), Suffering And Sacrifice, Praise The Fallen, Passion Of The Penitent, Lash Of Guilt, Boundless Zeal, Devout Fanaticism. Suite 0 fallos. Commit local, sin push.
Nota: Divine Intervention devuelve el modelo a su propia unidad; la separación explícita de una unidad adjunta depende del mecanismo de revive existente.

## Lote MW — T’au Empire (14 → 4 pendientes; 10 implementadas)
Implementadas: The Torchstar Gambit (sin carga solo si movió), A Trap Well Laid (tras resolver ataques, elige unidad impactada; AP+1 de KROOT salvo battle-shock), Emp Grenades (nueva ventana al elegir el rival un VEHICLE para disparar/combatir; WS/BS −1), Focused Fire (par de unidades T’au + enemigo común, AP+1, no en rondas 4-5: nuevo maxRound), Tanglebomb Bolas (mitad de Move y de Advance/Charge hasta tu siguiente Shooting; nuevo flag moveHalf), Coordinate To Engage (BS+1 contra la unidad Spotted por esa Observer; IGNORES COVER con MARKERLIGHT), Firing Line (disparo contra el enemigo que destruyó la unidad; hace falta 5+ sin modificar), The Arro’Kon Protocol (SUSTAINED HITS 2 con 11+ modelos), Photon Grenades (nueva ventana charge.targetsSelected; −2 a la carga se recalcula), Boarding Blades (AP extra en Critical Wound).
PENDIENTES (sin aproximar, falta mecánica/regla): Brute Force y Responsive Volley (requieren la mecánica de Hatchway/abrir escotillas, ausente del motor y del texto de reglas disponible), Combat Embarkation (re-selección de objetivos de carga por el rival), Sweeping Ambush (consolidación a Engagement Range de una unidad no visible al inicio: falta el texto de la regla de visibilidad de Consolidation). Suite 0 fallos. Commit local, sin push.

## Lote MX — Aeldari (12 de 12 sin parsear) + 2 T'au pendientes
- Eldritch Suppression (selección de unidad impactada + battle-shock −1 si un modelo fue destruido por esos ataques; nuevo registro `flags.killedUnits`), Khaine's Vengeance (ventana `movement.fallBackSelected`; Desperate Escape forzado, −1 si Battle-shocked), Preternatural Precision y To Their Final Breath (fichas **Aspect Shrine**: nuevo pool por unidad = ⌊tamaño/5⌋ — el roster no guarda opciones de wargear, se asume el máximo permitido; la ficha «Aspect Shrine Token» cambia una tirada de impactar/herir a 6 sin modificar, una vez por batalla y ficha), Warrior Focus, Seer's Eye (AP/Daño, solo contra la unidad elegida visible para el PSYKER), Soul Bridge (+ **Psychic Guidance de unidad** y **Spirit Guides (aura)** implementados: no existían), Withdraw And Reinforce y Cost Of Victory (devolver modelos a una unidad en Reservas), Daring Riders (`ingressAway6If8`), Lethal Ruse (6D6 a la unidad enganchada al inicio de la fase; nuevo `tf.engagedAtMoveStart`), Venomous Wrath (movimiento Normal 6" tras disparar si no está enganchada).
- T'au: **Sweeping Ambush** (6" y la cláusula de visibilidad: las reglas de Consolidation 12.08 no exigen visibilidad para terminar enganchado, el motor tampoco; sin cambio adicional) y **Combat Embarkation** (embarque + el rival re-selecciona objetivos de carga: nuevo `flags.reselectTargets` en resolveCharge).
- **Corrección de un fallo latente**: en `strat_catalog.targetsBase` la constante `pool` se usaba antes de declararse (TDZ) en SWARMING ASSAULT, INVISIBLE HUNTER, IRRESISTIBLE WILL, IMPERATIVE DOMINANCE, PREDATORY IMPERATIVE, FOCUSED FIRE, TORCHSTAR GAMBIT, SYMBIOTIC DESTRUCTION, COORDINATED TRAP y EMP GRENADES; ahora se declara al inicio. Barrido de todos los pools del catálogo: 0 errores.
- Pendientes T'au: Brute Force y Responsive Volley dependen de **Hatchways** (terreno de Boarding Actions: el motor no tiene Hatchways ni misiones de Boarding Actions; las reglas están en Wahapedia «Boarding Action Rules», pero implementarlas exige todo el modo).
- Tests: lote_aeldari.test.js (parseo, ventanas, pools) y lote_aeldari_mech.test.js (pool de fichas, Psychic Guidance con Soul Bridge). Suite: 0 fallos.

## Lote MY — Necrons (11 nuevas; Reanimation Crypts y Hyperphasic Recall ya tenían código dedicado)
- Molecular Erosion (unidad unravelling visible, battle-shock −1, D3+1 heridas mortales si falla), Protocol Of The Hungry Void (AP+1 con líder NECRONS CHARACTER, **no acumulable**: nuevo `noCum` en `modifyAttack`, solo cuenta la mayor mejora de AP), Protocol Of The Sudden Storm (re-roll de Advance con líder NECRONS CHARACTER), Untapped Power (segunda habilidad en Technosorcerous Augmentations), Synergistic Empowerment (modelo NECRONS gana CRYPTEK y ASSAULT hasta fin de fase), Sentinels Of Eternity, Blood-Fuelled Cruelty (nuevo `towardSel`: validación por modelo «lo más cerca posible de esa unidad enemiga»; antes se ignoraba en todas las estratagemas que lo usan), Curse Of The Cryptek (+1 impactar/herir CANOPTEK contra la unidad atacante; `killedAt` en modelos destruidos), Cynosure Of Eradication (pool = unidades wholly within Power Matrix), Solar Pulse (IGNORES COVER contra unidades en alcance del objetivo elegido), Protocol Of The Eternal Revenant (ventana `model.destroyed`; vuelve al final de la fase con la mitad de sus heridas, una vez por modelo y batalla).
- Limitación: Eternal Revenant usa el mecanismo `endPhaseGains.revive` existente (igual que Divine Intervention): la separación explícita «no forma parte de una unidad agregada / starting strength 1» no está verificada.
- Tests: lote_necrons.test.js (parseo, ventanas, pools, AP no acumulable). Suite: 0 fallos.

## Lote MZ — Orks (12 estratagemas)
Where D'Ya Fink You're Going? (3 tiradas de peligro extra por BEAST SNAGGA, −1 si battle-shock), Keep It Runnin' (embark 6"), Drive-By Bustin' (FIRING DECK +1 impactar), Crazed Rampage (bonus +3 con DEFF DREAD), Flyin' Headbutt (sin Deadly Demise, MW desde modelos destruidos), Hulking Brutes (mejora +1CP con popup), Goaded Into Action (repetir D6 si riled up), Close-Range Dakka (RAPID FIRE +1), Grot Shields (absorbe impacto + 1 MW), Infested War Zone (clon en reservas), Mob Mentality (battle-shock automático, ventana inicio del paso), Delicious Eating Squigs (cura 3). Nuevo: soporte genérico «+1CP Or:», ventana command.battleshockStep. Test: test/lote_orks.test.js. Suite: 0 fallos.

## Lote NA — Chaos Space Marines (11 estratagemas)
Mortal Thralls (sustitución de tirada para herir por MW de la unidad DAMNED; comprueba visibilidad y objetivo elegible vía targetError), Delayed Mutations (elige augmentation de la lista compartida E.AUGMENTATIONS; duplicadas sin efecto), Touch Of The Arkifane (ambas habilidades del Dark Pact, todas las armas), Specimens For The Spider (gancho afterFight: test de battle-shock a 1 unidad o a todas si muere el WARLORD), Brutal Attrition (cuenta ataques cuerpo a cuerpo asignados; D6 máx. 6 por atacante tras luchar), Hardened Killers (elección BS/RF/Sv), Diabolic Regeneration, Warp-Twisted Terrors (ventana «ends a move»), Detonator (Deadly Demise automático), Pick Them Off, Scrambled Coordinates. Test: test/lote_csm.test.js. Suite: 0 fallos.

## Lote NB — Adeptus Mechanicus (10 estratagemas)
Threat Cogitation Targeters (re-roll de Daño según el modelo al que se asigna el ataque), Verse Of Vengeance (linger por modelo CULT MECHANICUS), Pre-Calibrated Purge Solution (segunda unidad SKITARII opcional si la primera es BATTLELINE; zona de despliegue rival), Defect Scrutiny (selección ≤12" de unidad RECON AUGURY; IGNORES COVER solo contra la unidad elegida), Unshackled Wrath (opción triple SUSTAINED+LETHAL+HAZARDOUS), Neural Overload (Override compartida E.OVERRIDES; sin duplicados), Precision Onslaught (ventana propia charge.ownDeclared, MW al terminar la carga), Guided Retreat (re-roll de peligro si HALO OVERRIDE; elegible para disparar/cargar), Infoslave Skull (Acquisition objective adicional vía acquisition.all()), Auto-Divinatory Targeting (BS 3+, IGNORES COVER y límite de objetivos al alcance del marcador), Extinction Order. Test: test/lote_admech.test.js. Suite: 0 fallos.

## Lote NC — Drukhari (11 estratagemas)
Dance Macabre (6" si va perdiendo la apuesta), Postmortality (restricción ya aplicada en el código existente), Poisoner's Art (veneno hasta el fin de la batalla, D6 en cada fase de Mando), Enemies Without Number (nuevo Contrato vía st.adopt de Murderous Agenda; ventana command.contractCompleted), Preternatural Agility (ignorar modificadores negativos + mover a través de modelos hasta fin de turno), Eager For The Kill (+6" a Move al avanzar, no acumulable con Matchless Swiftness), Wraithlike Retreat (Normal/Fall Back terminando a ≤3"/5" de un DRUKHARI TRANSPORT y embarcando), Double-Cross (sin tirada de salvación; MW = Daño a la unidad DRUKHARI), Vicious Blades (D6 por modelo embarcado, +1 WRACKS, máx. 6 MW), Taken Alive (si cae la unidad Contract: battle-shock a todo el ejército rival, máx. 3 Pain tokens), Malicious Frenzy. Nuevas ventanas: fight.ownAfterFought, command.contractCompleted. Test: test/lote_drukhari.test.js. Suite: 0 fallos.

## Lote ND — Imperial Knights (10 estratagemas)
Point Blank Barrage (BLAST contra unidad enganchada, sin penalización a impactar, MW por 1 sin modificar), Exemplar's Wisdom (AP+1 de ARMIGER contra el objetivo), Helm Conditioning (Bondsman a 18"), Fortress Of Intimidation (battle-shock −1 al cargar), Moment Of Glory (consolidación +3"), Neural Lash, Foebreaker Firestorm (sin BLAST), Hero's Tread (Level of Control 5 hasta que el rival supere), Drive Them Out! (crítico a 5+ contra unidad en línea defensiva), Squires Of The Hunt (ARMIGER a Reservas). Test: test/lote_knights.test.js. Suite: fails=0.

## Lote NE — Grey Knights (10 estratagemas)
Shadow Of Anarch (movimiento normal 6" o Reservas si tiene Deep Strike, a elegir), Expeditious Exit, Hallowed Beacon (ingress wholly dentro de Hallowed Ground y >6"), Spiritsear (selección entre unidades battle-shocked impactadas), Fires Of Covenant (D6 +2 en Hallowed Ground al aparecer/mover enemigo a ≤6"), Aura Of Vengeance ([HAZARDOUS] en ataques cuerpo a cuerpo), Circle Of Sanctuary (12" del modelo CHARACTER), Aegis Eternal (invulnerable 4+ por modelo wholly en Hallowed Ground), Repelling Sphere (−1/−2 a la carga), Hexwrought Reprisal. Infraestructura nueva: registro de heridas mortales sufridas con unidad origen (`flags.mwLog`, origen = ctx.mwSrc / atacante / unidad activa `game._actor`), `areaWhollyM` por modelo. Limitación: heridas mortales de habilidades sin unidad activa no tienen origen enemigo identificable (cuentan en el total de dados pero no como fuente). Test: test/lote_gk.test.js. Suite: fails=0.

## Lote NF — Thousand Sons (9 estratagemas)
Egotistical Power (API `players[p].kindred` del Grand Coven: sustituye la habilidad de Kindred Sorcery de la unidad sin marcarla como usada), Through The Veil (Deep Strike para Rubric Marines; Scarab Occult Terminators dentro de Flow of Magic y a >6"), Arcane Focus (ventana `shooting.ritualTest` en Cabal of Sorcerers, repite todos los D6 incluido Channel the Warp), Gift Of Change (Tzeentch Chaos Spawn de 1 modelo al final de la fase, lo más cerca posible, fuera de Engagement Range), Destined By Fate (ventana `save.failed`; Daño 0), Malevolent Animus (ignorar modificadores como "blessed"), Psychic Dominion ([HAZARDOUS] en armas Psychic contra la unidad + FNP 4+ psíquico), Infernal Fusillade (armas inferno: [PSYCHIC] y S5), Revenge Of The Rubricae (disparo tras el atacante, solo contra la unidad que destruyó al PSYKER). Test: test/lote_ts.test.js. Suite: fails=0.
Limitación: Gift Of Change coloca al Spawn automáticamente en el hueco válido más cercano (no pregunta al jugador entre posiciones equidistantes).

## Lote NG — Chaos Knights (8 estratagemas)
Con código dedicado previo (verificadas, no reimplementadas): A Long Leash, Hungry For Combat, Coursing Thralls. Nuevas: Profane Symbiosis (API `players[p].malefic.surge`, refactor de Malefic Surge: test de Liderazgo, D3 MW si falla, Empowered), Merciless Fusillade (titánico + hasta 2 WAR DOG sin seleccionar; enemigo elegible para todas; `onlyEnemy` ahora también restringe el disparo; SUSTAINED HITS 1), Claimed For The Dark Gods (`locBoost` LoC 5, mismo mecanismo que Hero's Tread), Animalistic Rage (ventana `model.destroyed` antes de Deadly Demise; disparar o luchar contra el destructor; consolidación opcional), Flush The Quarry (mover a través de modelos y terreno, Desperate Escape automático). Corrección colateral: Hungry For Combat ahora también restringe objetivos de disparo. Test: test/lote_ck.test.js. Suite: fails=0.

## Lote NH — Emperor's Children (6 estratagemas)
Unbound Arrogance (nueva ventana `unit.ownKill`; API `players[p].pledgeApi` de Coterie of the Conceited), Dark Apparitions (Reservas + bandera `ingressDark` válida solo en tu siguiente fase de movimiento: >6" horizontales y totalmente a ≤8" de unidad EMPEROR'S CHILDREN), Outflanking Strike (hasta dos DEDICATED TRANSPORT totalmente a ≤9" de un borde), Sustained By Agony (curar 3 heridas a un modelo o devolver D3+3 Daemonettes), Devoted Duellists (varias unidades CHARACTER, SUSTAINED HITS 1 en melee contra el enemigo elegido), Sycophantic Surge (elegibilidad de carga tras Advance/Fall Back condicionada a objetivos en ER de EMPEROR'S CHILDREN). Test: test/lote_ec.test.js. Suite: fails=0.

## Lote NI — Chaos Daemons (4)
- Flickering Reality, Spiteful Demise (Shadow Legion), Realm Of Chaos, Binding Shadow: parseo exacto y ventanas propias.
- Spiteful Demise de Daemons se ofrece en `model.destroyed` (antes de retirar el último modelo y del Deadly Demise); el de Chaos Knights conserva `unit.destroyed`.
- Suite: fails=0.

## Lote NJ — Imperial Agents (3) y Death Guard (2)
- Masters of the Void y Selfless Bodyguard: ya tenían código; se ajustaron las reglas al texto literal (11e). Selfless: el jugador elige el grupo Bodyguard.
- Displacer Field: invulnerable 4+ y movimiento Normal de 6" con FLY tras resolver el atacante sus disparos (nuevo `postShootMove`, solo si no está enganchada; opcional vía popup).
- Grip Of The Walking Pox: D6 por modelo destruido tras el combate (6 = 1 herida mortal al atacante); si la unidad sobrevive, los modelos enemigos muertos por esas heridas cuentan para Curse Of The Walking Pox (se resuelve el retorno de modelo en el momento).
- Putrid Detonation: ventana `model.destroyed` (antes de la tirada de Deadly Demise), heridas automáticas y unidades enemigas que las sufren quedan Afflicted hasta el inicio de tu próximo turno.
- Suite: fails=0.
- Aggressive Disembarkation (Space Marines, Gauntlet Task Force): nueva ventana `disembark.selected` al elegir la unidad embarcada para mover; op `disembark.near` (colocación "within" en vez de "wholly within" la distancia de despliegue). Emperor's Domain: frase aclaratoria sin efecto parseada.
- Pendientes sin código: T'au Brute Force y Responsive Volley (requieren Hatchway/Boarding Actions, mecánica inexistente).

## Lote NL — Boarding Actions (Hatchways) — T'au Brute Force, Responsive Volley, Sweeping Ambush
- Texto literal: Wahapedia 11e «Boarding Action Rules» (Hatchways, Operating Hatchways, Opposite Sides, Engagement Range 2" a través de Hatchway abierto, Visibilidad, Pile-in y Consolidation).
- Nuevo módulo `boarding.js` (scenario.boarding, walls, hatchways): Walls y Hatchways cerrados bloquean visibilidad y movimiento; no se termina un movimiento en medio de un Hatchway abierto; Operate Hatchway al final de Move Units (1", sin enganchar, tirada enfrentada +Resistencia del rival al otro lado a 1", no se cierra con modelos de la misma unidad a ambos lados); ventana `hatchway.opened`.
- Pile-in/Consolidation en Boarding: no terminar en Engagement Range de una unidad no visible al empezar; la Consolidation hacia objetivo no es posible si no puede engancharse. Sweeping Ambush exime a la unidad enemiga más cercana no visible.
- Brute Force (heridas mortales D6 2-4=1, 5+=2 a unidades a 3" visibles y totalmente al otro lado) y Responsive Volley (crítico 5+ contra unidades totalmente al otro lado) exactos.
- Combat Embarkation ya estaba implementado (re-selección de objetivos de carga) — verificado.
- Suite: fails=0.

## Lote NM — Puntos Titanicus + fuentes de detachments Codex-only
- Titanicus (MFM v1.6, mfm.warhammer-community.com «Titan Legions» y «Chaos Titan Legions»): Reaver 2200, Warbringer Nemesis 2600, Warhound 1100, Warlord 3500 (+ variantes Traitoris) instalados en units_db.json y units_db_11e.json.
- Taloned Pincer y Martial Philosopher: texto literal (Wahapedia 11e, versión 1.1, ya con 8" por errata):
  · TALONED PINCER (1CP, Talons Of The Emperor – Battle Tactic): WHEN Your opponent’s Movement phase, just after an enemy unit ends a Normal, Advance or Fall Back move. TARGET Up to two ADEPTUS CUSTODES units from your army that are within 8" of that enemy unit. EFFECT Your units can make a Normal move of up to 6". RESTRICTIONS You cannot select units that are within Engagement Range of one or more enemy units. You can only select two units if one (and only one) of them is an ANATHEMA PSYKANA unit and both are within 6" of each other.
  · MARTIAL PHILOSOPHER (30 pts, Auric Champions): ADEPTUS CUSTODES model only. The bearer’s unit is eligible to shoot and/or declare a charge in a turn in which it Fell Back. Once per battle, in your opponent's Movement phase, when an enemy unit ends a Normal, Advance or Fall Back move within 8" of the bearer, if the bearer’s unit is not within Engagement Range of one or more enemy units, it can make a Normal move of up to 6".
- Textos de reglas de destacamento Codex-only (New Recruit/BSData, tercera fuente): docs/sources/detachments_sm_newrecruit.md (Saga of the Hunter, Company of Hunters, 1st Company TF, Unforgiven TF, Liberator Assault Group, Firestorm Assault Force, Saga of the Beastslayer, Gauntlet TF). Faltan por localizar: resto de los 27 de Lote HE.
- Faction Pack Space Marines 30-09/14-10 (PDF): no indexado por los buscadores; el índice de assets.warhammer-community.com solo devuelve los de otras facciones (CSM, AdMech, AM, WE, Votann…).

## Lote NN — fuentes de detachments Codex-only (cont.)
Añadidos a docs/sources/detachments_sm_newrecruit.md: Godhammer Assault Force (regla literal) y Saga of the Bold (parcial) + listas de enhancements por detachment. Pendiente: textos literales de enhancements y reglas de Vindication TF, Reclamation, Lion's Blade, Orbital Assault, Hammer of Avernii, Armoured Speartip, Kroot Raiding Party, Starfire Cadre (la búsqueda solo devuelve listados; hay que pedir página por página).

## Lote NO
Añadidas a docs/sources/detachments_sm_newrecruit.md las reglas de Armoured Speartip, Encarmine Speartip, Inner Circle TF, Assault Brethren, Forgefather's Seekers, Fulguris TF, Librarius Conclave y Medusa's Wrath. Sin implementar aún en el motor; pendientes Reclamation 11e, Orbital Assault 11e, Hammer of Avernii, Lion's Blade, Vindication, Kroot Raiding Party y Starfire Cadre.

## Lote NP — Godhammer Assault Force (Shock and Awe)
Instalada la regla (COMBINE en detrules.js): +1 al Hit en melé para ADEPTUS ASTARTES que desembarcaron este turno; al declarar carga tras desembarcar, un objetivo elegido hace test de battle-shock. Fuente: New Recruit 11e (tercera, sin contrastar). Faltan los 4 enhancements (solo nombres) y sus estratagemas. Test: solo estructural; falta test de comportamiento.

## Lote NQ — auditoría de cobertura de detachments Codex-only
Ya presentes (Wahapedia, antes): Assault Brethren, Encarmine Speartip, Inner Circle TF, Forgefather's Seekers, Fulguris TF, Medusa's Wrath, Saga of the Beastslayer, Hammer of Avernii. Godhammer instalado (Lote NP). Sin regla aún (hay texto o falta): Armoured Speartip, Librarius Conclave, Saga of the Hunter, Company of Hunters, 1st Company TF, Unforgiven TF, Liberator Assault Group, Firestorm Assault Force, Saga of the Bold, Reclamation Force, Orbital Assault Force, Lion's Blade TF, Vindication TF, Kroot Raiding Party, Starfire Cadre.

## Lote NR — Liberator Assault Group (The Red Thirst) + test de comportamiento de Godhammer
The Red Thirst: unidad ADEPTUS ASTARTES seleccionada para luchar tras cargar → +2 Fuerza y +1 Ataques en melé hasta el final de la fase (anunciado). test/godhammer.test.js ahora ejecuta ambas reglas (Godhammer: efecto +1 Hit y test de battle-shock solo si desembarcó; Red Thirst solo si cargó). Fuente: New Recruit 11e (sin contrastar). Faltan enhancements.

## Lote NS — Company of Hunters (Masters of Manoeuvre)
Instalada (COMBINE): ASTARTES con ASSAULT a distancia y elegibilidad de disparo tras fall back; MOUNTED además puede declarar carga tras advance/fall back; OUTRIDER SQUAD gana BATTLELINE. Test de comportamiento en test/godhammer.test.js (rama no MOUNTED); falta cubrir la rama MOUNTED con una unidad real. Fuente New Recruit 11e (sin contrastar). Faltan enhancements.

## Lote NT — Unforgiven Task Force (Grim Resolve)
Nuevo flag u.flags.bsOC en unit.js (ocOf): una unidad en battle-shock con bsOC tiene OC = bsOC + bonos positivos en lugar de 0. Unforgiven: ASTARTES con bsOC 1 al empezar la batalla; en cada Command phase propia se elige una unidad ADEPTUS ASTARTES con +1 OC hasta la siguiente Command phase (anunciado). Test de comportamiento en test/godhammer.test.js. Fuente New Recruit 11e (sin contrastar). Faltan enhancements (Pennant of Remembrance, Shroud of Heroes). La rama MOUNTED de Company of Hunters sigue sin test.

## Lote NU — 1st Company Task Force (Extremis-level Threat)
Una vez por batalla, tras fijarse el objetivo de Oath of Moment en la Command phase (nuevo evento oathTargetChosen en armyrules.js), el jugador decide con popup si la usa; hasta su siguiente Command phase las unidades ADEPTUS ASTARTES repiten también la tirada de herir contra ese objetivo. El test cazó un fallo (el closure no comprobaba el uso único) y está corregido. Fuente New Recruit 11e (sin contrastar). Faltan enhancements (Fear Made Manifest, Iron Resolve, Rites of War, The Imperium's Sword). Limitación: se aplica a ASTARTES en general, no solo a unidades con la habilidad Oath of Moment.

## Lote NV — Saga of the Hunter
Pack's Quarry: +1 Hit en melé a unidades SPACE WOLVES si el objetivo está en Engagement Range de otra unidad ADEPTUS ASTARTES propia o la unidad atacante tiene más modelos; +1 herir con Saga completada. Quarry tally: cuenta enemigos destruidos tras cada lucha de una unidad ADEPTUS ASTARTES (2/3/4 según Incursion/Strike Force/Onslaught), con aviso del tally y de la Saga completada. Test: tally y finalización verificados; los bonos +1 Hit/+1 herir NO tienen test (falta una unidad SPACE WOLVES y atacar). Fuente New Recruit 11e (sin contrastar). Sin enhancements aún (Fenrisian Grit, Feral Rage, Swift Hunter, Wolf Master).

## Lote NW — Firestorm Assault Force (Close-range Eradication)
Regla confirmada en dos fuentes (New Recruit 11e y Wahapedia): armas a distancia de ADEPTUS ASTARTES con [ASSAULT] y +1 Fuerza contra unidades a 12". Instalada (COMBINE). Test comprueba los efectos (ASSAULT y +1 S con within 12). Wahapedia (página 10ed) lista también los textos de enhancements/estratagemas de estos destacamentos: usar como fuente para el siguiente paso, contrastando con 11e. Faltan enhancements.

## Lote NX — Armoured Speartip (Rapid Deployment + Heavy Transport)
Texto literal completo de Wahapedia (10ed) coincide con New Recruit 11e. HEAVY TRANSPORT: unidades ADEPTUS ASTARTES TRANSPORT sin FLY con Wounds 14+ ganan la keyword. Al desembarcar de un transporte propio (sin FLY) que hizo movimiento Normal/Advance esta fase (las llegadas de reservas tienen movedKind ingress y quedan excluidas), la unidad puede hacer un movimiento Normal de hasta D6" (D3+3" si Heavy), con popup. runPostMove admite ahora noFly (movimiento Normal sin FLY ni paso por enemigos). Test cubre keyword, exclusión de reservas, D6 y D3+3. Enhancements Liberator (15 pts) y Tip of the Spear (40 pts) con texto literal guardado en detachments_raw.json (enh_raw), aún sin instalar. Armoured Commander y Shock Deployment: sin texto.

## Lote NY — Librarius Conclave (Psychic Disciplines)
Al inicio de cada ronda el jugador elige una de 5 disciplinas (popup; la IA usa su autoaprendizaje por la ruta ask) y sus efectos se aplican hasta el final de la ronda a todas las unidades ADEPTUS ASTARTES PSYKER: Biomancy +2 M; Divination repetir 1 al Hit y al Wound; Pyromancy +1 AP a distancia contra enemigos a 12"; Telekinesis -1 Fuerza a ataques a distancia contra la unidad (def.mod ahora admite stat s); Telepathy ignorar modificadores de WS/BS/Hit. Test: aplicación, anuncio y sustitución al cambiar de ronda. No hay test numérico de cada efecto en un ataque. Enhancements (Prescience, Celerity, Obfuscation, Fusillade, Temporal Corridor) con texto en detachments_raw.json (enh_raw, el último truncado), sin instalar.

## Lote NZ — Reclamation Force (Oath of Reclamation)
Texto literal de Wahapedia (versión 10ed; el 11e no está accesible). Melé de ADEPTUS ASTARTES contra unidad en rango de objetivo: AP +1. Ataques contra unidad propia en rango de un objetivo que controlabas al inicio de la fase y con S>T (o TITUS): -1 a herir. Nuevo: instantánea de controladores de objetivos en cada startOfPhase (tras updateObjectives) y def.mod admite fn libre en effects.js. La restricción de ULTRAMARINES (composición) no se valida aquí. Test cubre -1/AP y que un objetivo no controlado al inicio de fase no cuenta. Enhancements (Seals of Reconquest, Avenging Avatar, Liberatum, Scroll of Proclamation) sin instalar; Avenging Avatar truncado.

## Lote OA — Orbital Assault Force (Rapid-drop Deployment)
Texto literal de Wahapedia (10ed) = New Recruit 10e; 11e sin contrastar. Al declarar formaciones el jugador elige 2/3/4 (Incursion/Strike Force/Onslaught) unidades ADEPTUS ASTARTES no TITANIC con Deep Strike (popup, repetible/cancelable); atacantes ASTARTES puestos en el campo este turno repiten herida de 1 y, si desembarcaron de DROP POD, también Hit de 1. Test cubre concesión de Deep Strike y condiciones. Enhancements Laurels of Thunder, Veteran of the Vanguard, Orbital Uplink Reliquary, Dedicated Gunship: sin instalar (último truncado/ sin texto).

## Lote OB — Vindication Task Force y Lion's Blade Task Force (local, sin push)
- Vindication TF (Purge and Sanctify): ANCIENT en rango de objetivo y S>T → −1 a herir; CRUSADER SQUAD usa el flag `surgeObjective` (Righteous Zeal termina lo más cerca del objetivo más cercano). Enhancements: Imperialis of the Eternal Crusade (−2 carga, no acumulativo, `chargeAura`), Consecrating Aura (5+ invulnerable). Orb of the Emperor's Aegis sin texto completo. Texto: Wahapedia 10ed = New Recruit 10e; 11e no contrastado.
- Lion's Blade TF (In The Lion's Claws): RAVENWING fuerza Desperate Escape (flags de No Escape, −1 si battle-shocked); DEATHWING +2 a la carga si algún objetivo está enganchado con RAVENWING (nuevo hook `u.flags.chargeTgtMod` en phase_fight.js). Limitación: el alcance de carga se calcula antes de aplicar el +2. Enhancements: Calibanite Armaments, Lord of the Hunt, Stalwart Champion; Fulgus Magna sin texto completo.
- Ya existían: Hammer of Avernii y Emperor's Shield (Faction Pack). Siguen sin regla: Companions of Vehemence, Headhunter TF, Anvil Siege Force, Vanguard Spearhead, The Lost Brethren, The Angelic Host (revisar existencia/texto).
- Tests: godhammer.test.js (+Vindication, +Lion's Blade), lote_vind_lion_enh.test.js. Suite fails=0.

## Lote OC — Companions of Vehemence, Headhunter TF, Anvil Siege Force, Vanguard Spearhead, The Lost Brethren, The Angelic Host (local, sin push)
Texto: Wahapedia 10ed = New Recruit 10e (11e/Faction Pack sin contrastar). Solo regla de detachment y enhancements indicados; los estratagemas de estos destacamentos no están instalados.
- Companions of Vehemence (Righteous Fervour): repetir Advance y Charge (flags `advReroll`, `rrCharge`) a ADEPTUS ASTARTES. Enhancements: Incendiary Animus, Oathbound Exemplar (+1 Advance; la parte de Actions no aplica), Merciless Denunciation, Zealous Vanguard (Scouts 6").
- Headhunter TF (Target Sighted): TANK ACE (ASTARTES VEHICLE sin FORTIFICATION/DROP POD/WALKER/FLY), Advance sin tirada +6", repetir daño disparando si no avanzó. `muster.validateRoster` acepta `ctx.detachment` y permite hasta 3 TANK ACE con mejora/WARLORD como CHARACTER; en batalla ganan CHARACTER. Enhancements: Redoubtable Machine Spirit, Firestorm Coordinators, Astartes Tank Ace (aura ASSAULT 6"). Pendiente: Gunnery Honours (una vez por fase, repetir un Hit, un Wound y un Damage).
- Anvil Siege Force (Shield of the Imperium): HEAVY a todas las armas a distancia de ADEPTUS ASTARTES; las que ya lo tenían (`_origHeavy`) +1 a herir si la unidad permaneció inmóvil. Enhancement: Architect of War. Pendientes: Indomitable Fury, Fleet Commander, Stoic Defender.
- Vanguard Spearhead (Shadow Masters): −1 a impactar y Benefit of Cover contra ataques a distancia salvo atacante a ≤12" (nuevo `flags.coverFn` en combat.js). Sin enhancements aún.
- The Lost Brethren (A Noble Death in Combat): DEATH COMPANY repite herida 1 bajo fuerza inicial / cualquiera bajo la mitad; BATTLELINE a DEATH COMPANY MARINES (con/sin Bolt Rifles). Sin enhancements aún.
- The Angelic Host (Upon Wings of Fire): al final del turno rival, 1/2/3 JUMP PACK (Incursion/Strike Force/Onslaught) no enganchados pasan a Reservas estratégicas y llegan con Deep Strike (solo esa llegada). Sin enhancements aún.
- Tests: godhammer.test.js (+5 bloques), lote_vind_lion_enh.test.js. Suite fails=0.

## Lote OD — enhancements y tests pendientes (local, sin push)
- Instalados: The Blade Driven Deep (Vanguard Spearhead, Infiltrators) y Archangel's Shard (Angelic Host, ANTI-CHAOS 5+ y LANCE al portador).
- Tests nuevos: rama MOUNTED de Company of Hunters (cargar tras avanzar o retirarse) y bonos de Pack's Quarry (+1 impactar con más modelos o aliado ADEPTUS ASTARTES enganchado; +1 herir al completar la Saga).
- 1st Company TF «limitar a Oath of Moment»: no hace falta; el motor da Oath of Moment a todas las unidades ADEPTUS ASTARTES (armyrules.js `holders()`), igual que el efecto de Extremis-level Threat.
- Kroot Raiding Party y Starfire Cadre: no hay regla ni texto en el motor; falta localizar su texto (T'au).

## Lote OE — Kroot Raiding Party y Starfire Cadre (Boarding Actions T'au) (local, sin push)
Texto: Wahapedia 10ed (Boarding Actions, no contrastado con 11e). Solo regla de detachment:
- Kroot Raiding Party (Guerrilla Ambushers): nuevo evento `snapSelected` (combat.js); al elegir una unidad enemiga para Overwatch tira D6; con 4+ no puede apuntar a unidades KROOT este turno.
- Starfire Cadre (Markerlight Precision): T'AU EMPIRE (salvo KROOT) +1 BS y SUSTAINED HITS 1 contra objetivos visibles por una unidad MARKERLIGHT no enganchada.
- No instalados: Void Combat Discipline (regla de ejército de Boarding), reglas de muster de Boarding Patrol, enhancements (Target Optimisation Microdrones, Duty's Echo, Experienced Leader, Quill Marker) y estratagemas.

## Lote OF — enhancements Reclamation / Orbital / Armoured Speartip (local, sin push)
Instalados (Wahapedia 10ed = New Recruit 10e): Seals of Reconquest (5+ invulnerable), Liberatum (repetir Hit y Wound si el objetivo está en rango de objetivo; solo ataques del portador), Laurels of Thunder (repetir carga si la unidad se puso en el campo este turno), Veteran of the Vanguard (Scouts 6"), Shock Deployment (Sustained Hits 1 a distancia si desembarcó este turno).
Pendientes por mecánica o texto: Scroll of Proclamation (el repetir depende de objetivos elegidos después de la tirada), Avenging Avatar, Orbital Uplink Reliquary (redespliegue), Dedicated Gunship, Liberator (control persistente de objetivos), Tip of the Spear, Armoured Commander, Librarius (Prescience, Celerity, Obfuscation, Temporal Corridor, Fusillade), Gunnery Honours, Indomitable Fury, Fleet Commander, Stoic Defender, Ghostweave Cloak, Execute and Redeploy, Shadow War Veteran, Artisan of War, Visage of Death y los 4 de Lost Brethren.

## Lote OG — Indomitable Fury y Blood Shard (local, sin push)
Instalados con un helper común `reviveEnh` (primera vez que el portador es destruido, al final de la fase D6; con 2+ vuelve con todas las heridas (Indomitable Fury, Anvil Siege Force) o 3 heridas (Blood Shard, The Lost Brethren)). Texto: Wahapedia 10ed = New Recruit 10e. Nota: la colocación «lo más cerca posible, fuera de Engagement Range» usa `effects.returnSlot`, igual que Indomitable Champion.
Siguen pendientes: To Slay the Warmaster, Sanguinius' Grace, Vengeful Onslaught, Fleet Commander, Stoic Defender, Artisan of War, Visage of Death, Ghostweave Cloak, Execute and Redeploy, Shadow War Veteran, Gunnery Honours, Scroll of Proclamation, Avenging Avatar, Orbital Uplink Reliquary, Dedicated Gunship, Liberator, Tip of the Spear, Armoured Commander, Librarius y enhancements Boarding T'au.

## Lote OH — Visage of Death, Avenging Avatar, Stoic Defender, Fleet Commander (local, sin push)
- Visage of Death (Angelic Host): vía `bsExtraFns`, las unidades enemigas (no MONSTER/VEHICLE) enganchadas con la unidad del portador hacen test de battle-shock en el paso de Battle-shock del Mando rival.
- Avenging Avatar (Reclamation Force, aura): ídem para unidades enemigas por debajo de su fuerza inicial a ≤9" del portador. Añadido al JSON de enhancements.
- Stoic Defender (Anvil Siege Force): `flags.fnpDyn` da FNP 6+ a los modelos de la unidad dentro de rango de un objetivo que controlas; nuevo flag `bsOCHalf` (unit.js `ocOf`): en battle-shock el OC se reduce a la mitad (redondeo hacia arriba) en lugar de 0.
- Fleet Commander (Anvil Siege Force): una vez por batalla, marcador 1 al inicio de tu fase de Disparo y marcador 2 (≤12" del primero) en la siguiente; cada unidad cuyo modelo toca la línea tira D6, con 3+ sufre D3 heridas mortales (aliadas y enemigas). Nueva petición `placeFleetMarker` (tipo point, como Tunnel Marker); la IA elige el segundo punto maximizando enemigos − aliados bajo la línea. Limitación de UI: el flujo humano de tipo `point` usa el valor por defecto si ui.js no lo implementa (igual que Tunnel Marker).

## Lote OI — Scroll of Proclamation, Liberator, Tip of the Spear, Armoured Commander, Dedicated Gunship, Orbital Uplink Reliquary (local, sin push)
- Scroll of Proclamation: nuevo hook `flags.rrChargeTgtFn` (phase_fight.js): tras elegir objetivos de carga ofrece repetir la tirada si algún objetivo está en rango de un objetivo (una sola repetición por tirada).
- Liberator: al final de tu Mando, objetivos que controlas y a rango de la unidad del portador (o del HEAVY TRANSPORT donde viaja) quedan `secured` (el motor ya libera cuando el rival supera el Nivel de Control al final de una fase).
- Tip of the Spear: Scouts 6" al TRANSPORT en el que empieza embarcado el portador (se aplica en `startOfBattle`).
- Armoured Commander: una vez por turno, en tu Movimiento, un TRANSPORT ADEPTUS ASTARTES en Reservas cuenta la ronda como una más (`flags.roundPlus1`) hasta el final de la fase. Texto completo recuperado de Wahapedia (no estaba truncado).
- Dedicated Gunship: una vez por batalla, al final de la fase de Lucha rival, si no está enganchada, la unidad del portador pasa a Reservas estratégicas.
- Orbital Uplink Reliquary: tras el despliegue, hasta 3 unidades ADEPTUS ASTARTES se redespliegan (a Reservas o de nuevo en la zona de despliegue), mismo flujo que Precognisant.

## Lote OJ — Interfaz para elegir un punto en el tablero (local, sin push)
- app/www/ui.js: nuevos manejadores `placeFleetMarker` (Fleet Commander; el segundo marcador se ajusta a 12" del primero) y `placeTunnelMarker` (Tunnel Marker). Usan `pickPoint` (toque sobre el tablero, vista 2D forzada, botón «No mover») y devuelven `{x, y}`. Sustituye la limitación anotada en el Lote OH: el jugador humano ya elige el punto.

## Lote OK — enhancements pendientes (Wahapedia 10ed = New Recruit 10e; sin contrastar con Faction Pack 11e) + vista solo 3D
- Instalados con test (`test/lote_ok_enh.test.js`): Artisan of War (AP+1 del portador, Sv 2+), Ghostweave Cloak (Stealth y Lone Operative del portador), Gunnery Honours (una repetición de impacto, herida y daño por fase), Sanguinius' Grace (una vez por batalla, ≥3 modelos enemigos enganchados, lucha otra vez al final de la fase de Combate), Vengeful Onslaught (+1 al impacto de DEATH COMPANY hasta el final de tu próximo turno), Execute and Redeploy (movimiento normal de 6" tras disparar, sin carga), Shadow War Veteran (+1PC a estratagemas rivales a 12" del portador, `cpTaxes`), Librarius Conclave ×5 (Prescience, Celerity, Obfuscation, Temporal… ver nota, Fusillade) dependientes de la Disciplina activa.
- Motor: `needFn` (condición dinámica) en `gateOk`/`eligible` (effects.js); enhancements de Librarius Conclave añadidos a detachments_raw.json (antes solo en enh_raw).
- Nota: Temporal Corridor no figura en el texto extraído de Wahapedia (solo 4 enhancements en esa página); pendiente de buscar.
- UI: el juego solo tiene vista 3D (play.html); el toque en el tablero 3D se convierte a coordenadas del suelo por rayo de cámara (`__pick3d`), con umbral de arrastre de 10 px para no confundirlo con orbitar. El resaltado de unidades elegidas (anillo 2D) ya no se ve; pendiente en board3d.

## Lote OL (local, sin push)
- Faction Packs: SM v1.8 (6 may 2026) y DA v1.0 (Lion's Blade) contrastados; confirmados 4 potenciadores y 6 estratagemas de Librarius Conclave. Temporal Corridor: sin confirmar en el texto del pack.
- Nuevos: To Slay the Warmaster (mortalWoundsA con charOnly), Orb of the Emperor's Aegis, Fulgus Magna, estratagemas de Librarius Conclave (+ bsTest exportado).
- T'au Boarding (Wahapedia 10ed): Target Optimisation Microdrones, Duty's Echo, Experienced Leader, Quill Marker; Void Combat Discipline (flag voidCombat → sin For the Greater Good).
- Limitaciones: Quill Marker sin efecto mecánico (el motor no exige visibilidad para cargar); Set Overwatch no existe como maniobra (se marca tf.setOverwatch); puntos de los potenciadores Boarding = 0 (desconocidos); restricciones de muster de Boarding Patrol implementadas (Lote OM).

## Lote OM (local, sin push)
- muster.validateBoardingPatrol: límites de unidades y tamaños de Boarding Patrol de Starfire Cadre y Kroot Raiding Party (texto Wahapedia 10ed).
- Puntos de potenciadores Boarding: ni Wahapedia (fetch truncado) ni Goonhammer los publican en las fuentes accesibles; siguen en 0. Quill Marker (Goonhammer): objetivo de carga a 12" sin línea de visión si la unidad cargadora está a 6"; el motor no exige visibilidad, por lo que ya es efectivo de facto.

## Verificación OM2 (local)
- Puntos de potenciadores de Boarding Actions: Wahapedia 10ed (T'au) los muestra a 0 pts (p. ej. Target Optimisation Microdrones); el valor 0 del motor es el oficial, no un hueco.
- Titanicus: Warhound 1100, Reaver 2200, Warbringer Nemesis 2600, Warlord 3500 (MFM + Wahapedia 11e); coinciden con units_db.json.
- Claude in Chrome no estaba conectado; lectura por WebSearch/WebFetch.

## Lote ON (local, sin push)
- board3d: colores de la escenografía como en el mod (TTS): sin tone mapping ACES, sol blanco 2.0, hemisférica neutra, entorno 0.22; piezas del mod con metalness 0 / roughness .85 (antes .12–.2). Los muros rojos pasan del rojo vivo al granate de la textura l1/d1. Comprobado con captura comparativa (p26_C). Las zonas de despliegue siguen superpuestas (17 %).

## Verificación OO — encaje de piezas del mod (local)
- terrain_fit.json vs transformaciones originales del mod (lct_maps.json, 45 mapas T5S2): 1080/1080 piezas con la misma pieza, posición (posX+30, posZ+22), giro (rotY) y espejo; diferencia 0. La colocación de cada malla es exacta al mod.
- Las "huellas de las reglas" (board_layouts areas) se derivaron de esas mismas piezas (casco relleno y simplificado a 0,04"): 1010/1020 áreas coinciden con su pieza; 10 son áreas combinadas (piezas en contacto: EF+Long Barrier, AB+Small L flip, etc.). IoU medio huella-vs-casco de la malla 0,88; la huella es un contorno simplificado, no la geometría de la malla (p. ej. Pipes = rectángulo relleno de 5,8"×1,9").
- La nota anterior "IoU 0,55 / aproximado" no describía la colocación (exacta) sino la comparación con huellas simplificadas.

## Verificación OP — texturas y mallas de la escenografía (local)
- Texturas: d0–d2, l0–l2 comparadas con los PNG/JPG originales del mod (DiffuseURL): diferencia media ≤1,3/255 (solo recompresión). Mapeo URL→textura coherente en los 45 mapas (3 densas + 3 ligeras).
- Mallas: vértices/UV de terrain_pieces.json idénticos a los OBJ; el bobinado coincide con las normales en el 100 % de los triángulos; orientación de UV correcta (el símbolo se ve legible).
- Material del mod: MaterialIndex 3 (cartón), ColorDiffuse blanco, sin normal map → roughness .85, metalness 0.
- Duda abierta: lateralidad (espejo) de la colocación respecto a TTS (Unity, mano izquierda). Los datos crudos del mod se usan sin espejo; no hay referencia independiente para confirmar. Pendiente de captura de TTS del usuario.

## Lote OQ — Escenografía 3D: placas base del mod
- El mod LCT tiene, por mapa, placas base (huellas) además de las piezas; faltaban en la vista 3D. Ahora se dibujan (data/terrain_plates.json, `b` en terrain_fit.json, tex/terrain/b.webp).
- Posiciones/rotaciones de piezas = transformaciones del mod (1080/1080 iguales).
- Lateralidad (TTS zurdo vs OBJ diestro): la prueba por distancia de centroides placa-pieza favorece mallas espejadas (0.79 vs 1.13), pero NO está confirmada; el test de cobertura no discrimina. Pendiente de captura cenital de TTS (p26_C). No se aplica el espejo ni se tocan las huellas de reglas.

## Lote OR — Calidad gráfica máxima de la escenografía
- Texturas del mod (d0-2, l0-2, b) recodificadas SIN PÉRDIDA desde los originales (originales sin comprimir guardados en /home/claude/orig_terrain; no van al repo/artefacto). Tapetes m0-2: sin original localizado, se mantienen.
- Sombras PCFSoftShadowMap; anisótropo al máximo de la GPU también en texturas de unidades/tapete; mapa de sombras 8192 (4096 móvil).

## Lote OS — Tapetes m1/m2 desde originales del mod LCT (3710681747)
- m1 = DiffuseURL 2031721158054044723 (6932x5120), m2 = 2031721158053340535 (7680x5636): coinciden con los tapetes usados (dif. 0.1). Recodificados a 4096 ancho, WebP calidad 100. m0 (tapete necrón): original NO localizado en LCT, Crusade/Detachments ni ForceOrg; se mantiene.

## Lote OT — Escenografía de campaña (3 mods de Workshop)
- Mods: «Crusade Map - Imperial Factory» (3721517817), «Crusade Map - Hive city walls» (3735650908) y «Warhammer 40k Map Layouts» (3758156363, 45 diagramas de layout).
- tools/conv_tts_scene.py convierte el guardado TTS + assets (OBJ con x negada como TTS, assetbundles Unity con su bundle secundario de materiales) a scene.json + geo.bin + texturas. 298 / 738 instancias; Imperial Factory sin partes sin textura salvo 1; Hive: faltan texturas solo en modelos con i.imgur.com (bloqueado en este entorno) y 14 partes.
- App: lista aparte «Escenografía de campaña» en setup.js; init.scenery (net.js) => sc.noAreas (layouts.js no carga las huellas LCT): la escenografía de campaña NO tiene aún huellas de reglas (cobertura/LdV) — pendiente derivarlas de las mallas.
- Hive: centro del tablero 60x44 elegido sobre el patio amurallado (-29, 41 en coords TTS): ESTIMADO, sin dato del mod.
- CORRECCIÓN Lote OR: three r18x ha eliminado PCFSoftShadowMap (cae a PCFShadowMap); las sombras suaves no estaban activas. Revertido a PCFShadowMap.
- test/scenery_init.test.js.

## Lote OU — LCT re-descargado del mod y verificado
- Re-descargadas las 536 URL del guardado LCT (3710681747); las 42 mallas/texturas del T5S2: 38 byte a byte idénticas a las usadas, 4 OBJ con variantes.
- HALLAZGO: varias piezas tienen mallas de geometría distinta bajo la misma etiqueta: 'Small L flip' (52 v y 24 v, 90 colocaciones con la segunda) y 'CO' (179 v y 188 v, 61 colocaciones con la segunda). La app dibujaba una sola malla por nombre => 151 colocaciones con geometría equivocada. Corregido: claves 'Small L flip~2' y 'CO~2' en terrain_pieces.json y terrain_fit.json (0 colocaciones sin casar).
- El resto de geometría (EF, GH, AB…) es idéntica entre URLs (mismo hash de vértices).
- Los otros 7 temas de LCT (BTTF, BTTF Ruins, Armageddon Ruins, Imperia (Fancy), GMS, Ice Colony, Mars Base) NO están en el guardado: son packs que el script del mod descarga al ejecutarse; sin sus datos locales no se pueden convertir.

## Lote OV — Resaltado 3D
- board3d.setUnits(units, hl): las unidades de `hl` (las que ofrece el popup de elección) llevan un anillo dorado visible en 3D en cada peana (antes solo en el mapa 2D). play.html pasa `hl`.

## Lote OW — Temporal Corridor (Librarius Conclave)
- Añadida la mejora Temporal Corridor (25 pts): fin de la fase de combate rival, unidad sin enganchar → Strategic Reserves, ingress move en tu próxima fase de movimiento (incl. primer turno); Deep Strike si Telekinesis está activa. Texto contrastado con New Recruit 11e, Wahapedia 11e y 40k.app (los tres coinciden); NO contrastado con el PDF del Faction Pack (no localizado). Contraste de textos 10e/11e y destacamentos solo-Codex siguen pendientes.

## Lote OX — Ejércitos sin destacamentos (auditoría)
Causa: en la pantalla de preparación, 14 «facciones» salían con 0 destacamentos. Arreglos:
- Aeldari (solo la ficha Firestorm, palabra clave «Aeldari») → se trata como Asuryani.
- Emperor’s Children: el apóstrofo ’ no coincidía con ' → 0 destacamentos; ahora 11.
- Imperial Fists, Iron Hands, Raven Guard, Salamanders, White Scars (capítulos sin suplemento): usan los 43 destacamentos del Codex Space Marines (y las unidades genéricas SM).
- Blood Legions, Plague Legions, Scintillating Legions, Legions of Excess → Legiones Daemonica (9 destacamentos).
- Anathema Psykana → Adeptus Custodes (sus destacamentos la citan).
- Adeptus Titanicus / Titanicus Traitoris: no existen destacamentos 11e → ya no salen como ejército.
- detachment_meta.json regenerado: estaba desfasado (faltaban Librarius Conclave, Emperor's Shield, Vow-sworn Crusaders, Lion’s Blade TF, Hallowed Martyrs, Penitent Host, Deceptors, Huron’s Marauders, Rubricae Phalanx, Khorne Daemonkin, Slaanesh’s Chosen) y tenía 2 filas basura.
- DP: las claves sin apóstrofo («Emperors Shield», «Lions Blade Task Force») no casaban con «Emperor's Shield» → comparación normalizada; añadido Librarius Conclave = 1 DP (Wahapedia 11e; Wargamer: los nuevos de 1 DP).
- Siguen sin DP (excluidos): Kroot Raiding Party, Starfire Cadre (T’au; no figuran en la lista 11e).

## Lote OY — Galería de escenarios
- Preparar batalla: bajo el desplegable «Escenario» sale una galería con los 45 mapas renderizados en 3D (vista cenital, con zonas de despliegue, objetivos y terreno LCT); tocar un mapa lo elige y se sincroniza con el desplegable. Miniaturas en app/www/maps/*.webp (375×272, ~25 KB cada una).

## Lote OZ — Escenografía temática del mod LCT (7 temas extra)
- Los 360 cards de mapa del mod LCT (45 layouts × 8 temas) llevan en su LuaScript `objectJSONs` con CustomMesh/CustomAssetbundle; temas: T5S2 (por defecto), BTTF Ruins, BTTF, Armageddon Ruins, Imperia (Fancy), GMS, Ice Colony, Mars Base.
- Pipeline: tools/conv_tts_theme.py (+conv_tts_scene.py) → app/www/scn/theme_<slug>. Posiciones sin espejo; OBJ con x negada; DoubleSide.
- Placas Battlemaster = material Unity Transparent (_Mode 3) → alpha-blend.
- Limitaciones: OBJ "statue 2" de Ice Colony corrupto en origen (90 instancias omitidas); 3DText y bundles de partículas no renderizables.
- Selector de tema en setup (S.theme → init.theme). Miniaturas maps/<tema>/<layout>.webp en generación.

## Lote OY — Contraste 10e/11e y mejoras de Codex (2026-12-09)
- Los PDF Faction Pack SM de /home/claude/fp (v1.8 06-05, v1.2 12-11, v1.3 10-12) son **10e** (vocabulario hidden/ingress/entrenched, doctrinas del Codex). No sirven como fuente 11e.
- Fuente 11e usada: Wahapedia 11e (página de facción = Codex 11e; páginas de unidad = estratagemas Faction Pack 11e, mejoras con pts, erratas). Etiqueta "<Det> Stratagem" = Codex 11e; "<Det> – Battle Tactic Stratagem" = antiguo/Faction Pack. El PDF 11e SM (30-09/14-10) sigue sin localizar.
- Datos: 29 mejoras añadidas a detachments_raw.json (src 'wahapedia 11e (unit pages, dic-2026)'). Se excluyeron los destacamentos cuyo texto de regla discrepa del motor (Stormlance, Beastslayer, Ironstorm, Angelic Inheritors, Spearpoint, Great Wolf, Shadowmark Talon, Wrath of the Rock) hasta resolver versión.
- Efectos literales implementados (20 de 23 detectados): los 14 anteriores + Augury Servo-host, Shroud of Heroes (reviveEnh), Gift of Foresight y Forged in Battle (sixChangers), Adamantine Mantle (attack.js: -1 Daño, MELTA/TORRENT a 1; aplicado a toda la unidad del portador, por confirmar), Battle-psalm Precentor (-1 al test de Shock and Awe).
- Fear Made Manifest implementada reutilizando Medusan Roar (el aviso en pantalla aún dice «Medusan Roar»).
- Pendientes (2): Imperium's Sword (parte "una vez por batalla" para el resto de la unidad, fase por confirmar), Master of Manoeuvre (reservas estratégicas).

## Lote OX — Selector de edición 10e/11e de destacamentos (2026-12-09)
- Pantalla de preparación: «Reglas de destacamentos (edición)»: 11.ª (por defecto) o 10.ª. Viaja en `init.edition` (net.makeInit) y fija `g.edition` en createGame.
- `detrules.RULES11` (Codex 11e, Wahapedia): Stormlance (Lightning Assault), Spearpoint (Storm-swift Onslaught + Wrath of the First Khan sin ENGAGED; ya sin doctrina adicional → armyrules.extraAny solo en 10e), Ironstorm (Armoured Wrath), Shadowmark Talon (Masters of Shadow → combat.js `mastersOfShadow`; Shadow Tactics 10e no se aplica), Angelic Inheritors (dos Angelic Legacy), Saga of the Great Wolf (Hunting Packs + Howling Onslaught), Saga of the Beastslayer (tally/objetivo con la errata).
- Wrath of the Rock: el texto 11e es el mismo efecto que el 10e → sin RULES11.
- Todo lo que no tiene regla 11e usa la 10e. Mejoras con `src` 11e no se ofrecen en modo 10e.
- Pendiente: las estratagemas del catálogo no distinguen edición; Imperium's Sword y Master of Manoeuvre; AI con nuevas preguntas (selectAbilityMode).
- Test: test/lote_edicion_det.test.js. Bundle web regenerado con esbuild.

## Lote OW — Cierre de pendientes de edición (2026-12-09)
- Estratagemas por edición: stratagems_11e.json lleva `ed:'11e'|'10e'` donde Wahapedia permite distinguirlas (Codex 11e frente a Faction Pack/antiguas; 33 marcadas + The Foe Foreseen y Unrelenting Hunters de Great Wolf, nuevas). strat_catalog.forDetachment(…, edition) filtra; net.createGame pasa init.edition.
- The Imperium's Sword (+1 A al portador; una vez por batalla +1 A al resto de la unidad al inicio de la fase de Combate) y Master of Manoeuvre (flags reserveExempt y roundPlus1) implementadas: 23/23 mejoras a medida cubiertas.
- Master of Manoeuvre: las flags se ponen al asignar mejoras (startOfBattle); si ese momento cae después de la comprobación del 50% de reservas en el despliegue, la exención solo afecta a movimientos posteriores. Por verificar con una partida real.
- IA: selectAbilityMode incluye la habilidad en la clave de aprendizaje.
- pub2 actualizado en local (bundle, setup, index); NO publicado.


## Lote OZ — Puntos oficiales Munitorum Field Manual v1.7 (9-dic-2026)
- Fuente: 40k-rules.warhammer-community.com (web oficial de reglas 11e; accesible con curl, no con WebFetch). Contiene puntos v1.7, erratas de codex y reglas base; NO contiene textos de destacamentos.
- Se contrastaron los puntos de las 1598 fichas de units_db_11e.json con los de la web por facción/capítulo: 548 fichas corregidas (p. ej. Intercessor Squad 85→80, Rhino 70→75, Venerable Dreadnought SW 130→140). Copia previa: units_db_11e.bak_pts.json.
- Sin tocar por ambigüedad (40): unidades con precio distinto en varias páginas sin facción inequívoca (Venerable Dreadnought SM, Chaos Rhino/Spawn/Predator/Helbrute de TS/WE/EC) y las duplicadas en Agentes del Imperio (actual vs Legends).
- Titan Legions (Reaver 2200, Warbringer 2600, Warhound 1100, Warlord 3500) ya figuran en la web y se aplican como el resto.
- Aclaración de fuentes: los PDF Faction Pack SM v1.2 (12-nov) y v1.3 (10-dic) contienen Oath of Moment / Wrath of Dorn: son texto de 10e; no son fuente de 11e. Los textos de destacamentos 11e siguen viniendo de Wahapedia (Codex 11e) y de los PDF BA/DA/SW/IA/Tau.
- Pendiente de la web oficial: erratas Codex SM 11e v1.6/v1.7 (Auto Boltstorm Gauntlets sin CLOSE-QUARTERS; Chaplain on Bike Twin Bolt Rifle +ASSAULT; Land Raider Crusader multi-melta D3+2; Outrider Twin Bolt Rifle BS 3+; Captain Titus Righteous Fury; Iron Father Feirros/Techmarine Lone Operative a 3" de vehículo; claves Tigurius/Konorius IMPERIUM, Shrike CHARACTER+EPIC HERO, Librarian Terminator CHARACTER, Company Heroes Ancient sin CHARACTER).
- Erratas Codex SM v1.6/v1.7 aplicadas a units_db_11e: Auto Boltstorm Gauntlets sin CLOSE-QUARTERS; Chaplain on Bike Twin Bolt Rifle +ASSAULT; Land Raider Crusader Multi-melta D D3+2; Outrider Twin Bolt Rifle BS 3+; Tigurius y Konorius +IMPERIUM. Ya estaban: Titus, Feirros, Techmarine, Shrike, Librarian Terminator, Company Heroes.
- Sigue sin fuente oficial accesible: textos de destacamentos 11e solo del Codex (Saga of the Bold «Heroes All», Godhammer, Liberator, Company of Hunters, Unforgiven, 1st Company, Saga of the Hunter, Firestorm). La web oficial solo publica puntos/erratas; los Faction Pack SM del repositorio local son de 10e.

## Lote PA — Destacamentos vigentes en 11e (fuente oficial) y Master of Manoeuvre
- La lista de destacamentos vigentes de cada facción en el MFM v1.7 (web oficial, 9-dic-2026) NO incluye 1st Company, Firestorm, Anvil Siege, Bastion, Emperor's Shield, Headhunter, Hammer of Avernii, Orbital Assault, Reclamation, Vanguard Spearhead, Armoured Speartip, Company of Hunters, Unforgiven, Liberator, Godhammer, Saga of the Bold, Saga of the Hunter, Fulguris, Librarius, Subversion Assets, etc.: el Codex SM 11e (oct-2026) los sustituyó (el repositorio freddie316/tts_stratagems también los mueve a «Deprecated»). Por tanto el pendiente «comprobar textos solo-Codex» queda sin objeto en 11e: esos destacamentos solo existen en el modo 10e.
- Cambio: `detachmentList(edition)` en 11e devuelve solo los vigentes (detachments_11e_vigentes.json); setup.js los filtra por edición. Test lote_det_vigentes.
- Master of Manoeuvre: la FAQ oficial de Reglas base 11e (20.03) confirma que una unidad que cuenta la ronda como una más puede hacer ingress en el primer turno propio; el motor (canIngress: ronda + roundPlus1 >= 2) y la exención del 50 % solo antes de la batalla (FAQ 20.01) ya lo cumplen.
- Faltan en el motor (nuevos en 11e, sin datos): Sanctified Orators (Sororitas), Brute Bosses y Wurrband (Orks).

## Lote PB — Oráculo de reglas IA vs IA (primera pasada)
- Nuevo engine/audit/main_audit.js (ver tools/RULESAUDIT.md): ~350 partidas IA vs IA con ejércitos 11e reales de 21 facciones. Corregidos 3 fallos reales (selectObjective/objectives, D numérico en cadena + MELTA, D3+N + MELTA). Sin violaciones en las últimas ~300 partidas; mutaciones detectadas.
