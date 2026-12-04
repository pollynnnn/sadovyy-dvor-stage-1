import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { NextResponse } from 'next/server';
import { CONTENT_ROLES, requireRole } from '@/lib/authz';
import { apiError } from '@/lib/api-utils';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

type DetectedImage = { extension: 'jpg' | 'png' | 'webp' | 'avif'; contentType: string };

function detectImage(buffer: Buffer): DetectedImage | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: 'jpg', contentType: 'image/jpeg' };
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { extension: 'png', contentType: 'image/png' };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { extension: 'webp', contentType: 'image/webp' };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 4, 8) === 'ftyp' &&
    (buffer.includes(Buffer.from('avif')) || buffer.includes(Buffer.from('avis')))
  ) {
    return { extension: 'avif', contentType: 'image/avif' };
  }
  return null;
}

export async function POST(request: Request) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return apiError('Ожидается multipart/form-data с файлом file.');
  }

  const file = formData.get('file');
  if (!(file instanceof File)) return apiError('Файл не передан.');
  if (file.size < 1 || file.size > MAX_FILE_SIZE) {
    return apiError('Размер изображения должен быть от 1 байта до 5 МБ.', 413);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImage(buffer);
  if (!detected) return apiError('Формат файла не поддерживается. Используйте JPEG, PNG, WebP или AVIF.', 415);

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const fileName = `${randomUUID()}.${detected.extension}`;
  const relativePath = join(year, month, fileName);
  const uploadRoot = resolve(process.env.UPLOAD_DIR ?? join(process.cwd(), 'storage', 'uploads'));
  const absolutePath = resolve(uploadRoot, relativePath);

  if (!absolutePath.startsWith(`${uploadRoot}${sep}`)) {
    return apiError('Некорректный путь хранения файла.', 400);
  }

  try {
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, buffer, { flag: 'wx' });
    const urlPath = relative(uploadRoot, absolutePath).split(sep).map(encodeURIComponent).join('/');
    return NextResponse.json(
      { data: { url: `/api/uploads/${urlPath}`, contentType: detected.contentType, size: buffer.byteLength } },
      { status: 201 }
    );
  } catch (error) {
    console.error('[UPLOAD]', error);
    return apiError('Не удалось сохранить изображение. Проверьте права на папку хранения.', 500);
  }
}
