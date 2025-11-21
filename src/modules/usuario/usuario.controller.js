const Usuario = require('./usuario.model')
const bcrypt = require('bcrypt')

// Obtener todos los usuarios
exports.getAllUsuarios = async (req, res, next) => {
  try {
    const usuarios = await Usuario.findAll()
    res.json(usuarios)
  } catch (error) {
    next(error)
  }
}

// Obtener un usuario por ID
exports.getUsuarioById = async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id)
    if (!usuario) {
      return res.status(404).json({ message: 'Usuario no encontrado' })
    }
    res.json(usuario)
  } catch (error) {
    next(error)
  }
}

// Crear un nuevo usuario
exports.createUsuario = async (req, res, next) => {
  try {
    const { username, password, activo, id_personal } = req.body

    const usuarioExistente = await Usuario.findOne({ where: { username } })
    if (usuarioExistente) {
      return res.status(400).json({ message: 'Nombre de usuario ya existe' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const nuevoUsuario = await Usuario.create({
      username,
      password: hashedPassword,
      activo,
      id_personal,
    })

    res.status(201).json(nuevoUsuario)
  } catch (error) {
    next(error)
  }
}

// Actualizar un usuario
exports.updateUsuario = async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id)
    if (!usuario) {
      return res.status(404).json({ message: 'Usuario no encontrado' })
    }

    const { username, password, activo, id_personal } = req.body
    const updateData = { username, activo, id_personal }

    if (password) {
      updateData.password = await bcrypt.hash(password, 10)
    }

    await usuario.update(updateData)
    res.json(usuario)
  } catch (error) {
    next(error)
  }
}

// Eliminar un usuario
exports.deleteUsuario = async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id)
    if (!usuario) {
      return res.status(404).json({ message: 'Usuario no encontrado' })
    }

    await usuario.destroy()
    res.json({ message: 'Usuario eliminado correctamente' })
  } catch (error) {
    next(error)
  }
}

// Actualizar solo los permisos de un usuario
exports.actualizarPermisos = async (req, res, next) => {
  try {
    const { id } = req.params
    const { permisos } = req.body

    const usuario = await Usuario.findByPk(id)
    if (!usuario) {
      return res
        .status(404)
        .json({ error: true, message: 'Usuario no encontrado' })
    }

    await usuario.update({ permisos })
    res.json({ message: 'Permisos actualizados correctamente', permisos })
  } catch (error) {
    next(error)
  }
}
exports.actualizarPassword = async (req, res, next) => {
  try {
    const { password_actual, nueva_password } = req.body
    const { id } = req.params

    const usuario = await Usuario.findByPk(id)
    if (!usuario) {
      return res.status(404).json({ message: 'Usuario no encontrado' })
    }

    const passwordValida = await bcrypt.compare(
      password_actual,
      usuario.password
    )
    if (!passwordValida) {
      return res.status(401).json({ message: 'Contraseña actual incorrecta' })
    }

    const hashedNewPassword = await bcrypt.hash(nueva_password, 10)
    await usuario.update({ password: hashedNewPassword })

    res.json({ message: 'Contraseña actualizada exitosamente' })
  } catch (error) {
    next(error)
  }
}
exports.reiniciarPassword = async (req, res, next) => {
  try {
    const { nueva_password } = req.body
    const { id } = req.params

    const usuario = await Usuario.findByPk(id)
    if (!usuario) {
      return res.status(404).json({ message: 'Usuario no encontrado' })
    }

    const hashedNewPassword = await bcrypt.hash(nueva_password, 10)
    await usuario.update({ password: hashedNewPassword })

    res.json({ message: 'Contraseña reiniciada correctamente' })
  } catch (error) {
    next(error)
  }
}
