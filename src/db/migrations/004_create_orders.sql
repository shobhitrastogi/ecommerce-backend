CREATE TYPE order_status   AS ENUM ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled');
CREATE TYPE payment_status AS ENUM ('unpaid', 'paid', 'refunded', 'failed');

CREATE TABLE orders (
  id               UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID           NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status           order_status   NOT NULL DEFAULT 'pending',
  payment_status   payment_status NOT NULL DEFAULT 'unpaid',
  total_amount     NUMERIC(10,2)  NOT NULL CHECK (total_amount >= 0),
  stripe_payment_id TEXT,
  shipping_address JSONB          NOT NULL DEFAULT '{}',
  notes            TEXT,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
  id          UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    UUID           NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  UUID           NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity    INTEGER        NOT NULL CHECK (quantity > 0),
  unit_price  NUMERIC(10,2)  NOT NULL CHECK (unit_price >= 0),
  created_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_user_id   ON orders(user_id);
CREATE INDEX idx_orders_status    ON orders(status);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);