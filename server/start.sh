#!/bin/bash

# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Start the application
node dist/index.js