import { CommonModule, DatePipe } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';
import { Subject, finalize, interval, takeUntil, timer } from 'rxjs';
import Swal from 'sweetalert2';

import { CasoService } from 'clientes/services/caso.service';
import { AuthService } from '../../core/auth.service';
import { ActividadVista, Actividad } from '../../models/actividad.model';
import { ActividadService } from '../../services/actividad.service';
import { EventoService } from '../../services/evento.service';
import { NotificacionService } from '../../services/notificacion.service';
import { describirActividad } from '../../utils/actividad';
import { diasDesde, diasHasta, escaparHtml, formatoFecha } from '../../utils/fechas';

@Component({
  selector: 'app-main',
  standalone: true,
  imports: [RouterOutlet, DatePipe, CommonModule, FormsModule],
  templateUrl: './main.component.html',
  styleUrls: ['./main.component.scss']
})
export class MainComponent implements OnInit, OnDestroy {

  // ======================================
  // ESTADO
  // ======================================

  menuOpen = false;
  mostrarNotificaciones = false;
  mostrarEventos = false;

  username = '';
  esAdmin = false;

  /** Alertas de vencimiento y eventos próximos */
  notificaciones: any[] = [];

  /** Cambios hechos por otros usuarios (casi en tiempo real) */
  actividades: ActividadVista[] = [];

  todosLosCasos: any[] = [];
  eventos: any[] = [];
  eventosProximos: any[] = [];

  /** Número de la campana = alertas no vistas + cambios del equipo no vistos */
  cantidadNoVistas = 0;

  private notificacionesVistas = new Set<string>();
  private cantidadAlertasNoVistas = 0;
  private ultimaCantidadAlertas = 0;
  private ultimoActividadId = 0;

  private sondeoEnCurso = false;
  private destroy$ = new Subject<void>();

  constructor(
    private router: Router,
    private casoService: CasoService,
    private eventoService: EventoService,
    private notificacionService: NotificacionService,
    private actividadService: ActividadService,
    private authService: AuthService
  ) {}

  // ======================================
  // INIT / DESTROY
  // ======================================

  ngOnInit(): void {

    this.username = this.authService.getUsername();
    this.esAdmin = this.authService.esAdmin();

    // Primero se saben las alertas ya vistas (guardadas en el servidor), luego se cargan los datos
    this.actividadService.vistas().subscribe({
      next: (claves) => {
        this.notificacionesVistas = new Set(claves);
        this.cargarTodo();
      },
      error: () => this.cargarTodo()
    });

    // Un caso se guardó/eliminó en esta sesión
    this.casoService.notificacion$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.cargarCasos());

    // Una pantalla pidió recargar (por ejemplo, se creó un evento en el calendario)
    this.notificacionService.refresco$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.cargarTodo());

    // Cambios del equipo: consulta cada 10 segundos (solo con la pestaña visible)
    this.sondear();
    timer(10000, 10000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.sondear());

    // Recalcula días restantes cada 5 minutos (por si la pantalla queda abierta pasada la medianoche)
    interval(5 * 60 * 1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.actualizarNotificaciones());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    document.title = 'System Lux';
  }

  // Al volver a la pestaña, se consulta de inmediato
  @HostListener('document:visibilitychange')
  alCambiarVisibilidad(): void {
    if (document.visibilityState === 'visible') {
      this.sondear();
    }
  }

  // ======================================
  // SESIÓN Y NAVEGACIÓN
  // ======================================

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  irHome(): void {
    this.router.navigate(['/home']);
  }

  irAClientes(): void {
    this.router.navigate(['/clientes']);
  }

  irAUsuarios(): void {
    this.router.navigate(['/usuarios']);
  }

  irATerminos(): void {
    this.router.navigate(['/terminos']);
  }

  irACuenta(): void {
    this.router.navigate(['/cuenta']);
  }

  irACasos(estado?: string): void {
    if (estado) {
      this.router.navigate(['/casos'], { queryParams: { estado } });
    } else {
      this.router.navigate(['/casos']);
    }
  }

  abrirCaso(id: number): void {
    this.mostrarNotificaciones = false;
    this.router.navigate(['/caso', id]);
  }

  // ======================================
  // MENÚS
  // ======================================

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  cerrarMenu(event: any): void {
    const elemento = event.target as HTMLElement;

    if (elemento.closest('form') || elemento.closest('button')) {
      return;
    }

    this.menuOpen = false;
  }

  toggleNotificaciones(): void {
    this.mostrarNotificaciones = !this.mostrarNotificaciones;

    if (this.mostrarNotificaciones) {
      this.marcarComoVistas();
    } else {
      this.limpiarResaltado();
    }
  }

  toggleEventos(): void {
    this.mostrarEventos = !this.mostrarEventos;
  }

  @HostListener('document:click')
  cerrarTodo(): void {
    this.menuOpen = false;
    this.mostrarEventos = false;

    if (this.mostrarNotificaciones) {
      this.mostrarNotificaciones = false;
      this.limpiarResaltado();
    }
  }

  // ======================================
  // CARGA DE DATOS
  // ======================================

  private cargarTodo(): void {
    this.cargarCasos();
    this.cargarEventos();
  }

  cargarCasos(): void {
    this.casoService.listar().subscribe({
      next: (data) => {
        this.todosLosCasos = data;
        this.actualizarNotificaciones();
      },
      error: (err) => console.error(err)
    });
  }

  cargarEventos(): void {
    this.eventoService.listar().subscribe({
      next: (data) => {
        this.eventos = data;

        this.eventosProximos = data
          .filter(e => (diasHasta(e.fecha) ?? -1) >= 0)
          .sort((a, b) => (a.fecha + (a.hora ?? '')).localeCompare(b.fecha + (b.hora ?? '')));

        this.actualizarNotificaciones();
      },
      error: (err) => console.error(err)
    });
  }

  // ======================================
  // CAMBIOS DEL EQUIPO (casi en tiempo real)
  // ======================================

  private sondear(): void {
    if (document.visibilityState === 'hidden' || this.sondeoEnCurso) {
      return;
    }

    this.sondeoEnCurso = true;

    this.actividadService.pendientes()
      .pipe(finalize(() => this.sondeoEnCurso = false))
      .subscribe({
        next: (r) => {
          this.ultimoActividadId = r.ultimoId;

          const conocidos = new Set(this.actividades.map(a => a.id));
          const nuevas = r.items.filter(a => !conocidos.has(a.id));

          if (nuevas.length === 0) {
            return;
          }

          // Las más recientes arriba; el panel conserva las últimas 30
          const vistas: ActividadVista[] = nuevas
            .map(a => ({ ...a, nueva: true }))
            .reverse();

          this.actividades = [...vistas, ...this.actividades].slice(0, 30);

          // Si el panel está abierto, se consideran vistas al instante
          if (this.mostrarNotificaciones) {
            this.marcarComoVistas();
          } else {
            this.recalcularContador();
          }

          this.avisarCambios(nuevas);

          // Se recargan los datos y se avisa a las pantallas abiertas (inicio, lista, detalle)
          this.cargarTodo();
          this.notificacionService.emitirCambiosRemotos(nuevas);
        },
        // Servidor dormido o sin red: se reintenta en el siguiente ciclo
        error: () => {}
      });
  }

  private avisarCambios(nuevas: Actividad[]): void {
    const texto = nuevas.length === 1
      ? `${nuevas[0].usuario} ${describirActividad(nuevas[0])}`
      : `${nuevas.length} cambios del equipo. Abre la campana para verlos.`;

    Swal.fire({
      icon: 'info',
      title: '🔔 Cambio en el sistema',
      text: texto,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 8000,
      timerProgressBar: true
    });
  }

  describir(a: Actividad): string {
    return describirActividad(a);
  }

  abrirActividad(a: Actividad): void {
    if (a.casoId && a.accion !== 'ELIMINADO') {
      this.abrirCaso(a.casoId);
    }
  }

  // ======================================
  // ALERTAS DE VENCIMIENTO
  // ======================================

  private clave(n: any): string {
    return `${n.tipo}-${n.id}`;
  }

  actualizarNotificaciones(): void {

    const lista: any[] = [];

    // CASOS (una sola alerta por caso: la más grave)
    this.todosLosCasos.forEach((caso: any) => {

      if (caso.estado === 'FINALIZADO') {
        return;
      }

      const diasParaVencer = diasHasta(caso.fechaLimite);

      // "Sin movimiento" = días desde la última modificación real (o desde el inicio si nunca se editó)
      const diasSinMovimiento = diasDesde(caso.fechaActualizacion ?? caso.fechaInicio);

      let tipo = '';
      let mensaje = '';

      if (diasParaVencer !== null && diasParaVencer < -15) {
        tipo = 'critico';
        mensaje = '🔴 Caso crítico';
      } else if (diasParaVencer !== null && diasParaVencer < 0) {
        tipo = 'vencido';
        mensaje = '⚠️ Caso vencido';
      } else if (diasParaVencer !== null && diasParaVencer <= 3) {
        tipo = 'proximo';
        mensaje = '🟡 Caso por vencer';
      } else if (diasSinMovimiento !== null && diasSinMovimiento > 8) {
        tipo = 'sin-movimiento';
        mensaje = '🔵 Caso sin movimiento';
      }

      if (tipo) {
        lista.push({ ...caso, tipo, mensaje });
      }
    });

    // EVENTOS (hoy y los próximos 2 días)
    this.eventos.forEach((evento: any) => {

      const dias = diasHasta(evento.fecha);

      if (dias !== null && dias >= 0 && dias <= 2) {
        lista.push({
          id: evento.id,
          titulo: evento.titulo,
          mensaje: '📅 Evento próximo',
          fechaLimite: evento.fecha,
          tipo: 'evento',
          color: evento.tipo === 'AUDIENCIA' ? '#c62828' : '#1565c0',
          evento: true,
          casoId: evento.caso?.id ?? null,
          cliente: evento.caso?.cliente ?? null
        });
      }
    });

    lista.sort((a, b) => (a.fechaLimite ?? '').localeCompare(b.fechaLimite ?? ''));

    this.notificaciones = lista;

    this.recalcularContador();

    // Aviso solo cuando hay MÁS alertas sin ver que antes
    if (this.cantidadAlertasNoVistas > this.ultimaCantidadAlertas) {
      Swal.fire({
        icon: 'info',
        title: '⏰ Alertas de vencimiento',
        text: `Tienes ${this.cantidadAlertasNoVistas} alertas nuevas`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
    }

    this.ultimaCantidadAlertas = this.cantidadAlertasNoVistas;

    this.notificacionService.setNotificaciones(this.notificaciones);
  }

  abrirNotificacion(n: any): void {

    // Un evento se abre en su propia ventana (desde ahí se puede ir al caso o eliminarlo)
    if (n.evento) {
      const evento = this.eventos.find(e => e.id === n.id);
      if (evento) {
        this.abrirEvento(evento);
        return;
      }
    }

    const idCaso = n.evento ? n.casoId : n.id;

    if (idCaso) {
      this.abrirCaso(idCaso);
    }
  }

  // ======================================
  // VISTAS / CONTADOR
  // ======================================

  private recalcularContador(): void {
    this.cantidadAlertasNoVistas = this.notificaciones
      .filter(n => !this.notificacionesVistas.has(this.clave(n)))
      .length;

    const cambiosNuevos = this.actividades.filter(a => a.nueva).length;

    this.cantidadNoVistas = this.cantidadAlertasNoVistas + cambiosNuevos;

    document.title = this.cantidadNoVistas > 0
      ? `(${this.cantidadNoVistas}) System Lux`
      : 'System Lux';
  }

  private marcarComoVistas(): void {

    // Cambios del equipo: se avisa al servidor hasta el último que llegó
    if (this.actividades.some(a => a.nueva)) {
      this.actividades.forEach(a => {
        if (a.nueva) {
          a.nueva = false;
          a.resaltada = true;
        }
      });

      this.actividadService.marcarVisto(this.ultimoActividadId).subscribe({ error: () => {} });
    }

    // Alertas de vencimiento
    const nuevas = this.notificaciones
      .map(n => this.clave(n))
      .filter(k => !this.notificacionesVistas.has(k));

    if (nuevas.length > 0) {
      nuevas.forEach(k => this.notificacionesVistas.add(k));
      this.actividadService.marcarVistas(nuevas).subscribe({ error: () => {} });
    }

    this.recalcularContador();
  }

  private limpiarResaltado(): void {
    this.actividades.forEach(a => a.resaltada = false);
  }

  // ======================================
  // EVENTOS (menú superior)
  // ======================================

  /**
   * Ventana con el detalle del evento. Eliminar ya no está a un clic en la lista:
   * hay que abrir el evento y, además, confirmar.
   */
  abrirEvento(evento: any): void {

    this.mostrarEventos = false;
    this.mostrarNotificaciones = false;

    const casoId: number | null = evento.caso?.id ?? null;
    const caso = evento.caso?.titulo ? escaparHtml(evento.caso.titulo) : null;
    const hora = evento.hora ? String(evento.hora).substring(0, 5) : '—';
    const descripcion = evento.descripcion ? escaparHtml(evento.descripcion) : 'Sin descripción';

    Swal.fire({
      title: escaparHtml(evento.titulo ?? 'Evento'),
      html:
        `<div style="text-align:left;line-height:1.7">` +
        `📅 <b>${escaparHtml(formatoFecha(evento.fecha))}</b> &nbsp; 🕒 <b>${escaparHtml(hora)}</b><br>` +
        `🏷️ ${escaparHtml(evento.tipo ?? '—')}<br>` +
        (caso ? `⚖️ Caso: ${caso}<br>` : '') +
        `<div style="margin-top:10px;white-space:pre-wrap;color:#374151">${descripcion}</div>` +
        `</div>`,
      showCloseButton: true,
      showCancelButton: true,
      cancelButtonText: 'Cerrar',
      showConfirmButton: casoId !== null,
      confirmButtonText: 'Abrir caso',
      showDenyButton: true,
      denyButtonText: '🗑️ Eliminar evento',
      denyButtonColor: '#c62828',
      // Por seguridad, el foco queda en "Cerrar": un Enter accidental no elimina nada
      focusCancel: true
    }).then(r => {

      if (r.isConfirmed && casoId !== null) {
        this.abrirCaso(casoId);
      } else if (r.isDenied) {
        this.eliminarEvento(evento);
      }
    });
  }

  eliminarEvento(evento: any): void {

    Swal.fire({
      title: '¿Eliminar este evento?',
      html: `<b>${escaparHtml(evento.titulo ?? '')}</b><br>Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      confirmButtonColor: '#c62828',
      cancelButtonText: 'Cancelar',
      focusCancel: true
    }).then((result) => {

      if (!result.isConfirmed) return;

      this.eventoService.eliminar(evento.id).subscribe({

        next: () => {
          this.cargarEventos();
          this.notificacionService.avisarDatosCambiaron();

          Swal.fire({
            icon: 'success',
            title: 'Evento eliminado',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000
          });
        },

        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: err.error?.message ?? 'No se pudo eliminar el evento'
          });
        }
      });
    });
  }
}
