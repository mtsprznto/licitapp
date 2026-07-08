'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginForm() {
  const { login, isLoading, error } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function validate(): boolean {
    const errors: FieldErrors = {};
    if (!email) errors.email = 'El email es requerido';
    else if (!isValidEmail(email)) errors.email = 'Ingresa un email válido';
    if (!password) errors.password = 'La contraseña es requerida';
    else if (password.length < 8) errors.password = 'Mínimo 8 caracteres';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    await login(email, password);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
          <p id="email-error" className="text-xs text-red-500">
            {fieldErrors.email}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            aria-invalid={!!fieldErrors.password}
            aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            className={[
              'w-full rounded-lg border px-3.5 py-2.5 pr-10 text-sm text-gray-900 placeholder-gray-400',
              'outline-none transition-colors focus:ring-2 focus:ring-[#185FA5]/20',
              fieldErrors.password
                ? 'border-red-400 focus:border-red-400'
                : 'border-gray-300 focus:border-[#185FA5]',
            ].join(' ')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {fieldErrors.password && (
          <p id="password-error" className="text-xs text-red-500">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {/* API error */}
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-200">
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
          isLoading ? 'cursor-not-allowed opacity-70' : 'hover:bg-[#1451891]',
        ].join(' ')}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Iniciando sesión...
          </span>
        ) : (
          'Iniciar sesión'
        )}
      </button>

      <p className="text-center text-sm text-gray-500">
        ¿No tienes cuenta?{' '}
        <Link href="/register" className="font-medium text-[#185FA5] hover:underline">
          Registrarse
        </Link>
      </p>
    </form>
  );
}
