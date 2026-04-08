#!/usr/bin/env bash
# Run pos build pipeline
set -euo pipefail
npx pos build "$@"
