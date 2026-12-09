## PS-104 · Cabeceras de seguridad en la web publicada

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-104

### Qué se ha hecho

La web publicada en Vercel envía ahora, en todas sus páginas, las cabeceras HTTP con las que el navegador la protege:

| Cabecera | Qué evita |
|---|---|
| `Content-Security-Policy` | Que se ejecute código o se carguen recursos de otros sitios. Solo se permiten nuestros archivos, los mapas de OpenStreetMap y la API de Render; si alguien consiguiera inyectar un `<script>`, el navegador no lo ejecutaría ni podría enviar datos fuera |
| `Strict-Transport-Security` | Que se abra la web por HTTP sin cifrar (dos años, también en subdominios) |
| `X-Frame-Options: DENY` y `frame-ancestors 'none'` | Que otra página meta la nuestra en un iframe para engañar al usuario (*clickjacking*) |
| `X-Content-Type-Options: nosniff` | Que el navegador ejecute un archivo como si fuera de otro tipo |
| `Referrer-Policy` | Que las direcciones completas de la app se envíen a otros sitios |
| `Permissions-Policy` | Que la web pida permisos que no usa: solo GPS y mantener la pantalla encendida; cámara, micrófono, pagos y USB quedan desactivados |
| `Cross-Origin-Opener-Policy` | Que una ventana de otro sitio controle la nuestra |

### Cómo se ha hecho

- Las cabeceras están en `src/frontend/vercel.json`, así que se aplican solas en cada despliegue.
- Para que la política pudiera ser estricta (`script-src 'self'`, sin `'unsafe-inline'`), se desactivó en `angular.json` la opción `inlineCritical`. Esa opción añadía un pequeño `<script>` dentro del `index.html` para cargar el CSS. Ahora la hoja de estilos se carga con un `<link>` normal y la web se ve igual.
- En los estilos se mantiene `'unsafe-inline'` porque Angular y Leaflet ponen estilos en línea. Esto no permite ejecutar código.
- Se probó en local con un servidor que envía exactamente las mismas cabeceras:
  - La web pública, la carrera simulada con los mapas, el login, el reloj de demostración, el service worker y las llamadas a la API funcionan sin ningún aviso.
  - Una petición de prueba a otro dominio sí quedó bloqueada.
- `scripts/comprobar-web.sh` comprueba ahora también estas cabeceras después de cada publicación.

### Por qué

- La web ya está en Internet para el cliente y maneja sesiones con token y la ubicación de los usuarios.
- Estas cabeceras son la protección básica que recomienda OWASP y no cambian nada de lo que ve el usuario.
