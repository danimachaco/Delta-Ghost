## PS-85 · Corregir errores de la API

**Autor:** Adam · **Fecha:** 01/12/2026 · **Issue:** PS-85

### Qué se ha hecho

Se ha buscado qué peticiones hacían fallar la API, con una batería de pruebas sobre el código y consultas de solo lectura a la API publicada, y se han corregido los errores encontrados.

### Cómo se ha hecho

| Error | Antes | Ahora |
|---|---|---|
| Contraseña de más de 72 bytes (con `ñ`, tildes o emojis) | `500` | `400` con el motivo |
| Token de una cuenta borrada al crear una ruta | `500` | `401` |
| Clave duplicada por dos peticiones iguales a la vez | `500` | `409` |
| Carrera de 0 segundos | Se guardaba y era el récord | `400` |
| Carrera a medias (11 m de una ruta de 1,1 km) | Se guardaba y podía ser el récord | `400` si no llega al 80 % de la ruta |
| Ruta de 0 segundos | Se guardaba | `400` |
| Texto donde va un número (`/api/rutas/abc`) | `400` sin mensaje propio | `400` con mensaje en español |
| Direcciones, métodos o formatos no admitidos | Mensaje en inglés | `404`, `405` y `415` en español |
| Punto vacío en la lista | "must not be null" | Mensaje en español |
| Error inesperado | Respuesta de Spring | `500` sin detalles internos, que quedan en el log |

- **`GlobalExceptionHandler`** responde a todo con `{ error }`, el formato que entiende el frontend, y conserva el código y las cabeceras de Spring.
- **`TokenInterceptor`** comprueba que la cuenta del token sigue existiendo.
- **`CarreraService`** exige haber recorrido al menos el 80 % de la ruta.
- **Pruebas:** 9 nuevas en `ErroresApiTest` (82 en total).

### Por qué

- **El 80 %** deja margen para la imprecisión del GPS: el reloj da la meta por alcanzada con hasta un 10 % menos. Solo se compara la distancia, no que se siga el mismo camino.
- **Comprobar la cuenta en cada petición** cuesta una consulta, pero evita que un token siga valiendo hasta 24 horas después de borrar la cuenta.

### Problemas encontrados

- Las carreras y rutas incorrectas que ya estuvieran guardadas no se borran: habría que revisarlas en la base de datos.
- El `409` de las peticiones simultáneas se prueba en el manejador de errores, no con dos peticiones reales a la vez.
