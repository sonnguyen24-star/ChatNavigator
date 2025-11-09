// Database connection check script
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

prisma
  .$connect()
  .then(() => {
    console.log('Database connection successful')
    prisma.$disconnect()
    process.exit(0)
  })
  .catch((error) => {
    console.error('Database connection failed:', error.message)
    prisma.$disconnect()
    process.exit(1)
  })
