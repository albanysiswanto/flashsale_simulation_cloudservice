const db = require('../config/database');
const { dbQueryDuration, activeFlashSales } = require('../metrics');

const getActiveFlashSales = async (req, res) => {
  try {
    const start = Date.now();
    const result = await db.query(`
      SELECT 
        fs.*,
        p.name as product_name,
        p.price as original_price,
        p.inventory,
        p.image_url,
        (p.price * (1 - fs.discount_percentage / 100)) as discounted_price
      FROM flash_sales fs
      JOIN products p ON fs.product_id = p.id
      WHERE fs.start_time <= NOW() 
        AND fs.end_time >= NOW()
        AND p.is_active = true
      ORDER BY fs.end_time ASC
    `);
    dbQueryDuration.labels('select_active_flash_sales').observe((Date.now() - start) / 1000);
    
    // Update metric
    activeFlashSales.set(result.rows.length);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching flash sales:', error);
    res.status(500).json({ error: 'Failed to fetch flash sales' });
  }
};

const getUpcomingFlashSales = async (req, res) => {
  try {
    const start = Date.now();
    const result = await db.query(`
      SELECT 
        fs.*,
        p.name as product_name,
        p.price as original_price,
        p.image_url,
        (p.price * (1 - fs.discount_percentage / 100)) as discounted_price
      FROM flash_sales fs
      JOIN products p ON fs.product_id = p.id
      WHERE fs.start_time > NOW()
        AND p.is_active = true
      ORDER BY fs.start_time ASC
      LIMIT 10
    `);
    dbQueryDuration.labels('select_upcoming_flash_sales').observe((Date.now() - start) / 1000);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching upcoming flash sales:', error);
    res.status(500).json({ error: 'Failed to fetch upcoming flash sales' });
  }
};

module.exports = {
  getActiveFlashSales,
  getUpcomingFlashSales,
};
