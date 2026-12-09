## PS-99 y PS-100 · Ranking con podio, retos a otros corredores y leyenda local

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issues:** PS-99, PS-100

### Qué se ha hecho

- **Podio con emojis (PS-99).** Los tres primeros del ranking llevan 🥇 🥈 🥉 y el resto su puesto ("4.º").
- **Retar a cualquiera del ranking (PS-99).**
  - Cada fila que no es la tuya tiene un botón **⚔️ Retar**.
  - El botón abre "Elige sombra" en el reloj con la sombra de ese corredor ya elegida y puesta arriba ("⚔️ Reto: Daniel · 24:50"). Luego corres contra su mejor marca, con sus sectores.
- **Leyenda local (PS-100).**
  - Una tarjeta con 👑 dice quién ha corrido más veces la ruta en los últimos 90 días, como las "Local Legends" de Strava. Su fila lleva también la corona.
  - Si eres tú, te lo dice ("¡Eres la leyenda local!"). Si no, te anima a correr más veces para quitarle la corona.

### Cómo se ha hecho

- **Backend:**
  - Nuevo tipo de sombra `CORREDOR` en `GET /api/rutas/{id}/sombra?tipo=CORREDOR&corredorId=ID`. Devuelve la mejor marca de ese corredor en la ruta.
    - No hace falta ser su amigo: su tiempo ya se ve en el ranking y la ruta ya es visible para ti.
    - Sin `corredorId` responde 400. Si ese corredor no ha corrido la ruta, 404.
  - El ranking (`GET /api/rutas/{id}/ranking`) trae un campo nuevo, `leyenda: { usuario, carreras, tuya }`.
    - Cuenta las carreras de cada corredor de los últimos 90 días; la grabación de la ruta cuenta como una.
    - Si hay empate, gana quien corrió más recientemente.
    - Si nadie la ha corrido, `leyenda` es null.
  - Pruebas nuevas en `RankingControllerTest` y `SombraPorTipoControllerTest`. La CI está en verde.
- **Frontend:**
  - El ranking calcula la medalla de cada puesto y crea el enlace del reto (`/reloj/sombra?ruta=7&reto=CORREDOR&corredor=2&nombre=Daniel`).
  - "Elige sombra" lee el reto de la URL.
    - Si el id no es un número, ignora el reto y la pantalla funciona como siempre.
    - Con el reto hay cuatro opciones, y la esfera del reloj crece un poco para que quepan sin desplazar.
  - Si el servidor es antiguo y no manda `leyenda`, la tarjeta no sale.
- **Accesibilidad:**
  - Las medallas son decorativas (`aria-hidden`), porque el orden de la lista ya da el puesto.
  - Cada botón de reto se llama "Retar a Nombre" y mide 44 px.
  - La corona de la fila tiene `aria-label="Leyenda local"`.
- **Pruebas:** 7 nuevas en el frontend (podio, leyenda, leyenda tuya, sin leyenda, botones de reto, reto en el reloj y reto mal formado). Pasan las 497.
- **En el navegador** se revisaron el ranking y la esfera del reloj con el reto.

### Por qué

- **El ranking era una lista fría:** solo daba información. Con el botón de retar, se convierte en una invitación a correr contra la sombra de otra persona, que es la idea central de la app.
- **La leyenda local premia la constancia y no solo la velocidad.** Así, un corredor lento que sale mucho también tiene algo que ganar en cada ruta.
