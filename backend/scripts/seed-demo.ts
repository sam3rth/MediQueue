import 'dotenv/config';
import { PrismaClient, QueueStatus } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) } as any);

// ── Demo patient data ─────────────────────────────────────────────────────────
const DEMO_PATIENTS = [
  { name: 'Rajesh Kumar',     phone: '9812345670', age: 45, gender: 'MALE'   },
  { name: 'Priya Sharma',     phone: '9823456781', age: 32, gender: 'FEMALE' },
  { name: 'Amit Verma',       phone: '9834567892', age: 28, gender: 'MALE'   },
  { name: 'Sunita Gupta',     phone: '9845678903', age: 55, gender: 'FEMALE' },
  { name: 'Vikram Singh',     phone: '9856789014', age: 38, gender: 'MALE'   },
  { name: 'Anita Patel',      phone: '9867890125', age: 41, gender: 'FEMALE' },
  { name: 'Suresh Yadav',     phone: '9878901236', age: 60, gender: 'MALE'   },
  { name: 'Meena Joshi',      phone: '9889012347', age: 24, gender: 'FEMALE' },
  { name: 'Deepak Mishra',    phone: '9890123458', age: 50, gender: 'MALE'   },
  { name: 'Kavita Agarwal',   phone: '9801234569', age: 36, gender: 'FEMALE' },
  { name: 'Ravi Tiwari',      phone: '9712345670', age: 29, gender: 'MALE'   },
  { name: 'Pooja Srivastava', phone: '9723456781', age: 43, gender: 'FEMALE' },
  { name: 'Manoj Dubey',      phone: '9734567892', age: 55, gender: 'MALE'   },
  { name: 'Neha Pandey',      phone: '9745678903', age: 22, gender: 'FEMALE' },
  { name: 'Arun Chauhan',     phone: '9756789014', age: 48, gender: 'MALE'   },
];

/** Queue entries per day: array of patient indices + status */
const DAY_PLANS: { idx: number; status: QueueStatus; isEmergency?: boolean }[][] = [
  // day-6 (oldest)
  [
    { idx: 0, status: QueueStatus.COMPLETED },
    { idx: 1, status: QueueStatus.COMPLETED },
    { idx: 2, status: QueueStatus.COMPLETED },
    { idx: 3, status: QueueStatus.ABSENT },
    { idx: 4, status: QueueStatus.COMPLETED },
    { idx: 5, status: QueueStatus.COMPLETED },
  ],
  // day-5
  [
    { idx: 6,  status: QueueStatus.COMPLETED },
    { idx: 7,  status: QueueStatus.COMPLETED },
    { idx: 8,  status: QueueStatus.COMPLETED, isEmergency: true },
    { idx: 9,  status: QueueStatus.ABSENT },
    { idx: 10, status: QueueStatus.COMPLETED },
  ],
  // day-4
  [
    { idx: 11, status: QueueStatus.COMPLETED },
    { idx: 0,  status: QueueStatus.COMPLETED },
    { idx: 1,  status: QueueStatus.COMPLETED },
    { idx: 12, status: QueueStatus.ABSENT },
    { idx: 13, status: QueueStatus.COMPLETED },
    { idx: 14, status: QueueStatus.COMPLETED },
    { idx: 2,  status: QueueStatus.COMPLETED, isEmergency: true },
  ],
  // day-3
  [
    { idx: 3,  status: QueueStatus.COMPLETED },
    { idx: 4,  status: QueueStatus.COMPLETED },
    { idx: 5,  status: QueueStatus.COMPLETED },
    { idx: 6,  status: QueueStatus.COMPLETED },
    { idx: 7,  status: QueueStatus.ABSENT },
  ],
  // day-2
  [
    { idx: 8,  status: QueueStatus.COMPLETED },
    { idx: 9,  status: QueueStatus.COMPLETED },
    { idx: 10, status: QueueStatus.COMPLETED, isEmergency: true },
    { idx: 11, status: QueueStatus.COMPLETED },
    { idx: 12, status: QueueStatus.ABSENT },
    { idx: 13, status: QueueStatus.COMPLETED },
  ],
  // day-1 (yesterday)
  [
    { idx: 14, status: QueueStatus.COMPLETED },
    { idx: 0,  status: QueueStatus.COMPLETED },
    { idx: 1,  status: QueueStatus.COMPLETED },
    { idx: 2,  status: QueueStatus.ABSENT },
    { idx: 3,  status: QueueStatus.COMPLETED, isEmergency: true },
    { idx: 4,  status: QueueStatus.COMPLETED },
    { idx: 5,  status: QueueStatus.COMPLETED },
    { idx: 6,  status: QueueStatus.COMPLETED },
  ],
];

function getDateString(daysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

async function main() {
  // 1. Find the first doctor
  const doctor = await prisma.user.findFirst({
    where: { role: 'DOCTOR' },
    select: { id: true, username: true },
  });
  if (!doctor) throw new Error('No doctor found in the database. Register a doctor first.');
  console.log(`\n🩺  Seeding for doctor: ${doctor.username} (${doctor.id})\n`);

  // 2. Upsert all demo patients
  const patientRecords: { id: string }[] = [];
  for (const p of DEMO_PATIENTS) {
    // Find existing demo patient by phone + doctor, or create
    let patient = await prisma.patient.findFirst({
      where: { phone: p.phone, doctorId: doctor.id },
    });
    if (!patient) {
      patient = await prisma.patient.create({
        data: {
          name: p.name,
          phone: p.phone,
          age: p.age,
          gender: p.gender as any,
          doctorId: doctor.id,
        },
      });
    }
    patientRecords.push(patient);
    console.log(`   ✔ Patient: ${p.name}`);
  }
  console.log(`\n   ${patientRecords.length} patients ready.\n`);

  // 3. Create sessions + queue entries for past 6 days
  for (let daysAgo = 6; daysAgo >= 1; daysAgo--) {
    const dateStr = getDateString(daysAgo);
    const plan = DAY_PLANS[6 - daysAgo];

    // Upsert session (won't recreate if already exists)
    let session = await prisma.queueSession.findUnique({
      where: { doctorId_date: { doctorId: doctor.id, date: dateStr } },
    });

    if (!session) {
      session = await prisma.queueSession.create({
        data: {
          doctorId: doctor.id,
          date: dateStr,
          isActive: true,
          counter: { create: { currentNumber: plan.length } },
        },
      });
    } else {
      // Make sure counter exists
      await prisma.queueCounter.upsert({
        where: { sessionId: session.id },
        update: { currentNumber: plan.length },
        create: { sessionId: session.id, currentNumber: plan.length },
      });
    }

    // Clear existing entries so re-running is safe
    await prisma.queue.deleteMany({ where: { sessionId: session.id } });

    // Insert queue entries
    for (let i = 0; i < plan.length; i++) {
      const entry = plan[i];
      const patient = patientRecords[entry.idx];
      await prisma.queue.create({
        data: {
          patientId: patient.id,
          sessionId: session.id,
          queueNumber: entry.isEmergency ? null : i + 1,
          sortOrder: (i + 1) * 1000,
          isEmergency: entry.isEmergency ?? false,
          status: entry.status,
        },
      });
    }

    console.log(`   📅  ${dateStr}  —  ${plan.length} entries seeded`);
  }

  console.log('\n✅  Seed complete! Open the app and browse the date tabs.\n');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
