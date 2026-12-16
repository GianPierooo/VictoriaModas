// ============================================================
// useDatosVenta — datos REALES para los elementos de urgencia/prueba social
// ------------------------------------------------------------
//  · ventasSemana(productoId): pedidos de los últimos 7 días, desde la RPC
//    `ventas_semana_productos()` (solo devuelve productos con 3+ pedidos;
//    con menos, no se muestra nada).
//  · despacho: config de /admin/ajustes (clave "despacho"), o null.
// Se piden UNA vez por visita (cache de módulo) y si algo falla la web
// simplemente no muestra esos elementos.
// ============================================================
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient.js'

let cache = null
let inflight = null

async function cargar() {
  if (cache) return cache
  if (!supabase) return (cache = { ventas: new Map(), despacho: null })
  inflight ||= Promise.all([
    supabase.rpc('ventas_semana_productos').then(({ data }) => data || [], () => []),
    supabase
      .from('ajustes')
      .select('valor')
      .eq('clave', 'despacho')
      .maybeSingle()
      .then(({ data }) => data?.valor || null, () => null),
  ]).then(([ventas, despacho]) => {
    cache = {
      ventas: new Map(ventas.map((v) => [String(v.producto_id), v])),
      despacho,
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
  }
}
