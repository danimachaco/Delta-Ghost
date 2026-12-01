## PS-90 · Corregir errores del reloj

**Autor:** Asier García · **Fecha:** 01/12/2026 · **Issue:** PS-90 (historia PS-83)

### Qué se ha hecho

Se revisó la zona del reloj (`/reloj`) pantalla por pantalla, con el navegador y con pruebas, antes de la release v1.0. Salieron cinco errores y se corrigieron todos:

1. **En una carrera de verdad no saltaban los destellos de sector.** La comparación por sectores (PS-48) solo estaba conectada en la demo del proyector. Al correr contra la sombra, el reloj nunca se ponía verde ni rojo al acabar un sector, aunque eso es lo principal de la app. Solo se veía con los botones de prueba.
2. **La diferencia con la sombra iba a saltos.** Se movía en diente de sierra (+0,8 s → −0,2 s → +0,8 s…) y el reloj pasaba de verde a rojo cada segundo cuando ibas cerca de la sombra.
3. **El modo vuelta rápida (`/reloj/vueltas`) había desaparecido.** Su ruta se borró al subir la PS-81, que se hizo sobre una copia antigua de `reloj.routes.ts`. El enlace "¿Corres en pista?" llevaba a una página vacía.
4. **En vuelta rápida, dos vueltas seguidas del mismo color no volvían a lanzar el destello.** La PS-82 lo había arreglado en el reloj de la carrera, pero no en esta pantalla.
5. **"Ver resumen" enseñaba una carrera inventada.** El botón salía incluso sin haber corrido y siempre abría la carrera de ejemplo de 5 sectores. Además, en el reloj real seguían los botones "Prueba (temporal)".

### Cómo se ha hecho

- **Destellos en la carrera real** (`core/servicios/carrera.ts`):
  - Al llamar a `iniciar()` se prepara la comparación por sectores (servicio `Sectores`, PS-48). Si el backend manda los sectores con la sombra, se usan esos; si no, la ruta se divide en 3.
  - Con cada lectura del GPS se comprueba si acaba de terminar un sector y se lanza el aviso verde o rojo (`AvisoSector`, PS-49).
  - Los sectores terminados se guardan en la nueva signal `sectoresTerminados`.
  - La demo prepara la carrera sin `iniciar()` y compara los sectores por su cuenta, así que no se avisa dos veces. Una prueba lo comprueba.
- **Diferencia estable:**
  - *El problema:* se restaba el tiempo de *ahora*, que avanza cada milisegundo, al de la sombra en tu última posición, que solo cambia con cada lectura del GPS (una por segundo).
  - *La solución:* ahora se calcula en el momento de tu última lectura, con milisegundos.
  - Si pasan más de 2 s sin lecturas (`MARGEN_SIN_LECTURAS_S`), estás parado o sin señal, y la diferencia vuelve a crecer con el reloj, sin saltos.
- **Ruta recuperada** en `reloj.routes.ts`. Se añadió `reloj.routes.spec.ts`, que comprueba la lista completa de pantallas del reloj; si otra subida borra alguna, la prueba falla.
- **Destello de vuelta rápida:** se aplica el mismo `@for` por `secuencia` que usa el reloj desde la PS-82, que crea el destello de nuevo en cada vuelta.
- **Resumen real:**
  - "Ver resumen" solo aparece con una carrera terminada que tenga al menos un sector.
  - Guarda los tiempos de verdad de cada sector, los tuyos y los de la sombra.
  - Se borró el componente temporal `prueba-avisos`, siguiendo las instrucciones de su propio archivo, porque los avisos ya los lanza la carrera.
- **Pruebas:** 10 nuevas o adaptadas. Pasan las 393 y `npx ng build` termina sin errores ni avisos.
- **En el navegador**, con la demo, la diferencia va ahora de 0,0 a −1,1 s sin saltos y el reloj se queda en verde. Antes cambiaba de color cada segundo.

### Por qué

- **La comparación va en el servicio `Carrera` y no en la pantalla:** la carrera sigue viva aunque cambies de pantalla, y así cualquier pantalla del reloj recibe los avisos sin repetir código.
- **El margen de 2 s:** el GPS da una lectura por segundo, así que corriendo nunca se llega a él. Si te paras, el reloj sigue diciéndote que la sombra se aleja.
- **Solo se cambió lo necesario en el trabajo de otros compañeros:** de la demo y del marco de la PS-81 no se tocó nada.

### Problemas encontrados

- La ruta de vuelta rápida se perdió sin que fallara ninguna prueba, porque ninguna miraba la lista de rutas. Por eso se añadió `reloj.routes.spec.ts`.
- Al pasar prettier por la carpeta del reloj se reformatearon archivos de otros compañeros. Se deshicieron esos cambios para no mezclarlos con esta tarea.
