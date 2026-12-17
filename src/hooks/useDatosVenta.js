// ============================================================
// useDatosVenta — datos REALES para los elementos de urgencia/prueba social
// ------------------------------------------------------------
//  · ventasSemana(productoId): pedidos de los últimos 7 días, desde la RPC
//    `ventas_semana_productos()` (solo devuelve productos con 3+ pedidos;
//    con menos, no se muestra nada).
//  · despacho: config de /admin/ajustes (clave "despacho"), o null.
//  · posicion(productoId) / esMasVendido(productoId): ranking de los últimos
//    30 días desde la RPC `ranking_productos()` (solo posiciones, sin cifras).
//  · packs: config de /admin/ajustes (clave "packs"), o null. Solo para
//    MOSTRAR el ahorro; el cobro lo recalcula api/culqi-cobrar.js.
// Se piden UNA vez por visita (cache de módulo) y si algo falla la web
// simplemente no muestra esos elementos.
// ============================================================
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient.js'

let cache = null
let inflight = null

async function cargar() {
  if (cache) return cache
  if (!supabase) return (cache = { ventas: new Map(), despacho: null, packs: null, ranking: new Map() })
  inflight ||= Promise.all([
    supabase.rpc('ventas_semana_productos').then(({ data }) => data || [], () => []),
    supabase
      .from('ajustes')
      .select('clave, valor')
      .in('clave', ['despacho', 'packs'])
      .then(({ data }) => Object.fromEntries((data || []).map((r) => [r.clave, r.valor])), () => ({})),
    supabase.rpc('ranking_productos').then(({ data }) => data || [], () => []),
  ]).then(([ventas, ajustes, ranking]) => {
    cache = {
      ventas: new Map(ventas.map((v) => [String(v.producto_id), v])),
      despacho: ajustes.despacho || null,
      packs: ajustes.packs || null,
      ranking: new Map(ranking.map((r) => [String(r.producto_id), r])),
    }
    return cache
  })
  return inflight
}

export function useDatosVenta() {
  const [datos, setDatos] = useState(cache)
  useEffect(() => {
    let vivo = true
    cargar().then((c) => vivo && setDatos(c))
    return () => {
      vivo = false
    }
  }, [])
  return {
    ventasSemana: (id) => datos?.ventas.get(String(id)) || null,
    despacho: datos?.despacho || null,
    packs: datos?.packs || null,
    hayRanking: Boolean(datos?.ranking.size),
    posicion: (id) => datos?.ranking.get(String(id))?.posicion ?? null,
    esMasVendido: (id) => Boolean(datos?.ranking.get(String(id))?.mas_vendido),
  }
}
