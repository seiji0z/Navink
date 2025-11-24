import { Router } from 'express'
import prisma from '../prismaClient'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'

const router = Router()

// Get list of students (admin/staff only)
router.get('/', requireAuth as any, requireRole('STAFF') as any, async (_req, res) => {
  try {
    const students = await prisma.student.findMany()
    return res.json({ students })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Get current student profile
router.get('/me', requireAuth as any, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.id
    const student = await prisma.student.findUnique({ where: { user_id: uid } })
    if (!student) return res.status(404).json({ error: 'Student not found' })
    return res.json({ student })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Update current student profile
router.put('/me', requireAuth as any, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.id
    const { full_name, course, year_level, profile_photo } = req.body
    const updated = await prisma.student.update({
      where: { user_id: uid },
      data: { full_name, course, year_level, profile_photo },
    })
    return res.json({ student: updated })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
