-- Drop existing tables if they exist
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS flash_sales CASCADE;
DROP TABLE IF EXISTS products CASCADE;

-- Create products table
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  inventory INTEGER NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on active products
CREATE INDEX idx_products_active ON products(is_active, created_at);

-- Create flash_sales table
CREATE TABLE flash_sales (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  discount_percentage DECIMAL(5, 2) NOT NULL CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

-- Create index for active flash sales lookup
CREATE INDEX idx_flash_sales_active ON flash_sales(product_id, start_time, end_time);

-- Create orders table
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  customer_email VARCHAR(255) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on customer email for order history
CREATE INDEX idx_orders_customer ON orders(customer_email, created_at DESC);

-- Create order_items table
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on order_id for faster joins
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Insert sample products
INSERT INTO products (name, description, price, inventory, image_url) VALUES
('Gaming Laptop RTX 4090', 'High-performance gaming laptop with RTX 4090 GPU, 32GB RAM, 1TB SSD', 2499.99, 50, 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=500'),
('Mechanical Keyboard RGB', 'Premium mechanical keyboard with RGB lighting and Cherry MX switches', 149.99, 100, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500'),
('Wireless Gaming Mouse', 'Ergonomic wireless gaming mouse with 16000 DPI sensor', 79.99, 150, 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=500'),
('4K Gaming Monitor 27"', 'Ultra HD 4K gaming monitor with 144Hz refresh rate and HDR support', 599.99, 30, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500'),
('Gaming Headset 7.1', 'Surround sound gaming headset with noise cancellation', 129.99, 80, 'https://images.unsplash.com/photo-1599669454699-248893623440?w=500'),
('RGB Mousepad XL', 'Extra large RGB mousepad with non-slip base', 39.99, 200, 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=500'),
('Gaming Chair Ergonomic', 'Professional ergonomic gaming chair with lumbar support', 349.99, 40, 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=500'),
('Webcam 4K Pro', 'Professional 4K webcam with auto-focus and low-light correction', 199.99, 60, 'https://images.unsplash.com/photo-1588258271687-a5c19a4aebbb?w=500'),
('USB Microphone Studio', 'Studio-quality USB microphone for streaming and recording', 89.99, 75, 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=500'),
('External SSD 2TB', 'Portable external SSD with 2TB capacity and USB-C 3.2', 179.99, 120, 'https://images.unsplash.com/photo-1531492746076-161ca9bcad58?w=500');

-- Insert flash sales (some active, some upcoming, some past)
-- Active flash sale (current time)
INSERT INTO flash_sales (product_id, discount_percentage, start_time, end_time) VALUES
(1, 20, NOW() - INTERVAL '1 hour', NOW() + INTERVAL '2 hours'),
(4, 15, NOW() - INTERVAL '30 minutes', NOW() + INTERVAL '1 hour'),
(7, 25, NOW() - INTERVAL '15 minutes', NOW() + INTERVAL '45 minutes');

-- Upcoming flash sales
INSERT INTO flash_sales (product_id, discount_percentage, start_time, end_time) VALUES
(2, 30, NOW() + INTERVAL '1 hour', NOW() + INTERVAL '3 hours'),
(5, 20, NOW() + INTERVAL '2 hours', NOW() + INTERVAL '4 hours'),
(8, 35, NOW() + INTERVAL '3 hours', NOW() + INTERVAL '5 hours');

-- Sample orders for testing
INSERT INTO orders (customer_email, total_amount, status) VALUES
('customer1@example.com', 299.99, 'completed'),
('customer2@example.com', 149.99, 'completed'),
('customer3@example.com', 79.99, 'completed');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
(1, 2, 2, 149.99),
(2, 3, 1, 149.99),
(3, 6, 2, 39.99);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for products table
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Display summary
SELECT 'Database initialized successfully!' as status;
SELECT COUNT(*) as product_count FROM products;
SELECT COUNT(*) as active_flash_sales FROM flash_sales WHERE start_time <= NOW() AND end_time >= NOW();
SELECT COUNT(*) as total_orders FROM orders;
