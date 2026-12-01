import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '../generated/prisma/client'; 
import { PrismaPg } from '@prisma/adapter-pg'; 
import 'dotenv/config'; 

const connectionString = process.env.DATABASE_URL;
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

describe('Тестирование Базы Данных Садового Двора (EAV)', () => {
  
  // Очищаем тестовую БД перед началом (строго в порядке связей)
  beforeAll(async () => {
    await prisma.productAttributeValue.deleteMany();
    await prisma.product.deleteMany();
    await prisma.attribute.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. Должен создавать пользователей с разными ролями', async () => {
    const superAdmin = await prisma.user.create({
      data: {
        email: 'admin@example.com',
        password: 'hashed_password',
        role: 'SUPER_ADMIN',
      },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'manager@example.com',
        password: 'hashed_password',
        role: 'ADMIN',
      },
    });

    expect(superAdmin.role).toBe('SUPER_ADMIN');
    expect(admin.role).toBe('ADMIN');
  });

  it('2. Должен создавать категорию и динамические атрибуты', async () => {
    const gardenCategory = await prisma.category.create({
      data: {
        name: 'Саженцы',
        slug: 'sazhency',
        theme: 'GARDEN',
      },
    });

    const attributeRemontant = await prisma.attribute.create({
      data: {
        categoryId: gardenCategory.id,
        code: 'remontantnost',
        name: 'Ремонтантность',
        type: 'BOOLEAN', 
      },
    });

    const attributeHeight = await prisma.attribute.create({
      data: {
        categoryId: gardenCategory.id,
        code: 'max_height',
        name: 'Максимальная высота',
        type: 'NUMBER',
        unit: 'см',
      },
    });

    expect(attributeRemontant.type).toBe('BOOLEAN');
    expect(attributeHeight.unit).toBe('см');
  });

  it('3. Должен создавать товар и привязывать к нему EAV-характеристики', async () => {
    const category = await prisma.category.findFirst({ where: { slug: 'sazhency' } });
    const attrRemontant = await prisma.attribute.findFirst({ where: { code: 'remontantnost' } });
    const attrHeight = await prisma.attribute.findFirst({ where: { code: 'max_height' } });

    // Создаем товар (Малина) с обязательным полем slug
    const product = await prisma.product.create({
      data: {
        categoryId: category!.id,
        name: 'Малина Ремонтантная',
        slug: 'malina-remontantnaya', // Исправлено: добавлен slug
        description: '<p>Отличный сорт</p>',
        price: 500.00,
        status: 'IN_STOCK',
        mainImage: '/images/raspberry.jpg',
        images: ['/images/raspberry-1.jpg', '/images/raspberry-2.jpg'],
      },
    });

    await prisma.productAttributeValue.createMany({
      data: [
        {
          productId: product.id,
          attributeId: attrRemontant!.id,
          valueBoolean: true, // Да, ремонтантная
        },
        {
          productId: product.id,
          attributeId: attrHeight!.id,
          valueNumber: 150, // 150 см
        },
      ],
    });

    expect(product.price?.toNumber()).toBe(500);
    expect(product.images.length).toBe(2);
  });

  it('4. Должен возвращать товар вместе с его характеристиками (JOIN)', async () => {
    const productWithAttrs = await prisma.product.findFirst({
      where: { name: 'Малина Ремонтантная' },
      include: {
        attributes: { // Исправлено: в вашей схеме связь называется attributes
          include: {
            attribute: true, 
          },
        },
      },
    });

    expect(productWithAttrs).toBeDefined();
    expect(productWithAttrs?.attributes.length).toBe(2); // Исправлено: attributes

    // Находим атрибут "Ремонтантность" в результатах
    const remontantValue = productWithAttrs?.attributes.find(
      (v) => v.attribute.code === 'remontantnost'
    );
    
    expect(remontantValue?.valueBoolean).toBe(true);
    expect(remontantValue?.attribute.name).toBe('Ремонтантность');

    // Проверяем числовой атрибут (высоту) с учетом Decimal
    const heightValue = productWithAttrs?.attributes.find(
      (v) => v.attribute.code === 'max_height'
    );
    expect(heightValue?.valueNumber?.toNumber()).toBe(150);
  });

  it('5. Должен скрывать товар, если он не в наличии и нет даты поставки', async () => {
    const category = await prisma.category.findFirst();
    
    await prisma.product.create({
      data: {
        categoryId: category!.id,
        name: 'Лопата штыковая',
        slug: 'lopata-shtykovaya',
        description: 'Обычная штыковая лопата', // <-- ДОБАВЛЕНО: обязательное поле
        status: 'OUT_OF_STOCK',
        deliveryDate: null, 
      },
    });

    // Имитируем запрос для каталога
    const availableProducts = await prisma.product.findMany({
      where: {
        OR: [
          { status: 'IN_STOCK' },
          { status: 'OUT_OF_STOCK', deliveryDate: { not: null } } 
        ]
      }
    });

    // Лопата не должна попасть в выборку
    const shovel = availableProducts.find(p => p.name === 'Лопата штыковая');
    expect(shovel).toBeUndefined();
  });
});