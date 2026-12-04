import type { Metadata } from 'next';
import Link from 'next/link';
import { SignInForm } from '@/components/auth/sign-in-form';

export const metadata: Metadata = {
  title: 'Вход в админ-панель',
  robots: { index: false, follow: false }
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-brand-sage/70 bg-white/90 p-7 shadow-soft sm:p-9">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-brand-green">Садовый двор · управление</p>
        <h1 className="mb-2 text-3xl font-semibold text-brand-green">Вход в систему</h1>
        <p className="mb-7 text-sm leading-6 text-stone-600">Войдите под учётной записью администратора.</p>
        <SignInForm />
        <div className="mt-6 border-t border-stone-200 pt-5 text-center">
          <Link href="/forgot-password" className="text-sm font-medium text-brand-green hover:underline">
            Забыли пароль SUPER_ADMIN?
          </Link>
        </div>
        <Link href="/" className="mt-4 block text-center text-xs text-stone-500 hover:text-brand-green">
          Вернуться на главную
        </Link>
      </section>
    </main>
  );
}
