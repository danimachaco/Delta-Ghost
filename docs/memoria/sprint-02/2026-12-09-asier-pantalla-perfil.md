## PS-94 · Pantalla de perfil con logros y medallas

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-94

### Qué se ha hecho

Hay una pantalla nueva, **Perfil** (`/app/perfil`), con su propio botón en el menú. Está pensada para que el corredor vea lo que ha conseguido y le apetezca seguir, como en Strava:

- **Cabecera con foto:**
  - Al tocar la cámara se hace una foto nueva o se elige una de la galería. También se puede quitar.
  - Debajo salen el nombre, `@usuario · #ID`, la frase personal y desde cuándo corres ("Corriendo desde octubre de 2026").
- **Tus números:** carreras, distancia, tiempo, rutas, ritmo medio y mejor ritmo. Si has puesto tu peso y tu altura, también tu **IMC**.
- **Logros con medallas:** 12 logros de bronce, plata y oro.
  - Ejemplos: Primera zancada, Constancia, Primeros 5K, Explorador, Cazafantasmas (batir tu marca en una ruta), Semana de fuego (3 carreras en una semana), Rayo (bajar de 5:00 min/km), Media maratón y Maratoniano.
  - Las conseguidas brillan con el color de su metal. Las que faltan salen en gris, con una barra de progreso y lo que llevas ("12,4 / 21,1 km").
  - Arriba hay un contador "🏆 6 de 12".
- **Editar perfil:** nombre, nombre de usuario, peso, altura y frase.
- **Más:** accesos a Reloj, GPS, Web y Salir.

### Cómo se ha hecho

- **Logros** (`compartido/utilidades/logros.ts`):
  - Se calculan a partir de las estadísticas de la API de la PS-75 (`calcularLogros`), sin guardar nada nuevo en el servidor. Así siempre están al día y no hay que mantener otra tabla.
  - Primero salen los conseguidos y después los que tienes más cerca.
- **Foto** (`compartido/utilidades/imagen.ts`): se recorta en cuadrado por el centro y se reduce a 320×320 en JPEG antes de subirla. Una foto de 4 MB de la cámara pasa a unos 30 KB, dentro del límite del backend (PS-93).
- **Servicio `PerfilServicio`:** usa `GET` y `PUT /api/perfil`. Al guardar, pone al día también el nombre y el usuario de la sesión (`Auth.actualizarUsuario`), así la pantalla de Amigos enseña tu usuario nuevo al momento.
- **Formulario:** valida lo mismo que el backend y enseña sus errores, por ejemplo "Ese nombre de usuario ya lo usa otro corredor".
- **Si las estadísticas fallan**, el perfil se enseña igual, con ceros.
- **Accesibilidad:**
  - la foto tiene texto alternativo y la cámara se maneja con el teclado;
  - las barras son `progressbar` con su valor;
  - la pantalla se añadió a la revisión automática con axe-core.
- **Límite de tamaño del CSS por componente:** se subió a 12 kB (aviso) y 20 kB (error), porque las pantallas más visuales necesitan más estilos.
- **Pruebas:** 18 nuevas (logros, servicio y pantalla). Pasan las 477.
- **En el navegador**, con datos de prueba, se revisó la cabecera, las cifras, las medallas conseguidas y pendientes, y el formulario.

### Por qué

- **Las medallas y el progreso visible** son lo que hace que la gente vuelva a una app de deporte. Ver "te faltan 8,7 km para la medalla de media maratón" anima a salir otra vez.
- **Calcular los logros con las estadísticas** evita que se desincronicen y no añade trabajo al backend.
