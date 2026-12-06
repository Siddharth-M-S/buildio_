-- Deterministic semantic-context scenarios for the connector fixture.
-- Fresh volumes run this after connector-postgres-init.sql. Existing databases:
--   docker exec -i cortex_ai_connector_postgres psql -v ON_ERROR_STOP=1 -U connector_test -d connector_test < docker/connector-postgres-semantic-context.sql

BEGIN;

CREATE TABLE IF NOT EXISTS recommendations (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    shown_at TIMESTAMPTZ NOT NULL,
    UNIQUE (customer_id, product_id, shown_at)
);

CREATE TABLE IF NOT EXISTS recommendation_click_events (
    id SERIAL PRIMARY KEY,
    recommendation_id INTEGER NOT NULL REFERENCES recommendations(id),
    clicked_at TIMESTAMPTZ NOT NULL,
    UNIQUE (recommendation_id, clicked_at)
);

INSERT INTO customers (name, email, city, signed_up_at)
VALUES ('Mira Chen', 'semantic-context-fixture@example.com', 'Seattle', '2026-08-01T09:00:00Z')
ON CONFLICT (email) DO NOTHING;

WITH fixture_orders(placed_at, status, total_cents) AS (VALUES
    ('2026-09-01T09:00:00Z'::timestamptz, 'delivered', 12999),
    ('2026-09-02T09:00:00Z', 'delivered', 8498),
    ('2026-09-03T09:00:00Z', 'delivered', 3499),
    ('2026-09-04T09:00:00Z', 'shipped',   29998),
    ('2026-09-05T09:00:00Z', 'delivered', 1299),
    ('2026-09-06T09:00:00Z', 'delivered', 4999),
    ('2026-09-07T09:00:00Z', 'delivered', 24999),
    ('2026-09-08T09:00:00Z', 'delivered', 28498),
    ('2026-09-09T09:00:00Z', 'delivered', 4999),
    ('2026-09-10T09:00:00Z', 'shipped',   7998),
    ('2026-09-11T09:00:00Z', 'delivered', 2999),
    ('2026-09-12T09:00:00Z', 'cancelled', 59999)
)
INSERT INTO orders (customer_id, status, total_cents, placed_at)
SELECT c.id, f.status, f.total_cents, f.placed_at
FROM customers c
CROSS JOIN fixture_orders f
WHERE c.email = 'semantic-context-fixture@example.com'
  AND NOT EXISTS (
      SELECT 1 FROM orders o
      WHERE o.customer_id = c.id AND o.placed_at = f.placed_at
  );

WITH fixture_items(placed_at, product_name, quantity) AS (VALUES
    ('2026-09-01T09:00:00Z'::timestamptz, 'Mechanical Keyboard', 1),
    ('2026-09-02T09:00:00Z', 'Wireless Mouse', 1),
    ('2026-09-02T09:00:00Z', 'USB-C Hub', 1),
    ('2026-09-03T09:00:00Z', 'USB-C Hub', 1),
    ('2026-09-04T09:00:00Z', 'Noise-Cancelling Headphones', 1),
    ('2026-09-04T09:00:00Z', 'Wireless Mouse', 1),
    ('2026-09-05T09:00:00Z', 'Notebook A5 Dotted', 1),
    ('2026-09-06T09:00:00Z', 'Wireless Mouse', 1),
    ('2026-09-07T09:00:00Z', 'Noise-Cancelling Headphones', 1),
    ('2026-09-08T09:00:00Z', 'Noise-Cancelling Headphones', 1),
    ('2026-09-08T09:00:00Z', 'USB-C Hub', 1),
    ('2026-09-09T09:00:00Z', 'Wireless Mouse', 1),
    ('2026-09-10T09:00:00Z', 'Wireless Mouse', 1),
    ('2026-09-10T09:00:00Z', 'Desk Lamp', 1),
    ('2026-09-11T09:00:00Z', 'Desk Lamp', 1),
    ('2026-09-12T09:00:00Z', 'Standing Desk', 1)
)
INSERT INTO order_items (order_id, product_id, quantity)
SELECT o.id, p.id, f.quantity
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN fixture_items f ON f.placed_at = o.placed_at
JOIN products p ON p.name = f.product_name
WHERE c.email = 'semantic-context-fixture@example.com'
  AND NOT EXISTS (
      SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id
  );

INSERT INTO recommendations (customer_id, product_id, shown_at)
SELECT c.id, p.id, f.shown_at
FROM customers c
CROSS JOIN (VALUES
    ('Noise-Cancelling Headphones', '2026-09-06T12:00:00Z'::timestamptz),
    ('Wireless Mouse', '2026-09-10T12:00:00Z'),
    ('Desk Lamp', '2026-09-11T12:00:00Z')
) AS f(product_name, shown_at)
JOIN products p ON p.name = f.product_name
WHERE c.email = 'semantic-context-fixture@example.com'
ON CONFLICT (customer_id, product_id, shown_at) DO NOTHING;

INSERT INTO recommendation_click_events (recommendation_id, clicked_at)
SELECT r.id, '2026-09-06T12:05:00Z'
FROM recommendations r
JOIN customers c ON c.id = r.customer_id
JOIN products p ON p.id = r.product_id
WHERE c.email = 'semantic-context-fixture@example.com'
  AND p.name = 'Noise-Cancelling Headphones'
  AND r.shown_at = '2026-09-06T12:00:00Z'
ON CONFLICT (recommendation_id, clicked_at) DO NOTHING;

COMMIT;
