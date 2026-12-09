## PS-93 y PS-95 · Perfil en el backend y amigos por nombre de usuario

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issues:** PS-93, PS-95

### Qué se ha hecho

- **PS-93: perfil del corredor.** Cada usuario tiene ahora:
  - un **nombre de usuario** público y único;
  - **peso** y **altura** (opcionales);
  - una **frase personal**;
  - una **foto de perfil**.

  Se leen y se cambian con `GET` y `PUT /api/perfil`. Son la base de la pantalla de perfil con logros (PS-94).
- **PS-95: amigos sin email.** Para añadir a un amigo ya no hace falta saber su correo. Se puede escribir su **nombre de usuario** (`luis_1234` o `@luis_1234`), su **ID de la app** (`#42`) o, como antes, su email. En la pantalla de Amigos se enseña arriba tu propio usuario e ID, con un botón **Copiar** para pasárselo a quien quieras. En las tarjetas sale el `@usuario` en lugar del email, que es más privado.

### Cómo se ha hecho

- **Base de datos:** columnas nuevas en `usuario`: `username` (única), `peso_kg`, `altura_cm`, `lema` y `foto`. Como el backend usa `ddl-auto=update`, Hibernate las crea solo al arrancar, también en TiDB Cloud. Son opcionales, así que las cuentas que ya existían siguen funcionando.
- **Nombre de usuario automático** (`NombresUsuario`):
  - Al registrarse se genera a partir del nombre, sin tildes, espacios ni símbolos, y con 4 cifras al azar: "Ana Pérez" → `anaperez_4821`.
  - Se comprueba que no exista ya.
  - A las cuentas antiguas se les asigna uno la primera vez que abren su perfil.
- **`PUT /api/perfil`** valida cada dato con mensajes en español:
  - nombre de usuario de 3 a 20 letras, números, puntos o guiones bajos;
  - peso entre 20 y 300 kg y altura entre 100 y 250 cm;
  - frase de 120 caracteres como máximo;
  - la foto tiene que ser una imagen PNG, JPEG o WebP en data URL, de 400 000 caracteres como máximo (el móvil la reduce antes de enviarla).

  Si el nombre de usuario ya lo tiene otro corredor, responde `409`.
- **Solicitudes de amistad:** el cuerpo acepta un campo nuevo `usuario`. El servicio decide qué es:
  - si tiene una `@` en medio, es un email;
  - si es `#número` o un número, es un ID;
  - si no, es un nombre de usuario.

  El campo `email` de antes sigue funcionando, para no romper a quien ya lo usaba. Si no se encuentra a nadie, el error dice exactamente qué no existe ("No hay ningún corredor con el ID #42").
- **Pruebas:**
  - Backend: 6 del perfil (usuario generado, cuenta antigua, guardar y borrar datos, usuario repetido → 409, datos incorrectos → 400 por campo, sin token → 401), 3 de cómo se forman los nombres y 5 de amigos por usuario, @usuario, #ID y email. Todas en verde en la integración continua.
  - Frontend: pruebas de la pantalla de Amigos actualizadas y nuevas. Pasan las 460.

### Por qué

- **Pedir el email de alguien para añadirlo es incómodo y poco privado.** Las apps sociales usan un nombre de usuario, y el ID es útil cuando todavía no lo recuerdas.
- **La foto se guarda en la base de datos como texto** y no en un servicio de archivos. Así no hace falta otra cuenta ni otro servidor, y como el móvil la reduce antes de subirla, pesa poco.
