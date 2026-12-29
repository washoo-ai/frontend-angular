import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import { AuthService } from '../core/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const router = inject(Router);
  const auth = inject(AuthService);

  // /auth/login y /auth/mfa no llevan token ni disparan el aviso de "sesión expirada"
  const esAuth = req.url.includes('/auth/login') || req.url.includes('/auth/mfa');
  const token = auth.getToken();

  if (token && !esAuth) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError(err => {
      // Solo si había sesión: evita varios avisos cuando fallan peticiones simultáneas
      if (err.status === 401 && !esAuth && auth.getToken()) {
        auth.logout();
        Swal.fire({
          icon: 'warning',
          title: 'Sesión expirada',
          text: 'Debe iniciar sesión nuevamente'
        });
        router.navigate(['/login']);
      }
      return throwError(() => err);
    })
  );
};
