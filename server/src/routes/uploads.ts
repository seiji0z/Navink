import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()

const uploadsDir = path.join(__dirname, '..', '..', 'uploads')
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true })

// storage with bucket subfolders (matches Supabase buckets: print-files, reports)
const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    // bucket may be sent as a form field or query param
    const bucket = (req.body?.bucket as string) || (req.query?.bucket as string) || 'print-files'
    const dest = path.join(uploadsDir, bucket)
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true })
    cb(null, dest)
  },
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
})

const upload = multer({ storage })

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' })
  // file.path is absolute on server; return a public path relative to /uploads
  // Determine bucket from file path
  const relative = req.file.path.split(path.join('uploads')).pop()
  const publicPath = `/uploads${relative?.replace(/\\/g, '/')}`
  return res.json({ path: publicPath, filename: req.file.filename })
})

// List files in a bucket/prefix with basic metadata
router.get('/list', (req, res) => {
  try {
    const bucket = (req.query.bucket as string) || 'print-files'
    const prefix = (req.query.prefix as string) || ''
    const search = (req.query.search as string) || ''
    const limit = Number(req.query.limit || 100)

    const base = path.join(__dirname, '..', '..', 'uploads', bucket, prefix)
    if (!fs.existsSync(base)) return res.json({ files: [] })

    const entries = fs.readdirSync(base, { withFileTypes: true })
      .filter(e => e.isFile())
      .map(e => {
        const p = path.join(base, e.name)
        const stat = fs.statSync(p)
        return {
          name: e.name,
          metadata: { size: stat.size, modified: stat.mtime },
          path: `/uploads/${bucket}/${prefix ? prefix + '/' : ''}${e.name}`.replace(/\\/g, '/'),
        }
      })
      .filter(f => f.name.includes(search))
      .slice(0, limit)

    return res.json({ files: entries })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

// Download a file proxy (returns binary)
router.get('/download', (req, res) => {
  try {
    const filePath = req.query.path as string
    if (!filePath) return res.status(400).json({ error: 'Missing path' })
    const abs = path.join(__dirname, '..', '..', filePath.replace(/^\//, ''))
    if (!fs.existsSync(abs)) return res.status(404).json({ error: 'Not found' })
    return res.sendFile(abs)
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
