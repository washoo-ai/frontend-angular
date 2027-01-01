import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { CasoService } from 'clientes/services/caso.service';
import { Caso } from 'models/caso.model';
import { NotificacionService } from '../../services/notificacion.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-caso-list',
  templateUrl: './caso-list.component.html',
  styleUrls: ['./caso-list.component.scss']
})
export class CasoListComponent implements OnInit, OnDestroy {

  private destroy$ = new Subject<void>();

  casos: Caso[] = [];
  casosFiltrados: Caso[] = [];
  textoBusqueda = '';

  modalAbierto = false;
  descripcionSeleccionada = '';

  /** Solo administradores y abogados pueden eliminar */
  puedeEliminar = false;

  constructor(
    private casoService: CasoService,
    private router: Router,
    private route: ActivatedRoute,
    private notificacionService: NotificacionService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.puedeEliminar = this.authService.esAdminOAbogado();

    // Se recarga cada vez que cambia ?estado=
    this.route.queryParamMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.cargar());

    // Si otro usuario cambia un caso, la lista se actualiza sola
    this.notificacionService.datosCambiaron$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.cargar());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private cargar(): void {
    const estado = this.route.snapshot.queryParamMap.get('estado');

    const peticion$ = estado
      ? this.casoService.obtenerPorEstado(estado)
      : this.casoService.listar();

    peticion$.subscribe({
      next: (data) => {
        this.casos = data;
        this.filtrarCasos();
      },
      error: (err) => console.error(err)
    });
  }

  filtrarCasos(): void {
    const texto = this.textoBusqueda.toLowerCase().trim();

    if (!texto) {
      this.casosFiltrados = [...this.casos];
      return;
    }

    this.casosFiltrados = this.casos.filter(c =>
      c.titulo?.toLowerCase().includes(texto) ||
      c.descripcion?.toLowerCase().includes(texto) ||
      c.estado?.toLowerCase().includes(texto) ||
      c.numeroProceso?.toLowerCase().includes(texto) ||
      c.juzgado?.toLowerCase().includes(texto) ||
      c.materia?.toLowerCase().includes(texto) ||
      c.contraparte?.toLowerCase().includes(texto) ||
      c.ubicacionArchivo?.toLowerCase().includes(texto) ||
      c.abogadoResponsable?.toLowerCase().includes(texto) ||
      c.cliente?.nombres?.toLowerCase().includes(texto) ||
      c.cliente?.apellidos?.toLowerCase().includes(texto)
    );
  }

  abrirModal(descripcion: string | null): void {
    this.descripcionSeleccionada = descripcion ?? '';
    this.modalAbierto = true;
  }

  cerrarModal(): void {
    this.modalAbierto = false;
  }

  verDetalle(id: number): void {
    this.router.navigate(['/caso', id]);
  }

  editar(id: number): void {
    this.router.navigate(['/casos/editar', id]);
  }

  eliminar(id: number): void {
    Swal.fire({
      title: '¿Eliminar caso?',
      text: 'Esta acción no se puede deshacer',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {

      if (!result.isConfirmed) return;

      this.casoService.eliminar(id).subscribe({

        next: () => {
          this.cargar();
          this.casoService.notificarCambio();

          Swal.fire({
            icon: 'success',
            title: 'Caso eliminado',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000
          });
        },

        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'No se pudo eliminar',
            text: err.error?.message ?? 'Intente nuevamente'
          });
        }
      });
    });
  }
}
