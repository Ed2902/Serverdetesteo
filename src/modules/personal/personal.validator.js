const { body, param } = require('express-validator')

// Validaciones para la creación de personal
exports.validateCreate = [
  body('Id_personal').notEmpty().withMessage('El ID del personal es requerido'),
  body('Nombre').notEmpty().withMessage('El nombre es requerido'),
  body('Apellido').notEmpty().withMessage('El apellido es requerido'),
  body('Cargo').notEmpty().withMessage('El cargo es requerido'),
  body('id_usuario').notEmpty().withMessage('El ID de usuario es requerido'),
]

// Validaciones para la actualización de personal
exports.validateUpdate = [
  param('id').isString().withMessage('El ID debe ser una cadena de texto'),
  body('Nombre').optional().notEmpty(),
  body('Apellido').optional().notEmpty(),
  body('Cargo').optional().notEmpty(),
  body('id_usuario').optional().isInt(),
]

// Validaciones para el ID de personal
exports.validateIdParam = [
  param('id').isString().withMessage('El ID debe ser una cadena de texto'),
]
