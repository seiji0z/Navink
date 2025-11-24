import { Router } from 'express'
import { requireAuth, AuthRequest } from '../middleware/auth'
import prisma from '../prismaClient'
import { enqueuePrintJob } from '../queues/printQueue'

const router = Router()

// Create a print request and enqueue a print job
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ error: 'Unauthorized' })

    const request = await prisma.print_Request.create({
      data: {
        student_id: userId,
        printer_id: body.printer_id || null,
        file_name: body.file_name || null,
        paper_size: body.paper_size || null,
        num_pages: body.num_pages || null,
        num_copies: body.num_copies || null,
        print_type: body.print_type || null,
        datetime_requested: new Date(),
        remarks: body.remarks || null,
      },
    })

    // add to print queue
    await enqueuePrintJob({ requestId: request.request_id, studentId: userId })

    return res.status(201).json({ request })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Get a print request
router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  const request = await prisma.print_Request.findUnique({ where: { request_id: id } })
  if (!request) return res.status(404).json({ error: 'Not found' })
  return res.json({ request })
})

export default router
