'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { useRegister } from '@/hooks/useRegister';
import type { UserType } from '@licitapp/shared';

function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function hasLetterAndNumber(v: string) {
  return /[a-zA-Z]/.test(v) && /[0-9]/.test(v);
}

interface FieldErrors {
  name?: string;
  email?: string;
  pwd?: string;
  pwdRepeat?: string;
  userType?: string;
}

export function RegisterForm() {
  const { register, isLoading, error } = useRegister();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [pwdRepeat, setPwdRepeat] = useState('');
  const [userType, setUserType] = useState<UserType | ''>('');
  const [showPwd, setShowPwd] = useState(false);
  const [showPwdRepeat, setShowPwdRepeat] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function validate(): boolean {
    const errors: FieldErrors = {};

    if (!name.trim()) errors.name = 'El nombre es requerido';

    if (!email) errors.email = 'El email es requerido';
    else if (!isValidEmail(email)) errors.email = 'Ingresa un email válido';

    if (!pwd) errors.pwd = 'La contraseña es requerida';
    else if (pwd.length < 8) errors.pwd = 'Mínimo 8 caracteres';
    else if (!hasLetterAndNumber(pwd)) errors.pwd = 'Debe incluir letras y números';

    if (!pwdRepeat) errors.pwdRepeat = 'Confirma tu contraseña';
    else if (pwd !== pwdRepeat) errors.pwdRepeat = 'Las contraseñas no coinciden';

    if (!userType) errors.userType = 'Selecciona un tipo de cuenta';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate() || !userType) return;
    await register({ name: name.trim(), email, password: pwd, userType });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Nombre */}
      <div className="space-y-1.5">
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          Nombre completo
        </label>
        <input
          id="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Roberto González"
          aria-invalid={!!fieldErrors.name}
          aria-describedby={fieldErrors.name ? 'name-error' : undefined}
          className={[
            'w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400',
            'outline-none transition-colors focus:ring-2 focus:ring-[#185FA5]/20',
            fieldErrors.name
              ? 'border-red-400 focus:border-red-400'
              : 'border-gray-300 focus:border-[#185FA5]',
          ].join(' ')}
        />
        {fieldErrors.name && (
          <p id="name-error" className="text-xs text-red-500">{fieldErrors.name}</p>
        )}
      </div>

      {/* Email */}
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
          Correo electrónico
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@correo.cl"
          aria-invalid={!!fieldErrors.email}
          aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          className={[
            'w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400',
            'outline-none transition-colors focus:ring-2 focus:ring-[#185FA5]/20',
            fieldErrors.email
              ? 'border-red-400 focus:border-red-400'
              : 'border-gray-300 focus:border-[#185FA5]',
          ].join(' ')}
        />
        {fieldErrors.email && (
          <p id="email-error" className="text-xs text-red-500">{fieldErrors.email}</p>
        )}
      </div>

      {/* Tipo de cuenta */}
      <div className="space-y-1.5">
        <label htmlFor="userType" className="block text-sm font-medium text-gray-700">
          Tipo de cuenta
        </label>
        <select
          id="userType"
          value={userType}
          onChange={(e) => setUserType(e.target.value as UserType | '')}
          aria-invalid={!!fieldErrors.userType}
          aria-describedby={fieldErrors.userType ? 'usertype-error' : undefined}
          className={[
            'w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-900 bg-white',
            'outline-none transition-colors focus:ring-2 focus:ring-[#185FA5]/20',
            fieldErrors.userType
              ? 'border-red-400 focus:border-red-400'
              : 'border-gray-300 focus:border-[#185FA5]',
          ].join(' ')}
        >
          <option value="" disabled>Seleccionar...</option>
          <option value="proveedor">Proveedor</option>
          <option value="comprador">Comprador</option>
        </select>
        {fieldErrors.userType && (
          <p id="usertype-error" className="text-xs text-red-500">{fieldErrors.userType}</p>
        )}
      </div>

      {/* Contraseña */}
      <div className="space-y-1.5">
        <label htmlFor="pwd" className="block text-sm font-medium text-gray-700">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="pwd"
            type={showPwd ? 'text' : 'password'}
            autoComplete="new-password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            placeholder="••••••••"
            aria-invalid={!!fieldErrors.pwd}
            aria-describedby={fieldErrors.pwd ? 'pwd-error' : undefined}
            className={[
              'w-full rounded-lg border px-3.5 py-2.5 pr-10 text-sm text-gray-900 placeholder-gray-400',
              'outline-none transition-colors focus:ring-2 focus:ring-[#185FA5]/20',
              fieldErrors.pwd
                ? 'border-red-400 focus:border-red-400'
                : 'border-gray-300 focus:border-[#185FA5]',
            ].join(' ')}
          />
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            aria-label={showPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {fieldErrors.pwd && (
          <p id="pwd-error" className="text-xs text-red-500">{fieldErrors.pwd}</p>
        )}
      </div>

      {/* Confirmar contraseña */}
      <div className="space-y-1.5">
        <label htmlFor="pwdRepeat" className="block text-sm font-medium text-gray-700">
          Confirmar contraseña
        </label>
        <div className="relative">
          <input
            id="pwdRepeat"
            type={showPwdRepeat ? 'text' : 'password'}
            autoComplete="new-password"
            value={pwdRepeat}
            onChange={(e) => setPwdRepeat(e.target.value)}
            placeholder="••••••••"
            aria-invalid={!!fieldErrors.pwdRepeat}
            aria-describedby={fieldErrors.pwdRepeat ? 'pwdrepeat-error' : undefined}
            className={[
              'w-full rounded-lg border px-3.5 py-2.5 pr-10 text-sm text-gray-900 placeholder-gray-400',
              'outline-none transition-colors focus:ring-2 focus:ring-[#185FA5]/20',
              fieldErrors.pwdRepeat
                ? 'border-red-400 focus:border-red-400'
                : 'border-gray-300 focus:border-[#185FA5]',
            ].join(' ')}
          />
          <button
            type="button"
            onClick={() => setShowPwdRepeat((v) => !v)}
            aria-label={showPwdRepeat ? 'Ocultar confirmación' : 'Mostrar confirmación'}
            className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            {showPwdRepeat ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {fieldErrors.pwdRepeat && (
          <p id="pwdrepeat-error" className="text-xs text-red-500">{fieldErrors.pwdRepeat}</p>
        )}
      </div>

      {/* API error */}
      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-200"
        >
          {error}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading}
        className={[
          'w-full rounded-lg bg-[#185FA5] px-4 py-2.5 text-sm font-semibold text-white',
          'transition-all active:scale-[0.98] active:-translate-y-[1px]',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#185FA5]',
          isLoading ? 'cursor-not-allowed opacity-70' : 'hover:bg-[#14518e]',
        ].join(' ')}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Creando cuenta...
          </span>
        ) : (
          'Crear cuenta'
        )}
      </button>

      <p className="text-center text-sm text-gray-500">
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="font-medium text-[#185FA5] hover:underline">
          Iniciar sesión
        </Link>
      </p>
    </form>
  );
}
