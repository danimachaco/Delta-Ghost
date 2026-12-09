# Ruta Fantasma

[![CI](https://github.com/danimachaco/Delta-Ghost/actions/workflows/ci.yml/badge.svg)](https://github.com/danimachaco/Delta-Ghost/actions/workflows/ci.yml)

**Corre contra tu mejor marca.** Ruta Fantasma es una app de reloj para correr en la que compites contra tu
"sombra": la grabación de tu mejor carrera en esa ruta. En la pantalla ves dos puntos, tú y tu sombra, y al
acabar cada tramo el reloj te avisa, como en la Fórmula 1: **verde** si has ido más rápido que tu sombra,
**rojo** si has ido más lento y **morado** si has hecho el tramo más rápido de todos los corredores.

Proyecto de **Desarrollo de Interfaces (1º DAM, curso 2026-2027)** hecho con **Scrum**.

### 👉 Pruébala: **https://ruta-fantasma-red.vercel.app**

Ábrela en el navegador del móvil, crea una cuenta y, si quieres, instálala como app ("Añadir a pantalla de
inicio"). Para ver el reloj en acción sin salir a correr: **https://ruta-fantasma-red.vercel.app/reloj/demo**

| Vas por delante de tu sombra | Tu sombra va por delante |
|:---:|:---:|
| ![Sector en verde: has ganado el tramo a tu sombra](docs/capturas/sector-verde.jpg) | ![Sector en rojo: tu sombra ha ganado el tramo](docs/capturas/sector-rojo.jpg) |

---

## Índice

1. [Qué hace la app](#qué-hace-la-app)
2. [Probarla](#probarla)
3. [Tecnologías](#tecnologías)
4. [Arquitectura](#arquitectura)
5. [Estructura del repositorio](#estructura-del-repositorio)
6. [Cómo trabajamos](#cómo-trabajamos)
7. [Calidad: pruebas, accesibilidad e integración continua](#calidad-pruebas-accesibilidad-e-integración-continua)
8. [Documentación](#documentación)
9. [Equipo](#equipo)

---

## Qué hace la app

La app tiene tres partes, y cada una se carga por separado:

### ⌚ El reloj (`/reloj`)

- **Carrera contra tu sombra:**
  - Eliges una ruta y contra qué sombra corres: tu mejor marca, tu última carrera o la grabación original.
  - Tras una **cuenta atrás de 3 segundos** sales a correr.
  - El reloj enseña tu tiempo, los kilómetros, la diferencia con la sombra y los dos puntos sobre la ruta.
- **Avisos por sectores al estilo F1:**
  - Al acabar cada tramo, un destello verde, rojo o morado, con vibración.
  - Una forma (▲, ▼ o ★) para quien no distingue los colores.
  - Un **aviso por voz**: "Sector 2. 3,2 segundos mejor que tu sombra".
- **Modo vuelta rápida** para correr en pista: cada vuelta se compara con las anteriores, y hay un botón para cerrar la vuelta a mano si el GPS falla.
- **Fin de carrera:**
  - Tu resultado y el de cada sector.
  - El botón para guardarla.
  - Si no hay cobertura, la carrera se guarda en el móvil y se envía sola después.
- **Demo para proyector** (`/reloj/demo`): una carrera simulada, sin GPS ni conexión.

### 📱 La app del móvil (`/app`)

- **Registro e inicio de sesión.**
- **Mis rutas:** grabar una ruta con el GPS y ver todas tus rutas con su distancia y su tiempo.
- **Amigos:** enviar y aceptar solicitudes. Tus amigos pueden correr tus rutas.
- **Ranking por ruta:** tu tiempo frente al de tus amigos.
- **Resumen de la carrera:**
  - cada sector, en texto y en una gráfica tú frente a tu sombra;
  - un mapa con la ruta coloreada por sectores.
- **Estadísticas** (con Chart.js):
  - kilómetros por semana;
  - evolución de tu ritmo;
  - cuánto has mejorado en cada ruta;
  - tus últimas carreras.

### 🌐 La web pública (`/web`)

Presenta el producto y lleva al reloj y a la app.

La app es una **PWA**: se instala en el móvil desde el navegador y funciona sin conexión.

| Web pública | Iniciar sesión | Reloj sin carrera |
|:---:|:---:|:---:|
| ![Web pública](docs/capturas/web.png) | ![Pantalla de inicio de sesión](docs/capturas/login.png) | ![Reloj esperando a que elijas una ruta](docs/capturas/reloj.png) |

---

## Probarla

### En Internet

| Qué | Dónde |
|---|---|
| **Web** | **https://ruta-fantasma-red.vercel.app** · demo del reloj en [/reloj/demo](https://ruta-fantasma-red.vercel.app/reloj/demo) |
| Vista previa de una PR | `https://delta-ghost-git-<rama>-delta-ghost.vercel.app` (el bot de Vercel deja el enlace en cada PR) |
| **API** | https://ruta-fantasma-api.onrender.com/api/salud |

La primera vez hay que **crear una cuenta**. Si la primera carga tarda hasta un minuto es normal: el servidor
gratuito de Render se "duerme" tras 15 minutos sin uso, y la app avisa mientras se despierta.

Para comprobar que todo responde: `bash scripts/comprobar-web.sh ruta-fantasma-red.vercel.app` y
`bash scripts/comprobar-produccion.sh`. Para volver a publicar la web con lo último de `main`:
`bash scripts/publicar-web.sh` (ver [docs/despliegue.md](docs/despliegue.md)).

### En tu ordenador

**Solo el frontend** (lo más rápido). Usa la API publicada en la nube; no necesitas Java ni MySQL:

```bash
cd src/frontend
npm install
npm run start:nube        # http://localhost:4200
```

Lo que guardes se guarda en la base de datos de la nube, así que prueba con tu propia cuenta.

**Frontend y backend** (si tocas la API). Sigue [el README del backend](src/backend/backend-springboot/README.md)
para arrancar Spring Boot con MySQL y después:

```bash
cd src/frontend
npm start                 # http://localhost:4200, reenvía /api a localhost:8080
```

**Pruebas:**

```bash
cd src/frontend && npx ng test --watch=false      # pruebas del frontend (Vitest)
cd src/backend/backend-springboot && mvn verify   # pruebas del backend (JUnit, con H2 en memoria)
```

---

## Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | **Angular 22** (componentes standalone y signals), TypeScript, PWA |
| Gráficas y mapas | **Chart.js** y **Leaflet** con OpenStreetMap |
| APIs del navegador | Geolocalización (GPS), Wake Lock (pantalla encendida), vibración y síntesis de voz |
| Backend | **Java 17** y **Spring Boot 3.5** (API REST, JPA/Hibernate, tokens JWT con jjwt, contraseñas cifradas con spring-security-crypto) |
| Base de datos | **MySQL 8** (TiDB Cloud en producción, H2 en las pruebas) |
| Pruebas | Vitest y axe-core en el frontend; JUnit, MockMvc y H2 en el backend |
| Publicación | **Vercel** (web), **Render** (API, con Docker) y **TiDB Cloud** (base de datos) |
| Integración continua | **GitHub Actions** |

---

## Arquitectura

```mermaid
flowchart LR
    U["📱 Navegador del móvil<br/>(PWA Angular)"] -- "HTTPS · JSON + token JWT" --> API["☕ API Spring Boot<br/>(Render, Docker)"]
    API -- "JDBC + TLS" --> BD[("🗄️ MySQL<br/>(TiDB Cloud)")]
    V["▲ Vercel"] -- "sirve la web" --> U
    GH["GitHub (main)"] -- "despliega" --> V
    GH -- "despliega" --> API
```

- **Frontend** (`src/frontend`):
  - Tres zonas con carga diferida: `/reloj`, `/app` y `/web`.
  - Toda llamada al servidor pasa por el servicio `Api`, y los errores se traducen al español en un interceptor.
  - La lógica de la carrera (GPS, cronómetro, sombra y sectores) está en servicios de `core/`. Las pantallas solo la leen.
- **Backend** (`src/backend/backend-springboot`):
  - Organizado por capas: `controlador` → `servicio` → `repositorio` → `modelo`.
  - Una ruta solo la ven su dueño y sus amigos.
  - El inicio de sesión se bloquea 15 minutos tras 5 contraseñas incorrectas seguidas.
  - En producción solo arranca con HTTPS hacia la base de datos y una clave JWT segura.

Las decisiones importantes, con su motivo, están en la sección 7 de [CLAUDE.md](CLAUDE.md).

---

## Estructura del repositorio

```
├── README.md                 ← este archivo
├── CLAUDE.md                 ← contexto común del equipo y decisiones tomadas
├── render.yaml               ← publicación de la API en Render
├── .github/
│   ├── workflows/ci.yml        integración continua: pruebas y build del frontend y del backend
│   ├── workflows/memoria-pdf.yml  genera docs/memoria.pdf al cambiar la memoria
│   ├── ISSUE_TEMPLATE/         plantilla de historia de usuario
│   └── pull_request_template.md
├── src/
│   ├── frontend/             ← Angular (PWA)
│   │   └── src/app/
│   │       ├── core/           servicios y modelos de toda la app (API, GPS, carrera, voz…)
│   │       ├── compartido/     componentes y utilidades reutilizables (gráfico, mapa, formatos…)
│   │       └── zonas/          una carpeta por zona: reloj/, app/ y web/
│   └── backend/              ← Spring Boot + MySQL
│       ├── backend-springboot/ proyecto Maven (código, pruebas y scripts SQL)
│       └── postman/            colección para probar la API a mano
├── docs/
│   ├── memoria/              ← memoria en Markdown: una entrada por tarea en sprint-01/ y sprint-02/
│   ├── memoria.pdf           ← PDF de la memoria, generado solo (no se edita a mano)
│   ├── diseno/               ← mockups de Figma
│   ├── capturas/             ← capturas de este README
│   └── despliegue.md         ← cómo está publicada la app (Vercel, Render y TiDB Cloud)
└── scripts/                  ← generar la memoria y comprobar la web y la API publicadas
```

---

## Cómo trabajamos

**Scrum** con sprints. Las historias y tareas están en Jira (claves `PS-XX`) y en el tablero de GitHub Projects.

### Flujo de Git

1. **Nadie sube nada directamente a `main`.** Cada tarea va en su rama, `PS-XX-descripcion-corta`, creada desde `main` actualizado.
2. Los commits llevan la clave de la tarea: `PS-XX: qué se ha hecho`.
3. Antes de subir, se integra lo último de `main` en la rama.
4. Se abre una **Pull Request** hacia `main`. La integración continua y Vercel la comprueban solos.
5. **Otro desarrollador** la revisa, la aprueba y la fusiona con **"Create a merge commit"**, para que la rama se vea en el historial. Después la rama se borra.
6. Cada tarea terminada lleva su **entrada en la memoria** (`docs/memoria/sprint-XX/`). El PDF se regenera solo.

### Con Claude Code

| Comando | Qué hace |
|---|---|
| `/empezar PS-XX` | Baja lo último de `main`, resume cómo va el proyecto y crea (o retoma) la rama de la tarea |
| `/terminar` | Escribe la entrada de la memoria, hace los commits, integra `main`, sube la rama y prepara la PR |
| `/revisar PS-XX` | Descarga la rama de un compañero, la compila, la prueba y propone la revisión de su PR |

---

## Calidad: pruebas, accesibilidad e integración continua

- **Más de 450 pruebas automáticas en el frontend**, sobre servicios, pantallas, rutas, contraste y accesibilidad. El **backend** prueba cada endpoint con la aplicación completa sobre H2.
- **Integración continua:** en cada subida, GitHub Actions pasa todas las pruebas y compila el frontend y el backend. Si algo falla, la PR sale en rojo.
- **Accesibilidad WCAG 2.1 AA:**
  - `accesibilidad.spec.ts` revisa con **axe-core** las 17 pantallas, y `contraste.spec.ts` comprueba cada pareja de colores.
  - Los avisos no dependen solo del color (▲, ▼, ★ y textos para lectores de pantalla).
  - Los botones del reloj miden 44 px y se respeta la preferencia de "reducir movimiento".
- **Sin conexión:**
  - La app funciona como PWA.
  - El modo vuelta rápida no necesita servidor.
  - Las carreras terminadas sin cobertura se envían solas al volver la conexión.

---

## Documentación

| Qué | Dónde |
|---|---|
| Memoria del proyecto (sprints, tareas, decisiones y retrospectivas) | [docs/memoria/](docs/memoria/) y [docs/memoria.pdf](docs/memoria.pdf) |
| Decisiones técnicas y contratos de la API | [CLAUDE.md](CLAUDE.md), sección 7 |
| Endpoints de la API y tablas de la base de datos | [README del backend](src/backend/backend-springboot/README.md) |
| Publicación (Vercel, Render, TiDB Cloud, HTTPS) | [docs/despliegue.md](docs/despliegue.md) |
| Diseño de las pantallas | [docs/diseno/](docs/diseno/) |

---

## Equipo

| Rol | Persona |
|---|---|
| Product Owner | Daniel Martín |
| Scrum Master | Aitor |
| Desarrollador | Asier García |
| Desarrollador | Daniel Rodríguez |
| Desarrollador | Adam |
