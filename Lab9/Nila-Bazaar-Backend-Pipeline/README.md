# Nila Bazaar - Backend (NestJS) - Complete Request Pipeline

Extended from the Authentication/Roles lab. This version adds the **complete Nest request
pipeline**: middleware, guards, interceptors, pipes and exception filters.
No database: data is kept in memory and resets on restart.

## Run

```bash
npm install
npm run setup:env     # creates .env with two random JWT secrets
npm run start:dev
```

API: http://localhost:3000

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
