import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, isValidSlug, readJson } from '@/lib/api-utils';
import { CONTENT_ROLES, requireRole } from '@/lib/authz';
import { parseCategoryTheme, requiredString, ValidationError } from '@/lib/admin-validation';

export const runtime = 'nodejs';

export async function GET() {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;

  try {
    const categories = await prisma.category.findMany({
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        _count: { select: { children: true, attributes: true, products: true } }
      },
      orderBy: [{ theme: 'asc' }, { name: 'asc' }]
    });
    return NextResponse.json({ data: categories });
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
    const name = requiredString(body.name, 'name', 120);
    const slug = body.slug;
    if (!isValidSlug(slug)) throw new ValidationError('Slug должен содержать латинские буквы, цифры и дефисы.');
    const theme = parseCategoryTheme(body.theme);
    const parentId = body.parentId === undefined || body.parentId === null || body.parentId === ''
      ? null
      : requiredString(body.parentId, 'parentId', 64);

    if (parentId) {
      const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { id: true } });
      if (!parent) return apiError('Родительская категория не найдена.', 404);
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        theme,
        ...(parentId ? { parent: { connect: { id: parentId } } } : {})
      }
    });

    return NextResponse.json({ data: category }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.message);
    return handleApiError(error);
  }
}
