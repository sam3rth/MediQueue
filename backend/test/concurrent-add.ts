import { PrismaService } from '../src/prisma/prisma.service';
import { QueueService } from '../src/queue/queue.service';
import { QueueGateway } from '../src/gateway/queue.gateway';

async function testConcurrency() {
  console.log('🧪 Starting concurrency test...');

  const prisma = new PrismaService();
  await prisma.onModuleInit();

  const mockGateway = {
    emitQueueUpdated: () => {},
    emitQueueCalled: () => {},
    emitQueueCompleted: () => {},
    emitQueueReset: () => {},
    emitQueueReordered: () => {},
  } as any;

  const queueService = new QueueService(prisma, mockGateway);

  // 1. Ensure we have a patient to add
  let patient = await prisma.patient.findFirst();
  if (!patient) {
    patient = await prisma.patient.create({
      data: {
        name: 'Concurrency Test Patient',
        phone: '9999999999',
        age: 30,
        gender: 'MALE',
      },
    });
  }

  const doctor = await prisma.user.findFirst({ where: { role: 'DOCTOR' } });
  const doctorId = doctor?.id || patient.doctorId || 'doc_test';

  // 2. Perform 15 concurrent additions to the queue
  console.log('⚡ Triggering 15 concurrent addToQueue requests...');
  const promises = Array.from({ length: 15 }).map(() =>
    queueService.addToQueue({ patientId: patient.id }, doctorId)
  );

  try {
    const results = await Promise.all(promises);
    
    // 3. Collect and verify queue numbers
    const queueNumbers = results.map((r) => r.queueNumber);
    console.log('✅ All requests completed successfully.');
    console.log('🔢 Allocated Queue Numbers:', queueNumbers);

    const uniqueNumbers = new Set(queueNumbers);
    if (uniqueNumbers.size === queueNumbers.length) {
      console.log('🎉 SUCCESS: No duplicate queue numbers were produced! The operation is race-free.');
    } else {
      console.error('❌ FAILURE: Duplicate queue numbers were generated!', queueNumbers);
    }
  } catch (error) {
    console.error('❌ Error during concurrent requests:', error);
  } finally {
    await prisma.onModuleDestroy();
  }
}

testConcurrency().catch(console.error);
