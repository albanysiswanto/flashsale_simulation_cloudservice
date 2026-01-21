# K6 Dashboard Fix - Troubleshooting Guide

## Issue

The k6 Load Testing Results dashboard in Grafana was showing many errors due to datasource configuration mismatch.

## Root Cause

The k6 dashboard JSON downloaded from Grafana.com uses a template variable `${DS_K6}` for the datasource, but our actual datasource is named `InfluxDB-K6`. This mismatch caused all panels to fail with "datasource not found" errors.

## Fix Applied

```bash
# Replace template variable with actual datasource name
sed -i 's/"${DS_K6}"/"InfluxDB-K6"/g' monitoring/grafana/dashboards/k6-dashboard.json

# Restart Grafana to reload dashboards
docker-compose restart grafana
```

## Verification

1. Open Grafana: <http://localhost:3001> (admin/admin)
2. Navigate to Dashboards → Browse  
3. Open "K6 Load Testing Results"
4. All panels should now load without errors

## How to Test

Run a quick k6 test to populate data:

```bash
# Quick 30-second test
k6 run --duration 30s --vus 10 --out influxdb=http://localhost:8086/k6 loadtests/normal-load.js

# Or use the web dashboard runner
./run-loadtest.sh loadtests/normal-load.js
```

Then check the Grafana dashboard - you should see:
- Virtual Users chart
- Requests per Second
- Errors Per Second
- Response time metrics

## If Errors Persist

### Check Datasource Configuration

```bash
# Verify InfluxDB is accessible
curl http://localhost:8086/ping

# Check k6 database exists
curl -s 'http://localhost:8086/query?q=SHOW+DATABASES' | grep k6

# Verify Grafana can connect
# Go to Grafana → Configuration → Data Sources → InfluxDB-K6
# Click "Save & Test"
```

### Check Dashboard Variables

In Grafana, edit the k6 dashboard and check:
1. Settings → Variables → Should show Measurement variable
2. Any panel → Edit → Data source should show "InfluxDB-K6"

### Restart Grafana

If issues persist after fixing datasource names:

```bash
docker-compose restart grafana
```

## Future Dashboard Imports

When importing new Grafana dashboards:

1. **Download the JSON** from Grafana.com
2. **Edit the JSON** to replace datasource templates:
   ```bash
   sed -i 's/"${DS_TEMPLATE}"/"YourActualDatasource"/g' dashboard.json
   ```
3. **Place in dashboards folder**: `monitoring/grafana/dashboards/`
4. **Restart Grafana**: `docker-compose restart grafana`

## Status

✅ **FIXED** - K6 dashboard datasource mapping corrected
✅ Grafana restarted and loading dashboards
✅ Test data available in InfluxDB k6 database

The k6 Load Testing Results dashboard should now display metrics correctly!
