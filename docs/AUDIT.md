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
