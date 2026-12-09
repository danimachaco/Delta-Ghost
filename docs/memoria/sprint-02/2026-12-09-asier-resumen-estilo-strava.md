## PS-98 · Resumen final de la carrera al estilo de Strava

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-98

### Qué se ha hecho

El resumen que se abre al terminar una carrera (`/app/resumen`) ahora es como el de una actividad de Strava:

- **Cabecera de la actividad:** "🏃 Carrera contra tu sombra · miércoles, 9 de diciembre · 18:30", con tu tiempo total y la diferencia con la sombra.
- **Mapa con la línea que has corrido de verdad**, encima de la ruta que tocaba correr (en discontinua), con la bandera 🏁 en la salida.
- **Seis cifras:** distancia, tiempo, ritmo medio, velocidad media, **desnivel positivo** y sectores ganados a la sombra.
- **Parciales por km:** el ritmo de cada kilómetro con una barra. El más rápido sale en naranja con 🔥.
- **Perfil de altura:** un gráfico de la altura a lo largo de la ruta, con la subida, la bajada y la altura mínima y máxima.
- **Debajo sigue lo que ya había:** la lista de sectores, la gráfica "Tú frente a tu sombra" y el mapa por sectores.

### Cómo se ha hecho

- **Altitud:** el GPS ya la daba (`coords.altitude`), pero no se guardaba.
  - Ahora las lecturas y los puntos de la carrera llevan un campo opcional `altitud`, que solo se añade si el GPS la da. En los ordenadores no suele venir, y entonces el desnivel sale como "—" y no hay perfil.
  - El backend ignora ese campo al guardar la carrera, así que no cambia nada en la API.
- **Datos del resumen:** el reloj guarda ahora también los puntos corridos, el tiempo del cronómetro y la fecha.
- **Cálculos** (`compartido/utilidades/resumen-carrera.ts`), funciones puras fáciles de probar:
  - `parcialesPorKm`: calcula en qué segundo pasaste por cada km **interpolando** entre las dos lecturas del GPS de alrededor, porque el GPS casi nunca da una lectura justo en el km. El último tramo cuenta si tiene al menos 100 m.
  - `calcularDesnivel`: suma subidas y bajadas, pero **ignora los cambios de menos de 3 m**. El GPS "tiembla" en vertical y, sin ese umbral, una ruta llana sumaría decenas de metros falsos.
  - `perfilAltura`: deja como mucho 40 puntos para que el gráfico se lea bien.
- **Reutilización:** el mapa es el `MapaVivo` de la PS-96 y el perfil usa el componente `Grafico` de la PS-76.
- **Las carreras antiguas**, que no tienen estos datos, se siguen viendo como antes.
- **Pruebas:** 10 nuevas (parciales, interpolación, desnivel con ruido, sin altitud, perfil y pantalla). Pasan las 490.
- **En el navegador**, con una carrera de ejemplo de 3 km por el Retiro, se revisaron el mapa, las cifras, los parciales con el más rápido destacado y el perfil de altura.

### Por qué

- **Los corredores están acostumbrados al resumen de Strava:** sin mapa, parciales ni desnivel, el resumen se quedaba corto.
- **Con los parciales y el perfil se ve dónde se ganó o se perdió tiempo:** por ejemplo, que el km más lento coincide con la subida.
