## PS-85 · Limitar los intentos de inicio de sesión

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-85 (historia PS-83)

### Qué se ha hecho

El inicio de sesión dejaba probar contraseñas sin límite, así que un programa podía intentar miles hasta acertar (lo que se llama un ataque de **fuerza bruta**). Ahora, **después de 5 contraseñas incorrectas seguidas** para el mismo email, ese email queda **bloqueado 15 minutos**. Mientras dura, la API responde `429 Too Many Requests` con el mensaje "Demasiados intentos fallidos. Vuelve a intentarlo dentro de 15 minutos.", y la app lo enseña tal cual.

### Cómo se ha hecho

- **`LimiteIntentosLogin`** (`servicio/`):
  - Cuenta los fallos de cada email en memoria, en un `ConcurrentHashMap`, sin distinguir mayúsculas ni espacios.
  - Al quinto fallo guarda hasta cuándo dura el bloqueo.
  - Un inicio de sesión correcto borra los fallos, y cuando el bloqueo termina se empieza de cero.
  - Usa un `Clock`, así las pruebas pueden adelantar el tiempo sin esperar 15 minutos de verdad.
- **`AuthService.iniciarSesion()`:**
  - Primero comprueba el bloqueo y después la contraseña.
  - Si está bloqueado, ni siquiera mira la contraseña. Así un atacante no sabe si ha acertado.
  - Se mantiene el mismo error para un email que no existe y para una contraseña incorrecta, para no revelar qué emails están registrados.
- **`DemasiadosIntentosException`**, que `GlobalExceptionHandler` convierte en `429 { error }`. El frontend ya enseñaba el `error` del servidor en los códigos que no trata aparte, así que no ha hecho falta tocarlo.
- **Pruebas:**
  - 4 unitarias del límite, con un reloj de prueba: hasta 4 fallos no bloquea; al quinto bloquea 15 minutos y se desbloquea al pasar; el bloqueo no distingue mayúsculas ni espacios; un acierto olvida los fallos.
  - 1 de la API completa: 5 fallos y después un `429` aunque la contraseña sea la buena.

  Las comprueba la integración continua de GitHub (PS-86).

### Por qué

- **Es la defensa básica** que tiene cualquier servicio con contraseñas, y la PS-84 ya había dejado el backend publicado con HTTPS.
- **Se guarda en memoria y no en la base de datos:** en el plan gratis de Render hay un solo servidor, y si se reinicia, que se olviden los fallos no es grave.

### Limitaciones

- Alguien que conozca tu email podría bloquearte la cuenta 15 minutos fallando a propósito. Es el precio habitual de este tipo de límite.
- Si hubiera varios servidores, el contador debería guardarse en un sitio compartido (la base de datos o una caché).
