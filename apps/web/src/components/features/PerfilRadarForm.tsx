'use client';

import { useState, useEffect, useRef } from 'react';
import { Target, Tag, MapPin, DollarSign, X, Plus, Check, Loader2 } from 'lucide-react';
import { usePerfil, useUpdatePerfil } from '@/hooks/useRadar';

// ─── Constants ────────────────────────────────────────────────────────────────

const RUBROS_OPCIONES = [
  'TI', 'Software', 'Consultoría', 'Salud', 'Educación', 'Obras Civiles',
  'Alimentación', 'Seguridad', 'Servicios Generales', 'Equipamiento',
];

const REGIONES_OPCIONES = [
  'Metropolitana', 'Valparaíso', 'Biobío', 'La Araucanía', 'Los Lagos',
  'Antofagasta', "O'Higgins", 'Maule', 'Los Ríos', 'Arica y Parinacota',
  'Tarapacá', 'Atacama', 'Coquimbo', 'Ñuble', 'Aysén', 'Magallanes',
];

// ─── Sub-components ───────────────────────────────────────────────────────────

interface MultiSelectChipsProps {
  label: string;
  opciones: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  icon: React.ReactNode;
}

function MultiSelectChips({ label, opciones, selected, onChange, icon }: MultiSelectChipsProps) {
  function toggle(val: string) {
    onChange(
      selected.includes(val)
        ? selected.filter((s) => s !== val)
        : [...selected, val],
    );
  }

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 uppercase tracking-wide">
        {icon}
        {label}
      </label>
      <div className="flex flex-wrap gap-2">
        {opciones.map((op) => {
          const active = selected.includes(op);
          return (
            <button
              key={op}
              type="button"
              onClick={() => toggle(op)}
              className={[
                'inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors active:scale-95',
                active
                  ? 'bg-[#185FA5] text-white border-[#185FA5]'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-[#185FA5]/50 hover:text-[#185FA5]',
              ].join(' ')}
            >
              {active && <Check size={10} strokeWidth={2.5} />}
              {op}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Tag input ────────────────────────────────────────────────────────────────

interface TagInputProps {
  tags: string[];
  onChange: (next: string[]) => void;
}

function TagInput({ tags, onChange }: TagInputProps) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function addTag(val: string) {
    // normalize garantiza que tildes y caracteres especiales se guarden correctamente
    const trimmed = val.trim().toLowerCase().normalize('NFC');
    if (!trimmed || tags.includes(trimmed)) return;
    onChange([...tags, trimmed]);
    setInput('');
  }

  function removeTag(tag: string) {
    onChange(tags.filter((t) => t !== tag));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(input);
    }
    if (e.key === 'Backspace' && !input && tags.length > 0) {
      const last = tags[tags.length - 1];
      if (last) removeTag(last);
    }
  }

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 uppercase tracking-wide">
        <Tag size={12} />
        Palabras clave
      </label>
      <div
        className="flex flex-wrap gap-2 p-2.5 border border-gray-200 rounded-xl min-h-[44px] cursor-text focus-within:border-[#185FA5] focus-within:ring-1 focus-within:ring-[#185FA5]/20 transition-all"
        onClick={() => inputRef.current?.focus()}
      >
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 rounded-full px-2.5 py-0.5 text-xs font-medium"
          >
            {tag}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); removeTag(tag); }}
              className="hover:text-gray-900"
            >
              <X size={10} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => { if (input.trim()) addTag(input); }}
          placeholder={tags.length === 0 ? 'Escribe y presiona Enter (ej: software, consultoría)' : ''}
          className="flex-1 min-w-[160px] text-xs outline-none bg-transparent text-gray-700 placeholder:text-gray-400"
        />
        {input.trim() && (
          <button
            type="button"
            onClick={() => addTag(input)}
            className="text-[#185FA5] hover:text-[#185FA5]/80"
          >
            <Plus size={14} />
          </button>
        )}
      </div>
      <p className="text-[10px] text-gray-400">Presiona Enter o coma para agregar. Backspace para eliminar el último.</p>
    </div>
  );
}

// ─── Monto input ──────────────────────────────────────────────────────────────

function formatClp(value: number | null): string {
  if (value === null || value === 0) return '';
  return new Intl.NumberFormat('es-CL').format(value);
}

function parseClp(raw: string): number | null {
  const cleaned = raw.replace(/\D/g, '');
  if (!cleaned) return null;
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? null : num;
}

// ─── RUT helpers ──────────────────────────────────────────────────────────────

function formatRut(raw: string): string {
  const cleaned = raw.replace(/[^0-9kK]/g, '').toUpperCase();
  if (cleaned.length < 2) return cleaned;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);
  const bodyFmt = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${bodyFmt}-${dv}`;
}

function isValidRut(rut: string): boolean {
  const clean = rut.replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 2) return false;
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  let sum = 0;
  let mul = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += parseInt(body[i] ?? '0', 10) * mul;
    mul = mul === 7 ? 2 : mul + 1;
  }
  const expected = 11 - (sum % 11);
  const dvCalc = expected === 11 ? '0' : expected === 10 ? 'K' : String(expected);
  return dvCalc === dv;
}

// ─── Toast ────────────────────────────────────────────────────────────────────

interface ToastProps { type: 'success' | 'error'; message: string; }

function Toast({ type, message }: ToastProps) {
  return (
    <div className={[
      'fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg',
      type === 'success'
        ? 'bg-[#1D9E75]/10 border-[#1D9E75]/30 text-[#1D9E75]'
        : 'bg-red-50 border-red-200 text-red-700',
    ].join(' ')}>
      {type === 'success' ? <Check size={15} /> : <X size={15} />}
      {message}
    </div>
  );
}

// ─── Main form ────────────────────────────────────────────────────────────────

export function PerfilRadarForm() {
  const { data: perfil, isLoading } = usePerfil();
  const { mutateAsync, isPending } = useUpdatePerfil();

  const [rubros, setRubros] = useState<string[]>([]);
  const [regiones, setRegiones] = useState<string[]>([]);
  const [palabrasClave, setPalabrasClave] = useState<string[]>([]);
  const [montoMin, setMontoMin] = useState<number | null>(null);
  const [montoMax, setMontoMax] = useState<number | null>(null);
  const [rutEmpresa, setRutEmpresa] = useState('');
  const [rutError, setRutError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastProps | null>(null);

  // Populate form when profile loads
  useEffect(() => {
    if (!perfil) return;
    setRubros(perfil.rubros);
    setRegiones(perfil.regiones);
    setPalabrasClave(perfil.palabrasClave);
    setMontoMin(perfil.montoMin);
    setMontoMax(perfil.montoMax);
    setRutEmpresa(perfil.rutEmpresa ? formatRut(perfil.rutEmpresa) : '');
  }, [perfil]);

  function showToast(t: ToastProps) {
    setToast(t);
    setTimeout(() => setToast(null), 3500);
  }

  function handleRutChange(e: React.ChangeEvent<HTMLInputElement>) {
    const formatted = formatRut(e.target.value);
    setRutEmpresa(formatted);
    if (formatted.length > 4) {
      setRutError(isValidRut(formatted) ? null : 'RUT inválido');
    } else {
      setRutError(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rutEmpresa && rutError) return;

    try {
      await mutateAsync({
        rubros,
        regiones,
        palabrasClave,
        montoMin,
        montoMax,
        rutEmpresa: rutEmpresa ? rutEmpresa.replace(/[^0-9kK]/g, '').toUpperCase() : null,
      });
      showToast({ type: 'success', message: 'Perfil guardado. El radar se actualizará.' });
    } catch {
      showToast({ type: 'error', message: 'No se pudo guardar el perfil. Intenta de nuevo.' });
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4 animate-pulse">
        <div className="h-5 bg-gray-200 rounded w-48" />
        <div className="h-3 bg-gray-100 rounded w-72" />
        <div className="grid sm:grid-cols-3 gap-2 mt-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-8 bg-gray-100 rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#185FA5]/10 flex items-center justify-center text-[#185FA5] shrink-0">
            <Target size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Configurar mi radar</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Cuéntanos qué tipo de licitaciones te interesan para recibir recomendaciones personalizadas.
            </p>
          </div>
        </div>

        <div className="divide-y divide-gray-100 space-y-6">

          {/* Rubros */}
          <div className="pt-0">
            <MultiSelectChips
              label="Rubros de interés"
              opciones={RUBROS_OPCIONES}
              selected={rubros}
              onChange={setRubros}
              icon={<Tag size={12} />}
            />
          </div>

          {/* Regiones */}
          <div className="pt-5">
            <MultiSelectChips
              label="Regiones"
              opciones={REGIONES_OPCIONES}
              selected={regiones}
              onChange={setRegiones}
              icon={<MapPin size={12} />}
            />
          </div>

          {/* Palabras clave */}
          <div className="pt-5">
            <TagInput tags={palabrasClave} onChange={setPalabrasClave} />
          </div>

          {/* Montos */}
          <div className="pt-5 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 uppercase tracking-wide">
              <DollarSign size={12} />
              Rango de monto (CLP)
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-gray-500">Monto mínimo</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">$</span>
                  <input
                    type="text"
                    value={formatClp(montoMin)}
                    onChange={(e) => setMontoMin(parseClp(e.target.value))}
                    placeholder="0"
                    className="w-full pl-7 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]/20 outline-none transition-all"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-gray-500">Monto máximo</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">$</span>
                  <input
                    type="text"
                    value={formatClp(montoMax)}
                    onChange={(e) => setMontoMax(parseClp(e.target.value))}
                    placeholder="Sin límite"
                    className="w-full pl-7 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:border-[#185FA5] focus:ring-1 focus:ring-[#185FA5]/20 outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* RUT empresa */}
          <div className="pt-5 space-y-2">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
              RUT empresa (opcional)
            </label>
            <input
              type="text"
              value={rutEmpresa}
              onChange={handleRutChange}
              placeholder="12.345.678-9"
              maxLength={12}
              className={[
                'w-full max-w-xs px-3 py-2.5 text-sm border rounded-xl focus:ring-1 outline-none transition-all',
                rutError
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-200'
                  : 'border-gray-200 focus:border-[#185FA5] focus:ring-[#185FA5]/20',
              ].join(' ')}
            />
            {rutError && <p className="text-xs text-red-600">{rutError}</p>}
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-400">
            Los cambios se aplican al radar inmediatamente.
          </p>
          <button
            type="submit"
            disabled={isPending || (!!rutEmpresa && !!rutError)}
            className="inline-flex items-center gap-2 bg-[#185FA5] hover:bg-[#185FA5]/90 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors active:scale-[0.98]"
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            {isPending ? 'Guardando...' : 'Guardar perfil'}
          </button>
        </div>
      </form>

      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  );
}
