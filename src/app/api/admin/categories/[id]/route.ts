import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, isValidSlug, readJson } from '@/lib/api-utils';
import { CONTENT_ROLES, requireRole } from '@/lib/authz';
import { parseCategoryTheme, requiredString, ValidationError } from '@/lib/admin-validation';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const { id } = await params;

  try {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: { select: { id: true, name: true, slug: true } },
        attributes: { orderBy: { name: 'asc' } },
        _count: { select: { products: true } }
      }
    });
    if (!category) return apiError('Категория не найдена.', 404);
    return NextResponse.json({ data: category });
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
    const current = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
    if (!current) return apiError('Категория не найдена.', 404);

    const data: {
      name?: string;
      slug?: string;
      theme?: 'GARDEN' | 'ANTIQUE';
      parent?: { connect: { id: string } } | { disconnect: true };
    } = {};

    if (body.name !== undefined) data.name = requiredString(body.name, 'name', 120);
    if (body.slug !== undefined) {
      if (!isValidSlug(body.slug)) throw new ValidationError('Некорректный slug.');
      data.slug = body.slug;
    }
    if (body.theme !== undefined) data.theme = parseCategoryTheme(body.theme);

    if (body.parentId !== undefined) {
      const parentId = body.parentId === null || body.parentId === '' ? null : requiredString(body.parentId, 'parentId', 64);
      if (parentId === id) throw new ValidationError('Категория не может быть родителем самой себе.');
      if (parentId) {
        let parent = await prisma.category.findUnique({ where: { id: parentId }, select: { id: true, parentId: true } });
        if (!parent) return apiError('Родительская категория не найдена.', 404);
        let cursor: typeof parent | null = parent;
        while (cursor) {
          if (cursor.id === id) throw new ValidationError('Нельзя переместить категорию внутрь её собственного поддерева.');
          cursor = cursor.parentId
            ? await prisma.category.findUnique({ where: { id: cursor.parentId }, select: { id: true, parentId: true } })
            : null;
        }
        data.parent = { connect: { id: parentId } };
      } else {
        data.parent = { disconnect: true };
      }
    }

    if (Object.keys(data).length === 0) return apiError('Нет полей для изменения.');
    const category = await prisma.category.update({ where: { id }, data });
    return NextResponse.json({ data: category });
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
    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { children: true, attributes: true, products: true } } }
    });
    if (!category) return apiError('Категория не найдена.', 404);
    if (category._count.children || category._count.attributes || category._count.products) {
      return apiError('Нельзя удалить категорию, пока в ней есть подкатегории, атрибуты или товары.', 409);
    }
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
