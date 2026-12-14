#!/bin/sh
# Regenera app/www/engine.bundle.js (global WH40K) desde engine/index.js y refresca el manifiesto del service worker.
set -e
cd "$(dirname "$0")/.."
ESB=${ESBUILD:-$(command -v esbuild || true)}
if [ -z "$ESB" ]; then mkdir -p /tmp/esb && (cd /tmp/esb && npm init -y >/dev/null 2>&1 && npm i esbuild >/dev/null 2>&1); ESB=/tmp/esb/node_modules/.bin/esbuild; fi
(cd engine && "$ESB" index.js --bundle --global-name=WH40K --platform=browser --format=iife --outfile=../app/www/engine.bundle.js --log-level=warning)
sh tools/refresh_manifest.sh
