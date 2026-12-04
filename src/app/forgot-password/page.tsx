import type { Metadata } from 'next';
import Link from 'next/link';
import { PasswordRecoveryForm } from '@/components/auth/password-recovery-form';

export const metadata: Metadata = {
  title: 'Восстановление пароля',
  robots: { index: false, follow: false }
};

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-brand-sage/70 bg-white/90 p-7 shadow-soft sm:p-9">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-brand-green">Садовый двор</p>
        <h1 className="mb-3 text-3xl font-semibold text-brand-green">Восстановление доступа</h1>
        <p className="mb-7 text-sm leading-6 text-stone-600">
          Введите email учётной записи SUPER_ADMIN. В локальной разработке ссылка появится в терминале, где запущен Next.js.
        </p>
        <PasswordRecoveryForm />
        <Link href="/login" className="mt-6 block text-center text-sm font-medium text-brand-green hover:underline">Вернуться ко входу</Link>
      </section>
    </main>
  );
}
