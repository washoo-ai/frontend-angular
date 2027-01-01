import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClienteService } from '../../services/cliente.service';
import { Cliente } from 'models/cliente.model';
import Swal from 'sweetalert2';



@Component({
  selector: 'app-cliente-form',
  templateUrl: './cliente-form.component.html',
  styleUrls: ['./cliente-form.component.scss']
})
export class ClienteFormComponent implements OnInit {

  id?: number;
  cliente: Cliente = {
    cedula: '',
    nombres: '',
    apellidos: '',
    edad: 0,
    estadoCivil: '',
    telefono: '',
    observaciones: ''
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private clienteService: ClienteService
  ) {}

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id')) || undefined;

    if (this.id) {
      this.clienteService.obtener(this.id).subscribe(data => {
        this.cliente = data;
      });
    }
  }

  /** Quita todo lo que no sea número (espacios, guiones, letras). */
  soloNumeros(): void {
    const limpio = (this.cliente.cedula ?? '').replace(/\D/g, '').slice(0, 13);
    if (limpio !== this.cliente.cedula) {
      this.cliente.cedula = limpio;
    }
  }

  get documentoValido(): boolean {
    return /^(\d{10}|\d{13})$/.test((this.cliente.cedula ?? '').trim());
  }

  get textoDocumento(): string {
    const n = (this.cliente.cedula ?? '').trim().length;
    if (n === 0) return 'Cédula: 10 dígitos. RUC: 13 dígitos.';
    if (n === 10) return '✔ Cédula (10 dígitos)';
    if (n === 13) return '✔ RUC (13 dígitos)';
    return `Llevas ${n} dígitos: una cédula tiene 10 y un RUC tiene 13.`;
  }

guardar() {

  if (
    !this.cliente.cedula?.trim() ||
    !this.cliente.nombres?.trim() ||
    !this.cliente.apellidos?.trim() ||
    !this.cliente.estadoCivil?.trim() ||
    !this.cliente.telefono?.trim() ||
    this.cliente.edad <= 0
  ) {

    Swal.fire({
      icon: 'warning',
      title: 'Campos incompletos',
      text: 'Debe completar todos los campos obligatorios antes de guardar'
    });

    return;
  }

  this.cliente.cedula = this.cliente.cedula.trim();

  if (!this.documentoValido) {
    Swal.fire({
      icon: 'warning',
      title: 'CI / RUC inválido',
      text: 'Ingrese una cédula (10 dígitos) o un RUC (13 dígitos), solo números.'
    });
    return;
  }

  if (this.id) {

    this.clienteService.actualizar(this.id, this.cliente).subscribe({

      next: () => {

        Swal.fire({
          icon: 'success',
          title: 'Cliente actualizado',
          text: 'Los cambios se guardaron correctamente',
          showConfirmButton: false,
          timer: 5000,
          toast: true,
          position: 'top-end'
        });

        this.router.navigate(['/clientes']);

      },

      error: (err) => {

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: this.manejarError(err)
        });

      }

    });

  } else {

    this.clienteService.crear(this.cliente).subscribe({

      next: () => {

        Swal.fire({
          icon: 'success',
          title: 'Cliente creado',
          text: 'El cliente se guardó correctamente',
          showConfirmButton: false,
          timer: 5000,
          toast: true,
          position: 'top-end'
        });

        this.router.navigate(['/clientes']);

      },

      error: (err) => {

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: this.manejarError(err)
        });

      }

    });

  }

}

manejarError(err: any): string {

  if (err.status === 0) {
    return 'No se pudo conectar con el servidor';
  }

  // Errores de validación del backend: { message, errors: { campo: mensaje } }
  if (err.error?.errors) {
    return Object.values(err.error.errors).join('\n');
  }

  return err.error?.message ?? 'No se pudo guardar el cliente';
}

  cancelar() {
    this.router.navigate(['/clientes']);
  }
}
