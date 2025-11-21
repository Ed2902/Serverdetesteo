const { sequelize } = require('./config/db') // Importando la instancia de Sequelize
const app = require('./app')

// Tomar el puerto desde las variables de entorno del sistema
const PORT = process.env.PORT

// Validación de la variable de entorno PORT
if (!PORT) {
  console.error(
    '❌ La variable de entorno PORT no está definida en process.env'
  )
  process.exit(1)
}

// Función principal para iniciar el servidor
const startServer = async () => {
  try {
    await sequelize.authenticate() // Verifica conexión a la base de datos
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
