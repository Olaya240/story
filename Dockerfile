# ==============================================================================
# Multi-Stage Production Dockerfile for Story Connect Backend & API
# ==============================================================================

# --- Stage 1: Build Stage ---
FROM node:20-alpine AS base
WORKDIR /app

# Install build tools if needed
RUN apk add --no-cache openssl libc6-compat

# Copy workspace package manifests
COPY package*.json ./
COPY shared/package*.json ./shared/
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Clean install all dependencies
RUN npm ci

# Copy source trees and configuration
COPY tsconfig.json ./
COPY shared ./shared
COPY server ./server
COPY client ./client

# Generate Prisma client for Linux container runtime
RUN npx prisma generate --schema=server/prisma/schema.prisma

# Compile all workspaces (shared library, backend, frontend)
RUN npm run build

# --- Stage 2: Production Runner Stage ---
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Install runtime dependencies required by Prisma engine
RUN apk add --no-cache openssl libc6-compat

# Copy package manifests and compiled artifacts
COPY package*.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/server/dist ./server/dist
COPY --from=base /app/server/package.json ./server/package.json
COPY --from=base /app/server/prisma ./server/prisma
COPY --from=base /app/shared ./shared
COPY --from=base /app/dist ./dist

# Provide fallback PORT (overridden dynamically by PaaS / container runtime)
ENV PORT=4000
EXPOSE 4000

# Healthcheck definition
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:${PORT:-4000}/health || exit 1

# Apply pending production migrations then start Express API
CMD ["sh", "-c", "cd server && npx prisma migrate deploy && cd .. && npm run start -w server"]
