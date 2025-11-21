const multer = require('multer')
const path = require('path')
const fs = require('fs')

// Destino exclusivo para las imágenes de "news"
const NEWS_DIR = path.join(process.cwd(), 'uploads', 'new')
fs.mkdirSync(NEWS_DIR, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, NEWS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const base = path
      .basename(file.originalname, ext)
      .replace(/\s+/g, '_')
      .replace(/[^\w.-]/g, '')
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
    cb(null, `news-${unique}-${base}${ext}`)
  },
})

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
  if (allowed.includes(file.mimetype)) return cb(null, true)
  cb(new Error('Solo se permiten imágenes (jpg, jpeg, png, webp).'), false)
}

const newsUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
})

module.exports = newsUpload
