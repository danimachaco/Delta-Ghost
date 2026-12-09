## PS-96 y PS-97 · Pantalla GPS con mapa y grabar rutas más visual

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issues:** PS-96, PS-97

### Qué se ha hecho

- **PS-96: pantalla GPS.**
  - Antes eran tres números (latitud, longitud y precisión). Ahora tiene un **mapa grande** con tu posición (un corredor 🏃 con un pulso), el círculo de precisión del GPS y una **estela morada** con las últimas lecturas.
  - Debajo, un medidor de **cobertura con rayas y emoji**: 🟢 señal excelente o muy buena, 🟡 buena, 🔴 débil.
  - Los datos van en tarjetas con emoji (🧭 🌐 🎯), con un botón para ir a grabar una ruta.
- **PS-97: grabar ruta.** Cada momento tiene ahora su propio diseño:
  1. **Antes de empezar:** el mapa con tu posición y un gran botón redondo **"¡A correr!"** con un 🏃 y dos anillos que laten cuando el GPS está listo. Debajo, tres consejos rápidos con emoji.
  2. **Grabando:** una etiqueta roja **● Grabando** que parpadea, un cronómetro grande, el **mapa dibujando la ruta en directo** con la bandera 🏁 en la salida, y tarjetas de distancia, ritmo y puntos.
  3. **Al terminar:** **"🎉 ¡Ruta terminada!"**, el mapa encuadrando toda la ruta, los datos y el formulario para ponerle nombre.

### Cómo se ha hecho

- **Componente `MapaVivo`** (`compartido/componentes/mapa-vivo`), con Leaflet y OpenStreetMap, como el mapa de sectores. Enseña:
  - tu posición y el círculo de precisión;
  - el recorrido que llevas;
  - una ruta de fondo discontinua para seguir.

  Avisa de dónde tocas el mapa, lo que servirá para dibujar rutas en la PS-101. Mientras corres te sigue; si arrastras el mapa deja de hacerlo y aparece el botón **Centrar**. Cuando no hay posición en vivo, por ejemplo con una ruta terminada, encuadra el recorrido entero.
- **Estela:** la pantalla GPS se suscribe a las lecturas válidas del GPS (`Gps.lecturasValidas`, PS-32) y guarda las 200 últimas.
- **Los textos y clases que usaban las pruebas se mantienen.** Solo cambió la etiqueta del botón de salida ("Empezar" → "¡A correr!"), que también es su nombre accesible. Los emojis decorativos llevan `aria-hidden`.
- Las animaciones (pulso, anillos, parpadeo) se paran si el usuario pide reducir el movimiento.
- **Pruebas:** 3 nuevas del mapa y las de GPS y grabar adaptadas. Pasan las 480.
- **En el navegador**, con un GPS simulado en el Retiro: se vio el mapa con la estela, el botón "¡A correr!" con la señal lista, una grabación de 300 m dibujándose en directo y la pantalla final con la ruta encuadrada.

### Por qué

- Correr es algo visual: **ver la ruta en el mapa** mientras la grabas es lo que esperan los usuarios de apps como Strava, y da confianza en que el GPS funciona.
- **Un único componente de mapa** para todas las pantallas mantiene el mismo aspecto y evita repetir el código de Leaflet.
