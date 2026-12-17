// ============================================================
// "Vistos recientemente" — historial local de prendas vistas.
// ------------------------------------------------------------
// Vive SOLO en el navegador de la clienta (localStorage): no se envía a
// ningún servidor ni se cruza con su cuenta. Guarda ids de producto, el más
// reciente primero, máximo 12.
// ============================================================
const CLAVE = 'vm-vistos'
const MAX = 12
const EVENTO = 'vm-vistos-cambio'

export function leerVistos() {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) || '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function registrarVisto(id) {
  if (!id) return
  try {
    const lista = [id, ...leerVistos().filter((x) => x !== id)].slice(0, MAX)
    localStorage.setItem(CLAVE, JSON.stringify(lista))
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    // Modo privado o almacenamiento lleno: simplemente no se recuerda.
  }
}

export function borrarVistos() {
  try {
    localStorage.removeItem(CLAVE)
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    // nada
  }
}

export const EVENTO_VISTOS = EVENTO
