import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isValidEmail, readJson } from '@/lib/api-utils';
import { sendPasswordResetEmail } from '@/lib/password-reset-email';

export const runtime = 'nodejs';

const GENERIC_RESPONSE = {
  message: 'Если адрес принадлежит SUPER_ADMIN, инструкция по восстановлению будет отправлена.'
};

export async function POST(request: Request) {
  // Заглушка работает только локально. В production сначала нужно настроить настоящий email-транспорт.
  if (process.env.NODE_ENV === 'production' || process.env.EMAIL_STUB_ENABLED !== 'true') {
    return NextResponse.json(
      { error: 'Восстановление пароля пока не настроено: требуется подключить почтовый сервис.' },
      { status: 503 }
    );
  }

  const body = await readJson(request);
  if (!body || !isValidEmail(body.email)) {
    return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
  }

  const email = body.email.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: { email, role: 'SUPER_ADMIN' },
    select: { id: true, email: true, passwordResetRequestedAt: true }
  });

  if (!user) return NextResponse.json(GENERIC_RESPONSE, { status: 202 });

  const now = new Date();
  const lastRequest = user.passwordResetRequestedAt?.getTime() ?? 0;
  if (now.getTime() - lastRequest < 60_000) {
    return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
  }

  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const baseUrl = (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const resetUrl = new URL('/reset-password', baseUrl);
  resetUrl.searchParams.set('token', token);
  resetUrl.searchParams.set('email', email);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: new Date(now.getTime() + 30 * 60 * 1000),
      passwordResetRequestedAt: now
    }
  });

  try {
    await sendPasswordResetEmail({ email, resetUrl: resetUrl.toString() });
  } catch (error) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetTokenHash: null,
        passwordResetExpires: null,
        passwordResetRequestedAt: null
      }
    });
    console.error('[PASSWORD RESET EMAIL]', error);
    return NextResponse.json(
      { error: 'Не удалось подготовить письмо. Проверьте конфигурацию почты.' },
      { status: 503 }
    );
  }

  return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
}
