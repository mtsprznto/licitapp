'use client';

import { useAuthStore } from '@/store/auth.store';
import {
  CheckCircle2, XCircle, AlertCircle, MinusCircle,
  Building2, MapPin, BadgeCheck, ShieldCheck,
  ExternalLink, TrendingUp, Clock, Star, Zap,
  DollarSign, ChevronRight, Chrome,
} from 'lucide-react';
import { PerfilRadarForm } from '@/components/features/PerfilRadarForm';
import { AiConfigForm } from '@/components/features/AiConfigForm';

// ─── tipos ────────────────────────────────────────────────────────────────────
type EstadoHabilidad = 'HÁBIL' | 'INHÁBIL' | 'EN REVISIÓN' | 'SIN INFORMACIÓN';

// ─── sub-componentes ──────────────────────────────────────────────────────────

function HabilidadBadge({ estado }: { estado: EstadoHabilidad }) {
  const map: Record<EstadoHabilidad, { icon: React.ReactNode; cls: string; label: string }> = {
    'HÁBIL':           { icon: <CheckCircle2 size={14} />, cls: 'bg-green-50 text-green-700 border-green-200',  label: 'Hábil para contratar' },
    'INHÁBIL':         { icon: <XCircle      size={14} />, cls: 'bg-red-50   text-red-700   border-red-200',    label: 'Inhábil' },
    'EN REVISIÓN':     { icon: <AlertCircle  size={14} />, cls: 'bg-amber-50 text-amber-700 border-amber-200',  label: 'En revisión' },
    'SIN INFORMACIÓN': { icon: <MinusCircle  size={14} />, cls: 'bg-gray-50  text-gray-500  border-gray-200',   label: 'Sin información' },
  };
  const { icon, cls, label } = map[estado];
  return (
    <span className={`inline-flex items-center gap-1.5 border rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {icon}{label}
    </span>
  );
}

function Paso({ num, titulo, desc, done = false, href }: {
  num: number; titulo: string; desc: string; done?: boolean; href?: string;
}) {
  return (
    <div className={`flex gap-3 p-3.5 rounded-xl border transition-colors
      ${done ? 'bg-green-50/50 border-green-100' : 'bg-gray-50 border-gray-200 hover:border-gray-300'}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5
        ${done ? 'bg-green-100 text-green-700' : 'bg-[#185FA5]/10 text-[#185FA5]'}`}>
        {done ? <CheckCircle2 size={14} /> : num}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${done ? 'text-green-800 line-through decoration-green-400' : 'text-gray-900'}`}>
          {titulo}
        </p>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{desc}</p>
        {href && !done && (
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-1.5 text-xs font-medium text-[#185FA5] hover:underline">
            Ir ahora <ExternalLink size={10} />
          </a>
        )}
      </div>
    </div>
  );
}

function Beneficio({ icon, titulo, desc }: { icon: React.ReactNode; titulo: string; desc: string }) {
  return (
    <div className="flex gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="w-8 h-8 rounded-lg bg-[#185FA5]/8 flex items-center justify-center text-[#185FA5] shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">{titulo}</p>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

// ─── page ─────────────────────────────────────────────────────────────────────

export default function PerfilPage() {
  const { user } = useAuthStore();
  const estadoHabilidad: EstadoHabilidad = 'SIN INFORMACIÓN';
  const tieneContrato = false;

  return (
    <div className="min-h-full">
      {/* ── Page header ───────────────────────────────────────────────── */}
      <div className="mb-8">
        <h1 className="text-2xl font-heading font-bold text-gray-900">Mi perfil</h1>
        <p className="text-sm text-gray-500 mt-1">
          Gestiona tu cuenta, estado de habilidad y configuración del radar
        </p>
      </div>

      {/* ── Layout 2 columnas ─────────────────────────────────────────── */}
      <div className="grid xl:grid-cols-3 gap-6 items-start">

        {/* ── Columna izquierda — identidad + acciones ─────────────────── */}
        <div className="xl:col-span-1 space-y-4">

          {/* Card identidad */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Portada */}
            <div className="h-20 bg-gradient-to-br from-[#185FA5] to-[#1D9E75]" />
            {/* Avatar + info */}
            <div className="px-5 pb-5">
              <div className="flex items-end justify-between -mt-8 mb-4">
                <div className="w-16 h-16 rounded-2xl bg-white border-4 border-white shadow-md
                  flex items-center justify-center text-[#185FA5] font-bold text-2xl font-heading">
                  {user?.name?.[0]?.toUpperCase() ?? 'U'}
                </div>
                <a href="https://www.mercadopublico.cl/Home" target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#185FA5] hover:underline font-medium mb-1">
                  Ver en MP <ExternalLink size={10} />
                </a>
              </div>
              <h2 className="text-base font-heading font-bold text-gray-900 truncate">
                {user?.name ?? '—'}
              </h2>
              <p className="text-xs text-gray-500 truncate mt-0.5">{user?.email ?? '—'}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <HabilidadBadge estado={estadoHabilidad} />
                <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 rounded-full px-2.5 py-0.5 text-xs font-medium">
                  <Building2 size={11} /> Proveedor nacional
                </span>
                <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 rounded-full px-2.5 py-0.5 text-xs font-medium">
                  <MapPin size={11} /> Región de Los Lagos
                </span>
              </div>
            </div>
          </div>

          {/* Tiempos de proceso */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4 flex items-center gap-2">
              <Clock size={13} /> Tiempos del proceso
            </h3>
            <div className="space-y-3">
              {[
                { tiempo: 'Inmediato',    evento: 'Registro en ChileProveedores',          color: 'text-[#1D9E75]', bg: 'bg-green-50' },
                { tiempo: '1 día hábil', evento: 'Activación post-pago de acreditación',   color: 'text-[#185FA5]', bg: 'bg-blue-50' },
                { tiempo: 'Diario',       evento: 'Verificación automática de habilidad',  color: 'text-gray-700',  bg: 'bg-gray-50' },
              ].map(({ tiempo, evento, color, bg }) => (
                <div key={evento} className={`flex items-center gap-3 ${bg} rounded-xl px-3 py-2.5`}>
                  <p className={`text-sm font-bold font-heading ${color} w-20 shrink-0`}>{tiempo}</p>
                  <p className="text-xs text-gray-500 leading-snug">{evento}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Aviso Chrome */}
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-3">
            <Chrome size={16} className="text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-800 space-y-0.5">
              <p className="font-semibold">Usa Google Chrome</p>
              <p className="text-blue-600 leading-relaxed">
                El portal de Mercado Público no es compatible con Firefox ni Safari.
              </p>
            </div>
          </div>
        </div>

        {/* ── Columna derecha — contenido principal ────────────────────── */}
        <div className="xl:col-span-2 space-y-5">

          {/* Banner acreditación pendiente */}
          {!tieneContrato && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                  <AlertCircle size={20} className="text-amber-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-amber-900">
                    Activa tu acreditación para postular
                  </p>
                  <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                    Tu RUT está registrado pero falta el contrato vigente con el Registro de Proveedores.
                    Sin él, tu estado aparece como "Sin información" y no puedes enviar ofertas.
                  </p>
                  <div className="mt-3 bg-white/60 rounded-xl p-3 space-y-1.5 text-xs text-amber-900">
                    <p className="font-semibold mb-1">Pasos en Chrome:</p>
                    {[
                      <>Entra a <a href="https://www.mercadopublico.cl/Home" target="_blank" rel="noopener noreferrer" className="underline font-medium">mercadopublico.cl</a> con Clave Única</>,
                      <><strong>Escritorio → Registro de Proveedores → Pagar acreditación</strong></>,
                      <>Selecciona 12 meses → paga <strong>$20.010 CLP</strong></>,
                      <>Al día hábil siguiente tu estado cambia a <strong className="text-green-700">HÁBIL ✓</strong></>,
                    ].map((step, i) => (
                      <div key={i} className="flex gap-2 items-start">
                        <span className="w-4 h-4 rounded-full bg-amber-200 text-amber-800 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{i+1}</span>
                        <p className="leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Grid: guía + beneficios */}
          <div className="grid sm:grid-cols-2 gap-4">

            {/* Guía paso a paso */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-3">
              <div>
                <h3 className="text-sm font-heading font-bold text-gray-900">
                  Cómo quedar listo para postular
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Sigue estos pasos en orden</p>
              </div>
              <div className="space-y-2">
                <Paso num={1} titulo="Registrarte en ChileProveedores"
                  desc="Cuenta como proveedor con tu RUT, persona natural o empresa." done={true} />
                <Paso num={2} titulo="Pagar la acreditación — $20.010 CLP/año"
                  desc="En Chrome: mercadopublico.cl → Escritorio → Registro de Proveedores → Pagar acreditación → 12 meses."
                  href="https://www.mercadopublico.cl/Home" />
                <Paso num={3} titulo="Esperar validación (1 día hábil)"
                  desc="ChileCompra consulta SII y Dirección del Trabajo automáticamente." />
                <Paso num={4} titulo="Postular a licitaciones"
                  desc="Con estado HÁBIL puedes enviar ofertas a cualquier licitación vigente."
                  href="/dashboard/licitaciones" />
              </div>
            </div>

            {/* Beneficios + ROI */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-1">
              <div className="mb-3">
                <h3 className="text-sm font-heading font-bold text-gray-900">
                  ¿Por qué vale la pena?
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">$20.010 CLP al año (~$22 USD)</p>
              </div>
              <Beneficio icon={<ShieldCheck size={15} />} titulo="Quedar HÁBIL para el Estado"
                desc="Acceso a 850+ organismos públicos y miles de licitaciones anuales." />
              <Beneficio icon={<BadgeCheck size={15} />} titulo="Registro del MOP incluido"
                desc="Normalmente se paga aparte. Habilita contratos con Obras Públicas." />
              <Beneficio icon={<Zap size={15} />} titulo="Validación diaria automática"
                desc="ChileCompra verifica tu estado cada día con SII y Dirección del Trabajo." />
              <Beneficio icon={<Star size={15} />} titulo="Ficha pública con historial"
                desc="Los organismos compradores pueden encontrarte y evaluar tu reputación." />
              <Beneficio icon={<DollarSign size={15} />} titulo="ROI desde la primera licitación"
                desc="Una Compra Ágil mínima ($500.000 CLP) recupera la inversión 25 veces." />

              {/* ROI mini */}
              <div className="mt-3 bg-[#185FA5]/5 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <TrendingUp size={13} className="text-[#185FA5]" />
                  <span className="text-xs font-semibold text-[#185FA5]">Calculadora ROI</span>
                </div>
                <div className="space-y-1 text-xs text-gray-600">
                  {[
                    ['Acreditación anual', '$20.010'],
                    ['Compra Ágil mínima', '$500.000'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span>{k}</span><span className="font-medium text-gray-800">{v}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-gray-200/80 pt-1.5 mt-1">
                    <span className="font-semibold text-[#1D9E75]">ROI si ganas 1 Compra Ágil</span>
                    <span className="font-bold text-[#1D9E75]">+2.398%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Configurar radar */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-sm font-heading font-bold text-gray-900">
                Configurar mi radar de licitaciones
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Define tus preferencias para recibir las oportunidades más relevantes
              </p>
            </div>
            <div className="p-5">
              <PerfilRadarForm />
            </div>
          </div>

          {/* Configuración de IA */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-sm font-heading font-bold text-gray-900">
                Proveedor de IA para análisis
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Analiza bases de licitaciones automáticamente con inteligencia artificial
              </p>
            </div>
            <div className="p-5">
              <AiConfigForm />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
