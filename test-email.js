require('dotenv').config();
const nodemailer = require('nodemailer');
const {PrismaClient} = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  const account = await prisma.account.findFirst({
    where: {user: {email: 'vivekmishra1322@gmail.com'}},
    include: {user: true}
  });

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2',
      user: account.user.email,
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      refreshToken: account.refresh_token,
    }
  });

  try {
    const res = await transporter.verify();
    console.log("Transporter verification:", res);
  } catch (e) {
    console.error("Transporter verification failed:", e);
  }
}

test().finally(()=>prisma.$disconnect());
