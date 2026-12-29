import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { CasoService } from 'clientes/services/caso.service';
import { ClienteService } from 'clientes/services/cliente.service';
import { CasoPayload } from 'models/caso.model';
import { AuthService } from '../../core/auth.service';
import { AbogadoService } from '../../services/abogado.service';

@Component({
  selector: 'app-caso-form',
  templateUrl: './caso-form.component.html',
  styleUrls: ['./caso-form.component.scss']
})
export class CasoFormComponent implements OnInit {

  clientes: any[] = [];
  clientesFiltrados: any[] = [];
  textoCliente = '';

  caso: any = {
    titulo: '',
    descripcion: '',
    estado: '',
    fechaInicio: '',
    fechaLimite: '',
    numeroProceso: '',
    juzgado: '',
    materia: '',
    tipoAccion: '',
    contraparte: '',
    abogadoResponsable: '',
    confidencial: false,
    cliente: { id: null }
  };

  guardando = false;

  abogados: string[] = [];
  esAdminOAbogado = false;
  private miUsuario = '';
  private esAdmin = false;

  readonly materias = [
    'Civil', 'Penal', 'Laboral', 'Familia, mujer, niñez y adolescencia', 'Contencioso administrativo',
    'Contencioso tributario', 'Constitucional', 'Tránsito', 'Inquilinato', 'Mercantil', 'Otra'
  ];

  readonly tiposAccion = [
    'Demanda', 'Juicio ordinario', 'Juicio sumario', 'Juicio ejecutivo', 'Procedimiento voluntario',
    'Acción de protección', 'Medidas cautelares', 'Denuncia', 'Mediación', 'Recurso de apelación'
  ];

  constructor(
    private clienteService: ClienteService,
    private casoService: CasoService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private abogadoService: AbogadoService
  ) {}

  /** Responsable y confidencialidad: solo los cambia el administrador o el abogado responsable (o sin asignar). */
  get puedeAsignar(): boolean {
    if (!this.caso.id) return true; // al crear, cualquiera puede elegir responsable
    if (this.esAdmin) return true;
    if (!this.esAdminOAbogado) return false;
    return !this.caso.abogadoResponsable || this.caso.abogadoResponsable === this.miUsuario;
  }

  ngOnInit(): void {
    this.miUsuario = this.authService.getUsername();
    this.esAdmin = this.authService.esAdmin();
    this.esAdminOAbogado = this.authService.esAdminOAbogado();

    this.abogadoService.listar().subscribe({
      next: (data) => this.abogados = data,
      error: () => this.abogados = []
    });

    this.cargarClientes();

    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.casoService.obtener(+id).subscribe(data => {
        this.caso = {
          ...data,
          fechaInicio: data.fechaInicio?.substring(0, 10),
          fechaLimite: data.fechaLimite?.substring(0, 10),
          numeroProceso: data.numeroProceso ?? '',
          juzgado: data.juzgado ?? '',
          materia: data.materia ?? '',
          tipoAccion: data.tipoAccion ?? '',
          contraparte: data.contraparte ?? '',
          abogadoResponsable: data.abogadoResponsable ?? '',
          confidencial: !!data.confidencial,
          cliente: data.cliente ?? { id: null }
        };

        if (data.cliente) {
          this.textoCliente = `${data.cliente.nombres} ${data.cliente.apellidos}`;
        }
      });
    }
  }

  cargarClientes(): void {
    this.clienteService.listar().subscribe(data => {
      this.clientes = data;
    });
  }

  filtrarClientes(): void {
    if (!this.textoCliente || this.textoCliente.length < 2) {
      this.clientesFiltrados = [];
      return;
    }

    const texto = this.textoCliente.toLowerCase();

    this.clientesFiltrados = this.clientes.filter(c =>
      c.nombres?.toLowerCase().includes(texto) ||
      c.apellidos?.toLowerCase().includes(texto) ||
      c.cedula?.includes(texto)
    );
  }

  seleccionarCliente(cliente: any): void {
    this.caso.cliente = { id: cliente.id };
    this.textoCliente = `${cliente.nombres} ${cliente.apellidos} - ${cliente.cedula}`;
    this.clientesFiltrados = [];
  }

  guardar(): void {
    if (
      !this.caso.titulo?.trim() ||
      !this.caso.descripcion?.trim() ||
      !this.caso.estado?.trim() ||
      !this.caso.fechaInicio ||
      !this.caso.fechaLimite ||
      !this.caso.cliente?.id
    ) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        text: 'Debe completar todos los campos obligatorios antes de guardar'
      });
      return;
    }

    if (this.caso.fechaInicio > this.caso.fechaLimite) {
      Swal.fire({
        icon: 'error',
        title: 'Fechas inválidas',
        text: 'La fecha de inicio no puede ser mayor que la fecha límite'
      });
      return;
    }

    if (this.guardando) return;
    this.guardando = true;

    const payload: CasoPayload = {
      titulo: this.caso.titulo,
      descripcion: this.caso.descripcion,
      estado: this.caso.estado,
      fechaInicio: this.caso.fechaInicio,   // yyyy-MM-dd
      fechaLimite: this.caso.fechaLimite,
      clienteId: this.caso.cliente.id,
      numeroProceso: this.valor(this.caso.numeroProceso),
      juzgado: this.valor(this.caso.juzgado),
      materia: this.valor(this.caso.materia),
      tipoAccion: this.valor(this.caso.tipoAccion),
      contraparte: this.valor(this.caso.contraparte),
      abogadoResponsable: this.valor(this.caso.abogadoResponsable),
      confidencial: !!this.caso.confidencial,
      fechaActualizacionBase: this.caso.fechaActualizacion ?? null
    };

    const editando = !!this.caso.id;

    const peticion$ = editando
      ? this.casoService.actualizar(this.caso.id, payload)
      : this.casoService.crear(payload);

    peticion$.subscribe({

      next: () => {
        this.guardando = false;
        this.casoService.notificarCambio();

        Swal.fire({
          icon: 'success',
          title: editando ? 'Caso actualizado' : 'Caso creado',
          text: editando ? 'Los cambios se guardaron correctamente' : 'El caso se creó correctamente',
          showConfirmButton: false,
          timer: 3000,
          toast: true,
          position: 'top-end'
        });

        this.router.navigate(['/casos']);
      },

      error: (err) => {
        this.guardando = false;

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.message ?? (editando ? 'No se pudo actualizar el caso' : 'No se pudo crear el caso')
        });
      }
    });
  }

  private valor(texto: string | null | undefined): string | null {
    const t = (texto ?? '').trim();
    return t === '' ? null : t;
  }

  cancelar(): void {
    this.router.navigate(['/casos']);
  }
}
