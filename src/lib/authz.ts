import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import type { AppRole } from '@/auth';

export type CurrentUser = {
  id: string;
  email: string;
  role: AppRole;
  sessionVersion: number;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const sessionUser = session?.user;

  if (!sessionUser?.id) {
    return null;
  }

  // Проверяем актуальную роль и версию сессии в БД, а не доверяем устаревшему JWT.
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      email: true,
      role: true,
      sessionVersion: true
    }
  });

  if (!user || user.sessionVersion !== sessionUser.sessionVersion) {
    return null;
  }

  return user;
}

export async function requireRole(roles: readonly AppRole[]) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Требуется авторизация.' },
        { status: 401 }
      )
    };
  }

  if (!roles.includes(user.role)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Недостаточно прав для выполнения операции.' },
        { status: 403 }
      )
    };
  }

  return { ok: true as const, user };
}

export const CONTENT_ROLES = ['SUPER_ADMIN', 'ADMIN'] as const satisfies readonly AppRole[];
export const SUPER_ADMIN_ONLY = ['SUPER_ADMIN'] as const satisfies readonly AppRole[];
