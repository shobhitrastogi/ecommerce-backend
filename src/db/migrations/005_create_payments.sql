CREATE TYPE payment_method AS ENUM ('card', 'bank_transfer', 'wallet');

CREATE TABLE payments (
  id                UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id          UUID           NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id           UUID           NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stripe_payment_id TEXT           NOT NULL UNIQUE,
  amount            NUMERIC(10,2)  NOT NULL CHECK (amount >= 0),
  currency          VARCHAR(10)    NOT NULL DEFAULT 'usd',
  method            payment_method NOT NULL DEFAULT 'card',
  status            payment_status NOT NULL DEFAULT 'unpaid',
  metadata          JSONB          DEFAULT '{}',
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_order_id   ON payments(order_id);
CREATE INDEX idx_payments_stripe_id  ON payments(stripe_payment_id);