import { Router } from 'express'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'
import prisma from '../prismaClient'

const router = Router()

// Admin: list all print requests
router.get('/print-requests', requireAuth, requireRole('STAFF'), async (_req: AuthRequest, res) => {
  try {
    const requests = await prisma.print_Request.findMany({ orderBy: { datetime_requested: 'desc' } })
    return res.json({ requests })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Admin: list current queue
router.get('/print-queue', requireAuth, requireRole('STAFF'), async (_req: AuthRequest, res) => {
  try {
    const queue = await prisma.print_Queue.findMany({ orderBy: { datetime_added: 'asc' } })
    return res.json({ queue })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
