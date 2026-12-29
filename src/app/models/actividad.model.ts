export interface Actividad {
  id: number;
  entidad: 'CASO' | 'EVENTO' | 'DOCUMENTO';
  entidadId: number | null;
  casoId: number | null;
  accion: 'CREADO' | 'ACTUALIZADO' | 'ESTADO_CAMBIADO' | 'ELIMINADO' | 'SUBIDO';
  titulo: string;
  detalle: string | null;
  usuario: string;
  fecha: string;
}

export interface Pendientes {
  ultimoId: number;
  items: Actividad[];
}

/** Actividad dentro del panel de la campana. */
export interface ActividadVista extends Actividad {
  nueva: boolean;       // aun no vista (cuenta en el numero de la campana)
  resaltada?: boolean;  // se muestra resaltada mientras el panel esta abierto
}

export type Rol = 'ADMIN' | 'ABOGADO' | 'SECRETARIA';

export interface Usuario {
  id: number;
  username: string;
  role: Rol;
  email: string | null;
  mfaActivo: boolean;
}
