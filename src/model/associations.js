const Personal = require('../modules/personal/personal.model')
const Usuario = require('../modules/usuario/usuario.model')

// Relación Usuario → Personal
Usuario.hasMany(Personal, { foreignKey: 'id_usuario', as: 'personals' })
Personal.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' })

module.exports = {
  Usuario,
  Personal,
}
