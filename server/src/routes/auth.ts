import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../prismaClient'
import dotenv from 'dotenv'

dotenv.config()

const router = Router()

function signAccess(userId: string, role: string) {
  return jwt.sign({ sub: userId, role }, process.env.JWT_ACCESS_SECRET || 'changeme', { expiresIn: '15m' })
}

function signRefresh(userId: string) {
  return jwt.sign({ sub: userId }, process.env.JWT_REFRESH_SECRET || 'changeme', { expiresIn: '7d' })
}

router.post('/register', async (req, res) => {
  const { full_name, email, password, role } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' })

  try {
    const existing = await prisma.authUser.findUnique({ where: { email } })
    if (existing) return res.status(400).json({ error: 'Email already registered' })

    const hashed = await bcrypt.hash(password, 12)
    // generate id server-side
    const id = (globalThis as any).crypto?.randomUUID?.() || require('crypto').randomUUID()

    const authUser = await prisma.authUser.create({
      data: {
        id,
        email,
        passwordHash: hashed,
        role: role || 'STUDENT',
      },
    })

    if (role === 'STAFF' || role === 'ADMIN') {
      await prisma.staff.create({ data: { user_id: id, full_name, email } })
    } else {
      await prisma.student.create({ data: { user_id: id, full_name, email } })
    }

    const access = signAccess(authUser.id, authUser.role)
    const refresh = signRefresh(authUser.id)

    const secureFlag = process.env.NODE_ENV === 'production'
    res.cookie('access_token', access, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: 'strict',
      domain: process.env.COOKIE_DOMAIN || undefined,
    })
    res.cookie('refresh_token', refresh, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: 'strict',
      domain: process.env.COOKIE_DOMAIN || undefined,
    })
    return res.json({ access_expires_in: 15 * 60 })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' })

  try {
    const user = await prisma.authUser.findUnique({ where: { email } })
    if (!user) return res.status(401).json({ error: 'Invalid credentials' })

    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })

    const access = signAccess(user.id, user.role)
    const refresh = signRefresh(user.id)

    const secureFlag = process.env.NODE_ENV === 'production'
    res.cookie('access_token', access, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: 'strict',
      domain: process.env.COOKIE_DOMAIN || undefined,
    })
    res.cookie('refresh_token', refresh, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: 'strict',
      domain: process.env.COOKIE_DOMAIN || undefined,
    })
    return res.json({ access_expires_in: 15 * 60 })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/refresh', async (req, res) => {
  const token = req.cookies['refresh_token'] || req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Missing refresh token' })

  try {
    const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'changeme') as any
    const userId = payload.sub
    const user = await prisma.authUser.findUnique({ where: { id: userId } })
    if (!user) return res.status(401).json({ error: 'Invalid token' })

    const access = signAccess(user.id, user.role)
    const secureFlag = process.env.NODE_ENV === 'production'
    res.cookie('access_token', access, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: 'strict',
      domain: process.env.COOKIE_DOMAIN || undefined,
    })
    return res.json({ access_expires_in: 15 * 60 })
  } catch (err: any) {
    return res.status(401).json({ error: 'Invalid refresh token' })
  }
})

router.post('/logout', (_req, res) => {
  res.clearCookie('access_token')
  res.clearCookie('refresh_token')
  res.json({ ok: true })
})

router.get('/me', async (req: any, res) => {
  const token = req.cookies['access_token']
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'changeme') as any
    const id = payload.sub
    const user = await prisma.authUser.findUnique({ where: { id } })
    if (!user) return res.status(404).json({ error: 'User not found' })

    // return user profile depending on role
    if (user.role === 'STAFF' || user.role === 'ADMIN') {
      const staff = await prisma.staff.findUnique({ where: { user_id: id } })
      return res.json({ user: staff, role: user.role })
    }
    const student = await prisma.student.findUnique({ where: { user_id: id } })
    return res.json({ user: student, role: user.role })
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' })
  }
})

// Dev-only helper to login as any existing user by email. Only enabled when
// NODE_ENV !== 'production'. This is useful for local testing to quickly
// authenticate without performing a full credential check.
router.post('/dev-login', async (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(403).json({ error: 'Not allowed' })
  const { email } = req.body
  if (!email) return res.status(400).json({ error: 'Missing email' })
  try {
    const user = await prisma.authUser.findUnique({ where: { email } })
    if (!user) return res.status(404).json({ error: 'User not found' })

    const access = signAccess(user.id, user.role)
    const refresh = signRefresh(user.id)
    const secureFlag = process.env.NODE_ENV === 'production'
    res.cookie('access_token', access, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: 'strict',
      domain: process.env.COOKIE_DOMAIN || undefined,
    })
    res.cookie('refresh_token', refresh, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: 'strict',
      domain: process.env.COOKIE_DOMAIN || undefined,
    })
    return res.json({ ok: true })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
