## PS-102 · Entrenamientos personalizados guiados por el reloj

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-102

### Qué se ha hecho

- **Pantalla de entrenamientos** (`/app/entrenar`, también en "Mis rutas" y en "Elige ruta" del reloj):
  - Hay cinco planes ya hechos, sobre todo para quien empieza:
    - Mis primeros 3 km: dos suaves y el tercero apretando.
    - Correr y andar: 5 × 400 m corriendo y 200 m andando.
    - Progresivo 5 km.
    - Tirada larga 6 km.
    - Series de 1 km.
  - Cada plan tiene una barra con un segmento por tramo. El ancho es la distancia, y cuanto más intenso es el color, más rápido es el tramo: se ve de un vistazo dónde hay que apretar.
- **Crear tu propio entrenamiento por tramos:**
  - Cada tramo tiene sus km, su ritmo (de 3:30 a 11:00 /km) y el aviso que dirá el reloj ("Suave", "¡Aprieta!").
  - Por ejemplo, "hasta el km 2 a 7:00 y el km 3 a 6:30". La pantalla calcula los km totales y el tiempo aproximado.
  - Se guarda en el dispositivo y se puede borrar.
- **El reloj te guía** (`/reloj/entreno?id=…`):
  - Enseña en qué tramo vas, tu ritmo de los últimos 200 m en grande, el objetivo y si vas ✅ En ritmo, ⏫ Acelera o ⏬ Frena.
  - También enseña una barra con lo que falta del tramo y el tiempo.
  - El borde de la esfera se pone verde o rojo.
  - Por voz anuncia cada tramo nuevo y te avisa si te sales del ritmo.
  - Termina solo al acabar el último tramo y enseña cuántos tramos has cumplido y el ritmo de cada uno.

### Cómo se ha hecho

- **Los cálculos son funciones puras** (`compartido/utilidades/entreno.ts`), fáciles de probar:
  - `tramoEn`: en qué tramo vas y cuánto te falta.
  - `ritmoReciente`: tu ritmo con los últimos 200 m. Así reacciona rápido cuando cambias de ritmo, pero sin dar saltos.
  - `juzgarRitmo`: compara con el objetivo con un margen de ±15 s/km. Recuerda que un ritmo con más segundos por km es más lento.
- **Los avisos de voz no agobian:** salta uno cada vez que te sales del ritmo, nunca dos en menos de 30 s, y no se repite si sigues igual. Lo mismo que dice la voz se anuncia a los lectores de pantalla.
- **La pantalla del reloj tiene su propio `Cronometro`** (proveedor del componente). Así nunca se mezcla con el de una carrera contra la sombra.
- **Reutilización:** usa el `Gps` (solo lecturas buenas), la `Voz` y la `PantallaEncendida` que ya existían.
- **Los entrenamientos se guardan en `localStorage`**, no en el backend: no son rutas y se pueden hacer en cualquier sitio. Por eso la pantalla no pide iniciar sesión.
- **Pruebas:**
  - 21 nuevas: cálculos, servicio, pantalla de la app y reloj, que se probó con un GPS y un cronómetro falsos.
  - Gracias a ellas se encontró un fallo y se corrigió: si te salías del ritmo justo después del aviso de salida, el "acelera" no llegaba a decirse.
  - Pasan las 537.
- **En el navegador** se comprobó el reloj con lecturas de GPS de verdad, simuladas a 7:25 /km: sale "✅ En ritmo" con un objetivo de 7:30.

### Por qué

- **Quien empieza no sabe a qué ritmo ir** y suele salir demasiado rápido. Un plan por tramos con avisos le dice en todo momento si tiene que acelerar o frenar.
- **Es como llevar un entrenador en el reloj.** Además, completa la idea de la app: en lugar de correr contra tu sombra, corres contra un ritmo objetivo.
