import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as QRCode from 'qrcode';
import Swal from 'sweetalert2';
import { Cuenta } from '../models/extras.model';
import { CuentaService } from '../services/cuenta.service';
import { etiquetaRol } from '../utils/roles';
import { escaparHtml } from '../utils/fechas';

@Component({
  selector: 'app-cuenta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cuenta.component.html',
  styleUrls: ['./cuenta.component.scss']
})
export class CuentaComponent implements OnInit {

  cuenta: Cuenta | null = null;

  email = '';
  clave = { actual: '', nueva: '', repetir: '' };

  // Configuración de la verificación en dos pasos
  configurando = false;
  qr = '';
  secreto = '';
  codigoActivar = '';

  ocupado = false;

  etiquetaRol = etiquetaRol;

  constructor(private cuentaService: CuentaService) {}

  ngOnInit(): void {
    this.cargar();
  }

  private cargar(): void {
    this.cuentaService.ver().subscribe({
      next: (c) => {
        this.cuenta = c;
        this.email = c.email ?? '';
      },
      error: (err) => this.error(err, 'No se pudo cargar tu cuenta')
    });
  }

  guardarEmail(): void {
    this.cuentaService.guardarEmail(this.email.trim()).subscribe({
      next: (c) => {
        this.cuenta = c;
        this.exito('Correo guardado');
      },
      error: (err) => this.error(err, 'No se pudo guardar el correo')
    });
  }

  cambiarClave(): void {
    if (this.clave.nueva.length < 6) {
      Swal.fire({ icon: 'warning', title: 'La nueva contraseña debe tener al menos 6 caracteres' });
      return;
    }
    if (this.clave.nueva !== this.clave.repetir) {
      Swal.fire({ icon: 'warning', title: 'Las contraseñas nuevas no coinciden' });
      return;
    }

    this.cuentaService.cambiarClave(this.clave.actual, this.clave.nueva).subscribe({
      next: () => {
        this.clave = { actual: '', nueva: '', repetir: '' };
        this.exito('Contraseña actualizada');
      },
      error: (err) => this.error(err, 'No se pudo cambiar la contraseña')
    });
  }

  // ---------- verificación en dos pasos ----------

  prepararMfa(): void {
    if (this.ocupado) return;
    this.ocupado = true;

    this.cuentaService.prepararMfa().subscribe({
      next: async (r) => {
        try {
          this.qr = await QRCode.toDataURL(r.otpauthUrl, { width: 220, margin: 1 });
        } catch {
          this.qr = '';
        }
        this.secreto = r.secreto;
        this.codigoActivar = '';
        this.configurando = true;
        this.ocupado = false;
      },
      error: (err) => {
        this.ocupado = false;
        this.error(err, 'No se pudo preparar la verificación');
      }
    });
  }

  activarMfa(): void {
    if (!this.codigoActivar.trim()) return;

    this.cuentaService.activarMfa(this.codigoActivar.trim()).subscribe({
      next: (c) => {
        this.cuenta = c;
        this.configurando = false;
        this.qr = '';
        this.secreto = '';
        this.exito('Verificación en dos pasos activada');
      },
      error: (err) => this.error(err, 'Código incorrecto')
    });
  }

  cancelarConfiguracion(): void {
    this.configurando = false;
    this.qr = '';
    this.secreto = '';
  }

  desactivarMfa(): void {
    Swal.fire({
      title: 'Desactivar verificación en dos pasos',
      html: '<input id="sw-pass" class="swal2-input" type="password" placeholder="Tu contraseña" autocomplete="current-password">' +
            '<input id="sw-cod" class="swal2-input" type="text" inputmode="numeric" maxlength="7" placeholder="Código de 6 dígitos">',
      showCancelButton: true,
      confirmButtonText: 'Desactivar',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      preConfirm: () => {
        const password = (document.getElementById('sw-pass') as HTMLInputElement).value;
        const codigo = (document.getElementById('sw-cod') as HTMLInputElement).value;
        if (!password || !codigo) {
          Swal.showValidationMessage('Ingresa tu contraseña y el código');
          return false;
        }
        return { password, codigo };
      }
    }).then(r => {
      if (!r.isConfirmed || !r.value) return;

      this.cuentaService.desactivarMfa(r.value.password, r.value.codigo).subscribe({
        next: (c) => {
          this.cuenta = c;
          this.exito('Verificación en dos pasos desactivada');
        },
        error: (err) => this.error(err, 'No se pudo desactivar')
      });
    });
  }

  private exito(titulo: string): void {
    Swal.fire({ icon: 'success', title: titulo, toast: true, position: 'top-end',
                showConfirmButton: false, timer: 2500 });
  }

  private error(err: any, porDefecto: string): void {
    let text = err.error?.message ?? porDefecto;
    if (err.error?.errors) {
      text = (Object.values(err.error.errors) as string[]).join('\n');
    }
    Swal.fire({ icon: 'error', title: 'Error', html: escaparHtml(text) });
  }
}
