## PS-88 · Corregir errores de las pantallas de la app y la web

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-88 (historia PS-83)

### Qué se ha hecho

Se ha hecho una pasada por las pantallas de `/app` y `/web` y se han corregido los fallos que quedaban después de las revisiones del reloj (PS-90) y de accesibilidad (PS-89):
- La cabecera de la app decía siempre "Mis rutas", también en Amigos, Estadísticas y Ranking. Ahora enseña el título de cada pantalla.
- El resumen (`/app/resumen`) enseñaba una carrera de ejemplo como si fuera real al entrar sin haber corrido. Ahora dice que todavía no hay ninguna carrera terminada y propone elegir una ruta.
- El menú inferior, con 8 enlaces, se apretaba en móviles estrechos. Ahora se desplaza horizontalmente y cada enlace mide 44 px de alto.
- El login y el registro avisan de que el servidor está despertando si tarda más de 5 s.

### Cómo se ha hecho

- **Título de la cabecera.** Las rutas hijas de `AppInicio` llevan `data: { titulo }` en `app.routes.ts`. `AppInicio` escucha `NavigationEnd`, baja hasta la ruta más profunda y lee su título (`toSignal`).
- **Resumen.** `Resumen` ya no usa `CARRERA_EJEMPLO` por defecto: tiene una señal `hayCarrera` y, si no la hay, la plantilla muestra un mensaje con un enlace a `/reloj/elegir`.
- **Menú.** En `app-inicio.css`, `.menu-inferior` pasa a `overflow-x: auto` y los enlaces a `flex: 1 0 auto`, `min-height: 44px` y `white-space: nowrap`.
- **Servidor dormido.** `Login` y `Registro` arrancan un temporizador de 5 s al enviar el formulario; si sigue sin haber respuesta, muestran un aviso con `role="status"`. Se cancela al llegar la respuesta o al salir de la pantalla.
- **Pruebas.** 424 pruebas pasan y `ng build` compila sin avisos. Se añadieron pruebas del título de la cabecera, del resumen sin carrera y del aviso de servidor dormido. Las pruebas del resumen ahora guardan primero la carrera de ejemplo.

### Por qué

- **Título por ruta:** así cada pantalla nueva solo tiene que declarar su título y no hay que tocar la cabecera.
- **Sin datos inventados:** un corredor que abre el resumen sin haber corrido veía un resultado falso, lo que confunde más que un mensaje vacío.
- **Aviso de servidor dormido:** el plan gratis de Render tarda hasta un minuto en despertar y parecía que la app fallaba.

### Problemas encontrados

- El mapa del resumen sigue dibujando el circuito de ejemplo (`CIRCUITO_EJEMPLO`) con los tiempos de la carrera, porque el modelo `Carrera` del resumen no lleva coordenadas. Queda pendiente decidir si el resumen pasa a usar los puntos de la carrera real.
- El comportamiento con el servidor de Render dormido no se ha podido probar contra el servicio real desde el entorno de pruebas; se comprobó con temporizadores simulados.
