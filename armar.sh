#!/bin/bash
cd ~/Llevari || exit 1
node --check app.js || { echo "ERROR en el codigo, no subo nada"; exit 1; }
V=$(date +%s)
sed -i -E "s/((app|chat|auth-nuevo)[.]js|(styles|auth-nuevo)[.]css)[?]v=[0-9]+/\1?v=$V/g" index.html
git add -A && git commit -m "${1:-cambios}" && git push && echo "LISTO: subido"
