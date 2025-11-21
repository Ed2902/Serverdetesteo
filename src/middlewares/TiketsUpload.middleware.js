const path = require('path')
const fs = require('fs')
const crypto = require('crypto')
const multer = require('multer')

// ==========================
// Configuración ajustable
// ==========================
const ROOT_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'tikets')
const MAX_FILE_SIZE = 20 * 1024 * 1024
const MAX_FILES = 1 // ✅ solo 1 archivo por mensaje

const ALLOWED_MIME_SET = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/m4a',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
])

// ==========================
// Helpers
// ==========================
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true })
}

function safeBaseName(originalName) {
  const name =
    originalName
      .replace(/[^a-zA-Z0-9.\-_\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 80) || 'file'
  return name
}

function uniqueName(originalName) {
  const ext = path.extname(originalName) || ''
  const base = path.basename(originalName, ext)
  const rand = crypto.randomBytes(6).toString('hex')
  const ts = Date.now()
  return `${safeBaseName(base)}_${ts}_${rand}${ext.toLowerCase()}`
}

function getTicketFolder(ticketId) {
  const d = new Date()
  const yyyy = String(d.getFullYear())
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return path.join(ROOT_UPLOAD_DIR, String(ticketId), yyyy, mm)
}

// ==========================
// Multer Storage
// ==========================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const ticketId = req.params.ticketId || req.body.id_tiket || 'misc'
    const dest = getTicketFolder(ticketId)
    try {
      ensureDir(dest)
      cb(null, dest)
    } catch (err) {
      cb(err)
    }
  },
  filename: (req, file, cb) => {
    cb(null, uniqueName(file.originalname || 'file'))
  },
})

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_SET.has(file.mimetype)) {
    return cb(
      new multer.MulterError(
        'LIMIT_UNEXPECTED_FILE',
        `Tipo de archivo no permitido: ${file.mimetype}`
      ),
      false
    )
  }
  cb(null, true)
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
  },
})

// ==========================
// Handler de errores de upload
// ==========================
function uploadErrorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    let msg = err.message

    if (err.code === 'LIMIT_FILE_SIZE') {
      msg = `Archivo supera el límite de ${Math.round(
        MAX_FILE_SIZE / (1024 * 1024)
      )}MB`
    }

    if (err.code === 'LIMIT_FILE_COUNT') {
      msg = `Demasiados archivos. Máximo permitido: ${MAX_FILES}`
    }

    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      msg = `Campo o tipo de archivo no permitido. Solo se acepta 1 archivo en la petición y debe ser de un tipo válido.`
    }

    return res.status(400).json({
      ok: false,
      error: 'UPLOAD_ERROR',
      message: msg,
    })
  }

  if (err) {
    return res.status(500).json({
      ok: false,
      error: 'UPLOAD_ERROR',
      message: err.message,
    })
  }

  next()
}

// ==========================
// MIDDLEWARE QUE PROCESA ARCHIVOS
// ==========================
function processFileUploads(req, res, next) {
  try {
    // Con upload.any() puede venir en req.files (array) con cualquier nombre de campo
    const file =
      req.file ||
      (Array.isArray(req.files) && req.files.length > 0 ? req.files[0] : null)

    // Rechazo explícito si vienen > 1 (por si el cliente intenta forzar varios)
    if (Array.isArray(req.files) && req.files.length > 1) {
      return res.status(400).json({
        ok: false,
        error: 'UPLOAD_ERROR',
        message: `Demasiados archivos. Máximo permitido: ${MAX_FILES}`,
      })
    }

    if (file) {
      const ticketId = req.params.ticketId || req.body.id_tiket
      if (!ticketId) {
        return res.status(400).json({
          ok: false,
          error: 'MISSING_TICKET_ID',
          message: 'ticketId es requerido para procesar archivos',
        })
      }

      const d = new Date()
      const yyyy = String(d.getFullYear())
      const mm = String(d.getMonth() + 1).padStart(2, '0')

      const relativePath = `uploads/tikets/${ticketId}/${yyyy}/${mm}/${file.filename}`

      // ✅ La BD espera JSON válido en `adjunto`: guardamos la ruta como JSON string
      req.body._adjuntosJSON = JSON.stringify(relativePath)

      console.log(
        '✅ Archivo procesado para ticket:',
        ticketId,
        '→',
        relativePath
      )
    } else {
      req.body._adjuntosJSON = null
    }

    next()
  } catch (error) {
    console.error('❌ Error procesando archivo:', error.message)
    res.status(400).json({
      ok: false,
      error: 'FILE_PROCESSING_ERROR',
      message: error.message,
    })
  }
}

module.exports = {
  upload,
  uploadErrorHandler,
  processFileUploads, // ✅ exportado correctamente
  ALLOWED_MIME_SET,
  MAX_FILE_SIZE,
  MAX_FILES,
}
