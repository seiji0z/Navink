import { Queue, QueueEvents } from 'bullmq'

const connection = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT || 6379),
}

export const printQueue = new Queue('print-queue', { connection })
export const printQueueEvents = new QueueEvents('print-queue', { connection })

export async function enqueuePrintJob(jobData: any) {
  return await printQueue.add('print', jobData, { attempts: 3 })
}
