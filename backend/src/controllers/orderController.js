const db = require('../config/database');
const redisClient = require('../config/redis');
const { dbQueryDuration, orderCounter, inventoryGauge } = require('../metrics');

const createOrder = async (req, res) => {
  const { product_id, quantity, customer_email } = req.body;
  
  // Validation
  if (!product_id || !quantity || !customer_email) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  if (quantity < 1) {
    return res.status(400).json({ error: 'Quantity must be at least 1' });
  }
  
  const client = await db.connect();
  
  try {
    await client.query('BEGIN');
    
    // Lock the product row to prevent race conditions
    const start = Date.now();
    const productResult = await client.query(
      'SELECT * FROM products WHERE id = $1 FOR UPDATE',
      [product_id]
    );
    dbQueryDuration.labels('select_product_lock').observe((Date.now() - start) / 1000);
    
    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      orderCounter.labels('failed_not_found').inc();
      return res.status(404).json({ error: 'Product not found' });
    }
    
    const product = productResult.rows[0];
    
    // Check inventory
    if (product.inventory < quantity) {
      await client.query('ROLLBACK');
      orderCounter.labels('failed_out_of_stock').inc();
      return res.status(400).json({ 
        error: 'Insufficient inventory', 
        available: product.inventory 
      });
    }
    
    // Check if flash sale is active
    const flashSaleResult = await client.query(
      `SELECT * FROM flash_sales 
       WHERE product_id = $1 
       AND start_time <= NOW() 
       AND end_time >= NOW()`,
      [product_id]
    );
    
    const flashSale = flashSaleResult.rows[0];
    let finalPrice = product.price;
    
    if (flashSale) {
      finalPrice = product.price * (1 - flashSale.discount_percentage / 100);
    }
    
    // Decrease inventory
    const updateStart = Date.now();
    await client.query(
      'UPDATE products SET inventory = inventory - $1 WHERE id = $2',
      [quantity, product_id]
    );
    dbQueryDuration.labels('update_inventory').observe((Date.now() - updateStart) / 1000);
    
    // Create order
    const orderStart = Date.now();
    const orderResult = await client.query(
      `INSERT INTO orders (customer_email, total_amount, status)
       VALUES ($1, $2, 'completed')
       RETURNING *`,
      [customer_email, finalPrice * quantity]
    );
    dbQueryDuration.labels('insert_order').observe((Date.now() - orderStart) / 1000);
    
    const order = orderResult.rows[0];
    
    // Create order item
    await client.query(
      `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
       VALUES ($1, $2, $3, $4)`,
      [order.id, product_id, quantity, finalPrice]
    );
    
    await client.query('COMMIT');
    
    // Update metrics
    orderCounter.labels('success').inc();
    inventoryGauge.labels(product_id.toString(), product.name).dec(quantity);
    
    // Invalidate cache
    await redisClient.del('products:all');
    await redisClient.del(`product:${product_id}`);
    
    res.status(201).json({
      message: 'Order created successfully',
      order: {
        id: order.id,
        total_amount: order.total_amount,
        product_name: product.name,
        quantity,
        unit_price: finalPrice,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating order:', error);
    orderCounter.labels('failed_error').inc();
    res.status(500).json({ error: 'Failed to create order' });
  } finally {
    client.release();
  }
};

const getOrders = async (req, res) => {
  try {
    const start = Date.now();
    const result = await db.query(`
      SELECT 
        o.id,
        o.customer_email,
        o.total_amount,
        o.status,
        o.created_at,
        json_agg(
          json_build_object(
            'product_id', oi.product_id,
            'product_name', p.name,
            'quantity', oi.quantity,
            'unit_price', oi.unit_price
          )
        ) as items
      FROM orders o
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT 100
    `);
    dbQueryDuration.labels('select_orders').observe((Date.now() - start) / 1000);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

module.exports = {
  createOrder,
  getOrders,
};
