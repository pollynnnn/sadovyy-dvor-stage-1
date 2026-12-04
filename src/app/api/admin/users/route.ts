import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, isValidEmail, readJson } from '@/lib/api-utils';
import { requireRole, SUPER_ADMIN_ONLY } from '@/lib/authz';
import { ValidationError } from '@/lib/admin-validation';

export async function GET() {
  const access = await requireRole(SUPER_ADMIN_ONLY);
  if (!access.ok) return access.response;
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true, createdAt: true, updatedAt: true },
      orderBy: { createdAt: 'asc' }
    });
    return NextResponse.json({ data: users });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  const access = await requireRole(SUPER_ADMIN_ONLY);
  if (!access.ok) return access.response;
  const body = await readJson(request);
  if (!body) return apiError('Некорректное тело запроса.');

  try {
    if (!isValidEmail(body.email)) throw new ValidationError('Укажите корректный email.');
    const email = body.email.trim().toLowerCase();
    const password = body.password;
    if (typeof password !== 'string' || password.length < 12 || password.length > 128) throw new ValidationError('Пароль должен содержать не менее 12 символов.');
    const role = body.role;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') throw new ValidationError('Некорректная роль пользователя.');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, password: passwordHash, role },
      select: { id: true, email: true, role: true, createdAt: true }
    });
    return NextResponse.json({ data: user }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.message);
    return handleApiError(error);
  }
}
