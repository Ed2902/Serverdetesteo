const QRCode = require('qrcode')
const CryptoJS = require('crypto-js')

/**
 * Cifra un objeto JSON usando AES.
 * @param {Object} data - El objeto que quieres cifrar.
 * @returns {string} - Texto cifrado.
 */
function encryptData(data) {
  const AES_SECRET_KEY = process.env.AES_SECRET_KEY
  if (!AES_SECRET_KEY) {
    console.error('❌ AES_SECRET_KEY no está definida en process.env')
    throw new Error('Falta AES_SECRET_KEY en el entorno')
  }

  const jsonString = JSON.stringify(data)
  return CryptoJS.AES.encrypt(jsonString, AES_SECRET_KEY).toString()
}

/**
 * Genera un QR code con contenido cifrado (AES).
 * @param {Object} data - Objeto con los datos a codificar.
 * @returns {Promise<Buffer>} - Buffer de imagen PNG del QR.
 */
exports.generateQrCode = async data => {
  try {
    const encryptedData = encryptData(data)
    const buffer = await QRCode.toBuffer(encryptedData, {
      type: 'png',
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 1,
    })

    return buffer
  } catch (error) {
    console.error('Error generando QR:', error)
    throw new Error('No se pudo generar el código QR.')
  }
}

/**
 * Función para desencriptar datos (opcional).
 * @param {string} encryptedText - Texto cifrado que quieres descifrar.
 * @returns {Object} - Objeto JSON descifrado.
 */
exports.decryptData = encryptedText => {
  try {
    const AES_SECRET_KEY = process.env.AES_SECRET_KEY
    if (!AES_SECRET_KEY) {
      console.error('❌ AES_SECRET_KEY no está definida en process.env')
      throw new Error('Falta AES_SECRET_KEY en el entorno')
    }

    const bytes = CryptoJS.AES.decrypt(encryptedText, AES_SECRET_KEY)
    const decryptedJson = bytes.toString(CryptoJS.enc.Utf8)
    return JSON.parse(decryptedJson)
  } catch (error) {
    console.error('Error desencriptando QR:', error)
    throw new Error('No se pudo desencriptar el contenido.')
  }
}
