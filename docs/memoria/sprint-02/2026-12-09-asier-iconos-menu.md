## PS-92 · Iconos en el menú de la app

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-92

### Qué se ha hecho

El menú inferior de la app eran ocho palabras seguidas en fila ("Rutas Grabar Amigos Datos Correr GPS Reloj Web"). Al cliente le parecía soso y en el móvil había que desplazarlo de lado. Ahora tiene un diseño de app deportiva:

- **Cinco botones con icono** y una etiqueta corta debajo: Rutas, Grabar, Correr, Amigos y Datos.
- **Correr va en el centro** como un botón redondo, morado y elevado, porque es la acción principal de la app.
- **La sección activa se ilumina** en morado.
- **Reloj, GPS, Web y Salir** pasan a ser iconos en la cabecera.

### Cómo se ha hecho

- **Componente `Icono`** (`compartido/componentes/icono`):
  - Unos 30 iconos SVG dibujados a mano en una cuadrícula de 24×24: rutas, correr, amigos, medalla, trofeo, montaña, cámara…
  - Sin librerías ni archivos externos, así que funcionan sin conexión (PWA).
  - Toman el color del texto (`currentColor`) y el tamaño de la variable CSS `--icono`.
  - Servirán también para el perfil, las medallas, el ranking y los entrenamientos.
- **Accesibilidad:**
  - Los iconos son decorativos (`aria-hidden`). Cada enlace lleva su texto visible o un `aria-label`, como "Salir (sesión de Asier)".
  - La sección activa se marca con `aria-current="page"`.
  - Todos los botones miden al menos 44 px.
- La barra se queda fija abajo, con un fondo desenfocado y respetando la zona segura de los móviles con muesca.
- **Pruebas:** dos del componente `Icono` (todos los iconos dibujan algo y son decorativos) y dos del menú y la cabecera. Pasan las 458.

### Por qué

- Los iconos se reconocen más rápido que las palabras, y con cinco botones el menú cabe en cualquier móvil sin desplazarse.
- Se deja la etiqueta debajo de cada icono porque un icono solo no siempre se entiende. Las apps más usadas, como Strava o Instagram, hacen lo mismo.
