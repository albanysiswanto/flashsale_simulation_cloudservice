const redis = require('redis');

const redisClient = redis.createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    // Retry strategy
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error('❌ Too many Redis reconnection attempts');
        return new Error('Too many retries');
      }
      return retries * 100; // Exponential backoff
    },
  },
});

redisClient.on('connect', () => {
  console.log('✅ Redis connection established');
});

redisClient.on('error', (err) => {
  console.error('❌ Redis error:', err);
});

// Lazy connection - connect on first use
let isConnecting = false;
let isConnected = false;

async function ensureConnection() {
  if (isConnected) return true;
  if (isConnecting) {
    // Wait for ongoing connection
    await new Promise(resolve => setTimeout(resolve, 100));
    return ensureConnection();
  }
  
  isConnecting = true;
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }
    isConnected = true;
    isConnecting = false;
    return true;
  } catch (err) {
    isConnecting = false;
    console.error('Failed to connect to Redis:', err);
    return false;
  }
}

module.exports = { redisClient, ensureConnection };
