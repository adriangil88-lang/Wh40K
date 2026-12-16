#!/bin/sh
# Auditoría automática completa (oráculo de reglas + suite + erratas + bundle). Uso: sh tools/audit_all.sh [partidas] [semillas]
# Sale con código 1 si hay violaciones del oráculo, tests nuevos que fallan, erratas v1.7 sin aplicar o bundle desactualizado.
cd "$(dirname "$0")/.."; G=${1:-6}; NS=${2:-5}; RC=0; OUT=/tmp/audit_all; mkdir -p $OUT
echo "== 1/6 Oráculo IA vs IA ($NS semillas x $G partidas)"
i=0; while [ $i -lt $NS ]; do S=$((31000 + i * 7 + $(date +%j))); R=$(cd engine && node audit/main_audit.js $G $S 2>&1 | tail -40); echo "$R" | grep -q "Sin violaciones" && echo "  semilla $S: OK" || { echo "  semilla $S: VIOLACIONES"; echo "$R" | head -30; RC=1; }; i=$((i+1)); done
echo "== 1b/6 Oráculo B (invariantes de estado + determinismo; independiente del oráculo 1)"
i=0; while [ $i -lt $NS ]; do S=$((52000 + i * 11 + $(date +%j))); R=$(cd engine && ROUNDS=4 node audit/oracle_b.js $G $S 2>&1 | tail -25); echo "$R" | grep -q "sin violaciones" && echo "  semilla $S: OK" || { echo "  semilla $S: VIOLACIONES"; echo "$R" | grep -v "^g[0-9]" | head -8 | sed 's/^/    /'; RC=1; }; i=$((i+1)); done
echo "== 1c/6 Oráculo C (analítico/estadístico: valores esperados exactos vs tubería de ataque, dados, armas)"
R=$(cd engine && node audit/oracle_c.js $(( 77 + $(date +%j) )) 60 2500 2>&1 | tail -20); echo "$R" | grep -q "sin violaciones" && echo "  OK ($(echo "$R" | head -1))" || { echo "  VIOLACIONES"; echo "$R" | head -12 | sed 's/^/    /'; RC=1; }
git checkout -q engine/audit/main_audit_report.json 2>/dev/null
echo "== 1d/6 Oráculo D (terreno, visibilidad, hidden, solid, cobertura; casos construidos desde el texto de 13.07-13.11)"
R=$(cd engine && node audit/oracle_d.js $(( 31 + $(date +%j) )) 400 2>&1 | tail -20); echo "$R" | grep -q "OK (terreno" && echo "  OK ($(echo "$R" | head -1))" || { echo "  VIOLACIONES"; echo "$R" | head -12 | sed 's/^/    /'; RC=1; }
echo "== 1e/6 Oráculo E (control de objetivos 14.x y secundarias vigentes; geometría y bajas construidas)"
R=$(cd engine && node audit/oracle_e.js $(( 17 + $(date +%j) )) 300 2>&1 | tail -20); echo "$R" | grep -q "OK (control" && echo "  OK ($(echo "$R" | head -1))" || { echo "  VIOLACIONES"; echo "$R" | head -12 | sed 's/^/    /'; RC=1; }
echo "== 1f/6 Oráculo F (decisiones del jugador: popup, descriptor y respuesta de la IA válidos)"
R=$(cd engine && node audit/oracle_f.js 3 $(( 5 + $(date +%j) )) 2>&1 | tail -12); echo "$R" | grep -q "OK (decisiones" && echo "  OK" || { echo "  VIOLACIONES"; echo "$R" | head -12 | sed 's/^/    /'; RC=1; }
echo "== 1g/6 Oráculo G (escenarios dirigidos raros: transporte destruido con pasajeros y empates múltiples de objetivos)"
R=$(cd engine && node audit/oracle_g.js $(( 3 + $(date +%j) )) 150 2>&1 | tail -12); echo "$R" | grep -q "OK (escenarios" && echo "  OK ($(echo "$R" | head -1))" || { echo "  VIOLACIONES"; echo "$R" | head -12 | sed 's/^/    /'; RC=1; }
echo "== 1h/6 Oráculo H (Boarding Actions 11e: Walls, Entry Zones, Deep Strike, maniobras tácticas, Overwatch)"
R=$(cd engine && node audit/oracle_h.js 3 $(( 11 + $(date +%j) )) 2>&1 | tail -12); echo "$R" | grep -q "ORÁCULO H OK" && echo "  OK" || { echo "  VIOLACIONES"; echo "$R" | head -12 | sed 's/^/    /'; RC=1; }
echo "== 2/6 Suite de tests (solo cuentan los que no estaban ya en tools/known_failing_tests.txt)"
( cd engine; for f in test/*.test.js; do timeout 120 node $f >/dev/null 2>&1 || basename $f; done | sort > $OUT/bad.txt )
NEW=$(comm -13 tools/known_failing_tests.txt $OUT/bad.txt); [ -n "$NEW" ] && { echo "  FALLAN (nuevos):"; echo "$NEW" | sed 's/^/    /'; RC=1; } || echo "  sin tests nuevos fallando ($(wc -l < $OUT/bad.txt) conocidos de 10e/entorno)"
echo "== 3/6 Erratas v1.7 aplicadas a units_db.json"
python3 tools/errata_v17.py --dry 2>&1 | head -1 | grep -q "^0 cambios" && echo "  OK (0 cambios pendientes)" || { echo "  HAY CAMBIOS PENDIENTES:"; python3 tools/errata_v17.py --dry 2>&1 | head -3; RC=1; }
echo "== 4/6 Bundle de la app al día"
( cd engine && ${ESBUILD:-/tmp/esb/node_modules/.bin/esbuild} index.js --bundle --global-name=WH40K --platform=browser --format=iife --outfile=$OUT/b.js --log-level=warning 2>/dev/null ); cmp -s $OUT/b.js app/www/engine.bundle.js && echo "  OK" || { echo "  DESACTUALIZADO: ejecuta sh tools/build_bundle.sh"; RC=1; }
echo "== 5/6 Estratagemas/mejoras v1.7 aplicadas a los datos"
python3 tools/errata_v17_strat.py --dry 2>&1 | head -1 | grep -q "^0 ficheros" && echo "  OK (0 cambios pendientes)" || { echo "  HAY CAMBIOS PENDIENTES: python3 tools/errata_v17_strat.py"; RC=1; }
echo "== 6/6 Cobertura del registro v1.7 (informativo: lo que queda son títulos/lore/FAQ sin regla)"
python3 tools/check_v17_coverage.py 2>&1 | head -1
[ $RC = 0 ] && echo "AUDITORÍA OK" || echo "AUDITORÍA CON PROBLEMAS"; exit $RC
