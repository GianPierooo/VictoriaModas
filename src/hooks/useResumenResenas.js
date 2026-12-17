// Promedio y cantidad de reseñas APROBADAS por producto (RPC resumen_resenas).
// Una sola consulta por visita; sin reseñas → no se muestra nada.
import { useEffect, useState } from 'react'
import { cargarResumenResenas } from '../lib/resenas.js'

export function useResumenResenas() {
  const [mapa, setMapa] = useState(null)
  useEffect(() => {
    let vivo = true
    cargarResumenResenas().then((m) => vivo && setMapa(m))
    return () => {
      vivo = false
    }
  }, [])
  return (id) => {
    const r = mapa?.get(String(id))
    return r && r.cantidad > 0 ? { cantidad: r.cantidad, promedio: Number(r.promedio) } : null
  }
}
