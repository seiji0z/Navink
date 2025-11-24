import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import prisma from '../prismaClient'
import { v4 as uuidv4 } from 'uuid'
import path from 'path'
import fs from 'fs'

const router = Router()

// Generate a simple report record and write a placeholder file (CSV)
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { name, type, date_range } = req.body
    const id = uuidv4()
    const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'reports')
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true })
    const filename = `${Date.now()}-${id}.csv`
    const filepath = path.join(uploadsDir, filename)
    fs.writeFileSync(filepath, 'generated_at,placeholder\n')

    const report = await prisma.report.create({
      data: {
        id,
        name: name || `report-${id}`,
        type: type || 'csv',
        date_range: date_range || '',
        generated_by: req.user?.id || 'system',
        created_at: new Date(),
        file_path: `/uploads/reports/${filename}`,
      },
    })

    return res.status(201).json({ report })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

router.get('/', requireAuth, async (_req, res) => {
  const reports = await prisma.report.findMany({ orderBy: { created_at: 'desc' } })
  return res.json({ reports })
})

export default router
