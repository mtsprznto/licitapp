import Link from 'next/link';
import { ArrowLeft, ChevronRight, Clock, Building2 } from 'lucide-react';
import { formatFecha, formatFechaRelativa, estadoBadgeClass, estadoLabel } from '@/lib/format';
import type { Licitacion } from '@/hooks/useLicitaciones';
import { SidebarAcciones } from '@/components/features/SidebarAcciones';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/v1';

async function fetchLicitacion(id: string): Promise<Licitacion | null> {
  try {
    const res = await fetch(`${API}/licitaciones/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function DetalleLicitacionPage({ params }: PageProps) {
  const { id } = await params;
  const lic = await fetchLicitacion(id);

  if (!lic) {
    return (
      <div className="space-y-6">
        <Breadcrumb id={id} />
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-16 text-center max-w-lg">
          <p className="text-base font-semibold text-gray-900 mb-2">Licitación no encontrada</p>
          <p className="text-sm text-gray-400 mb-6">
            No existe una licitación con el ID{' '}
            <code className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">{id}</code>.
          </p>
          <Link href="/dashboard/licitaciones"
            className="inline-flex items-center gap-2 text-sm bg-[#185FA5] hover:bg-[#145090] text-white rounded-lg px-5 py-2.5 font-medium transition-colors">
            <ArrowLeft size={14} /> Volver a licitaciones
          </Link>
        </div>
      </div>
    );
  }

  const fechas = [
    { label: 'Publicación',         value: lic.fecha_publicacion },
    { label: 'Cierre de ofertas',   value: lic.fecha_cierre },
    { label: 'Última sincronización', value: lic.synced_at },
  ];

  return (
    <div className="w-full space-y-4">
      <Breadcrumb id={lic.mercadopublico_id} />

      {/*
        Layout desktop: 2 columnas fijas [1fr 360px]
        - Col 1: contenido apilado (hero, fechas, desc, tabs)
        - Col 2: sidebar sticky

        Mobile: 1 columna, orden definido por el DOM:
          hero → fechas → sidebar → desc → tabs
        El sidebar va antes de la descripción en mobile para que
        el botón "Postular" sea visible sin hacer scroll.
      */}
      <div className="flex flex-col lg:flex-row lg:items-start gap-5">

        {/* ── Columna principal ── */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* Hero */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
              <h1 className="font-heading text-xl md:text-2xl font-bold text-gray-900 leading-snug tracking-tight flex-1 min-w-0">
                {lic.titulo}
              </h1>
              <span className={[
                'inline-flex items-center self-start text-xs font-medium px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap',
                estadoBadgeClass(lic.estado),
              ].join(' ')}>
                {estadoLabel(lic.estado)}
              </span>
            </div>

            {lic.organismo_nombre && (
              <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mt-3">
                <Building2 size={14} className="text-gray-400 shrink-0" />
                {lic.organismo_nombre}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
              <code className="font-mono bg-gray-50 px-1.5 py-0.5 rounded text-gray-500">
                {lic.mercadopublico_id}
              </code>
              {lic.fecha_cierre && (
                <>
                  <span className="text-gray-200 hidden sm:inline">·</span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} className="shrink-0" />
                    Cierre{' '}
                    <span className="font-medium text-gray-600">
                      {formatFechaRelativa(lic.fecha_cierre)}
                    </span>
                    {' '}— {formatFecha(lic.fecha_cierre)}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Fechas clave */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5 mb-4">
              <Clock size={13} className="text-gray-400" /> Fechas clave
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {fechas.map(({ label, value }) => (
                <div key={label} className="space-y-1">
                  <span className="block text-[11px] font-medium text-gray-400 uppercase tracking-wide">
                    {label}
                  </span>
                  {value
                    ? <span className="block text-sm font-semibold text-gray-900">{formatFecha(value)}</span>
                    : <span className="block text-sm text-gray-300">—</span>
                  }
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar — SOLO visible en mobile (en desktop está en col 2) */}
          <div className="lg:hidden">
            <SidebarAcciones licitacion={lic} mobileOnly />
          </div>

          {/* Descripción */}
          {lic.descripcion && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Descripción
              </h2>
              <p className="font-body text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                {lic.descripcion}
              </p>
            </div>
          )}

          {/* Tabs Análisis IA + Participar */}
          <div className="hidden lg:block">
            <SidebarAcciones licitacion={lic} tabsOnly />
          </div>
          <div className="lg:hidden">
            <SidebarAcciones licitacion={lic} tabsOnlyMobile />
          </div>

        </div>

        {/* ── Sidebar desktop ── */}
        <div className="hidden lg:block w-[360px] shrink-0">
          <div className="sticky top-4">
            <SidebarAcciones licitacion={lic} desktopOnly />
          </div>
        </div>

      </div>
    </div>
  );
}

function Breadcrumb({ id }: { id: string }) {
  return (
    <nav className="flex items-center gap-1.5" aria-label="Breadcrumb">
      <Link href="/dashboard/licitaciones"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors">
        <ArrowLeft size={14} />
        <span className="hidden sm:inline">Licitaciones</span>
        <span className="sm:hidden">Atrás</span>
      </Link>
      <ChevronRight size={13} className="text-gray-300" />
      <span className="text-sm text-gray-400 font-mono truncate max-w-[150px] sm:max-w-[300px]" title={id}>
        {id}
      </span>
    </nav>
  );
}
