# Oráculo de reglas WH40K 11e (engine/audit/main_audit.js)
Uso: `node audit/main_audit.js <partidas> <semilla>` (variables: `ROUNDS`, `PTS`, `ONLY=n`, `STACK=1`; facciones opcionales como 3.º/4.º argumento, p. ej. `space-marines orks`).
Fuente: Reglas base 11e v1.7 (40k-rules.warhammer-community.com/en/core-rules). IA vs IA con ejércitos y destacamentos 11e reales (detachmentList('11e')).

## Reglas cubiertas (ID)
- DICE-H/DICE-W: tabla de impactos 05.01 y de herir 05.02 (1 falla, 6 crítico, ±1 máx.) contra attack.js en rejilla completa.
- MOVE-DIST/MOVE-EDGE/MOVE-ENGAGE: 03.01 distancia, borde del tablero, no acabar mov. normal/advance enfrentado (2").
- COH-MOVE/COH-SETUP/COH-END: 03.03 coherencia (2" a uno, 9" a todos, un solo grupo); estímulo que separa modelos y exige su retirada al final de turno.
- OBJ: 14.02 nivel de control (OC en 3" de la peana al marcador); se omiten peanas ovaladas/elevadas, unidades con modificadores de OC y objetivos asegurados.
- RES-50 / RES-ROUND: 20.01 reservas ≤50 % antes de la batalla y 20.03 llegada desde ronda 2 (o «ronda+1», FAQ).
- TURN/PHASE: orden de turnos y fases; CP/HP/POS: CP ≥ 0, heridas 0<w≤W, posiciones finitas; VP: PV no decrecientes, entradas enteras ≥ 0.
## Hallazgos corregidos (lote PA)
1. effects.js enviaba `objectives` en `selectObjective` (la IA/UI leen `options`) → crash de la IA. 2. D en cadena numérica ("2") + MELTA/mejora → «2+1» inválido. 3. D3+2 + MELTA → «D3+2+3» (nuevo `addD`).
## Falsos positivos descartados
Death Company Dreadnought (OC a 0 por Black Rage); peanas ovaladas en objetivos.
## Mutaciones comprobadas
tabla de herir (DICE-W 60), coherencia desactivada (COH-END 64), control de objetivos anulado (OBJ 123).
## Sin verificar aún (oráculo ciego)
Salvaciones/AP/invulnerables y daño por ataque (la tirada interna no se expone), alcances de armas, línea de visión/terreno, cargas (distancia y objetivos), efectos de estratagemas/mejoras individuales, puntuación exacta de misiones primarias/secundarias, rendimiento (sin avisos SLOW).

## Lote PC (oráculo ampliado: tiradas internas)
- attack.js registra en `g.atkTrace` (solo si existe) cada tirada de impactar, herir, salvación y daño con sus parámetros.
- Bloque ATK del oráculo (audit/main_audit.js): recalcula desde 05.01/05.02/06 el resultado de cada impacto (±1 máx., 1 falla, 6 crítico), herida (tabla F/R), salvación (AP modifica la tirada, 1 sin modificar siempre falla, invulnerable aparte) y comprueba daño entero ≥0 y alcance de armas a distancia (con bonos «+N" alcance» activos). Se omiten casos con efectos especiales (Flickering Reality, snap shooting, bonos de salvación por efecto).
- Mutación verificada: restar 1 a la salvación → 20 violaciones ATK-SAVE.
- Lote 132 partidas (semilla 2000): sin violaciones. Falsos positivos resueltos: alcance medido al elegir objetivo (modelos destruidos antes en la misma acción), +6" de Imbued Manifestation.
- Pendiente: línea de visión/terreno, distancias de carga, efectos individuales de estratagemas/mejoras, puntuación exacta de misiones.

## Lote PD (oráculo: cargas y movimiento exacto)
- CHARGE-DIST/CHARGE-END/CHARGE-RANGE (evento chargeMoveEnded): cada modelo mueve ≤12", la unidad acaba enzarzada y había un enemigo a ≤12" al inicio de la fase. Se omiten cargas con enemigos de peana ovalada cerca (no se mide).
- MOVE-DIST ya no usa margen fijo de +8": suma las bonificaciones de Move de los efectos activos (unit.moveBonus, unit.stat M, M fijado, `move` con distancia, advBonus).
- ATK-RANGE: no se mide contra objetivos con peanas ovaladas.
- Mutación verificada: eliminar la comprobación de carga enganchada → 5 violaciones CHARGE-END. Lote 134 partidas (semilla 3000): sin violaciones.
- Pendiente: línea de visión/terreno, efectos individuales de estratagemas/mejoras, puntuación exacta de misiones.

## Lote PE (oráculo: misiones, mejoras; bug real de restricciones)
- MISS-VP: cada entrada de `g.mission.log` con texto de control de objetivos (centrales, excluyendo home, «más que el rival», home rival, 2/3/4 o más) se recalcula desde el estado de los objetivos y el valor de la carta. 427 entradas verificadas sin discrepancia. Quedan sin oráculo las condiciones de unidades destruidas, zonas/cuadrantes, acciones y marcadores.
- ENH: mejoras solo en CHARACTER (salvo «unit only»), nunca EPIC HERO, y WARBOSS cuando se exige.
- **Bug real corregido** (`detrules.js` enhEligible): las restricciones de mejoras de Wahapedia vienen en texto plano («INFANTRY WARBOSS model only.») y solo se filtraba por `[KW]` entre corchetes, así que cualquier CHARACTER podía llevar la mejora (un Painboy con Surly as a Squiggoth, 3 heridas > W). Nuevo `plainRestrictionOk` (alternativas por coma/«or»/«/», todas las palabras clave obligatorias, «(excluding …)»); el texto sucio (frases, «LEADER:», «equipped with») sigue sin filtrarse. Test lote_enh_restr.
- MOVE-DIST: el movimiento adicional se mide desde la posición tras el movimiento anterior; se admiten flags `moveSet` (Flicker Jump) y `advRollBonus`; los movimientos concedidos fuera de la fase de movimiento (estratagemas) no se miden contra M.
- Lote 200 partidas (semilla 6000): sin violaciones.
- Pendiente: línea de visión/terreno y efectos individuales de estratagemas/mejoras; revisar restricciones sucias de mejoras (frases, «equipped with»).

## Lote PF (oráculo: estratagemas y destrucciones)
- STRAT-ONCE / STRAT-TGT: el mismo estratagema no se usa dos veces por fase y jugador, ni una unidad es objetivo de dos estratagemas distintos en la misma fase (core 10.xx; las excepciones nominales de cada regla se triagean si aparecen). 2815 usos en 179 partidas (semilla 7000): sin violaciones.
- MISS-VP amplía a «unidades enemigas destruidas este turno» (contador propio por evento unitDestroyed): 490 entradas verificadas.
- Pendiente: línea de visión/terreno (requiere geometría propia: huellas de terreno, alturas, Obscuring, Hidden/Lone Operative), efecto concreto de cada estratagema/mejora (cientos de textos; hacerlo por familias), puntuación de zonas/cuadrantes/acciones.

## Lote PG (oráculo: invulnerables)
- ATK-INV: una salvación invulnerable más favorable que la de la hoja debe proceder de un efecto activo sobre la unidad o de una regla propia (flags); mutación (5+ a todas las unidades sin invulnerable) → 225 violaciones. Lote 179 partidas (semilla 8000): sin violaciones.
- Pendiente: línea de visión/terreno (geometría propia), resto de familias de efectos (±impactar/herir, FNP, daño), puntuación de zonas/cuadrantes/acciones.

## Lote PH (oráculo: modificadores a impactar)
- ATK-HITMOD: todo modificador a impactar distinto de 0 debe tener origen (efecto activo sobre atacante/objetivo, regla de unidad, habilidad del arma o Stealth). 1168 tiradas modificadas, sin violaciones (criterio permisivo).
- CHARGE-RANGE solo se evalúa para el jugador activo (las cargas reactivas, p. ej. Heroic Intervention, parten de posiciones que cambian durante la fase).
- Lote 181 partidas (semilla 9000): sin violaciones.
- Pendiente: línea de visión/terreno (geometría propia), FNP y modificadores a herir por efectos, zonas/cuadrantes/acciones en misiones.

## Lote PI (oráculo: modificadores a herir)
- ATK-WOUNDMOD: todo modificador a herir ≠ 0 necesita origen (efecto activo, flags/mods de unidad o modelo, habilidad del arma). 182 tiradas, lote 182 partidas (semilla 10000): sin violaciones (criterio permisivo).
- Pendiente: línea de visión/terreno (geometría propia), Feel No Pain (sin traza aún), zonas/cuadrantes/acciones en misiones.

## Lote PJ (oráculo: Feel No Pain)
- ATK-FNP: attack.js traza cada lote de FNP; el oráculo exige X+ entre 2 y 6, una tirada por herida y heridas perdidas = tiradas < X. 297 lotes, lote 181 partidas (semilla 11000): sin violaciones. Mutación (≤ en lugar de <) → 15 violaciones.
- Pendiente: línea de visión/terreno (geometría propia), misiones por zonas/cuadrantes/acciones.

## Lote PK (oráculo: línea de visión Obscuring; bug de Deadly Demise por modelo)
- ATK-LOS (13.10): un impacto a distancia es ilegal si todas las líneas entre las peanas (centro + 12 puntos del borde de cada una, contra todos los modelos del objetivo, también destruidos durante la acción) cruzan un área con terreno light/dense que no contiene a ninguno de los dos. 6173 impactos evaluados, lote 179 partidas (semilla 12000): sin violaciones. Mutación (crossesObscuring siempre falso) → 86 violaciones. Se omiten AIRCRAFT, fuego indirecto y modelos elevados u ovalados.
- **Bug real corregido** (roster.js): «Deadly Demise D6+3 (Szarekh model only)» se guardaba como expresión inválida y rompía la partida al destruirse The Silent King; ahora se aplica solo al modelo Szarekh. Test lote_dd_model.
- Pendiente: Solid/altura de terreno (13.11) y fuego en picado, misiones por zonas/cuadrantes/acciones.

## Lote PL — misiones de zona (secundarias)
- `secZoneCheck` en `audit/main_audit.js`: recalcula BEHIND ENEMY LINES (3 PV por unidad entera en la zona rival, máx. 5; sin AIRCRAFT ni Battle-shocked) y DEFEND STRONGHOLD (+2 si no hay enemigos en tu zona) desde los polígonos de `layouts.js` (9 puntos por peana, círculos `cut` excluidos). Se engancha a `secondaries.st[p].log` y a `missionEndOfTurn` (detecta puntuaciones omitidas).
- Opciones del oráculo: `PRIMARY=<carta>` (primaria forzada) y `DECK="A|B|C"` (mazo táctico forzado; nombres de `secondaries.DECK`). Las cartas de zona son secundarias, no primarias.
- Mutación (`+1` en «For each friendly unit … wholly within …» de missions.js): 136 violaciones MISS-ZONA. Lotes limpios: seeds 13000/14000/15000.
- Pendiente: BEACON, CLEANSE, objetivos por cuadrante/borde, acciones/marcadores, altura 13.11.

## Lote PM — BEACON y bug de unidades generadas
- Oráculo: BEACON (baliza en el campo y fuera de tu zona de despliegue ⇒ ≥3 PV; 0 PV con baliza válida es violación). La parte de 5 PV (territorio) queda sin verificar.
- Bug real corregido: `spawnNewUnit` (unitabil.js) clonaba modelos borrando `unit` y no lo reasignaba → crash en `controlLevels/ocOf` y en `tryMove` con unidades generadas (p. ej. Ripper Swarms). Ahora `unit: nu`. Test: test/lote_spawn_unit.test.js.
- Lote limpio seed 16000 (80 partidas, 22 comprobaciones BEACON/zona).

## Lote PN — Oath of Moment sin enemigos
- Bug real: en armyrules.js un comentario `//` absorbió `if (!foes.length) {…return;}`; sin enemigos elegibles (todos embarcados/en reserva) crasheaba en la fase de Mando. Guarda restaurada; test lote_oath_guard. Lote seed 17000 limpio.

## Lote PO — Battle-shock (08.03, 01.07, 08.03.01)
- Oráculo BS-REQ / BS-UNA: quién debe tirar en el paso (en battle-shock o a/bajo media fuerza; unidad de 1 modelo: heridas×2 ≤ W), una sola tirada por unidad en el paso, y que no tire quien no debe (salvo efectos de reglas con `bsExtraFns`). Las tiradas de efectos al inicio de la fase (p. ej. Shadow in the Warp) no cuentan como tiradas del paso.
- Mutación (quitar «a/bajo media fuerza» del motor): 87 violaciones. Lotes limpios seeds 19000/20000/21000.
- Nota: el motor solo exige la tirada a unidades en el campo; el texto dice «en su ejército». Caso embarcado/reserva no observado en partidas.

## Lote PP — peligro (06.03) y palabras clave por modelo
- Oráculo HAZ-N/FAIL/MW: nº de tiradas, fallo con 1-2 (tras modificador) y heridas mortales (1, o 3 si todos los modelos son MONSTER/VEHICLE). Requirió trazar `hazardRolls` en attack.js.
- BUG REAL (motor): los modelos no llevaban palabras clave de la hoja de datos, así que `isMV` e `isChar` eran siempre falsos (667 unidades VEHICLE/MONSTER y 515 CHARACTER). Efectos: peligro de vehículos/monstruos hacía 1 herida mortal en vez de 3, y los personajes no formaban grupo de asignación propio. Corregido con `modelKw` (propias ∪ las de la hoja/componente; el líder adjuntado conserva las suyas). Test: lote_model_kw.
- Falso positivo del oráculo: efecto `sa.run` (Shadow of the Anarch, movimiento normal de hasta 6").
- Lotes limpios seeds 22000–25000. Cobertura cuenta de tools/COBERTURA.md actualizada a mano para 06.03, 08.03, 01.07.
- `keyIn` (moves.js) ahora usa `U.modelKw` (antes solo palabras clave propias del modelo; la parte de la unidad estaba anulada con `&& false`): TITANIC/AIRCRAFT al mover a través de modelos usan la hoja de datos. PENDIENTE: ~90 comprobaciones `m.keywords.includes(...)` en effects.js/detrules.js/combat.js/phase_fight.js etc. siguen mirando solo las palabras clave propias del modelo; revisar una a una (posible origen de más fallos silenciosos).
- Revisión de palabras clave por modelo: 112 comprobaciones `m.keywords.includes(...)` (attack, combat, phase_fight, phase_adv, chivalric, effects, detrules, armyrules, unitabil, secondaries) pasan a `U.modelKw(m)` (palabras clave propias ∪ hoja de datos/componente). Afecta p. ej. a FIGHTS FIRST, DEEP STRIKE, FLY, MONSTER/VEHICLE en tiro y carga, CHARACTER en Precision. Tests y lotes 28000/29000 limpios. Sigue pendiente (otras variantes de nombre de variable, `keywords` de unidades usadas como de modelo).
- Falso positivo del oráculo corregido (MOVE-DIST): una unidad colocada desde reservas a mitad de fase y movida después se medía desde sus coordenadas previas a la colocación; la foto de posiciones ahora se refresca en `unitSetUp` y en movimientos de colocación. Lotes 28000/29000 limpios.

## Lote PQ — retirada (09.07), control de objetivos por fase
- Oráculo FB-DESP / FB-DESP-N: una unidad en battle-shock que se retira debe hacer tiradas de peligro (una por modelo). Cobertura baja (~3 retiradas por lote de 100 partidas); la tirada de battle-shock posterior no es observable (sin evento).
- OBJ: el control de objetivos ahora se recalcula tras CADA actualización del motor (fin de fase, turno y ronda; ~17 000 comprobaciones por lote, antes ~2 000). Mutación (control con +1 de ventaja): 168 violaciones. Un OBJ anterior (g110) era falso positivo por orden: el oráculo comparaba antes de que el motor actualizara.
- Falsos positivos corregidos: MOVE-DIST con efectos de M negativos (ya aplicados al perfil vivo), BS-UNA con estratagemas de la fase de Mando que obligan a tirar (Sensory Excruciation).
- Duda abierta: 08.03.01 («si debe tirar por cualquier motivo antes en este paso, no tira también por estar en battle-shock/media fuerza»): las estratagemas de la fase de Mando se tratan como efecto aparte; revisar si algún efecto con texto «en el paso de Battle-shock» debería sustituir la tirada obligatoria.

## Lote PR — orden de Fights First (12.04 / 24.13)
- Oráculo FF-ORD: una unidad no Fights First no se elige a luchar mientras una unidad propia Fights First (todos sus modelos con la palabra clave) siga elegible. Lotes limpios seeds 33000/34000.
- COBERTURA BAJA: solo ~15–20 selecciones con una unidad FF propia por cada 100 partidas. La mutación (fightFirst siempre falso) NO fue detectada, ni con ejércitos de Blood Angels/Space Wolves ni de Custodes: la comprobación no está probada. Hace falta un escenario dirigido (unidades FF forzadas) o un test unitario del orden del paso de lucha. El alternado de jugadores del paso tampoco se verifica.

## Lote PS — prueba dirigida de Fights First (FF-ORD)
- Env `FFTEST=1` fuerza FIGHTS FIRST en las unidades pares. Con 80 partidas (semilla 33000) sin violaciones.
- Mutación (`fightFirst` siempre false en phase_fight.js): FF-ORD salta 12 veces → el oráculo ya detecta la regla. Se quitó una excepción del oráculo que la enmascaraba.

## Lote PT — ingress / Deep Strike (20.04, 24.09)
- Oráculo: tras `beforeIngress`→`unitSetUp`, ningún modelo a ≤6" de un enemigo (mínimo de las variantes con efecto) y contadores `ds:deep`, `ds:edge`, `ds:6a8`, `ds:bordeFuera`. 100 partidas, 0 violaciones (43 Deep Strike, 12 por borde).
- Débil: la mutación de la distancia a 0"/4" en phase_adv.js NO se detecta (la IA nunca se coloca cerca), así que la cobertura es parcial; hace falta un test dirigido que fuerce la colocación.
- Pendiente: CLEANSE, cuadrantes/acciones, altura 13.11, textos de mejoras, ~40 puntos ambiguos.
- Test dirigido `test/lote_ingress8.test.js`: coloca un ingress a ~5" de un enemigo; el motor lo rechaza (2 peticiones). Con la mutación `||0` el test falla → regla 20.04 (8") fijada por test.

## Cierre #53 — puntos que quedan sin verificar
- CLEANSE: con DECK forzado la IA no ejecuta nunca la acción en 30 partidas (0 apariciones) → el oráculo no puede observarla; haría falta que la IA elija la acción o un test dirigido de `startCleanse`.
- Cuadrantes/acciones/marcadores, altura 13.11, textos de mejoras «dirty», ~40 puntos ambiguos y la estatua corrupta de Ice Colony siguen sin comprobación.
- Colocación de ingress por la IA: solo cubierta por test dirigido, no por el oráculo en partidas.

## Lote PU — battle-shock de unidades fuera del campo (01.02.04 / 01.07 / 08.03)
- Fallo real del motor: `phase_command` solo hacía tirar a unidades `battlefield`; el texto («units that are not on the battlefield… must make battle-shock rolls») exige también embarcadas y en reservas si están en battle-shock o a media fuerza. Corregido en game.js.
- El oráculo ya incluía esas unidades en BS-REQ; con el motor antiguo salta (2 violaciones, 80 partidas, semilla 36000), con el corregido 0. Test `lote_bs_offfield.test.js`.
- CLEANSE: ya tenía test (secondaries.test.js); la IA no lo ejecuta en partidas.

## Lote PV — Lone Operative (24.24)
- Oráculo LONE-OP: un ataque a distancia contra una unidad con Lone Operative no unida (X=12" o el valor de la hoja) desde más de X" es ilegal. 194 comprobaciones en 150 partidas, 0 violaciones; mutación en terrain.js (ignorar la distancia) → 24 violaciones.
- Stealth (24.33): intentado, no verificable en partidas: el evento de impacto solo trae el modificador neto (hay muchas fuentes legítimas de +1 que compensan la cobertura), así que no se añadió comprobación. Pendiente un test dirigido.
- Stealth (24.33) fijado por test `lote_stealth_all.test.js`: 81 unidades reales con todos los modelos Stealth tienen cobertura (y [IGNORES COVER] la anula); con la mutación (terrain.js línea 101 → false) el test falla.
- Gone to Ground (13.11.01): `hidden11.test.js` no detectaba la mutación del −3"; nuevo `lote_gone_to_ground.test.js` (muro fino de terreno denso, objetivo oculto a 12,7": no visible; a 8,8": visible) → con la mutación falla.

## Lote PW — Acciones (16.01) y cierre de puntos
- Test dirigido `lote_action16.test.js`: elegibilidad (campo, AIRCRAFT/FORTIFICATION, battle-shock, OC 0, enzarzada, avance, retirada, una acción por turno), efectos de iniciar (sin disparar ni cargar) y completar (mover lo impide, consolidar no, battle-shock posterior cancela por FAQ). 4 mutaciones del motor detectadas.
- 08.03.01 vs ardides: el motor une los extras (`bsExtraFns`) a la lista base sin duplicar → una sola tirada por unidad; BS-UNA no ha saltado nunca. Duda cerrada.
- «Cuadrantes»: ni el reglamento ni el motor tienen esa mecánica; las zonas del tablero ya están cubiertas por el oráculo de secundarias (Lote PM).

## Lote PX — restricciones de mejoras (ENH / ENH-KW)
- El bloque ENH se ejecutaba en `startOfBattle` antes de que `assignEnhancements` repartiera las mejoras (enh:checked = 0): nunca había comprobado nada. Ahora corre en el primer `startOfRound`.
- Nuevo ENH-KW: la restricción simple «KW[/KW] model|unit only» exige que el portador tenga todas las palabras clave de alguna alternativa (se incluyen las palabras clave de unidad `u.keywords`; sin ellas había 40 falsos positivos). 51 mejoras comprobadas (44 con restricción de palabras clave) en 100 partidas, 0 violaciones; mutación `enhEligible → true` → 591 violaciones.
- Sin cubrir: restricciones compuestas («[K] K model only», «K or K», con «:» o saltos de línea) ≈ 15 % de las 956.

## Lote PY — revisión residual de palabras clave (fallo real)
- `terrain.js` (isHidden 13.09, cobertura INFANTRY 13.08, TOWERING, Reinforced), `phase_move.js` (FLY 21.03, TITANIC) y `phase_misc.js` (FLY) leían `m.keywords` del modelo, que en las unidades reales está vacío (INFANTRY/FLY/TOWERING solo están en la unidad): en partidas reales Oculto, cobertura de infantería en terreno y FLY nunca se activaban. Ahora usan `U.modelKw`. Medido: 615 unidades INFANTRY, 255 FLY, 62 TOWERING, 0 con la palabra en `m.keywords`.
- Test `lote_kw_terrain.test.js` (falla con el motor anterior). Los 384 tests pasan; 120 partidas de oráculo sin violaciones.
- Oráculo: excepción documentada en MOVE-DIST para el avance sin distancia máxima de Transdimensional Displacement (C’tan, `advNoMax`).
- Barrido residual: 43 lecturas `(m|x|dm|model|mdl).keywords || []` sobre modelos (CHARACTER, WARLORD, TECH-PRIEST, OFFICER, SYNAPSE…) en armyrules, detrules, game, effects, strat, strat_catalog y unitabil pasan a `U.modelKw`. `modelKw` aplicado a una unidad devuelve sus palabras clave, así que es seguro donde el receptor era una unidad. 384 tests y 120 partidas sin violaciones.
- Sin revisar: lecturas con otros nombres de variable o `.has(...)` sobre conjuntos construidos a mano.

## Lote PZ — restricciones compuestas de mejoras
- ENH-KW acepta ahora «[X] model|models|unit only», «A or B», «A, B or C» y alternativas con «/»; los nombres de unidad/componente cuentan como palabra clave. 66 mejoras comprobadas (56 con restricción), 0 violaciones en 120 partidas.
- Sin cubrir: restricciones con «LEADER: …», «equipped with», «excluding», «with the … ability» y texto descriptivo previo.
- No hay en esta sesión una lista concreta de los «~40 puntos ambiguos» ni de la estatua corrupta de Ice Colony; quedan anotados como pendientes de revisión manual.

## Lote QA — mejoras «LEADER:/SUPPORT:» y «(excluding …)»
- Fallo real: `enhEligible` trataba como «texto sucio» (siempre válido) las restricciones «LEADER: A, B⏎KW model only», así que p. ej. Kill Kommanda podía asignarse a un Painboss con Beast Snagga Boyz. Ahora exige un líder/apoyo con KW unido a A o B (`u.components`). Test `lote_enh_leader.test.js`.
- Oráculo: ENH-LEADER y ENH-EXCL; 72 mejoras comprobadas en 150 partidas.

## Lote QB — IA por autoaprendizaje en las decisiones que seguían fijas + reservas 50 %
- Medido con 60 partidas: 20 tipos de decisión opcional caían en `def()` (siempre lo mismo): selectWeapons (3321), selectModel, allocationOrder, cqOrOther, selectMeleeWeapon, selectWeaponGroup, takeToSkies, selectFightType, selectSnapTarget, commandRerollCharge, declareFormations, explosivesModel, psychicIgnore, heroicMode, attachLeader, rerollCharge/Advance/AttackCount, epicChallengeModel, selectConsolidate/PileInTargets, desperatePact, chooseAbilityInstance, selectAbility. Ahora todas pasan por `AI.pick` (bandit contextual con exploración y prior = lo que hacía el motor).
- `declareFormations`: la IA decidía siempre «nada», así que perdía todo TRANSPORTE DEDICADO (18.01) y nunca usaba reservas. Ahora aprende qué embarcar y qué unidades van a reservas.
- Motor (20.01): el límite del 50 % de puntos en reservas no se comprobaba; ahora se recortan las reservas que lo superen (test `lote_reserves50.test.js`, con mutación detectada).
- Oráculo: 4 semillas × 50 partidas sin violaciones; 384+ tests pasan.

## Lote QC — UI: repetición, cámara guiada, deshacer, visor de PDFs (#56–#59)
- **#56/#57** `app/www/replay.js`: hooks del motor (movimiento, disparo, combate, bajas, ardides, despliegue) graban fotogramas del turno rival; botón «Repetir turno rival» (x½ / normal); durante el turno rival la cámara 3D (OrbitControls expuesto en `board3d`) se desplaza a cada acción con subtítulo y ritmo x½/normal; «Cámara guía» activable. Test `lote_replay.js` (DOM simulado).
- **#58** `app/www/undo.js` (Runner): el motor no se puede rebobinar, así que se reconstruye la partida reproduciendo las decisiones registradas hasta el punto elegido (mismo estado exacto, comprobado en `lote_undo.js`) y en ese punto el generador de dados se re-siembra: el azar NO se restaura. Botón «↶ Deshacer…» en los popups de decisión y en la barra de «elegir punto»; el menú indica bajas, dados y ventajas del rival desde cada punto (⚠ si el rival ganó algo por azar). Solo contra la IA (en línea no).
- **#59** `app/www/pdfviewer.html` (pdf.js local en `vendor/pdfjs`): desplegable agrupado, páginas, zoom y buscador con resultados y resaltado. `tools/make_pdfs.py` reúne 31 PDFs (160 MB tras reducir imágenes). Descartados por estar truncados en las subidas: 17 packs (se usan las copias completas); sin identificar y omitidos: ia.pdf (imágenes sin texto).

## Lote QD — verificación de las lagunas abiertas (acciones, ingress, palabras clave)
- **Acciones (16.01) — fallo real del motor:** las acciones de misión principal (EXTRACT INTELLIGENCE, DECOY, SABOTAGE, SECURE ASSET, TRIANGULATE, SENSOR SWEEP, MAINTAIN CONTROL, SURVEIL THE FOE…) y las secundarias CLEANSE/PLUNDER **nunca se ofrecían** (ni al humano ni a la IA): `startMissionAction/startCleanse/startPlunder` no se llamaban desde ningún sitio. Ahora `phase_shooting` ofrece, junto a los tipos de disparo, las acciones disponibles (`P.availableActions`, opciones con `name`/`key`/`start`); el popup del humano las lista y la IA las aprende (`shootType` con la clave `acción:NOMBRE:objetivo`). Oráculo nuevo: ACT-ELIG (elegibilidad recalculada desde 16.01), ACT-NOSHOOT, ACT-NOCHARGE + contadores `action:*`; mutaciones (quitar battle-shock / enzarzada de `canStartAction`) detectadas. La excepción «that action does not prevent your unit from being eligible to shoot» (estratagema) se contabiliza aparte (`action:shootExemptStrat`).
- **Stealth (24.33) — fallo real:** `terrain.hasCover` exigía `x.keywords` propios del modelo (siempre vacíos en unidades reales) o `stealthAll` (nunca activado); ahora «TODOS los modelos» usa `U.modelKw` (un líder adjunto sin Stealth anula la cobertura). Test `lote_stealth_leader`.
- **Curse of the Cryptek:** `mm.keywords` → `U.modelKw(mm)` (CRYPTEK nunca coincidía).
- **Lecturas de palabras clave con otro nombre de variable:** trampa `KWTRAP=1` en el oráculo (getter en `m.keywords` que registra la línea del motor que lee fuera de `unit.js`): 200 partidas → quedan solo escrituras (push/filter de auras), copias geométricas `{...m}` y modificadores que no son modelos; los dos sitios con lectura real se corrigieron (arriba).
- **Ingress de la IA en partidas:** ya hay `unitSetUp` + `ds:deep` en partidas reales con INGRESS-8 sin violaciones (el borde sin Deep Strike sigue sin ocurrir en las semillas probadas: solo directed test).
- **ENH-KW:** el oráculo ahora busca la mejora por (destacamento, nombre) —había dos «Beacon Angelis» con restricciones distintas— y se acabó un falso positivo.
- **MISS-VP:** oráculo nuevo para «objetivos que no controlabas al inicio del turno» (instantánea en `startOfTurn`). Siguen sin oráculo (cuentan como `miss:sinOraculo`, dependen del estado generado por las acciones): marcadores de operación, decoyed/triangulated/consecrated, sabotage, secured asset, surveilled, condemned, «destroyed by a unit within range of objectives», territorio.


## Lote QE — oráculo de las acciones de misión y del estado que generan
- **Libro mayor independiente (`g.__sh`)**: envuelve `startMissionAction` y los eventos `unitMoved`/`endOfTurn`/`unitDestroyed` y recalcula desde el texto de las cartas (UNITS / USE LIMIT / COMPLETES / EFFECT de 16.01): quién inicia, objetivo legal (alcance, no home, central, no decoyed, ronda mínima, un objetivo distinto por unidad, una vez por turno), cancelación al moverse / salir del campo / battle-shock, completado «si tu unidad controla el objetivo», marcadores de operación, decoyed / triangulated / trapped / sabotage / secured asset / extract intelligence / surveil / sensor sweep.
- **Textos de PV con oráculo nuevo (MISS-VP)**: decoyed (por objetivo, ≥4), triangulated (1/2/≥3), secured asset, sabotage (por unidad y «en territorio rival»), extract intelligence, vanguard operation, marcadores (≥3, junto al home rival, «none of your opponent's», centrales de Vital Link), surveil (con la excepción de marcadores), booby trap (por área, y «es objetivo»), territorio (`No enemy units are wholly within your territory`, objetivos en territorio rival; territorio calculado con el signo de TODOS los vértices de la zona, no con el centroide), consagrados, condenados que salen del campo, unidades enemigas destruidas que empezaron el turno en alcance de objetivos / centrales / área de terreno / área con trampa, «más enemigas destruidas que amigas el turno anterior», «destruida por una unidad amiga a alcance de objetivos», Battlefield Dominance, Vital Link («uno de esos objetivos es central») y cuartos de mesa (se omiten unidades con peana ovalada: `miss:ovalSkip`).
- **Legalidad de decisiones**: CONS (consagrar solo un objetivo no home a alcance de una unidad que haya destruido una unidad) y PUN (condenar 1–3 unidades enemigas en el campo, a alcance de objetivos o que destruyeron unidades tuyas el turno anterior; si no hay, una cualquiera).
- **Fallos reales del motor corregidos**:
  1. `net.createGame` compartía `L.objectives`/`L.areas` con los datos de tablero: el estado de una partida (controller, decoyed, trapped…) se filtraba a la siguiente con el mismo tablero (Deshacer reconstruye la partida; el oráculo juega muchas seguidas). Ahora se copian (test `lote_scenario_leak`).
  2. «Destruidas … por una unidad amiga que **estaba** a alcance de objetivos»: el motor lo evaluaba al final del turno (con la unidad viva y ya movida); ahora se evalúa en el momento de la destrucción (tiempo pasado de la carta; criterio de la filosofía de diseño: premia pelear sobre el objetivo).
- **Falsos positivos del oráculo corregidos**: HAZ-MW con unidades de un solo modelo destruidas por su propia tirada de peligro (el `every` sobre una lista vacía daba «todo MONSTER/VEHICLE»); cuartos de mesa con peanas ovaladas.
- **Pruebas de mutación detectadas**: quitar el control del objetivo al completar la acción (MISS-VP), `sabotage+1` (30), vigilancia de todos los turnos, triangulated ≥1 en vez de ==1, killer sin «a alcance», consagrar el home propio (CONS), condenar sin elegibilidad (PUN: 28). No detectada: subir a 5 el máximo de condenados (la IA rara vez tiene >3 candidatos; sin cobertura en partidas, solo por lectura).
- **Sin ejercitar en partidas (≈100 partidas más por semilla no los alcanzan)**: «Four or more objectives are decoyed», «Three or more objectives are triangulated», «sensor sweep this turn», «Three or more objectives are consecrated», home rival consagrado, «A terrain area was plundered», marcador único en el área (Extract Relic / Locate and Deny). Las secundarias de destrucción/limpieza tienen su propio bloque.

## Modo offline, app de escritorio y extras (diciembre 2026)
- `app/www/assets.json` es el manifiesto (versión, grupos, hashes). **Regenerarlo antes de cada commit que toque app/www**: `sh tools/refresh_manifest.sh` (incremental, <1 s).
- Web/iPhone: `sw.js` + `offline.js` (panel «Modo sin conexión», chip de estado en el menú y el HUD, descarga por grupos con pausa, borrado, actualización del núcleo con aviso «Recargar»).
- Escritorio (Electron, `app/desktop`): `sync.js` sincroniza con `assets.json` de raw.githubusercontent al arrancar y cada 10 min; solo ve cambios **después de un push**. `node test_sync.js` prueba la lógica.
- Autoguardado/reanudación (`save.js`, ranuras 1–3, exportar/importar), ajustes (`settings.js`: nivel IA, sonido, vibración, texto, contraste, bandeja de dados) y capas/ficha de unidad (`layers.js`: pulsación larga o botón «Capas»).

## Multijugador, tutorial y pruebas de interfaz
- `server/relay.js` (ahora en el repo; `cd server && npm i && node relay.js 8787`): salas por código, registro de decisiones, `ping/pong`.
- `engine/net.js`: `wsTransport` reconecta solo (backoff, mismo token → reanuda asiento y recibe el registro); `NetSession.resendOwn()`, chat (`sess.chat`, `onChat`) y `stateHash` ampliado (PV, modelos vivos, heridas, posiciones). Prueba: `node engine/test/net_reconnect.js` (corta el socket dos veces a mitad de partida) y `net.test.js`.
- `app/www/tutorial.js`: tutorial de 8 pasos la primera vez (botón «Tutorial» para repetirlo).
- IA en Web Worker: **no implementado a propósito**. Medido: 433 decisiones de IA en una partida = 76 ms en total (máx. 20 ms), así que no bloquea la interfaz; un worker obligaría a mover el motor entero fuera del hilo principal sin ganancia medible.
- `app/tests/ui_full_game.py`: partida completa en navegador (modo `?demo=1&rounds=1`, ambos bandos con IA, clics reales en menú/preparación/avisos). Resultado: 56 avisos aceptados, resumen y resultado finales, 0 errores (~20 min con render por software).

## Lote v1.7 (14-dic-2026) — auditoría frente al registro de cambios oficial v1.7 (9-dic-2026)
Fuente guardada en `docs/sources/update_log_v1.7_2026-12-09.txt`. El motor y `units_db.json` estaban basados en el texto del 6-dic.

**Violaciones reales corregidas (motor)**
- 24.18 [IGNORES COVER] no anula Stealth (terrain.js/combat.js; test lote_stealth_all actualizado).
- Super-heavy Walker opción Mobile: 1 en D6 = D3 heridas mortales (no battle-shock), salvo Titanic Strides (pendiente de su texto).
- 18.05 Desembarco de emergencia: dentro de 3" del transporte si es posible (validación y IA).
- Orks «Da Boss»: sin PC si el Warlord está destruido.
- [RAPID FIRE D6+3 / D3] (8 armas: Knights, Helbrute, Frag cannon…) no se interpretaba y nunca daba ataques extra: ahora se tira el dado (el +3 no es modificador) y se ofrece Command Re-roll (FAQ v1.7). Test lote_rapidfire_d6.
- Take to the Skies en movimientos de CARGA no estaba implementado: ahora se declara antes de tirar y resta 2" a la distancia máxima (FAQ: tirada 9 → 7"); los modelos vuelan. Test lote_skies_charge.
- Desperate Escape: «supera automáticamente el test» (Ceramite Sledgehammer, Imperious Advance, etc.) ahora salta las tiradas de peligro pero NO la tirada de battle-shock (FAQ v1.7).
- Strategic Commander: +1 PC al inicio de ronda si el Warlord con la habilidad sigue vivo.
- Tactical Leader (−1 PC una vez por ronda al objetivo de un ardid básico) y Defiler (Overwatch/Counteroffensive −1 PC) en strat.js (sin test directo aún).
- El repo no era autónomo: faltaba `missions/missions_exact.json` (ahora incluido).

**Erratas de datos aplicadas** (`tools/errata_v17.py`, idempotente): 220 cambios en perfiles de armas, BLAST numerado, claves, 127 unidades con Strategic Commander. Test `lote_errata_v17`.

**Pendiente / no verificado**
- «Close Combat Weapon S5» de Heretic Astartes: el registro no indica unidad → no aplicado.
- Tactical Leader: sustitución del texto de habilidades antiguas en las fichas; Strategic Commander concedido por destacamento (Necrons, Houndpack Lance); Stealth solo contra >12"; textos de ardides/mejoras/destacamentos de facciones.
- Unidades no encontradas: Acastus Knight Aterius (Chaos e Imperial).
- FAQ de núcleo sin revisar: Desperate Escape, Replacing One Model, Heroic Intervention tras rapid disembark, Upgrades vs enhancements, Rapid Fire D6+3, Fight on Death antes de Deadly Demise, snap shooting, etc.
- Secciones 14.04+ y 16–25 línea a línea.
- El bundle `app/www/engine.bundle.js` NO se ha regenerado (no se encontró el script de empaquetado en esta sesión).

## Automatización (14-dic-2026)
- `sh tools/audit_all.sh [partidas] [semillas]`: (1) oráculo IA vs IA con semillas distintas, (2) suite de tests contra `tools/known_failing_tests.txt` (solo los fallos NUEVOS cuentan), (3) erratas v1.7 aplicadas (`tools/errata_v17.py --dry` debe dar 0 cambios), (4) bundle de la app al día. Código de salida 1 si algo falla.
- `sh tools/build_bundle.sh`: regenera `app/www/engine.bundle.js` (esbuild, global WH40K) y el manifiesto.
- `python3 tools/errata_v17.py`: aplica el registro de cambios a `units_db.json` y `detachments_raw.json` y regenera `docs/AUDIT_V17_PENDING.md` (cambios de texto aún sin implementar en el motor).

## Lote v1.7 (2): implementado
- Tactical Leader en 37 fichas (test lote_tactical_leader); las habilidades antiguas sustituidas (Sacred Command, Spy Network, Dark Destiny, One Head Looks Forward, Will of the Hive Mind…) ya no existen en los datos; los tests que las usaban inyectan el texto antiguo para seguir probando la mecánica.
- Stealth solo contra tiradores a más de 12" (flag `stealthFar`, terrain.hasCover): Skitarii Hunter Cohort, Recon Element, y «shrouded» (Venomthropes, Prince of Darkness, Glamour of Tzeentch). Shadow Legion/Penumbral Puppetry: el motor nunca interpretó esa habilidad (pendiente).
- 18.04 Tactical Disembark: obligatorio si hay colocación posible (búsqueda voraz `tacticalFeasible`); antes se elegía siempre Tactical sin comprobar.
- Secciones 18 (embarque/desembarque) y 20 (reservas estratégicas) revisadas frase a frase; 19, 21–25 pendientes.

## Lote v1.7 (3): secciones 19–23
- 19.03 (FAQ): unitKeywords de una unidad adjunta ignora componentes sin modelos vivos (test lote_attached_kw).
- 21 Surge, 22.05 Plunging Fire, 23 Aircraft revisadas frase a frase; corregido FLY por modelo (modelKw) en melé contra AIRCRAFT.
- Pendiente: secciones 24–25 y textos de facción de docs/AUDIT_V17_PENDING.md.
- Sección 24.01–24.27 revisada frase a frase (duplicadas, ANTI, BLAST, CLEAVE, DEVASTATING con un modelo por herida crítica, MELTA, ONE SHOT, INFILTRATORS…): sin discrepancias nuevas. Pendiente: 24.28–24.34 y sección 25 (muster).
- 24.28.01 Precision + Devastating Wounds: los mortales se aplican primero al grupo CHARACTER elegido, también cuando no hay tiradas de salvación (test lote_prec_dev). 24.29–24.39 y 25 revisadas por texto; pendiente comprobar límites de muster (DP, límite de unidades/mejoras) contra roster.
- Sección 25 (muster): validateRoster ahora valida los DP de los destacamentos (ctx.detachments) y que no se repitan (test lote_muster_dp). Ya cubiertos: puntos, límite de unidades (x2 BATTLELINE/DEDICATED TRANSPORT, EPIC HERO 1), límite de mejoras, Warlord, Support adjunta (24.34). Nota: 48 destacamentos sin dp en detachments_raw.json no suman.
- v1.7 Ion Aegis/Infernal Aegis (FNP 6+ aura, test lote_ion_aegis).
- v1.7 Runes of Fortune (-1 a la carga, test lote_runes_fortune); errata_v17.py ya no arrastra el texto de la entrada siguiente («Replace this ability with»).
- v1.7 Yvraine Herald of Ynnead (repite impactos y heridas de 1, test lote_yvraine); errata_v17.py: corta textos en la comilla de cierre y reconoce «Codex Supplement:»; limpiado texto arrastrado en 14 Tactical Leader.
- v1.7 Lion El'Jonson: invulnerable 4+ y The Emperor's Shield (-1 herir si S>T + 3+ invulnerable una vez por batalla/ejército; mods.invOnce en attack.js; test lote_emperors_shield).
- v1.7 Vyper Harassment Fire (normal D6" tras disparar, sin carga; test lote_harassment_fire).
- v1.7 Starfangs Hallucinogen Grenades (hallucinating: −6" alcance, mín. 6"; test lote_hallucinogen; lote_abil_a adaptado).
- v1.7 Dark Angels: Lion pierde The Watchers; DARK ANGELS→ADEPTUS ASTARTES en Bodyguard, Primarch (Martial Exemplar/No Hiding) e Icon of Old Caliban (test lote_dark_angels). Pendiente en DA: The Deathwing 1st bullet (Terminator units excl. Deathwatch Terminator Squad).
- v1.7 A Class of Their Own (Acastus Knights sin mejoras; muster reconoce «cannot be given an enhancement»; test lote_class_own). Pendientes: se filtran las altas de Strategic Commander ya implementadas.
- v1.7 Starweaver Acrobatic Escape (+1 peligro en desembarco de emergencia) y Parting the Veil 1 CP (catálogos de estratagemas; test lote_acrobatic).
- v1.7 Grinding Line-breaker (Goliath Rockgrinder): Crushing Impact −1 CP una vez por fase y unidad (strat.js: perPhase por «(Once per phase, per unit)»; test lote_line_breaker).
- v1.7 Commissar Graves: Rush Them! (+1 avance/carga), Mechanised Spearhead a 12", keyword COMMISSAR (test lote_rush_them). Pendiente: Vox-net (emitir Orden a 12"). The Deathwing 1st bullet: la regla de ejército Dark Angels no está representada en los datos (no se puede aplicar).
- v1.7 Achilles Ridgerunners Crossfire: ahora se elige la unidad que fue OBJETIVO de sus armas a distancia (no la impactada) (test lote_crossfire_target). Spotter y Survey Augur no están en los datos (son de wargear/enhancement): pendientes.
- v1.7 Bastions of Tyranny / Annihilate the Unworthy: +1 a impactar si el objetivo está por debajo de su fuerza inicial (antes: battle-shocked). Test lote_annihilate.
- v1.7 Drukhari: Exacting Cruelty / Contracted Harvest / Darkest Artifice: +1 F en melé tras cargar; Darkest Artifice +2 R a CRONOS/TALOS; Contracted Harvest Sustained Hits 1 a distancia (no MONSTER/VEHICLE). Test lote_drukhari_det.
- v1.7 Traitoris Lance / Paragons of Terror: al inicio de la ronda 1 todas las habilidades Dread quedan activas (sin elección). Test lote_dread adaptado.
- v1.7 Houndpack Lance / Marked Prey: fase de mando eliges hasta una enemiga (opcional) hasta fin de turno; al ser elegida para atacar, unidad WAR DOG elige [LETHAL HITS] o [SUSTAINED HITS 1] contra ella. errata_v17 ya no arrastra el bloque KEYWORDS del registro. Test lote_marked_prey.
- v1.7 Hunting Warpack / Scenting Fear: cada WAR DOG elige una enemiga visible a ≤24" → scented (+3" detección, hasta tu siguiente fase de Disparo: duración no indicada, se usa la de las demás reglas de marcado). HDR del script reconoce «Update to Existing Errata». Test lote_scenting_fear.
- v1.7 Helhunt Lance / Masters of the Pack: basta UN modelo WAR DOG dentro del alcance del Aura (antes dos). Test lote_masters_pack.
- v1.7 Biosanctic Broodsurge / Hypermorphic Fury: tras cargar, [SUSTAINED HITS 1] cuerpo a cuerpo hasta fin de fase (antes +1 A). Verificado además que Contracted Harvest no duplica Sustained Hits (RULES a medida + texto fusionados, valor 1). Test lote_hypermorphic.
- v1.7 Hearthfyre Arsenal / Optimal Application: 1 YP por objetivo controlado fuera de tu zona (sin tope ni Strategists); BRÔKHYR/IRONKIN STEELJACKS/ARKANYST EVALUATOR repiten impactos de 1 siempre; LEAGUES OF VOTANN gastan 1 YP al ser elegidos para disparar. Test lote_optimal_application (lote37 legacy sigue en known_failing).
- v1.7 Persecution Prospect / Assailed From Every Angle: solo HERNKYN tienen Guerrilla Adepts (tras disparar eliges una unidad enemiga alcanzada → assailed, hasta tu siguiente fase de Disparo); LEAGUES OF VOTANN: [IGNORES COVER] a distancia contra ella (vía tgt._icf); eliminados restricción de objetivo y pinned. Pendiente: textos de Surgical Saboteur, Writ of Acquisition y Dispersed Formation. Test assailed reescrito.
- v1.7 Auxiliary Cadre / Integrated Command Structure: prey-marked a ≤24" (antes 12"); Localised Stealth Projectors a ≤9" (antes 6") y fuente también PATHFINDER TEAM. errata_v17 ya no duplica la línea 'This detachment has the … tag'. Test lote_integrated_command.
- v1.7 Designation Force / Designated Targets: Signal Flares a 24" (antes 12") + Enemy Position Identified (1/fase por ejército): IGNORES COVER de las unidades ASTRA MILITARUM a distancia vs una enemiga visible a ≤18" de un SCOUT SENTINEL/AM INFANTRY SMOKE, hasta fin de fase (duración supuesta). Test lote_designated_targets.
- v1.7 Abhuman Auxiliaries / Absolutist Principles y Bridgehead Strike / Fire Zone Purge: Enemy Position Identified (COMMISSAR/RATLINGS y TEMPESTUS COMMAND SQUAD), función común epiInstall (también Designation Force); errata_v17 paso 6c añade el texto a los datos. Test lote_epi. Pendiente: Strategic Commander de Necrons NEKROSOR AMMENTAR (Annihilation Protocol, Cold Fervour).
- v1.7 Necrons Annihilation Legion / Cursed Legion: NEKROSOR AMMENTAR tiene Strategic Commander (flag al inicio de batalla; +1 CP/ronda si es WARLORD). Iron Hands Medusa's Wrath / Methodical Brutality: eliminado el efecto secundario (+1 a herir VEHICLE) en datos y catálogos. Test lote_nekrosor_sc.

- v1.7 Primus · Cult Demagogue: errata retirada, vuelve a «re-roll the Hit roll» (unitabil.js + errata_v17.py 5i; test lote_cult_demagogue). Auditoría OK.

- v1.7 Asuryani Star Engines: vuelve al Codex (VEHICLE, Normal move, +D6+1" a M hasta fin de fase); test lote_star_engines. Auditoría OK.

- v1.7 Helhunt Lance · Aspect of the Beast: ahora aura 9" (WAR DOG repiten 1s para herir); DOMINION ya era correcto (falso pendiente). Test lote_aspect_beast. Auditoría OK.

- v1.7 ASSIGNED AGENTS (varios destacamentos: ya permitido; test lote_assigned_agents_det) y Commissar Graves Vox-net (Órdenes a ≤12"; test lote_vox_net). Auditoría OK.

- v1.7 Wave Serpent Transport: 12 AELDARI INFANTRY, sin JUMP PACK, sin YNNARI salvo ASURYANI/YVRAINE/THE VISARCH (roster.js parseCapacity + errata 5j); test lote_wave_serpent_transport. Auditoría OK.

## Cierre auditoría v1.7 (14-dic-2026)
Pendientes que NO se pueden implementar con exactitud por falta de texto fuente en los datos (documentados en docs/AUDIT_V17_PENDING.md):
- Dark Angels «The Deathwing», 1er punto («Terminator units (excluding Deathwatch Terminator Squad)»): la regla no existe en los datos del repo (ni su texto original); hace falta el texto del Codex Supplement.
- Achilles Ridgerunners, Spotter y Survey Augur: textos nuevos sin ficha equivalente en los datos.
- Hipótesis de duraciones asumidas: Assailed From Every Angle, Scenting Fear, Enemy Position Identified (hasta próxima fase de Disparo / fin de fase).

## Cierre completo v1.7 (15-dic-2026): pendientes resueltos con fuentes oficiales
- Dark Angels · The Deathwing / The Ravenwing (reglas de ejército; fuente wahapedia 11ª + errata del log): DEATHWING = TERMINATOR (excl. DEATHWATCH TERMINATOR SQUAD), Bladeguard/Sternguard/Vanguard JP, Land Raiders, Repulsors y DREADNOUGHT; RAVENWING = MOUNTED y VEHICLE FLY. Faltaban DREADNOUGHT y VEHICLE FLY en el motor (armyrules.js; test lote_deathwing_rule).
- Achilles Ridgerunners · Spotter / Survey Augur (textos del log v1.7): nuevo mecanismo de equipo opcional por modelo (`roster.makeUnit(..., {gear:[...]})`, `x.gear` en las listas, selector en setup.js); test lote_ridgerunner_wargear. Sin equipo elegido no hay efecto (flare launcher por defecto).
- `docs/AUDIT_V17_PENDING.md`: 0 pendientes.

## v1.7 — estratagemas y mejoras (script `tools/errata_v17_strat.py`)
- Textos oficiales del registro v1.7 aplicados en `stratagems_11e.json`, `data_stratagems_11e.json` y `detachments_raw.json` (20 estratagemas y 11 mejoras; renombradas: Archdisruptor Darts, Sacrificial Sloughskin, Subdermal Cysts, Prelude Performer, Enhanced Senses).
- Motor: parsers nuevos (Unleash The Lions con CHARACTER y habilidades de una vez por batalla, MOBILE, Unwavering Accuracy con 1 YP, Close-Range Shoot-Out, Archdisruptor Darts, +1 AP y S), ventanas `movement.ownMoveSelected` (normal) y `charge.afterMove`; Flush The Quarry 9"; Merciless Fusillade sin restricción de objetivo; duración por defecto = fase (reconRule, Persecution Prospect).
- Mejoras v1.7 implementadas en `detrules.js` (ENH_BESP/patrones) y `armyrules.js`: Drill Commander, Malevolent Heraldry (−1 Ld ⇒ −1 al battle-shock), Enraged Reserves 2+, Labyrinthine Cunning, Writ of Acquisition, Surgical Saboteur (assailed), Graviton Vault (suppressed), Soul Link, Enhanced Senses, Prelude Performer, Talons of the Sire, Mantle of Elders. Deathwatch Allies validado en `muster.js`.
- Tests: `lote_strat_v17`, `lote_enh_v17`, `lote_deathwatch_allies`.

## v1.7 — reglas de ejército y varios (segunda pasada de cobertura)
- Harbingers of Dread: rondas 1.ª, 2.ª y 4.ª; 2D6 repitiendo duplicados/ya activas; Malevolent Heraldry ya no repite dados (ahora aura −1 Ld).
- Cult Ambush: vuelve el sistema de Resurgence points (6/10/14 + 2 de «Deeds That Speak to the Masses») con la tabla v1.7; marcador a >8"; las unidades en Cult Ambush pueden entrar por Strategic Reserves también en tu primer turno. (Sustituye la variante D6 5+ del Faction Pack 1.0, anterior.)
- Power from Pain: 2 Pain tokens al inicio de la batalla. Code Chivalric: 1 CP (2 CP si Deed/Quality aleatorios). Flow of Magic: repetir 1s; +1 a herir EN SU LUGAR si el modelo (no VEHICLE) está wholly within. Obsessive Ruthlessness (BS y WS). 09.07.02: con habilidad de atravesar todo tipo de modelos no hace falta Desperate Escape para atravesar enemigos.
- Verificados sin cambios: Voice of Command 3.er párrafo, Tactical Leader (Ursula Creed), Grinding Line-breaker (regex genérico de strat.js).
- Sin implementar (no hay mecánica que lo use): regla 01.02.06 «dividir una unidad en dos mitades» (solo aplica a reglas que dividan unidades en dos).

## Oráculo B (engine/audit/oracle_b.js) — segundo oráculo independiente
Método distinto al oráculo 1: no recalcula tiradas, sino que comprueba **invariantes de estado** por instantáneas (fin de fase, tras cada movimiento/set up) y una prueba **metamórfica** (misma semilla ⇒ mismo resultado). Fuente: `docs/literal/core_rules_11e.txt`. Uso: `node audit/oracle_b.js <partidas> <semilla>` (`ROUNDS`, `PTS`, `DET=0`).
- B-OVERLAP / B-OVERLAP-SELF / -MOVE / -SETUP: peanas circulares no se solapan (03.01; 03.02.x «place one model on top of another»); B-BOARD: dentro del tablero.
- B-GHOST / B-WOUNDS / B-UNIT / B-GROW: modelos con 0 heridas destruidos y fuera del campo, heridas ≤ W, unidades sin modelos fuera del campo, nunca más modelos que la fuerza inicial.
- B-SHOCK / -CLEAR / -FAIL: 08.03 el jugador activo hace una tirada por cada unidad battle-shocked o a ≤ mitad de fuerza (01.02.01: 1 modelo → heridas; ≥2 → modelos); aprobar quita el estado, fallar lo pone.
- B-CP-GAIN / B-CP: +1 Core CP exacto para ambos jugadores al ganar Core CP; PC nunca negativos.
- B-SHOOT-ONCE / B-SHOOT-FB / B-FIGHT-ONCE / B-FIGHT-ELIG: una selección por unidad y fase; tras Fall Back no se dispara salvo regla expresa (09.07); combate solo si enzarzada (ahora o al inicio del paso) o cargó (12.01).
- B-INGRESS-*: ingreso a >8" de enemigos, ≤6" de un borde y desde la ronda 2. B-DETERM: determinismo por semilla.
**Hallazgos reales corregidos:** (1) `validateSetUp` no comprobaba solape entre modelos de la propia unidad (Raveners, Tzaangors, Ophydian Destroyers acababan con peanas superpuestas al entrar de reservas); (2) las unidades que se retiraron (Fall Back) eran seleccionables para disparar (disparaban sus triggers de «seleccionada para disparar»); ahora no lo son salvo regla expresa; (3) los modelos retirados por falta de coherencia (fin de turno) seguían con `onBattlefield=true`; (4) la IA se caía con la opción centinela «— ninguna —» en `selectEnemyUnit` (Malevolent Arcing).
**Mutaciones comprobadas:** +2 CP (24 B-CP-GAIN), sin comprobación de solape en set up (B-OVERLAP-SELF 22), disparo tras Fall Back permitido (B-SHOOT-FB).
**Lote final:** 100 partidas a 5 rondas (semillas 101–501) + 48 a 3 rondas: sin violaciones.

## Oráculo C (engine/audit/oracle_c.js) — tercer oráculo: analítico/estadístico
Método distinto a los oráculos 1 y B: **modelo de referencia analítico** (valores esperados exactos derivados del texto de 05.01–05.04, 06.02, 06.03 y 24.x) contra **Monte Carlo de la tubería real de ataque** (`attack.resolveAttackDice`) con perfiles aleatorios (BS, S, AP, D fijo/D3/D6, modificadores ±, críticos 4+/5+, Lethal, Sustained, Devastating, Torrent, Twin-linked, repeticiones, FNP, invulnerables). Criterio: |z| ≤ 5 sobre ~6000 comprobaciones. Uso: `node audit/oracle_c.js <semilla> <perfiles> <ensayos>`.
- C-DICE: χ² de d6, d3, 2D6, D6+1, 2D3. C-ATK-{HITS,WOUNDS,SAVED,DAMAGED,LOSS}: impactos, heridas, salvaciones, daños y heridas perdidas esperados.
- C-ALLOC-*: un solo modelo herido a la vez, el exceso de daño se pierde (05.04). C-MORTAL-*: orden de asignación de mortales (06.02). C-HAZARD: fallo en 1-2 (06.03).
- C-WPN-*: parámetros y nº de ataques derivados de las habilidades de arma (Blast X, Rapid Fire X, Melta X, Heavy, Lance, Torrent, Lethal/Sustained/Devastating con palabras clave, Twin-linked, Anti-X Y+ incl. exclusiones) con 400 armas sintéticas por ejecución.
**Hallazgo real corregido (grave):** `combat.attackParams` leía `abil.LETHAL`, `abil.SUSTAINED` y `abil.DEVASTATING`, pero los datos y `weapons.js` usan «LETHAL HITS», «SUSTAINED HITS» y «DEVASTATING WOUNDS»: las habilidades de arma [LETHAL HITS], [SUSTAINED HITS X] y [DEVASTATING WOUNDS] de los perfiles NUNCA se aplicaban (solo las concedidas por estratagemas/efectos). Test de regresión `lote_wpn_names`.
**Mutaciones comprobadas:** salvación `>` en vez de `≥` (11 violaciones C-ATK), Sustained Hits +1 (49), Lance sin efecto (84 C-WPN-LANCE).

## Censo de cobertura (estratagemas y destacamentos)
- `node tools/census_estratagemas.js`: estratagemas vigentes cuyo texto deja frases sin parsear (25 de 1125); las 25 tienen lógica a medida (strat_catalog/detrules/armyrules/combat). 
- `node tools/census_destacamentos.js`: destacamentos vigentes sin regla (5, todos variantes de nombre) o con frases pendientes del parser genérico (20; todos con implementación a medida). Hueco real corregido: Shadow Masters (Phobos Shadow Force) opción «Or:» mover D6" tras disparar (`test/lote_shadow_masters.test.js`).

## Oráculo D (terreno, visibilidad y cobertura)
`node engine/audit/oracle_d.js <semilla> <ensayos>`. Casos construidos con geometría propia a partir del texto literal: 13.10 Obscuring (losa que cruzan todas las líneas; exclusión de las áreas donde está uno de los modelos), 13.09 Hidden (15", disparo este turno/anterior/hace 2, detección 21"/12", solo INFANTRY/BEASTS/SWARM, errata: solo áreas con light/dense), 13.11.01 Gone to ground (−3"), 13.11 Solid (huecos ≤3" bloquean, >3" no; frontera 2,95"/3,1"), 13.08 Cobertura (every model, INFANTRY en área, no totalmente visible, Ignores Cover), 01.04.01 «within» = cualquier parte de la peana, simetría de visibilidad. Mutaciones detectadas: inArea solo-centro, detección 16", Solid 2"/4", gone to ground −2"/0, cover `some`, sin exclusión de área, hidden sin errata.
**Corrección que destapó:** `terrain.inArea` usaba solo el centro del modelo; 01.04.01 dice que un modelo está «within» si cualquier parte de su peana lo está (afecta a cobertura, hidden, obscuring y misiones).
**Sin verificar aún:** Plunging Fire con alturas reales, escalada/movimiento vertical (13.06), Boarding Actions (walls/hatchways).

## Oráculo E (control de objetivos y secundarias)
`node engine/audit/oracle_e.js <semilla> <ensayos>`. Parte 1 (14.01–14.03 + FAQ): nivel de control = suma de OC (battle-shocked = 0, OC 0 no controla), objetivo de terreno = cualquier parte de la peana dentro del área (01.04.01), marcador de 40 mm con 3" horizontales / 5" verticales, empate sin asegurar → nadie, asegurado se mantiene sin unidades y en empate y se pierde con nivel mayor, unidades «controlling», el OC cuenta en todos los objetivos a su alcance. Parte 2 (partida real, `secondaries.evalSec`): Centre Ground (3"/6"), Engage on All Fronts (cuadrantes, >6" del centro), Display of Might, Defend Stronghold, Secure No Man's Land, Assassination y Bring It Down (W=3/4/9/10, bajas propias, solo este turno).
**Correcciones que destapó:** `terrain.inRange` de objetivos de terreno usaba solo el centro (ahora cualquier parte de la peana, 14.02 + 01.04.01).
**Censo de misiones:** las 18 secundarias vigentes y todas las primarias están automatizadas (308 mensajes de puntuación en partidas reales, 0 «sin automatizar»); las 14 condiciones nulas son variantes antiguas excluidas en `secondaries.KEYS`.
**Sin verificar aún:** puntuación de las demás secundarias (Behind Enemy Lines, Outflank, Beacon, Tempting Target, Burden of Trust, Cleanse, Plunder, Forward Position, Overwhelming Force, No Prisoners, A Grievous Blow) y las primarias carta a carta (solo cubiertas por el oráculo 1).

### Oráculo E, partes 3 y 4 (secundarias y primarias de extremo a extremo)
- Parte 3: puntuación de cada secundaria vía `missionEndOfTurn` (PV, máximos por carta, topes 15/ronda y 45 total, 20 por carta Fixed, Outflank/Beacon/Defend Stronghold, etc.).
- Parte 4: las 25 primarias × rondas 1–5 × ranuras (fin de tu mando, fin de tu turno, turno del rival, fin de batalla); cada texto de condición reimplementado aparte. Cobertura: toda condición de primaria tiene evaluador independiente (E-PRIM-COVER).
- Fallos reales corregidos: Defend Stronghold se roba obligatoriamente en ronda 1; Cleanse exige «controlling»; primarias con «OR» puntúan la mejor alternativa (antes la primera cumplida); en la 5ª ronda «fin de fase de mando / fin de turno» puntuaba dos veces; `NET.makeInit` descartaba `primary`.
- Mutaciones detectadas: OR peor, doble ronda 5, anyTurn del rival, command en ronda 5, home incluido. (Mutación «cumulative sin condición» equivalente: las condiciones cumulative son subconjuntos de la previa.)
- Test de regresión: `engine/test/lote_primary_or.test.js`.

### Oráculo F (decisiones del jugador: popups)
- F-REG: toda decisión `.ask('kind')` del motor tiene popup (`engine/asks.js`) o manejo propio en `ui.js` (excepciones documentadas: placeReturnedModel, scoutSetUp = colocación sobre el tablero; selectWeapon sin llamada).
- F-DESC / F-SYN / F-ANS: con payloads reales de partidas IA vs IA y payloads sintéticos de cada llamada: título legible, etiquetas legibles, opciones no vacías y respuesta de la IA dentro de las opciones del popup.
- Hallazgo real: 40 decisiones opcionales del jugador (Command Re-roll, repetir avance/carga, Lethal Hits, modo heroico, retirada ordenada/desesperada, orden de asignación, Precision, desembarco, estratagemas con opciones, etc.) se resolvían en silencio con el valor por defecto al jugar un humano; ahora salen como popup.
- Pendiente: colocación sobre el tablero (placeReturnedModel, scoutSetUp) y que la IA decida las 34 decisiones sin rastro en `ai.js` desde el autoaprendizaje en vez de valor por defecto.
- IA: las decisiones del registro `asks.js` sin caso propio en `ai.js` ahora se eligen por autoaprendizaje (`pick('ask:<kind>')`), con el valor por defecto del motor solo como prior (+0.15). Test: `engine/test/lote_ai_generic_ask.test.js`.

### Censo de habilidades de unidad (tools/census_habilidades.js)
- Instala las habilidades de todas las unidades 11e: 2371 instaladas, 45 omitidas (6 distintas). `docs/habilidades_11e_pendientes.json` está OBSOLETO (la mayoría se instalan por patrón, no por nombre).
- Omitidas restantes: Tactical Leader (en strat.js), Mechanised Spearhead / Swooping Descent / Grinding Line-breaker (en armyrules/unitabil por evento), Loyal Protector y A Class of Their Own (restricciones de construcción: ahora validadas en muster.js y excluidas en la asignación de mejoras).
- Daemonforge (Defiler) implementada: repetir heridas de 1 tras Dark Pact.
- FAQ v1.7 (Kasrkin): Warrior Elite se puede usar estando en battle-shock (el motor lo impedía) → corregido; test `lote_warrior_elite_shock.test.js`. Estratagemas Primed and Readied, Flush the Quarry y similares se parsean sin frases pendientes (censo).
- Colocación en tablero con popup: modelos que regresan (validados: tablero, sin solapar, coherencia ≤2") y Scouts.

### Dudas abiertas resueltas con fuentes de internet (wahapedia 11e, Warhammer Community, 15-dic-2026)
- Maleceptor: el «(15) cannot target that unit with stratagems» de su página es la regla de battle-shock (Shadow in the Warp), no una duda propia; su FAQ (Encephalic Diffusion tras destruirlo a mitad de ataques) coincide con el motor.
- Fellhammer Siegecraft: texto implementado (−2 a la tirada de carga, no acumulable) en `effects.js`.
- Crusher Stampede (Enraged Behemoths): texto oficial coincide con la implementación.
- Grinding Line-breaker (Goliath Rockgrinder): texto de wahapedia 11e v1.1 sin el −1 por battle-shock que cita una web de terceros; se mantiene el texto de wahapedia.
- Acastus (Asterius/Porphyrion): palabras clave FRAME y CHARACTER ya correctas (CHARACTER por errata v1.7).
- Surge move: FAQ «no hay que moverse la distancia máxima, sino terminar lo más cerca posible del surge target» ya implementada (`phase_misc.js surgeMove`).
- Pendiente de texto fiable: estratagemas Drukhari concretas y Masters of the Pack (no hallado en línea; ambas se parsean sin frases pendientes en el censo).

## Contraste con el repositorio de estratagemas de TTS (freddie316/tts_stratagems, 12-dic-2026)
Fuente: repositorio que usa el mod «40k Stratagems – Trazyn's Tesseract of Tactics» (carpeta `11e`, 1419 cartas PNG). Se descargó con sparse-checkout, se pasó por OCR (`tools/ocr_tts_stratagems.sh`) y se comparó con `engine/stratagems_11e.json` y con `wahapedia_lit.json` (`tools/cmp_tts_stratagems.py`). Excluidas las carpetas `Deprecated`.
- ~1175 cartas comparables: 1007 coinciden con el motor; 153 difieren de la carta pero el motor coincide con Wahapedia 11e literal (ruido de OCR, mayúsculas/espacios, «AP» vs «armour penetration»).
- 11 cartas difieren del motor pero coinciden con Wahapedia (texto previo a las erratas v1.7): el motor ya aplica el errata oficial del log v1.7 (Double-Cross, Shambling Wall, Methodical Brutality, Merciless Fusillade, Urgent Metamorphosis, Photon Grenades…). Fecha del log oficial 9-dic prevalece sobre la transcripción del repo.
- 4 cartas «Realspace Raiders» del repo (Alliance of Agony como estratagema, Prey on the Weak, Quicksilver Reactions, Strike and Fade) no existen en Wahapedia 11e ni en el log; el motor mantiene Eager for the Kill, Fighting Shadows, Raid and Fade, Instinctive Spite y Dark Harvest (Wahapedia 11e).
- Resultado: sin cambios en el motor. No se halló ninguna estratagema 11e del repo que falte o difiera de las fuentes oficiales.

## Cobertura, barrido por unidades, mutaciones y límites exactos (2026-12-15)
- **Cobertura de código** (c8 sobre los 6 oráculos): 56,1 % de líneas / 65 % de ramas. El núcleo (attack, combat, fases, misiones, secundarias) ya estaba al 85–97 %; lo no ejecutado eran las habilidades de unidad (`unitabil.js` 37,6 %), porque solo corren si esa unidad sale en la partida.
- **Barrido por unidades** (`tools/sweep_units.js`, `FORCE=` en `audit/main_audit.js`): cada una de las 1488 datasheets no-Legends sale al menos una vez (líderes con una unidad que puedan liderar) en una partida IA vs IA con el oráculo 1. Resultado: 0 violaciones reales. Cobertura tras el barrido: **79,5 % líneas / 79,8 % ramas** (`unitabil.js` 83,3 %). Avisos esperados: 6 aeronaves cuyo coste solo ya supera el 50 % del límite de 600 pts (regla de reservas estratégicas, correcta; con 2500 pts pasan).
- **Falsos positivos del oráculo 1 corregidos** (CONS/PUN): la atribución de la destrucción no veía el daño sin salvación (Devastating Wounds, p. ej. Vindicare Assassin); ahora usa la última herida del traceado como respaldo.
- **Mutaciones** (`tools/mutation_run.py`, 22 reglas, opción `--suite` para incluir los tests): 15 detectadas por algún oráculo (heridas, impactos, críticos, CP, coherencia vertical/total, empate de OC, battle-shock, avance, rango de objetivo, OC…). Huecos hallados y cerrados con `test/lote_limites_regla.test.js`: media fuerza vs. por debajo (M07/M17), coherencia de 9" (M09) y surge move en battle-shock (M16). Equivalentes: M08 (el segundo test de 2" por contigüidad ya lo impone), M12 (battle-shock ya impide cargar) y M18 (con W impar nunca se da la igualdad).
- **Ejemplos del reglamento como tests**: ya cubiertos por `unit.test.js` (media fuerza, adjuntas, liderazgo, coherencia), `rules.test.js` y el oráculo C (Blast, Cleave, Melta, Rapid Fire, Sustained, Anti, DW). Añadidos los límites exactos.
- Sin hacer (requieren a una persona): partidas con alguien que conozca el juego; segunda implementación (los mods de TTS de 40K no traen scripts de reglas: el de ForceOrg es un Lua vacío).


## Oráculo G: escenarios dirigidos raros (2026-12-15)
`engine/audit/oracle_g.js <semilla> <casos>` fuerza a mano lo que las partidas IA casi nunca generan:
- **G-EMB (18.03, 18.05, 24.08, 06.03)**: transporte destruido con 1–3 unidades embarcadas (con y sin líder), entorno vacío o abarrotado de 3–9 unidades enemigas, tiradas de peligro dirigidas (ninguna / todas / mezcla de 1-2). Comprueba: nadie queda embarcado (G-EMB-1), battle-shock y sin carga tras desembarcar (3), modelos totalmente a ≤6" del transporte (4), sin solapes (5), conservación de modelos (6), heridas mortales por peligro en unidades W1 (7), sin enganche cuando hay sitio (8) y aviso al jugador (9). Deadly Demise se contempla como causa legítima de bajas.
- **G-OBJ (14.02/14.03)**: 3–5 objetivos a la vez con empates múltiples, OC 0 y objetivos asegurados; cálculo independiente del nivel de control (distancia de peana a marcador de 40 mm ≤ 3").
Hallazgos corregidos en el motor: (1) la unidad aniquilada por las tiradas de peligro quedaba con `location='embarked'` (ahora `'gone'`); (2) la IA solo probaba 160 colocaciones al azar y, si fallaba, el motor destruía una unidad que sí tenía hueco: se añade una búsqueda sistemática en anillos alrededor del transporte (`ai.js planSetUp`).
Mutación: quitar battle-shock tras el desembarco de emergencia → detectado. Ampliar 6"→9" en `near` → equivalente con la IA (su planificador ya coloca a ≤6"; la regla la hace cumplir la validación en el jugador humano).
Falsos positivos descartados del oráculo: peanas ovaladas (`len`) y Deadly Demise matando a unidades recién desembarcadas.


## Casos pendientes atacados (2026-12-16)
- **Masters of the Pack (Helhunt Lance)**: verificado. El registro oficial v1.7 (9-dic) dice «una o más» unidades/modelos WAR DOG a alcance del aura; `wahapedia_lit.json` (6-dic) decía «dos o más» y es más antiguo. El motor exige >= 1 (`unitabil.js`). Sin cambios.
- **PLUNDER (territorio)**: la regla no define cuándo un área de terreno está «within» un territorio; se aplica 01.04.01 (dentro = cualquier parte). Equivale a no tener ningún vértice del polígono del lado del territorio propio (exacto para cualquier polígono frente a un semiplano). 170 combinaciones área/jugador de los 51 layouts cruzan la frontera, así que esta lectura importa. Pendiente de confirmación por FAQ.
- **01.02.06 Splitting Units**: implementado. Las mitades quedan lo más iguales posible, con fuerza inicial = sus modelos; los mismos modelos solo se dividen una vez (`flags.splitOnce`, comprobado en todos los candidatos: Venom, Immolator, Combat Squads, Old Greymanes, Taktikal, Let Loose The Wolves). Corrección real: tras dividir una unidad con líder adjunto, cada mitad conserva solo los componentes con modelos en ella (antes ambas heredaban las palabras clave del líder). Test: `lote_split_unit.test.js`.
- **22.05 Plunging Fire**: `terrainSectionHeight` no se asignaba en ningún sitio, así que el bono por altura nunca se activaba; ahora se deriva de la altura `z` del atacante (>= 3"). «A nivel del suelo» del objetivo con tolerancia 0,05". Test: `lote_plunging_z.test.js`.
- **13.06 Movimiento vertical**: la distancia vertical sumada es al menos el cambio real de altura (antes se fiaba de `vert` declarado). Sigue sin forzarse «a 1/2" horizontal de la pieza de terreno» (necesita la geometría de cada sección). Test: `lote_vertical_13_06.test.js`.
- **Overwhelming Force / Burden of Trust**: verificados en código. `startInRange` se recalcula al inicio de cada turno para todas las unidades en campo; los guardias se eligen al robar y al inicio del turno, y se limpian al siguiente.
- **Boarding Actions**: implementado solo lo que hay en `boarding.js` (Walls, Hatchways, visibilidad, Engagement Range, pile-in/consolidación, operar Hatchways). Ningún escenario de la app activa el modo. Faltan, sin texto literal disponible: límite de Move 9", sin volar, medición rodeando muros, rango de objetivo 1", Entry Zones, Scouts/Deep Strike, maniobras tácticas, carga solo contra unidades visibles. Necesita el PDF oficial para implementarlo exactamente.

## Boarding Actions 11e (texto literal: `docs/literal/boarding_actions_11e_wahapedia.txt`, 2026-12-16)
Implementado (solo activo con `scenario.boarding`; test `engine/test/lote_boarding_rules.test.js`):
- Measurement: no se mide a través de Walls ni Hatchways cerrados; camino más corto que los rodea, infinito si no hay (`geom.hooks` + `boarding.pathLen`). Deep Strike ignora Walls/Hatchways cerrados al medir.
- Sin FLY, M máx. 9", sin Scouts, rango de objetivo 1" horizontal, los modelos de la propia unidad bloquean visibilidad.
- Form Boarding Squads (10 → 5+5, puntos a la mitad redondeados arriba), Entry Zones (`scenario.entryZones`; despliegue y refuerzos, una unidad por EZ, restricciones de distancia no impiden colocar en EZ), Deep Strike (1 por turno desde la 2ª ronda), Leaders no se unen.
- Tactical Manoeuvres (Secure Site, Set to Defend, Set Overwatch), Overwatch BA (solo 6 sin modificar, crítico solo con 6, 1 vez por turno), Seize/Secured (se pierde solo al inicio/fin de turno), cargas solo contra unidades visibles, BLAST y Benefit of Cover por visibilidad, filtro de estratagemas.
Cerrado (2026-12-16, sin push): reservas ≤ mitad de las unidades y solo DEEP STRIKE; «si no cabe en la EZ, lo más cerca del centro» (`ezCentrePlan`); ataques a distancia solo a modelos visibles + estratagema EXPLOSIVE CLEARANCE; Battlefield Command (componente virtual de Leader, caduca al inicio de tu fase de Mando); máx. 1 modelo devuelto por unidad y ronda (`guardReturns`); solapes con Walls al colocar (`boardingOverlapError`, hallado por el Oráculo H); catálogo BA propio (COMMAND RE-ROLL, BATTLEFIELD COMMAND, COUNTER-OFFENSIVE, INSANE BRAVERY, EXPLOSIVE CLEARANCE); 57 destacamentos BA extraídos literalmente (`engine/boarding_detachments_11e.json`, `docs/literal/boarding_detachments_11e/`), sus estratagemas se ofrecen en partida BA (`strat_catalog.forBoardingDetachment`) y el Boarding Patrol de los 57 se valida desde su texto (`muster.parseBoardingMuster`); 6 mejoras genéricas (Superior Boarding Tactics, Close-Quarters Killer, Peerless Leader, Expert Breacher, Personal Teleporter, Trademark Weapon), máx. 2 CHARACTER no EPIC HERO y la de destacamento solo para su facción. Oráculo H (`engine/audit/oracle_h.js`, paso 1h de `audit_all.sh`).
Resolución de Benefit of Cover en BA: en 11e el cover empeora la BS en el impacto, a nivel de unidad (13.08), por lo que no se puede aplicar tras asignar; «unless fully visible to one or more models in the attacking unit» se evalúa a nivel de unidad (cover si ningún modelo objetivo es totalmente visible para algún atacante).
Avance 2026-12-16 (lotes 10-19, commits locales, sin push): las 77 reglas de ejército/destacamento BA están registradas (`engine/boarding_rules.js`) y los parciales (Methodical Conquest, Unstoppable Swarm, Lithe Killers, Slow Decay, The Emperor Protects) completados; en BA los demás modelos (también amigos) son infranqueables salvo reglas que lo permitan (`flags.baPassModels`). Estratagemas BA con efecto automático: 93/228 (patrones literales al final de `engine/effects.js`); el resto de la lista de abajo sigue pendiente.

Avance 2026-12-16 (lotes 20-43, commits locales, sin push): estratagemas BA con efecto automatizado 123/228 (quedan 105 sin parsear) y mejoras BA automatizadas 48/113 (quedan 65 sin automatizar; por patrón y 24 bespoke registradas con test de registro, sin test en partida). Mecánicas nuevas del motor: ganchos tras mover (`baAfterMoveFns`), mover a través de Walls/Hatchways cerrados (`baGhostMove`), Battle-shock a unidades en Engagement Range (`bs.engaged`), repetir la tirada del nº de ataques (`rrAttCountAll`/`rrAttCountPsy`), salvaciones de 1 repetibles (`saveRr1`).

Huecos que SIGUEN abiertos (no aproximados, sin implementar): (1) efectos de 105 de las 228 estratagemas de destacamento BA y de 65 de las 113 mejoras de destacamento BA no se parsean a reglas (solo se muestra su texto literal; la mejora queda `pending`); lista generada abajo; (2) reglas de ejército/destacamento y «Rules Adaptations» de los 57 destacamentos BA (solo texto, sin lógica); (3) Battlefield Command aplica todas las habilidades del Leader y no una elegida; (4) misiones BA concretas (Access Junction Primus… Corrupt the Machine Spirit): sus mapas (Walls, Entry Zones, objetivos etiquetados, sectores) son imágenes sin texto, por lo que la geometría no puede obtenerse; (5) PC iniciales (solo vía Superior Boarding Tactics/Underdog) sin confirmar en texto; (6) los 3 destacamentos de Imperial Knights/Chaos Knights/Votann/Titanicus no existen en Wahapedia BA.


## Pendiente de automatizar (generado)

Estratagemas totalmente parseadas: 81/228; mejoras: 6/113.
 Estratagemas BA sin efecto parseable (se ofrecen con su texto literal; resolución del texto por el jugador):
- Pious Protectors / FINAL TESTAMENT
- Pious Protectors / PRAYER OF PRECISION
- Pious Protectors / REPEL BOARDERS
- Pious Protectors / RADIANT ILLUMINATION
- Penitents and Pilgrims / SLICK WITH GORE
- Penitents and Pilgrims / SAVAGE FRENZY
- Voyagers in Darkness / INESCAPABLE VENGEANCE
- Voyagers in Darkness / BREACHING BEHEMOTHS
- Voyagers in Darkness / ARTIFICER ROUNDS
- Voyagers in Darkness / AURIC STORM
- Black Ship Guardians / PUNISHMENT OF THE PROSECUTORS
- Electromartyrs / OMNI-TARGETERS
- Response Clade / ACCESS OVERRIDES
- Response Clade / PRECOGNITATED FIREFIELDS
- Response Clade / INTEGRATIVE WITHDRAWAL
- Machine Cult / ELECTROGHEIST VISITATIONS
- Machine Cult / OMNISSIAH’S GUIDANCE
- Machine Cult / TETHER-TENDRILS
- Khaine’s Arrow / BLADEFOCUS
- Khaine’s Arrow / CRITICAL CAPTURE
- Protector Host / SHURIKEN STORM
- Protector Host / RAPID AMBUSH
- Wraiths of the Void / GUARDIAN CONSTRUCTS
- Wraiths of the Void / WRAITHSIGHT
- Wraiths of the Void / D-STRIKE
- Star-dancer Masque / SERPENT STRIKE
- Star-dancer Masque / ACROBATIC LEAPS
- Embarked Regiment / AGAINST THE ODDS
- Embarked Regiment / IDLE HANDS
- Tempestus Boarding Regiment / COORDINATED STRIKE
- Tempestus Boarding Regiment / LOCKDOWN
- Tempestus Boarding Regiment / FIRE-PATTERN HURRICANUS
- Daemonic Incursion / INSUBSTANTIAL ENTITIES
- Infernal Onslaught / UNSTOPPABLE SLAUGHTERERS
- Infernal Onslaught / ABJECT HORROR
- Infernal Onslaught / INSUBSTANTIAL ENTITIES
- Infernal Onslaught / SWIFT AS MURDER
- Rotten and Rusted / SICKLY CONTAMINANTS
- Rotten and Rusted / GLEEFUL INVASION
- Rotten and Rusted / INSUBSTANTIAL ENTITIES
- Dread Carnival / SOPORIFIC SCENT
- Dread Carnival / INSUBSTANTIAL ENTITIES
- Pandaemoniac Inferno / FATE SYPHONING
- Pandaemoniac Inferno / INSUBSTANTIAL ENTITIES
- Infernal Reavers / INVETERATE MURDERERS
- Infernal Reavers / NEXT PRIZE
- Underdeck Uprising / INFERNAL ALTARS
- Underdeck Uprising / CRUDE SABOTAGE
- Champions of Chaos / IMPERIOUS ADVANCE
- Champions of Chaos / MALIGN WILL
- Champions of Chaos / INFERNAL PATRONS
- Vectors of Decay / CHINKS IN THE ARMOUR
- Vectors of Decay / GROTESQUE DEMISE
- Vectors of Decay / INFESTATION
- Vectors of Decay / SEEPING CORROSION
- Unclean Uprising / PATH OF PESTILENCE
- Unclean Uprising / SHAMBLING ONSLAUGHT
- Arch-Contaminators / SEED OF CORRUPTION
- Arch-Contaminators / CORROSIVE CURSE
- Space Lane Raiders / VOIDSHIP GLADIATORS
- Kabalite Corsairs / ELUSIVE DUELLISTS
- Kabalite Corsairs / DECKPLATE SWEEPERS
- Kabalite Corsairs / TAKE THEM ALIVE
- Kabalite Corsairs / OPPORTUNISTIC THIEVES
- Ship-killer Cult / TOYING WITH THE PREY
- Ship-killer Cult / NO OBSTACLE
- Ship-killer Cult / PHANTASM GRENADES
- Painbringers / HORRIFYING FORM
- Painbringers / UNFEELING ABOMINATIONS
- Painbringers / MOULDED MUSCULATURE
- Painbringers / TERRIFYING AURA
- Sublime Strike / ALLURING GROTESQUERIE
- Sublime Strike / CLOYING CORRUPTION
- Cult Unveiled / FOR THE BROOD
- Cult Unveiled / LURKING MENACE
- Genespawn Onslaught / MONSTROUS MOMENTUM
- Genespawn Onslaught / UNSTOPPABLE BRUTES
- Genespawn Onslaught / SOLDIERS OF THE STAR CHILDREN
- Genespawn Onslaught / GROWING DREAD
- Infestation Swarm / PERVASIVE DREAD
- Infestation Swarm / HUNTING GROUNDS
- Infestation Swarm / OUTFLANK
- Void Purge Force / HEXBANE WARDS
- Void Purge Force / TRANSLOCATION
- Void Purge Force / SANCTIFIED SLAUGHTER
- Baneslayer Strike / ARMOURED AEGIS
- Baneslayer Strike / SANCTIC CIRCLE
- Baneslayer Strike / PSYBOLT AMMUNITION
- Voidship’s Company / BREACH AND CLEAR
- Voidship’s Company / AMMO RATIONS
- Voidship’s Company / BOARDING DRILL
- Voidship’s Company / SHIP’S WATCH
- Interdiction Team / ARBITRARY EXECUTION
- Interdiction Team / INESCAPABLE JUDGEMENT
- Deranged Outcasts / BATHED IN BLOOD
- Deranged Outcasts / RUSH TO SLAUGHTER
- Deranged Outcasts / TERRIFYING AMBUSH
- Canoptek Harvesters / TARGETING ALGORITHMS
- Canoptek Harvesters / QUANTUM FLARE-SHIELD
- Canoptek Harvesters / PHASE-SHIFT
- Canoptek Harvesters / NANOSCARAB VIRUS
- Harbinger Cabal / DYNAMIC RECONFIGURATION
- Harbinger Cabal / HOLOGYRIC SIMULATION
- Harbinger Cabal / CONTINUUM REALIGNMENT
- Ramship Raiders / RAMBOYZ RAMPAGE
- Ramship Raiders / EAGER TO FIGHT
- Ramship Raiders / ENRAGED RUSH
- Kaptin Killers / LOOT ON THE MOVE
- Kaptin Killers / PIT FIGHTER
- Kaptin Killers / CORNERED AND KRUMPED
- Boarding Strike / CERAMITE BULWARK
- Boarding Strike / VOX-AMPLIFIED ROAR
- Pilum Strike Team / KNIFE WORK
- Pilum Strike Team / ENHANCED EFFICIENCY
- Pilum Strike Team / FIGHTING RETREAT
- Terminator Assault / TOWER OF STRENGTH
- Terminator Assault / FOCUSING SHRINE
- Terminator Assault / CARVE A PATH
- Shield of the Void / OVERCHARGED BREACH
- Shield of the Void / ADAPTIVE PURGE
- Chosen Cabal / COSTLY BLESSING
- Chosen Cabal / EMPYRIC DESECRATION
- Chosen Cabal / INFERNO BOLTERS
- Chosen Cabal / TZEENTCH’S BOON
- Devoted Thralls / PSYCHIC INGRESS
- Devoted Thralls / FELL SACRIFICE
- Devoted Thralls / BESTIAL SURGE
- Fateseekers / STRATEGIC VISION
- Fateseekers / PHANTASMIC MUNITIONS
- Fateseekers / INVISIBLE ASSAILANTS
- Tyranid Attack / PHAGIC SPORES
- Tyranid Attack / EXPENDABLE BIOMASS
- Tyranid Attack / HIVE SIGHT
- Boarding Swarm / TALON-TIP SWARM
- Boarding Swarm / PREDATORY POUNCE
- Biotide / LIVING AVALANCHE
- Biotide / SQUIRMING MASSES
- Biotide / SWARM HUNTERS
- Infestation Swarm / PERVASIVE DREAD
- Infestation Swarm / HUNTING GROUNDS
- Infestation Swarm / OUTFLANK
- Boarding Butchers / TERRIFYING SCREAMS
- Boarding Butchers / UNSTOPPABLE RAGE
- Boarding Butchers / COWARDS’ BANE
- Skullsworn / BLOOD RITE
- Skullsworn / RUINOUS RAMPAGE
- Skullsworn / SHOCKING ONSLAUGHT

Mejoras BA sin efecto parseable:
- Pious Protectors / Martial Discipline
- Pious Protectors / Limitless Resolve
- Penitents and Pilgrims / Sanctification Rituals
- Voyagers in Darkness / Voidstrider
- Black Ship Guardians / The Vratine Aquila (Aura)
- Black Ship Guardians / Sinister Presence (Aura)
- Electromartyrs / Remote Lockdown
- Electromartyrs / Multi-dimensional Auspex
- Response Clade / Admonissor Shunt
- Response Clade / Optimised Cogitators
- Machine Cult / Beseech the Machine Spirits
- Machine Cult / Harmonic Discordator
- Khaine’s Arrow / Runes of Sanctuary (Psychic)
- Khaine’s Arrow / Shieldmaster
- Protector Host / Grace of Khaine
- Protector Host / Rallying Cry
- Wraiths of the Void / Direct Guidance
- Wraiths of the Void / Song of Renewal
- Star-dancer Masque / Prismatic Garb
- Star-dancer Masque / Path of Eldanesh
- Embarked Regiment / Rigged Blind Grenades
- Embarked Regiment / Shipboard Veteran
- Tempestus Boarding Regiment / Covert Breach
- Tempestus Boarding Regiment / Elimination Force
- Daemonic Incursion / Spite Made Manifest
- Daemonic Incursion / Geller Breach
- Infernal Onslaught / Worthier Skulls
- Infernal Onslaught / Unholy Fury
- Rotten and Rusted / Virulent Corruption
- Rotten and Rusted / Endless Gift
- Dread Carnival / Fatal Caress
- Dread Carnival / Horrifying Visage
- Pandaemoniac Inferno / Mutagenic Flames
- Infernal Reavers / Voice of the Octed
- Infernal Reavers / Swollen with Power
- Underdeck Uprising / Rabble Rouser
- Underdeck Uprising / Vox Malevolus
- Champions of Chaos / Manifest Vengeance
- Champions of Chaos / Dark Majesty
- Vectors of Decay / Fountaining Filth
- Unclean Uprising / Pox-Bearer
- Unclean Uprising / Hand of Nurgle
- Arch-Contaminators / Miasmic Odour
- Arch-Contaminators / Disgusting Reinvigoration
- Space Lane Raiders / Power and Greed
- Space Lane Raiders / Spiteful Demise
- Kabalite Corsairs / Dark Charisma
- Kabalite Corsairs / Malevolent Cunning
- Ship-killer Cult / Stimm-Fervour
- Ship-killer Cult / Blood-Drenched Champion
- Painbringers / Rending Chain-Flails
- Painbringers / Vile Surgeon
- Sublime Strike / Venom of the Six-fanged Serpent
- Sublime Strike / Daemonshrieker
- Cult Unveiled / Master Saboteur
- Cult Unveiled / Primary Detonator
- Genespawn Onslaught / Spiteful Imp
- Genespawn Onslaught / Miasmic Fumes
- Infestation Swarm / Stalking Menace
- Infestation Swarm / Psi-spoor Sensitivity
- Void Purge Force / Sigil of Warding
- Void Purge Force / Tactical Haruspexy
- Baneslayer Strike / Shield of Admonishment
- Baneslayer Strike / Close and Sanction
- Voidship’s Company / Lathimon’s Flock
- Voidship’s Company / Heirloom Blade
- Interdiction Team / Manhunter’s Helm
- Interdiction Team / Vasov’s Auto-Oppressor
- Tomb Ship Complement / Resurrection Protocols
- Tomb Ship Complement / Mindshackle Scarabs
- Deranged Outcasts / Inured to Damage
- Deranged Outcasts / Domineering Presence
- Canoptek Harvesters / Nanoscarab Reconstitution
- Canoptek Harvesters / Impromptu Translocation
- Harbinger Cabal / Cryptometric Experimentation
- Harbinger Cabal / Portal Transmuter
- Ramship Raiders / Living Battering Ram
- Kaptin Killers / Tellyporta
- Kaptin Killers / Gnasher Squig Crates
- Boarding Strike / Clavitine Reliquary
- Pilum Strike Team / Omni-Structural Auspex
- Pilum Strike Team / Void Warrior
- Terminator Assault / Seal of Indomitability
- Terminator Assault / Resolute
- Shield of the Void / Speartip of the Chapter
- Shield of the Void / Tolorek Data Djinn
- Starfire Cadre / Target Optimisation Microdrones
- Starfire Cadre / Duty’s Echo
- Kroot Raiding Party / Experienced Leader
- Kroot Raiding Party / Quill Marker
- Chosen Cabal / Warp Mastery
- Chosen Cabal / Fires of Change
- Devoted Thralls / Thrallmaster
- Devoted Thralls / Prescient Authority
- Fateseekers / Predestined Champion
- Fateseekers / Astral Predation
- Tyranid Attack / Synaptic Goad
- Tyranid Attack / Reinforced Carapace
- Boarding Swarm / Monoform Predators
- Biotide / Synaptic Beacon
- Biotide / Hypersurge Gland
- Infestation Swarm / Stalking Menace
- Infestation Swarm / Psi-spoor Sensitivity
- Boarding Butchers / Chosen of Khorne
- Boarding Butchers / Battle Lust
- Skullsworn / Frenzied
- Skullsworn / Carmine Corona