const { PDFDocument, rgb, StandardFonts } = require('pdf-lib')
const fs = require('fs')
const path = require('path')

/**
 * generatePdfWithSignatures
 * - Si viene qrBuffer + qrPayload: dibuja SOLO los datos del QR (omitimos id_lote_producto) y el QR.
 * - Si NO viene qrBuffer: dibuja el bloque clásico SIN el campo id_lote_producto.
 */
exports.generatePdfWithSignatures = async ({
  datos,
  firmas,
  qrBuffer,
  qrPayload = null,
}) => {
  try {
    const pdfDoc = await PDFDocument.create()
    const page = pdfDoc.addPage([595, 842]) // A4
    const { width, height } = page.getSize()
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)

    let y = height - 40

    // (opcional) logo
    const logoPath = path.join(__dirname, '../../uploads/logo fast favicon.png')
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath)
      const logoImage = await pdfDoc.embedPng(logoBytes)
      const logoDims = logoImage.scale(0.25)
      page.drawImage(logoImage, {
        x: 50,
        y: y - logoDims.height,
        width: logoDims.width,
        height: logoDims.height,
      })
    }

    // Título
    const titulo = 'Documento de Control de Movimiento'
    const textWidth = font.widthOfTextAtSize(titulo, 18)
    page.drawText(titulo, {
      x: (width - textWidth) / 2,
      y,
      size: 18,
      font,
      color: rgb(0, 0, 0),
    })
    y -= 50

    const dibujarLinea = yPosition => {
      page.drawLine({
        start: { x: 40, y: yPosition },
        end: { x: width - 40, y: yPosition },
        thickness: 1,
        color: rgb(0, 0, 0),
      })
    }

    // Sección de datos
    dibujarLinea(y)
    y -= 15
    page.drawText('Datos del Movimiento:', { x: 50, y, size: 14, font })
    y -= 20
    dibujarLinea(y)
    y -= 30

    // ======== CONTENIDO A MOSTRAR ========
    // Si hay QR: usar SOLO el payload del QR (más el lote) y omitir id_lote_producto
    // Si no hay QR: usar datos clásicos PERO sin id_lote_producto
    let filas = []

    if (qrBuffer && qrPayload) {
      // Normalizamos claves esperadas del QR (Entrada)
      const {
        id_lote,
        id_producto,
        cantidad_ingresada,
        cantidad_total,
        id_bodega_actual,
        id_ubicacion_actual,
        fecha,
        operacion,
      } = qrPayload

      filas = [
        { label: 'ID Lote:', value: id_lote ?? '-' }, // 👈 mantenemos Lote
        { label: 'ID Producto:', value: id_producto ?? '-' },
        { label: 'Cant. Ingresada:', value: cantidad_ingresada ?? '-' },
        { label: 'Cant. Total:', value: cantidad_total ?? '-' },
        { label: 'Bodega Actual:', value: id_bodega_actual ?? '-' },
        { label: 'Ubicación Actual:', value: id_ubicacion_actual ?? '-' },
        {
          label: 'Fecha:',
          value: fecha ? new Date(fecha).toLocaleString() : '-',
        },
        ...(operacion ? [{ label: 'Operación:', value: operacion }] : []),
        { label: 'Tipo Movimiento:', value: datos?.tipo_movimiento ?? '-' }, // por consistencia visual
      ]
    } else {
      // Fallback para Salida / Transformación (sin QR)
      filas = [
        { label: 'ID Lote:', value: datos?.id_lote ?? '-' }, // 👈 SIN "ID Lote Producto"
        { label: 'ID Producto:', value: datos?.id_producto ?? '-' },
        { label: 'Cantidad:', value: datos?.cantidad ?? '-' },
        { label: 'Tipo Movimiento:', value: datos?.tipo_movimiento ?? '-' },
        {
          label: 'Fecha Movimiento:',
          value: datos?.fecha_movimiento
            ? new Date(datos.fecha_movimiento).toLocaleString()
            : '-',
        },
        { label: 'Bodega Origen:', value: datos?.bodega_origen ?? '-' },
        { label: 'Bodega Destino:', value: datos?.bodega_destino ?? '-' },
        { label: 'Ubicación Origen:', value: datos?.ubicacion_origen ?? '-' },
        { label: 'Ubicación Destino:', value: datos?.ubicacion_destino ?? '-' },
      ]
    }

    // Pintamos las filas en dos columnas
    filas.forEach((dato, index) => {
      const x = index % 2 === 0 ? 50 : 320
      page.drawText(`${dato.label}`, { x, y, size: 10, font })
      page.drawText(`${dato.value}`, {
        x: x + 120,
        y,
        size: 10,
        font,
        color: rgb(0.2, 0.2, 0.2),
      })
      if (index % 2 !== 0) y -= 20
    })
    if (filas.length % 2 !== 0) y -= 20 // ajuste si queda impar

    y -= 20

    // Comentario
    page.drawText('Comentario:', {
      x: 50,
      y,
      size: 12,
      font,
      color: rgb(0, 0, 0),
    })
    y -= 18
    page.drawText(`${datos?.comentario || '-'}`, {
      x: 50,
      y,
      size: 10,
      font,
      color: rgb(0.2, 0.2, 0.2),
    })
    y -= 40

    // QR (solo si hay)
    if (qrBuffer) {
      const qrImage = await pdfDoc.embedPng(qrBuffer)
      const qrDims = qrImage.scale(1.2)
      page.drawImage(qrImage, {
        x: (width - qrDims.width) / 2,
        y: y - qrDims.height,
        width: qrDims.width,
        height: qrDims.height,
      })
      y -= qrDims.height + 30
    }

    // Firmas solo para Salida (mantenemos tu regla actual)
    if (datos?.tipo_movimiento === 'Salida') {
      page.drawText('Firmas:', { x: 50, y, size: 14, font })
      y -= 40
      const insertarFirma = async (firmaBase64, x, etiqueta) => {
        try {
          if (firmaBase64 && firmaBase64.includes('base64,')) {
            const base64Data = firmaBase64.split(',')[1]
            const firmaBuffer = Buffer.from(base64Data, 'base64')
            if (firmaBuffer.length < 1000) return
            const firmaImage = await pdfDoc.embedPng(firmaBuffer)
            page.drawImage(firmaImage, { x, y, width: 100, height: 40 })
            page.drawText(etiqueta, { x: x + 20, y: y - 15, size: 10, font })
          }
        } catch (_) {}
      }
      await insertarFirma(firmas?.autorizador, 50, 'Autorizador')
      await insertarFirma(firmas?.conductor, 220, 'Conductor')
      await insertarFirma(firmas?.receptor, 390, 'Receptor')
    }

    const pdfBytes = await pdfDoc.save()
    const nombreArchivo = `documento_${Date.now()}.pdf`
    const rutaCompleta = path.join(
      __dirname,
      '../../uploads/historiaIngresoSalida/',
      nombreArchivo
    )
    fs.writeFileSync(rutaCompleta, pdfBytes)
    return nombreArchivo
  } catch (error) {
    console.error('🧨 ERROR en generatePdfWithSignatures:', error)
    throw new Error('No se pudo generar el PDF.')
  }
}
