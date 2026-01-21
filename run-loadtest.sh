#!/bin/bash

# K6 Load Test Runner with Real-time Grafana Visualization
# This script runs k6 tests and sends metrics to InfluxDB for live monitoring
# Also supports K6 built-in web dashboard

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 K6 Load Test with Real-time Visualization${NC}"
echo ""

# Parse arguments
USE_WEB_DASHBOARD=false
TEST_SCRIPT="${1:-loadtests/normal-load.js}"

# Check for --web-dashboard flag
if [[ "$1" == "--web-dashboard" ]] || [[ "$2" == "--web-dashboard" ]]; then
    USE_WEB_DASHBOARD=true
    if [[ "$1" == "--web-dashboard" ]]; then
        TEST_SCRIPT="${2:-loadtests/normal-load.js}"
    fi
fi

# Check if InfluxDB is running
if ! docker ps | grep -q flashsale-influxdb; then
    echo -e "${YELLOW}⚠️  InfluxDB not running. Starting services...${NC}"
    docker-compose up -d influxdb
    echo "Waiting for InfluxDB to be ready..."
    sleep 5
fi

# Get test script
if [ ! -f "$TEST_SCRIPT" ]; then
    echo -e "${YELLOW}❌ Test script not found: $TEST_SCRIPT${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Running test: $TEST_SCRIPT${NC}"
echo ""
echo -e "${CYAN}📊 View real-time metrics at:${NC}"
echo -e "${CYAN}   • Grafana (InfluxDB): http://localhost:3001${NC}"

if [ "$USE_WEB_DASHBOARD" = true ]; then
    echo -e "${CYAN}   • K6 Web Dashboard: http://127.0.0.1:5665${NC}"
fi

echo ""

# Build k6 command
K6_CMD="k6 run --out influxdb=http://localhost:8086/k6"

if [ "$USE_WEB_DASHBOARD" = true ]; then
    K6_CMD="$K6_CMD --out web-dashboard"
fi

K6_CMD="$K6_CMD $TEST_SCRIPT"

# Run k6 with appropriate outputs
eval $K6_CMD

echo ""
echo -e "${GREEN}✅ Test complete!${NC}"
echo ""
echo -e "${BLUE}📈 Results available at:${NC}"
echo -e "  • HTML Report: loadtests/$(basename ${TEST_SCRIPT%.js})-report.html"
echo -e "  • JSON Data: loadtests/$(basename ${TEST_SCRIPT%.js})-results.json"  
echo -e "  • Grafana Dashboard: http://localhost:3001"
echo ""


echo ""
echo -e "${GREEN}✅ Test complete!${NC}"
echo ""
echo -e "${BLUE}📈 Results available at:${NC}"
echo -e "  • HTML Report: loadtests/$(basename ${TEST_SCRIPT%.js})-report.html"
echo -e "  • JSON Data: loadtests/$(basename ${TEST_SCRIPT%.js})-results.json"  
echo -e "  • Grafana Dashboard: http://localhost:3001"
echo ""
