import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Seed is disabled in production");
  console.log("Seed intentionally creates no real rooms. Use the UI to create synthetic development rooms.");
  await prisma.roomEvent.deleteMany({ where: { eventType: "synthetic_seed_placeholder" } });
}

main().finally(async () => prisma.$disconnect());
