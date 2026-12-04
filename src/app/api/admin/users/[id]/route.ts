import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, isValidEmail, readJson } from '@/lib/api-utils';
import { requireRole, SUPER_ADMIN_ONLY } from '@/lib/authz';
import { ValidationError } from '@/lib/admin-validation';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await requireRole(SUPER_ADMIN_ONLY);
  if (!access.ok) return access.response;
  const { id } = await params;
  const body = await readJson(request);
  if (!body) return apiError('Некорректное тело запроса.');

  try {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return apiError('Пользователь не найден.', 404);

    const data: {
      email?: string;
      role?: 'SUPER_ADMIN' | 'ADMIN';
      password?: string;
      sessionVersion?: { increment: number };
    } = {};

    if (body.email !== undefined) {
      if (!isValidEmail(body.email)) throw new ValidationError('Укажите корректный email.');
      data.email = body.email.trim().toLowerCase();
    }
    if (body.role !== undefined) {
      if (body.role !== 'ADMIN' && body.role !== 'SUPER_ADMIN') throw new ValidationError('Некорректная роль пользователя.');
      if (id === access.user.id && body.role !== 'SUPER_ADMIN') {
        throw new ValidationError('Нельзя снять роль SUPER_ADMIN у собственной учётной записи.');
      }
      data.role = body.role;
    }
    if (body.password !== undefined) {
      const password = body.password;
      if (typeof password !== 'string' || password.length < 12 || password.length > 128) throw new ValidationError('Пароль должен содержать не менее 12 символов.');
      data.password = await bcrypt.hash(password, 12);
      data.sessionVersion = { increment: 1 };
    }

    if (Object.keys(data).length === 0) return apiError('Нет полей для изменения.');
    const user = await prisma.$transaction(
      async (tx) => {
        const latestTarget = await tx.user.findUnique({ where: { id } });
        if (!latestTarget) return null;
        if (latestTarget.role === 'SUPER_ADMIN' && data.role === 'ADMIN') {
          const superAdminCount = await tx.user.count({ where: { role: 'SUPER_ADMIN' } });
          if (superAdminCount <= 1) throw new ValidationError('Нельзя понизить роль последнего SUPER_ADMIN.');
        }
        return tx.user.update({
          where: { id },
          data,
          select: { id: true, email: true, role: true, createdAt: true, updatedAt: true }
        });
      },
      { isolationLevel: 'Serializable' }
    );
    if (!user) return apiError('Пользователь не найден.', 404);
    return NextResponse.json({ data: user });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.message);
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const access = await requireRole(SUPER_ADMIN_ONLY);
  if (!access.ok) return access.response;
  const { id } = await params;

  if (id === access.user.id) return apiError('Нельзя удалить собственную учётную запись.', 409);

  try {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return apiError('Пользователь не найден.', 404);
    const deleted = await prisma.$transaction(
      async (tx) => {
        const latestTarget = await tx.user.findUnique({ where: { id } });
        if (!latestTarget) return false;
        if (latestTarget.role === 'SUPER_ADMIN') {
          const superAdminCount = await tx.user.count({ where: { role: 'SUPER_ADMIN' } });
          if (superAdminCount <= 1) throw new ValidationError('Нельзя удалить последнего SUPER_ADMIN.');
        }
        await tx.user.delete({ where: { id } });
        return true;
      },
      { isolationLevel: 'Serializable' }
    );
    if (!deleted) return apiError('Пользователь не найден.', 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.message, 409);
    return handleApiError(error);
  }
}
