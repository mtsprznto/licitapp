import { formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export function formatMonto(monto: string | number | null | undefined): string {
  if (monto === null || monto === undefined || monto === '') return 'Por definir';
  const num = typeof monto === 'string' ? Number(monto) : monto;
  if (isNaN(num) || num === 0) return 'Por definir';
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatMontoMillones(monto: string | number | null | undefined): string {
  if (monto === null || monto === undefined || monto === '') return 'Por definir';
  const num = typeof monto === 'string' ? Number(monto) : monto;
  if (isNaN(num) || num === 0) return 'Por definir';
  if (num >= 1_000_000) {
    return `$${(num / 1_000_000).toFixed(0)}M CLP`;
  }
  return formatMonto(num);
}

export function formatFechaRelativa(fecha: string | null | undefined): string {
  if (!fecha) return 'Fecha no definida';
  try {
    const parsed = parseISO(fecha);
    return formatDistanceToNow(parsed, { addSuffix: true, locale: es });
  } catch {
    return 'Fecha no definida';
  }
}

export function formatFecha(fecha: string | null | undefined): string {
  if (!fecha) return '—';
  try {
    const parsed = parseISO(fecha);
    return parsed.toLocaleDateString('es-CL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function estadoBadgeClass(estado: string): string {
  switch (estado.toLowerCase()) {
    case 'vigente':
      return 'bg-green-100 text-green-700';
    case 'adjudicada':
      return 'bg-[#185FA5]/10 text-[#185FA5]';
    case 'cerrada':
      return 'bg-gray-100 text-gray-600';
    default:
      return 'bg-gray-100 text-gray-500';
  }
}

export function estadoLabel(estado: string): string {
  switch (estado.toLowerCase()) {
    case 'vigente':
      return 'Vigente';
    case 'adjudicada':
      return 'Adjudicada';
    case 'cerrada':
      return 'Cerrada';
    default:
      return estado;
  }
}
