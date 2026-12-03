import { MigrationInterface, QueryRunner } from 'typeorm';

// Creates all 7 tables (same as database/schema.sql).
// up()   = what happens on  npm run db:migrate
// down() = what happens on  npm run db:migrate:revert
export class InitialSchema1733200000000 implements MigrationInterface {
  name = 'InitialSchema1733200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const statements = [
    `CREATE TABLE users (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(60)  NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    phone         VARCHAR(20)  NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(10)  NOT NULL CHECK (role IN ('admin', 'seller', 'customer')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
)`,
    `CREATE TABLE sessions (
    id                 UUID PRIMARY KEY,
    user_id            INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash VARCHAR(100),
    expires_at         BIGINT      NOT NULL DEFAULT 0,   -- milliseconds since 1970 (same as Date.now())
    revoked            BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
    `CREATE INDEX idx_sessions_user ON sessions(user_id)`,
    `CREATE TABLE products (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    seller_id   INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(80)  NOT NULL,
    category    VARCHAR(40)  NOT NULL,
    city        VARCHAR(60)  NOT NULL,
    price       INTEGER      NOT NULL CHECK (price >= 0),
    stock       INTEGER      NOT NULL DEFAULT 1 CHECK (stock >= 0),
    rating      NUMERIC(2,1) NOT NULL DEFAULT 0,
    description VARCHAR(500) NOT NULL,
    emoji       VARCHAR(10)  NOT NULL DEFAULT '🎁'
)`,
    `CREATE INDEX idx_products_category ON products(LOWER(category))`,
    `CREATE TABLE cart_items (
    user_id    INTEGER NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (user_id, product_id)
)`,
    `CREATE TABLE orders (
    id         INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 1001) PRIMARY KEY,
    user_id    INTEGER      NOT NULL REFERENCES users(id),
    name       VARCHAR(60)  NOT NULL,
    phone      VARCHAR(20)  NOT NULL,
    address    VARCHAR(200) NOT NULL,
    city       VARCHAR(60)  NOT NULL,
    zip        VARCHAR(10),
    payment    VARCHAR(10)  NOT NULL CHECK (payment IN ('cod', 'jazz', 'easy', 'card')),
    subtotal   INTEGER      NOT NULL,
    discount   INTEGER      NOT NULL DEFAULT 0,
    total      INTEGER      NOT NULL,
    status     VARCHAR(20)  NOT NULL DEFAULT 'Placed',
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
)`,
    `CREATE INDEX idx_orders_user ON orders(user_id)`,
    `CREATE TABLE order_items (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id   INTEGER      NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER      REFERENCES products(id) ON DELETE SET NULL,
    name       VARCHAR(80)  NOT NULL,
    category   VARCHAR(40)  NOT NULL,
    emoji      VARCHAR(10)  NOT NULL,
    price      INTEGER      NOT NULL,
    quantity   INTEGER      NOT NULL CHECK (quantity > 0),
    line_total INTEGER      NOT NULL
)`,
    `CREATE INDEX idx_order_items_order ON order_items(order_id)`,
    `CREATE TABLE reviews (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id  INTEGER      NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id     INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    user_name   VARCHAR(60)  NOT NULL,
    rating      INTEGER      NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     VARCHAR(500) NOT NULL,
    review_date DATE         NOT NULL DEFAULT CURRENT_DATE
)`,
    `CREATE INDEX idx_reviews_product ON reviews(product_id)`,
    ];
    for (const sql of statements) {
      await queryRunner.query(sql);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // drop in reverse order (tables that depend on others go first)
    for (const table of ['order_items', 'orders', 'reviews', 'cart_items', 'products', 'sessions', 'users']) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table} CASCADE`);
    }
  }
}
