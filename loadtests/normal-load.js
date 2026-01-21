import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.1/index.js";

// Custom metrics
const errorRate = new Rate('errors');
const productLatency = new Trend('product_latency');
const orderLatency = new Trend('order_latency');

// Test configuration
export const options = {
  stages: [
    { duration: '2m', target: 50 },  // Ramp up to 50 users
    { duration: '5m', target: 50 },  // Stay at 50 users
    { duration: '2m', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    'http_req_duration': ['p(95)<500'],  // 95% of requests must complete below 500ms
    'http_req_failed': ['rate<0.01'],    // Error rate must be below 1%
    'errors': ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3000';

export default function () {
  // 80% of requests are GET /api/products (read-heavy workload)
  if (Math.random() < 0.8) {
    const productsStart = Date.now();
    const productsRes = http.get(`${BASE_URL}/api/products`);
    productLatency.add(Date.now() - productsStart);
    
    check(productsRes, {
      'products status is 200': (r) => r.status === 200,
      'products response has data': (r) => JSON.parse(r.body).length > 0,
    }) || errorRate.add(1);
    
    sleep(1);
  }
  // 20% of requests are POST /api/orders (write operations)
  else {
    // First, get a product
    const productsRes = http.get(`${BASE_URL}/api/products`);
    
    if (productsRes.status === 200) {
      const products = JSON.parse(productsRes.body);
      
      if (products.length > 0) {
        // Select a random product
        const product = products[Math.floor(Math.random() * products.length)];
        
        if (product.inventory > 0) {
          const orderPayload = JSON.stringify({
            product_id: product.id,
            quantity: 1,
            customer_email: `loadtest${Date.now()}@example.com`,
          });
          
          const orderStart = Date.now();
          const orderRes = http.post(`${BASE_URL}/api/orders`, orderPayload, {
            headers: { 'Content-Type': 'application/json' },
          });
          orderLatency.add(Date.now() - orderStart);
          
          check(orderRes, {
            'order status is 201 or 400': (r) => r.status === 201 || r.status === 400,
          }) || errorRate.add(1);
        }
      }
    }
    
    sleep(2);
  }
  
  // 10% of requests check flash sales
  if (Math.random() < 0.1) {
    const flashSalesRes = http.get(`${BASE_URL}/api/flash-sales/active`);
    
    check(flashSalesRes, {
      'flash sales status is 200': (r) => r.status === 200,
    }) || errorRate.add(1);
    
    sleep(1);
  }
}

export function handleSummary(data) {
  return {
    'loadtests/normal-load-report.html': htmlReport(data),
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'loadtests/normal-load-results.json': JSON.stringify(data),
  };
}
