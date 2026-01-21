const db = require('../config/database');
const { redisClient, ensureConnection } = require('../config/redis');
const { dbQueryDuration, cacheHitCounter, cacheMissCounter, inventoryGauge, recordCacheHit, recordCacheMiss } = require('../metrics');

const CACHE_TTL = 300; // 5 minutes

const getAllProducts = async (req, res) => {
  const cacheKey = 'products:all';
  
  try {
    // Try cache first if Redis is available
    const redisConnected = await ensureConnection();
    if (redisConnected) {
      try {
        const cached = await redisClient.get(cacheKey);
        if (cached) {
          cacheHitCounter.labels(cacheKey).inc();
          recordCacheHit();
          return res.json(JSON.parse(cached));
        }
        cacheMissCounter.labels(cacheKey).inc();
        recordCacheMiss();
      } catch (cacheError) {
        console.warn('Cache read error, falling back to database:', cacheError.message);
      }
    }
    
    // Query database
    const start = Date.now();
    const result = await db.query(`
      SELECT 
        p.id, 
        p.name, 
        p.description, 
        p.price, 
        p.inventory, 
        p.image_url,
        fs.id as flash_sale_id,
        fs.discount_percentage,
        fs.start_time,
        fs.end_time,
        CASE 
          WHEN fs.start_time <= NOW() AND fs.end_time >= NOW() THEN true 
          ELSE false 
        END as is_flash_sale_active
      FROM products p
      LEFT JOIN flash_sales fs ON p.id = fs.product_id
      WHERE p.is_active = true
      ORDER BY p.created_at DESC
    `);
    dbQueryDuration.labels('select_products').observe((Date.now() - start) / 1000);
    
    const products = result.rows;
    
    // Update inventory gauge
    products.forEach(p => {
      inventoryGauge.labels(p.id.toString(), p.name).set(p.inventory);
    });
    
    // Cache the result if Redis is available
    if (redisConnected) {
      try {
        await redisClient.setEx(cacheKey, CACHE_TTL, JSON.stringify(products));
      } catch (cacheError) {
        console.warn('Cache write error:', cacheError.message);
      }
    }
    
    res.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

const getProductById = async (req, res) => {
  const { id } = req.params;
  const cacheKey = `product:${id}`;
  
  try {
    // Try cache first if Redis is available
    const redisConnected = await ensureConnection();
    if (redisConnected) {
      try {
        const cached = await redisClient.get(cacheKey);
        if (cached) {
          cacheHitCounter.labels(cacheKey).inc();
          return res.json(JSON.parse(cached));
        }
        cacheMissCounter.labels(cacheKey).inc();
      } catch (cacheError) {
        console.warn('Cache read error, falling back to database:', cacheError.message);
      }
    }
    
    const start = Date.now();
    const result = await db.query(`
      SELECT 
        p.*,
        fs.id as flash_sale_id,
        fs.discount_percentage,
        fs.start_time,
        fs.end_time,
        CASE 
          WHEN fs.start_time <= NOW() AND fs.end_time >= NOW() THEN true 
          ELSE false 
        END as is_flash_sale_active
      FROM products p
      LEFT JOIN flash_sales fs ON p.id = fs.product_id
      WHERE p.id = $1 AND p.is_active = true
    `, [id]);
    dbQueryDuration.labels('select_product').observe((Date.now() - start) / 1000);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    const product = result.rows[0];
    
    // Cache the result if Redis is available
    if (redisConnected) {
      try {
        await redisClient.setEx(cacheKey, CACHE_TTL, JSON.stringify(product));
      } catch (cacheError) {
        console.warn('Cache write error:', cacheError.message);
      }
    }
    
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
};
