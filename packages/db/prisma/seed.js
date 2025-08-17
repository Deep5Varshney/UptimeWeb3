import { PrismaClient } from "../generated/prisma/index.js";
const prisma = new PrismaClient();
const USER_ID = "13";

async function seed() {
  // Create a user
  await prisma.user.create({
    data: {
      id: USER_ID,
      email: "test@test.com"
    }
  });

  // Create a website linked to that user
  const website = await prisma.website.create({
    data: {
      url: "https://testUrlWeb.com",
      userId: USER_ID
    }
  });

  // Create a validator
  const validator = await prisma.validator.create({
    data: {
      publicKey: "0x215387639",
      location: "Delhi",
      ip: "127.0.0.10"
    }
  });

  // Create ticks
  await prisma.websiteTick.createMany({
    data: [
      {
        websiteId: website.id,
        status: "Good",
        createdAt: new Date(),
        latency: 100,
        validatorId: validator.id
      },
      {
        websiteId: website.id,
        status: "Good",
        createdAt: new Date(Date.now() - 1000 * 60 * 3), // 10 mins ago
        latency: 100,
        validatorId: validator.id
      },
      {
        websiteId: website.id,
        status: "Good",
        createdAt: new Date(Date.now() - 1000 * 60 * 4), // 20 mins ago
        latency: 100,
        validatorId: validator.id
      }
    ]
  });
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
