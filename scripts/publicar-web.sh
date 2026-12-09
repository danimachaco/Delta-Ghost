#!/usr/bin/env bash
# Publica la versión actual de la web en https://ruta-fantasma-red.vercel.app (PS-86).
#
# Es una copia pública de la web, fácil de abrir desde cualquier móvil, que se publica desde la
# cuenta de Vercel de quien ejecute el script (proyecto "ruta-fantasma"). La web oficial del equipo
# la publica Vercel solo al fusionar en main, desde la cuenta de Daniel (ver docs/despliegue.md).
#
# Uso, desde la raíz del repositorio y en main actualizado:
#   bash scripts/publicar-web.sh
# La primera vez pide iniciar sesión en Vercel (se abre una página para aprobarlo).
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
CARPETA="$(mktemp -d)/ruta-fantasma"

echo "Compilando la versión de producción..."
cd "$RAIZ/src/frontend"
npm ci --no-audit --no-fund >/dev/null
npx ng build

# Se publica solo lo compilado, con las reglas de vercel.json para que /app/login no dé 404
mkdir -p "$CARPETA"
cp -r dist/ruta-fantasma/browser/. "$CARPETA/"
cp vercel.json "$CARPETA/"

cd "$CARPETA"
npx --yes vercel whoami >/dev/null 2>&1 || npx --yes vercel login
npx --yes vercel link --yes --project ruta-fantasma >/dev/null
npx --yes vercel deploy --prod --yes

echo
echo "Comprobando la web publicada..."
bash "$RAIZ/scripts/comprobar-web.sh" ruta-fantasma-red.vercel.app
