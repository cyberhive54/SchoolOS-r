#!/bin/bash
set -e

echo "=== SchoolOS Startup ==="

# --- Start Redis in background ---
echo "[1/4] Starting Redis..."
redis-server --daemonize yes --logfile /tmp/redis.log --port 6379
sleep 1
redis-cli ping && echo "Redis OK" || echo "Redis may not be ready yet"

# --- Build backend if dist is missing ---
echo "[2/4] Checking backend build..."
if [ ! -f backend/dist/main.js ]; then
  echo "Building backend..."
  cd backend
  rm -f tsconfig.build.tsbuildinfo
  ./node_modules/.bin/tsc -p tsconfig.build.json
  cd ..
fi
echo "Backend build OK"

# --- Run database migrations ---
echo "[3/4] Running database migrations..."
cd backend
pnpm run migration:run 2>&1 || echo "Note: Migrations skipped or already up to date"
cd ..
echo "Migrations done"

# --- Start backend in background ---
echo "[4/4] Starting NestJS backend on port 3001..."
cd backend
TS_NODE_PROJECT=tsconfig.paths.json node -r tsconfig-paths/register dist/main.js &
BACKEND_PID=$!
cd ..

sleep 3
echo "Backend PID: $BACKEND_PID"

# --- Start Next.js frontend in background ---
echo "Starting Next.js frontend on port 5000..."
cd frontend
PORT=5000 pnpm run dev &
FRONTEND_PID=$!
cd ..

# --- Wait for Next.js to be ready ---
echo "Waiting for frontend to be ready..."
for i in $(seq 1 30); do
  if curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/ 2>/dev/null | grep -qE "^[23]"; then
    echo "Frontend is up"
    break
  fi
  sleep 1
done

# --- Pre-warm pages so first user request is instant ---
echo "Pre-warming pages..."
curl -s -o /dev/null http://localhost:5000/ || true
curl -s -o /dev/null http://localhost:5000/login || true
echo "Pre-warm done"

# --- Keep process alive ---
wait $FRONTEND_PID
