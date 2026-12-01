## PS-81 · Arreglar la build tras el marco de reloj demo

**Autor:** Asier García · **Fecha:** 01/12/2026 · **Issue:** PS-81

### Qué se ha hecho

Después de subir a `main` la PS-81/82 (marco de reloj demo y animaciones, de Daniel), la web de Vercel dejó de publicarse. Se arregló la build sin cambiar nada de lo que hace la pantalla.

### Cómo se ha hecho

- **Error de compilación:** `reloj.routes.ts` importaba `./reloj-demo/reloj-demo`, pero el componente está una carpeta más abajo: `reloj-demo/reloj-demo/reloj-demo.ts`. Angular lo crea así cuando se genera el componente dentro de una carpeta con el mismo nombre. Se corrigió la ruta del `import`.
- **Aviso de tamaño:** la hoja de estilos de `reloj-inicio` ocupa 4,84 kB con las nuevas animaciones, más que el límite de aviso de 4 kB por componente. En `angular.json` el límite de aviso se subió a 6 kB; el de error sigue en 8 kB.
- **Pruebas:** pasan las 383 y `npx ng build` termina sin errores ni avisos.

### Por qué

- **Corregir el `import` en lugar de mover las carpetas:** es un cambio de una línea y no toca la estructura que creó el compañero. Si el equipo prefiere quitar la carpeta repetida, se puede hacer en otra tarea.
- **Subir el límite en lugar de recortar el CSS:** las animaciones son parte de la tarea de otro compañero y no se reescriben sin preguntarle. 6 kB sigue siendo un tamaño pequeño para una pantalla, y el límite de error de 8 kB protege de crecimientos grandes.

### Problemas encontrados

- El cambio llegó a `main` directamente, sin pasar por una Pull Request con la build de Vercel en verde. Por eso el fallo no se vio antes de fusionar. Conviene que todo entre por PR, como dice `CLAUDE.md`.
