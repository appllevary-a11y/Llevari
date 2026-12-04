#!/bin/bash
cd ~/Llevari || exit 1
cat app-?-*.js > app.js
node --check app.js || { echo "ERROR en el codigo, no subo nada"; exit 1; }
V=$(date +%s)
sed -i "s/app\.js?v=[0-9]*/app.js?v=$V/; s/styles\.css?v=[0-9]*/styles.css?v=$V/" index.html
git add -A && git commit -m "${1:-cambios}" && git push && echo "LISTO: subido"
