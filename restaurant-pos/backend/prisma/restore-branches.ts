import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.branch.updateMany({
    where: { deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  console.log(JSON.stringify(result));
}

main().finally(() => prisma.$disconnect());
