import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.1/index.js";

// Custom metrics
const errorRate = new Rate('errors');
const productLatency = new Trend('product_latency');
const orderLatency = new Trend('order_latency');
const failedOrders = new Counter('failed_orders');
const successfulOrders = new Counter('successful_orders');

// Stress test configuration - find the breaking point
export const options = {
  stages: [
    { duration: '2m', target: 50 },   // Ramp up to 50 users
    { duration: '3m', target: 100 },  // Increase to 100 users
    { duration: '3m', target: 150 },  // Push to 150 users
    { duration: '2m', target: 200 },  // Max stress: 200 users
    { duration: '5m', target: 200 },  // Sustain at maximum
    { duration: '3m', target: 0 },    // Ramp down
  ],
  thresholds: {
    'http_req_duration': ['p(99)<2000'], // 99% of requests under 2s (stress allows higher latency)
    'http_req_failed': ['rate<0.05'],    // Allow up to 5% errors under stress
    'errors': ['rate<0.10'],             // Up to 10% errors acceptable under extreme load
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3000';

export default function () {
  // Aggressive load pattern - more writes, more concurrent requests
  const scenario = Math.random();
  
  // 60% reads (down from 80% in normal load)
  if (scenario < 0.6) {
    const productsStart = Date.now();
    const productsRes = http.get(`${BASE_URL}/api/products`);
    productLatency.add(Date.now() - productsStart);
    
    check(productsRes, {
      'products status is 200': (r) => r.status === 200,
      'products response has data': (r) => {
        try {
          return JSON.parse(r.body).length > 0;
        } catch {
          return false;
        }
      },
    }) || errorRate.add(1);
    
    sleep(0.5); // Shorter sleep for more aggressive load
  }
  // 30% writes (up from 20%)
  else if (scenario < 0.9) {
    const productsRes = http.get(`${BASE_URL}/api/products`);
    
    if (productsRes.status === 200) {
      try {
        const products = JSON.parse(productsRes.body);
        
        if (products.length > 0) {
          const product = products[Math.floor(Math.random() * products.length)];
          
          if (product.inventory > 0) {
            const orderPayload = JSON.stringify({
              product_id: product.id,
              quantity: Math.floor(Math.random() * 3) + 1, // Order 1-3 items
              customer_email: `stresstest${Date.now()}@example.com`,
            });
            
            const orderStart = Date.now();
            const orderRes = http.post(`${BASE_URL}/api/orders`, orderPayload, {
              headers: { 'Content-Type': 'application/json' },
            });
            orderLatency.add(Date.now() - orderStart);
            
            const orderSuccess = check(orderRes, {
              'order status is 201 or 400': (r) => r.status === 201 || r.status === 400,
            });
            
            if (!orderSuccess) {
              errorRate.add(1);
              failedOrders.add(1);
            } else if (orderRes.status === 201) {
              successfulOrders.add(1);
            } else {
              failedOrders.add(1); // 400 = out of stock
            }
          }
        }
      } catch (e) {
        errorRate.add(1);
      }
    }
    
    sleep(1);
  }
  // 10% flash sale checks
  else {
    const flashSalesRes = http.get(`${BASE_URL}/api/flash-sales/active`);
    
    check(flashSalesRes, {
      'flash sales status is 200': (r) => r.status === 200,
    }) || errorRate.add(1);
    
    sleep(0.3);
  }
}

export function handleSummary(data) {
  return {
    'loadtests/stress-test-report.html': htmlReport(data),
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'loadtests/stress-test-results.json': JSON.stringify(data),
  };
}
