import { NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, readJson } from '@/lib/api-utils';
import { CONTENT_ROLES, requireRole } from '@/lib/authz';
import { parseAttributeType, parseOptions, optionalString, requiredString, ValidationError } from '@/lib/admin-validation';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const { id } = await params;
  try {
    const attribute = await prisma.attribute.findUnique({
      where: { id },
      include: { category: true, _count: { select: { values: true } } }
    });
    if (!attribute) return apiError('Атрибут не найден.', 404);
    return NextResponse.json({ data: attribute });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const { id } = await params;
  const body = await readJson(request);
  if (!body) return apiError('Некорректное тело запроса.');

  try {
    const current = await prisma.attribute.findUnique({ where: { id }, include: { _count: { select: { values: true } } } });
    if (!current) return apiError('Атрибут не найден.', 404);

    const categoryId = body.categoryId === undefined ? current.categoryId : requiredString(body.categoryId, 'categoryId', 64);
    const code = body.code === undefined ? current.code : requiredString(body.code, 'code', 80);
    if (!/^[a-z][a-z0-9_]*$/.test(code)) throw new ValidationError('Код атрибута должен быть в snake_case латиницей.');
    const name = body.name === undefined ? current.name : requiredString(body.name, 'name', 120);
    const type = body.type === undefined ? current.type : parseAttributeType(body.type);
    const unit = body.unit === undefined ? current.unit : (optionalString(body.unit, 'unit', 32) ?? null);
    const rawOptions = body.options === undefined ? current.options : body.options;
    const options = parseOptions(rawOptions, type);

    if (categoryId !== current.categoryId || type !== current.type || body.options !== undefined) {
      if (current._count.values > 0) {
        return apiError('Нельзя менять категорию, тип или варианты атрибута, пока он используется товарами.', 409);
      }
    }

    if (categoryId !== current.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
      if (!category) return apiError('Категория не найдена.', 404);
    }

    const attribute = await prisma.attribute.update({
      where: { id },
      data: {
        category: { connect: { id: categoryId } },
        code,
        name,
        type,
        unit,
        options: options === null ? Prisma.DbNull : options
      }
    });
    return NextResponse.json({ data: attribute });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.message);
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const { id } = await params;
  try {
    const attribute = await prisma.attribute.findUnique({ where: { id }, include: { _count: { select: { values: true } } } });
    if (!attribute) return apiError('Атрибут не найден.', 404);
    if (attribute._count.values > 0) return apiError('Нельзя удалить атрибут, который используется в характеристиках товаров.', 409);
    await prisma.attribute.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
