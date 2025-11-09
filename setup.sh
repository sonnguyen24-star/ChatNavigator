#!/bin/bash

# ChatNavigator Setup Script
echo "🚀 ChatNavigator Setup Script"
echo "=============================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if PostgreSQL is running
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL is not installed. Please install PostgreSQL first."
    exit 1
fi

echo "✅ Node.js and PostgreSQL are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm run install:all

# Check if .env file exists
if [ ! -f "server/.env" ]; then
    echo "📝 Creating .env file..."
    cp server/env.example server/.env
    echo "⚠️  Please edit server/.env with your database credentials"
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
cd server
npx prisma generate

# Run database migrations
echo "🗄️  Running database migrations..."
npx prisma migrate dev --name init

cd ..

echo "✅ Setup completed!"
echo ""
echo "To start the application:"
echo "  npm run dev"
echo ""
echo "Or start separately:"
echo "  Terminal 1: npm run server:dev"
echo "  Terminal 2: npm run client:dev"
echo ""
echo "🌐 Application will be available at:"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:5000"
