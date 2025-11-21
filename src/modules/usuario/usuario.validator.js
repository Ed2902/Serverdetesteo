const { body, param } = require('express-validator')

// Validaciones para la creación de usuario
exports.validateCreate = [
  body('username').notEmpty().withMessage('El usuario es requerido'),
  body('password').notEmpty().withMessage('La contraseña es requerida'),
]

// Validaciones para la actualización de usuario
exports.validateUpdate = [
  param('id').isInt().withMessage('ID inválido'),
  body('username').optional().notEmpty(),
  body('password').optional().notEmpty(),
  body('activo').optional().isBoolean(),
]

// Validaciones para el ID de usuario
exports.validateIdParam = [param('id').isInt().withMessage('ID inválido')]

// Validación para cambio de contraseña (usuario autenticado)
exports.validatePasswordUpdate = [
  body('password_actual')
    .notEmpty()
    .withMessage('La contraseña actual es obligatoria'),
  body('nueva_password')
    .isLength({ min: 6 })
    .withMessage('La nueva contraseña debe tener al menos 6 caracteres'),
]

// Validación para reinicio de contraseña (por admin)
exports.validateResetPassword = [
  body('nueva_password')
    .isLength({ min: 6 })
    .withMessage('La nueva contraseña debe tener al menos 6 caracteres'),
]
