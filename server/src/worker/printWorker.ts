import { Worker } from 'bullmq'
import logger from '../utils/logger'
import prisma from '../prismaClient'

const connection = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT || 6379),
}

const worker = new Worker(
  'print-queue',
  async job => {
    logger.info({ jobId: job.id, data: job.data }, 'processing print job')

    // Example process: mark transaction/queue status in DB
    try {
      const { requestId } = job.data as { requestId: number }
      // Update Print_Queue or Print_Request status as printing
      await prisma.print_Queue.create({
        data: {
          request_id: requestId,
          datetime_added: new Date(),
          queue_status: 'processing',
        },
      })

      // Simulate printing work
      await new Promise((r) => setTimeout(r, 2000))

      // Mark queue entry completed (simple example)
      await prisma.print_Queue.updateMany({ where: { request_id: requestId }, data: { queue_status: 'completed' } })

      return { ok: true }
    } catch (err) {
      logger.error({ err }, 'print job failed')
      throw err
    }
  },
  { connection }
)

worker.on('completed', (job) => logger.info({ id: job.id }, 'job completed'))
worker.on('failed', (job, err) => logger.error({ id: job?.id, err }, 'job failed'))

export default worker
