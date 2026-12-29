import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { CasoService } from 'clientes/services/caso.service';
import { Caso } from 'models/caso.model';
import { AuthService } from '../core/auth.service';
import { FeriadoItem, Termino } from '../models/extras.model';
import { EventoService } from '../services/evento.service';
import { NotificacionService } from '../services/notificacion.service';
import { TerminoService } from '../services/termino.service';
import { formatoFecha, hoyLocal } from '../utils/fechas';

@Component({
  selector: 'app-terminos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './terminos.component.html',
  styleUrls: ['./terminos.component.scss']
})
export class TerminosComponent implements OnInit {

  form = { inicio: hoyLocal(), dias: 10, tipo: 'HABILES', prorroga: true };

  resultado: Termino | null = null;
  calculando = false;

  casos: Caso[] = [];
  casoId: number | null = null;

  anio = new Date().getFullYear();
  feriados: FeriadoItem[] = [];
  nuevoFeriado = { fecha: '', descripcion: '' };
  esAdmin = false;

  formatoFecha = formatoFecha;

  constructor(
    private terminoService: TerminoService,
    private eventoService: EventoService,
    private casoService: CasoService,
    private notificacionService: NotificacionService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.esAdmin = this.authService.esAdmin();
    this.cargarFeriados();
    this.casoService.listar().subscribe({
      next: (data) => this.casos = data,
      error: () => this.casos = []
    });
  }

  calcular(): void {
    if (!this.form.inicio || !this.form.dias || this.form.dias < 1) {
      Swal.fire({ icon: 'warning', title: 'Datos incompletos', text: 'Indica la fecha de notificación y los días.' });
      return;
    }
    if (this.calculando) return;
    this.calculando = true;

    this.terminoService.calcular(this.form.inicio, this.form.dias, this.form.tipo, this.form.prorroga).subscribe({
      next: (r) => {
        this.calculando = false;
        this.resultado = r;
      },
      error: (err) => {
        this.calculando = false;
        this.resultado = null;
        Swal.fire({ icon: 'error', title: 'No se pudo calcular', text: err.error?.message ?? 'Intente nuevamente' });
      }
    });
  }

  /** Crea un evento en el calendario el día del vencimiento. */
  agregarAlCalendario(): void {
    const r = this.resultado;
    if (!r) return;

    Swal.fire({
      title: 'Agregar al calendario',
      input: 'text',
      inputValue: `Vence término (${r.dias} días)`,
      inputLabel: `Fecha: ${formatoFecha(r.vencimiento)}`,
      showCancelButton: true,
      confirmButtonText: 'Agregar',
      cancelButtonText: 'Cancelar',
      inputValidator: (v) => !v || !v.trim() ? 'Escribe un título' : null
    }).then(res => {
      if (!res.isConfirmed) return;

      this.eventoService.crear({
        titulo: res.value.trim(),
        descripcion: `Cálculo: ${r.dias} días ${r.tipo === 'HABILES' ? 'hábiles' : 'calendario'} desde ${formatoFecha(r.inicio)}.`,
        fecha: r.vencimiento,
        hora: '09:00',
        tipo: 'Vencimiento',
        estado: 'PENDIENTE',
        casoId: this.casoId
      }).subscribe({
        next: () => {
          this.notificacionService.solicitarRefresco();
          Swal.fire({ icon: 'success', title: 'Agregado al calendario', toast: true, position: 'top-end',
                      showConfirmButton: false, timer: 2500 });
        },
        error: (err) => Swal.fire({ icon: 'error', title: 'No se pudo agregar',
                                    text: err.error?.message ?? 'Intente nuevamente' })
      });
    });
  }

  cargarFeriados(): void {
    this.terminoService.feriados(this.anio).subscribe({
      next: (data) => this.feriados = data,
      error: () => this.feriados = []
    });
  }

  cambiarAnio(delta: number): void {
    this.anio += delta;
    this.cargarFeriados();
  }

  agregarFeriado(): void {
    if (!this.nuevoFeriado.fecha || !this.nuevoFeriado.descripcion.trim()) {
      Swal.fire({ icon: 'warning', title: 'Indica la fecha y la descripción' });
      return;
    }

    this.terminoService.agregarFeriado(this.nuevoFeriado.fecha, this.nuevoFeriado.descripcion.trim()).subscribe({
      next: () => {
        this.nuevoFeriado = { fecha: '', descripcion: '' };
        this.cargarFeriados();
        this.resultado = null; // el cálculo anterior ya pudo cambiar
      },
      error: (err) => Swal.fire({ icon: 'error', title: 'No se pudo agregar',
                                  text: err.error?.message ?? 'Intente nuevamente' })
    });
  }

  quitarFeriado(f: FeriadoItem): void {
    if (f.id === null) return;

    this.terminoService.eliminarFeriado(f.id).subscribe({
      next: () => {
        this.cargarFeriados();
        this.resultado = null;
      },
      error: (err) => Swal.fire({ icon: 'error', title: 'No se pudo quitar',
                                  text: err.error?.message ?? 'Intente nuevamente' })
    });
  }
}
