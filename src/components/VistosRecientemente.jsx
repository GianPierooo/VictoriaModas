import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ResponsiveImage from './ResponsiveImage.jsx'
import { useProducts } from '../hooks/useProducts.js'
import { useStock } from '../hooks/useStock.js'
import { formatPEN } from '../utils/price.js'
import { leerVistos, borrarVistos, EVENTO_VISTOS } from '../utils/vistos.js'

// ============================================================
// "Vistos recientemente" — fila discreta con las prendas que la clienta ya
// miró (historial local, ver utils/vistos.js). Solo aparece con 2 o más,
// para no ser un bloque vacío. `excluir` = la prenda que está viendo ahora.
// ============================================================
export default function VistosRecientemente({ excluir = null, className = '' }) {
  const { getProductById } = useProducts()
  const { getPrecioProducto, getOfertaProducto } = useStock()
  const [ids, setIds] = useState(() => leerVistos())

  useEffect(() => {
    const actualizar = () => setIds(leerVistos())
    window.addEventListener(EVENTO_VISTOS, actualizar)
    window.addEventListener('storage', actualizar)
    return () => {
      window.removeEventListener(EVENTO_VISTOS, actualizar)
      window.removeEventListener('storage', actualizar)
    }
  }, [])

  const prendas = ids
    .filter((id) => id !== excluir)
    .map((id) => getProductById(id))
    .filter(Boolean)
    .slice(0, 8)

  if (prendas.length < 2) return null

  return (
    <section className={`border-t border-ink/10 ${className}`} aria-labelledby="vistos-titulo">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h2 id="vistos-titulo" className="text-[11px] uppercase tracking-luxe text-ink-soft">
            Vistos recientemente
          </h2>
          <button
            type="button"
            onClick={borrarVistos}
            className="text-[10px] uppercase tracking-[0.16em] text-ink-muted transition-colors hover:text-clay"
          >
            Borrar historial
          </button>
        </div>
        <ul className="flex gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {prendas.map((p) => {
            const precio = getPrecioProducto(p.id)
            const oferta = getOfertaProducto(p.id)
            return (
              <li key={p.id} className="w-28 flex-shrink-0 sm:w-32">
                <Link to={`/producto/${p.id}`} className="group block">
                  <div className="aspect-[3/4] overflow-hidden rounded-md bg-cream-dark">
                    <ResponsiveImage
                      src={p.image || p.images?.[0]}
                      alt={p.name}
                      className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                      width={300}
                      height={400}
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-light text-ink group-hover:text-clay">{p.name}</p>
                  <p className={`text-[11px] font-light ${oferta ? 'text-clay-dark' : 'text-ink-muted'}`}>{formatPEN(precio) || ''}</p>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
