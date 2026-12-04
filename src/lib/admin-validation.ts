import { prisma } from '@/lib/prisma';
import { isRecord } from '@/lib/api-utils';

export const ATTRIBUTE_TYPES = ['STRING', 'NUMBER', 'ENUM', 'BOOLEAN'] as const;
export const PRODUCT_STATUSES = ['IN_STOCK', 'ON_ORDER', 'OUT_OF_STOCK'] as const;
export const CATEGORY_THEMES = ['GARDEN', 'ANTIQUE'] as const;

export type AttributeTypeValue = (typeof ATTRIBUTE_TYPES)[number];
export type ProductStatusValue = (typeof PRODUCT_STATUSES)[number];
export type CategoryThemeValue = (typeof CATEGORY_THEMES)[number];

export type NormalizedAttributeValue = {
  attributeId: string;
  valueString: string | null;
  valueNumber: string | null;
  valueBoolean: boolean | null;
};

export class ValidationError extends Error {}

export function requiredString(value: unknown, field: string, maxLength = 200) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new ValidationError(`Поле «${field}» обязательно и должно содержать не более ${maxLength} символов.`);
  }
  return value.trim();
}

export function optionalString(value: unknown, field: string, maxLength = 500) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new ValidationError(`Поле «${field}» должно быть строкой не длиннее ${maxLength} символов.`);
  }
  return value.trim();
}

export function parseCategoryTheme(value: unknown): CategoryThemeValue {
  if (typeof value !== 'string' || !CATEGORY_THEMES.includes(value as CategoryThemeValue)) {
    throw new ValidationError('Тема категории должна быть GARDEN или ANTIQUE.');
  }
  return value as CategoryThemeValue;
}

export function parseAttributeType(value: unknown): AttributeTypeValue {
  if (typeof value !== 'string' || !ATTRIBUTE_TYPES.includes(value as AttributeTypeValue)) {
    throw new ValidationError('Некорректный тип атрибута.');
  }
  return value as AttributeTypeValue;
}

export function parseProductStatus(value: unknown): ProductStatusValue {
  if (typeof value !== 'string' || !PRODUCT_STATUSES.includes(value as ProductStatusValue)) {
    throw new ValidationError('Некорректный статус товара.');
  }
  return value as ProductStatusValue;
}

export function parseOptions(value: unknown, type: AttributeTypeValue): string[] | null {
  if (type !== 'ENUM') return null;
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > 100 ||
    !value.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= 120)
  ) {
    throw new ValidationError('Для атрибута ENUM укажите массив непустых вариантов (от 1 до 100).');
  }
  const options = value.map((item) => item.trim());
  if (new Set(options).size !== options.length) {
    throw new ValidationError('Варианты ENUM не должны повторяться.');
  }
  return options;
}

export function parsePrice(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  const normalized = typeof value === 'number' ? String(value) : value;
  if (typeof normalized !== 'string' || !/^\d{1,10}(?:\.\d{1,2})?$/.test(normalized)) {
    throw new ValidationError('Цена должна быть неотрицательным числом с точностью до двух знаков.');
  }
  return normalized;
}

export function parseDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new ValidationError('Дата поставки должна быть строкой ISO.');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ValidationError('Указана некорректная дата поставки.');
  return date;
}

export function parseImages(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 30 || !value.every((item) => typeof item === 'string')) {
    throw new ValidationError('Изображения должны быть массивом строк (не более 30 файлов).');
  }
  return value.map((item) => item.trim());
}

export async function normalizeProductAttributes(
  categoryId: string,
  rawValues: unknown
): Promise<NormalizedAttributeValue[]> {
  if (!Array.isArray(rawValues) || rawValues.length > 100) {
    throw new ValidationError('Характеристики должны быть массивом (не более 100 значений).');
  }

  const ids = rawValues.map((value) => {
    if (!isRecord(value)) throw new ValidationError('Некорректная характеристика товара.');
    return requiredString(value.attributeId, 'attributeId', 64);
  });

  if (new Set(ids).size !== ids.length) {
    throw new ValidationError('Один и тот же атрибут нельзя передать дважды.');
  }

  if (ids.length === 0) return [];

  const attributes = await prisma.attribute.findMany({
    where: { id: { in: ids } },
    select: { id: true, categoryId: true, type: true, options: true }
  });

  if (attributes.length !== ids.length) {
    throw new ValidationError('Один или несколько атрибутов не найдены.');
  }

  const byId = new Map(attributes.map((attribute) => [attribute.id, attribute]));

  return rawValues.map((value) => {
    if (!isRecord(value)) throw new ValidationError('Некорректная характеристика товара.');
    const attributeId = requiredString(value.attributeId, 'attributeId', 64);
    const attribute = byId.get(attributeId);
    if (!attribute || attribute.categoryId !== categoryId) {
      throw new ValidationError('Характеристика не принадлежит категории выбранного товара.');
    }

    const hasString = Object.prototype.hasOwnProperty.call(value, 'valueString');
    const hasNumber = Object.prototype.hasOwnProperty.call(value, 'valueNumber');
    const hasBoolean = Object.prototype.hasOwnProperty.call(value, 'valueBoolean');
    const suppliedCount = [hasString, hasNumber, hasBoolean].filter(Boolean).length;
    if (suppliedCount !== 1) {
      throw new ValidationError('Для каждой характеристики нужно передать ровно одно значение.');
    }

    if (attribute.type === 'STRING') {
      if (typeof value.valueString !== 'string' || value.valueString.length > 5000) {
        throw new ValidationError('Значение STRING должно быть строкой.');
      }
      return { attributeId, valueString: value.valueString, valueNumber: null, valueBoolean: null };
    }

    if (attribute.type === 'ENUM') {
      if (typeof value.valueString !== 'string') {
        throw new ValidationError('Значение ENUM должно быть строкой.');
      }
      const options = Array.isArray(attribute.options) ? attribute.options : [];
      if (!options.includes(value.valueString)) {
        throw new ValidationError('Значение ENUM отсутствует среди допустимых вариантов атрибута.');
      }
      return { attributeId, valueString: value.valueString, valueNumber: null, valueBoolean: null };
    }

    if (attribute.type === 'NUMBER') {
      const numberValue = value.valueNumber;
      const normalized = typeof numberValue === 'number' ? String(numberValue) : numberValue;
      if (
        typeof normalized !== 'string' ||
        !/^-?\d{1,10}(?:\.\d{1,4})?$/.test(normalized)
      ) {
        throw new ValidationError('Значение NUMBER должно быть числом с точностью до четырёх знаков.');
      }
      return { attributeId, valueString: null, valueNumber: normalized, valueBoolean: null };
    }

    if (attribute.type === 'BOOLEAN') {
      if (typeof value.valueBoolean !== 'boolean') {
        throw new ValidationError('Значение BOOLEAN должно быть true или false.');
      }
      return { attributeId, valueString: null, valueNumber: null, valueBoolean: value.valueBoolean };
    }

    throw new ValidationError('Неизвестный тип характеристики.');
  });
}
