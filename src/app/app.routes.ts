import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  {
    path: 'login',
    loadComponent: () =>
      import('./auth/login/login.component').then(m => m.LoginComponent)
  },

  // Layout principal: solo para usuarios con sesión válida
  {
    path: '',
    loadComponent: () =>
      import('./layout/main/main.component').then(m => m.MainComponent),
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('./home/home.component').then(m => m.HomeComponent)
      },
      {
        path: 'clientes',
        loadChildren: () =>
          import('./clientes/clientes.module').then(m => m.ClientesModule)
      },
      {
        path: 'casos',
        loadChildren: () =>
          import('./casos/casos.module').then(m => m.CasosModule)
      },
      {
        path: 'terminos',
        loadComponent: () =>
          import('./terminos/terminos.component').then(m => m.TerminosComponent)
      },
      {
        path: 'cuenta',
        loadComponent: () =>
          import('./cuenta/cuenta.component').then(m => m.CuentaComponent)
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./usuarios/usuarios.component').then(m => m.UsuariosComponent)
      },
      {
        path: 'caso/:id',
        loadComponent: () =>
          import('./casos/caso-detalle/caso-detalle.component')
            .then(m => m.CasoDetalleComponent)
      }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
