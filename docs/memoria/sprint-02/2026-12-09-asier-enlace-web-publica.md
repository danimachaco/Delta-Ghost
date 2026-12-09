## PS-86 · Enlace público de la web

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-86 (historia PS-83)

### Qué se ha hecho

La web ya se publicaba sola en Vercel al fusionar en `main`, pero el proyecto está en la cuenta de Daniel y su dirección solo la ve él. Por eso no había un enlace para compartir y cada vez se usaba la vista previa de alguna rama. Ahora hay una **dirección pública y fija**, que está al principio del README:

**https://ruta-fantasma-red.vercel.app** (y la demo del reloj en `/reloj/demo`).

### Cómo se ha hecho

- **Publicación:**
  - Se compiló la versión de producción de `main` y se publicó con la CLI de Vercel como proyecto `ruta-fantasma`, en la cuenta de Asier. El inicio de sesión de la CLI se aprobó en el navegador.
  - La dirección "bonita" `ruta-fantasma.vercel.app` ya era de otro proyecto, así que Vercel asignó `ruta-fantasma-red.vercel.app`.
- **Comprobaciones:**
  - La web se abre sin iniciar sesión en Vercel y se ve bien en el tamaño de un móvil.
  - La demo funciona, con el destello verde en el primer sector.
  - La API de Render acepta llamadas desde esta dirección (CORS), porque `CORS_ORIGENES` ya permitía `*.vercel.app`.
- **`scripts/publicar-web.sh`:** vuelve a publicar la copia con lo último de `main` y al final la comprueba, porque esta copia no se actualiza sola.
- **`scripts/comprobar-web.sh` tenía dos fallos**, que salieron al probarlo contra la nueva dirección:
  - Buscaba la dirección de la API solo en el JavaScript principal (`main-*.js`). Desde que hay pantallas con carga diferida (PS-88), esa dirección está en otro trozo del código. Ahora revisa el archivo principal y todos los trozos que importa.
  - `grep -c` termina con error cuando no encuentra nada, y el script añadía un `1` de más, lo que daba un falso fallo en "La web no llama a localhost".

  Ahora pasan las 11 comprobaciones.
- **README y `docs/despliegue.md`:** se añadieron el enlace, cómo volver a publicar y por qué hay dos publicaciones.

### Por qué

- **Un enlace fijo y público** es lo que hace falta para enseñar la app al cliente, al profesor o en la presentación desde cualquier móvil.
- **La publicación oficial sigue siendo la de Daniel**, que se actualiza sola. Cuando él comparta su dirección, se puede poner en el README en lugar de esta.
