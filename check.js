const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const apps = await prisma.application.findMany({ where: { status: 'Queued' }, take: 5, orderBy: { createdAt: 'desc' } })
  console.log("Recent Applications:")
  apps.forEach(app => {
    console.log(`- ID: ${app.id}, Status: '${app.status}', Scheduled: ${app.scheduledAt}, Thread: ${app.threadId}`)
  })
}

main().finally(() => prisma.$disconnect())
