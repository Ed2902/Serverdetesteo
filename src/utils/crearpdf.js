// utils/crearpdf.js
// FORMATO EQUIVALENTE – membrete con olas (pdfmake + pdf-lib)

const fs = require('fs')
const path = require('path')
const { PDFDocument } = require('pdf-lib')
const PdfPrinter = require('pdfmake')

// ====== MODELOS ======
const Lote = require('../modules/lote/lote.model')
const LoteProducto = require('../modules/loteProducto/loteProducto.model')

// Opcionales
let ClienteModel = null
let ProveedorModel = null
let ProductoModel = null
try {
  ClienteModel = require('../modules/cliente/cliente.model')
} catch {}
try {
  ProveedorModel = require('../modules/proveedor/proveedor.model')
} catch {}
try {
  ProductoModel = require('../modules/producto/producto.model')
} catch {}

// ====== HELPERS ======
const toStr = v => (v ?? '-') + ''
const numberOrNull = v => {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
const toCOP = n =>
  (Number(n) || 0).toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
const formatShortDate = d => {
  const date = d instanceof Date ? d : new Date(d)
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

const COLORS = {
  negro: '#000000',
  turquesa: '#38A6AD',
  petroleo: '#427791',
  grisClaro: '#DAE1E2',
  grisOscuroAzulado: '#2F383E',
  celesteGris: '#91B0BB',
  blanco: '#FFFFFF',
  rule: '#E5EAEB',
}
const THEME = {
  text: COLORS.negro,
  wave1: COLORS.petroleo,
  wave2: COLORS.celesteGris,
  codePanelText: COLORS.negro,
  tableHeaderBg: COLORS.petroleo,
  tableHeaderText: COLORS.blanco,
  rowAlt: COLORS.grisClaro,
}

// ====== RECURSOS (logo y fuentes) ======
function resolveLogoPath() {
  const candidates = [
    process.env.LOGO_GENIKA,
    path.resolve(process.cwd(), 'src', 'utils', 'Genika.png'),
    path.resolve(process.cwd(), 'utils', 'Genika.png'),
    path.resolve(process.cwd(), 'public', 'Genika.png'),
  ].filter(Boolean)
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p
    } catch {}
  }
  return null
}

// —— RESOLUCIÓN ROBUSTA DE FUENTES ——
// Orden: ENV → @fontsource/roboto → locales (DejaVu/Roboto) → pdfmake/examples → sistema
function resolveFontPaths() {
  const log = (...a) => console.log('[pdf fonts]', ...a)

  // 1) Variables de entorno explícitas
  const envRegular = process.env.PDF_FONT_REGULAR
  const envBold = process.env.PDF_FONT_BOLD
  if (
    envRegular &&
    envBold &&
    fs.existsSync(envRegular) &&
    fs.existsSync(envBold)
  ) {
    log('usando ENV', envRegular, envBold)
    return { regular: envRegular, bold: envBold }
  }

  // 2) @fontsource/roboto (si está en node_modules)
  try {
    const robotoRegular = require.resolve(
      '@fontsource/roboto/files/roboto-latin-400-normal.ttf'
    )
    const robotoBold = require.resolve(
      '@fontsource/roboto/files/roboto-latin-700-normal.ttf'
    )
    log('usando @fontsource/roboto')
    return { regular: robotoRegular, bold: robotoBold }
  } catch {}

  // 3) Carpeta local junto a este archivo (tu repo)
  const localBase = path.resolve(__dirname, 'fonts')
  const localCandidates = [
    [
      path.join(localBase, 'DejaVuSans.ttf'),
      path.join(localBase, 'DejaVuSans-Bold.ttf'),
    ], // tus archivos
    [
      path.join(localBase, 'Roboto-Regular.ttf'),
      path.join(localBase, 'Roboto-Bold.ttf'),
    ], // por si los pones así
  ]
  for (const [r, b] of localCandidates) {
    if (fs.existsSync(r) && fs.existsSync(b)) {
      log('usando locales', r, b)
      return { regular: r, bold: b }
    }
  }

  // 4) Fuentes que vienen en el paquete pdfmake (requiere node_modules en producción)
  try {
    const exReg = require.resolve('pdfmake/examples/fonts/Roboto-Regular.ttf')
    const exBold = require.resolve('pdfmake/examples/fonts/Roboto-Bold.ttf')
    if (fs.existsSync(exReg) && fs.existsSync(exBold)) {
      log('usando pdfmake/examples', exReg, exBold)
      return { regular: exReg, bold: exBold }
    }
  } catch {}

  // 5) Fuentes del sistema
  const systemFallbacks = [
    [
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
      '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    ],
    ['C:\\Windows\\Fonts\\arial.ttf', 'C:\\Windows\\Fonts\\arialbd.ttf'],
    ['/Library/Fonts/Arial.ttf', '/Library/Fonts/Arial Bold.ttf'],
  ]
  for (const [r, b] of systemFallbacks) {
    if (fs.existsSync(r) && fs.existsSync(b)) {
      log('usando sistema', r, b)
      return { regular: r, bold: b }
    }
  }

  throw new Error(
    'No hay fuentes TTF. Define PDF_FONT_REGULAR/PDF_FONT_BOLD o coloca DejaVuSans.ttf/DejaVuSans-Bold.ttf en src/utils/fonts/'
  )
}

// ---------- Datos fijos ----------
const GENIKA = {
  nombre: 'GENIKA',
  tagline: 'Sistema de gestión de datos',
  logoAbsPath: resolveLogoPath(),
  codigo: 'FT-EQ-001',
  version: '01',
}

// ====== GENERACIÓN PDF (pdfmake) - MEMBRETE ======
async function buildPdfBufferWithPdfmake({ encabezado, info, items, totales }) {
  const { regular, bold } = resolveFontPaths()
  const printer = new PdfPrinter({
    Roboto: {
      normal: regular,
      bold: bold,
      italics: regular,
      bolditalics: bold,
    },
  })

  const chip = (label, value, width = 170) => ({
    stack: [
      {
        text: label,
        fontSize: 8,
        color: COLORS.grisOscuroAzulado,
        bold: true,
        margin: [0, 0, 0, 2],
      },
      { text: value, fontSize: 11, bold: true, color: COLORS.negro },
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 2,
            x2: width,
            y2: 2,
            lineWidth: 0.5,
            lineColor: COLORS.rule,
          },
        ],
        margin: [0, 4, 0, 0],
      },
    ],
    margin: [0, 4, 0, 12],
  })

  const headerH = 130

  // Olas
  const W2_A = 12,
    W2_B = 8
  const B1_A = 12,
    B1_B = 6

  // Degradados
  const PAGE_W = 595.28
  const TOP_STOPS = ['#263d56', '#27bdac', '#007b92']
  const BOTTOM_STOPS = ['#1e2f44', '#1aa0a1', '#2a6b85']

  const _lerp = (a, b, t) => a + (b - a) * t
  const _lerpHex = (ha, hb, t) => {
    const a = parseInt(ha.slice(1), 16),
      b = parseInt(hb.slice(1), 16)
    const ar = (a >> 16) & 255,
      ag = (a >> 8) & 255,
      ab = a & 255
    const br = (b >> 16) & 255,
      bg = (b >> 8) & 255,
      bb = b & 255
    const rr = Math.round(_lerp(ar, br, t)).toString(16).padStart(2, '0')
    const gg = Math.round(_lerp(ag, bg, t)).toString(16).padStart(2, '0')
    const bbx = Math.round(_lerp(ab, bb, t)).toString(16).padStart(2, '0')
    return `#${rr}${gg}${bbx}`
  }

  const buildWaveTopPoints = ({ topY, spacing = 20 }) => {
    const pts = []
    for (let x = 0, i = 0; x <= PAGE_W; x += spacing, i++)
      pts.push({ x, y: topY(x, i) })
    if (pts[pts.length - 1].x < PAGE_W)
      pts.push({ x: PAGE_W, y: topY(PAGE_W, pts.length) })
    return pts
  }
  const yFromPoints = (x, pts) => {
    if (x <= pts[0].x) return pts[0].y
    if (x >= pts[pts.length - 1].x) return pts[pts.length - 1].y
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1]
      if (x >= a.x && x <= b.x) {
        const t = (x - a.x) / (b.x - a.x)
        return _lerp(a.y, b.y, t)
      }
    }
    return pts[pts.length - 1].y
  }
  const gradientFillBetween = ({
    x0 = 0,
    x1 = PAGE_W,
    steps = 900,
    colorStops,
    topPts,
    bottomY,
  }) => {
    const canvas = []
    const w = x1 - x0
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1)
      const seg = t * (colorStops.length - 1)
      const i0 = Math.floor(seg),
        i1 = Math.min(i0 + 1, colorStops.length - 1)
      const lt = seg - i0
      const color = _lerpHex(colorStops[i0], colorStops[i1], lt)
      const xL = x0 + (i * w) / steps
      const xR = x0 + ((i + 1) * w) / steps
      const xC = (xL + xR) / 2
      const yTop = yFromPoints(xC, topPts)
      const y1 = Math.min(yTop, bottomY)
      const h = Math.abs(bottomY - yTop)
      canvas.push({ type: 'rect', x: xL, y: y1, w: xR - xL + 0.9, h, color })
    }
    return canvas
  }

  const docDefinition = {
    pageSize: 'A4',
    pageMargins: [42, headerH + 25, 42, 56],
    defaultStyle: { font: 'Roboto', color: THEME.text },

    background: () => ({
      canvas: [
        // OLA INFERIOR
        ...(() => {
          const lowerPts = buildWaveTopPoints({
            topY: (_, i) => (i % 2 === 0 ? B1_A : B1_B),
            spacing: 20,
          })
          return gradientFillBetween({
            colorStops: BOTTOM_STOPS,
            topPts: lowerPts,
            bottomY: 0,
            steps: 900,
          })
        })(),
        // Separador inferior del header
        {
          type: 'line',
          x1: 0,
          y1: headerH,
          x2: PAGE_W,
          y2: headerH,
          lineWidth: 1,
          lineColor: COLORS.rule,
        },
      ],
    }),

    header: () => ({
      stack: [
        {
          columns: [
            {
              stack: [
                GENIKA.logoAbsPath && fs.existsSync(GENIKA.logoAbsPath)
                  ? {
                      image: GENIKA.logoAbsPath,
                      width: 90,
                      margin: [0, 10, 0, 6],
                    }
                  : {
                      text: GENIKA.nombre,
                      fontSize: 24,
                      bold: true,
                      color: COLORS.grisOscuroAzulado,
                      margin: [-10, 12, 0, 6],
                    },
                {
                  text: GENIKA.tagline,
                  fontSize: 9,
                  color: '#6B7280',
                  margin: [-10, -12, 0, 0],
                  alignment: 'left',
                },
              ],
              width: 220,
              margin: [42, 5, 0, 0],
            },
            {
              stack: [
                {
                  text: 'FORMATO EQUIVALENTE',
                  fontSize: 22,
                  bold: true,
                  color: COLORS.petroleo,
                  alignment: 'center',
                  margin: [0, 24, 0, 4],
                },
                {
                  text: 'Documento de equivalencia comercial',
                  fontSize: 10,
                  color: COLORS.negro,
                  alignment: 'center',
                  margin: [0, 0, 0, 0],
                },
              ],
              width: '*',
              margin: [-65, 20, 0, 0],
            },
            {
              table: {
                widths: ['*'],
                body: [
                  [
                    {
                      stack: [
                        {
                          text: 'CÓDIGO DEL FORMATO',
                          fontSize: 6,
                          color: COLORS.grisOscuroAzulado,
                          bold: true,
                          margin: [0, 0, 2, 1],
                        },
                        {
                          text: GENIKA.codigo,
                          fontSize: 8,
                          bold: true,
                          color: THEME.codePanelText,
                          margin: [0, 0, 0, 3],
                        },
                        {
                          columns: [
                            {
                              stack: [
                                {
                                  text: 'VERSIÓN',
                                  fontSize: 6,
                                  color: '#6B7280',
                                },
                                {
                                  text: GENIKA.version,
                                  fontSize: 7,
                                  bold: true,
                                },
                              ],
                              width: 'auto',
                            },
                            {
                              stack: [
                                {
                                  text: 'FECHA',
                                  fontSize: 6,
                                  color: '#6B7280',
                                },
                                {
                                  text: encabezado.fechaEmision,
                                  fontSize: 7,
                                  bold: true,
                                },
                              ],
                              width: 'auto',
                            },
                          ],
                          columnGap: 8,
                        },
                      ],
                      margin: [0, 0, 0, 0],
                      border: [false, false, false, false],
                    },
                  ],
                ],
              },
              layout: 'noBorders',
              width: 150,
              margin: [60, 60, 42, 0],
            },
          ],
          columnGap: 12,
        },
      ],
      margin: [0, 0, 0, 15],
    }),

    styles: {
      h: {
        fontSize: 11,
        bold: true,
        color: COLORS.grisOscuroAzulado,
        margin: [0, 14, 0, 6],
      },
      total: { bold: true, fontSize: 12, alignment: 'right' },
    },

    footer: (currentPage, pageCount) => ({
      columns: [
        {
          text: 'Genika Sistema de gestión de datos , mantiene permanentemente informados a los clientes y proveedores sobre todos los requerimientos de las Normas y Estándares de seguridad que exige la regulación.',
          fontSize: 7,
          color: '#6B7280',
          margin: [42, 0, 0, 0],
        },
        {
          text: `Página ${currentPage} de ${pageCount}`,
          fontSize: 8,
          color: '#6B7280',
          alignment: 'right',
          margin: [0, 0, 42, 0],
        },
      ],
      margin: [0, 12, 0, 0],
    }),

    content: [
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: 510,
            y2: 0,
            lineWidth: 1,
            lineColor: COLORS.rule,
          },
        ],
        margin: [0, 10, 0, 16],
      },

      // INFO (COMPRA)
      {
        columns: [
          chip('ID LOTE', info.idLote, 170),
          chip('COMPRA', info.unidad, 200),
          chip('FECHA DE PROCESO', info.fechaCorta, 140),
        ],
        columnGap: 20,
        margin: [0, 5, 0, 10],
      },
      {
        columns: [
          chip('CLIENTE', info.cliente || '—', 170),
          chip('PROVEEDOR', info.proveedor || '—', 200),
          chip('VALOR TOTAL', info.valorTotal, 140),
        ],
        columnGap: 20,
        margin: [0, 0, 0, 25],
      },

      // TABLA
      (() => {
        const header = [
          {
            text: 'DESCRIPCIÓN DEL MATERIAL',
            color: THEME.tableHeaderText,
            bold: true,
            fontSize: 10,
          },
          {
            text: 'MEDIDA',
            color: THEME.tableHeaderText,
            bold: true,
            alignment: 'center',
            fontSize: 10,
          },
          {
            text: 'CANTIDAD',
            color: THEME.tableHeaderText,
            bold: true,
            alignment: 'right',
            fontSize: 10,
          },
          {
            text: 'VALOR UNITARIO',
            color: THEME.tableHeaderText,
            bold: true,
            alignment: 'right',
            fontSize: 10,
          },
          {
            text: 'VALOR TOTAL',
            color: THEME.tableHeaderText,
            bold: true,
            alignment: 'right',
            fontSize: 10,
          },
        ]
        const body = [
          header,
          ...items.map(r => [
            { text: r.descripcion, fontSize: 9, margin: [8, 6, 8, 6] },
            {
              text: r.medida,
              alignment: 'center',
              fontSize: 9,
              margin: [4, 6, 4, 6],
            },
            {
              text: r.cantidad,
              alignment: 'right',
              fontSize: 9,
              margin: [4, 6, 8, 6],
            },
            {
              text: r.vunit,
              alignment: 'right',
              fontSize: 9,
              margin: [4, 6, 8, 6],
            },
            {
              text: r.vtotal,
              alignment: 'right',
              fontSize: 9,
              margin: [4, 6, 8, 6],
              bold: true,
            },
          ]),
        ]
        return {
          table: { headerRows: 1, widths: ['*', 60, 70, 85, 90], body },
          layout: {
            fillColor: rowIndex =>
              rowIndex === 0
                ? THEME.tableHeaderBg
                : rowIndex % 2
                ? '#FAFBFC'
                : null,
            hLineWidth: (i, node) =>
              i === 0 || i === 1 ? 0 : i === node.table.body.length ? 1 : 0.5,
            vLineWidth: () => 0,
            hLineColor: COLORS.rule,
            paddingLeft: () => 0,
            paddingRight: () => 0,
            paddingTop: () => 0,
            paddingBottom: () => 0,
          },
          margin: [0, 0, 0, 15],
        }
      })(),

      // TOTAL
      {
        columns: [
          { text: '', width: '*' },
          {
            table: {
              widths: ['*'],
              body: [
                [
                  {
                    text: totales.totalTexto,
                    style: 'total',
                    margin: [15, 10, 15, 10],
                    fontSize: 14,
                    color: COLORS.grisOscuroAzulado,
                  },
                ],
              ],
            },
            layout: {
              hLineWidth: () => 1,
              vLineWidth: () => 1,
              hLineColor: THEME.wave1,
              vLineColor: THEME.wave1,
            },
            width: 200,
            fillColor: '#F8FAFB',
          },
        ],
        margin: [0, 10, 0, 25],
      },

      // OBSERVACIONES
      {
        stack: [
          {
            text: 'OBSERVACIONES',
            style: 'h',
            fontSize: 12,
            margin: [0, 0, 0, 8],
          },
          {
            table: {
              widths: ['*'],
              body: [
                [
                  {
                    text: info.observaciones || 'Sin observaciones adicionales',
                    margin: [12, 10, 12, 10],
                    fontSize: 10,
                    color: info.observaciones ? COLORS.negro : '#6B7280',
                  },
                ],
              ],
            },
            layout: 'noBorders',
            fillColor: '#FAFBFC',
          },
        ],
      },
    ],
  }

  const pdfDoc = printer.createPdfKitDocument(docDefinition)
  const chunks = []
  return new Promise((resolve, reject) => {
    pdfDoc.on('data', c => chunks.push(c))
    pdfDoc.on('end', () => resolve(Buffer.concat(chunks)))
    pdfDoc.on('error', reject)
    pdfDoc.end()
  })
}

// ====== FUNCIÓN PRINCIPAL ======
async function crearPDFFormatoEquivalente(Id_lote) {
  const lote = await Lote.findOne({ where: { Id_lote } })
  if (!lote) {
    const e = new Error('Lote no encontrado')
    e.status = 404
    throw e
  }

  const productos = await LoteProducto.findAll({
    where: { Id_lote },
    raw: true,
  })
  if (!productos.length || lote.valor_total_lote == null) {
    const e = new Error('Información incompleta para generar el PDF')
    e.status = 400
    e.details = [
      lote.valor_total_lote == null && 'valor_total_lote',
      !productos.length && 'lote_producto (al menos un producto)',
    ].filter(Boolean)
    throw e
  }

  // Nombres de productos (si hay modelo)
  const productNameMap = {}
  if (ProductoModel) {
    const ids = [...new Set(productos.map(p => p.id_producto).filter(Boolean))]
    if (ids.length) {
      const found = await ProductoModel.findAll({
        where: { Id_producto: ids },
        raw: true,
      })
      for (const f of found)
        productNameMap[f.Id_producto] = f.Nombre || f.Descripcion || ''
    }
  }

  // Cliente / Proveedor (opcionales)
  let clienteNombre = '',
    proveedorNombre = ''
  const firstCliente = productos.find(p => p.id_Cliente)
  const firstProv = productos.find(p => p.id_proveedor)
  if (ClienteModel && firstCliente) {
    const c = await ClienteModel.findOne({
      where: { id_Cliente: firstCliente.id_Cliente },
      raw: true,
    })
    if (c) clienteNombre = c.Nombre || ''
  }
  if (ProveedorModel && firstProv) {
    const pr = await ProveedorModel.findOne({
      where: { id_proveedor: firstProv.id_proveedor },
      raw: true,
    })
    if (pr) proveedorNombre = pr.Nombre || ''
  }

  // Carpeta salida
  const folder = path.join(
    process.cwd(),
    'uploads',
    'compras',
    `lote-${Id_lote}`
  )
  if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true })
  const fileName = `FormatoEquivalente_${Id_lote}.pdf`
  const filePath = path.join(folder, fileName)
  const pdfPathRel = path
    .join('uploads', 'compras', `lote-${Id_lote}`, fileName)
    .replace(/\\/g, '/')

  // Datos
  const fechaEmision = formatShortDate(new Date())
  const fechaCorta = fechaEmision

  // TABLA (siempre en KG)
  const rows = productos.map(p => {
    const cant = numberOrNull(p.Cantidad) || 0
    const pesoU = numberOrNull(p.PesoUnitarioKg)
    const vu = numberOrNull(p.valor_unitario) || 0
    const qtyKg = pesoU ? cant * pesoU : cant
    const total = qtyKg * vu
    const name =
      (productNameMap && productNameMap[p.id_producto]) ||
      p.Nombre ||
      (p.Producto && p.Producto.Nombre) ||
      p.id_producto
    return {
      descripcion: String(name || '—'),
      medida: 'KG',
      cantidad: toCOP(qtyKg),
      vunit: `$ ${toCOP(vu)}`,
      vtotal: `$ ${toCOP(total)}`,
    }
  })

  const grand = rows.reduce((s, r) => {
    const n = Number(
      String(r.vtotal)
        .replace(/[^\d,.-]/g, '')
        .replace(/\./g, '')
        .replace(',', '.')
    )
    return s + (isNaN(n) ? 0 : n)
  }, 0)

  const info = {
    idLote: Id_lote,
    unidad: toStr(lote.unidad_negocio),
    fechaCorta,
    cliente: clienteNombre || '—',
    proveedor: proveedorNombre || '—',
    valorTotal: `$ ${toCOP(lote.valor_total_lote)}`,
    observaciones: lote.Comentarios || '—',
  }

  // Generar con pdfmake
  const pdfmakeBuffer = await buildPdfBufferWithPdfmake({
    encabezado: { fechaEmision },
    info,
    items: rows,
    totales: { totalTexto: `TOTAL   $ ${toCOP(grand)}` },
  })

  // Metadatos con pdf-lib
  const libDoc = await PDFDocument.load(pdfmakeBuffer)
  libDoc.setTitle('Formato Equivalente - GENIKA')
  libDoc.setSubject('Formato equivalente de compra')
  libDoc.setProducer('GENIKA • pdfmake + pdf-lib')
  libDoc.setCreator('GENIKA')
  libDoc.setCreationDate(new Date())

  const finalBytes = await libDoc.save()
  fs.writeFileSync(filePath, finalBytes)
  await lote.update({ pdf_generado: pdfPathRel })

  const downloadUrl = `/api/lote/${Id_lote}/formato-equivalente`
  return { pdfPath: filePath, pdfPathRel, downloadUrl }
}

module.exports = { crearPDFFormatoEquivalente }
