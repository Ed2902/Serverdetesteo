const express = require('express')
const router = express.Router()
const usuarioController = require('./usuario.controller')
const usuarioValidator = require('./usuario.validator')
const validate = require('../../utils/validatorResult')
const authMiddleware = require('../../middlewares/auth.middleware')

// Obtener todos los usuarios
router.get('/', usuarioController.getAllUsuarios)

// Obtener un usuario por ID
router.get(
  '/:id',
  usuarioValidator.validateIdParam,
  validate,
  usuarioController.getUsuarioById
)

// Crear nuevo usuario
router.post(
  '/',
  usuarioValidator.validateCreate,
  validate,
  usuarioController.createUsuario
)

// Actualizar usuario
router.put(
  '/:id',
  usuarioValidator.validateIdParam,
  usuarioValidator.validateUpdate,
  validate,
  usuarioController.updateUsuario
)

// Eliminar usuario
router.delete(
  '/:id',
  usuarioValidator.validateIdParam,
  validate,
  usuarioController.deleteUsuario
)

// Actualizar permisos
router.put(
  '/:id/permisos',
  usuarioValidator.validateIdParam,
  validate,
  usuarioController.actualizarPermisos
)

// Cambiar contraseña (usuario autenticado)
router.put(
  '/:id/password',
  authMiddleware,
  usuarioValidator.validateIdParam,
  usuarioValidator.validatePasswordUpdate,
  validate,
  usuarioController.actualizarPassword
)

// Reiniciar contraseña (desde módulo admin)
router.put(
  '/:id/reset-password',
  authMiddleware,
  usuarioValidator.validateIdParam,
  usuarioValidator.validateResetPassword,
  validate,
  usuarioController.reiniciarPassword
)

module.exports = router // ✅ ESTA LÍNEA ES CRUCIAL
