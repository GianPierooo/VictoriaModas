// ============================================================
// Packs: "Lleva 2 pantalones y ahorra S/ 10"
// ------------------------------------------------------------
// Regla única compartida por el navegador (para MOSTRAR el ahorro) y por
// api/culqi-cobrar.js (el único cálculo que COBRA). El servidor nunca confía
// en lo que mande el navegador: vuelve a leer la configuración de `ajustes`
// (clave `packs`) y la categoría de cada variante desde Supabase.
//
// Configuración (la llena el dueño en /admin/ajustes, apagada por defecto):
//   { activo: false, reglas: [{ categoria: 'pantalones', cantidad: 2, monto: 10 }] }
//   categoria '' = cualquier prenda.
//
// Cálculo: por cada regla, grupos completos = floor(prendas de esa categoría /
// cantidad) y ahorro = grupos × monto. Las reglas NO se suman entre sí (una
// misma prenda no puede contar en dos packs): se aplica la que más ahorra.
// El ahorro nunca supera el subtotal de las prendas que cuentan.
// ============================================================

export function reglasValidas(config) {
  if (!config || !config.activo || !Array.isArray(config.reglas)) return []
  return config.reglas
    .map((r) => ({
      categoria: String(r?.categoria || '').trim().toLowerCase(),
      cantidad: Math.floor(Number(r?.cantidad) || 0),
      monto: Math.round((Number(r?.monto) || 0) * 100) / 100,
    }))
    .filter((r) => r.cantidad >= 2 && r.cantidad <= 10 && r.monto > 0)
}

// lineas: [{ categoria, cantidad, precio }]
// Devuelve { descuento, regla, grupos } o { descuento: 0 } si no aplica.
export function calcularPack(config, lineas) {
  let mejor = { descuento: 0, regla: null, grupos: 0 }
  for (const regla of reglasValidas(config)) {
    const cuentan = lineas.filter((l) => !regla.categoria || String(l.categoria || '').toLowerCase() === regla.categoria)
    const unidades = cuentan.reduce((s, l) => s + (Number(l.cantidad) || 0), 0)
    const grupos = Math.floor(unidades / regla.cantidad)
    if (!grupos) continue
    const tope = cuentan.reduce((s, l) => s + (Number(l.precio) || 0) * (Number(l.cantidad) || 0), 0)
    const descuento = Math.min(grupos * regla.monto, tope)
    if (descuento > mejor.descuento) mejor = { descuento, regla, grupos }
  }
  return mejor
}

// Para el aviso "Agrega 1 pantalón más y ahorras S/ 10". Devuelve la regla
// más cercana a completarse (o null). Solo mira reglas que aún no se cumplen
// para el siguiente grupo.
export function siguientePack(config, lineas) {
  let cerca = null
  for (const regla of reglasValidas(config)) {
    const unidades = lineas
      .filter((l) => !regla.categoria || String(l.categoria || '').toLowerCase() === regla.categoria)
      .reduce((s, l) => s + (Number(l.cantidad) || 0), 0)
    if (!unidades) continue
    const faltan = regla.cantidad - (unidades % regla.cantidad)
    if (faltan === regla.cantidad) continue
    if (!cerca || faltan < cerca.faltan) cerca = { regla, faltan }
  }
  return cerca
}

const NOMBRES = {
  pantalones: ['pantalón', 'pantalones'],
  vestidos: ['vestido', 'vestidos'],
  blusas: ['blusa', 'blusas'],
  abrigos: ['abrigo', 'abrigos'],
  conjuntos: ['conjunto', 'conjuntos'],
}

export function nombrePrenda(categoria, n) {
  const par = NOMBRES[categoria] || ['prenda', 'prendas']
  return n === 1 ? par[0] : par[1]
}
