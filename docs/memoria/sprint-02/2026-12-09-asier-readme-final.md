## PS-87 · README final con instrucciones y capturas

**Autor:** Asier García · **Fecha:** 09/12/2026 · **Issue:** PS-87 (historia PS-83)

### Qué se ha hecho

El README del repositorio era una guía interna del equipo: explicaba cómo trabajar con Git y Claude, pero no **qué es la app**, cómo probarla ni con qué está hecha. Se ha reescrito como la portada del proyecto para cualquiera que llegue al repositorio: el profesor, el cliente o alguien que lo vea en GitHub.

### Cómo se ha hecho

- **Estructura:** índice y nueve apartados:
  1. qué hace la app (sus tres zonas);
  2. cómo probarla, en Internet y en local;
  3. tecnologías;
  4. arquitectura;
  5. estructura del repositorio;
  6. cómo trabajamos (Scrum y flujo de Git);
  7. calidad (pruebas, accesibilidad e integración continua);
  8. documentación;
  9. equipo.
- **Capturas** en `docs/capturas/`:
  - las de la web, el inicio de sesión y el reloj se sacaron con Chrome sin ventana (`--headless --screenshot`) desde la app en local;
  - las del destello verde y rojo, con la demo del reloj (`/reloj/demo`) en marcha, justo al terminar los dos primeros sectores.
- **Diagrama de arquitectura en Mermaid:** GitHub lo dibuja solo a partir del texto y no hay que mantener una imagen aparte.
- **Insignia de la CI** al principio, que dice en todo momento si `main` pasa las pruebas.
- **Se comprobó cada dato con el propio proyecto:** curso (portada de la memoria), librerías (`pom.xml`), puerto del proxy (`proxy.conf.json`) y pantallas existentes. Así se corrigieron, por ejemplo, el curso y que el backend usa jjwt y BCrypt, no Spring Security completo.
- **`CLAUDE.md`:** la estructura del repositorio se puso al día (workflows, capturas, despliegue) y se añadió la decisión de la integración continua.
- **Ramas:** se borraron de GitHub las ramas que ya estaban fusionadas en `main`. Su historial sigue en los merge commits.

### Por qué

- **El README es lo primero que se ve** del proyecto en GitHub y en la entrega: tiene que decir en un minuto qué es, cómo probarlo y cómo está hecho.
- **Capturas de la demo y no de una carrera real:** la demo se puede repetir siempre igual, sin salir a correr ni tener GPS.
