import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('Не задана переменная DATABASE_URL. Скопируйте .env.example в .env.');
}

const requiredEnv = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Не задана переменная ${key}. Проверьте файл .env.`);
  }
  return value;
};

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

type AttributeSeed = {
  code: string;
  name: string;
  type: 'STRING' | 'NUMBER' | 'ENUM' | 'BOOLEAN';
  unit?: string;
  options?: string[];
};

async function upsertAttribute(categoryId: string, seed: AttributeSeed) {
  return prisma.attribute.upsert({
    where: {
      categoryId_code: {
        categoryId,
        code: seed.code
      }
    },
    update: {
      name: seed.name,
      type: seed.type,
      unit: seed.unit ?? null,
      options: seed.options
    },
    create: {
      categoryId,
      code: seed.code,
      name: seed.name,
      type: seed.type,
      unit: seed.unit,
      options: seed.options
    }
  });
}

async function upsertProductAttribute(
  productId: string,
  attributeId: string,
  value: { valueString?: string; valueNumber?: number; valueBoolean?: boolean }
) {
  return prisma.productAttributeValue.upsert({
    where: {
      productId_attributeId: { productId, attributeId }
    },
    update: {
      valueString: value.valueString ?? null,
      valueNumber: value.valueNumber ?? null,
      valueBoolean: value.valueBoolean ?? null
    },
    create: {
      productId,
      attributeId,
      valueString: value.valueString,
      valueNumber: value.valueNumber,
      valueBoolean: value.valueBoolean
    }
  });
}

async function main() {
  const superAdminEmail = requiredEnv('SEED_SUPER_ADMIN_EMAIL').toLowerCase();
  const superAdminPassword = requiredEnv('SEED_SUPER_ADMIN_PASSWORD');
  const adminEmail = requiredEnv('SEED_ADMIN_EMAIL').toLowerCase();
  const adminPassword = requiredEnv('SEED_ADMIN_PASSWORD');

  if (superAdminPassword.length < 12 || adminPassword.length < 12) {
    throw new Error('Пароли seed-пользователей должны содержать не менее 12 символов.');
  }

  const superAdminHash = await bcrypt.hash(superAdminPassword, 12);
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: { password: superAdminHash, role: 'SUPER_ADMIN' },
    create: { email: superAdminEmail, password: superAdminHash, role: 'SUPER_ADMIN' }
  });

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { password: adminHash, role: 'ADMIN' },
    create: { email: adminEmail, password: adminHash, role: 'ADMIN' }
  });

  // Основные разделы каталога и их подкатегории.
  const gardenRoot = await prisma.category.upsert({
    where: { slug: 'sadovyy-dvor' },
    update: { name: 'Садовый двор', theme: 'GARDEN', parentId: null },
    create: { name: 'Садовый двор', slug: 'sadovyy-dvor', theme: 'GARDEN' }
  });

  const toolsCategory = await prisma.category.upsert({
    where: { slug: 'instrumenty' },
    update: { name: 'Садовый инвентарь', theme: 'GARDEN', parentId: gardenRoot.id },
    create: {
      name: 'Садовый инвентарь',
      slug: 'instrumenty',
      theme: 'GARDEN',
      parentId: gardenRoot.id
    }
  });

  const seedlingsCategory = await prisma.category.upsert({
    where: { slug: 'sazhentsy' },
    update: { name: 'Саженцы', theme: 'GARDEN', parentId: gardenRoot.id },
    create: {
      name: 'Саженцы',
      slug: 'sazhentsy',
      theme: 'GARDEN',
      parentId: gardenRoot.id
    }
  });

  const antiqueRoot = await prisma.category.upsert({
    where: { slug: 'antikvariat' },
    update: { name: 'Антиквариат', theme: 'ANTIQUE', parentId: null },
    create: { name: 'Антиквариат', slug: 'antikvariat', theme: 'ANTIQUE' }
  });

  const furnitureCategory = await prisma.category.upsert({
    where: { slug: 'mebel' },
    update: { name: 'Мебель', theme: 'ANTIQUE', parentId: antiqueRoot.id },
    create: {
      name: 'Мебель',
      slug: 'mebel',
      theme: 'ANTIQUE',
      parentId: antiqueRoot.id
    }
  });

  const decorCategory = await prisma.category.upsert({
    where: { slug: 'predmety-interera' },
    update: { name: 'Предметы интерьера', theme: 'ANTIQUE', parentId: antiqueRoot.id },
    create: {
      name: 'Предметы интерьера',
      slug: 'predmety-interera',
      theme: 'ANTIQUE',
      parentId: antiqueRoot.id
    }
  });

  // Атрибуты хранятся отдельно для каждой категории (EAV).
  const toolMaterial = await upsertAttribute(toolsCategory.id, {
    code: 'material', name: 'Материал', type: 'STRING'
  });
  const toolHandleLength = await upsertAttribute(toolsCategory.id, {
    code: 'handle_length', name: 'Длина черенка', type: 'NUMBER', unit: 'см'
  });
  const toolPurpose = await upsertAttribute(toolsCategory.id, {
    code: 'purpose', name: 'Назначение', type: 'ENUM',
    options: ['Для перекопки', 'Для обрезки', 'Для рыхления']
  });

  const plantType = await upsertAttribute(seedlingsCategory.id, {
    code: 'plant_type', name: 'Тип растения', type: 'ENUM',
    options: ['Плодовое', 'Декоративное', 'Хвойное']
  });
  const plantHeight = await upsertAttribute(seedlingsCategory.id, {
    code: 'height', name: 'Высота саженца', type: 'NUMBER', unit: 'см'
  });

  const furnitureMaterial = await upsertAttribute(furnitureCategory.id, {
    code: 'material', name: 'Материал', type: 'STRING'
  });
  const furniturePeriod = await upsertAttribute(furnitureCategory.id, {
    code: 'period', name: 'Период изготовления', type: 'STRING'
  });
  const furnitureCondition = await upsertAttribute(furnitureCategory.id, {
    code: 'condition', name: 'Состояние', type: 'ENUM',
    options: ['Отличное', 'Хорошее', 'Требует реставрации']
  });

  const decorMaterial = await upsertAttribute(decorCategory.id, {
    code: 'material', name: 'Материал', type: 'STRING'
  });
  const decorIsRestored = await upsertAttribute(decorCategory.id, {
    code: 'is_restored', name: 'Реставрировался', type: 'BOOLEAN'
  });

  // Тестовые товары. Поля images/mainImage намеренно пустые — фотографии добавляются вручную.
  const shovel = await prisma.product.upsert({
    where: { slug: 'lopata-shtykovaya-dachnaya' },
    update: {
      categoryId: toolsCategory.id,
      name: 'Лопата штыковая «Дачная»',
      description: '<p>Универсальная штыковая лопата для садовых и земляных работ.</p>',
      price: '1290.00',
      status: 'IN_STOCK',
      deliveryDate: null
    },
    create: {
      slug: 'lopata-shtykovaya-dachnaya',
      categoryId: toolsCategory.id,
      name: 'Лопата штыковая «Дачная»',
      description: '<p>Универсальная штыковая лопата для садовых и земляных работ.</p>',
      price: '1290.00',
      status: 'IN_STOCK'
    }
  });

  const pruner = await prisma.product.upsert({
    where: { slug: 'sekator-sadovyy-kompaktnyy' },
    update: {
      categoryId: toolsCategory.id,
      name: 'Секатор садовый компактный',
      description: '<p>Компактный секатор для ухода за кустарниками и небольшими ветвями.</p>',
      price: '850.00',
      status: 'IN_STOCK',
      deliveryDate: null
    },
    create: {
      slug: 'sekator-sadovyy-kompaktnyy',
      categoryId: toolsCategory.id,
      name: 'Секатор садовый компактный',
      description: '<p>Компактный секатор для ухода за кустарниками и небольшими ветвями.</p>',
      price: '850.00',
      status: 'IN_STOCK'
    }
  });

  const appleTree = await prisma.product.upsert({
    where: { slug: 'sazhenets-yabloni-antonovka' },
    update: {
      categoryId: seedlingsCategory.id,
      name: 'Саженец яблони «Антоновка»',
      description: '<p>Плодовый саженец яблони популярного зимнего сорта.</p>',
      price: '950.00',
      status: 'ON_ORDER',
      deliveryDate: new Date('2027-02-15T09:00:00.000Z')
    },
    create: {
      slug: 'sazhenets-yabloni-antonovka',
      categoryId: seedlingsCategory.id,
      name: 'Саженец яблони «Антоновка»',
      description: '<p>Плодовый саженец яблони популярного зимнего сорта.</p>',
      price: '950.00',
      status: 'ON_ORDER',
      deliveryDate: new Date('2027-02-15T09:00:00.000Z')
    }
  });

  const cabinet = await prisma.product.upsert({
    where: { slug: 'antikvarnyy-komod' },
    update: {
      categoryId: furnitureCategory.id,
      name: 'Антикварный комод',
      description: '<p>Тестовая позиция для раздела антиквариата. Подробности уточняются.</p>',
      price: '28500.00',
      status: 'OUT_OF_STOCK',
      deliveryDate: null
    },
    create: {
      slug: 'antikvarnyy-komod',
      categoryId: furnitureCategory.id,
      name: 'Антикварный комод',
      description: '<p>Тестовая позиция для раздела антиквариата. Подробности уточняются.</p>',
      price: '28500.00',
      status: 'OUT_OF_STOCK'
    }
  });

  const lantern = await prisma.product.upsert({
    where: { slug: 'sadovyy-fonar-chugunnyy' },
    update: {
      categoryId: decorCategory.id,
      name: 'Садовый фонарь чугунный',
      description: '<p>Декоративный фонарь для сада и загородного участка.</p>',
      price: '7600.00',
      status: 'IN_STOCK',
      deliveryDate: null
    },
    create: {
      slug: 'sadovyy-fonar-chugunnyy',
      categoryId: decorCategory.id,
      name: 'Садовый фонарь чугунный',
      description: '<p>Декоративный фонарь для сада и загородного участка.</p>',
      price: '7600.00',
      status: 'IN_STOCK'
    }
  });

  await Promise.all([
    upsertProductAttribute(shovel.id, toolMaterial.id, { valueString: 'Сталь, дерево' }),
    upsertProductAttribute(shovel.id, toolHandleLength.id, { valueNumber: 120 }),
    upsertProductAttribute(shovel.id, toolPurpose.id, { valueString: 'Для перекопки' }),
    upsertProductAttribute(pruner.id, toolMaterial.id, { valueString: 'Сталь, пластик' }),
    upsertProductAttribute(pruner.id, toolPurpose.id, { valueString: 'Для обрезки' }),
    upsertProductAttribute(appleTree.id, plantType.id, { valueString: 'Плодовое' }),
    upsertProductAttribute(appleTree.id, plantHeight.id, { valueNumber: 80 }),
    upsertProductAttribute(cabinet.id, furnitureMaterial.id, { valueString: 'Массив дерева' }),
    upsertProductAttribute(cabinet.id, furniturePeriod.id, { valueString: 'Середина XX века (тест)' }),
    upsertProductAttribute(cabinet.id, furnitureCondition.id, { valueString: 'Хорошее' }),
    upsertProductAttribute(lantern.id, decorMaterial.id, { valueString: 'Чугун' }),
    upsertProductAttribute(lantern.id, decorIsRestored.id, { valueBoolean: false })
  ]);

  console.info('Seed завершён: пользователи, категории, атрибуты и товары созданы.');
}

main()
  .catch((error: unknown) => {
    console.error('Ошибка выполнения seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
