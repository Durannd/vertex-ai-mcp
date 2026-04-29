# --- Stage 1: Build ---
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm install

# Copy source code and config
COPY tsconfig.json ./
COPY src ./src

# Build the project
RUN npm run build

# --- Stage 2: Runtime ---
FROM node:20-slim

WORKDIR /app

# Copy only production dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy built files from builder
COPY --from=builder /app/dist ./dist

# The MCP server runs over stdio, so we don't expose ports.
# We expect GCP credentials to be mounted as a volume.
ENV GOOGLE_CLOUD_PROJECT_ID=""
ENV GOOGLE_CLOUD_LOCATION="global"

ENTRYPOINT ["node", "dist/index.js"]
