export interface DocumentoResumen {
  id: number;
  casoId: number;
  nombre: string;
  tipoContenido: string | null;
  tamano: number;
  subidoPor: string;
  fecha: string;
}

export interface Pago {
  id: number;
  casoId: number;
  tipo: 'ABONO' | 'GASTO';
  monto: number;
  fecha: string;
  concepto: string | null;
  numeroFactura: string | null;
  registradoPor: string;
}

export interface Finanzas {
  honorariosPactados: number | null;
  totalAbonos: number;
  totalGastos: number;
  saldo: number | null;
  pagos: Pago[];
}

export interface PagoPayload {
  tipo: 'ABONO' | 'GASTO';
  monto: number;
  fecha: string;
  concepto: string | null;
  numeroFactura: string | null;
}

export interface DiaExcluido {
  fecha: string;
  motivo: string;
}

export interface Termino {
  inicio: string;
  dias: number;
  tipo: string;
  vencimiento: string;
  diaSemana: string;
  excluidos: DiaExcluido[];
  advertencia: string;
}

export interface FeriadoItem {
  id: number | null;
  fecha: string;
  descripcion: string;
  origen: 'OFICIAL' | 'PERSONALIZADO';
}

export interface Cuenta {
  username: string;
  role: string;
  email: string | null;
  mfaActivo: boolean;
}

export interface IaRespuesta {
  texto: string;
  aviso: string;
}

export interface LoginRespuesta {
  token?: string;
  mfaRequired?: boolean;
  mfaToken?: string;
}
