import { isValidImageUrl, isValidSlug } from '@/lib/api-utils';
import {
  normalizeProductAttributes,
  parseDate,
  parseImages,
  parsePrice,
  parseProductStatus,
  requiredString,
  ValidationError,
  type NormalizedAttributeValue
} from '@/lib/admin-validation';

export type ProductScalars = {
  slug: string;
  categoryId: string;
  name: string;
  description: string;
  price: string | null;
  deliveryDate: Date | null;
  status: 'IN_STOCK' | 'ON_ORDER' | 'OUT_OF_STOCK';
  images: string[];
  mainImage: string;
};

export type ProductPayload = {
  scalars: Partial<ProductScalars>;
  attributes?: NormalizedAttributeValue[];
};

export async function parseProductPayload(
  body: Record<string, unknown>,
  defaultCategoryId?: string
): Promise<ProductPayload> {
  const scalars: Partial<ProductScalars> = {};
  const categoryId =
    body.categoryId === undefined
      ? defaultCategoryId
      : requiredString(body.categoryId, 'categoryId', 64);

  if (categoryId !== undefined) scalars.categoryId = categoryId;

  if (body.slug !== undefined) {
    if (!isValidSlug(body.slug)) throw new ValidationError('Slug должен содержать латинские буквы, цифры и дефисы.');
    scalars.slug = body.slug;
  }
  if (body.name !== undefined) scalars.name = requiredString(body.name, 'name', 180);
  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > 100_000) {
      throw new ValidationError('Описание должно быть строкой не длиннее 100 000 символов.');
    }
    scalars.description = body.description;
  }
  if (body.price !== undefined) scalars.price = parsePrice(body.price);
  if (body.deliveryDate !== undefined) scalars.deliveryDate = parseDate(body.deliveryDate);
  if (body.status !== undefined) scalars.status = parseProductStatus(body.status);
  if (body.images !== undefined) {
    scalars.images = parseImages(body.images);
    if (!scalars.images.every(isValidImageUrl)) {
      throw new ValidationError('Допустимы только локальные пути загруженных изображений или HTTPS-ссылки.');
    }
  }
  if (body.mainImage !== undefined) {
    if (typeof body.mainImage !== 'string' || body.mainImage.length > 1000) {
      throw new ValidationError('Некорректный путь главного изображения.');
    }
    if (body.mainImage && !isValidImageUrl(body.mainImage)) {
      throw new ValidationError('Главное изображение должно иметь локальный путь или HTTPS-ссылку.');
    }
    scalars.mainImage = body.mainImage;
  }

  const images = scalars.images;
  const mainImage = scalars.mainImage;
  if (images && mainImage && !images.includes(mainImage)) {
    throw new ValidationError('Главное изображение должно присутствовать в массиве images.');
  }

  let attributes: NormalizedAttributeValue[] | undefined;
  if (Object.prototype.hasOwnProperty.call(body, 'attributes')) {
    if (!categoryId) throw new ValidationError('Для проверки характеристик требуется categoryId.');
    attributes = await normalizeProductAttributes(categoryId, body.attributes);
  }

  if (Object.keys(scalars).length === 0 && attributes === undefined) {
    throw new ValidationError('Не передано ни одного поля для изменения.');
  }

  return { scalars, attributes };
}

