const multer = require('multer')
const path = require('path')
const fs = require('fs')

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const idLote = req.params.id || req.body.Id_lote
    if (!idLote) {
      return cb(
        new Error('Falta Id_lote para construir la ruta de almacenamiento'),
        null
      )
    }
    const folder = path.join(
      process.cwd(),
      'uploads',
      'compras',
      `lote-${idLote}`
    )
    fs.mkdirSync(folder, { recursive: true })
    cb(null, folder)
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) // conserva extensión original
    const field = (file.fieldname || 'doc').replace(/\s+/g, '_')
    cb(null, `${field}-${Date.now()}${ext}`)
  },
})

const allowedMimes = new Set([
  // PDF
  'application/pdf',
  // Word
  'application/msword', // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  // Excel
  'application/vnd.ms-excel', // .xls
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
])

const fileFilter = (req, file, cb) => {
  if (allowedMimes.has(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Solo se permiten archivos PDF, Word o Excel'), false)
  }
}

const uploadComprasDocs = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB
  },
})

module.exports = uploadComprasDocs
