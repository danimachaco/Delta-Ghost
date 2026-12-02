#!/usr/bin/env bash
# Comprueba desde fuera que la API publicada funciona con HTTPS y llega a la base de datos (PS-84).
# Solo lee: no crea usuarios ni datos. Uso: bash scripts/comprobar-produccion.sh [dirección sin https://]
set -uo pipefail

SERVIDOR="${1:-ruta-fantasma-api.onrender.com}"
FALLOS=0

comprobar() { # descripción, esperado, obtenido
  if [ "$2" = "$3" ]; then echo "OK    $1"; else echo "FALLO $1 (esperado $2, obtenido $3)"; FALLOS=$((FALLOS + 1)); fi
}
codigo() { curl -s -o /dev/null -m 60 -w '%{http_code}' "$@"; }

echo "Despertando la API (el plan gratis puede tardar varios minutos)..."
for _ in 1 2 3 4; do [ "$(codigo "https://$SERVIDOR/api/salud")" = 200 ] && break; done

comprobar "HTTPS con certificado válido" 200 "$(codigo "https://$SERVIDOR/api/salud")"
comprobar "HTTP redirige a HTTPS" "301 https://$SERVIDOR/api/salud" \
  "$(curl -s -o /dev/null -m 60 -w '%{http_code} %{redirect_url}' "http://$SERVIDOR/api/salud")"
comprobar "Rechaza TLS 1.1 (inseguro)" 000 "$(codigo --tlsv1.1 --tls-max 1.1 "https://$SERVIDOR/api/salud")"
comprobar "La base de datos responde" 200 "$(codigo "https://$SERVIDOR/api/salud/bd")"
comprobar "Sin token no se ven las rutas" 401 "$(codigo "https://$SERVIDOR/api/rutas")"
comprobar "Activa HSTS" 1 \
  "$(curl -s -o /dev/null -D - -m 60 "https://$SERVIDOR/api/salud" | grep -ci '^strict-transport-security:')"

[ "$FALLOS" -eq 0 ] && echo "Todo correcto" || { echo "$FALLOS comprobaciones han fallado"; exit 1; }
