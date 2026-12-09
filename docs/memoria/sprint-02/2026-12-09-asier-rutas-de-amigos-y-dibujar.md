## PS-101 · Correr las rutas de tus amigos y dibujar una ruta en el mapa

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-101

### Qué se ha hecho

- **Rutas de tus amigos** (`/app/rutas-amigos`):
  - Lista las rutas que han creado tus amigos, con el autor, la distancia y el tiempo de la sombra.
  - Arriba, un mapa dibuja la ruta que eliges.
  - Cada ruta tiene un botón **👻 Correr**, que abre "Elige sombra" en el reloj, y otro de ranking 🏆.
- **Dibujar una ruta** (`/app/dibujar`):
  - El mapa se centra donde estás, y cada vez que lo tocas se añade una marca. Se ven las marcas y los km.
  - Hay botones para **Deshacer** y **Borrar** las marcas, y una casilla para **cerrar el circuito** (volver a la salida).
  - Le pones un nombre y eliges el **ritmo de tu primera sombra** (de 3:30 a 8:00 /km). La pantalla te dice cuánto tardará la sombra.
  - **Guardar y correr** guarda la ruta y te lleva directamente a "Elige sombra".
- **Atajos:** en "Mis rutas" hay dos accesos nuevos: 👥 Rutas de amigos y ✏️ Dibujar ruta.
- **Fin automático:** al correr cualquier ruta, la carrera termina sola al llegar a la meta. Eso ya lo hacía el servicio `Carrera`; ahora funciona igual con las rutas dibujadas y con las de tus amigos.

### Cómo se ha hecho

- **Backend:**
  - Nuevo `GET /api/rutas/amigos`, que devuelve las rutas de tus amigos aceptados, de la más reciente a la más antigua.
  - Cada ruta trae ahora `autor: { id, nombre }`. El email nunca se envía.
  - Solo salen rutas de amigos: se mantiene la decisión de que la ubicación de las rutas no se enseña a desconocidos.
  - Pruebas en `RutasDeAmigosControllerTest`.
- **La ruta dibujada se guarda con el mismo `POST /api/rutas` de siempre:**
  - `rutaDibujada()` rellena el trazado con un punto cada 20 m como mucho, como haría el GPS. Así la sombra avanza suave y los sectores se reparten bien.
  - A cada punto le pone el tiempo que tardaría alguien al ritmo elegido. Esa es la "grabación" de la ruta, y por eso la primera sombra corre justo a ese ritmo.
  - No hacía falta tocar el backend.
- **`MapaVivo`** tiene dos opciones nuevas:
  - `centro`: dónde centrar el mapa la primera vez.
  - `encuadrar`: con `false`, el mapa no se reencuadra con cada toque mientras dibujas.
  - Además, la ruta de fondo se vuelve a encuadrar cuando cambia.
- **GPS al dibujar:** solo se usa para centrar el mapa y se apaga en cuanto da tu posición, para no gastar batería.
- **Accesibilidad:**
  - Las dos pantallas están en `accesibilidad.spec.ts`.
  - Los botones miden 44 px.
  - Los enlaces dicen a qué ruta van ("Correr Vuelta al Retiro").
  - Las cifras del dibujo se anuncian con `aria-live`.
- **Pruebas:** 19 nuevas (trazado y tiempos, circuito cerrado, pantallas y errores). Pasan las 516.
- **En el navegador** se comprobó que un toque real en el mapa añade una marca.

### Por qué

- **Para tener una ruta antes no había más remedio que correrla.** Ahora puedes preparar una ruta nueva desde casa o correr las de tus amigos, y así hay muchas más sombras contra las que competir.
- **El ritmo elegido convierte la ruta dibujada en un objetivo:** "a 6:00 /km tardarías 12:14; ahora intenta batirlo".
