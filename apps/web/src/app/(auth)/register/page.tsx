import { RegisterForm } from '@/components/auth/RegisterForm';

export const metadata = {
  title: 'Crear cuenta — Licitapp',
};

export default function RegisterPage() {
  return (
    <main className="min-h-[100dvh] bg-[#F1EFE8] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#185FA5]">Licitapp</h1>
          <p className="text-gray-500 mt-1 text-sm">Crea tu cuenta gratuita</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <RegisterForm />
        </div>
      </div>
    </main>
  );
}
