const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const { json, urlencoded } = require('express')
const errorHandler = require('./middlewares/errorHandler')
const notFound = require('./middlewares/notFound')
const authMiddleware = require('./middlewares/auth.middleware')
const sanitizeRequest = require('./middlewares/sanitizeRequest')
require('dotenv').config()

const app = express()

// Configuración de CORS dinámica
const allowedOrigins = [
  'https://appfastway.com',
  'https://www.appfastway.com',
  'https://app.appfastway.com',
  'https://mcp.appfastway.com',
  'http://localhost:3000',
  'http://localhost:5173',
]

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  methods: 'GET,POST,PUT,DELETE,OPTIONS,PATCH',
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}

app.use(cors(corsOptions))

// Seguridad
app.use(
  helmet({
    frameguard: false,
  })
)

const frontendURL = process.env.FRONTEND_URL || 'https://app.appfastway.com'

app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', `ALLOW-FROM ${frontendURL}`)
  res.setHeader(
    'Content-Security-Policy',
    `frame-ancestors 'self' ${frontendURL}`
  )
  next()
})

// Parsers
app.use(json({ limit: '10mb' }))
app.use(urlencoded({ extended: true }))

// Sanitización
app.use(sanitizeRequest)

// Relaciones solo Usuario ↔ Personal
require('./model/associations')

// Rutas públicas
app.use('/api/auth', require('./modules/usuario/auth.routes'))

// Autenticación global (excepto auth)
app.use((req, res, next) => {
  if (req.path.startsWith('/api/auth')) return next()
  return authMiddleware(req, res, next)
})

// Rutas disponibles
const rutas = [
  ['personal', './modules/personal/personal.routes'],
  ['usuario', './modules/usuario/usuario.routes'],
]

rutas.forEach(([nombre, rutaPath]) => {
  try {
    const ruta = require(rutaPath)
    console.log(`✅ ${nombre} cargado`)
    app.use(`/api/${nombre}`, ruta)
  } catch (err) {
    console.error(`❌ Error cargando módulo [${nombre}]:`, err.message)
  }
})

// 404 y errores
app.use(notFound)
app.use(errorHandler)

module.exports = app
