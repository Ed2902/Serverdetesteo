const express = require('express')
const router = express.Router()
const authController = require('./auth.controller')
const { validateLogin } = require('./auth.validator') // Importamos el validador
const validate = require('../../utils/validatorResult') // Middleware para ejecutar las validaciones

// Ruta: POST /api/auth/login
router.post(
  '/login',
  validateLogin, // Usamos el validador para login
  validate, // Ejecutamos las validaciones
  authController.login // Llamamos al controlador de autenticación
)

module.exports = router
