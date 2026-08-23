# Multi-stage Dockerfile for Story Connect SaaS Platform

FROM node:20-alpine AS base
WORKDIR /app

# Install root dependencies
COPY package*.json ./
COPY shared/package*.json ./shared/
COPY server/package*.json ./server/
COPY client/package*.json ./client/
RUN npm ci

# Copy source code
COPY . .

# Build shared library and full applications
RUN npm run build

# Production Server Runner Stage
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/server/dist ./server/dist
COPY --from=base /app/server/package.json ./server/
COPY --from=base /app/server/prisma ./server/prisma
COPY --from=base /app/server/node_modules/.prisma ./server/node_modules/.prisma
COPY --from=base /app/shared ./shared
COPY --from=base /app/dist ./dist

# Railway injects PORT dynamically — default to 4000 if not set
ENV PORT=4000

# entrypoint: run DB migrations then start the server
CMD ["sh", "-c", "cd server && npx prisma migrate deploy && cd .. && npm run start -w server"]

