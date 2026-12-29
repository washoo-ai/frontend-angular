/**
 * Convierte "2026-12-20" (o "2026-12-20T10:00:00") en una fecha LOCAL a medianoche.
 * new Date("2026-12-20") se interpreta en UTC y en Ecuador retrocede un día.
 */
export function parseFecha(valor: string | null | undefined): Date | null {
  if (!valor) return null;
  const [y, m, d] = valor.substring(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function hoySinHora(): Date {
  const h = new Date();
  return new Date(h.getFullYear(), h.getMonth(), h.getDate());
}

/** Días desde hoy hasta la fecha (negativo si ya pasó). null si no hay fecha. */
export function diasHasta(valor: string | null | undefined): number | null {
  const f = parseFecha(valor);
  if (!f) return null;
  return Math.round((f.getTime() - hoySinHora().getTime()) / 86400000);
}

/** Días transcurridos desde la fecha hasta hoy. */
export function diasDesde(valor: string | null | undefined): number | null {
  const d = diasHasta(valor);
  return d === null ? null : -d;
}

/** Fecha de hoy como yyyy-MM-dd en hora LOCAL (no UTC). */
export function hoyLocal(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/** yyyy-MM-dd -> dd/MM/yyyy (sin pasar por Date, para evitar el desfase de un día). */
export function formatoFecha(iso: string | null | undefined): string {
  if (!iso) return '';
  const p = iso.substring(0, 10).split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
}

/** Escapa texto para insertarlo dentro de HTML (por ejemplo en SweetAlert). */
export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
