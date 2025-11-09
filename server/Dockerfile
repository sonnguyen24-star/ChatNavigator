FROM node:20-slim AS build
WORKDIR /app

# Install dependencies including openssl
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Copy package.json & install deps
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy Prisma schema + migrations
COPY prisma ./prisma

# Generate Prisma client
RUN npx prisma generate

# Copy rest of source
COPY . .

# Build TS
RUN npm run build

# Production
FROM node:20-slim
WORKDIR /app

# Install openssl in production image
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Copy build + node_modules + prisma client
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/prisma ./prisma

CMD ["node", "dist/index.js"]
