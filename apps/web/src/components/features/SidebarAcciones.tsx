'use client';

import { useState, useCallback } from 'react';
import { ExternalLink, ClipboardList, Brain, Copy, Check, LogIn, Info } from 'lucide-react';
import { DetalleTabs } from '@/components/features/DetalleTabs';
import { formatMonto } from '@/lib/format';
import type { Licitacion } from '@/hooks/useLicitaciones';

// MP usa Keycloak propio (heimdall.mercadopublico.cl) con redirect_uri hardcodeado a /Home.
// No podemos controlar el ReturnUrl post-login — siempre termina en /Home.
// Estrategia: abrir login de MP + ficha en pestañas separadas, con instrucción clara al usuario.
const MP_LOGIN_URL = 'https://www.mercadopublico.cl/Home'; // redirige a Keycloak/ClaveÚnica
// Clave en localStorage para recordar la ficha destino post-login de MP
const MP_PENDING_KEY = 'mp_pending_url';

const TIPO_MAP: Record<string, string> = {
  L1: 'Licitación Pública < 100 UTM',
  LE: 'Licitación Pública 100–1.000 UTM',
  LP: 'Licitación Pública > 1.000 UTM',
  LS: 'Licitación Pública Servicios Especializados',
  CM: 'Convenio Marco',
  AG: 'Compra Ágil',
  R1: 'Orden de Compra < 3 UTM',
};

function MetaRow({ label, value, mono = false }: { label: string; value: string | null; mono?: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!value || !mono) return;
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="space-y-0.5">
      <span className="block text-[11px] text-gray-400 uppercase tracking-wide font-medium">{label}</span>
      {value ? (
        mono ? (
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 hover:text-[#185FA5] transition-colors group"
            title="Copiar ID"
          >
            <code className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded text-gray-800">{value}</code>
            <span className="text-gray-300 group-hover:text-[#185FA5] transition-colors">
              {copied ? <Check size={12} className="text-[#1D9E75]" /> : <Copy size={12} />}
            </span>
          </button>
        ) : value === 'No informado por el organismo' ? (
          <span className="block text-xs text-gray-400 italic">{value}</span>
        ) : (
          <span className="block text-sm font-medium text-gray-900">{value}</span>
        )
      ) : (
        <span className="block text-sm text-gray-400">—</span>
      )}
    </div>
  );
}

interface Props {
  licitacion: Licitacion;
  // Modos de renderizado para evitar el Fragment con grid placement:
  desktopOnly?: boolean;    // solo el aside (desktop col 2)
  mobileOnly?: boolean;     // solo el aside (mobile, antes de descripción)
  tabsOnly?: boolean;       // solo los tabs (desktop, debajo de descripción)
  tabsOnlyMobile?: boolean; // solo los tabs (mobile, al final)
}

export function SidebarAcciones({ licitacion: lic, desktopOnly, mobileOnly, tabsOnly, tabsOnlyMobile }: Props) {
  const [activeTab, setActiveTab] = useState<'Análisis IA' | 'Participar'>('Análisis IA');

  const tipoProceso = lic.tipo_proceso ? (TIPO_MAP[lic.tipo_proceso] ?? lic.tipo_proceso) : null;
  const monto = formatMonto(lic.monto_estimado);
  const montoDisplay = monto === 'Por definir' ? 'No informado por el organismo' : monto;

  // Estado del botón postular
  const [postulando, setPostulando] = useState(false);

  // Calcular si la licitación está abierta en tiempo real
  const abierta =
    lic.estado === 'vigente' &&
    lic.fecha_cierre !== null &&
    new Date(lic.fecha_cierre) > new Date();

  /**
   * Flujo de postulación con doble pestaña coordenada:
   *
   * El portal de Mercado Público ignora el ReturnUrl post-login (siempre
   * redirige a /Home). Para compensar, abrimos DOS pestañas simultáneas:
   *   1. Login de MP (para que el usuario se autentique)
   *   2. La ficha de la licitación (que cargará una vez tenga sesión activa)
   *
   * Además guardamos la URL en localStorage para mostrar un banner de
   * recordatorio en el dashboard si el usuario vuelve sin haber postulado.
   */
  const handlePostular = useCallback(() => {
    if (!lic.bases_url) return;

    // Guardar URL destino — útil para recordatorio post-login
    localStorage.setItem(MP_PENDING_KEY, lic.bases_url);
    localStorage.setItem('mp_pending_titulo', lic.titulo);

    // Pestaña 1: Login de MP — redirige a Keycloak → Clave Única → vuelve a /Home
    // El redirect_uri de MP está hardcodeado a /Home (no controlable desde fuera)
    window.open(MP_LOGIN_URL, '_blank', 'noopener');

    // Pestaña 2: La ficha directa (cargará correctamente si ya tiene sesión,
    // o tras refrescar la pestaña después de autenticarse en la pestaña 1)
    setTimeout(() => {
      window.open(lic.bases_url!, '_blank', 'noopener');
    }, 800);

    // Feedback visual breve
    setPostulando(true);
    setTimeout(() => setPostulando(false), 3000);
  }, [lic.bases_url, lic.titulo]);

  // Modo solo tabs
  if (tabsOnly || tabsOnlyMobile) {
    return <DetalleTabs licitacion={lic} defaultTab={activeTab} />;
  }

  return (
    <aside className="space-y-4">

        {/* Postular — acción principal */}
        <div className={[
          'bg-white rounded-xl border shadow-sm p-4 sm:p-5 space-y-3',
          abierta ? 'border-[#185FA5]/20' : 'border-gray-200',
        ].join(' ')}>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Postular</h2>

          {abierta ? (
            <>
              <button
                onClick={handlePostular}
                disabled={postulando}
                className="flex items-center justify-center gap-2 w-full bg-[#185FA5] hover:bg-[#145090] disabled:opacity-70 active:scale-[0.98] text-white rounded-lg px-4 py-3 text-sm font-semibold transition-all shadow-sm shadow-[#185FA5]/20"
              >
                {postulando ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Abriendo Mercado Público…
                  </>
                ) : (
                  <>
                    <LogIn size={15} />
                    Postular en Mercado Público
                  </>
                )}
              </button>

              {postulando && (
                <div className="bg-green-50 border border-green-100 rounded-lg px-3 py-2.5 text-xs text-green-800 space-y-1.5">
                  <p className="font-semibold">Se abrieron 2 pestañas:</p>
                  <p><span className="font-medium">Pestaña 1 — Login MP:</span> Inicia sesión con Clave Única. Al terminar llegarás a /Home (normal).</p>
                  <p><span className="font-medium">Pestaña 2 — Esta licitación:</span> Una vez autenticado, ve a esa pestaña y presiona <kbd className="bg-green-100 border border-green-200 rounded px-1">F5</kbd> para cargarla.</p>
                </div>
              )}

              {/* Requisitos — colapsable en mobile con details/summary nativo */}
              <details className="group">
                <summary className="flex items-center gap-2 bg-blue-50 rounded-lg px-3 py-2.5 text-xs text-blue-700 cursor-pointer list-none select-none">
                  <Info size={13} className="shrink-0" />
                  <span className="font-semibold">Requisitos para postular</span>
                  <span className="ml-auto text-blue-400 group-open:rotate-180 transition-transform">▾</span>
                </summary>
                <div className="mt-1.5 bg-blue-50/60 rounded-lg px-3 py-2.5 text-xs text-blue-700 space-y-1.5">
                  <span className="block">
                    1.{' '}
                    <a
                      href="https://www.chilecompra.cl/registro-de-proveedores/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-blue-900 font-medium"
                    >
                      Inscribirse en ChileProveedores
                    </a>{' '}
                    — persona natural o empresa
                  </span>
                  <span className="block">
                    2. Autenticarse con <strong>Clave Única</strong> en el portal
                  </span>
                  <span className="block">
                    3. Completar el formulario de oferta y adjuntar documentos
                  </span>
                  <span className="block mt-1 pt-1 border-t border-blue-100 text-blue-500 font-medium flex items-center gap-1">
                    <svg viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3 shrink-0">
                      <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                    </svg>
                    Usar Google Chrome — Firefox no es compatible con el portal oficial.
                  </span>
                </div>
              </details>
            </>
          ) : (
            <div className="space-y-2">
              <span className="flex items-center justify-center gap-2 w-full bg-gray-100 text-gray-400 rounded-lg px-4 py-3 text-sm font-medium cursor-not-allowed select-none">
                <LogIn size={15} />
                Plazo de postulación cerrado
              </span>
              <p className="text-xs text-gray-400 text-center leading-relaxed">
                {lic.estado === 'adjudicada'
                  ? 'Esta licitación ya fue adjudicada.'
                  : lic.fecha_cierre
                  ? `El plazo cerró el ${new Date(lic.fecha_cierre).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })}.`
                  : 'El plazo de postulación ha expirado.'}
              </p>
            </div>
          )}

          {/* Acciones secundarias — full-width en mobile, link en desktop */}
          <div className="border-t border-gray-100 pt-3 flex flex-col gap-2">
            {lic.bases_url && (
              <a
                href={lic.bases_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center sm:justify-start gap-2 text-xs text-gray-500 hover:text-[#185FA5] transition-colors sm:py-0 py-2.5 sm:bg-transparent bg-gray-50 sm:rounded-none rounded-lg sm:border-none border border-gray-200"
              >
                <ExternalLink size={12} />
                Ver bases y documentos del proceso
              </a>
            )}
            <button
              onClick={() => setActiveTab('Participar')}
              className="flex items-center justify-center sm:justify-start gap-2 text-xs text-gray-500 hover:text-[#1D9E75] transition-colors sm:py-0 py-2.5 sm:bg-transparent bg-gray-50 sm:rounded-none rounded-lg sm:border-none border border-gray-200"
            >
              <ClipboardList size={12} />
              Registrar seguimiento en Licitapp
            </button>
            <button
              onClick={() => setActiveTab('Análisis IA')}
              className="flex items-center justify-center sm:justify-start gap-2 text-xs text-gray-500 hover:text-[#185FA5] transition-colors sm:py-0 py-2.5 sm:bg-transparent bg-gray-50 sm:rounded-none rounded-lg sm:border-none border border-gray-200"
            >
              <Brain size={12} />
              Analizar bases con IA
            </button>
          </div>
        </div>

        {/* Detalles — grid 2 cols en mobile, lista en desktop */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">Detalles</h2>
          {/* Mobile: 2 columnas para aprovechar ancho | Desktop: lista vertical */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 lg:gap-0 lg:space-y-3">
            <MetaRow label="Organismo" value={lic.organismo_nombre} />
            <MetaRow label="Tipo de proceso" value={tipoProceso} />
            <MetaRow label="Región" value={lic.region} />
            <MetaRow label="Categoría" value={lic.categoria} />
            <MetaRow label="Monto estimado" value={montoDisplay} />
            <MetaRow label="ID Mercado Público" value={lic.mercadopublico_id} mono />
          </div>
        </div>
      </aside>
  );
}
