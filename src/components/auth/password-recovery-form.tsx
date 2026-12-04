'use client';

import { useState, type FormEvent } from 'react';

export function PasswordRecoveryForm() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/password/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const result: { message?: string; error?: string } = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'Не удалось создать ссылку восстановления.');
        return;
      }
      setMessage(result.message ?? 'Проверьте почту или термин сервера разработки.');
    } catch {
      setError('Не удалось отправить запрос. Попробуйте ещё раз.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="recovery-email" className="mb-2 block text-sm font-medium text-stone-700">
          Email SUPER_ADMIN
        </label>
        <input
          id="recovery-email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-sage/60"
          placeholder="superadmin@example.com"
        />
      </div>
      {message ? <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{message}</p> : null}
      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-xl bg-brand-green px-5 py-3 font-semibold text-white transition hover:bg-brand-green/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? 'Создаём ссылку…' : 'Получить ссылку'}
      </button>
    </form>
  );
}
