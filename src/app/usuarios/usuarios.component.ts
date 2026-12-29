import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { Usuario } from '../models/actividad.model';
import { AuthService } from '../core/auth.service';
import { EstadoRecordatorios, UsuarioService } from '../services/usuario.service';
import { etiquetaRol } from '../utils/roles';
import { escaparHtml, hoyLocal } from '../utils/fechas';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.scss']
})
export class UsuariosComponent implements OnInit {

  usuarios: Usuario[] = [];

  nuevo = { username: '', password: '', role: 'SECRETARIA', email: '' };

  guardando = false;
  descargando = false;

  miUsuario = '';

  recordatorios: EstadoRecordatorios | null = null;

  etiquetaRol = etiquetaRol;

  constructor(
    private usuarioService: UsuarioService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.miUsuario = this.authService.getUsername();
    this.cargar();

    this.usuarioService.estadoRecordatorios().subscribe({
      next: (e) => this.recordatorios = e,
      error: () => this.recordatorios = null
    });
  }

  cargar(): void {
    this.usuarioService.listar().subscribe({
      next: (data) => this.usuarios = data,
      error: (err) => this.mostrarError(err, 'No se pudieron cargar los usuarios')
    });
  }

  crear(): void {
    if (!this.nuevo.username.trim() || this.nuevo.password.length < 6) {
      Swal.fire({
        icon: 'warning',
        title: 'Datos incompletos',
        text: 'Ingrese un usuario y una contraseña de al menos 6 caracteres'
      });
      return;
    }

    if (this.guardando) return;
    this.guardando = true;

    this.usuarioService.crear({
      username: this.nuevo.username.trim(),
      password: this.nuevo.password,
      role: this.nuevo.role,
      email: this.nuevo.email.trim() || null
    }).subscribe({

      next: () => {
        this.guardando = false;
        this.nuevo = { username: '', password: '', role: 'SECRETARIA', email: '' };
        this.cargar();
        this.exito('Usuario creado');
      },

      error: (err) => {
        this.guardando = false;
        this.mostrarError(err, 'No se pudo crear el usuario');
      }
    });
  }

  /** Cambia el rol y el correo de un usuario. */
  editar(u: Usuario): void {
    const opciones = ['ADMIN', 'ABOGADO', 'SECRETARIA']
      .map(r => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${etiquetaRol(r)}</option>`)
      .join('');

    Swal.fire({
      title: `Editar a ${escaparHtml(u.username)}`,
      html: `<select id="sw-rol" class="swal2-select" style="display:flex;margin:12px auto">${opciones}</select>` +
            `<input id="sw-email" class="swal2-input" type="email" placeholder="Correo (opcional)" ` +
            `value="${escaparHtml(u.email ?? '')}">`,
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      preConfirm: () => ({
        role: (document.getElementById('sw-rol') as HTMLSelectElement).value,
        email: (document.getElementById('sw-email') as HTMLInputElement).value.trim()
      })
    }).then(r => {
      if (!r.isConfirmed || !r.value) return;

      this.usuarioService.actualizar(u.id, { role: r.value.role, email: r.value.email || null }).subscribe({
        next: () => {
          this.cargar();
          this.exito('Usuario actualizado');
        },
        error: (err) => this.mostrarError(err, 'No se pudo actualizar el usuario')
      });
    });
  }

  cambiarClave(u: Usuario): void {
    Swal.fire({
      title: `Nueva contraseña para ${u.username}`,
      input: 'password',
      inputAttributes: { autocapitalize: 'off', autocomplete: 'new-password' },
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      inputValidator: (value) =>
        !value || value.length < 6 ? 'Mínimo 6 caracteres' : null
    }).then(r => {
      if (!r.isConfirmed) return;

      this.usuarioService.cambiarClave(u.id, r.value).subscribe({
        next: () => this.exito('Contraseña actualizada'),
        error: (err) => this.mostrarError(err, 'No se pudo cambiar la contraseña')
      });
    });
  }

  quitarMfa(u: Usuario): void {
    Swal.fire({
      title: `¿Quitar la verificación en dos pasos a ${u.username}?`,
      text: 'Úsalo solo si perdió su teléfono. Podrá volver a activarla desde «Mi cuenta».',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, quitar',
      cancelButtonText: 'Cancelar'
    }).then(r => {
      if (!r.isConfirmed) return;

      this.usuarioService.quitarMfa(u.id).subscribe({
        next: () => {
          this.cargar();
          this.exito('Verificación quitada');
        },
        error: (err) => this.mostrarError(err, 'No se pudo quitar la verificación')
      });
    });
  }

  eliminar(u: Usuario): void {
    Swal.fire({
      title: `¿Eliminar a ${u.username}?`,
      text: 'Esta persona ya no podrá iniciar sesión',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then(r => {
      if (!r.isConfirmed) return;

      this.usuarioService.eliminar(u.id).subscribe({
        next: () => this.cargar(),
        error: (err) => this.mostrarError(err, 'No se pudo eliminar el usuario')
      });
    });
  }

  // ---------- respaldo ----------

  descargarRespaldo(): void {
    if (this.descargando) return;
    this.descargando = true;

    this.usuarioService.descargarRespaldo().subscribe({
      next: (blob) => {
        this.descargando = false;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `respaldo-system-lux-${hoyLocal()}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: (err) => {
        this.descargando = false;
        this.mostrarError(err, 'No se pudo generar el respaldo');
      }
    });
  }

  // ---------- recordatorios ----------

  enviarPrueba(): void {
    this.usuarioService.pruebaRecordatorio().subscribe({
      next: (r) => Swal.fire({ icon: 'success', title: 'Correo enviado', text: r.message }),
      error: (err) => this.mostrarError(err, 'No se pudo enviar el correo de prueba')
    });
  }

  private exito(titulo: string): void {
    Swal.fire({ icon: 'success', title: titulo, toast: true, position: 'top-end',
                showConfirmButton: false, timer: 2500 });
  }

  private mostrarError(err: any, porDefecto: string): void {
    let text = err.error?.message ?? porDefecto;

    if (err.error?.errors) {
      text = (Object.values(err.error.errors) as string[]).join('\n');
    }

    Swal.fire({ icon: 'error', title: 'Error', text });
  }
}
