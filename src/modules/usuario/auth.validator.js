const { body } = require('express-validator')

// Validaciones para el login
exports.validateLogin = [
  body('username').notEmpty().withMessage('El usuario es obligatorio'),
  body('password').notEmpty().withMessage('La contraseña es obligatoria'),
]
