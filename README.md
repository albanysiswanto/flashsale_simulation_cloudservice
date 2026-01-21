# Flash Sale Arena - Cloud-Native Application

A production-ready flash sale simulation platform built with cloud-native principles, demonstrating comprehensive observability, performance testing, and scalability patterns.

## 🏗️ Architecture

```
┌─────────────┐
│   Frontend  │ (React + Nginx)
│   Port 8080 │
└──────┬──────┘
       │
       ▼
┌─────────────┐      ┌──────────┐      ┌────────────┐
│  Backend API│─────▶│  Redis   │      │ Prometheus │
│  Node.js    │      │  Cache   │◀─────│ + Grafana  │
│  Port 3000  │      └──────────┘      │ Monitoring │
└──────┬──────┘                        └────────────┘
       │
       ▼
┌─────────────┐
│  PostgreSQL │
│  Database   │
└─────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- k6 (for load testing)

### Deployment

1. **Clone and navigate to the project**:
```bash
cd /home/albanysiswanto/.gemini/antigravity/playground/orbital-spicule
```

2. **Start all services**:
```bash
docker-compose up -d
```

3. **Verify services are running**:
```bash
docker-compose ps
```

4. **Access the application**:
- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:3000
- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001 (admin/admin)

## 📊 Monitoring Stack

### 8 Key Metrics

| Metric | Endpoint | Threshold (Healthy) | Threshold (Alert) |
|--------|----------|---------------------|-------------------|
| Request Latency (p95) | Grafana Dashboard | < 200ms | > 500ms |
| Error Rate (5xx) | Grafana Dashboard | < 0.1% | > 1% |
| Request Rate (RPS) | Grafana Dashboard | N/A | Track capacity |
| CPU Utilization | Grafana Dashboard | < 70% | > 85% |
| Memory Usage | Grafana Dashboard | < 80% | > 90% |
| Database Connections | Prometheus | < 80 | > 90 |
| Cache Hit Rate | Grafana Dashboard | > 80% | < 50% |
| Database Query Latency | Grafana Dashboard | < 50ms | > 200ms |

### Accessing Metrics

1. **Prometheus**:
   - URL: http://localhost:9090
   - Query examples:
     - `rate(http_requests_total[1m])` - Request rate
     - `histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))` - p95 latency

2. **Grafana**:
   - URL: http://localhost:3001
   - Username: `admin`
   - Password: `admin`
   - Dashboard: "Flash Sale Application Metrics"

## 🧪 Load Testing

### Install k6

```bash
# Ubuntu/Debian
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### Scenario 1: Normal Load

**Configuration**:
- Virtual Users: 50
- Duration: 9 minutes (2m ramp-up, 5m steady, 2m ramp-down)
- Request Mix: 80% reads, 20% writes

**Run Test**:
```bash
k6 run loadtests/normal-load.js
```

**Expected Results**:
- RPS: 40-60 req/s
- p95 Latency: < 200ms
- Error Rate: < 1%

### Scenario 2: Stress Test

**Configuration**:
- Virtual Users: 100 → 200 → 500
- Duration: 12 minutes
- Request Mix: 70% reads, 30% writes (aggressive)

**Run Test**:
```bash
k6 run loadtests/stress-load.js
```

**Expected Results**:
- RPS: 200-400 req/s at peak
- p95 Latency: < 2000ms
- Error Rate: < 5%

### Collecting Results

Results are automatically saved to:
- `loadtests/normal-load-results.json`
- `loadtests/stress-load-results.json`

During tests, view real-time metrics in Grafana.

## 🔍 Root Cause Analysis

### Expected Bottlenecks

1. **Database Connection Pool Exhaustion**
   - **Symptom**: Increased latency and timeout errors during high load
   - **Root Cause**: Limited connection pool (default 20 connections)
   - **Detection**: Monitor `pg_stat_activity` and connection count metrics
   - **Solution**: Increase pool size to 50-100, implement connection queuing

2. **Cache Miss Cascade**
   - **Symptom**: Response time spikes, database CPU increase
   - **Root Cause**: Cold cache after deployment or TTL expiry under load
   - **Detection**: Low cache hit rate (< 50%) in Grafana
   - **Solution**: Implement cache warming, increase TTL for stable data

3. **Inventory Race Conditions** (Prevented)
   - **Protection**: Row-level locking with `SELECT FOR UPDATE`
   - **Validation**: Monitor order failure rate vs. success rate

## 🚨 Incident Response Flow

```mermaid
graph TD
    A[Alert: Latency > 500ms] --> B{Error Rate?}
    B -->|> 1%| C[Critical Incident]
    B -->|< 1%| D[Performance Degradation]
    
    C --> E[Check Backend Logs]
    E --> F{Database Timeout?}
    F -->|Yes| G[Scale DB Connections]
    F -->|No| H[Check CPU/Memory]
    
    D --> I[Review Grafana Metrics]
    I --> J{Cache Hit Rate?}
    J -->|< 50%| K[Investigate Cache]
    J -->|> 50%| L[Check Query Performance]
    
    G --> M[Monitor Recovery]
    K --> M
    L --> M
    H --> N[Scale Backend/Optimize]
    N --> M
```

## 📁 Project Structure

```
.
├── backend/              # Node.js Express API
│   ├── src/
│   │   ├── controllers/  # Request handlers
│   │   ├── config/       # DB & Redis config
│   │   ├── middleware/   # Metrics middleware
│   │   └── routes/       # API routes
│   └── Dockerfile
├── frontend/             # React SPA
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   └── utils/        # API client & helpers
│   └── Dockerfile
├── database/
│   └── init.sql          # Schema + seed data
├── monitoring/
│   ├── prometheus/       # Prometheus config
│   └── grafana/          # Dashboards & datasources
├── loadtests/            # k6 test scripts
└── docker-compose.yml    # Full stack orchestration
```

## 🛠️ Development

### Local Development (without Docker)

**Backend**:
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

**Frontend**:
```bash
cd frontend
npm install
npm run dev
```

Ensure PostgreSQL and Redis are running locally.

## 📊 Metrics Endpoints

- **Backend Metrics**: http://localhost:3000/metrics
- **Backend Health**: http://localhost:3000/health
- **Node Exporter**: http://localhost:9100/metrics
- **Postgres Exporter**: http://localhost:9187/metrics
- **Redis Exporter**: http://localhost:9121/metrics

## 🎯 Key Features

- ⚡ **Flash Sale Management**: Time-based automated sales with countdown
- 🛒 **Race Condition Protection**: Atomic inventory decrements
- 📊 **Full Observability**: RED + USE metrics
- 🚀 **Horizontal Scalability**: Stateless backend design
- 💾 **Redis Caching**: 5-minute TTL with cache invalidation
- 🔒 **ACID Transactions**: PostgreSQL with row-level locking

## 📝 API Endpoints

### Products
- `GET /api/products` - List all products
- `GET /api/products/:id` - Get product details

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - List orders

### Flash Sales
- `GET /api/flash-sales/active` - Active flash sales
- `GET /api/flash-sales/upcoming` - Upcoming sales

### System
- `GET /health` - Health check
- `GET /metrics` - Prometheus metrics

## 📄 License

Educational project for cloud-native architecture demonstration.

---

**Built with**: Node.js, Express, React, PostgreSQL, Redis, Prometheus, Grafana, Docker
