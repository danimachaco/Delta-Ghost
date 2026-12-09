import { Routes } from '@angular/router';
import { authGuard } from '../../core/guardias/auth-guard';
import { AmigosPantalla } from './amigos/amigos';
import { PerfilPantalla } from './perfil/perfil';
import { AppInicio } from './app-inicio/app-inicio';
import { GrabarRuta } from './grabar/grabar-ruta';
import { ListaRutas } from './lista-rutas/lista-rutas';
import { Login } from './login/login';
import { RankingPantalla } from './ranking/ranking';
import { Registro } from './registro/registro';
import { GpsPantalla } from './gps/gps-pantalla';
import { RutasAmigos } from './rutas-amigos/rutas-amigos';
import { DibujarRuta } from './dibujar/dibujar-ruta';
import { EntrenarPantalla } from './entrenar/entrenar';

/** Rutas de la zona /app. Las nuevas pantallas de la app móvil se añaden aquí. */
export const APP_ROUTES: Routes = [
  { path: 'login', component: Login, title: 'Ruta Fantasma · Iniciar sesión' },
  { path: 'registro', component: Registro, title: 'Ruta Fantasma · Crear cuenta' },
  {
    // AppInicio es el marco (cabecera + menú); las pantallas van como hijas
    path: '',
    component: AppInicio,
    children: [
      {
        path: '',
        component: ListaRutas,
        title: 'Ruta Fantasma · Mis rutas',
        data: { titulo: 'Mis rutas' },
      },
      // Amigos necesita sesión: las solicitudes y la lista son de la cuenta del usuario (PS-57)
      {
        path: 'amigos',
        component: AmigosPantalla,
        canActivate: [authGuard],
        title: 'Ruta Fantasma · Amigos',
        data: { titulo: 'Amigos' },
      },
      // PS-94: perfil con tus números, logros y medallas (necesita sesión)
      {
        path: 'perfil',
        component: PerfilPantalla,
        canActivate: [authGuard],
        title: 'Ruta Fantasma · Perfil',
        data: { titulo: 'Perfil' },
      },
      // Estadísticas del corredor con Chart.js (PS-76): necesitan sesión, la API pide token
      {
        path: 'estadisticas',
        // Carga diferida: Chart.js solo se descarga cuando se abre esta pantalla
        loadComponent: () =>
          import('./estadisticas/estadisticas').then((m) => m.EstadisticasPantalla),
        canActivate: [authGuard],
        title: 'Ruta Fantasma · Estadísticas',
        data: { titulo: 'Estadísticas' },
      },
      // PS-101: rutas de tus amigos para correrlas y dibujar una ruta en el mapa (necesitan sesión)
      {
        path: 'rutas-amigos',
        component: RutasAmigos,
        canActivate: [authGuard],
        title: 'Ruta Fantasma · Rutas de amigos',
        data: { titulo: 'Rutas de amigos' },
      },
      {
        path: 'dibujar',
        component: DibujarRuta,
        canActivate: [authGuard],
        title: 'Ruta Fantasma · Dibujar ruta',
        data: { titulo: 'Dibujar ruta' },
      },
      // PS-102: entrenamientos por tramos. No necesitan sesión: se guardan en el dispositivo
      {
        path: 'entrenar',
        component: EntrenarPantalla,
        title: 'Ruta Fantasma · Entrenamientos',
        data: { titulo: 'Entrenar' },
      },
      // Ranking de una ruta (PS-65): también necesita sesión, la API pide token
      {
        path: 'ranking/:rutaId',
        component: RankingPantalla,
        canActivate: [authGuard],
        title: 'Ruta Fantasma · Ranking',
        data: { titulo: 'Ranking' },
      },
    ],
  },
  { path: 'gps', component: GpsPantalla, title: 'Ruta Fantasma · GPS' },
  // Grabar necesita sesión: la ruta se guarda en la cuenta del usuario (POST /api/rutas pide token)
  {
    path: 'grabar',
    component: GrabarRuta,
    canActivate: [authGuard],
    title: 'Ruta Fantasma · Grabar ruta',
  },
  // PS-88: carga diferida, porque el resumen ahora tiene un gráfico (Chart.js) y así no lo
  // descarga quien no termina una carrera
  {
    path: 'resumen',
    loadComponent: () => import('./resumen/resumen/resumen').then((m) => m.Resumen),
    title: 'Ruta Fantasma · Resumen',
  },
];
