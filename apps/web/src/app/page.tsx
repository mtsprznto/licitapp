import Link from 'next/link';
import { Bell, Brain, Zap, ArrowRight, CheckCircle, ChevronRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F1EFE8]">
      <header className="sticky top-0 z-40 bg-[#F1EFE8]/90 backdrop-blur-sm border-b border-gray-200/60">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <span className="text-xl font-bold text-[#185FA5] tracking-tight">Licitapp</span>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#caracteristicas" className="text-sm text-gray-600 hover:text-[#185FA5] transition-colors">
              Características
            </a>
            <a href="#precios" className="text-sm text-gray-600 hover:text-[#185FA5] transition-colors">
              Precios
            </a>
            <Link href="/login" className="text-sm text-gray-600 hover:text-[#185FA5] transition-colors">
              Iniciar sesión
            </Link>
            <Link
              href="/register"
              className="text-sm bg-[#185FA5] hover:bg-[#145090] text-white rounded-lg px-4 py-2 transition-colors"
            >
              Empezar gratis
            </Link>
          </nav>
        </div>
      </header>

      <section className="flex-1 flex items-center py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 bg-[#185FA5]/10 text-[#185FA5] text-xs font-medium px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1D9E75] animate-pulse" />
              Integrado con Mercado Público
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 tracking-tighter leading-none">
              Gana más<br />
              <span className="text-[#185FA5]">licitaciones</span><br />
              con IA
            </h1>
            <p className="text-lg text-gray-500 leading-relaxed max-w-[50ch]">
              Detecta oportunidades relevantes, analiza bases técnicas en segundos y presenta
              propuestas que compiten en serio. Para proveedores PyME chilenos.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-[#185FA5] hover:bg-[#145090] text-white rounded-lg px-6 py-3 font-medium transition-colors"
              >
                Empezar gratis
                <ArrowRight size={16} />
              </Link>
              <button className="inline-flex items-center gap-2 border border-[#185FA5] text-[#185FA5] hover:bg-blue-50 rounded-lg px-6 py-3 font-medium transition-colors">
                Ver demo
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-2">
              {['Sin tarjeta de crédito', '14 días gratis', 'Cancela cuando quieras'].map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-xs text-gray-500">
                  <CheckCircle size={13} className="text-[#1D9E75]" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="hidden md:block">
            <div className="bg-black/5 ring-1 ring-black/5 p-1.5 rounded-[2rem]">
              <div className="bg-white rounded-[calc(2rem-0.375rem)] p-8 space-y-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Alertas activas</span>
                  <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full">En vivo</span>
                </div>
                <div className="space-y-3">
                  {[
                    { title: 'Servicios de Mantención TI', org: 'Municipalidad de Santiago', amount: '$45.000.000', match: '94%' },
                    { title: 'Consultoría Transformación Digital', org: 'CORFO', amount: '$120.000.000', match: '89%' },
                    { title: 'Licencias Software ERP', org: 'Ministerio de Salud', amount: '$230.000.000', match: '81%' },
                  ].map((item) => (
                    <div key={item.title} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{item.org}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-[#185FA5]">{item.amount}</p>
                        <p className="text-xs text-[#1D9E75] font-medium">{item.match} match</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-400 text-center">3 nuevas licitaciones detectadas hoy</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="caracteristicas" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-[45ch] mb-16">
            <h2 className="text-4xl font-bold text-gray-900 tracking-tighter leading-tight mb-4">
              Todo lo que necesitas para ganar
            </h2>
            <p className="text-base text-gray-500 leading-relaxed">
              Desde la detección de oportunidades hasta el análisis de bases técnicas, cubrimos
              cada etapa del proceso licitatorio.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Bell,
                colorClass: 'bg-[#185FA5]/10 text-[#185FA5]',
                title: 'Alertas inteligentes',
                desc: 'Recibe notificaciones de licitaciones que coincidan con tu rubro, región y capacidad operativa. Sin ruido, solo oportunidades reales.',
                stats: ['Filtros por sector y región', 'Alertas en tiempo real', 'Historial completo'],
              },
              {
                icon: Brain,
                colorClass: 'bg-[#1D9E75]/10 text-[#1D9E75]',
                title: 'Análisis de bases con IA',
                desc: 'Sube las bases técnicas y obtén en segundos un resumen ejecutivo, requisitos críticos, riesgos identificados y checklist de documentos.',
                stats: ['Resumen en 30 segundos', 'Detección de riesgos', 'Checklist automático'],
              },
              {
                icon: Zap,
                colorClass: 'bg-amber-100 text-amber-700',
                title: 'Recomendaciones personalizadas',
                desc: 'El sistema aprende tu perfil y recomienda licitaciones con alta probabilidad de adjudicación según tu historial y capacidades.',
                stats: ['Score de compatibilidad', 'Historial de adjudicaciones', 'Sugerencia de precio'],
              },
            ].map(({ icon: Icon, colorClass, title, desc, stats }) => (
              <div key={title} className="bg-[#F1EFE8] rounded-xl p-6 border border-gray-200/60 hover:border-gray-300 transition-colors">
                <div className={`inline-flex p-2.5 rounded-xl ${colorClass} mb-4`}>
                  <Icon size={20} />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed mb-4">{desc}</p>
                <ul className="space-y-1.5">
                  {stats.map((s) => (
                    <li key={s} className="flex items-center gap-2 text-xs text-gray-500">
                      <CheckCircle size={12} className="text-[#1D9E75] shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="precios" className="py-20 bg-[#185FA5]">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-6">
          <h2 className="text-4xl font-bold text-white tracking-tighter">
            Comienza a ganar hoy
          </h2>
          <p className="text-blue-100 text-base max-w-[50ch] mx-auto leading-relaxed">
            Más de 50.000 licitaciones activas en Mercado Público. Con Licitapp, encuentras
            las tuyas en minutos.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-white text-[#185FA5] hover:bg-blue-50 rounded-lg px-8 py-3 font-semibold transition-colors"
          >
            Empezar gratis — 14 días
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-white font-bold text-lg">Licitapp</span>
          <p className="text-xs text-center">
            Plataforma de compras públicas inteligentes para Chile. Integrado con Mercado Público.
          </p>
          <div className="flex gap-6 text-xs">
            <a href="#" className="hover:text-white transition-colors">Términos</a>
            <a href="#" className="hover:text-white transition-colors">Privacidad</a>
            <a href="#" className="hover:text-white transition-colors">Contacto</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
