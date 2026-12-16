// ============================================================
// Urgencia REAL — utilidades compartidas
// ------------------------------------------------------------
// Regla de oro de Victoria Modas: todo número de urgencia sale de un dato
// real (stock, fecha de fin de oferta, hora de corte de despacho, ventas
// registradas). Si el dato no existe, el elemento NO se muestra. Nunca
// contadores que se reinician, "X personas viendo" ni stock inventado.
// ============================================================

export const ZONA = 'America/Lima'

// Umbral de "últimas piezas con número": se muestra "Quedan N" solo con
// 1 a 3 unidades reales. En 0 se mantiene "Últimas piezas" sin número
// (decisión de negocio: nunca se muestra "agotado"; ver api/stock.js).
export const UMBRAL_POCAS = 3

// Una etiqueta de texto libre (`productos.badge`) jamás puede anunciar un
// descuento: el porcentaje lo calcula el servidor desde un precio anterior
// real. Misma regla que el CHECK productos_badge_sin_descuento en Supabase.
export function esEtiquetaDeDescuento(texto) {
  if (!texto) return false
  return /[0-9%]/.test(texto) || /oferta|descuento|rebaja/i.test(texto)
}

export function etiquetaSegura(texto) {
  return esEtiquetaDeDescuento(texto) ? '' : texto || ''
}

// Partes de la fecha/hora actual EN LIMA (el servidor y la clienta pueden
// estar en otra zona; el negocio despacha con la hora de Lima).
export function partesLima(fecha = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false,
  }).formatToParts(fecha)
  const get = (t) => f.find((p) => p.type === t)?.value
  const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
  return {
    fecha: `${get('year')}-${get('month')}-${get('day')}`,
    hora: Number(get('hour')) % 24,
    minuto: Number(get('minute')),
    diaSemana: dias[get('weekday')],
  }
}

// "2026-12-19" (fecha que el dueño elige en el panel) → fin de ese día en
// Lima, como ISO. Antes se guardaba "2026-12-19" a secas y Postgres lo leía
// como medianoche UTC = 7 p. m. del día ANTERIOR en Lima: la oferta
// terminaba 5 horas antes de lo anunciado.
export function finDeDiaLima(fechaISO) {
  if (!fechaISO) return null
  return `${fechaISO}T23:59:59-05:00`
}

// Inverso de finDeDiaLima para mostrar en el panel: timestamp → "YYYY-MM-DD" en Lima.
export function fechaLima(iso) {
  if (!iso) return ''
  try {
    return partesLima(new Date(iso)).fecha
  } catch {
    return ''
  }
}

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic']

// "vie 19 dic" a partir de "YYYY-MM-DD" (sin zona: ya es una fecha de Lima).
export function fechaBonita(ymd) {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return `${DIAS_CORTOS[dt.getUTCDay()]} ${d} ${MESES_CORTOS[m - 1]}`
}

function sumarDias(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + n))
  return dt.toISOString().slice(0, 10)
}

function diaSemanaDe(ymd) {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

// Feriados nacionales del Perú de fecha fija (MM-DD). Jueves y Viernes
// Santo cambian cada año: el dueño puede agregarlos (y cualquier feriado
// extra) en /admin/ajustes → "feriados" como "YYYY-MM-DD".
const FERIADOS_FIJOS = ['01-01', '05-01', '06-07', '06-29', '07-23', '07-28', '07-29', '08-06', '08-30', '10-08', '11-01', '12-08', '12-09', '12-25']

function esFeriado(ymd, extra = []) {
  return FERIADOS_FIJOS.includes(ymd.slice(5)) || extra.includes(ymd)
}

// Suma N días hábiles (lunes a sábado; ni domingos ni feriados).
function sumarHabiles(ymd, n, extra = []) {
  let f = ymd
  let quedan = n
  while (quedan > 0) {
    f = sumarDias(f, 1)
    if (diaSemanaDe(f) !== 0 && !esFeriado(f, extra)) quedan--
  }
  return f
}

// ------------------------------------------------------------
// Despacho: se configura en /admin/ajustes (clave "despacho").
//   { activo, hora_corte: "15:00", dias: [1..6], lima_min, lima_max, feriados: ["YYYY-MM-DD"] }
// Sin config o con activo=false → null → no se muestra nada.
// Devuelve:
//   { saleHoy, minutosRestantes, diaSalida, llegaDesde, llegaHasta }
// ------------------------------------------------------------
export function calcularDespacho(config, ahora = new Date()) {
  if (!config?.activo || !config.hora_corte) return null
  const [hc, mc] = String(config.hora_corte).split(':').map(Number)
  if (Number.isNaN(hc)) return null
  const dias = Array.isArray(config.dias) && config.dias.length ? config.dias : [1, 2, 3, 4, 5, 6]
  const min = Number(config.lima_min) || 2
  const max = Math.max(Number(config.lima_max) || 4, min)

  const feriados = Array.isArray(config.feriados) ? config.feriados : []
  const despachaEl = (ymd) => dias.includes(diaSemanaDe(ymd)) && !esFeriado(ymd, feriados)

  const p = partesLima(ahora)
  const minutosAhora = p.hora * 60 + p.minuto
  const minutosCorte = hc * 60 + (mc || 0)
  const hoyDespacha = despachaEl(p.fecha)

  let saleHoy = false
  let minutosRestantes = null
  let diaSalida = p.fecha
  if (hoyDespacha && minutosAhora < minutosCorte) {
    saleHoy = true
    minutosRestantes = minutosCorte - minutosAhora
  } else {
    // Próximo día de despacho (máximo dos semanas adelante).
    for (let i = 1; i <= 14; i++) {
      const f = sumarDias(p.fecha, i)
      if (despachaEl(f)) {
        diaSalida = f
        break
      }
    }
  }

  return {
    saleHoy,
    minutosRestantes,
    diaSalida,
    esManana: diaSalida === sumarDias(p.fecha, 1),
    // Contado desde el día de salida (estimado conservador: mejor que llegue
    // antes de lo prometido que después).
    llegaDesde: sumarHabiles(diaSalida, min, feriados),
    llegaHasta: sumarHabiles(diaSalida, max, feriados),
  }
}

// 200 → "3 h 20 min"; 45 → "45 min"
export function duracionCorta(minutos) {
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}
