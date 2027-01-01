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

  // Término de ley con el que se calculó la fecha límite
  terminoDias?: number | null;
  terminoTipo?: string | null;
  terminoNotificacion?: string | null;

  // Archivo físico (al finalizar)
  ubicacionArchivo?: string | null;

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
  /** Término de ley (null si la fecha límite se eligió a mano). */
  terminoDias: number | null;
  terminoTipo: string | null;
  terminoNotificacion: string | null;
  ubicacionArchivo: string | null;
  /** fechaActualizacion que tenías al abrir el caso (detecta ediciones simultáneas). */
  fechaActualizacionBase?: string | null;
}
