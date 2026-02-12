#!/bin/bash
set -e

test -f package-lock.json

test -f .baseline/run/latest-run-id.txt

test -f docs/compliance/production-certificate.md

test -f src/core/guards/SafetyGuard.tsx

test -f src/core/auth/BiometricAuth.ts

test -f tests/e2e/money.comprehensive.ts

test -f tests/e2e/wellness.insights.ts

test -f tests/performance/sync.stress.ts

echo "✅ Core release gates present"
