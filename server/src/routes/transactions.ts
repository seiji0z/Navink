import { Router } from 'express'
import { requireAuth, AuthRequest } from '../middleware/auth'
import prisma from '../prismaClient'

const router = Router()

// Create a transaction for a print request (staff action)
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { request_id, issued_by, tokens_deducted, status } = req.body
    if (!request_id) return res.status(400).json({ error: 'Missing request_id' })

    const transaction = await prisma.print_Transaction.create({
      data: {
        request_id: Number(request_id),
        issued_by: issued_by || req.user?.id,
        tokens_deducted: tokens_deducted || 0,
        datetime_approved: new Date(),
        status: status || 'approved',
      },
    })

    return res.status(201).json({ transaction })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Update transaction status (e.g., printed, collected)
router.put('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id)
    const data: any = {}
    if (req.body.status) data.status = req.body.status
    if (req.body.datetime_printed) data.datetime_printed = new Date(req.body.datetime_printed)
    if (req.body.datetime_collected) data.datetime_collected = new Date(req.body.datetime_collected)

    const updated = await prisma.print_Transaction.update({ where: { transaction_id: id }, data })
    return res.json({ transaction: updated })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
