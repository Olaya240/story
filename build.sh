#!/bin/bash
set -e

# Always run from the repo root, regardless of where Vercel starts
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR" && pwd)"

echo "Building from repo root: $REPO_ROOT"

# Build shared types
echo "=== Building @story/shared ==="
cd "$REPO_ROOT/shared"
npx tsc -p tsconfig.json

# Build client
echo "=== Building @story/client ==="
cd "$REPO_ROOT/client"
npx tsc -b
npx vite build

# Copy client/dist to root dist/
echo "=== Copying output to dist/ ==="
cd "$REPO_ROOT"
node -e "
const fs = require('fs');
fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('client/dist', 'dist', { recursive: true });
console.log('dist/ ready.');
"

echo "=== Build complete ==="
