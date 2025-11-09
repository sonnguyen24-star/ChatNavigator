@echo off
echo 🚀 ChatNavigator Setup Script
echo ==============================

where node >nul 2>nul
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    exit /b 1
)

where psql >nul 2>nul
if errorlevel 1 (
    echo ❌ PostgreSQL is not installed. Please install PostgreSQL first.
    exit /b 1
)

echo ✅ Node.js and PostgreSQL are installed

echo 📦 Installing dependencies...
npm run install:all

if not exist "server\.env" (
    echo 📝 Creating .env file...
    copy server\env.example server\.env
    echo ⚠️  Please edit server\.env with your database credentials
)

echo 🔧 Generating Prisma client...
cd server
npx prisma generate

echo 🗄️  Running database migrations...
npx prisma migrate dev --name init

cd ..

echo ✅ Setup completed!
echo.
echo To start the application:
echo   npm run dev
echo.
echo Or start separately:
echo   Terminal 1: npm run server:dev
echo   Terminal 2: npm run client:dev
echo.
echo 🌐 Application will be available at:
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:5000
pause
