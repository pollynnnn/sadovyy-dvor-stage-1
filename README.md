# «Садовый двор» — этапы 1–2

Стартовый проект каталога на Next.js App Router, React, TypeScript, Tailwind CSS, Prisma ORM 7 и PostgreSQL 16. Текущий репозиторий использует Next.js `16.4.6` из `package.json`; этот архив сохраняет фактическую версию проекта, а не первоначальное требование Next.js 14.

## Что реализовано

### Этап 1

- Next.js App Router и React.
- TypeScript в строгом режиме и алиас `@/*` для `src/*`.
- Tailwind CSS с фирменной палитрой проекта.
- PostgreSQL 16 через Docker Compose.
- Prisma ORM 7 с PostgreSQL-драйвером `@prisma/adapter-pg`.
- EAV-схема категорий, атрибутов, товаров и значений характеристик.
- Seed с тестовыми пользователями, категориями, атрибутами и товарами.

### Этап 2

- Auth.js / NextAuth.js v5 (Credentials Provider) — вход по email и паролю.
- JWT-сессии сроком до 8 часов.
- Защищённые страницы `/admin` и `/login` через `src/proxy.ts` (Next.js 16).
- Повторная проверка пользователя, роли и версии сессии из PostgreSQL для каждого защищённого API-запроса.
- API CRUD категорий, атрибутов и товаров.
- EAV-валидация: атрибут должен принадлежать категории товара, а тип значения обязан соответствовать типу атрибута.
- API управления пользователями доступен только `SUPER_ADMIN`.
- Нельзя удалить или понизить роль последнего `SUPER_ADMIN`, а также удалить собственную учётную запись.
- Загрузка JPEG, PNG, WebP и AVIF до 5 МБ в локальное хранилище вне `public`.
- Публичная раздача загруженных изображений через `/api/uploads/...`.
- Локальная email-заглушка для восстановления пароля `SUPER_ADMIN`: одноразовый токен, хеш токена в БД, срок действия 30 минут и cooldown запроса 60 секунд.
- Сброс пароля отзывает ранее созданные JWT-сессии через `sessionVersion`.

## Требования

- Node.js 22.12.0 или новее.
- npm.
- Docker Desktop либо Docker Engine + Docker Compose.

Проверить версии:

```bash
node --version
npm --version
```

## Локальный запуск и обновление с этапа 1

### 1. Обновить рабочую копию

Распакуйте архив поверх копии проекта или замените файлы в своей рабочей ветке после проверки изменений. Не удаляйте существующую базу данных и папку `prisma/migrations`.

### 2. Подготовить переменные окружения

В корне проекта:

```bash
cp .env.example .env
```

В Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Если `.env` уже существует и содержит рабочую строку PostgreSQL, не заменяйте его целиком. Добавьте в него новые переменные из `.env.example`:

```env
AUTH_SECRET="replace-with-a-random-secret-at-least-32-bytes"
AUTH_URL="http://localhost:3000"
APP_URL="http://localhost:3000"
EMAIL_STUB_ENABLED="true"
UPLOAD_DIR="./storage/uploads"
```

Создать секрет можно командой:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Вставьте полученное значение вместо `AUTH_SECRET`. Не коммитьте `.env` и не используйте локальные seed-пароли в production.

### 3. Установить зависимости

```bash
npm install
```

В этап 2 добавлен `next-auth@5.0.0-beta.32`. Команда `npm install` установит пакет и синхронизирует `package-lock.json` с `package.json`. После этой команды файл блокировки можно коммитить. Для первоначальной установки обновлённого архива не используйте `npm ci` до синхронизации lock-файла.

### 4. Применить новую миграцию

PostgreSQL должен быть запущен. Для локального Docker:

```bash
docker compose up -d db
```

Затем:

```bash
npm run db:generate
npm run db:deploy
```

Миграция `20261201120000_auth_and_password_reset` добавляет к `users` поля для восстановления пароля и отзыва JWT-сессий. Существующие пользователи и пароли не удаляются.

Если миграция ещё не применена и вы работаете в локальной dev-базе, можно вместо `db:deploy` выполнить:

```bash
npm run db:migrate -- --name auth_and_password_reset
```

Не запускайте `migrate dev` и `migrate deploy` подряд для одной и той же миграции.

### 5. Запустить приложение

```bash
npm run dev
```

- Главная: <http://localhost:3000>
- Вход: <http://localhost:3000/login>
- Админ-панель: <http://localhost:3000/admin>

Для входа используются seed-пользователи из `.env`:

| Роль | Email по умолчанию | Пароль по умолчанию |
|---|---|---|
| SUPER_ADMIN | `superadmin@sadovydvor.local` | `LocalOnly_SUPER_ADMIN_2026!` |
| ADMIN | `admin@sadovydvor.local` | `LocalOnly_ADMIN_2026!` |

Это только локальные тестовые данные. В production задайте отдельные случайные пароли и отдельный секрет `AUTH_SECRET`.

## API этапа 2

Все перечисленные `/api/admin/*` маршруты требуют действующую сессию. Для CRUD контента разрешены обе роли; управление пользователями — только `SUPER_ADMIN`.

| Метод | Маршрут | Назначение | Доступ |
|---|---|---|---|
| GET, POST | `/api/admin/categories` | Список и создание категорий | ADMIN, SUPER_ADMIN |
| GET, PATCH, DELETE | `/api/admin/categories/:id` | Чтение, изменение, удаление категории | ADMIN, SUPER_ADMIN |
| GET, POST | `/api/admin/attributes` | Список и создание атрибутов | ADMIN, SUPER_ADMIN |
| GET, PATCH, DELETE | `/api/admin/attributes/:id` | Чтение, изменение, удаление атрибута | ADMIN, SUPER_ADMIN |
| GET, POST | `/api/admin/products` | Список и создание товаров | ADMIN, SUPER_ADMIN |
| GET, PATCH, DELETE | `/api/admin/products/:id` | Чтение, изменение, удаление товара | ADMIN, SUPER_ADMIN |
| POST | `/api/admin/upload` | Загрузка одного изображения | ADMIN, SUPER_ADMIN |
| GET | `/api/uploads/:year/:month/:file` | Получение публичного изображения | Публичный |
| GET, POST | `/api/admin/users` | Список и создание пользователей | SUPER_ADMIN |
| PATCH, DELETE | `/api/admin/users/:id` | Изменение и удаление пользователя | SUPER_ADMIN |
| POST | `/api/auth/password/recovery` | Запрос ссылки восстановления | Только локальная заглушка |
| POST | `/api/auth/password/reset` | Установка нового пароля | По одноразовому токену |

### Пример создания товара

```json
{
  "slug": "malina-remontantnaya",
  "categoryId": "ID_КАТЕГОРИИ",
  "name": "Малина ремонтантная",
  "description": "<p>Описание товара</p>",
  "price": "500.00",
  "status": "IN_STOCK",
  "deliveryDate": null,
  "images": ["/api/uploads/2026/12/UUID.webp"],
  "mainImage": "/api/uploads/2026/12/UUID.webp",
  "attributes": [
    { "attributeId": "ID_АТРИБУТА_STRING", "valueString": "Красная" },
    { "attributeId": "ID_АТРИБУТА_NUMBER", "valueNumber": "150" },
    { "attributeId": "ID_АТРИБУТА_BOOLEAN", "valueBoolean": true }
  ]
}
```

`attributes` можно не передавать или передать пустым массивом. Если характеристики переданы, API проверит категорию, тип значения и варианты ENUM.

## Восстановление пароля SUPER_ADMIN

В текущем этапе почтовый транспорт — **локальная заглушка**, не настоящий SMTP.

1. Откройте `/forgot-password`.
2. Введите email seed-пользователя `SUPER_ADMIN`.
3. Откройте терминал, где запущен `npm run dev`.
4. Найдите блок `[САДОВЫЙ ДВОР · EMAIL STUB]` и откройте ссылку.
5. Установите новый пароль длиной не менее 12 символов.

Токен случайный, одноразовый, хранится в БД только в виде SHA-256-хеша и истекает через 30 минут. Повторный запрос разрешён не чаще одного раза в 60 секунд.

В production маршрут восстановления возвращает `503`, пока не подключён настоящий почтовый транспорт. Не включайте email-заглушку на публичном сервере: она выводит ссылку сброса в серверный лог. Подключение SMTP/почтового провайдера и шаблона письма нужно сделать до публичного запуска.

## Хранение изображений на VPS

По умолчанию файлы сохраняются в `./storage/uploads`, но не в `public`. Приложение выдаёт URL вида `/api/uploads/2026/12/<uuid>.webp`.

На VPS настройте постоянный каталог, например `/var/lib/sadovyy-dvor/uploads`, задайте:

```env
UPLOAD_DIR="/var/lib/sadovyy-dvor/uploads"
```

Пользователь, от имени которого работает Node.js, должен иметь право записи в этот каталог. Обязательно включите каталог в резервное копирование. В Docker подключите его как persistent volume.

## Проверки

```bash
npm run typecheck
npm run lint
npm run build
```

Тесты из первого этапа в `src/lib/prisma.test.ts` очищают таблицы тестовой базы перед запуском. Запускайте `npm test` только при корректно настроенном отдельном `.env.test`, указывающем на отдельную тестовую БД, а не на рабочую базу проекта.

## Структура проекта

```text
sadovyy-dvor/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── auth.ts               # конфигурация Auth.js
│   ├── proxy.ts              # защита страниц /admin и /login
│   ├── app/
│   │   ├── admin/
│   │   ├── api/
│   │   │   ├── admin/       # CRUD контента, users, upload
│   │   │   ├── auth/        # NextAuth и восстановление пароля
│   │   │   └── uploads/     # публичная раздача изображений
│   │   ├── forgot-password/
│   │   ├── login/
│   │   ├── reset-password/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/auth/
│   ├── generated/prisma/    # генерируется Prisma CLI
│   ├── lib/
│   │   ├── authz.ts
│   │   ├── admin-validation.ts
│   │   ├── api-utils.ts
│   │   ├── api-validation.ts
│   │   ├── password-reset-email.ts
│   │   └── prisma.ts
│   └── types/next-auth.d.ts
├── storage/uploads/         # пользовательские файлы, не коммитятся
├── .env.example
├── eslint.config.mjs
├── package.json
├── package-lock.json
└── prisma.config.ts
```

## Ограничения текущего этапа

- Интерфейс CRUD-форм и редактор TipTap будут созданы на этапе 5. Сейчас подготовлены серверные API и базовая страница `/admin`.
- Для восстановления пароля пока работает только локальная email-заглушка. SMTP не подключён.
- Загрузка рассчитана на локальное файловое хранилище VPS. Для нескольких серверных инстансов понадобится общее файловое хранилище.
- Ограничение запросов восстановления реализовано на уровне пользователя через БД; для production также стоит добавить общий rate limit на уровне reverse proxy или Redis.
