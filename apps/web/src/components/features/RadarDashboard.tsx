'use client';

import Link from 'next/link';
import { RefreshCw, ArrowRight, Target, AlertTriangle, Calendar, MapPin, Zap } from 'lucide-react';
import { useRadar, usePerfil } from '@/hooks/useRadar';
import { RadarCard, RadarCardSkeleton } from '@/components/features/RadarCard';
import type { RadarItem } from '@/services/proveedor.service';
import { formatFechaRelativa } from '@/lib/format';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function perfilEstaVacio(rubros: string[], regiones: string[], palabrasClave: string[]): boolean {
  return rubros.length === 0 && regiones.length === 0 && palabrasClave.length === 0;
}

function cierraEstaSemana(item: RadarItem): boolean {
  if (!item.fecha_cierre) return false;
  try {
    const fecha = new Date(item.fecha_cierre);
    const ahora = new Date();
    const inicioSemana = new Date(ahora);
    inicioSemana.setDate(ahora.getDate() - ((ahora.getDay() + 6) % 7)); // lunes
    inicioSemana.setHours(0, 0, 0, 0);
    const finSemana = new Date(inicioSemana);
    finSemana.setDate(inicioSemana.getDate() + 7);
    return fecha >= inicioSemana && fecha < finSemana;
  } catch {
    return false;
  }
}

// ─── KPI card ─────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accent: string;
}

function KpiCard({ label, value, icon, accent }: KpiCardProps) {
  return (
    <div className={`bg-white rounded-xl border border-gray-200 p-5 shadow-sm`}>
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs text-gray-500 leading-tight">{label}</p>
        <div className={`p-1.5 rounded-lg ${accent}`}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
    </div>
  );
}

// ─── Refresh indicator ────────────────────────────────────────────────────────

interface RefreshIndicatorProps {
  dataUpdatedAt: number;
  isFetching: boolean;
  onRefetch: () => void;
}

function RefreshIndicator({ dataUpdatedAt, isFetching, onRefetch }: RefreshIndicatorProps) {
  const updatedStr = dataUpdatedAt
    ? formatFechaRelativa(new Date(dataUpdatedAt).toISOString())
    : null;

  return (
    <div className="flex items-center gap-3">
      {updatedStr && !isFetching && (
        <span className="flex items-center gap-1.5 text-xs text-gray-400">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1D9E75] opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1D9E75]" />
          </span>
          Actualizado {updatedStr}
        </span>
      )}
      <button
        onClick={onRefetch}
        disabled={isFetching}
        className="inline-flex items-center gap-1.5 text-xs border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg px-3 py-1.5 font-medium transition-colors"
      >
        <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} />
        {isFetching ? 'Actualizando...' : 'Actualizar'}
      </button>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <Target size={24} className="text-gray-400" />
      </div>
      <p className="text-sm font-semibold text-gray-700 mb-1">No hay licitaciones en el radar</p>
      <p className="text-xs text-gray-400 max-w-[280px] leading-relaxed">
        Configura tu perfil con rubros y regiones de interés para ver licitaciones compatibles.
      </p>
      <Link
        href="/dashboard/perfil"
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#185FA5] hover:underline"
      >
        Configurar perfil <ArrowRight size={12} />
      </Link>
    </div>
  );
}

// ─── Error state ──────────────────────────────────────────────────────────────

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-xl bg-red-50 border border-red-200 px-5 py-4 flex gap-3">
      <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm font-medium text-red-800">No se pudo cargar el radar</p>
        <p className="text-xs text-red-600 mt-0.5">Verificar que el backend está activo.</p>
      </div>
      <button
        onClick={onRetry}
        className="text-xs text-red-700 font-medium hover:underline self-start mt-0.5"
      >
        Reintentar
      </button>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function RadarDashboard() {
  const {
    data: radarItems,
    isLoading,
    isError,
    isFetching,
    dataUpdatedAt,
    refetch,
  } = useRadar(20);

  const { data: perfil } = usePerfil();

  const items = radarItems ?? [];
  const sinPerfil = !perfil || perfilEstaVacio(perfil.rubros, perfil.regiones, perfil.palabrasClave);

  // KPIs derivados
  const altaCompatibilidad = items.filter((i) => i.score >= 70).length;
  const cierranSemana = items.filter(cierraEstaSemana).length;
  const regiones = new Set(items.map((i) => i.region).filter(Boolean));
  const misRegiones = perfil?.regiones.length
    ? items.filter((i) => i.region && perfil.regiones.includes(i.region)).length
    : regiones.size;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Mi Radar</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Licitaciones recomendadas para tu perfil
            {items.length > 0 && (
              <span className="ml-2 inline-flex items-center bg-gray-100 text-gray-600 text-xs font-medium px-2 py-0.5 rounded-full">
                {items.length} licitaciones
              </span>
            )}
          </p>
        </div>
        <RefreshIndicator
          dataUpdatedAt={dataUpdatedAt}
          isFetching={isFetching}
          onRefetch={() => refetch()}
        />
      </div>

      {/* Banner perfil vacío */}
      {sinPerfil && !isLoading && (
        <div className="bg-[#185FA5]/5 border border-[#185FA5]/20 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Zap size={18} className="text-[#185FA5] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#185FA5]">Configura tu perfil para mejores resultados</p>
              <p className="text-xs text-[#185FA5]/70 mt-0.5">
                Agrega rubros, regiones y palabras clave para ver licitaciones compatibles rankeadas.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/perfil"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#185FA5] hover:bg-[#185FA5]/90 rounded-lg px-3 py-1.5 whitespace-nowrap transition-colors"
          >
            Configurar ahora
            <ArrowRight size={12} />
          </Link>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard
          label="Vigentes en radar"
          value={isLoading ? '—' : items.length}
          icon={<Target size={15} className="text-[#185FA5]" />}
          accent="bg-[#185FA5]/10"
        />
        <KpiCard
          label="Alta compatibilidad"
          value={isLoading ? '—' : altaCompatibilidad}
          icon={<Zap size={15} className="text-[#1D9E75]" />}
          accent="bg-[#1D9E75]/10"
        />
        <KpiCard
          label="Cierran esta semana"
          value={isLoading ? '—' : cierranSemana}
          icon={<Calendar size={15} className="text-amber-600" />}
          accent="bg-amber-100"
        />
        <KpiCard
          label={perfil?.regiones.length ? 'En tus regiones' : 'Regiones distintas'}
          value={isLoading ? '—' : misRegiones}
          icon={<MapPin size={15} className="text-purple-600" />}
          accent="bg-purple-100"
        />
      </div>

      {/* Contenido principal */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              {sinPerfil ? 'Licitaciones recientes' : 'Rankeadas por compatibilidad'}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {sinPerfil
                ? 'Sin perfil configurado — mostrando las más recientes'
                : 'Ordenadas por puntaje de coincidencia con tu perfil'}
            </p>
          </div>
          <Link
            href="/dashboard/licitaciones"
            className="inline-flex items-center gap-1.5 text-xs text-[#185FA5] hover:underline font-medium"
          >
            Ver todas
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="p-4 space-y-3">
          {isError && <ErrorState onRetry={() => refetch()} />}

          {isLoading && (
            <>
              {Array.from({ length: 5 }).map((_, i) => (
                <RadarCardSkeleton key={i} />
              ))}
            </>
          )}

          {!isLoading && !isError && items.length === 0 && <EmptyState />}

          {!isLoading && !isError && items.map((item) => (
            <RadarCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
