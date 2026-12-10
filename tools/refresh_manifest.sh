#!/bin/sh
# Regenera app/www/assets.json (manifiesto de archivos que usan el modo sin conexión y la app de escritorio) y lo añade al índice de git.
# Ejecutar antes de cada commit que toque app/www.
ROOT=$(git rev-parse --show-toplevel); python3 "$ROOT/tools/make_manifest.py" && git add "$ROOT/app/www/assets.json"
