#!/usr/bin/env sh
set -eu

DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

if command -v python3 >/dev/null 2>&1; then
  PORT=8080
  echo "Demarrage du serveur local sur http://localhost:$PORT ..."
  (
    sleep 1
    if command -v xdg-open >/dev/null 2>&1; then
      xdg-open "http://localhost:$PORT/index.html" >/dev/null 2>&1 || true
    fi
  ) &
  cd "$DIR"
  python3 -m http.server "$PORT" --bind 127.0.0.1
else
  echo "Ouverture directe de index.html..."
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$DIR/index.html"
  else
    echo "Ouvrez ce fichier dans votre navigateur : $DIR/index.html"
  fi
fi
