## PS-84 · Publicar el backend y la base de datos con HTTPS

**Autor:** Adam · **Fecha:** 01/12/2026 · **Issue:** PS-84

### Qué se ha hecho

La API ya estaba publicada en Render y la base de datos en TiDB Cloud. En esta tarea se ha comprobado desde fuera qué parte era segura y se ha completado lo que faltaba para que la publicación con HTTPS no dependa de que nadie se equivoque al configurarla.

### Cómo se ha hecho

- **Punto de partida, medido en producción:** el certificado es válido, HTTP redirige a HTTPS, se rechaza TLS 1.1 y la API llega a la base de datos. Faltaban HSTS y garantías sobre la configuración.
- **Perfil `produccion`:** `ProduccionConfig` impide arrancar si falta una variable secreta, si la clave JWT es la de desarrollo (que es pública, está en el repositorio) o si la conexión con la base de datos no va cifrada. Si falla, Render mantiene la versión anterior.
- **Cabeceras de seguridad** (`CabecerasSeguridadFilter`): HSTS en las peticiones HTTPS, `nosniff`, `Referrer-Policy` y `Cache-Control: no-store`.
- **`GET /api/salud/bd`** comprueba la base de datos y responde `503` si no contesta, sin dar detalles.
- **Dockerfile:** el contenedor ya no se ejecuta como administrador y usa la hora de España.
- **`scripts/comprobar-produccion.sh`** repite las comprobaciones desde fuera sin crear datos, y `docs/despliegue.md` explica los pasos.
- **Pruebas:** 9 nuevas (82 en total). Además se arrancó el JAR real con el perfil de producción en cuatro situaciones.

### Por qué

- **Fallar al arrancar** es mejor que publicar con una clave que cualquiera puede leer: con ella se podrían firmar tokens de cualquier usuario.
- **No se rechaza HTTP dentro del contenedor:** Render termina el HTTPS y hace su comprobación de salud por HTTP desde dentro.

### Problemas encontrados

- La primera versión de la comprobación se ejecutaba después de intentar conectar con la base de datos. Las pruebas unitarias no lo detectaban y se vio al arrancar el JAR; se cambió a un `BeanFactoryPostProcessor`.
- El servidor iba en UTC y las fechas se guardan sin zona, así que las carreras salían con una o dos horas de retraso. Las fechas ya guardadas no se modifican.
- No se pudo construir la imagen Docker en local (Docker no está instalado) ni ver el panel de Render. Las variables las comprueba quien lo administra antes de fusionar.
