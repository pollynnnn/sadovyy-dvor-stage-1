export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <section className="w-full max-w-3xl rounded-3xl border border-brand-sage/70 bg-white/70 p-8 shadow-soft sm:p-12">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-brand-green">
          Садовый двор · Волоколамск
        </p>
        <h1 className="mb-5 text-4xl font-semibold leading-tight text-brand-green sm:text-6xl">
          Пространство для сада и вещей с историей
        </h1>
        <p className="max-w-2xl text-base leading-7 text-stone-600 sm:text-lg">
          Основа каталога создана. На следующих этапах здесь появятся разделы садового
          инвентаря, саженцев и антиквариата.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <span className="rounded-full bg-brand-sage/50 px-4 py-2 text-sm text-brand-green">
            Садовый инвентарь
          </span>
          <span className="rounded-full bg-brand-sage/50 px-4 py-2 text-sm text-brand-green">
            Саженцы
          </span>
          <span className="rounded-full bg-brand-gold/20 px-4 py-2 text-sm text-brand-brown">
            Антиквариат
          </span>
        </div>
        <p className="mt-10 border-t border-stone-200 pt-5 text-xs text-stone-400">
          Этап 1 · Инициализация проекта
        </p>
      </section>
    </main>
  );
}
