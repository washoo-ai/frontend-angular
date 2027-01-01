import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, Subject, takeUntil } from 'rxjs';
import jsPDF from 'jspdf';
import Swal from 'sweetalert2';
import { CasoService } from 'clientes/services/caso.service';
import { CasoPayload } from 'models/caso.model';
import { Actividad } from '../../models/actividad.model';
import { ActividadService } from '../../services/actividad.service';
import { NotificacionService } from '../../services/notificacion.service';
import { describirActividad } from '../../utils/actividad';
import { escaparHtml, formatoFecha } from '../../utils/fechas';
import { AuthService } from '../../core/auth.service';
import { IaService } from '../../services/ia.service';
import { IaRespuesta } from '../../models/extras.model';
import { CasoDocumentosComponent } from '../caso-documentos/caso-documentos.component';
import { CasoFinanzasComponent } from '../caso-finanzas/caso-finanzas.component';

/** Portal público de consulta de procesos judiciales (eSATJE). Exige captcha: se abre en otra pestaña. */
const URL_ESATJE = 'https://consultas.funcionjudicial.gob.ec/informacionjudicial/public/informacion.jsf';

@Component({
  selector: 'app-caso-detalle',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    CasoDocumentosComponent,
    CasoFinanzasComponent
  ],
  templateUrl: './caso-detalle.component.html',
  styleUrls: ['./caso-detalle.component.scss']
})
export class CasoDetalleComponent implements OnInit, OnDestroy {

  caso: any;

  /** Último cambio hecho por otra persona sobre ESTE caso mientras lo tienes abierto */
  cambioRemoto: Actividad | null = null;

  historial: Actividad[] = [];

  esAdminOAbogado = false;
  puedeGestionar = false;

  iaDisponible = false;
  iaOcupada = false;
  private iaConsentida = false;

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private casoService: CasoService,
    private actividadService: ActividadService,
    private notificacionService: NotificacionService,
    private authService: AuthService,
    private iaService: IaService
  ) {}

  ngOnInit(): void {

    this.esAdminOAbogado = this.authService.esAdminOAbogado();

    if (this.esAdminOAbogado) {
      this.iaService.estado().subscribe({
        next: (e) => this.iaDisponible = e.disponible,
        error: () => this.iaDisponible = false
      });
    }

    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {

        const id = params.get('id');

        if (id) {
          this.cargarCaso(Number(id));
        }
      });

    // Si otra persona toca este mismo caso, se avisa con un banner (no se pisa lo que escribes)
    this.notificacionService.cambiosRemotos$
      .pipe(takeUntil(this.destroy$))
      .subscribe(items => {

        if (!this.caso) return;

        const mio = items.filter(a => a.casoId === this.caso.id);

        if (mio.length > 0) {
          this.cambioRemoto = mio[mio.length - 1];
          this.cargarHistorial();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private cargarCaso(id: number): void {

    this.casoService.obtener(id).subscribe({

      next: (data) => {
        this.caso = {
          ...data,
          fechaInicio: data.fechaInicio?.split('T')[0],
          fechaLimite: data.fechaLimite?.split('T')[0],
          terminoNotificacion: data.terminoNotificacion?.split('T')[0] ?? null,
          ubicacionArchivo: data.ubicacionArchivo ?? ''
        };

        this.cambioRemoto = null;

        // Gestiona el caso: administrador, o abogado si es el responsable (o no hay responsable)
        const resp = data.abogadoResponsable;
        this.puedeGestionar = this.authService.esAdmin() ||
          (this.authService.esAdminOAbogado() && (!resp || resp === this.authService.getUsername()));

        this.cargarHistorial();
      },

      error: (err) => {
        console.error('Error al obtener caso', err);
        Swal.fire({
          icon: 'error',
          title: 'No se pudo cargar el caso',
          text: err.error?.message ?? 'Intente nuevamente'
        });
      }
    });
  }

  private cargarHistorial(): void {
    if (!this.caso) return;

    this.actividadService.porCaso(this.caso.id).subscribe({
      next: (data) => this.historial = data,
      error: () => {}
    });
  }

  /** Botón "Ver cambios" del banner: descarta lo no guardado y trae la versión actual. */
  recargar(): void {
    if (this.caso) {
      this.cargarCaso(this.caso.id);
    }
  }

  /** Si se cambia la fecha límite a mano, deja de depender del término con el que se calculó. */
  fechaLimiteManual(): void {
    if (this.caso?.terminoDias) {
      this.caso.terminoDias = null;
      this.caso.terminoTipo = null;
      this.caso.terminoNotificacion = null;
    }
  }

  get textoTermino(): string {
    const c = this.caso;
    if (!c?.terminoDias) return '';
    const tipo = c.terminoTipo === 'CALENDARIO' ? 'días calendario' : 'días hábiles';
    const desde = c.terminoNotificacion ? ` desde el ${formatoFecha(c.terminoNotificacion)}` : '';
    return `${c.terminoDias} ${tipo}${desde}`;
  }

  describir(a: Actividad): string {
    return describirActividad(a);
  }

  guardarCambios(): void {

    if (!this.caso?.cliente?.id) {
      Swal.fire({ icon: 'error', title: 'El caso no tiene cliente asociado' });
      return;
    }

    const payload: CasoPayload = {
      titulo: this.caso.titulo,
      descripcion: this.caso.descripcion ?? '',
      estado: this.caso.estado,
      fechaInicio: this.caso.fechaInicio,
      fechaLimite: this.caso.fechaLimite,
      clienteId: this.caso.cliente.id,
      // El PUT reemplaza todo: se reenvían los datos judiciales y de responsable tal cual están
      numeroProceso: this.caso.numeroProceso ?? null,
      juzgado: this.caso.juzgado ?? null,
      materia: this.caso.materia ?? null,
      tipoAccion: this.caso.tipoAccion ?? null,
      contraparte: this.caso.contraparte ?? null,
      abogadoResponsable: this.caso.abogadoResponsable ?? null,
      confidencial: !!this.caso.confidencial,
      // El término se reenvía tal cual; si cambiaste la fecha límite a mano ya se borró (ver fechaLimiteManual)
      terminoDias: this.caso.terminoDias ?? null,
      terminoTipo: this.caso.terminoDias ? (this.caso.terminoTipo ?? 'HABILES') : null,
      terminoNotificacion: this.caso.terminoDias ? (this.caso.terminoNotificacion ?? null) : null,
      ubicacionArchivo: (this.caso.ubicacionArchivo ?? '').trim() || null,
      fechaActualizacionBase: this.caso.fechaActualizacion ?? null
    };

    this.casoService.actualizar(this.caso.id, payload).subscribe({

      next: (guardado) => {
        // Nueva "base" para la próxima edición
        this.caso.fechaActualizacion = guardado.fechaActualizacion;
        this.caso.actualizadoPor = guardado.actualizadoPor;
        this.cambioRemoto = null;

        this.casoService.notificarCambio();
        this.cargarHistorial();

        Swal.fire({
          icon: 'success',
          title: 'Caso actualizado',
          text: 'Los cambios se guardaron correctamente',
          showConfirmButton: false,
          timer: 3000,
          toast: true,
          position: 'top-end'
        });
      },

      error: (err) => {

        if (err.status === 409) {
          // Otra persona lo modificó mientras lo editabas
          Swal.fire({
            icon: 'warning',
            title: 'El caso cambió',
            text: err.error?.message ?? 'Otra persona modificó este caso.',
            showCancelButton: true,
            confirmButtonText: 'Ver la versión actual',
            cancelButtonText: 'Seguir editando'
          }).then(r => {
            if (r.isConfirmed) {
              this.recargar();
            }
          });
          return;
        }

        console.error('Error al actualizar', err);
        Swal.fire({
          icon: 'error',
          title: 'No se pudo guardar',
          text: err.error?.message ?? 'Intente nuevamente'
        });
      }
    });
  }

  // ======================================
  // eSATJE
  // ======================================

  /** El portal exige captcha, por eso no se consulta automáticamente: se copia el número y se abre el portal. */
  consultarEsatje(): void {
    const numero = (this.caso?.numeroProceso ?? '').trim();
    if (!numero) return;

    window.open(URL_ESATJE, '_blank', 'noopener');

    const aviso = (texto: string) => Swal.fire({
      icon: 'info', title: texto, text: 'Pégalo en el portal y resuelve el captcha.',
      toast: true, position: 'top-end', showConfirmButton: false, timer: 5000
    });

    if (navigator.clipboard) {
      navigator.clipboard.writeText(numero).then(
        () => aviso('Número de proceso copiado'),
        () => aviso(`Número de proceso: ${numero}`)
      );
    } else {
      aviso(`Número de proceso: ${numero}`);
    }
  }

  // ======================================
  // WhatsApp (abre el chat con el mensaje escrito; lo envías tú)
  // ======================================

  enviarWhatsapp(): void {
    const tel = this.caso?.cliente?.telefono as string | null | undefined;
    const numero = tel ? this.numeroWhatsapp(tel) : null;

    if (!numero) {
      Swal.fire({ icon: 'info', title: 'El cliente no tiene teléfono', text: 'Agrégalo en la ficha del cliente.' });
      return;
    }

    const mensaje = `Buenos días ${this.caso.cliente?.nombres ?? ''}, le saludamos del despacho jurídico. ` +
      `Le escribimos respecto a su caso "${this.caso.titulo}".`;

    Swal.fire({
      title: 'Mensaje de WhatsApp',
      input: 'textarea',
      inputValue: mensaje,
      inputAttributes: { rows: '5' },
      showCancelButton: true,
      confirmButtonText: 'Abrir WhatsApp',
      cancelButtonText: 'Cancelar',
      inputValidator: (v) => !v || !v.trim() ? 'Escribe un mensaje' : null
    }).then(r => {
      if (!r.isConfirmed) return;
      window.open(`https://wa.me/${numero}?text=${encodeURIComponent(r.value)}`, '_blank', 'noopener');
    });
  }

  /** 0991234567 -> 593991234567 (Ecuador). Otros formatos se usan tal cual. */
  private numeroWhatsapp(telefono: string): string | null {
    const d = telefono.replace(/\D/g, '');
    if (!d) return null;
    if (d.startsWith('593')) return d;
    if (d.startsWith('0') && d.length === 10) return '593' + d.substring(1);
    if (d.length === 9) return '593' + d;
    return d;
  }

  // ======================================
  // Asistente de IA
  // ======================================

  resumirConIa(): void {
    this.confirmarIa().then(ok => {
      if (!ok) return;
      this.ejecutarIa('Resumen del caso', this.iaService.resumen(this.caso.id));
    });
  }

  redactarConIa(): void {
    this.confirmarIa().then(ok => {
      if (!ok) return;

      Swal.fire({
        title: '¿Qué quieres redactar?',
        input: 'textarea',
        inputPlaceholder: 'Ej.: Borrador de escrito solicitando prórroga para presentar pruebas',
        inputAttributes: { maxlength: '2000', rows: '5' },
        showCancelButton: true,
        confirmButtonText: 'Redactar',
        cancelButtonText: 'Cancelar',
        inputValidator: (v) => !v || !v.trim() ? 'Escribe las instrucciones' : null
      }).then(r => {
        if (!r.isConfirmed) return;
        this.ejecutarIa('Borrador', this.iaService.borrador(this.caso.id, r.value));
      });
    });
  }

  private confirmarIa(): Promise<boolean> {
    if (this.iaConsentida) return Promise.resolve(true);

    return Swal.fire({
      icon: 'info',
      title: 'Antes de usar la IA',
      html: 'Se enviará a un servicio externo de IA: <b>título, descripción, estado, materia, tipo de acción, ' +
            'juzgado, fechas e historial</b> de este caso.<br><br>' +
            '<b>No</b> se envían nombres de clientes, cédula, teléfono, contraparte, número de proceso ni los documentos adjuntos.<br><br>' +
            'Revisa que la descripción no contenga datos personales que no quieras compartir.',
      showCancelButton: true,
      confirmButtonText: 'Entiendo, continuar',
      cancelButtonText: 'Cancelar'
    }).then(r => {
      this.iaConsentida = r.isConfirmed;
      return r.isConfirmed;
    });
  }

  private ejecutarIa(titulo: string, peticion$: Observable<IaRespuesta>): void {
    if (this.iaOcupada) return;
    this.iaOcupada = true;

    Swal.fire({ title: 'Generando...', text: 'Puede tardar unos segundos', allowOutsideClick: false,
                didOpen: () => Swal.showLoading() });

    peticion$.subscribe({
      next: (r) => {
        this.iaOcupada = false;

        Swal.fire({
          title: titulo,
          width: 820,
          html: `<div style="font-size:12px;color:#8a5a00;background:#fff4e5;border-radius:6px;padding:8px;margin-bottom:10px">` +
                `${escaparHtml(r.aviso)}</div>` +
                `<div style="text-align:left;white-space:pre-wrap;max-height:55vh;overflow:auto;font-size:14px">` +
                `${escaparHtml(r.texto)}</div>`,
          showDenyButton: true,
          denyButtonText: 'Copiar texto',
          confirmButtonText: 'Cerrar'
        }).then(res => {
          if (res.isDenied && navigator.clipboard) {
            navigator.clipboard.writeText(r.texto);
          }
        });
      },
      error: (err) => {
        this.iaOcupada = false;
        Swal.fire({ icon: 'error', title: 'No se pudo usar la IA',
                    text: err.error?.message ?? 'Intente nuevamente' });
      }
    });
  }

descargarPDF(): void {

  const pdf = new jsPDF('p', 'mm', 'a4');

  const descripcion =
    this.caso.descripcion || 'Sin descripción';

  // DATOS
  const titulo =
    `Caso :${this.caso.titulo}`;

  const fechaLimite =
    `Fecha :${this.caso.fechaLimite}`;

  const estado =
    `Estado: ${this.caso.estado}`;

  const cliente =
    `Cliente: ${this.caso.cliente?.nombres} ${this.caso.cliente?.apellidos}`;

  // CONFIGURACIÓN
  const marginLeft = 20;

  let posY = 20;

  const pageHeight =
    pdf.internal.pageSize.height;

 // ===== TITULO DEL CASO =====
pdf.setFontSize(20);

pdf.setTextColor(15, 23, 42);

pdf.text(
  titulo,
  marginLeft,
  posY
);

// ===== FECHA LÍMITE (DERECHA) =====
pdf.setFontSize(12);

pdf.setTextColor(100);

pdf.text(
  `Fecha límite: ${this.caso.fechaLimite}`,
  140,
  posY
);

// ESPACIO
posY += 12;

// ===== CLIENTE =====
pdf.setFontSize(13);

pdf.setTextColor(60);

pdf.text(
  cliente,
  marginLeft,
  posY
);

// DATOS JUDICIALES (si existen)
if (this.caso.numeroProceso || this.caso.juzgado) {
  posY += 8;
  pdf.setFontSize(11);
  pdf.setTextColor(90);
  pdf.text(
    `Proceso: ${this.caso.numeroProceso ?? '-'}   Juzgado: ${this.caso.juzgado ?? '-'}`,
    marginLeft,
    posY
  );
}

if (this.caso.estado === 'FINALIZADO' && this.caso.ubicacionArchivo) {
  posY += 8;
  pdf.setFontSize(11);
  pdf.setTextColor(90);
  pdf.text(
    `Archivo físico: ${this.caso.ubicacionArchivo}`,
    marginLeft,
    posY,
    { maxWidth: 170 }
  );
}

// LINEA SEPARADORA
posY += 10;

pdf.setDrawColor(220);

pdf.line(
  marginLeft,
  posY,
  190,
  posY
);

// ESPACIO ANTES DESCRIPCIÓN
posY += 15;

  // TITULO DESCRIPCIÓN
  pdf.setFontSize(14);

  pdf.text('Descripción:', marginLeft, posY);

  posY += 10;

  // TEXTO DIVIDIDO
  pdf.setFontSize(12);

  const lineas =
    pdf.splitTextToSize(
      descripcion,
      170
    );

  // ESCRIBIR LÍNEA POR LÍNEA
  lineas.forEach((linea: string) => {

    // SI YA NO CABE -> NUEVA PÁGINA
    if (posY > pageHeight - 20) {

      pdf.addPage();

      posY = 20;

    }

    pdf.text(linea, marginLeft, posY);

    posY += 7;

  });

  // DESCARGAR
  pdf.save(`caso-${this.caso.id}.pdf`);

}

}