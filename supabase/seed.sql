-- Dev seed data — local only, never run in production.
insert into products (name, description, price_cents, stock_quantity, active) values
  ('Water Bottle 500ml', 'Still mineral water', 150, 100, true),
  ('Coca-Cola 330ml',    'Classic Coke can',   200, 80,  true),
  ('Sandwich - BLT',     'Bacon, lettuce, tomato on white', 450, 20, true),
  ('Chocolate Bar',      'Milk chocolate 50g', 120, 50,  true),
  ('Crisps - Ready Salted', '40g pack',        99,  60,  true);
