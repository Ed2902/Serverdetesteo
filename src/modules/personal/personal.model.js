const { sequelize, DataTypes } = require('../../config/db') // Importamos desde db.js
const Usuario = require('../usuario/usuario.model') // Importamos el modelo Usuario

const Personal = sequelize.define(
  'Personal',
  {
    Id_personal: {
      type: DataTypes.STRING(250),
      primaryKey: true,
      allowNull: false,
    },
    Nombre: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    Apellido: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    Cargo: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: 'personal',
    timestamps: false,
  }
)

// Relación con Usuario (Usuario es FK en Personal)
Personal.belongsTo(Usuario, {
  foreignKey: 'id_usuario', // Usamos `id_usuario` para la clave foránea
  targetKey: 'id_usuario', // Relacionamos con el `id_usuario` de Usuario
})

module.exports = Personal
