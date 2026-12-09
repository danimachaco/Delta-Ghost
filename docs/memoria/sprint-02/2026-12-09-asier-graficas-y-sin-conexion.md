## PS-88 · Gráficas nuevas, resumen con datos reales y carreras sin conexión

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-88 (historia PS-83)

### Qué se ha hecho

1. **Gráfica "Tú frente a tu sombra"** en el resumen de la carrera: barras de tu tiempo y el de la sombra en cada sector, con leyenda.
2. **Gráfica "Cuánto has mejorado"** en las estadísticas: una barra horizontal por ruta con lo que has bajado desde la primera vez. Debajo, una tabla con el primer tiempo, el mejor y la mejora.
3. **El resumen usa datos de verdad.** Antes había dos fallos que no se veían a simple vista:
   - el mapa dibujaba siempre el **recorrido de ejemplo**, corrieras la ruta que corrieras;
   - la distancia era **inventada** (número de sectores × 500 m).

   Ahora el mapa es la ruta corrida y la distancia es la real.
4. **Carreras sin conexión.** Si al guardar la carrera no hay cobertura, ya no se pierde: se guarda en el móvil y se envía sola en cuanto vuelve la conexión o la próxima vez que se abre la app.

### Cómo se ha hecho

- **Componente `Grafico`:** acepta una **segunda serie** opcional (`serieExtra`), con leyenda, y **barras horizontales** (`horizontal`). Además, ya no falla en navegadores sin `matchMedia`.
- **Resumen:**
  - El modelo `Carrera` lleva ahora, de forma opcional, los puntos de la ruta y su distancia real, que rellena el reloj al pulsar "Ver resumen".
  - El mapa reparte la ruta en tantos tramos como sectores.
  - Si una carrera antigua no trae esos datos, se usa el cálculo de antes.
  - La pantalla se carga de forma diferida, para que Chart.js solo se descargue al abrirla. El paquete de la app pasó de 248 kB a 91 kB.
- **Estadísticas:** la gráfica de mejora usa `rutas[].mejoraSegundos`, que la API de la PS-75 ya enviaba y no se aprovechaba. Las rutas van ordenadas de la que más has mejorado a la que menos.
- **Servicio `CarrerasPendientes`:**
  - Guarda en `localStorage` las carreras que no se han podido enviar.
  - Las reenvía una a una al abrir la app (`provideAppInitializer`) y con el evento `online` del navegador.
  - Si el problema es la conexión, el servidor o la sesión, se reintenta. Solo descarta una carrera si el servidor la rechaza por estar mal (400, 404 o 422), porque repetirla no la arreglaría.
  - La pantalla de fin de carrera lo explica: "Sin conexión: guardada en el móvil. Se enviará sola al volver la cobertura".
- **Pruebas:** 19 nuevas (servicio de pendientes, estado sin conexión, gráficas, distancia real y opciones nuevas del gráfico). Pasan las 454.

### Por qué

- **La gráfica de sectores** es la que mejor enseña la idea de la app: ver de un vistazo en qué tramo ganas o pierdes contra tu sombra.
- **La de mejora** es la que más motiva al corredor.
- **El resumen falso** daba una mala imagen en una demo: enseñaba un circuito que no era el corrido.
- **Sin conexión:** al correr por el campo es normal quedarse sin cobertura. Perder una carrera terminada es lo peor que le puede pasar a un corredor.
