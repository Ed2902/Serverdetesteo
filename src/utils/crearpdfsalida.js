// utils/crearpdfsalida.js
// DOCUMENTO DE SALIDA — mismo membrete, colores y olas (pdfmake + pdf-lib)

const fs = require('fs')
const path = require('path')
const { PDFDocument } = require('pdf-lib')
const PdfPrinter = require('pdfmake')

// ====== HELPERS ======
const toStr = v => (v == null ? '—' : String(v))
const toNum = v => (Number.isFinite(Number(v)) ? Number(v) : 0)
const formatShortDate = d => {
  const date = d instanceof Date ? d : new Date(d)
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}
const numberCO = (n, d = 2) =>
  (Number(n) || 0).toLocaleString('es-CO', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })

// ====== PALETA ======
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

// ===== Validadores y utilidades de fuentes =====
function isTtfOrOtf(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r')
    const buf = Buffer.alloc(4)
    fs.readSync(fd, buf, 0, 4, 0)
    fs.closeSync(fd)
    const sig = buf.toString('hex') // TTF: 00010000, OTF: 4f54544f ("OTTO")
    return sig === '00010000' || sig === '4f54544f'
  } catch {
    return false
  }
}
const okFont = p => p && fs.existsSync(p) && isTtfOrOtf(p)

// ====== RECURSOS (logo) ======
let _resolvedLogoPath = null
function resolveLogoPath() {
  if (_resolvedLogoPath !== null) return _resolvedLogoPath // cache
  const candidates = [
    process.env.LOGO_GENIKA,
    path.resolve(process.cwd(), 'src', 'utils', 'Genika.png'),
    path.resolve(process.cwd(), 'utils', 'Genika.png'),
    path.resolve(process.cwd(), 'public', 'Genika.png'),
  ].filter(Boolean)
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        _resolvedLogoPath = p
        return _resolvedLogoPath
      }
    } catch {}
  }
  _resolvedLogoPath = null
  return _resolvedLogoPath
}

// ====== FUENTES (mismo enfoque que utils/crearpdf.js) ======
// Orden: ENV → @fontsource/roboto → locales → pdfmake/examples → sistema
function resolveFontPaths() {
  // 1) Variables de entorno explícitas (solo TTF/OTF válidos)
  {
    const R = okFont(process.env.PDF_FONT_REGULAR)
      ? process.env.PDF_FONT_REGULAR
      : null
    const B = okFont(process.env.PDF_FONT_BOLD)
      ? process.env.PDF_FONT_BOLD
      : null
    const I = okFont(process.env.PDF_FONT_ITALIC)
      ? process.env.PDF_FONT_ITALIC
      : null
    const BI = okFont(process.env.PDF_FONT_BOLDITALIC)
      ? process.env.PDF_FONT_BOLDITALIC
      : null

    if (R && B) {
      return { regular: R, bold: B, italic: I || R, bolditalic: BI || B }
    }
  }

  // 2) @fontsource/roboto
  try {
    const r = require.resolve(
      '@fontsource/roboto/files/roboto-latin-400-normal.ttf'
    )
    const b = require.resolve(
      '@fontsource/roboto/files/roboto-latin-700-normal.ttf'
    )
    let i = null,
      bi = null
    try {
      i = require.resolve(
        '@fontsource/roboto/files/roboto-latin-400-italic.ttf'
      )
    } catch {}
    try {
      bi = require.resolve(
        '@fontsource/roboto/files/roboto-latin-700-italic.ttf'
      )
    } catch {}
    return {
      regular: r,
      bold: b,
      italic: i && okFont(i) ? i : r,
      bolditalic: bi && okFont(bi) ? bi : b,
    }
  } catch {}

  // 3) locales junto al archivo
  {
    const base = path.resolve(__dirname, 'fonts')
    const pairs = [
      [
        'DejaVuSans.ttf',
        'DejaVuSans-Bold.ttf',
        'DejaVuSans-Oblique.ttf',
        'DejaVuSans-BoldOblique.ttf',
      ],
      [
        'Roboto-Regular.ttf',
        'Roboto-Bold.ttf',
        'Roboto-Italic.ttf',
        'Roboto-BoldItalic.ttf',
      ],
    ]
    for (const [r, b, i, bi] of pairs) {
      const R = path.join(base, r)
      const B = path.join(base, b)
      const I = i ? path.join(base, i) : null
      const BI = bi ? path.join(base, bi) : null
      if (okFont(R) && okFont(B)) {
        return {
          regular: R,
          bold: B,
          italic: I && okFont(I) ? I : R,
          bolditalic: BI && okFont(BI) ? BI : B,
        }
      }
    }
  }

  // 4) pdfmake/examples (si existe en node_modules)
  try {
    const r = require.resolve('pdfmake/examples/fonts/Roboto-Regular.ttf')
    const b = require.resolve('pdfmake/examples/fonts/Roboto-Bold.ttf')
    let i = null,
      bi = null
    try {
      i = require.resolve('pdfmake/examples/fonts/Roboto-Italic.ttf')
    } catch {}
    try {
      bi = require.resolve('pdfmake/examples/fonts/Roboto-BoldItalic.ttf')
    } catch {}
    if (okFont(r) && okFont(b)) {
      return {
        regular: r,
        bold: b,
        italic: i && okFont(i) ? i : r,
        bolditalic: bi && okFont(bi) ? bi : b,
      }
    }
  } catch {}

  // 5) Sistema (último recurso)
  {
    const fallbacks = [
      [
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Oblique.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf',
      ],
      [
        'C:\\Windows\\Fonts\\arial.ttf',
        'C:\\Windows\\Fonts\\arialbd.ttf',
        'C:\\Windows\\Fonts\\ariali.ttf',
        'C:\\Windows\\Fonts\\arialbi.ttf',
      ],
      [
        '/Library/Fonts/Arial.ttf',
        '/Library/Fonts/Arial Bold.ttf',
        '/Library/Fonts/Arial Italic.ttf',
        '/Library/Fonts/Arial Bold Italic.ttf',
      ],
    ]
    for (const [r, b, i, bi] of fallbacks) {
      const R = okFont(r) ? r : null
      const B = okFont(b) ? b : null
      const I = okFont(i) ? i : null
      const BI = okFont(bi) ? bi : null
      if (R && B) {
        return { regular: R, bold: B, italic: I || R, bolditalic: BI || B }
      }
    }
  }

  throw new Error(
    'No hay fuentes TTF/OTF válidas. Define PDF_FONT_REGULAR/PDF_FONT_BOLD (TTF/OTF) o coloca DejaVu/Roboto en utils/fonts/'
  )
}

// ====== BRAND ======
const GENIKA = {
  nombre: 'GENIKA',
  tagline: 'Sistema de gestión de datos',
  logoAbsPath: resolveLogoPath(),
  codigo: 'FT-EQ-001',
  version: '01',
}

// Normaliza firmas
function asDataUrlPNG(maybe) {
  if (!maybe) return null
  if (typeof maybe !== 'string') return null
  const s = maybe.trim()
  if (!s) return null
  return s.startsWith('data:image') ? s : `data:image/png;base64,${s}`
}

// ====== PDF (membrete y olas) ======
async function buildPdfBufferWithPdfmake({
  encabezado,
  info,
  items,
  totales,
  firmas,
}) {
  // Rutas TTF/OTF resolvidas con validación y fallbacks
  const { regular, bold, italic, bolditalic } = resolveFontPaths()
  const printer = new PdfPrinter({
    Roboto: {
      normal: path.resolve(regular),
      bold: path.resolve(bold),
      italics: path.resolve(italic || regular),
      bolditalics: path.resolve(bolditalic || bold),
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

  const logoPath =
    GENIKA.logoAbsPath && fs.existsSync(GENIKA.logoAbsPath)
      ? GENIKA.logoAbsPath
      : null

  const docDefinition = {
    pageSize: 'A4',
    pageMargins: [42, headerH + 25, 42, 56],
    defaultStyle: { font: 'Roboto', color: THEME.text },

    background: () => ({
      canvas: [
        // ola inferior
        ...(() => {
          const lowerPts = buildWaveTopPoints({
            topY: (_, i) => (i % 2 === 0 ? 12 : 6),
            spacing: 20,
          })
          return gradientFillBetween({
            colorStops: BOTTOM_STOPS,
            topPts: lowerPts,
            bottomY: 0,
            steps: 900,
          })
        })(),
        // separador header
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
                logoPath
                  ? { image: logoPath, width: 90, margin: [0, 10, 0, 6] }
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
                  text: 'DOCUMENTO DE SALIDA',
                  fontSize: 22,
                  bold: true,
                  color: COLORS.petroleo,
                  alignment: 'center',
                  margin: [0, 24, 0, 4],
                },
                {
                  text: 'Registro de retiro de inventario',
                  fontSize: 10,
                  color: COLORS.negro,
                  alignment: 'center',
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
                                  text: toStr(
                                    encabezado?.fechaEmision ||
                                      formatShortDate(new Date())
                                  ),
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

      // INFO (chips) — (sin USUARIO)
      {
        columns: [
          chip('OPERACIÓN', toStr(info.operacion || '—'), 170),
          chip(
            'FECHA EMISIÓN',
            toStr(info.fechaCorta || formatShortDate(new Date())),
            140
          ),
        ],
        columnGap: 20,
        margin: [0, 5, 0, 10],
      },
      {
        columns: [
          chip('N.º DE ÍTEMS', String(info.itemsCount || 0), 170),
          chip('CANTIDAD TOTAL', numberCO(info.cantidadTotal || 0, 2), 200),
          chip('COMENTARIO', toStr(info.comentario || '—'), 140),
        ],
        columnGap: 20,
        margin: [0, 0, 0, 25],
      },

      // TABLA DE ÍTEMS
      (() => {
        const header = [
          {
            text: 'LOTE',
            color: THEME.tableHeaderText,
            bold: true,
            fontSize: 10,
          },
          {
            text: 'PRODUCTO',
            color: THEME.tableHeaderText,
            bold: true,
            fontSize: 10,
          },
          {
            text: 'POSICIÓN',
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
        ]
        const body = [
          header,
          ...items.map(r => {
            const prodLabel = r.producto_nombre
              ? `${r.producto_nombre} (${r.id_producto})`
              : String(r.id_producto)
            const posicion = `Bodega: ${toStr(
              r.id_bodega_origen || '—'
            )}\nUbicación: ${toStr(r.id_ubicacion_origen || '—')}`
            return [
              { text: toStr(r.id_lote), fontSize: 9, margin: [8, 6, 8, 6] },
              { text: prodLabel, fontSize: 9, margin: [8, 6, 8, 6] },
              {
                text: posicion,
                alignment: 'center',
                fontSize: 9,
                margin: [4, 6, 4, 6],
              },
              {
                text: numberCO(toNum(r.cantidad), 2),
                alignment: 'right',
                fontSize: 9,
                margin: [4, 6, 8, 6],
                bold: true,
              },
            ]
          }),
        ]
        return {
          table: { headerRows: 1, widths: [70, '*', 160, 70], body },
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
                    text: `TOTAL CANTIDAD   ${numberCO(
                      info.cantidadTotal || 0,
                      2
                    )}`,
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
            width: 230,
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
                    text: toStr(
                      info.observaciones ||
                        info.comentario ||
                        'Sin observaciones adicionales'
                    ),
                    margin: [12, 10, 12, 10],
                    fontSize: 10,
                    color:
                      info.observaciones || info.comentario
                        ? COLORS.negro
                        : '#6B7280',
                  },
                ],
              ],
            },
            layout: 'noBorders',
            fillColor: '#FAFBFC',
          },
        ],
        margin: [0, 0, 0, 20],
      },

      // FIRMAS
      (() => {
        const imgAut = asDataUrlPNG(firmas?.autorizador)
        const imgCon = asDataUrlPNG(firmas?.conductor)
        const imgRec = asDataUrlPNG(firmas?.receptor)
        const firmaBox = (titulo, dataUrl) => ({
          stack: [
            {
              text: titulo,
              alignment: 'center',
              fontSize: 9,
              color: COLORS.grisOscuroAzulado,
              margin: [0, 0, 0, 6],
              bold: true,
            },
            dataUrl
              ? {
                  image: dataUrl,
                  width: 140,
                  alignment: 'center',
                  margin: [0, 0, 0, 6],
                }
              : {
                  table: {
                    widths: ['*'],
                    body: [[{ text: ' ', margin: [0, 28, 0, 28] }]],
                  },
                  layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: COLORS.rule,
                    vLineColor: COLORS.rule,
                  },
                },
            {
              text: '______________________________',
              alignment: 'center',
              fontSize: 8,
              color: '#6B7280',
            },
          ],
          margin: [0, 0, 0, 0],
        })
        return {
          columns: [
            firmaBox('AUTORIZADOR', imgAut),
            firmaBox('CONDUCTOR', imgCon),
            firmaBox('RECEPTOR', imgRec),
          ],
          columnGap: 16,
        }
      })(),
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
async function crearPdfSalida({
  encabezado = {},
  metadata = {},
  items = [],
  firmas = {},
}) {
  const safeItems = Array.isArray(items) ? items : []
  const cantidadTotal = safeItems.reduce((s, it) => s + toNum(it?.cantidad), 0)

  const info = {
    operacion: metadata?.operacion ?? null,
    comentario: metadata?.comentario ?? null,
    // usuario: (eliminado del PDF)
    fechaCorta: formatShortDate(new Date()),
    itemsCount: safeItems.length,
    cantidadTotal,
    observaciones: metadata?.observaciones ?? null,
  }

  const filas = safeItems.map(it => ({
    id_lote: toStr(it?.id_lote),
    id_producto: toStr(it?.id_producto),
    producto_nombre: it?.producto_nombre
      ? toStr(it.producto_nombre)
      : undefined,
    cantidad: toNum(it?.cantidad),
    id_bodega_origen: it?.id_bodega_origen ? toStr(it.id_bodega_origen) : '',
    id_ubicacion_origen: it?.id_ubicacion_origen
      ? toStr(it.id_ubicacion_origen)
      : '',
  }))

  const buffer = await buildPdfBufferWithPdfmake({
    encabezado: {
      fechaEmision: encabezado?.fechaEmision || formatShortDate(new Date()),
    },
    info,
    items: filas,
    totales: { totalTexto: `TOTAL CANTIDAD   ${numberCO(cantidadTotal, 2)}` },
    firmas,
  })

  // Metadatos PDF con pdf-lib
  const libDoc = await PDFDocument.load(buffer)
  libDoc.setTitle('Documento de Salida - GENIKA')
  libDoc.setSubject('Documento de salida de inventario')
  libDoc.setProducer('GENIKA • pdfmake + pdf-lib')
  libDoc.setCreator('GENIKA')
  libDoc.setCreationDate(new Date())
  const finalBytes = await libDoc.save()

  return Buffer.from(finalBytes)
}

module.exports = { crearPdfSalida }
