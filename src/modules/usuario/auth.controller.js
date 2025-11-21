const Usuario = require('./usuario.model')
const Personal = require('../personal/personal.model')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const jwtConfig = require('../../config/jwt')
const logger = require('../../utils/logger')
const { sanitizeObject } = require('../../utils/sanitize')

exports.login = async (req, res, next) => {
  try {
    const { username, password } = sanitizeObject(req.body)

    // Paso 1: Validar el Usuario por 'username'
    const usuario = await Usuario.findOne({
      where: { username },
    })

    if (!usuario) {
      logger.warn('Intento de login fallido: Usuario no encontrado', {
        username,
      })
      return res.status(401).json({ message: 'Usuario no encontrado' })
    }

    // Paso 2: Verificar si el usuario está activo
    if (!usuario.activo) {
      logger.warn('Intento de login fallido: Usuario inactivo', { username })
      return res.status(403).json({ message: 'Usuario inactivo' })
    }

    // Paso 3: Validar la contraseña
    const passwordValida = await bcrypt.compare(password, usuario.password)
    if (!passwordValida) {
      logger.warn('Intento de login fallido: Contraseña incorrecta', {
        username,
      })
      return res.status(401).json({ message: 'Contraseña incorrecta' })
    }

    // Paso 4: Consultar Personal usando el id_usuario
    const personal = await Personal.findOne({
      where: { id_usuario: usuario.id_usuario },
    })

    if (!personal) {
      logger.warn('No se encontró información de Personal para el Usuario', {
        id_usuario: usuario.id_usuario,
      })
      return res.status(400).json({
        message: 'No se encontró información de Personal para este usuario',
      })
    }

    // Paso 5: Crear el payload del JWT con permisos
    const payload = {
      id_usuario: usuario.id_usuario,
      username: usuario.username,
      permisos: usuario.permisos || {}, // ← NUEVO: agregar permisos al token
      id_personal: personal.Id_personal,
      personal: {
        id_personal: personal.Id_personal,
        nombre: personal.Nombre,
        apellido: personal.Apellido,
        cargo: personal.Cargo,
      },
    }

    // Paso 6: Generar el JWT
    const token = jwt.sign(payload, jwtConfig.secret, {
      expiresIn: jwtConfig.expiresIn,
    })

    // Paso 7: Devolver la respuesta
    res.json({
      message: 'Login exitoso',
      token,
      user: {
        id_usuario: usuario.id_usuario,
        username: usuario.username,
        permisos: usuario.permisos || {}, // ← NUEVO: incluir permisos en el usuario devuelto
        personal: payload.personal,
      },
    })

    // Log de éxito
    logger.info('Login exitoso', {
      username: usuario.username,
      id_usuario: usuario.id_usuario,
    })
  } catch (error) {
    logger.error('Error al intentar hacer login', {
      error: error.message,
      stack: error.stack,
    })

    next(error)
  }
}
