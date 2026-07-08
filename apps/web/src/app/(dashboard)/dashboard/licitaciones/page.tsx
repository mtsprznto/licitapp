'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Search, Clock, Building2, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLicitaciones } from '@/hooks/useLicitaciones';
import { formatMontoMillones, formatFechaRelativa, estadoBadgeClass, estadoLabel, formatFecha } from '@/lib/format';

const REGIONES = [
  '', 'Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo',
  'Valparaíso', 'Metropolitana', "O'Higgins", 'Maule', 'Ñuble', 'Biobío',
  'La Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes',
];

const ESTADOS = ['', 'vigente', 'cerrada', 'adjudicada'];

const ESTADO_LABELS: Record<string, string> = {
  '': 'Todos los estados',
  vigente: 'Vigente',
  cerrada: 'Cerrada',
  adjudicada: 'Adjudicada',
};

const REGION_LABELS: Record<string, string> = { '': 'Todas las regiones' };

export default function LicitacionesPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [region, setRegion] = useState('');
  const [estado, setEstado] = useState('');
  const [montoMin, setMontoMin] = useState('');
  const [montoMax, setMontoMax] = useState('');
  const [page, setPage] = useState(1);

  // Debounce search 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset page on filter change
  const handleRegion = useCallback((v: string) => { setRegion(v); setPage(1); }, []);
  const handleEstado = useCallback((v: string) => { setEstado(v); setPage(1); }, []);
  const handleMontoMin = useCallback((v: string) => { setMontoMin(v); setPage(1); }, []);
  const handleMontoMax = useCallback((v: string) => { setMontoMax(v); setPage(1); }, []);

  const { data, isLoading, isError } = useLicitaciones({
    page,
    limit: 12,
    search: debouncedSearch || undefined,
    region: region || undefined,
    estado: estado || undefined,
    monto_min: montoMin ? Number(montoMin) : undefined,
    monto_max: montoMax ? Number(montoMax) : undefined,
  });

  const licitaciones = data?.data ?? [];
  const pagination = data?.pagination;
  const total = pagination?.total ?? 0;
  const pages = pagination?.pages ?? 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Licitaciones</h1>
        <p className="text-sm text-gray-500 mt-1">Explora y filtra licitaciones activas en Mercado Público</p>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por título, organismo o palabra clave..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5] transition-colors"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {/* Estado */}
          <div className="relative">
            <select
              value={estado}
              onChange={(e) => handleEstado(e.target.value)}
              className="appearance-none text-sm border border-gray-200 rounded-lg px-3 py-2 pr-8 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5] cursor-pointer"
            >
              {ESTADOS.map((s) => (
                <option key={s} value={s}>{ESTADO_LABELS[s]}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>

          {/* Región */}
          <div className="relative">
            <select
              value={region}
              onChange={(e) => handleRegion(e.target.value)}
              className="appearance-none text-sm border border-gray-200 rounded-lg px-3 py-2 pr-8 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5] cursor-pointer"
            >
              {REGIONES.map((r) => (
                <option key={r} value={r}>{REGION_LABELS[r] ?? r}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>

          <input
            type="number"
            placeholder="Monto mín. CLP"
            value={montoMin}
            onChange={(e) => handleMontoMin(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 w-36 bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5]"
          />
          <input
            type="number"
            placeholder="Monto máx. CLP"
            value={montoMax}
            onChange={(e) => handleMontoMax(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 w-36 bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5]"
          />
        </div>
      </div>

      {/* Estado de carga / error / conteo */}
      <div className="flex items-center justify-between min-h-[20px]">
        {isLoading ? (
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span className="w-3.5 h-3.5 border-2 border-gray-200 border-t-[#185FA5] rounded-full animate-spin" />
            Cargando licitaciones...
          </div>
        ) : isError ? (
          <p className="text-xs text-red-500">Error al cargar licitaciones. Verificar conexión con la API.</p>
        ) : (
          <p className="text-xs text-gray-400">
            {total.toLocaleString('es-CL')} resultado{total !== 1 ? 's' : ''} encontrado{total !== 1 ? 's' : ''}
          </p>
        )}

        {pages > 1 && (
          <p className="text-xs text-gray-400">
            Página {page} de {pages}
          </p>
        )}
      </div>

      {/* Grid de tarjetas */}
      {!isLoading && !isError && licitaciones.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-16 text-center">
          <p className="text-sm font-medium text-gray-900 mb-1">No se encontraron licitaciones</p>
          <p className="text-xs text-gray-400">Intenta ajustar los filtros o el término de búsqueda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-3 animate-pulse">
                  <div className="flex gap-2">
                    <div className="h-5 w-16 bg-gray-100 rounded-full" />
                    <div className="h-5 w-24 bg-gray-100 rounded-full ml-auto" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-100 rounded w-full" />
                    <div className="h-4 bg-gray-100 rounded w-3/4" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                    <div className="h-3 bg-gray-100 rounded w-2/5" />
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                    <div className="h-5 w-24 bg-gray-100 rounded" />
                    <div className="h-8 w-20 bg-gray-100 rounded-lg" />
                  </div>
                </div>
              ))
            : licitaciones.map((lic) => (
                <div
                  key={lic.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col gap-4 hover:border-gray-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={[
                      'inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0',
                      estadoBadgeClass(lic.estado),
                    ].join(' ')}>
                      {estadoLabel(lic.estado)}
                    </span>
                    <span className="text-xs text-gray-400 shrink-0 truncate max-w-[120px]" title={lic.mercadopublico_id}>
                      {lic.mercadopublico_id}
                    </span>
                  </div>

                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2">
                      {lic.titulo}
                    </h3>
                  </div>

                  <div className="space-y-1.5">
                    {lic.organismo_nombre && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Building2 size={12} className="shrink-0 text-gray-400" />
                        <span className="truncate">{lic.organismo_nombre}</span>
                      </div>
                    )}
                    {lic.fecha_cierre && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Clock size={12} className="shrink-0 text-gray-400" />
                        <span title={formatFecha(lic.fecha_cierre)}>
                          Cierre {formatFechaRelativa(lic.fecha_cierre)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <span className="text-sm font-bold text-gray-900 tabular-nums">
                      {formatMontoMillones(lic.monto_estimado)}
                    </span>
                    <Link
                      href={`/dashboard/licitaciones/${lic.id}`}
                      className="text-xs bg-[#185FA5] hover:bg-[#145090] text-white rounded-lg px-4 py-2 font-medium transition-colors active:scale-[0.98]"
                    >
                      Ver detalle
                    </Link>
                  </div>
                </div>
              ))}
        </div>
      )}

      {/* Paginación */}
      {pages > 1 && !isLoading && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="inline-flex items-center gap-1.5 text-sm border border-gray-200 rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={14} />
            Anterior
          </button>
          <span className="text-sm text-gray-500 tabular-nums px-2">
            {page} / {pages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
            disabled={page === pages}
            className="inline-flex items-center gap-1.5 text-sm border border-gray-200 rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Siguiente
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
