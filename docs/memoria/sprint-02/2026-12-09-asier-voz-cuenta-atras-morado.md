## PS-90 · Avisos por voz, cuenta atrás y sector morado en la carrera real

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-90 (historia PS-83)

### Qué se ha hecho

Son tres mejoras del reloj pensadas para correr de verdad, no solo para verlo en la pantalla:

1. **Avisos por voz:**
   - Al terminar cada sector el móvil dice, por ejemplo, "Sector 2. 3,2 segundos mejor que tu sombra". En la meta dice el resultado final: "Meta. Has ganado a tu sombra por 12 segundos".
   - Se pueden apagar en "Elige sombra" con la casilla "Avisos por voz", y la elección se recuerda.
2. **Cuenta atrás de salida:**
   - Al pulsar Empezar sale un 3, 2, 1 grande sobre la esfera, que también se dice por voz y hace vibrar el móvil, como el semáforo de una salida de F1.
   - Mientras cuenta, se puede cancelar la salida.
3. **Sector morado en una carrera de verdad:**
   - Si haces un sector más rápido que el mejor tiempo de **todos los corredores** de la ruta, el destello es morado.
   - Hasta ahora el morado solo salía con los botones de prueba.

### Cómo se ha hecho

- **Servicio `Voz`** (`core/servicios/voz.ts`):
  - Usa la síntesis de voz del propio navegador (Web Speech API), sin librerías y sin conexión.
  - Habla en español (`es-ES`) y corta el aviso anterior si llega uno nuevo.
  - Si el navegador no sabe hablar, no hace nada.
  - Las funciones `segundosParaDecir()` y `cuantosSegundos()` dicen los tiempos como se dicen en español: "3,2 segundos", "1 segundo".
- **Sector morado:**
  - El backend ya calculaba el mejor tiempo de cada sector entre todos los corredores (`GET /api/rutas/{id}/sectores/mejores`, PS-67), pero el frontend no lo usaba.
  - Ahora "Elige sombra" lo descarga junto con las sombras y se lo pasa a `Carrera.iniciar()`. Al cerrar un sector, la carrera lo compara: si tu tiempo es menor que el mejor, el aviso es `morado`.
  - Solo se usa cuando los sectores del backend coinciden con los de la sombra. Si no llegan (servidor antiguo, sin conexión), simplemente no hay morado.
- **Cuenta atrás:** en `ElegirSombra` hay un temporizador de 1 segundo que muestra 3, 2 y 1 (anunciados también a los lectores de pantalla) y después empieza la carrera. La casilla de la voz y el botón de cancelar miden 44 px, para tocarlos bien con el dedo.
- **Pruebas:** 18 nuevas o adaptadas:
  - la voz y su preferencia;
  - el morado, con y sin mejores sectores;
  - las frases de cada sector y de la meta;
  - la cuenta atrás y cancelarla;
  - la nueva llamada a la API.

  Pasan las 437 y la build no tiene errores ni avisos.

### Por qué

- **La voz:** corriendo no se puede mirar el reloj cada pocos segundos. Oír el aviso es como la radio del equipo en la F1 y encaja con la idea de la app.
- **La cuenta atrás:** antes la carrera empezaba en el mismo momento de tocar la pantalla, con el móvil todavía en la mano. Tres segundos dan tiempo a guardarlo y salir.
- **El morado desde el backend:** el cálculo ya existía y estaba probado. Solo faltaba conectarlo, sin repetir la lógica en el frontend.
