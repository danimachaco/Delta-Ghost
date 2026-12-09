import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideServiceWorker } from '@angular/service-worker';
import { authInterceptor } from './core/interceptores/auth-interceptor';
import { erroresInterceptor } from './core/interceptores/errores-interceptor';
import { CarrerasPendientes } from './core/servicios/carreras-pendientes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Cliente HTTP para hablar con el backend. Los interceptores se ejecutan
    // en todas las peticiones: el de auth añade el token y el de errores
    // traduce los fallos al español.
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, erroresInterceptor])),
    // PS-88: las carreras que se terminaron sin conexión se envían al abrir la app y al volver la red
    provideAppInitializer(() => inject(CarrerasPendientes).iniciar()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
