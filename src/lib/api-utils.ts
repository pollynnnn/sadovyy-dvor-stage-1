import { NextResponse } from 'next/server';

export type JsonRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function readJson(request: Request): Promise<JsonRecord | null> {
  try {
    const value: unknown = await request.json();
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(error: unknown) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';

  if (code === 'P2002') {
    return apiError('Запись с такими уникальными значениями уже существует.', 409);
  }
  if (code === 'P2003' || code === 'P2014') {
    return apiError('Операция нарушает связи между записями. Проверьте связанные данные.', 409);
  }
  if (code === 'P2025') {
    return apiError('Запись не найдена.', 404);
  }
  if (code === 'P2034') {
    return apiError('Параллельное изменение данных. Повторите операцию.', 409);
  }

  console.error('[API]', error);
  return apiError('Внутренняя ошибка сервера.', 500);
}

export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  );
}

export function isValidSlug(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 120 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

export function isValidImageUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1000) return false;
  return (
    value.startsWith('/api/uploads/') ||
    value.startsWith('/images/') ||
    value.startsWith('https://')
  );
}
