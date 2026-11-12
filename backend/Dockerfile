# DPDP Compliance Management System — NestJS Backend API Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Install system dependencies needed for native modules (OpenSSL for Prisma)
RUN apk add --no-cache openssl

# Copy package configurations
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies and generate Prisma client
RUN npm ci --prefer-offline || npm install
RUN npx prisma generate

# Copy application source code
COPY tsconfig*.json ./
COPY nest-cli.json ./
COPY src ./src/

# Compile TypeScript
RUN npm run build

# Production runtime stage
FROM node:20-alpine AS runner

WORKDIR /app

RUN apk add --no-cache openssl

ENV NODE_ENV=production
ENV PORT=4000

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci --only=production --prefer-offline || npm install --omit=dev
RUN npx prisma generate

# Copy compiled artifacts from builder
COPY --from=builder /app/dist ./dist

EXPOSE 4000

CMD ["node", "dist/main.js"]

