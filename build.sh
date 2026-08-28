#!/bin/bash
set -e

# Always run from the repo root, regardless of where Vercel starts
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR" && pwd)"

echo "Building from repo root: $REPO_ROOT"

# Build shared types using composite build mode
echo "=== Building @story/shared ==="
cd "$REPO_ROOT/shared"
npx tsc -b tsconfig.json

# Build client with Vite (type-check already verified locally)
echo "=== Building @story/client ==="
cd "$REPO_ROOT/client"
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
