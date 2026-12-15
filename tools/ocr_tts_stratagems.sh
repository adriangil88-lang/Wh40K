#!/bin/sh
# uso: ocr.sh <carpeta facción> ; salida /home/claude/tts_strat/ocr/<faccion>.txt
fac="$1"; out="/home/claude/tts_strat/ocr/$(echo "$fac" | tr ' /' '__').txt"; : > "$out"
find "11e/$fac" -name '*.png' | sort | while read -r f; do
  echo "=== $f" >> "$out"
  python3 -I -c "
from PIL import Image;import sys
im=Image.open(sys.argv[1]).convert('L');im=im.resize((im.width*3,im.height*3),Image.LANCZOS);im.save('/tmp/ocr_in.png')" "$f"
  tesseract /tmp/ocr_in.png - --psm 6 2>/dev/null >> "$out"
done
