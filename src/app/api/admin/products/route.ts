import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, readJson } from '@/lib/api-utils';
import { CONTENT_ROLES, requireRole } from '@/lib/authz';
import { parseProductPayload } from '@/lib/api-validation';
import { ValidationError } from '@/lib/admin-validation';

export async function GET(request: Request) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get('categoryId') ?? undefined;
  const status = searchParams.get('status') ?? undefined;

  try {
    const products = await prisma.product.findMany({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(status && ['IN_STOCK', 'ON_ORDER', 'OUT_OF_STOCK'].includes(status)
          ? { status: status as 'IN_STOCK' | 'ON_ORDER' | 'OUT_OF_STOCK' }
          : {})
      },
      include: {
        category: { select: { id: true, name: true, slug: true, theme: true } },
        attributes: { include: { attribute: true }, orderBy: { attribute: { name: 'asc' } } }
      },
      orderBy: { updatedAt: 'desc' }
    });
    return NextResponse.json({ data: products });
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
    const payload = await parseProductPayload(body);
    const { scalars, attributes } = payload;
    if (!scalars.slug || !scalars.categoryId || !scalars.name || scalars.description === undefined) {
      throw new ValidationError('Для создания товара обязательны slug, categoryId, name и description.');
    }

    const category = await prisma.category.findUnique({
      where: { id: scalars.categoryId },
      select: { id: true }
    });
    if (!category) return apiError('Категория не найдена.', 404);

    const effectiveImages = scalars.images ?? [];
    const effectiveMainImage = scalars.mainImage ?? effectiveImages[0] ?? '';
    if (effectiveMainImage && !effectiveImages.includes(effectiveMainImage)) {
      throw new ValidationError('Главное изображение должно присутствовать в массиве images.');
    }

    const product = await prisma.product.create({
      data: {
        slug: scalars.slug,
        name: scalars.name,
        description: scalars.description,
        category: { connect: { id: scalars.categoryId } },
        price: scalars.price ?? null,
        deliveryDate: scalars.deliveryDate ?? null,
        status: scalars.status ?? 'IN_STOCK',
        images: scalars.images ?? [],
        mainImage: effectiveMainImage,
        attributes: {
          create: (attributes ?? []).map((value) => ({
            attribute: { connect: { id: value.attributeId } },
            valueString: value.valueString,
            valueNumber: value.valueNumber,
            valueBoolean: value.valueBoolean
          }))
        }
      },
      include: { category: true, attributes: { include: { attribute: true } } }
    });
    return NextResponse.json({ data: product }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.message);
    return handleApiError(error);
  }
}
