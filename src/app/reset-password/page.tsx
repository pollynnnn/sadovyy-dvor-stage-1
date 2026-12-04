import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const metadata: Metadata = {
  title: 'Новый пароль',
  robots: { index: false, follow: false }
};

type PageProps = {
  searchParams: Promise<{ email?: string; token?: string }>;
};

export default async function ResetPasswordPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-brand-sage/70 bg-white/90 p-7 shadow-soft sm:p-9">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-brand-green">Садовый двор</p>
        <h1 className="mb-3 text-3xl font-semibold text-brand-green">Новый пароль</h1>
        <p className="mb-7 text-sm leading-6 text-stone-600">Придумайте новый пароль длиной не менее 12 символов.</p>
        <ResetPasswordForm email={params.email ?? ''} token={params.token ?? ''} />
        <Link href="/login" className="mt-6 block text-center text-sm font-medium text-brand-green hover:underline">Вернуться ко входу</Link>
      </section>
    </main>
  );
}
