import { Actividad } from '../models/actividad.model';

/** Texto legible de un cambio: "cambió el estado de "Caso X": EN_PROCESO → FINALIZADO". */
export function describirActividad(a: Actividad): string {
  const titulo = `"${a.titulo}"`;

  if (a.entidad === 'DOCUMENTO') {
    return a.accion === 'SUBIDO'
      ? `subió el documento "${a.detalle ?? ''}" al caso ${titulo}`
      : `eliminó el documento "${a.detalle ?? ''}" del caso ${titulo}`;
  }

  const objeto = a.entidad === 'CASO' ? 'el caso' : 'el evento';

  switch (a.accion) {
    case 'CREADO':
      return `creó ${objeto} ${titulo}`;
    case 'ESTADO_CAMBIADO':
      return `cambió el estado de ${titulo}: ${a.detalle ?? ''}`;
    case 'ACTUALIZADO':
      return `modificó ${objeto} ${titulo}${a.detalle ? ' (' + a.detalle + ')' : ''}`;
    case 'ELIMINADO':
      return `eliminó ${objeto} ${titulo}`;
    default:
      return `${a.accion} ${titulo}`;
  }
}
