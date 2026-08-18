const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function resetDb() {
  console.log("Starting database reset...");
  try {
    // Delete all applications, which will cascade delete EmailEvents and ScheduledJobs
    const appResult = await prisma.application.deleteMany();
    console.log(`Deleted ${appResult.count} applications.`);

    // Delete all campaigns, contacts, templates, logs
    await prisma.campaign.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.template.deleteMany();
    await prisma.log.deleteMany();
    await prisma.activityLog.deleteMany();
    
    console.log("Database reset complete! All user data has been cleared.");
  } catch (error) {
    console.error("Error resetting database:", error);
  } finally {
    await prisma.$disconnect();
  }
}

resetDb();
