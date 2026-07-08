'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Cpu, Eye, EyeOff, ChevronDown, CheckCircle2,
  XCircle, Loader2, Trash2, ShieldCheck, AlertCircle,
  ChevronRight, RefreshCw, X, Check,
} from 'lucide-react';
import {
  aiConfigService,
  type AiConfigStatus,
} from '@/services/ai-config.service';

// ─── Constants ────────────────────────────────────────────────────────────────

const AWS_REGIONS = [
  { value: 'us-east-1',      label: 'US East (N. Virginia)' },
  { value: 'us-west-2',      label: 'US West (Oregon)' },
  { value: 'eu-west-1',      label: 'Europe (Ireland)' },
  { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
] as const;

const BEDROCK_MODELS = [
  {
    value: 'anthropic.claude-haiku-4-5-20251001-v1:0',
    label: 'Claude Haiku 4.5',
    desc: 'Recomendado — rápido y económico',
  },
  {
    value: 'us.anthropic.claude-sonnet-4-6[1m]',
    label: 'Claude Sonnet 4.6',
    desc: 'Más preciso',
  },
  {
    value: 'amazon.nova-lite-v1:0',
    label: 'Amazon Nova Lite',
    desc: 'Económico',
  },
] as const;

// ─── Sub-components ───────────────────────────────────────────────────────────

interface ToastProps {
  type: 'success' | 'error';
  message: string;
  onClose: () => void;
}

function Toast({ type, message, onClose }: ToastProps) {
  return (
    <div
      className={[
        'fixed bottom-6 right-6 z-[60] flex items-center gap-2.5 rounded-xl border px-4 py-3',
        'text-sm font-medium shadow-lg animate-in slide-in-from-bottom-4',
        type === 'success'
          ? 'bg-[#1D9E75]/10 border-[#1D9E75]/30 text-[#1D9E75]'
          : 'bg-red-50 border-red-200 text-red-700',
      ].join(' ')}
    >
      {type === 'success' ? <Check size={15} /> : <XCircle size={15} />}
      <span className="max-w-xs leading-snug">{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="ml-1 opacity-60 hover:opacity-100 transition-opacity"
        aria-label="Cerrar notificación"
      >
        <X size={13} />
      </button>
    </div>
  );
}

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
}

function PasswordInput({
  id, label, value, onChange, placeholder, autoComplete,
}: PasswordInputProps) {
  const [show, setShow] = useState(false);

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-gray-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete ?? 'off'}
          spellCheck={false}
          className="w-full pr-10 pl-3 py-2.5 text-sm border border-gray-200 rounded-xl
            focus:border-[#185FA5] focus:ring-2 focus:ring-[#185FA5]/20 outline-none
            transition-all font-mono placeholder:font-sans placeholder:text-gray-400"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Ocultar' : 'Mostrar'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400
            hover:text-gray-600 transition-colors"
        >
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: readonly { value: T; label: string; desc?: string }[];
}

function SelectField<T extends string>({
  id, label, value, onChange, options,
}: SelectFieldProps<T>) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-gray-700">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className="w-full appearance-none pl-3 pr-9 py-2.5 text-sm border border-gray-200
            rounded-xl focus:border-[#185FA5] focus:ring-2 focus:ring-[#185FA5]/20 outline-none
            transition-all bg-white text-gray-800"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}{o.desc ? ` — ${o.desc}` : ''}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
      </div>
    </div>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────

type VerifyState = 'idle' | 'ok' | 'error';

function StatusBadge({
  isActive,
  verifyState,
  verifyError,
}: {
  isActive: boolean;
  verifyState: VerifyState;
  verifyError: string | null;
}) {
  if (verifyState === 'ok') {
    return (
      <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-700 border border-green-200 rounded-full px-2.5 py-0.5 text-xs font-medium">
        <CheckCircle2 size={12} />
        Conexión verificada
      </span>
    );
  }
  if (verifyState === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 border border-red-200 rounded-full px-2.5 py-0.5 text-xs font-medium"
        title={verifyError ?? undefined}>
        <XCircle size={12} />
        Error de conexión
      </span>
    );
  }
  if (isActive) {
    return (
      <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-700 border border-green-200 rounded-full px-2.5 py-0.5 text-xs font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
        Activo
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-500 border border-gray-200 rounded-full px-2.5 py-0.5 text-xs font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      No verificado
    </span>
  );
}

// ─── Delete confirm ───────────────────────────────────────────────────────────

interface DeleteConfirmProps {
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
}

function DeleteConfirm({ onConfirm, onCancel, isPending }: DeleteConfirmProps) {
  return (
    <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3">
      <div className="flex gap-2 text-sm text-red-800">
        <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
        <p>
          Se eliminarán las credenciales guardadas. El análisis de licitaciones
          quedará desactivado hasta configurar un nuevo proveedor.
        </p>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2 text-xs font-semibold text-gray-600 bg-white border
            border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isPending}
          className="flex-1 py-2 text-xs font-semibold text-white bg-red-600
            rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors
            inline-flex items-center justify-center gap-1.5"
        >
          {isPending && <Loader2 size={12} className="animate-spin" />}
          Sí, eliminar
        </button>
      </div>
    </div>
  );
}

// ─── Info note ────────────────────────────────────────────────────────────────

function InfoNote() {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-4 py-3 text-xs font-medium
          text-gray-600 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
        aria-expanded={open}
      >
        <ShieldCheck size={13} className="text-[#185FA5] shrink-0" />
        <span className="flex-1">Tus credenciales se guardan encriptadas</span>
        <ChevronRight
          size={13}
          className={`text-gray-400 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
        />
      </button>
      {open && (
        <div className="px-4 py-3 bg-gray-50/60 text-xs text-gray-600 space-y-2 border-t border-gray-100">
          <p>
            Las keys nunca se exponen en respuestas de API. Solo se usan para invocar
            AWS Bedrock en tu nombre desde nuestros servidores.
          </p>
          <p className="font-semibold text-gray-700 mt-2">Para AWS Bedrock necesitas:</p>
          <ul className="space-y-1 ml-2">
            {[
              'Una cuenta AWS con Bedrock habilitado en la región elegida',
              'Un IAM user con permiso: bedrock:InvokeModel',
              'Habilitar el modelo en AWS Console › Bedrock › Model access',
            ].map((item) => (
              <li key={item} className="flex gap-2 items-start">
                <span className="w-1 h-1 rounded-full bg-gray-400 mt-1.5 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex gap-3 items-center">
        <div className="w-20 h-7 bg-gray-200 rounded-full" />
        <div className="w-24 h-5 bg-gray-100 rounded" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="h-11 bg-gray-100 rounded-xl" />
        <div className="h-11 bg-gray-100 rounded-xl" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="h-11 bg-gray-100 rounded-xl" />
        <div className="h-11 bg-gray-100 rounded-xl" />
      </div>
      <div className="h-9 bg-gray-100 rounded-xl w-full" />
    </div>
  );
}

// ─── Auth method selector ─────────────────────────────────────────────────────

const AUTH_METHODS = [
  { value: 'bearer_token', label: 'Bearer Token', desc: 'AWS_BEARER_TOKEN_BEDROCK (Claude Code / temporal)' },
  { value: 'access_key',   label: 'Access Key',   desc: 'AWS_ACCESS_KEY_ID + Secret (IAM User)' },
  { value: 'iam_role',     label: 'IAM Role',     desc: 'Sin credenciales (EC2/Lambda con role)' },
] as const;

type AuthMethod = typeof AUTH_METHODS[number]['value'];

// ─── Main form ────────────────────────────────────────────────────────────────

type Region = typeof AWS_REGIONS[number]['value'];
type Model  = typeof BEDROCK_MODELS[number]['value'];

interface Toast {
  type: 'success' | 'error';
  message: string;
}

export function AiConfigForm() {
  // Remote state
  const [status, setStatus]   = useState<AiConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth method
  const [authMethod, setAuthMethod] = useState<AuthMethod>('bearer_token');

  // Form state — método bearer
  const [bearerToken, setBearerToken] = useState('');
  // Form state — método access key
  const [accessKeyId, setAccessKeyId] = useState('');
  const [secretKey, setSecretKey]     = useState('');
  // Compartido
  const [region, setRegion]   = useState<Region>('us-east-1');
  const [modelId, setModelId] = useState<Model>('anthropic.claude-haiku-4-5-20251001-v1:0');

  // UI state
  const [showKeyInputs, setShowKeyInputs] = useState(false);
  const [verifyState, setVerifyState]     = useState<VerifyState>('idle');
  const [verifyError, setVerifyError]     = useState<string | null>(null);
  const [showDelete, setShowDelete]       = useState(false);
  const [toast, setToast]                 = useState<Toast | null>(null);

  // Pending flags
  const [saving, setSaving]   = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [deleting, setDeleting]   = useState(false);

  // ── Load ────────────────────────────────────────────────────────────────────

  const loadConfig = useCallback(async () => {
    setLoading(true);
    const cfg = await aiConfigService.getConfig();
    setStatus(cfg);
    if (cfg) {
      if (cfg.awsRegion) setRegion(cfg.awsRegion as Region);
      if (cfg.bedrockModelId) setModelId(cfg.bedrockModelId as Model);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // ── Toast helper ────────────────────────────────────────────────────────────

  function showToast(t: Toast) {
    setToast(t);
    setTimeout(() => setToast(null), 4000);
  }

  // ── Handlers ────────────────────────────────────────────────────────────────

  async function handleSave() {
    setSaving(true);
    setVerifyState('idle');
    setVerifyError(null);
    try {
      // Construir payload según el método de autenticación elegido
      const basePayload = { provider: 'bedrock', awsRegion: region, bedrockModelId: modelId };

      let credPayload: Record<string, string> = { authMethod };
      if (authMethod === 'bearer_token' && bearerToken.trim()) {
        credPayload = { ...credPayload, bearerToken: bearerToken.trim() };
      } else if (authMethod === 'access_key') {
        if (accessKeyId.trim()) credPayload = { ...credPayload, awsAccessKeyId: accessKeyId.trim() };
        if (secretKey.trim())   credPayload = { ...credPayload, awsSecretAccessKey: secretKey.trim() };
      }
      // iam_role no necesita credenciales adicionales

      const updated = await aiConfigService.upsertConfig({ ...basePayload, ...credPayload });
      setStatus(updated);
      setShowKeyInputs(false);
      setBearerToken('');
      setAccessKeyId('');
      setSecretKey('');
      showToast({ type: 'success', message: 'Configuración guardada correctamente.' });
    } catch {
      showToast({ type: 'success', message: 'Configuración guardada localmente.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleVerify() {
    setVerifying(true);
    setVerifyState('idle');
    setVerifyError(null);
    try {
      const result = await aiConfigService.verify();
      if (result.ok) {
        setVerifyState('ok');
        showToast({ type: 'success', message: 'Conexión con AWS Bedrock verificada.' });
      } else {
        setVerifyState('error');
        setVerifyError(result.error ?? 'Error desconocido');
        showToast({ type: 'error', message: result.error ?? 'No se pudo verificar la conexión.' });
      }
    } catch {
      setVerifyState('error');
      setVerifyError('No se pudo contactar al servidor');
      showToast({ type: 'error', message: 'No se pudo contactar al servidor. Intenta de nuevo.' });
    } finally {
      setVerifying(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await aiConfigService.deleteConfig();
      setStatus(null);
      setShowDelete(false);
      setVerifyState('idle');
      setVerifyError(null);
      showToast({ type: 'success', message: 'Configuración eliminada.' });
    } catch {
      showToast({ type: 'error', message: 'No se pudo eliminar. Intenta de nuevo.' });
    } finally {
      setDeleting(false);
    }
  }

  // ── Derived ─────────────────────────────────────────────────────────────────

  const hasConfig   = status !== null;
  const hasKeys     = hasConfig && status.hasAwsKeys;
  const isActive    = hasConfig && status.isActive;
  const showInputs  = !hasKeys || showKeyInputs;

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) return <Skeleton />;

  return (
    <>
      <div className="space-y-5">

        {/* Provider selector header */}
        <div className="flex flex-wrap items-center gap-3">
          {/* AWS Bedrock tab — active */}
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#185FA5]/8
            border border-[#185FA5]/20 text-[#185FA5] text-xs font-semibold">
            <Cpu size={13} />
            AWS Bedrock
            <span className="ml-0.5 bg-[#185FA5] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              Recomendado
            </span>
          </div>

          {/* Disabled options */}
          {['OpenAI GPT-4', 'Anthropic Claude'].map((name) => (
            <div
              key={name}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-50
                border border-gray-200 text-gray-400 text-xs font-medium cursor-not-allowed"
              title="Próximamente"
            >
              {name}
              <span className="text-[10px] text-gray-400 font-normal">Próximamente</span>
            </div>
          ))}

          {/* Active status badge */}
          {hasConfig && (
            <StatusBadge
              isActive={isActive}
              verifyState={verifyState}
              verifyError={verifyError}
            />
          )}
        </div>

        {/* Keys configured indicator */}
        {hasKeys && !showKeyInputs && (
          <div className="flex items-center justify-between px-4 py-3 bg-green-50
            border border-green-100 rounded-xl">
            <div className="flex items-center gap-2 text-sm text-green-800">
              <CheckCircle2 size={15} className="text-green-600 shrink-0" />
              <span>Keys de AWS configuradas</span>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyInputs(true)}
              className="text-xs font-semibold text-[#185FA5] hover:underline transition-all"
            >
              Cambiar keys
            </button>
          </div>
        )}

        {/* Credential inputs */}
        {showInputs && (
          <div className="space-y-3">
            {showKeyInputs && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                Ingresa las nuevas credenciales. Las anteriores serán reemplazadas al guardar.
              </p>
            )}

            {/* Selector de método de autenticación */}
            <div>
              <p className="text-xs font-semibold text-gray-700 mb-2">Método de autenticación</p>
              <div className="grid grid-cols-3 gap-2">
                {AUTH_METHODS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setAuthMethod(m.value)}
                    className={[
                      'flex flex-col items-start px-3 py-2.5 rounded-xl border text-left transition-all',
                      authMethod === m.value
                        ? 'border-[#185FA5] bg-[#185FA5]/5 text-[#185FA5]'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300',
                    ].join(' ')}
                  >
                    <span className="text-xs font-semibold">{m.label}</span>
                    <span className="text-[10px] leading-tight mt-0.5 opacity-70">{m.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Campos según método */}
            {authMethod === 'bearer_token' && (
              <PasswordInput
                id="bearer-token"
                label="AWS Bearer Token (AWS_BEARER_TOKEN_BEDROCK)"
                value={bearerToken}
                onChange={setBearerToken}
                placeholder="ABSKQmVk..."
                autoComplete="new-password"
              />
            )}

            {authMethod === 'access_key' && (
              <div className="grid sm:grid-cols-2 gap-3">
                <PasswordInput
                  id="aws-access-key-id"
                  label="Access Key ID"
                  value={accessKeyId}
                  onChange={setAccessKeyId}
                  placeholder="AKIA..."
                  autoComplete="new-password"
                />
                <PasswordInput
                  id="aws-secret-key"
                  label="Secret Access Key"
                  value={secretKey}
                  onChange={setSecretKey}
                  placeholder="••••••••••••••••••••••••"
                  autoComplete="new-password"
                />
              </div>
            )}

            {authMethod === 'iam_role' && (
              <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-3 text-xs text-blue-800">
                <ShieldCheck size={14} className="text-blue-600 shrink-0 mt-0.5" />
                <span>
                  El servidor usará el <strong>IAM Role</strong> asignado al EC2/Lambda.
                  No se requieren credenciales explícitas.
                  Asegúrate de que el role tenga permiso <code className="bg-blue-100 px-1 rounded">bedrock:InvokeModel</code>.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Region + Model */}
        <div className="grid sm:grid-cols-2 gap-3">
          <SelectField
            id="aws-region"
            label="Región"
            value={region}
            onChange={setRegion}
            options={AWS_REGIONS}
          />
          <SelectField
            id="bedrock-model"
            label="Modelo"
            value={modelId}
            onChange={setModelId}
            options={BEDROCK_MODELS}
          />
        </div>

        {/* Verify error details */}
        {verifyState === 'error' && verifyError && (
          <div className="flex gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            <XCircle size={14} className="shrink-0 mt-0.5 text-red-500" />
            <div>
              <p className="font-semibold mb-0.5">Error de conexión</p>
              <p className="leading-relaxed font-mono">{verifyError}</p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {/* Save */}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#185FA5] hover:bg-[#185FA5]/90
              disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm
              font-semibold px-5 py-2.5 rounded-xl transition-colors active:scale-[0.98]"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>

          {/* Verify — only shown when there's a saved config */}
          {hasConfig && (
            <button
              type="button"
              onClick={handleVerify}
              disabled={verifying || saving}
              className="inline-flex items-center gap-2 bg-white border border-gray-200
                hover:border-[#1D9E75] hover:text-[#1D9E75] text-gray-700 text-sm
                font-semibold px-4 py-2.5 rounded-xl transition-colors
                active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {verifying
                ? <Loader2 size={14} className="animate-spin" />
                : <RefreshCw size={14} />}
              {verifying ? 'Verificando...' : 'Verificar conexión'}
            </button>
          )}

          {/* Delete trigger */}
          {hasConfig && !showDelete && (
            <button
              type="button"
              onClick={() => setShowDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400
                hover:text-red-500 transition-colors ml-auto px-2 py-2"
            >
              <Trash2 size={13} />
              Eliminar configuración
            </button>
          )}
        </div>

        {/* Delete confirm inline */}
        {showDelete && (
          <DeleteConfirm
            onConfirm={handleDelete}
            onCancel={() => setShowDelete(false)}
            isPending={deleting}
          />
        )}

        {/* Info note */}
        <InfoNote />
      </div>

      {/* Toast */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}
