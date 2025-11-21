// usuario.model.js
const { sequelize, DataTypes } = require('../../config/db')

// Importa el archivo de relaciones para que las relaciones se definan
require('../../model/associations') // Asegúrate de que este require esté aquí para que se establezcan las relaciones

const Usuario = sequelize.define(
  'Usuario',
  {
    id_usuario: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    activo: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    permisos: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: 'usuario',
    timestamps: false,
  }
)

module.exports = Usuario
