import { NextResponse } from 'next/server';
import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError, readJson } from '@/lib/api-utils';
import { CONTENT_ROLES, requireRole } from '@/lib/authz';
import { parseProductPayload } from '@/lib/api-validation';
import { ValidationError } from '@/lib/admin-validation';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const access = await requireRole(CONTENT_ROLES);
  if (!access.ok) return access.response;
  const { id } = await params;
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        attributes: { include: { attribute: true }, orderBy: { attribute: { name: 'asc' } } }
      }
    });
    if (!product) return apiError('Товар не найден.', 404);
    return NextResponse.json({ data: product });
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
    const current = await prisma.product.findUnique({
      where: { id },
      include: { attributes: { select: { attributeId: true } } }
    });
    if (!current) return apiError('Товар не найден.', 404);

    const payload = await parseProductPayload(body, current.categoryId);
    const targetCategoryId = payload.scalars.categoryId ?? current.categoryId;
    const categoryChanged = targetCategoryId !== current.categoryId;
    if (categoryChanged && current.attributes.length > 0 && payload.attributes === undefined) {
      throw new ValidationError('При смене категории нужно передать новый массив attributes или сначала удалить старые характеристики.');
    }

    const data: Prisma.ProductUpdateInput = {};
    const { scalars } = payload;
    if (scalars.slug !== undefined) data.slug = scalars.slug;
    if (scalars.name !== undefined) data.name = scalars.name;
    if (scalars.description !== undefined) data.description = scalars.description;
    if (scalars.categoryId !== undefined) data.category = { connect: { id: scalars.categoryId } };
    if (scalars.price !== undefined) data.price = scalars.price;
    if (scalars.deliveryDate !== undefined) data.deliveryDate = scalars.deliveryDate;
    if (scalars.status !== undefined) data.status = scalars.status;
    if (scalars.images !== undefined) {
      data.images = scalars.images;
      if (scalars.mainImage === undefined && !scalars.images.includes(current.mainImage)) {
        data.mainImage = scalars.images[0] ?? '';
      }
    }
    if (scalars.mainImage !== undefined) data.mainImage = scalars.mainImage;
    const effectiveImages = scalars.images ?? current.images;
    const effectiveMainImage = scalars.mainImage ?? (data.mainImage as string | undefined) ?? current.mainImage;
    if (effectiveMainImage && !effectiveImages.includes(effectiveMainImage)) {
      throw new ValidationError('Главное изображение должно присутствовать в массиве images.');
    }
    if (payload.attributes !== undefined) {
      data.attributes = {
        deleteMany: {},
        create: payload.attributes.map((value) => ({
          attribute: { connect: { id: value.attributeId } },
          valueString: value.valueString,
          valueNumber: value.valueNumber,
          valueBoolean: value.valueBoolean
        }))
      };
    }

    const product = await prisma.product.update({
      where: { id },
      data,
      include: { category: true, attributes: { include: { attribute: true } } }
    });
    return NextResponse.json({ data: product });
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
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
