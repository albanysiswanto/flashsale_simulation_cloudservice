#!/bin/bash

echo "🚀 Starting Flash Sale Application Stack..."

# Start all services
docker-compose up -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be healthy..."
sleep 10

# Check service status
echo ""
echo "📊 Service Status:"
docker-compose ps

echo ""
echo "✅ Services started! Access points:"
echo "   - Frontend:   http://localhost:8080"
echo "   - Backend:    http://localhost:3000"
echo "   - Prometheus: http://localhost:9090"
echo "   - Grafana:    http://localhost:3001 (admin/admin)"
echo ""
echo "💡 View logs with: docker-compose logs -f [service-name]"
echo "🛑 Stop services with: docker-compose down"
