import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isValidEmail, readJson, apiError } from '@/lib/api-utils';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body || !isValidEmail(body.email)) return apiError('Некорректная ссылка восстановления.', 400);

  if (
    typeof body.token !== 'string' ||
    !/^[a-f0-9]{64}$/.test(body.token) ||
    typeof body.password !== 'string' ||
    body.password.length < 12 ||
    body.password.length > 128
  ) {
    return apiError('Ссылка или новый пароль некорректны. Пароль должен содержать не менее 12 символов.', 400);
  }

  const email = body.email.trim().toLowerCase();
  const tokenHash = createHash('sha256').update(body.token).digest('hex');
  const user = await prisma.user.findFirst({
    where: {
      email,
      role: 'SUPER_ADMIN',
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { gt: new Date() }
    },
    select: { id: true }
  });

  if (!user) return apiError('Ссылка восстановления недействительна или срок её действия истёк.', 400);

  const passwordHash = await bcrypt.hash(body.password, 12);
  const updateResult = await prisma.user.updateMany({
    where: {
      id: user.id,
      role: 'SUPER_ADMIN',
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { gt: new Date() }
    },
    data: {
      password: passwordHash,
      passwordResetTokenHash: null,
      passwordResetExpires: null,
      passwordResetRequestedAt: null,
      sessionVersion: { increment: 1 }
    }
  });

  if (updateResult.count !== 1) {
    return apiError('Ссылка восстановления уже использована или срок её действия истёк.', 400);
  }

  return NextResponse.json({ message: 'Пароль изменён. Теперь войдите с новым паролем.' });
}
