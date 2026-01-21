# Flash Sale Application - User Guide

**Quick Start Guide for Running and Managing the Application**

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Starting the Application](#starting-the-application)
3. [Verifying the Application](#verifying-the-application)
4. [Accessing Services](#accessing-services)
5. [Shutting Down the Application](#shutting-down-the-application)
6. [Troubleshooting](#troubleshooting)
7. [Maintenance Tasks](#maintenance-tasks)

---

## Prerequisites

Before starting, ensure you have:

- ✅ Docker installed and running
- ✅ Docker Compose installed
- ✅ Ports available: 3000, 3001, 5432, 6379, 8080, 8086, 9090, 9100, 9121, 9187

**Check Docker:**
```bash
docker --version
docker-compose --version
```

---

## Starting the Application

### Step 1: Navigate to Project Directory

```bash
cd /home/albanysiswanto/.gemini/antigravity/playground/orbital-spicule
```

### Step 2: Start All Services

**Option A: Using the Start Script (Recommended)**
```bash
./start.sh
```

**Option B: Using Docker Compose Directly**
```bash
docker-compose up -d
```

> **Note:** `-d` runs containers in detached mode (background)

### Step 3: Wait for Services to Initialize

Services take 10-30 seconds to fully start. Key services to wait for:
- PostgreSQL (needs to initialize database)
- Redis (cache warm-up)
- Backend (connects to DB and Redis)

**Monitor startup:**
```bash
# Watch all containers start
docker-compose logs -f

# Press Ctrl+C to stop watching logs
```

---

## Verifying the Application

### Check All Containers Are Running

```bash
docker-compose ps
```

**Expected Output:** All services should show `Up` status:
- flashsale-postgres
- flashsale-redis
- flashsale-backend
- flashsale-frontend
- flashsale-prometheus
- flashsale-grafana
- flashsale-node-exporter
- flashsale-postgres-exporter
- flashsale-redis-exporter
- flashsale-influxdb

### Check Backend Health

```bash
curl http://localhost:3000/health
```

**Expected:** `{"status":"healthy","timestamp":"...","uptime":...}`

### Check Database Has Data

```bash
docker exec flashsale-postgres psql -U postgres -d flashsale -c "SELECT COUNT(*) FROM products;"
```

**Expected:** Should show 10 products

### Check Frontend Is Serving

```bash
curl -I http://localhost:8080
```

**Expected:** `HTTP/1.1 200 OK`

---

## Accessing Services

Once verified, access these URLs in your browser:

### Main Application

| Service | URL | Credentials |
|---------|-----|-------------|
| **Frontend (Main App)** | http://localhost:8080 | None |
| **Backend API** | http://localhost:3000 | None |
| **Backend Health** | http://localhost:3000/health | None |

### Monitoring Dashboards

| Service | URL | Credentials |
|---------|-----|-------------|
| **Grafana** | http://localhost:3001 | admin / admin |
| **Prometheus** | http://localhost:9090 | None |
| **InfluxDB** | http://localhost:8086 | None |

### Database Access

**PostgreSQL:**
```bash
# Connect to database
docker exec -it flashsale-postgres psql -U postgres -d flashsale

# Run queries
SELECT * FROM products;
SELECT * FROM flash_sales WHERE start_time <= NOW() AND end_time >= NOW();
\q  # Exit
```

**Redis:**
```bash
# Connect to Redis CLI
docker exec -it flashsale-redis redis-cli

# Check cache
KEYS *
GET products:all
exit  # Exit
```

---

## Shutting Down the Application

### Option 1: Graceful Shutdown (Recommended)

**Stop all containers but keep data:**
```bash
docker-compose stop
```

This:
- ✅ Stops all running containers
- ✅ Preserves all data (database, cache, configs)
- ✅ Allows quick restart with `docker-compose start`

### Option 2: Stop and Remove Containers

**Stop and remove containers (keeps data volumes):**
```bash
docker-compose down
```

This:
- ✅ Stops all containers
- ✅ Removes containers
- ✅ Preserves data volumes
- ⚠️ Requires `docker-compose up -d` to restart

### Option 3: Complete Cleanup

**Remove everything including data:**
```bash
docker-compose down -v
```

> **⚠️ WARNING:** This deletes ALL data including database, cache, and metrics!

This:
- ❌ Deletes all containers
- ❌ Deletes all volumes (database data, cache data)
- ❌ Deletes all networks
- ✅ Complete fresh start on next run

### Verify Shutdown

```bash
# Check no containers are running
docker-compose ps

# Or check all Docker containers
docker ps
```

**Expected:** Should show no orbital-spicule containers running

---

## Troubleshooting

### Issue: Containers Won't Start

**Solution:**
```bash
# Check what went wrong
docker-compose logs backend
docker-compose logs frontend

# Try rebuilding
docker-compose build --no-cache
docker-compose up -d
```

### Issue: Port Already in Use

**Find what's using the port:**
```bash
sudo lsof -i :3000   # Check backend port
sudo lsof -i :8080   # Check frontend port
sudo lsof -i :5432   # Check PostgreSQL port
```

**Solution:** Stop the conflicting service or change ports in `docker-compose.yml`

### Issue: Database Not Initialized

**Symptoms:** Frontend shows "Failed to load products"

**Solution:**
```bash
# Check if database has data
docker exec flashsale-postgres psql -U postgres -d flashsale -c "SELECT COUNT(*) FROM products;"

# If 0 or error, reinitialize
docker-compose down -v
docker-compose up -d
```

### Issue: Backend Can't Connect to Redis

**Check logs:**
```bash
docker-compose logs backend | grep -i redis
```

**Solution:**
```bash
# Restart just the backend
docker-compose restart backend

# If that doesn't work, restart Redis too
docker-compose restart redis backend
```

### Issue: Services Are Slow to Respond

**Check resource usage:**
```bash
docker stats
```

**Solution:** Ensure Docker has enough resources (CPU, Memory)

---

## Maintenance Tasks

### Reset Database After Load Testing

```bash
./reset-database.sh
```

This replenishes inventory and resets flash sales.

### View Service Logs

```bash
# All services
docker-compose logs

# Specific service
docker-compose logs backend
docker-compose logs -f frontend  # Follow mode (live updates)

# Last 50 lines
docker-compose logs --tail=50 backend
```

### Restart Individual Services

```bash
# Restart single service
docker-compose restart backend

# Restart multiple services
docker-compose restart backend frontend
```

### Update Code Changes

**Backend changes:**
```bash
docker-compose build backend
docker-compose up -d backend
```

**Frontend changes:**
```bash
docker-compose build frontend
docker-compose up -d frontend
```

### Clean Up Old Data

```bash
# Remove old containers and images (keeps volumes)
docker-compose down
docker system prune -f

# Warning: This removes unused volumes too
docker system prune -af --volumes
```

---

## Quick Command Reference

```bash
# START
docker-compose up -d              # Start all services
./start.sh                        # Alternative start method

# STATUS
docker-compose ps                 # Check container status
curl http://localhost:3000/health # Check backend health

# LOGS
docker-compose logs -f            # Follow all logs
docker-compose logs backend       # View backend logs

# STOP
docker-compose stop               # Stop (keep data)
docker-compose down               # Stop and remove containers
docker-compose down -v            # Stop and remove everything

# RESTART
docker-compose restart            # Restart all
docker-compose restart backend    # Restart specific service

# CLEANUP
docker system prune -f            # Clean up unused resources
./reset-database.sh               # Reset database data
```

---

## Need Help?

**Check logs first:**
```bash
docker-compose logs
```

**Common fixes:**
1. Restart the service: `docker-compose restart <service-name>`
2. Rebuild: `docker-compose build <service-name>`
3. Complete restart: `docker-compose down && docker-compose up -d`
4. Nuclear option: `docker-compose down -v && docker-compose up -d`

**Still stuck?** Check the detailed walkthrough at:
- `/home/albanysiswanto/.gemini/antigravity/brain/63842571-4183-466e-960b-6cab851fe0a4/walkthrough.md`
