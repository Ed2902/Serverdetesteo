const Personal = require('./personal.model')

// Obtener todos los registros de personal
exports.getAllPersonal = async (req, res, next) => {
  try {
    const personal = await Personal.findAll()
    res.json(personal)
  } catch (error) {
    next(error)
  }
}

// Obtener un registro de personal por ID
exports.getPersonalById = async (req, res, next) => {
  try {
    const personal = await Personal.findOne({
      where: { Id_personal: req.params.id },
    })
    if (!personal) {
      return res.status(404).json({ message: 'Personal no encontrado' })
    }
    res.json(personal)
  } catch (error) {
    next(error)
  }
}

// Crear un nuevo registro de personal
exports.createPersonal = async (req, res, next) => {
  try {
    const { Id_personal, Nombre, Apellido, Cargo, id_usuario } = req.body // 👈 corregido
    const newPersonal = await Personal.create({
      Id_personal,
      Nombre,
      Apellido,
      Cargo,
      id_usuario, // 👈 corregido
    })
    res.status(201).json(newPersonal)
  } catch (error) {
    next(error)
  }
}

// Actualizar un registro de personal
exports.updatePersonal = async (req, res, next) => {
  try {
    const { Nombre, Apellido, Cargo, id_usuario } = req.body // 👈 corregido
    const updatedPersonal = await Personal.update(
      { Nombre, Apellido, Cargo, id_usuario }, // 👈 corregido
      { where: { Id_personal: req.params.id } }
    )
    if (updatedPersonal[0] === 0) {
      return res
        .status(404)
        .json({ message: 'Personal no encontrado para actualizar' })
    }
    res.json({ message: 'Personal actualizado exitosamente' })
  } catch (error) {
    next(error)
  }
}

// Eliminar un registro de personal
exports.deletePersonal = async (req, res, next) => {
  try {
    const deletedPersonal = await Personal.destroy({
      where: { Id_personal: req.params.id },
    })
    if (deletedPersonal === 0) {
      return res
        .status(404)
        .json({ message: 'Personal no encontrado para eliminar' })
    }
    res.json({ message: 'Personal eliminado exitosamente' })
  } catch (error) {
    next(error)
  }
}
