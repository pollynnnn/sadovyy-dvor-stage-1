import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/authz';
import { SignOutButton } from '@/components/auth/sign-out-button';

export const metadata: Metadata = {
  title: 'Админ-панель',
  robots: { index: false, follow: false }
};

const sections = [
  { title: 'Товары', description: 'API для создания и редактирования карточек товаров.', endpoint: '/api/admin/products' },
  { title: 'Категории', description: 'Дерево категорий, родительские связи и темы каталога.', endpoint: '/api/admin/categories' },
  { title: 'Атрибуты', description: 'EAV-характеристики и варианты ENUM для категорий.', endpoint: '/api/admin/attributes' }
];

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <main className="min-h-screen px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex flex-wrap items-start justify-between gap-5 rounded-3xl border border-brand-sage/70 bg-white/80 p-6 shadow-soft sm:p-8">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-brand-green">Садовый двор</p>
            <h1 className="mb-2 text-3xl font-semibold text-brand-green sm:text-4xl">Панель управления</h1>
            <p className="text-sm text-stone-600">Вы вошли как {user.email}</p>
            <span className="mt-3 inline-flex rounded-full bg-brand-sage/50 px-3 py-1 text-xs font-semibold text-brand-green">
              {user.role === 'SUPER_ADMIN' ? 'Суперадминистратор' : 'Администратор'}
            </span>
          </div>
          <SignOutButton />
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          {sections.map((section) => (
            <article key={section.title} className="rounded-2xl border border-stone-200 bg-white/80 p-6">
              <h2 className="mb-2 text-xl font-semibold text-brand-green">{section.title}</h2>
              <p className="mb-5 min-h-12 text-sm leading-6 text-stone-600">{section.description}</p>
              <code className="break-all rounded-lg bg-stone-100 px-2 py-1 text-xs text-stone-700">{section.endpoint}</code>
            </article>
          ))}
        </section>

        {user.role === 'SUPER_ADMIN' ? (
          <section className="mt-4 rounded-2xl border border-brand-gold/50 bg-white/80 p-6">
            <h2 className="mb-2 text-xl font-semibold text-brand-plum">Управление пользователями</h2>
            <p className="mb-4 text-sm text-stone-600">Этот раздел и соответствующий API доступны только SUPER_ADMIN.</p>
            <code className="rounded-lg bg-stone-100 px-2 py-1 text-xs text-stone-700">/api/admin/users</code>
          </section>
        ) : null}

        <p className="mt-8 text-sm text-stone-500">
          Интерфейс управления товарами, категориями и атрибутами будет разработан на этапе 5. Сейчас доступны защищённые API этапа 2.
        </p>
        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-brand-green hover:underline">← На главную</Link>
      </div>
    </main>
  );
}
