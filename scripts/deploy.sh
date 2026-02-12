#!/bin/bash
set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "🚀 LifeHQ Production Deployment"
echo "==============================="

ENVIRONMENT="${1:-staging}"
TAG="${2:-latest}"
PROFILE="${ENVIRONMENT}"

echo -e "\n${YELLOW}🔍 Running pre-deployment verification...${NC}"

if [ ! -f package-lock.json ]; then
    echo -e "${RED}❌ package-lock.json missing${NC}"
    exit 1
fi

if [ ! -f .baseline/run/latest-run-id.txt ]; then
    echo -e "${RED}❌ Baseline artifacts missing - run CI first${NC}"
    exit 1
fi

if [ ! -f dist/sw.js ]; then
    echo -e "${YELLOW}⚠️  dist/sw.js missing, rebuilding...${NC}"
    npm ci && npm run build
fi

if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Pre-deployment verification passed${NC}"

echo -e "\n${YELLOW}🐳 Building Docker images...${NC}"
docker-compose -f docker-compose.prod.yml build

echo -e "\n${YELLOW}🗄️  Running database migrations...${NC}"
docker-compose -f docker-compose.prod.yml --profile "$PROFILE" up -d postgres redis
sleep 10
docker-compose -f docker-compose.prod.yml --profile "$PROFILE" exec -T api_gateway alembic upgrade head

echo -e "\n${YELLOW}🔍 Verifying migration...${NC}"
docker-compose -f docker-compose.prod.yml --profile "$PROFILE" exec -T api_gateway python scripts/verify_migration.py --environment "$ENVIRONMENT"

echo -e "\n${YELLOW}🚀 Starting services...${NC}"
docker-compose -f docker-compose.prod.yml --profile "$PROFILE" up -d

echo -e "\n${YELLOW}❤️  Waiting for healthchecks...${NC}"
sleep 30

FAILED=0
while read -r service; do
    STATUS=$(docker-compose -f docker-compose.prod.yml ps --format json "$service" | jq -r '.Health // "unknown"')
    if [ "$STATUS" != "healthy" ]; then
        echo -e "${RED}❌ $service: $STATUS${NC}"
        FAILED=$((FAILED+1))
    else
        echo -e "${GREEN}✅ $service: healthy${NC}"
    fi
done < <(docker-compose -f docker-compose.prod.yml ps --services)

if [ $FAILED -gt 0 ]; then
    echo -e "${RED}❌ $FAILED services unhealthy, rolling back...${NC}"
    docker-compose -f docker-compose.prod.yml --profile "$PROFILE" down
    exit 1
fi

echo -e "\n${GREEN}✅ Deployment to $ENVIRONMENT complete${NC}"
echo -e "📊 Dashboard: https://${ENVIRONMENT}.lifehq.io"
echo -e "📈 Grafana: https://grafana.${ENVIRONMENT}.lifehq.io"
