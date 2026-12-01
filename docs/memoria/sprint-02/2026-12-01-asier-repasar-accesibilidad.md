## PS-89 · Repasar la accesibilidad de todas las pantallas

**Autor:** Asier García · **Fecha:** 01/12/2026 · **Issue:** PS-89 (historia PS-83)

### Qué se ha hecho

Se revisaron las **17 pantallas** de la app (web pública, app del móvil y reloj) con las pautas **WCAG 2.1 nivel AA** antes de la release v1.0. Se corrigió todo lo que no las cumplía, y la revisión queda en las pruebas para que no vuelva a romperse.

Errores encontrados y corregidos:

| Problema | Dónde | Antes | Ahora |
|---|---|---|---|
| Texto blanco sobre los botones morados | Formularios, amigos, grabar, mis rutas, web, simulador | 4,35:1 | 5,51:1 |
| Morado usado como texto o enlace | Toda la app | 4,35:1 sobre el fondo, 3,98:1 sobre las tarjetas | 5,86:1 y 5,36:1 |
| Borde de los campos de formulario (WCAG 1.4.11 pide 3:1) | Login, registro, amigos, grabar | 1,42:1 | 3,77:1 |
| Foco del teclado distinto en cada navegador | 5 pantallas sin estilo propio | Marco por defecto | Marco morado igual en toda la app |
| Mapa con controles dentro de una "imagen" | Resumen | `role="img"` con los botones de zoom dentro | `role="group"` |
| Pantalla sin título para el lector de pantalla | Reloj, demo y vuelta rápida en marcha | Ninguno | `h1` oculto a la vista |

### Cómo se ha hecho

- **Contraste:**
  - Se calcularon todas las parejas de colores con la utilidad de contraste de la PS-60, esta vez sobre los fondos reales de la app (`#0d1117` y las tarjetas `#161b22`).
  - La prueba antigua comprobaba el morado sobre negro puro, donde sí pasaba (4,9:1). Por eso el fallo no se había visto.
  - En `styles.css`:
    - `--color-primario` pasa a ser un morado algo más claro, que se lee bien como texto.
    - Hay dos colores nuevos: `--color-boton`, el morado oscuro de los botones con texto blanco (el mismo del reloj), y `--color-borde-control`, para los bordes de los campos.
  - Se cambió solo una línea en cada pantalla afectada.
- **Foco visible:** una regla `:focus-visible` global en `styles.css`. Las pantallas que ya tenían su propio estilo de foco lo conservan.
- **Revisión automática con axe-core:**
  - axe-core es el motor que usan Lighthouse y las extensiones de accesibilidad de Chrome. Se instaló solo para las pruebas.
  - La nueva prueba `accesibilidad.spec.ts` abre cada pantalla con el router de verdad, una sesión de prueba y la API simulada con datos de ejemplo.
  - Comprueba las reglas WCAG 2.1 A y AA: nombres de botones y enlaces, etiquetas de formularios, roles ARIA, listas, tablas, etc.
  - Encontró el problema del mapa. Las demás pantallas ya cumplían esas reglas.
- **Revisión a mano** de lo que la herramienta no ve:
  - Títulos de cada pantalla.
  - Que todas las animaciones respetan "reducir movimiento".
  - Que no se quita el marco de foco en ningún sitio.
  - Que la información no depende solo del color (flechas, estrella y leyenda con formas).
- **En el navegador:** los botones salen con el morado nuevo y, al pulsar Tab, el foco se ve como un marco morado.
- **Pruebas:** 28 nuevas (17 de axe, 10 de contraste y 1 del título del reloj), además de una comprobación añadida a la prueba de vuelta rápida. Pasan las 421 y `npx ng build` termina sin errores ni avisos.

### Por qué

- **Cambiar los colores en un solo sitio:** cambiar las variables globales arregla todas las pantallas a la vez y evita que cada compañero elija su propio morado.
- **axe-core dentro de las pruebas:** una revisión hecha a mano solo vale para ese día. Así, si alguien añade un botón sin nombre o un campo sin etiqueta, la prueba falla antes de llegar a `main`.
- **El contraste se prueba aparte:** jsdom, el navegador simulado de las pruebas, no pinta la página y no puede medir colores. Por eso el contraste se comprueba con la lista de colores de `contraste.spec.ts`.

### Problemas encontrados

- No se pudo pasar axe en el navegador real con una sesión falsa, porque el entorno no permite cargar scripts externos en la página. La solución de llevarlo a las pruebas resultó mejor, porque queda en el proyecto y se repite sola.
- El morado tenía dos usos que pedían cosas opuestas: como texto tenía que ser más claro y como fondo de botón más oscuro. Por eso ahora son dos colores distintos.
