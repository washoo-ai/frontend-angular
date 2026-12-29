import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { Finanzas, PagoPayload } from '../../models/extras.model';
import { FinanzasService } from '../../services/finanzas.service';
import { formatoFecha, hoyLocal } from '../../utils/fechas';

@Component({
  selector: 'app-caso-finanzas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './caso-finanzas.component.html',
  styleUrls: ['./caso-finanzas.component.scss']
})
export class CasoFinanzasComponent implements OnChanges {

  @Input({ required: true }) casoId!: number;
  /** Solo el administrador o el abogado responsable fijan los honorarios */
  @Input() puedeFijar = false;

  datos: Finanzas | null = null;
  error = '';
  guardando = false;

  nuevo = this.vacio();

  constructor(private finanzasService: FinanzasService) {}

  ngOnChanges(): void {
    this.cargar();
  }

  formatoFecha = formatoFecha;

  private vacio() {
    return { tipo: 'ABONO' as 'ABONO' | 'GASTO', monto: null as number | null, fecha: hoyLocal(), concepto: '', numeroFactura: '' };
  }

  cargar(): void {
    if (!this.casoId) return;
    this.error = '';

    this.finanzasService.resumen(this.casoId).subscribe({
      next: (d) => this.datos = d,
      error: (err) => {
        this.datos = null;
        this.error = err.error?.message ?? 'No se pudo cargar la información económica';
      }
    });
  }

  fijarHonorarios(): void {
    Swal.fire({
      title: 'Honorarios pactados (USD)',
      input: 'number',
      inputValue: this.datos?.honorariosPactados ?? '',
      inputAttributes: { min: '0', step: '0.01' },
      inputPlaceholder: 'Déjalo vacío para quitarlos',
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar'
    }).then(r => {
      if (!r.isConfirmed) return;

      const texto = String(r.value ?? '').trim();
      const valor = texto === '' ? null : Number(texto);

      if (valor !== null && (isNaN(valor) || valor < 0)) {
        Swal.fire({ icon: 'warning', title: 'Monto inválido' });
        return;
      }

      this.finanzasService.fijarHonorarios(this.casoId, valor).subscribe({
        next: (d) => this.datos = d,
        error: (err) => Swal.fire({ icon: 'error', title: 'No se pudo guardar',
                                    text: err.error?.message ?? 'Intente nuevamente' })
      });
    });
  }

  registrar(): void {
    const monto = Number(this.nuevo.monto);

    if (!this.nuevo.monto || isNaN(monto) || monto <= 0 || !this.nuevo.fecha) {
      Swal.fire({ icon: 'warning', title: 'Datos incompletos', text: 'Indica un monto mayor a 0 y la fecha.' });
      return;
    }
    if (this.guardando) return;
    this.guardando = true;

    const payload: PagoPayload = {
      tipo: this.nuevo.tipo,
      monto,
      fecha: this.nuevo.fecha,
      concepto: this.nuevo.concepto.trim() || null,
      numeroFactura: this.nuevo.numeroFactura.trim() || null
    };

    this.finanzasService.registrar(this.casoId, payload).subscribe({
      next: (d) => {
        this.guardando = false;
        this.datos = d;
        this.nuevo = this.vacio();
      },
      error: (err) => {
        this.guardando = false;
        Swal.fire({ icon: 'error', title: 'No se pudo registrar',
                    text: err.error?.message ?? 'Intente nuevamente' });
      }
    });
  }

  eliminar(id: number): void {
    Swal.fire({
      title: '¿Eliminar este movimiento?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then(r => {
      if (!r.isConfirmed) return;

      this.finanzasService.eliminar(id).subscribe({
        next: (d) => this.datos = d,
        error: (err) => Swal.fire({ icon: 'error', title: 'No se pudo eliminar',
                                    text: err.error?.message ?? 'Intente nuevamente' })
      });
    });
  }
}
