export interface Evento {
  id?: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  hora: string;
  tipo: string;
  estado: string;
  casoId?: number | null;
}
