#!/bin/bash
set -e

# Always run from the repo root, regardless of where Vercel starts
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR" && pwd)"

echo "Building from repo root: $REPO_ROOT"

# 1. Build shared types (composite mode)
echo "=== Building @story/shared ==="
cd "$REPO_ROOT/shared"
npx tsc -b tsconfig.json

# 2. Ensure @story/shared is symlinked into node_modules
# (Vercel's npm workspace install sometimes skips workspace symlinks)
echo "=== Linking @story/shared into node_modules ==="
mkdir -p "$REPO_ROOT/node_modules/@story"
rm -rf "$REPO_ROOT/node_modules/@story/shared"
ln -sf "$REPO_ROOT/shared" "$REPO_ROOT/node_modules/@story/shared"
echo "Symlink created: node_modules/@story/shared -> $REPO_ROOT/shared"

# 3. Generate Prisma client (required before server build)
echo "=== Generating Prisma client ==="
cd "$REPO_ROOT/server"
npx prisma generate

# 4. Build server TypeScript -> dist/
echo "=== Building @story/server ==="
cd "$REPO_ROOT/server"
npx tsc -p tsconfig.json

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
