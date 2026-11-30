# «Садовый двор» — этап 1

Стартовый проект каталога на Next.js App Router, React, TypeScript, Tailwind CSS, Prisma ORM и PostgreSQL 16.

## Что уже настроено

- Next.js 14 App Router и React 18.
- TypeScript в строгом режиме и алиас `@/*` для `src/*`.
- Tailwind CSS с фирменной палитрой проекта.
- Базовая конфигурация shadcn/ui (`components.json`) и утилита `cn()`.
- PostgreSQL 16 через Docker Compose.
- Prisma ORM 7 с PostgreSQL-драйвером и конфигурацией `prisma.config.ts`.
- EAV-схема: категории, атрибуты с типами и значениями, товары.
- Seed: два пользователя с ролями, дерево категорий, атрибуты и пять тестовых товаров.
- Базовая App Router-страница, layout и метаданные.

## Требования

- Node.js 22.12.0 или новее в поддерживаемой LTS-ветке.
- npm.
- Docker Desktop либо Docker Engine + Docker Compose (для запуска локальной БД).

Проверить Node.js:

```bash
node --version
npm --version
```

## Локальный запуск

### 1. Подготовить переменные окружения

В корне проекта:

```bash
cp .env.example .env
```

В Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Файл `.env` уже содержит параметры для локальной базы в Docker и тестовых пользователей. Это только локальные данные для разработки. Перед любым развёртыванием замените пароли, адреса электронной почты и строку подключения.

### 2. Запустить PostgreSQL 16

```bash
docker compose up -d db
```

Проверить состояние контейнера:

```bash
docker compose ps
```

### 3. Установить зависимости

```bash
npm install
```

### 4. Сгенерировать Prisma Client

```bash
npm run db:generate
```

### 5. Создать и применить первую миграцию

```bash
npm run db:migrate -- --name init
```

Команда создаст папку `prisma/migrations`, применит миграцию к локальной БД и сгенерирует Prisma Client.

### 6. Заполнить БД тестовыми данными

```bash
npm run db:seed
```

Seed идемпотентен: повторный запуск обновляет тестовые записи по уникальным email, slug и связке категории с кодом атрибута, а не создаёт их копии.

### 7. Запустить Next.js

```bash
npm run dev
```

Откройте <http://localhost:3000>.

## Тестовые учётные записи

Пользователи создаются из переменных `.env`:

| Роль | Email по умолчанию | Пароль по умолчанию |
|---|---|---|
| SUPER_ADMIN | `superadmin@sadovydvor.local` | `LocalOnly_SUPER_ADMIN_2026!` |
| ADMIN | `admin@sadovydvor.local` | `LocalOnly_ADMIN_2026!` |

В базе хранится bcrypt-хеш пароля. Эти учётные данные предназначены только для локального тестирования. Не используйте их на сервере и не публикуйте `.env`.

## Полезные команды

```bash
npm run dev               # локальный режим разработки
npm run build             # production-сборка Next.js
npm run start             # запуск production-сборки
npm run lint              # ESLint
npm run typecheck         # проверка TypeScript
npm run db:generate       # генерация Prisma Client
npm run db:migrate        # миграция в режиме разработки
npm run db:deploy         # применение готовых миграций
npm run db:seed           # тестовые данные
npm run db:studio         # Prisma Studio
```

Остановить контейнер PostgreSQL:

```bash
docker compose down
```

Остановить контейнер и удалить локальный том БД (все локальные данные будут потеряны):

```bash
docker compose down -v
```

## Структура проекта

```text
sadovyy-dvor/
├── prisma/
│   ├── migrations/             # появится после первой миграции
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── generated/prisma/       # генерируется Prisma CLI, не коммитится
│   └── lib/
│       ├── prisma.ts
│       └── utils.ts
├── .env.example
├── components.json
├── docker-compose.yml
├── next.config.js
├── package.json
├── prisma.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## Решения по модели данных

1. `Product.slug` добавлен сверх исходного списка полей: он понадобится для адресов детальных страниц товара и SEO URL.
2. В `User.password` хранится bcrypt-хеш; исходный пароль в БД не записывается.
3. Числовое EAV-значение хранится в `Decimal(14,4)`, чтобы не накапливать ошибки двоичной арифметики.
4. Тип значения EAV проверяется прикладной логикой: для `NUMBER` используется `valueNumber`, для `BOOLEAN` — `valueBoolean`, для `STRING` и `ENUM` — `valueString`. На следующем этапе при разработке API нужно также проверять, что атрибут действительно принадлежит категории товара.
5. Внешние ключи не позволяют удалить категорию, у которой есть товары (`onDelete: Restrict`); атрибуты категории удаляются каскадно, если нет связанных значений. Удаление используемых атрибутов ограничено (`Restrict`).
6. Для `images` и `mainImage` в тестовых данных оставлены пустые значения — реальные изображения будут загружаться вручную на следующих этапах.

## Важное замечание о версии Next.js

Ветка Next.js 14 зафиксирована по вашему техническому заданию на последнем релизе `14.2.35`. Однако Next.js 14 уже не входит в список поддерживаемых веток. Это стартовый scaffold для локальной проверки требований, но не рекомендация выводить его в публичный production в таком виде. Перед публикацией нужно согласовать переход на поддерживаемую ветку Next.js и повторно проверить совместимость зависимостей и сборку.
