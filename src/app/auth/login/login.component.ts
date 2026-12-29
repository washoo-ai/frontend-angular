import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';
import { AuthService } from '../../core/auth.service';
import { LoginRespuesta } from '../../models/extras.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {

  loginData = { username: '', password: '' };

  /** Paso 2 (verificación en dos pasos) */
  pedirCodigo = false;
  mfaToken = '';
  codigo = '';

  cargando = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Si ya hay una sesión válida, entra directo
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/home']);
    }
  }

  onLogin(): void {
    if (this.cargando) return;

    this.cargando = true;

    this.authService.login(this.loginData).subscribe({

      next: (response) => {
        this.cargando = false;

        if (response.mfaRequired && response.mfaToken) {
          this.mfaToken = response.mfaToken;
          this.codigo = '';
          this.pedirCodigo = true;
          return;
        }
        this.entrar(response);
      },

      error: (err) => {
        this.cargando = false;
        this.mostrarError(err, 'Usuario o contraseña incorrectos');
      }
    });
  }

  onCodigo(): void {
    if (this.cargando) return;

    this.cargando = true;

    this.authService.loginMfa(this.mfaToken, this.codigo.trim()).subscribe({

      next: (response) => {
        this.cargando = false;
        this.entrar(response);
      },

      error: (err) => {
        this.cargando = false;

        // El código del paso 2 vence a los 5 minutos: hay que volver a empezar
        if (err.status === 401 && (err.error?.message ?? '').includes('expir')) {
          this.volver();
        }
        this.mostrarError(err, 'Código incorrecto');
      }
    });
  }

  volver(): void {
    this.pedirCodigo = false;
    this.mfaToken = '';
    this.codigo = '';
    this.loginData.password = '';
  }

  private entrar(response: LoginRespuesta): void {
    if (!response.token) return;
    this.authService.saveToken(response.token);
    this.router.navigate(['/home']);
  }

  private mostrarError(err: any, mensaje401: string): void {
    let text = 'Error inesperado, intente nuevamente';

    if (err.status === 401) {
      text = err.error?.message && err.error.message !== 'Credenciales incorrectas'
        ? err.error.message
        : mensaje401;
    } else if (err.status === 429) {
      text = err.error?.message ?? 'Demasiados intentos. Espere unos minutos.';
    } else if (err.status === 400) {
      text = 'Complete los datos solicitados';
    } else if (err.status === 0) {
      text = 'No se pudo conectar con el servidor. Si está en hosting gratuito puede estar despertando: espere un minuto e intente de nuevo.';
    }

    Swal.fire({ icon: 'error', title: 'No se pudo iniciar sesión', text });
  }
}
