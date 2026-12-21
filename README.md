# PawsStore — интернет-магазин зоотоваров

Серверная часть и REST API интернет-магазина PawsStore и клиентское приложение (вёрстка прошлого семестра).

**Вариант 1:** Node.js + Express + MySQL 8 + Prisma ORM + Memcached; облако — TiDB Cloud, Render (Docker), Cloudinary.

## Локальные адреса

[Магазин](http://localhost:5500) · [API](http://localhost:3000/api/health) · [Swagger](http://localhost:3000/api/docs) · [OpenAPI](http://localhost:3000/api/docs.json)

История унаследована от KeyHub. Имена авторов, коммитеров и даты в этой копии заменены при переносе. Даты не отражают фактическое время разработки.

## Возможности API

- **Авторизация (JWT):** регистрация с хешированием пароля (bcrypt), вход, роли `customer` и `admin`.
- **Каталог:** поиск по названию и описанию без учёта регистра, фильтры по цене и рейтингу, сортировка по цене и названию, пагинация. Всё выполняется средствами БД (`WHERE` / `ORDER BY` / `LIMIT` / `OFFSET`).
- **Кэш:** ответы каталога кэшируются в Memcached по query-строке (TTL 90 с); при создании, изменении и удалении товара кэш сбрасывается. Заголовок `X-Cache: HIT | MISS | BYPASS`.
- **Управление товарами (admin):** добавление, изменение, удаление (soft-delete — внешние ключи корзин не ломаются).
- **Корзина:** добавление, изменение количества, удаление позиций; проверка остатка на складе.
- **Промокод:** `SAVE10` — скидка 10% к итогу корзины.

## Быстрый старт (Docker)

Для запуска API нужен [Docker Desktop](https://www.docker.com/products/docker-desktop/).

1. В корне PawsStore выполнить `cd server`. Compose использует отдельный проект `pawsstore` и собственный том MySQL.
2. Создать файл с переменными окружения из шаблона и задать в нём пароли и `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Собрать и запустить контейнеры `app`, `mysql` и `memcached`:
   ```bash
   docker compose up --build
   ```
   При первом запуске контейнер `app` сам применит миграции и наполнит пустую базу тестовыми данными: 16 зоотоваров, промокод SAVE10 и два пользователя.
4. Открыть http://localhost:3000/api/health — ответ `{"status":"ok","db":"ok"}` значит, что всё работает.
   Документация: http://localhost:3000/api/docs

5. В другом терминале из корня проекта запустите `node preview.js` и откройте http://localhost:5500. Статический сервер отдаёт только страницы магазина и ресурсы.

Остановить: `docker compose down`. Данные БД хранятся в именованном volume `mysql_data` и переживают перезапуск. Удалить их вместе с контейнерами: `docker compose down -v`.

### Тестовые пользователи

Создаются при первом запуске (значения берутся из `.env`):

| Роль | Email | Пароль |
|---|---|---|
| admin | `admin@pawsstore.local` | `Admin12345` |
| customer | `customer@pawsstore.local` | `Customer12345` |

Для публикации задайте собственные пароли. В Render адреса сервисов назначаются при развёртывании.

## Локальный запуск без Docker

Нужны Node.js 24 (LTS), MySQL 8 и, по желанию, Memcached.

```bash
cd server
cp .env.example .env        # указать DATABASE_URL своей БД и JWT_SECRET
npm install
npx prisma migrate deploy   # создать таблицы
npm run db:seed             # тестовые данные
npm run dev                 # сервер с автоперезапуском: http://localhost:3000
```

Memcached проще всего запустить в Docker: `docker run -d -p 11211:11211 memcached:1.6-alpine`. Без него API работает напрямую с БД (`X-Cache: BYPASS`).

## Переменные окружения

Все переменные — в `server/.env` (в репозиторий не попадает), шаблон — [`server/.env.example`](server/.env.example).

| Переменная | Обязательна | Описание | Пример |
|---|---|---|---|
| `PORT` | нет | Порт сервера (по умолчанию 3000) | `3000` |
| `DATABASE_URL` | да | Строка подключения к MySQL. В Docker Compose собирается автоматически из `MYSQL_*` | `mysql://user:pass@localhost:3306/pawsstore` |
| `JWT_SECRET` | да | Секрет подписи токенов — длинная случайная строка. Без него сервер не запустится | — |
| `JWT_EXPIRES_IN` | нет | Срок жизни токена (по умолчанию `1d`) | `1d` |
| `CORS_ORIGIN` | нет | Адреса фронтенда через запятую. Пусто — разрешены все (только для разработки) | `https://pawsstore.example.com` |
| `MEMCACHED_SERVERS` | нет | Адрес Memcached `host:port`. Пусто — кэш выключен. В Docker Compose задаётся автоматически | `localhost:11211` |
| `EMBEDDED_MEMCACHED` | нет | `true` — запустить Memcached внутри контейнера API (для хостинга без отдельного сервиса кэша, например Render free) | `true` |
| `CACHE_TTL_SECONDS` | нет | Время жизни кэша каталога в секундах (по умолчанию 90) | `90` |
| `PRISMA_LOG` | нет | `query` — печатать SQL-запросы в лог (видно, что фильтры выполняются в БД) | `query` |
| `SEED_ADMIN_EMAIL` | да* | Email администратора для наполнения БД | `admin@pawsstore.local` |
| `SEED_ADMIN_PASSWORD` | да* | Пароль администратора | — |
| `SEED_CUSTOMER_EMAIL` | да* | Email тестового покупателя | `customer@pawsstore.local` |
| `SEED_CUSTOMER_PASSWORD` | да* | Пароль тестового покупателя | — |
| `MYSQL_ROOT_PASSWORD` | для Docker | Пароль root контейнера MySQL | — |
| `MYSQL_DATABASE` | для Docker | Имя базы в контейнере MySQL | `pawsstore` |
| `MYSQL_USER` | для Docker | Пользователь БД в контейнере MySQL | `pawsstore` |
| `MYSQL_PASSWORD` | для Docker | Его пароль (только буквы и цифры: подставляется в `DATABASE_URL`) | — |
| `APP_PORT` | нет | Порт API на хосте при запуске через Docker Compose | `3000` |

\* нужны для наполнения БД (`npm run db:seed` и первый запуск контейнера).

## Изображения

В комплекте 16 товаров и 48 фотографий с [Pexels](PHOTOS.md). Сид формирует адреса из MEDIA_ORIGIN, RENDER_EXTERNAL_URL или http://localhost:3000. Для Cloudinary задайте CLOUDINARY_URL и запустите из server команду `node scripts/upload-images-to-cloudinary.js` до первого заполнения базы. Для обновления уже загруженных товаров повторите `npm run db:seed` с исходными параметрами пользователей.

## Деплой

| Часть | Где | Как |
|---|---|---|
| База данных | TiDB Cloud (Serverless MySQL) | строка подключения Prisma с `?sslaccept=strict` в `DATABASE_URL` |
| Картинки товаров | Cloudinary | загружаются скриптом `server/scripts/upload-images-to-cloudinary.js` (нужна `CLOUDINARY_URL`), ссылки хранятся в `prisma/data/products.json` |
| API | Render, Docker из `server/Dockerfile` | описан в [`render.yaml`](render.yaml): Render → New → Blueprint → этот репозиторий |
| Фронтенд | Render, статический сайт | тот же `render.yaml`; адрес API подставляется в `js/config.js` при сборке |

При старте контейнер сам применяет миграции к TiDB и наполняет пустую базу. На бесплатном плане Render отдельный сервис Memcached недоступен, поэтому Memcached запускается внутри контейнера API (`EMBEDDED_MEMCACHED=true`); при локальном запуске через Docker Compose это отдельный сервис. CORS разрешён только адресу фронтенда (`CORS_ORIGIN`).

Бесплатный сервис Render засыпает после 15 минут без запросов, поэтому первый запрос после паузы может идти около минуты.

## Эндпоинты

Подробно, с примерами и возможностью отправить запрос — в Swagger (`/api/docs`).

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/api/health` | все | Состояние сервиса и БД |
| POST | `/api/auth/register` | все | Регистрация |
| POST | `/api/auth/login` | все | Вход, выдаёт JWT |
| GET | `/api/auth/me` | токен | Текущий пользователь |
| GET | `/api/products` | все | Каталог: `page`, `limit`, `search`, `min_price`, `max_price`, `min_rating`, `category`, `sort_by` (`price`/`title`), `order` (`asc`/`desc`) |
| GET | `/api/products/:id` | все | Один товар |
| POST | `/api/products` | admin | Добавить товар |
| PATCH | `/api/products/:id` | admin | Изменить товар |
| DELETE | `/api/products/:id` | admin | Удалить товар (soft-delete) |
| GET | `/api/cart` | токен | Моя корзина |
| POST | `/api/cart/items` | токен | Добавить товар в корзину |
| PATCH | `/api/cart/items/:id` | токен | Изменить количество |
| DELETE | `/api/cart/items/:id` | токен | Убрать позицию |
| POST | `/api/cart/apply-promo` | токен | Применить промокод (`SAVE10`) |
| DELETE | `/api/cart/promo` | токен | Убрать промокод |

Токен передаётся в заголовке `Authorization: Bearer <token>`.

Пример ответа каталога:

```json
{
  "items": [{ "id": 1, "title": "Cloud Nap Bed", "price": 29.99, "rating": 4.5, "images": ["…", "…", "…"] }],
  "meta": { "total_items": 16, "total_pages": 2, "current_page": 1, "limit": 12 }
}
```

## Структура проекта

```
.
├── index.html, product.html, cart.html, …   клиентское приложение (HTML/CSS/JS)
├── css/, js/, assets/
└── server/                                    бэкенд
    ├── Dockerfile                             multi-stage сборка, запуск от USER node
    ├── docker-compose.yml                     app + mysql + memcached
    ├── .env.example                           шаблон переменных окружения
    ├── prisma/
    │   ├── schema.prisma                      модели User, Product, Cart, CartItem, PromoCode
    │   ├── migrations/                        миграции БД
    │   ├── seed.js                            тестовые данные
    │   └── data/products.json
    └── src/
        ├── index.js, app.js, start.js         запуск сервера и приложение Express
        ├── routes/, controllers/              эндпоинты
        ├── middleware/                        JWT, роли, валидация, ошибки
        ├── validators/                        схемы проверки входных данных (zod)
        ├── services/catalogCache.js           кэш каталога в Memcached
        └── docs/openapi.js                    спецификация OpenAPI (Swagger)
```

## Git

Git Flow: рабочая ветка `main`, разработка — в `develop` через ветки фич (`feature/auth`, `feature/products-cache`, `feature/cart` и др.), слияние через Pull Request. Сообщения коммитов — в формате [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, `refactor:`).
