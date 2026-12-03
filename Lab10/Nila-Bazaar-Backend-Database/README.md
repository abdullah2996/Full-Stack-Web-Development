# Nila Bazaar - Backend (NestJS) - Complete Request Pipeline

Extended from the Authentication/Roles lab. This version keeps the **complete Nest request
pipeline** (middleware, guards, interceptors, pipes, exception filters) and now stores all data in
**PostgreSQL** (managed with **pgAdmin 4**) using TypeORM. Data stays after a restart.

## Setup and run (in order)

1. **Install** Node.js 20+ and PostgreSQL (pgAdmin 4 comes with the installer). Remember the `postgres` password.
2. **Create the database** in pgAdmin 4: Servers -> PostgreSQL -> right click *Databases* -> Create -> Database -> name `nila_bazaar` -> Save.
3. **Install packages**: `npm install`
4. **Create .env**: `npm run setup:env`, then open `.env` and set `DB_PASSWORD` to your postgres password.
5. **Check the connection**: `npm run db:check` (connection OK, the 7 tables show MISSING because they are not created yet).
6. **Create the tables**: `npm run db:migrate`
7. **Insert the demo data**: `npm run db:seed` (3 accounts, 10 products, 5 reviews)
8. **Check again**: `npm run db:check` -> all 7 tables OK with row counts, `Database is ready`.
9. **Run**: `npm run start:dev`
10. **See it in pgAdmin**: right click `nila_bazaar` -> Refresh, then Schemas -> public -> Tables -> right click a table -> View/Edit Data -> All Rows.

API: http://localhost:3000

### Database commands

| Command | What it does |
|---|---|
| `npm run db:check` | tests the connection, lists the 7 tables with row counts, shows which migrations ran |
| `npm run db:migrate` | runs migrations that have not run yet (creates the tables) |
| `npm run db:migrate:show` | lists migrations: `[X]` = already run, `[ ]` = pending |
| `npm run db:migrate:revert` | undoes the last migration (drops the tables it created, data is lost) |
| `npm run db:seed` | inserts the demo data into empty tables (safe to run twice, it skips tables that have rows) |

To start again from zero: `npm run db:migrate:revert`, then `npm run db:migrate`, then `npm run db:seed`.

**Alternative without migrations:** open `database/schema.sql` in pgAdmin (Query Tool -> F5). It builds the same
tables, but it drops them first. Use *either* the migration *or* schema.sql, not both. Then run `npm run db:seed`.

## Database

| Table | Purpose |
|---|---|
| users | accounts (admin / seller / customer), bcrypt password hash |
| sessions | login sessions for refresh tokens (revoke on logout) |
| products | product list, `seller_id` -> users |
| cart_items | one row per product in a customer's cart |
| orders, order_items | placed orders; items keep the name/price at purchase time |
| reviews | product reviews |

Code: `src/database/entities/*.entity.ts` (table mapping), `src/database/database.module.ts`
(connection), `src/database/seed.ts` (demo data, run with `npm run db:seed`).
The tables are created by the migration `src/database/migrations/1733200000000-InitialSchema.ts` (`database/schema.sql` is the same thing as plain SQL).
Settings for the app and the migration commands are in `src/database/data-source.ts`.
Placing an order and posting a review use database transactions.

## The request pipeline

```
Incoming request
   |
   v
1. MIDDLEWARE        RequestLoggerMiddleware        logs  POST /orders -> 201 (12ms)
   |
   v
2. GUARDS            JwtAccessGuard   (authentication: is the token valid?)
                     RolesGuard       (authorization: is the role allowed?)
   |
   v
3. INTERCEPTOR (before)   LoggingInterceptor, ResponseInterceptor
   |
   v
4. PIPES             ValidationPipe + DTOs   (checks body and query)
                     PositiveIdPipe          (checks :id params)
   |
   v
5. CONTROLLER  ->  SERVICE                      the real work
   |
   v
6. INTERCEPTOR (after)    ResponseInterceptor wraps the result as { success, path, data, timestamp }
   |
   v
Response

If anything throws an error in stages 2-5:
7. EXCEPTION FILTER  AllExceptionsFilter   ->  { success:false, statusCode, message, path, timestamp }
```

| Stage | File | Registered in |
|---|---|---|
| Middleware | `src/common/middleware/request-logger.middleware.ts` | `app.module.ts` (`configure()`) |
| Guard: token | `src/auth/guards/jwt-access.guard.ts` | `auth.module.ts` (`APP_GUARD`) |
| Guard: role | `src/common/guards/roles.guard.ts` | `auth.module.ts` (`APP_GUARD`) |
| Decorators for guards | `src/common/public.decorator.ts`, `roles.decorator.ts` | on controllers |
| Interceptor: logging | `src/common/interceptors/logging.interceptor.ts` | `app.module.ts` (`APP_INTERCEPTOR`) |
| Interceptor: response shape | `src/common/interceptors/response.interceptor.ts` | `app.module.ts` (`APP_INTERCEPTOR`) |
| Pipe: validation | `ValidationPipe` + `dto/*.dto.ts` in each module | `src/configure-app.ts` |
| Pipe: id | `src/common/pipes/positive-id.pipe.ts` | on `@Param('id', PositiveIdPipe)` |
| Exception filter | `src/common/filters/all-exceptions.filter.ts` | `app.module.ts` (`APP_FILTER`) |

Every route needs a token unless it is marked `@Public()`. `@Roles(...)` limits which roles can use it.
Watch the terminal while you call the API: you can see the middleware, interceptor before/after and
the filter lines in the order above.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@nilabazaar.pk | Admin@12345 |
| Seller | seller@nilabazaar.pk | Seller@12345 |
| Customer | customer@nilabazaar.pk | Customer@12345 |

## Endpoints

| Method | URL | Access |
|---|---|---|
| POST | /auth/signup | open (role: customer or seller) |
| POST | /auth/login | open |
| POST | /auth/refresh | open (needs refreshToken) |
| GET | /auth/me | any logged-in user |
| POST | /auth/logout | any logged-in user |
| GET | /products, /products/:id | open |
| POST | /products | seller, admin |
| PUT, DELETE | /products/:id | seller (own products only), admin |
| GET, DELETE | /cart | customer |
| POST | /cart/items | customer |
| PATCH, DELETE | /cart/items/:productId | customer |
| POST | /orders | customer |
| GET | /orders, /orders/:id | customer (own), admin (all) |
| GET | /reviews, /reviews/summary | open |
| POST | /reviews | customer |

## Try each stage (Postman or curl)

Login first and copy the `accessToken` from `data.tokens`:
```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"customer@nilabazaar.pk","password":"Customer@12345"}'
```

| What you test | Request | Result | Stage that stops it |
|---|---|---|---|
| Success | `GET /products` | 200, `{ success:true, data:[...] }` | interceptor wraps it |
| No token | `GET /cart` | 401 | guard (JwtAccessGuard) |
| Wrong role | customer calls `POST /products` | 403 | guard (RolesGuard) |
| Bad body | `POST /cart/items` with `{"productId":1,"quantity":50}` | 400 "quantity must not be greater than 10" | ValidationPipe |
| Extra field | `POST /cart/items` with `{"productId":1,"isAdmin":true}` | 400 "property isAdmin should not exist" | ValidationPipe (whitelist) |
| Bad id | `GET /products/abc` | 400 "ID must be a positive integer" | PositiveIdPipe |
| Missing item | `GET /products/999` | 404 | service, then exception filter |
| Not your product | seller 2 edits another seller's product | 403 | service, then exception filter |

Send the token as the header `Authorization: Bearer <accessToken>`. The access token lasts
15 minutes; get a new one with `POST /auth/refresh` and `{ "refreshToken": "..." }`.

## Note for the frontend

Every successful response is now wrapped: the real data is inside `data`, so a page that reads
the products list uses `response.data`.
