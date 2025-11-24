import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import compression from 'compression'
import rateLimit from 'express-rate-limit'
import pinoHttp from 'pino-http'
import dotenv from 'dotenv'
import path from 'path'
import cookieParser from 'cookie-parser'

dotenv.config()

const app = express()

app.use(helmet())
app.use(compression())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

const allowedFrontendUrls = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL && process.env.FRONTEND_URL.replace('localhost', '127.0.0.1'),
  'http://host.docker.internal:5173',
].filter(Boolean)

app.use(
  cors({
    origin: (origin, cb) => {
      // allow non-browser requests (no origin) and requests from allowed frontends
      if (!origin) return cb(null, true)
      if (allowedFrontendUrls.includes(origin)) return cb(null, true)
      return cb(new Error('Not allowed by CORS'))
    },
    credentials: true,
  })
)

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 100,
  })
)

app.use(pinoHttp())

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')))

// Basic health route
app.get('/health', (_req, res) => res.json({ status: 'ok' }))

export default app
