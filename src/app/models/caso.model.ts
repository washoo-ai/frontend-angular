export interface Cliente {
  id: number;
  nombres: string;
  apellidos: string;
  telefono?: string | null;
}

export interface Caso {
  id: number;
  titulo: string;
  descripcion: string | null;
  estado: string;
  fechaInicio: string;
  fechaLimite: string;
  cliente: Cliente | null;
  fechaActualizacion?: string | null;
  actualizadoPor?: string | null;

  // Datos judiciales
  numeroProceso?: string | null;
  juzgado?: string | null;
  materia?: string | null;
  tipoAccion?: string | null;
  contraparte?: string | null;

  // Responsable y privacidad
  abogadoResponsable?: string | null;
  confidencial?: boolean | null;
}

/** Lo que espera el backend al crear/editar un caso. SIEMPRE se envían todos los campos (el PUT reemplaza). */
export interface CasoPayload {
  titulo: string;
  descripcion: string;
  estado: string;
  fechaInicio: string;   // yyyy-MM-dd
  fechaLimite: string;   // yyyy-MM-dd
  clienteId: number;
  numeroProceso: string | null;
  juzgado: string | null;
  materia: string | null;
  tipoAccion: string | null;
  contraparte: string | null;
  abogadoResponsable: string | null;
  confidencial: boolean;
  /** fechaActualizacion que tenías al abrir el caso (detecta ediciones simultáneas). */
  fechaActualizacionBase?: string | null;
}
