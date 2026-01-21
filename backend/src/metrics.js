const client = require('prom-client');

// Create a Registry
const register = new client.Registry();

// Add default metrics (CPU, memory, etc.)
client.collectDefaultMetrics({ register });

// Custom metrics for the application

// === HTTP & General Metrics ===
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
});

const httpRequestTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

// === Database Metrics ===
const dbQueryDuration = new client.Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['query_type'],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 3, 5],
});

const dbPoolSize = new client.Gauge({
  name: 'db_pool_connections_total',
  help: 'Total connections in the database pool',
});

const dbPoolActive = new client.Gauge({
  name: 'db_pool_connections_active',
  help: 'Active connections in the database pool',
});

const dbPoolIdle = new client.Gauge({
  name: 'db_pool_connections_idle',
  help: 'Idle connections in the database pool',
});

const dbPoolWaiting = new client.Gauge({
  name: 'db_pool_connections_waiting',
  help: 'Clients waiting for a connection',
});

// === Cache Metrics ===
const cacheHitCounter = new client.Counter({
  name: 'cache_hits_total',
  help: 'Total number of cache hits',
  labelNames: ['cache_key'],
});

const cacheMissCounter = new client.Counter({
  name: 'cache_misses_total',
  help: 'Total number of cache misses',
  labelNames: ['cache_key'],
});

const cacheHitRate = new client.Gauge({
  name: 'cache_hit_rate',
  help: 'Cache hit rate percentage (hits / (hits + misses) * 100)',
});

// === Business Metrics ===
const activeFlashSales = new client.Gauge({
  name: 'active_flash_sales',
  help: 'Number of currently active flash sales',
});

const inventoryGauge = new client.Gauge({
  name: 'product_inventory',
  help: 'Current inventory level for products',
  labelNames: ['product_id', 'product_name'],
});

const orderCounter = new client.Counter({
  name: 'orders_total',
  help: 'Total number of orders placed',
  labelNames: ['status'],
});

const orderSuccessRate = new client.Gauge({
  name: 'order_success_rate',
  help: 'Order success rate percentage (successful / total * 100)',
});

const inventoryDepletionRate = new client.Gauge({
  name: 'inventory_depletion_rate',
  help: 'Items sold per minute',
  labelNames: ['product_id'],
});

// === System Metrics ===
const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Number of currently active client connections',
});

const memoryUsageGauge = new client.Gauge({
  name: 'backend_memory_usage_bytes',
  help: 'Backend memory usage in bytes',
  labelNames: ['type'], // heap_used, heap_total, rss, external
});

// Register all metrics
register.registerMetric(httpRequestDuration);
register.registerMetric(httpRequestTotal);
register.registerMetric(dbQueryDuration);
register.registerMetric(dbPoolSize);
register.registerMetric(dbPoolActive);
register.registerMetric(dbPoolIdle);
register.registerMetric(dbPoolWaiting);
register.registerMetric(cacheHitCounter);
register.registerMetric(cacheMissCounter);
register.registerMetric(cacheHitRate);
register.registerMetric(activeFlashSales);
register.registerMetric(inventoryGauge);
register.registerMetric(orderCounter);
register.registerMetric(orderSuccessRate);
register.registerMetric(inventoryDepletionRate);
register.registerMetric(activeConnections);
register.registerMetric(memoryUsageGauge);

// Update cache hit rate periodically
let totalCacheHits = 0;
let totalCacheMisses = 0;

function updateCacheHitRate() {
  const total = totalCacheHits + totalCacheMisses;
  if (total > 0) {
    const hitRate = (totalCacheHits / total) * 100;
    cacheHitRate.set(hitRate);
  }
}

function recordCacheHit() {
  totalCacheHits++;
  updateCacheHitRate();
}

function recordCacheMiss() {
  totalCacheMisses++;
  updateCacheHitRate();
}

// Update memory metrics periodically
function updateMemoryMetrics() {
  const mem = process.memoryUsage();
  memoryUsageGauge.labels('heap_used').set(mem.heapUsed);
  memoryUsageGauge.labels('heap_total').set(mem.heapTotal);
  memoryUsageGauge.labels('rss').set(mem.rss);
  memoryUsageGauge.labels('external').set(mem.external);
}

// Update memory metrics every 15 seconds
setInterval(updateMemoryMetrics, 15000);
updateMemoryMetrics(); // Initial update

module.exports = {
  register,
  httpRequestDuration,
  httpRequestTotal,
  dbQueryDuration,
  dbPoolSize,
  dbPoolActive,
  dbPoolIdle,
  dbPoolWaiting,
  cacheHitCounter,
  cacheMissCounter,
  cacheHitRate,
  activeFlashSales,
  inventoryGauge,
  orderCounter,
  orderSuccessRate,
  inventoryDepletionRate,
  activeConnections,
  memoryUsageGauge,
  recordCacheHit,
  recordCacheMiss,
};
