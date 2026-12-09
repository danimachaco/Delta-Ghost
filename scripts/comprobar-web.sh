#!/usr/bin/env bash
# Comprueba desde fuera que la web publicada en Vercel funciona con HTTPS, se puede instalar como PWA
# y puede llamar a la API (PS-86). Solo lee: no crea usuarios ni datos.
# Uso: bash scripts/comprobar-web.sh <dirección de la web sin https://> [dirección de la API sin https://]
# Ejemplo: bash scripts/comprobar-web.sh delta-ghost.vercel.app
set -uo pipefail

[ $# -ge 1 ] || { echo "Uso: bash scripts/comprobar-web.sh <dirección de la web sin https://> [API]"; exit 2; }
WEB="$1"
API="${2:-ruta-fantasma-api.onrender.com}"
FALLOS=0

comprobar() { # descripción, esperado, obtenido
  if [ "$2" = "$3" ]; then echo "OK    $1"; else echo "FALLO $1 (esperado $2, obtenido $3)"; FALLOS=$((FALLOS + 1)); fi
}
codigo() { curl -s -o /dev/null -m 60 -w '%{http_code}' "$@"; }
contiene() { curl -s -m 60 "$1" | grep -c "$2"; }

echo "Despertando la API (el plan gratis puede tardar varios minutos)..."
for _ in 1 2 3 4; do [ "$(codigo "https://$API/api/salud")" = 200 ] && break; done

comprobar "La web carga por HTTPS" 200 "$(codigo "https://$WEB/")"
# Las tres zonas devuelven la aplicación (vercel.json reescribe a index.html), también al recargar
for ruta in web app/login reloj; do
  comprobar "/$ruta carga sin 404" 200 "$(codigo "https://$WEB/$ruta")"
done
comprobar "Hay manifiesto de la PWA" 200 "$(codigo "https://$WEB/manifest.webmanifest")"
comprobar "Hay service worker" 200 "$(codigo "https://$WEB/ngsw-worker.js")"
comprobar "El manifiesto se llama Ruta Fantasma" 1 "$(contiene "https://$WEB/manifest.webmanifest" '"name": "Ruta Fantasma"')"
comprobar "Hay icono de 192 px" 200 "$(codigo "https://$WEB/icons/icon-192x192.png")"
# La dirección de la API está dentro del JavaScript principal que carga index.html
PRINCIPAL="$(curl -s -m 60 "https://$WEB/" | grep -o 'main-[A-Za-z0-9_-]*\.js' | head -1)"
comprobar "La web llama a la API de Render" 1 "$([ -n "$PRINCIPAL" ] && [ "$(contiene "https://$WEB/$PRINCIPAL" "$API")" -ge 1 ] && echo 1 || echo 0)"
comprobar "La web no llama a localhost" 0 "$([ -n "$PRINCIPAL" ] && contiene "https://$WEB/$PRINCIPAL" 'localhost:8080' || echo 1)"
comprobar "La API acepta llamadas desde la web (CORS)" "https://$WEB" \
  "$(curl -s -o /dev/null -D - -m 60 -X OPTIONS "https://$API/api/auth/login" \
    -H "Origin: https://$WEB" -H 'Access-Control-Request-Method: POST' \
    -H 'Access-Control-Request-Headers: content-type' | tr -d '\r' \
    | sed -n 's/^[Aa]ccess-[Cc]ontrol-[Aa]llow-[Oo]rigin: //p')"

[ "$FALLOS" -eq 0 ] && echo "Todo correcto" || { echo "$FALLOS comprobaciones han fallado"; exit 1; }
