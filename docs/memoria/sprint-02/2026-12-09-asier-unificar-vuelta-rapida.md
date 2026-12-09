## PS-79 · Unificar el modo vuelta rápida

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-79 (historia PS-77)

### Qué se ha hecho

El modo vuelta rápida tenía **dos detecciones de vueltas distintas**, que se hicieron a la vez:

- `ModoVueltaRapida`, de Adam (PS-78): la lógica. Estaba probada, pero ninguna pantalla la usaba.
- `VueltaRapidaGps`, la mía (PS-79): la que usaba la pantalla del reloj.

Ahora hay **una sola**. La pantalla usa la lógica de Adam, y se han añadido dos cosas:

- **El botón "Vuelta"**, para cerrar la vuelta a mano, como el botón "lap" de los relojes deportivos. Sirve en una pista cubierta o cuando el GPS no da señal.
- **Cada vuelta se dice por voz:** "Vuelta 3: 1 minuto y 32,4 segundos. Tu vuelta más rápida".

### Cómo se ha hecho

- `VueltaRapidaGps` mantiene lo mismo de cara a la pantalla (signals `vueltas`, `numeroVuelta`, `segundosVuelta`, etc.), así la pantalla casi no cambia. Por dentro:
  - Pasa cada lectura del GPS a `ModoVueltaRapida.registrar()`, con los segundos de sesión.
  - Cuando esa lógica cierra una vuelta, la apunta, lanza el destello (morado, verde o rojo) y la dice por voz (servicio `Voz`, PS-90).
  - El botón "Vuelta" registra la última posición conocida con la hora actual y cierra la vuelta con `marcarVuelta()`, también de la PS-78.
- Se eligió la lógica de Adam porque es más precisa:
  - calcula el momento exacto en que se cruza la línea entre dos lecturas del GPS;
  - mide la distancia recorrida en cada vuelta, en vez de "alejarse 50 m y volver";
  - y ya traía el cierre manual.
- Las funciones `tiempoParaDecir()` y `fraseVuelta()` dicen los tiempos como se hablan: "1 minuto y 32,4 segundos".
- **Pruebas:**
  - Las del servicio se adaptaron a la nueva detección: una vuelta se cierra cuando la lectura siguiente confirma que se ha cruzado la línea.
  - Se añadieron pruebas del botón "Vuelta", de la voz y de las frases.
  - Pasan las 441.
- **En el navegador**, con un GPS simulado: los dos botones caben en la pantalla con 44 px de alto, y "Vuelta" cierra la vuelta y pasa a la 2.

### Por qué

- **Dos lógicas para lo mismo es un error a punto de pasar:** si alguien arregla un fallo en una, la otra lo sigue teniendo. Además, el trabajo de Adam quedaba sin usar.
- **El cierre manual hacía falta:** en una pista cubierta el GPS no funciona y, sin ese botón, el modo no servía de nada.
