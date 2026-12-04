import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, readJson } from '@/lib/api-utils';
import { CONTENT_ROLES, requireRole } from '@/lib/authz';
import {
  parseAttributeType,
  parseOptions,
  optionalString,
  requiredString,
  ValidationError
} from '@/lib/admin-validation';

export async function GET(request: Request) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get('categoryId') ?? undefined;

  try {
    const attributes = await prisma.attribute.findMany({
      where: categoryId ? { categoryId } : undefined,
      include: {
        category: { select: { id: true, name: true, slug: true, theme: true } },
        _count: { select: { values: true } }
      },
      orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }]
    });
    return NextResponse.json({ data: attributes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const body = await readJson(request);
  if (!body) return apiError('Некорректное тело запроса.');

  try {
    const categoryId = requiredString(body.categoryId, 'categoryId', 64);
    const code = requiredString(body.code, 'code', 80);
    if (!/^[a-z][a-z0-9_]*$/.test(code)) throw new ValidationError('Код атрибута должен быть в snake_case латиницей.');
    const name = requiredString(body.name, 'name', 120);
    const type = parseAttributeType(body.type);
    const unit = optionalString(body.unit, 'unit', 32) ?? null;
    const options = parseOptions(body.options, type);

    const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
    if (!category) return apiError('Категория не найдена.', 404);

    const attribute = await prisma.attribute.create({
      data: { category: { connect: { id: categoryId } }, code, name, type, unit, options: options ?? undefined }
    });
    return NextResponse.json({ data: attribute }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.message);
    return handleApiError(error);
  }
}
