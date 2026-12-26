# Build stage
FROM node:20-alpine AS builder

# The build may start in the repository's top folder (Coolify's default) or in my-app: both work
WORKDIR /src
COPY . .
RUN mkdir /app && if [ -f my-app/package.json ]; then cp -R my-app/. /app/; else cp -R . /app/; fi

WORKDIR /app

# Install dependencies
RUN npm ci --legacy-peer-deps

# Build the application
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Copy built assets from builder
COPY --from=builder /app/dist ./dist

# The server: static files plus the shared countdown (no packages needed)
COPY --from=builder /app/package.json ./
COPY --from=builder /app/server ./server

# Expose port 3000
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000 || exit 1

CMD ["node", "server/index.js"]
