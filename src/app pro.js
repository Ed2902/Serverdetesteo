const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('./config/rateLimit')
const { json, urlencoded } = require('express')
const errorHandler = require('./middlewares/errorHandler')
const notFound = require('./middlewares/notFound')
const authMiddleware = require('./middlewares/auth.middleware')
const sanitizeRequest = require('./middlewares/sanitizeRequest')
require('dotenv').config()

const app = express()

// CORS configurado dinámicamente
const allowedOrigins = ['http://localhost:5173', 'http://localhost:8081']

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  methods: 'GET,POST,PUT,DELETE',
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}

app.use(cors(corsOptions))
app.use(helmet())
app.use(json({ limit: '10mb' }))
app.use(urlencoded({ extended: true }))
app.use(sanitizeRequest)

// Relaciones entre modelos
require('./model/associations')

// Middleware de autenticación global
app.use((req, res, next) => {
  // Permitir únicamente acceso público a POST /api/auth/login
  if (req.method === 'POST' && req.path === '/api/auth/login') {
    return next()
  }
  return authMiddleware(req, res, next)
})

// Carga modular de rutas
const rutas = [
  ['cliente', './modules/cliente/cliente.routes'],
  ['personal', './modules/personal/personal.routes'],
  ['usuario', './modules/usuario/usuario.routes'],
  ['auth', './modules/usuario/auth.routes'],
  ['proveedor', './modules/proveedor/proveedor.routes'],
  ['lote', './modules/lote/lote.routes'],
  ['producto', './modules/producto/producto.routes'],
  ['lote-producto', './modules/loteProducto/loteProducto.routes'],
  ['bodega', './modules/bodega/bodega.routes'],
  ['ubicacion', './modules/ubicacion/ubicacion.routes'],
  [
    'historial',
    './modules/historiaIngresoSalida/historiaIngresoSalida.routes.js',
  ],
  ['inventario', './modules/inventario/inventario.routes'],
  [
    'transformacion-paso',
    './modules/transformacionPaso/transformacionPaso.routes',
  ],
  [
    'historial-transformacion',
    './modules/historialTransformacion/historialTransformacion.routes',
  ],
  ['evidencias', './modules/evidencias/evidencias.routes'],
]

rutas.forEach(([nombre, path]) => {
  try {
    const ruta = require(path)
    console.log(`✅ ${nombre} cargado como`, typeof ruta)
    app.use(`/api/${nombre}`, ruta)
  } catch (err) {
    console.error(`❌ Error cargando módulo [${nombre}]:`, err.message)
  }
})

// Manejo de errores
app.use(notFound)
app.use(errorHandler)

module.exports = app
