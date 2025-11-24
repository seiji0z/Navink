import { Router } from 'express'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'
import prisma from '../prismaClient'

const router = Router()

// List printers
router.get('/', requireAuth, async (_req: AuthRequest, res) => {
  try {
    const printers = await prisma.printer.findMany({ orderBy: { printer_name: 'asc' } })
    return res.json({ printers })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Get single printer
router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id)
    const printer = await prisma.printer.findUnique({ where: { printer_id: id } })
    if (!printer) return res.status(404).json({ error: 'Not found' })
    return res.json({ printer })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Create printer (staff only)
router.post('/', requireAuth, requireRole('STAFF'), async (req: AuthRequest, res) => {
  try {
    const { printer_name, location, status, ink_level } = req.body
    const created = await prisma.printer.create({
      data: {
        printer_name: printer_name || null,
        location: location || null,
        status: status || 'idle',
        ink_level: ink_level ?? null,
        last_updated: new Date(),
      },
    })
    return res.status(201).json({ printer: created })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Update printer (staff only)
router.put('/:id', requireAuth, requireRole('STAFF'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id)
    const data: any = {}
    if (req.body.printer_name) data.printer_name = req.body.printer_name
    if (req.body.location) data.location = req.body.location
    if (req.body.status) data.status = req.body.status
    if (typeof req.body.ink_level !== 'undefined') data.ink_level = Number(req.body.ink_level)
    data.last_updated = new Date()

    const updated = await prisma.printer.update({ where: { printer_id: id }, data })
    return res.json({ printer: updated })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
