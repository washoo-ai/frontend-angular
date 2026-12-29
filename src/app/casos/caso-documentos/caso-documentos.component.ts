import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import Swal from 'sweetalert2';
import { DocumentoResumen } from '../../models/extras.model';
import { DocumentoService } from '../../services/documento.service';
import { NotificacionService } from '../../services/notificacion.service';

const MAX_BYTES = 10 * 1024 * 1024;
const EXTENSIONES = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'txt', 'rtf', 'csv',
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tif', 'tiff'];

@Component({
  selector: 'app-caso-documentos',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './caso-documentos.component.html',
  styleUrls: ['./caso-documentos.component.scss']
})
export class CasoDocumentosComponent implements OnInit, OnChanges, OnDestroy {

  @Input({ required: true }) casoId!: number;
  /** Solo administradores y abogados pueden eliminar */
  @Input() puedeEliminar = false;

  documentos: DocumentoResumen[] = [];
  subiendo = false;

  readonly aceptar = EXTENSIONES.map(e => '.' + e).join(',');

  private destroy$ = new Subject<void>();

  constructor(
    private documentoService: DocumentoService,
    private notificacionService: NotificacionService
  ) {}

  ngOnInit(): void {
    // Si otra persona sube o elimina un documento de este caso, la lista se actualiza sola
    this.notificacionService.cambiosRemotos$
      .pipe(takeUntil(this.destroy$))
      .subscribe(items => {
        if (items.some(a => a.entidad === 'DOCUMENTO' && a.casoId === this.casoId)) {
          this.cargar();
        }
      });
  }

  ngOnChanges(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  cargar(): void {
    if (!this.casoId) return;

    this.documentoService.listar(this.casoId).subscribe({
      next: (data) => this.documentos = data,
      error: () => this.documentos = []
    });
  }

  alElegirArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    const extension = archivo.name.includes('.') ? archivo.name.split('.').pop()!.toLowerCase() : '';

    if (!EXTENSIONES.includes(extension)) {
      Swal.fire({
        icon: 'warning',
        title: 'Tipo de archivo no permitido',
        text: 'Permitidos: PDF, Word, Excel, PowerPoint, texto e imágenes.'
      });
      return;
    }
    if (archivo.size > MAX_BYTES) {
      Swal.fire({
        icon: 'warning',
        title: 'Archivo demasiado grande',
        text: `El límite es 10 MB y este pesa ${this.tamano(archivo.size)}.`
      });
      return;
    }

    this.subiendo = true;
    this.documentoService.subir(this.casoId, archivo).subscribe({
      next: () => {
        this.subiendo = false;
        this.cargar();
        Swal.fire({ icon: 'success', title: 'Documento subido', toast: true, position: 'top-end',
                    showConfirmButton: false, timer: 2000 });
      },
      error: (err) => {
        this.subiendo = false;
        Swal.fire({ icon: 'error', title: 'No se pudo subir',
                    text: err.error?.message ?? 'Intente nuevamente' });
      }
    });
  }

  descargar(d: DocumentoResumen): void {
    this.documentoService.descargar(d.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = d.nombre;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: (err) => {
        Swal.fire({ icon: 'error', title: 'No se pudo descargar',
                    text: err.status === 404 ? 'El documento ya no existe' : 'Intente nuevamente' });
      }
    });
  }

  eliminar(d: DocumentoResumen): void {
    Swal.fire({
      title: '¿Eliminar documento?',
      text: d.nombre,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then(r => {
      if (!r.isConfirmed) return;

      this.documentoService.eliminar(d.id).subscribe({
        next: () => this.cargar(),
        error: (err) => Swal.fire({ icon: 'error', title: 'No se pudo eliminar',
                                    text: err.error?.message ?? 'Intente nuevamente' })
      });
    });
  }

  tamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
}
