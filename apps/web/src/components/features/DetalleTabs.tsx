'use client';

import { useState, useEffect } from 'react';
import {
  Brain, CheckSquare, AlertTriangle, ExternalLink,
  CheckCircle2, Circle, FileText, DollarSign,
  ClipboardList, LogIn, ChevronRight, Info,
  Clipboard, Building2, Clock,
} from 'lucide-react';
import type { Licitacion } from '@/hooks/useLicitaciones';
import { formatMonto, formatFechaRelativa } from '@/lib/format';
import { apiClient } from '@/lib/api-client';

const TABS = ['Copiloto', 'Análisis IA'] as const;
type Tab = (typeof TABS)[number];

interface Props {
  licitacion: Licitacion;
  defaultTab?: Tab | 'Análisis IA' | 'Participar';
}

// ─── Checklist automático basado en la licitación ─────────────────────────────

interface CheckItem {
  id: string;
  label: string;
  desc: string;
  required: boolean;
}

function buildChecklist(lic: Licitacion): CheckItem[] {
  const items: CheckItem[] = [
    {
      id: 'chileproveedor',
      label: 'Inscrito en ChileProveedores',
      desc: 'Registro gratuito en chilecompra.cl con tu RUT.',
      required: true,
    },
    {
      id: 'habilitacion',
      label: 'Estado HÁBIL vigente',
      desc: 'Paga la acreditación anual ($20.010 CLP) en Mercado Público.',
      required: true,
    },
    {
      id: 'chrome',
      label: 'Usar Google Chrome',
      desc: 'El portal de MP no es compatible con Firefox ni Safari.',
      required: true,
    },
  ];

  // Si es licitación formal (LP/LE) agregar docs típicos
  if (lic.tipo_proceso && ['LP', 'LE', 'LS'].includes(lic.tipo_proceso)) {
    items.push({
      id: 'bases',
      label: 'Leer las bases de licitación completas',
      desc: 'Descarga y lee el documento de bases antes de postular.',
      required: true,
    });
    items.push({
      id: 'declaracion',
      label: 'Declaración jurada de no inhabilidades',
      desc: 'Documento estándar requerido en casi todas las licitaciones públicas.',
      required: true,
    });
    items.push({
      id: 'propuesta_tecnica',
      label: 'Propuesta técnica preparada',
      desc: 'Documento que describe cómo cumplirás los requisitos del contrato.',
      required: true,
    });
    items.push({
      id: 'propuesta_economica',
      label: 'Propuesta económica con precio',
      desc: 'Monto ofertado. ' + (lic.monto_estimado
        ? `Presupuesto referencial: ${formatMonto(lic.monto_estimado)}.`
        : 'El monto estimado no fue publicado por el organismo.'),
      required: true,
    });
  }

  // Si es Compra Ágil o L1
  if (lic.tipo_proceso && ['L1', 'AG', 'R1'].includes(lic.tipo_proceso)) {
    items.push({
      id: 'cotizacion',
      label: 'Cotización lista para enviar',
      desc: 'Ingresa tu precio y descripción de la oferta directamente en el portal.',
      required: true,
    });
  }

  return items;
}

// ─── Tab Copiloto ─────────────────────────────────────────────────────────────

function TabCopiloto({ lic }: { lic: Licitacion }) {
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [notas, setNotas] = useState('');
  const [guardado, setGuardado] = useState(false);
  const [postulando, setPostulando] = useState(false);

  const checklist = buildChecklist(lic);
  const completados = checklist.filter((c) => checks[c.id]).length;
  const porcentaje = Math.round((completados / checklist.length) * 100);
  const listo = completados === checklist.length;

  const abierta =
    lic.estado === 'vigente' &&
    lic.fecha_cierre !== null &&
    new Date(lic.fecha_cierre) > new Date();

  const handlePostular = () => {
    if (!lic.bases_url) return;
    localStorage.setItem('mp_pending_url', lic.bases_url);
    localStorage.setItem('mp_pending_titulo', lic.titulo);
    window.open('https://www.mercadopublico.cl/Home', '_blank', 'noopener');
    setTimeout(() => window.open(lic.bases_url!, '_blank', 'noopener'), 800);
    setPostulando(true);
    setTimeout(() => setPostulando(false), 4000);
  };

  return (
    <div className="space-y-4">

      {/* Estado general de preparación */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-900">Preparación para postular</h3>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
            listo ? 'bg-green-100 text-green-700' :
            porcentaje >= 50 ? 'bg-amber-100 text-amber-700' :
            'bg-gray-100 text-gray-500'
          }`}>
            {completados}/{checklist.length} completados
          </span>
        </div>

        {/* Barra de progreso */}
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-4">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              listo ? 'bg-[#1D9E75]' : porcentaje >= 50 ? 'bg-amber-400' : 'bg-[#185FA5]'
            }`}
            style={{ width: `${porcentaje}%` }}
          />
        </div>

        {/* Checklist interactivo */}
        <div className="space-y-2">
          {checklist.map((item) => (
            <label
              key={item.id}
              className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                checks[item.id] ? 'bg-green-50/60' : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={!!checks[item.id]}
                onChange={() => setChecks((p) => ({ ...p, [item.id]: !p[item.id] }))}
              />
              <div className={`shrink-0 mt-0.5 ${checks[item.id] ? 'text-[#1D9E75]' : 'text-gray-300'}`}>
                {checks[item.id] ? <CheckCircle2 size={18} /> : <Circle size={18} />}
              </div>
              <div className="min-w-0">
                <p className={`text-sm font-medium leading-tight ${
                  checks[item.id] ? 'line-through text-gray-400' : 'text-gray-900'
                }`}>
                  {item.label}
                  {item.required && <span className="ml-1 text-red-400 text-xs">*</span>}
                </p>
                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Info de la licitación — resumen rápido */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <ClipboardList size={13} /> Datos clave para tu oferta
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            {
              icon: <Building2 size={13} />,
              label: 'Organismo',
              value: lic.organismo_nombre ?? '—',
            },
            {
              icon: <DollarSign size={13} />,
              label: 'Presupuesto',
              value: lic.monto_estimado ? formatMonto(lic.monto_estimado) : 'No informado',
            },
            {
              icon: <FileText size={13} />,
              label: 'Tipo',
              value: lic.tipo_proceso ?? '—',
            },
            {
              icon: <Clock size={13} />,
              label: 'Cierre',
              value: lic.fecha_cierre ? formatFechaRelativa(lic.fecha_cierre) : '—',
            },
          ].map(({ icon, label, value }) => (
            <div key={label} className="bg-gray-50 rounded-lg p-2.5">
              <div className="flex items-center gap-1 text-gray-400 mb-1">
                {icon}
                <span className="text-[10px] font-medium uppercase tracking-wide">{label}</span>
              </div>
              <p className="text-xs font-semibold text-gray-900 leading-snug">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Notas internas */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
          <Clipboard size={13} /> Mis notas
        </h3>
        <textarea
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Ej: Precio a ofrecer $X. Contactar a proveedor Y para la propuesta técnica. Revisar SLA..."
          rows={3}
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2.5 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5] resize-none transition-colors placeholder:text-gray-300"
        />
        <button
          onClick={() => setGuardado(true)}
          className="text-xs text-gray-500 hover:text-[#185FA5] transition-colors flex items-center gap-1"
        >
          {guardado ? <><CheckCircle2 size={12} className="text-[#1D9E75]" /> Guardado</> : <><CheckSquare size={12} /> Guardar notas</>}
        </button>
      </div>

      {/* CTA — Ir a postular */}
      {abierta ? (
        <div className="bg-white rounded-xl border border-[#185FA5]/20 shadow-sm p-5 space-y-3">
          {!listo && (
            <div className="flex items-start gap-2 bg-amber-50 rounded-lg px-3 py-2.5 text-xs text-amber-800">
              <Info size={13} className="shrink-0 mt-0.5" />
              <span>Completa el checklist antes de postular para asegurarte de tener todo listo.</span>
            </div>
          )}

          <button
            onClick={handlePostular}
            disabled={postulando}
            className={`flex items-center justify-center gap-2 w-full rounded-xl px-4 py-3.5 text-sm font-bold transition-all active:scale-[0.98] shadow-sm ${
              listo
                ? 'bg-[#185FA5] hover:bg-[#145090] text-white shadow-[#185FA5]/20'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            {postulando ? (
              <>
                <span className="w-4 h-4 border-2 border-current/40 border-t-current rounded-full animate-spin" />
                Abriendo Mercado Público…
              </>
            ) : (
              <>
                <LogIn size={16} />
                {listo ? 'Estoy listo — Ir a postular' : 'Ir a postular de todas formas'}
                <ChevronRight size={14} className="ml-auto" />
              </>
            )}
          </button>

          {postulando && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-3 text-xs text-blue-800 space-y-1.5">
              <p className="font-semibold">Se abrieron 2 pestañas en Chrome:</p>
              <p>
                <span className="font-medium">① Login MP</span> — autentícate con Clave Única.
                Terminarás en /Home (normal).
              </p>
              <p>
                <span className="font-medium">② Ficha de la licitación</span> — una vez autenticado,
                ve a esa pestaña y presiona <kbd className="bg-blue-100 border border-blue-200 rounded px-1">F5</kbd>.
              </p>
              <p className="text-blue-500 pt-0.5">
                En el portal: Ofertas → Nueva oferta → Adjuntar documentos → Enviar
              </p>
            </div>
          )}

          {lic.bases_url && (
            <a
              href={lic.bases_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 text-xs text-gray-400 hover:text-[#185FA5] transition-colors"
            >
              <ExternalLink size={11} />
              Ver bases y documentos en Mercado Público
            </a>
          )}
        </div>
      ) : (
        <div className="bg-gray-50 rounded-xl border border-gray-200 p-5 text-center space-y-2">
          <p className="text-sm font-semibold text-gray-500">Plazo de postulación cerrado</p>
          <p className="text-xs text-gray-400">
            {lic.estado === 'adjudicada'
              ? 'Esta licitación ya fue adjudicada.'
              : `El plazo de recepción de ofertas finalizó.`}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Types para resultado de análisis ────────────────────────────────────────

interface AnalysisResult {
  resumen: string;
  requisitos: string[];
  riesgos: string[];
  criteriosEvaluacion: string[];
  recomendacion?: string;
  tokensUsados?: number;
}

// ─── Tab Análisis IA ──────────────────────────────────────────────────────────

function TabAnalisisIA({ lic }: { lic: Licitacion }) {
  const [resultado, setResultado] = useState<AnalysisResult | null>(null);
  const [analizando, setAnalizando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const handlePdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setPdfFile(file); setError(null); }
  };

  const handleAnalizar = async () => {
    if (!pdfFile) { setError('Selecciona un PDF primero'); return; }
    setAnalizando(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', pdfFile);
      if (lic.id) formData.append('licitacion_id', lic.id);
      if (lic.tipo_proceso) formData.append('tipo', lic.tipo_proceso);
      if (lic.organismo_nombre) formData.append('organismo', lic.organismo_nombre);

      // apiClient adjunta el Bearer token automáticamente via interceptor
      const { data } = await apiClient.post<{ data: AnalysisResult }>('/ai/analyze', formData);
      setResultado(data.data);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })
        ?.response?.data?.message ?? (e instanceof Error ? e.message : 'Error al analizar');
      setError(msg);
    } finally {
      setAnalizando(false);
    }
  };

  if (!resultado) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 flex flex-col items-center gap-5 text-center">
        <div className="p-4 rounded-2xl bg-[#185FA5]/10">
          <Brain size={28} className="text-[#185FA5]" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900 mb-1">Analizar bases con IA</h3>
          <p className="text-sm text-gray-500 max-w-[40ch]">
            Descarga las bases desde Mercado Público, súbelas aquí y la IA extraerá
            requisitos, riesgos y criterios de evaluación.
          </p>
        </div>

        <div className="w-full bg-blue-50 rounded-xl p-3 text-xs text-blue-800 text-left space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <Info size={12} /> Cómo obtener las bases:
          </p>
          <p>1. Abre la licitación en Mercado Público</p>
          <p>2. Ve a la sección <strong>Documentos</strong> y descarga el PDF de bases</p>
          <p>3. Súbelo aquí para analizarlo</p>
          {lic.bases_url && (
            <a href={lic.bases_url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-1 text-blue-700 font-medium hover:underline">
              <ExternalLink size={11} /> Ir a la ficha en MP para descargar bases
            </a>
          )}
        </div>

        {error && (
          <div className="w-full bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-xs text-red-700 flex items-start gap-2">
            <AlertTriangle size={13} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
          <label className="cursor-pointer inline-flex items-center gap-2 text-sm border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 rounded-lg px-4 py-2 transition-colors">
            <FileText size={14} />
            {pdfFile ? pdfFile.name.slice(0, 28) + (pdfFile.name.length > 28 ? '…' : '') : 'Subir bases PDF'}
            <input type="file" accept=".pdf,.doc,.docx" className="sr-only" onChange={handlePdf} />
          </label>
          <button
            onClick={handleAnalizar}
            disabled={analizando || !pdfFile}
            className="inline-flex items-center gap-2 bg-[#185FA5] hover:bg-[#145090] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg px-5 py-2 text-sm font-medium transition-colors"
          >
            {analizando
              ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analizando...</>
              : <><Brain size={14} /> Analizar PDF</>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {resultado.resumen && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <Brain size={13} className="text-[#185FA5]" /> Resumen IA
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">{resultado.resumen}</p>
          {resultado.recomendacion && (
            <div className="mt-3 bg-[#185FA5]/5 rounded-lg px-3 py-2 text-xs text-[#185FA5] font-medium">
              💡 {resultado.recomendacion}
            </div>
          )}
        </div>
      )}

      {resultado.requisitos?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <CheckSquare size={13} /> Requisitos
          </h3>
          <ul className="space-y-1.5">
            {resultado.requisitos.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <CheckCircle2 size={14} className="text-[#1D9E75] shrink-0 mt-0.5" />
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {resultado.riesgos?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <AlertTriangle size={13} className="text-amber-500" /> Riesgos
          </h3>
          <ul className="space-y-1.5">
            {resultado.riesgos.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <AlertTriangle size={13} className="text-amber-400 shrink-0 mt-0.5" />
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {resultado.criteriosEvaluacion?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <ClipboardList size={13} /> Criterios de evaluación
          </h3>
          <ul className="space-y-1.5">
            {resultado.criteriosEvaluacion.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-[#185FA5] font-bold shrink-0 text-xs">{i + 1}.</span>
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-gray-400 px-1">
        <button onClick={() => { setResultado(null); setPdfFile(null); }}
          className="hover:text-[#185FA5] transition-colors">
          ← Analizar otro PDF
        </button>
        {resultado.tokensUsados && (
          <span>{resultado.tokensUsados.toLocaleString()} tokens usados</span>
        )}
      </div>
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function DetalleTabs({ licitacion: lic, defaultTab }: Props) {
  const initialTab: Tab = defaultTab === 'Participar' ? 'Copiloto' : (defaultTab as Tab ?? 'Copiloto');
  const [tab, setTab] = useState<Tab>(initialTab);

  useEffect(() => {
    if (defaultTab === 'Participar' || defaultTab === 'Copiloto') setTab('Copiloto');
    else if (defaultTab === 'Análisis IA') setTab('Análisis IA');
  }, [defaultTab]);

  return (
    <>
      <div className="border-b border-gray-200 bg-white rounded-t-xl">
        <nav className="flex px-1">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={[
                'px-5 py-3 text-sm font-medium border-b-2 transition-colors',
                tab === t ? 'border-[#185FA5] text-[#185FA5]' : 'border-transparent text-gray-500 hover:text-gray-700',
              ].join(' ')}>
              {t}
              {t === 'Copiloto' && (
                <span className="ml-1.5 inline-flex items-center bg-[#1D9E75]/10 text-[#1D9E75] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  NUEVO
                </span>
              )}
              {t === 'Análisis IA' && (
                <span className="ml-1.5 inline-flex items-center bg-[#185FA5]/10 text-[#185FA5] text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                  IA
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="pt-4">
        {tab === 'Copiloto' && <TabCopiloto lic={lic} />}
        {tab === 'Análisis IA' && <TabAnalisisIA lic={lic} />}
      </div>
    </>
  );
}
