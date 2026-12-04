'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';

export function ResetPasswordForm({ email, token }: { email: string; token: string }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (password !== confirmPassword) {
      setError('Пароли не совпадают.');
      return;
    }
    if (!email || !token) {
      setError('В ссылке отсутствуют данные восстановления. Запросите новую ссылку.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, password })
      });
      const result: { message?: string; error?: string } = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'Не удалось изменить пароль.');
        return;
      }
      setMessage(result.message ?? 'Пароль изменён.');
      setPassword('');
      setConfirmPassword('');
    } catch {
      setError('Не удалось отправить запрос. Попробуйте ещё раз.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="new-password" className="mb-2 block text-sm font-medium text-stone-700">Новый пароль</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-sage/60"
          />
          <p className="mt-1 text-xs text-stone-500">Не менее 12 символов.</p>
        </div>
        <div>
          <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium text-stone-700">Повторите пароль</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-sage/60"
          />
        </div>
        {message ? <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{message}</p> : null}
        {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        <button
          type="submit"
          disabled={isLoading || !email || !token}
          className="w-full rounded-xl bg-brand-green px-5 py-3 font-semibold text-white transition hover:bg-brand-green/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Сохраняем…' : 'Изменить пароль'}
        </button>
      </form>
      {message ? <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-brand-green hover:underline">Перейти ко входу</Link> : null}
    </>
  );
}
