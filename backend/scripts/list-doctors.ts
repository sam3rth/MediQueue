import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
async function main() {
  const doctors = await p.user.findMany({
    where: { role: 'DOCTOR' },
    select: { id: true, username: true, displayName: true },
  });
  console.log(JSON.stringify(doctors, null, 2));
}
main().finally(() => p.$disconnect());
