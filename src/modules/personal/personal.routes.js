const express = require('express')
const router = express.Router()
const personalController = require('./personal.controller')
const { body, param } = require('express-validator')
const validate = require('../../utils/validatorResult')
const auth = require('../../middlewares/auth.middleware')

// Rutas CRUD de Personal

// Obtener todos los registros de personal
router.get('/', auth, personalController.getAllPersonal)

// Obtener un registro de personal por ID
router.get(
  '/:id',
  auth,
  param('id').isString().withMessage('El ID debe ser una cadena de texto'),
  validate,
  personalController.getPersonalById
)

// Crear un nuevo personal
router.post(
  '/',
  auth,
  [
    body('Id_personal')
      .notEmpty()
      .withMessage('El ID del personal es requerido'),
    body('Nombre').notEmpty().withMessage('El nombre es requerido'),
    body('Apellido').notEmpty().withMessage('El apellido es requerido'),
    body('Cargo').notEmpty().withMessage('El cargo es requerido'),
    body('id_usuario').notEmpty().withMessage('El ID de usuario es requerido'), // 👈 corregido
  ],
  validate,
  personalController.createPersonal
)

// Actualizar un registro de personal
router.put(
  '/:id',
  auth,
  [
    param('id').isString().withMessage('El ID debe ser una cadena de texto'),
    body('Nombre').optional().notEmpty(),
    body('Apellido').optional().notEmpty(),
    body('Cargo').optional().notEmpty(),
    body('id_usuario').optional().isInt(),
  ],
  validate,
  personalController.updatePersonal
)

// Eliminar un registro de personal
router.delete(
  '/:id',
  auth,
  param('id').isString().withMessage('El ID debe ser una cadena de texto'),
  validate,
  personalController.deletePersonal
)

module.exports = router
