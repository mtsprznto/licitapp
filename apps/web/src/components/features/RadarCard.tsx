'use client';

import Link from 'next/link';
import { MapPin, Tag, DollarSign, Clock, ArrowRight } from 'lucide-react';
import { formatMontoMillones, formatFechaRelativa, formatFecha } from '@/lib/format';
import type { RadarItem } from '@/services/proveedor.service';

// ─── Score badge ──────────────────────────────────────────────────────────────

interface ScoreBadgeProps {
  score: number;
}

function ScoreBadge({ score }: ScoreBadgeProps) {
  if (score >= 70) {
    return (
      <div className="flex flex-col items-center gap-1 min-w-[64px]">
        <span className="text-2xl font-bold tabular-nums text-[#1D9E75] leading-none">{score}</span>
        <span className="text-[10px] font-semibold text-[#1D9E75] text-center leading-tight">Alta<br/>compatibilidad</span>
        <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1D9E75] rounded-full transition-all"
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    );
  }
  if (score >= 40) {
    return (
      <div className="flex flex-col items-center gap-1 min-w-[64px]">
        <span className="text-2xl font-bold tabular-nums text-amber-600 leading-none">{score}</span>
        <span className="text-[10px] font-semibold text-amber-600 text-center leading-tight">Compatible</span>
        <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-400 rounded-full transition-all"
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-1 min-w-[64px]">
      <span className="text-2xl font-bold tabular-nums text-gray-400 leading-none">{score}</span>
      <span className="text-[10px] font-semibold text-gray-400 text-center leading-tight">General</span>
      <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gray-300 rounded-full transition-all"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

// ─── Razón chip ───────────────────────────────────────────────────────────────

const razonIcons: Record<string, React.ReactNode> = {
  rubro: <Tag size={10} />,
  región: <MapPin size={10} />,
  region: <MapPin size={10} />,
  monto: <DollarSign size={10} />,
  cierre: <Clock size={10} />,
};

function getRazonIcon(razon: string): React.ReactNode {
  const lower = razon.toLowerCase();
  for (const [key, icon] of Object.entries(razonIcons)) {
    if (lower.includes(key)) return icon;
  }
  return <Tag size={10} />;
}

// ─── RadarCard ────────────────────────────────────────────────────────────────

interface RadarCardProps {
  item: RadarItem;
}

export function RadarCard({ item }: RadarCardProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-gray-300 transition-all group">
      <div className="flex gap-4">
        {/* Score column */}
        <div className="flex-shrink-0 flex flex-col items-center justify-start pt-0.5">
          <ScoreBadge score={item.score} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Title */}
          <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug group-hover:text-[#185FA5] transition-colors">
            {item.titulo}
          </p>

          {/* Meta row */}
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {item.organismo_nombre && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Tag size={11} className="text-gray-400 shrink-0" />
                <span className="truncate max-w-[180px]">{item.organismo_nombre}</span>
              </span>
            )}
            {item.region && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <MapPin size={11} className="text-gray-400 shrink-0" />
                {item.region}
              </span>
            )}
            {item.monto_estimado && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <DollarSign size={11} className="text-gray-400 shrink-0" />
                {formatMontoMillones(item.monto_estimado)}
              </span>
            )}
            {item.fecha_cierre && (
              <span
                className="flex items-center gap-1 text-xs text-gray-500"
                title={formatFecha(item.fecha_cierre)}
              >
                <Clock size={11} className="text-gray-400 shrink-0" />
                Cierra {formatFechaRelativa(item.fecha_cierre)}
              </span>
            )}
          </div>

          {/* Razones chips */}
          {item.razones.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.razones.map((razon) => (
                <span
                  key={razon}
                  className="inline-flex items-center gap-1 bg-[#185FA5]/8 text-[#185FA5] border border-[#185FA5]/15 rounded-full px-2 py-0.5 text-[10px] font-medium"
                >
                  {getRazonIcon(razon)}
                  {razon}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* CTA */}
        <div className="flex-shrink-0 flex items-start">
          <Link
            href={`/dashboard/licitaciones/${item.id}`}
            className="inline-flex items-center gap-1 text-xs text-[#185FA5] font-medium hover:underline mt-0.5 whitespace-nowrap"
          >
            Ver detalle
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function RadarCardSkeleton() {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm animate-pulse">
      <div className="flex gap-4">
        <div className="flex-shrink-0 space-y-2 pt-0.5">
          <div className="w-12 h-7 bg-gray-200 rounded" />
          <div className="w-12 h-3 bg-gray-100 rounded" />
          <div className="w-12 h-1 bg-gray-100 rounded-full" />
        </div>
        <div className="flex-1 space-y-2.5">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
          <div className="flex gap-1.5">
            <div className="h-4 w-20 bg-gray-100 rounded-full" />
            <div className="h-4 w-16 bg-gray-100 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
