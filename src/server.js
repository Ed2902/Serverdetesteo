const { sequelize } = require('./config/db') // Instancia sequelize
const app = require('./app')

const PORT = process.env.PORT

if (!PORT) {
  console.error('❌ La variable de entorno PORT no está definida en .env')
  process.exit(1)
}

// 🐞 Captura de errores globales para debug
process.on('uncaughtException', err => {
  console.error('💥 Uncaught Exception atrapada:')
  console.error(err.stack || err)
})
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection atrapada:')
  console.error(reason.stack || reason)
})

// Extra log para verificar que sequelize existe
console.log('🔍 sequelize en server.js:', !!sequelize)

const startServer = async () => {
  try {
    await sequelize.authenticate()
    console.log('✅ Conexión a la base de datos establecida.')

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Servidor corriendo en http://0.0.0.0:${PORT}`)
    })
  } catch (error) {
    console.error('❌ Error al conectar a la base de datos:', error)
    process.exit(1)
  }
}

startServer()
