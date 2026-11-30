# Warhammer 40,000 (11.ª edición) — digitalización

- `engine/`: motor de reglas (Node.js) + tests (`engine/test`).
- `app/www/`: aplicación web (bundle del motor, UI, vista 3D, modelos y texturas en máxima calidad).
- `app/desktop`: envoltorio Electron (PC). `app/mobile`: Capacitor (iPhone/iPad).
- `PROGRESS.md`: bitácora de implementación.

Tests: `cd engine && for f in test/*.test.js; do node $f; done`
