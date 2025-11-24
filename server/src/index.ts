import http from 'http'
import app from './app'
import dotenv from 'dotenv'
import logger from './utils/logger'
import { Server as SocketIOServer } from 'socket.io'
import authRoutes from './routes/auth'
import uploadsRoutes from './routes/uploads'
import printsRoutes from './routes/prints'
import printersRoutes from './routes/printers'
import adminRoutes from './routes/admin'
import transactionsRoutes from './routes/transactions'
import reportsRoutes from './routes/reports'
import { printQueueEvents } from './queues/printQueue'
import studentsRoutes from './routes/students'

dotenv.config()

const port = Number(process.env.PORT || 4000)
const server = http.createServer(app)

// Attach Socket.io
const socketAllowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL && process.env.FRONTEND_URL.replace('localhost', '127.0.0.1'),
  'http://host.docker.internal:5173',
].filter(Boolean)

const io = new SocketIOServer(server, {
  cors: {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true)
      if (socketAllowedOrigins.includes(origin)) return cb(null, true)
      return cb(new Error('Not allowed by CORS'))
    },
    credentials: true,
  },
})

io.on('connection', (socket) => {
  logger.info({ sid: socket.id }, 'socket connected')
  socket.on('join', (room) => socket.join(room))
})

// Listen to queue events and broadcast to clients
;(async () => {
  await printQueueEvents.waitUntilReady()
  printQueueEvents.on('completed', async ({ jobId }) => {
    logger.info({ jobId }, 'queue job completed')
    io.emit('print:job:completed', { jobId })
  })

  printQueueEvents.on('failed', async ({ jobId, failedReason }) => {
    logger.info({ jobId, failedReason }, 'queue job failed')
    io.emit('print:job:failed', { jobId, failedReason })
  })
})()

// Mount routes
app.use('/api/auth', authRoutes)
app.use('/api/files', uploadsRoutes)
app.use('/api/prints', printsRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/transactions', transactionsRoutes)
app.use('/api/reports', reportsRoutes)
app.use('/api/printers', printersRoutes)
app.use('/api/students', studentsRoutes)

server.listen(port, () => {
  logger.info(`Server listening on port ${port}`)
})

export { io }
