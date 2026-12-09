## PS-103 · Web pública completa: eslogan, sectores, fotos del reloj y carrera simulada

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-103

### Qué se ha hecho

La web pública (`/web`, la que se abre al entrar en el enlace) tenía un título y tres tarjetas. Ahora es la página de presentación del producto, pensada para que la vea el cliente:

- **Portada:**
  - Título "Ruta Fantasma" y, debajo, el eslogan: **"Tu rival más duro eres tú. Hoy le vas a ganar."**
  - Una frase que explica la idea y dos botones: *Empieza gratis* y *Ver el reloj en acción*.
  - A la derecha, un **reloj animado**: tú (morado) y tu sombra (gris) dan vueltas por una ruta con curvas, con la diferencia en verde.
- **Cómo funciona:** tres pasos.
  1. Graba o dibuja tu ruta.
  2. Corre contra tu sombra.
  3. Gana sector a sector.
- **Sectores, como en la Fórmula 1:**
  - Explica qué es un sector y qué significa cada color: verde (más rápido que tu sombra), rojo (más lento) y morado (el mejor de todos).
  - Una barra de ejemplo y **dos fotos del reloj de verdad**, una con el sector en verde y otra en rojo.
- **"Pruébalo: una vuelta al Retiro":** una **carrera simulada sobre el mapa real**, por las calles alrededor del parque del Retiro (no un círculo).
  - 🏃 tú contra 👻 tu sombra.
  - Al lado, el marcador del reloj: tiempo, km y diferencia.
  - Cada sector se pinta de su color al cerrarlo, en el mapa y en el panel, con un destello.
  - Se puede pausar y elegir la velocidad (x10, x30, x60).
  - Al llegar a meta sale el **resumen**: tu tiempo, el de tu sombra, la diferencia, la distancia, el ritmo medio, los sectores ganados y "¡Has batido a tu sombra!".
- **Todo lo que trae:** diez tarjetas, una por función: reloj con sombra, GPS con mapa, resumen tipo Strava, rankings y retos, leyenda local, entrenamientos, dibujar rutas, amigos, logros y vuelta rápida.
- **Cierre:** una llamada final ("¿Listo para ganarle a tu sombra?") y un pie con enlaces.

### Cómo se ha hecho

- **La simulación** (`zonas/web/simulacion/`):
  - Sus cálculos son funciones puras que se prueban aparte.
  - La ruta son las esquinas reales de la vuelta al Retiro, rellenadas con un punto cada 20 m. Para eso se reutiliza `rutaDibujada` de la PS-101.
  - La sombra va a 5:30 /km. Tú vas un poco más rápido en el sector 1, más lento en el 2 (la cuesta) y mucho más rápido en el 3.
  - La posición de cada corredor en cada segundo se calcula con una búsqueda binaria e interpolando.
  - La diferencia se mide en el mismo punto de la ruta, como hace el reloj.
  - Se usa Leaflet, que ya estaba en el proyecto.
  - No hace falta backend ni sesión, así que cualquiera puede verla.
- **El reloj de la portada** se anima solo con CSS (`offset-path`). Con "reducir movimiento" activado, los puntos se quedan quietos.
- **Las fotos del reloj** se copiaron de `docs/capturas/` a `public/web/` y tienen texto alternativo que describe lo que se ve.
- **Accesibilidad:**
  - Los cambios de sector se anuncian a los lectores de pantalla.
  - Los botones de velocidad usan `aria-pressed`.
  - La página sigue pasando `accesibilidad.spec.ts` (WCAG 2.1 AA).
  - En el móvil (375 px) no hay desplazamiento horizontal.
- **Pruebas:**
  - 14 nuevas: cálculos de la simulación, el componente con temporizadores falsos y la portada.
  - Pasan las 549 y la build no da avisos.
- **En el navegador** se vio la carrera completa: los sectores salen verde, rojo y morado, y el resultado final es −21,9 s.

### Por qué

- **La web es lo primero que ve el cliente** y era muy pobre: no explicaba qué es un sector ni enseñaba el reloj.
- **Con la carrera simulada se entiende la idea en 30 segundos**, sin tener que salir a correr ni crear una cuenta.
