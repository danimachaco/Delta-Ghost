## PS-86 · Publicar el frontend

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-86 (historia PS-83)

### Qué se ha hecho

La web ya se publica en Vercel en cada fusión a `main` (PS-12 y despliegue de la sprint 2). En esta tarea se ha dejado preparado todo lo necesario para comprobar y documentar esa publicación: un script que verifica la web publicada desde fuera, la lista de comprobación final antes de la v1.0 y el apartado "App publicada" del README.

### Cómo se ha hecho

- **`scripts/comprobar-web.sh`.** Recibe la dirección de la web y comprueba, solo leyendo:
  - que carga por HTTPS y que `/web`, `/app/login` y `/reloj` no dan 404 al abrirlos directamente (reescritura de `vercel.json`);
  - que están el manifiesto de la PWA, el *service worker* y el icono de 192 px;
  - que el JavaScript principal llama a la API de Render y no a `localhost:8080`;
  - que la API responde al *preflight* CORS con la dirección de la web como origen permitido.

  Es el mismo estilo que `scripts/comprobar-produccion.sh` (PS-84), que comprueba la API.
- **`docs/despliegue.md`.** Nuevo apartado "Comprobar la web publicada" con el comando y la lista de comprobación antes de la v1.0.
- **`README.md`.** Nuevo apartado "App publicada" con la dirección de la API, los dos scripts y un hueco para la dirección de producción de Vercel.
- **Comprobaciones hechas.** La build de producción (`ng build`) compila sin errores ni avisos; contiene la dirección de Render y no `localhost:8080`, y genera `manifest.webmanifest`, `ngsw-worker.js` y `ngsw.json`. La sintaxis del script se ha validado con `bash -n`.

### Por qué

- **Un script y no una revisión a mano:** publicar bien depende de varias cosas (Vercel, Render, CORS, PWA) y cualquiera puede romperse al cambiar otra. Un solo comando las revisa todas en segundos antes de cada demo.
- **No tocar `CORS_ORIGENES`:** `render.yaml` permite cualquier `https://*.vercel.app` para que sigan funcionando las vistas previas de cada Pull Request. Restringirlo a un dominio las rompería; queda como decisión del equipo.

### Problemas encontrados

- Desde el entorno de desarrollo no se puede llegar ni a Vercel ni a Render, así que el script no se ha podido ejecutar contra la web real. Hay que ejecutarlo una vez con la dirección de producción y, si alguna comprobación falla, corregirla antes de la v1.0.
- Falta pegar en el README la dirección de producción de Vercel, que solo conoce quien administra el proyecto (Daniel).
- La prueba en un móvil real fuera del aula (criterio de la historia PS-83) no se puede hacer desde aquí.
