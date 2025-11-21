const multer = require('multer')
const path = require('path')
const fs = require('fs')

// Middleware de almacenamiento dinámico para clientes o proveedores
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const tipo = req.uploadTipo || 'clientes' // puede ser 'clientes' o 'proveedores'
    const id = req.body.id_Cliente || req.body.id_proveedor || req.params.id

    const nombreCarpeta =
      tipo === 'clientes' ? `cliente-${id}` : `proveedor-${id}`

    const folder = path.join('uploads', tipo, nombreCarpeta)

    fs.mkdirSync(folder, { recursive: true })
    cb(null, folder)
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    const fieldName = file.fieldname.replace(/\s/g, '_')
    cb(null, `${fieldName}-${Date.now()}${ext}`)
  },
})

const fileFilter = (req, file, cb) => {
  const allowed = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ]
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Solo se permiten archivos PDF o Word'), false)
  }
}

const uploadDocs = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
})

module.exports = uploadDocs
