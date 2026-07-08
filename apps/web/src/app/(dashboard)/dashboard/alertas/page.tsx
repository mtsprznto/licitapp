'use client';

import { useState } from 'react';
import { Plus, Bell, MapPin, Tag, Clock, CheckCircle2 } from 'lucide-react';

type Alerta = {
  id: string;
  nombre: string;
  sector: string;
  region: string;
  frecuencia: 'Inmediata' | 'Diaria' | 'Semanal';
  activa: boolean;
  ultimaAlerta: string;
};

const ALERTAS_INICIALES: Alerta[] = [
  {
    id: '1',
    nombre: 'TI Región Metropolitana',
    sector: 'TI y Telecomunicaciones',
    region: 'Metropolitana',
    frecuencia: 'Inmediata',
    activa: true,
    ultimaAlerta: 'Hace 2 horas',
  },
  {
    id: '2',
    nombre: 'Consultoría nacional',
    sector: 'Consultoría',
    region: 'Nacional',
    frecuencia: 'Diaria',
    activa: true,
    ultimaAlerta: 'Hace 1 día',
  },
  {
    id: '3',
    nombre: 'Construcción sur',
    sector: 'Construcción',
    region: 'Biobío / La Araucanía',
    frecuencia: 'Semanal',
    activa: false,
    ultimaAlerta: 'Hace 1 semana',
  },
];

const HISTORIAL = [
  {
    id: 'h1',
    alerta: 'TI Región Metropolitana',
    titulo: 'Servicio de Soporte y Mantención de Infraestructura TI',
    organismo: 'Municipalidad de Providencia',
    fecha: 'Hoy, 09:14',
    leida: false,
  },
  {
    id: 'h2',
    alerta: 'TI Región Metropolitana',
    titulo: 'Desarrollo de Plataforma Web Transparencia Municipal',
    organismo: 'Municipalidad de Las Condes',
    fecha: 'Ayer, 14:32',
    leida: true,
  },
  {
    id: 'h3',
    alerta: 'Consultoría nacional',
    titulo: 'Consultoría en Gestión de Proyectos PMO',
    organismo: 'CORFO',
    fecha: 'Ayer, 08:55',
    leida: true,
  },
  {
    id: 'h4',
    alerta: 'TI Región Metropolitana',
    titulo: 'Licencias Antivirus Corporativo 2024-2025',
    organismo: 'Subsecretaría de Hacienda',
    fecha: '28 Jun, 11:20',
    leida: true,
  },
  {
    id: 'h5',
    alerta: 'Consultoría nacional',
    titulo: 'Consultoría Transformación Digital PYME',
    organismo: 'Ministerio de Economía',
    fecha: '27 Jun, 16:08',
    leida: true,
  },
];

const FRECUENCIA_COLORS: Record<Alerta['frecuencia'], string> = {
  'Inmediata': 'bg-[#185FA5]/10 text-[#185FA5]',
  'Diaria': 'bg-amber-100 text-amber-700',
  'Semanal': 'bg-gray-100 text-gray-600',
};

export default function AlertasPage() {
  const [alertas, setAlertas] = useState<Alerta[]>(ALERTAS_INICIALES);

  const toggleAlerta = (id: string) => {
    setAlertas((prev) =>
      prev.map((a) => (a.id === id ? { ...a, activa: !a.activa } : a))
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Alertas</h1>
          <p className="text-sm text-gray-500 mt-1">Configura notificaciones para licitaciones que te interesan</p>
        </div>
        <button className="inline-flex items-center gap-2 bg-[#185FA5] hover:bg-[#145090] text-white rounded-lg px-4 py-2.5 text-sm font-medium transition-colors active:scale-[0.98]">
          <Plus size={15} />
          Nueva alerta
        </button>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">
          Alertas activas ({alertas.filter((a) => a.activa).length})
        </h2>
        {alertas.map((alerta) => (
          <div
            key={alerta.id}
            className={[
              'bg-white rounded-xl border shadow-sm p-5 flex items-start gap-4 transition-opacity',
              alerta.activa ? 'border-gray-200' : 'border-gray-100 opacity-60',
            ].join(' ')}
          >
            <div className={[
              'p-2 rounded-lg shrink-0 mt-0.5',
              alerta.activa ? 'bg-[#185FA5]/10' : 'bg-gray-100',
            ].join(' ')}>
              <Bell size={16} className={alerta.activa ? 'text-[#185FA5]' : 'text-gray-400'} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-gray-900">{alerta.nombre}</p>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${FRECUENCIA_COLORS[alerta.frecuencia]}`}>
                  {alerta.frecuencia}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Tag size={11} />
                  {alerta.sector}
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <MapPin size={11} />
                  {alerta.region}
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Clock size={11} />
                  {alerta.ultimaAlerta}
                </div>
              </div>
            </div>

            <button
              onClick={() => toggleAlerta(alerta.id)}
              className={[
                'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                alerta.activa ? 'bg-[#185FA5]' : 'bg-gray-200',
              ].join(' ')}
              role="switch"
              aria-checked={alerta.activa}
              aria-label={`${alerta.activa ? 'Desactivar' : 'Activar'} alerta ${alerta.nombre}`}
            >
              <span
                className={[
                  'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform duration-200',
                  alerta.activa ? 'translate-x-4' : 'translate-x-0',
                ].join(' ')}
              />
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">Historial de notificaciones</h2>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {HISTORIAL.map((item, idx) => (
            <div
              key={item.id}
              className={[
                'flex items-start gap-4 px-6 py-4 transition-colors hover:bg-gray-50',
                idx < HISTORIAL.length - 1 ? 'border-b border-gray-50' : '',
                !item.leida ? 'bg-[#185FA5]/[0.02]' : '',
              ].join(' ')}
            >
              <div className="mt-0.5 shrink-0">
                {item.leida ? (
                  <CheckCircle2 size={15} className="text-gray-300" />
                ) : (
                  <div className="w-3.5 h-3.5 rounded-full bg-[#185FA5] ring-4 ring-[#185FA5]/10" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm leading-snug ${item.leida ? 'text-gray-600' : 'text-gray-900 font-medium'}`}>
                  {item.titulo}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{item.organismo}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-gray-400">{item.fecha}</p>
                <p className="text-xs text-[#185FA5] mt-0.5">{item.alerta}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
