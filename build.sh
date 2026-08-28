#!/bin/bash
set -e

# Always run from the repo root, regardless of where Vercel starts
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR" && pwd)"

echo "Building from repo root: $REPO_ROOT"

# 1. Build shared types — use -p (not -b) to always emit regardless of incremental cache
echo "=== Building @story/shared ==="
cd "$REPO_ROOT/shared"
npx tsc -p tsconfig.json
echo "Shared dist files:"
ls -la "$REPO_ROOT/shared/dist/" || echo "WARNING: shared/dist not found!"

# 2. Copy shared into server/node_modules so TypeScript can resolve @story/shared
# Use a direct copy (not symlink) to avoid any filesystem resolution issues on Vercel
echo "=== Installing @story/shared into server/node_modules ==="
mkdir -p "$REPO_ROOT/server/node_modules/@story"
rm -rf "$REPO_ROOT/server/node_modules/@story/shared"
cp -r "$REPO_ROOT/shared" "$REPO_ROOT/server/node_modules/@story/shared"
echo "Copied shared -> server/node_modules/@story/shared"

# 3. Generate Prisma client (required before server build)
echo "=== Generating Prisma client ==="
cd "$REPO_ROOT/server"
npx prisma generate

# 4. Build server TypeScript -> dist/
echo "=== Building @story/server ==="
cd "$REPO_ROOT/server"
npx tsc -p tsconfig.json --skipLibCheck

# 5. Build client with Vite
echo "=== Building @story/client ==="
cd "$REPO_ROOT/client"
npx vite build

# 6. Copy client/dist to root dist/ for Vercel output
echo "=== Copying output to dist/ ==="
cd "$REPO_ROOT"
node -e "
const fs = require('fs');
fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('client/dist', 'dist', { recursive: true });
console.log('dist/ ready.');
"

echo "=== Build complete ==="
