import prisma from '../src/prismaClient'
import bcrypt from 'bcryptjs'

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com'
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'changeme'

  const existing = await prisma.authUser.findUnique({ where: { email: adminEmail } })
  if (existing) {
    console.log('Admin user already exists')
    return
  }

  const hash = await bcrypt.hash(adminPassword, 12)
  const id = (globalThis as any).crypto?.randomUUID?.() || require('crypto').randomUUID()

  await prisma.authUser.create({
    data: {
      id,
      email: adminEmail,
      passwordHash: hash,
      role: 'ADMIN',
    },
  })

  await prisma.staff.create({ data: { user_id: id, full_name: 'Administrator', email: adminEmail } })
  console.log('Seeded admin user:', adminEmail)

  // Create a demo student account for development
  const demoEmail = process.env.SEED_STUDENT_EMAIL || 'student@example.com'
  const demoPassword = process.env.SEED_STUDENT_PASSWORD || 'password'
  const existingStudent = await prisma.authUser.findUnique({ where: { email: demoEmail } })
  if (!existingStudent) {
    const studentHash = await bcrypt.hash(demoPassword, 12)
    const sid = (globalThis as any).crypto?.randomUUID?.() || require('crypto').randomUUID()
    await prisma.authUser.create({ data: { id: sid, email: demoEmail, passwordHash: studentHash, role: 'STUDENT' } })
    await prisma.student.create({ data: { user_id: sid, full_name: 'Demo Student', course: 'CS', year_level: 1, token_balance: 500, email: demoEmail } })
    console.log('Seeded demo student:', demoEmail)
  } else {
    console.log('Demo student already exists')
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
