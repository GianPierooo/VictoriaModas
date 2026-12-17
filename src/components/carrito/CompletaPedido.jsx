// ============================================================
// CompletaPedido — "Completa tu pedido" dentro del carrito
// ------------------------------------------------------------
// Sugiere prendas que NO están en el carrito, priorizando (en este orden):
//   1. las que completan un pack activo ("Completa tu pack")
//   2. las que alcanzan el envío gratis ("Con esta llegas al envío gratis")
//   3. otra categoría de la que ya lleva (para armar el look)
//   4. ofertas reales y lo más vendido (ranking real)
// Cada motivo que se muestra es cierto para ESE carrito. Lleva a la ficha
// para elegir talla y color (no se agrega a ciegas una talla al azar).
// ============================================================
import { Link } from 'react-router-dom'
import ResponsiveImage from '../ResponsiveImage.jsx'
import { useProducts } from '../../hooks/useProducts.js'
import { useStock } from '../../hooks/useStock.js'
import { useDatosVenta } from '../../hooks/useDatosVenta.js'
import { formatPEN, FREE_SHIPPING_THRESHOLD } from '../../utils/price.js'

export default function CompletaPedido({ resumen, compacto = false, onNavigate, className = '' }) {
  const { products } = useProducts()
  const { getPrecioProducto, getOfertaProducto } = useStock()
  const { posicion } = useDatosVenta()

  const enCarrito = new Set(resumen.lineas.map((l) => String(l.item.id)))
  const categoriasEnCarrito = new Set(resumen.lineas.map((l) => l.categoria).filter(Boolean))
  const faltaEnvio = resumen.allPriced ? Math.max(0, FREE_SHIPPING_THRESHOLD - resumen.subtotal) : 0
  const packCat = resumen.proximoPack?.regla.categoria ?? null

  const sugerencias = products
    .filter((p) => !enCarrito.has(String(p.id)))
    .map((p) => {
      const precio = getPrecioProducto(p.id)
      if (precio == null) return null
      const oferta = getOfertaProducto(p.id)
      const completaPack = packCat !== null && (packCat === '' || p.category === packCat)
      const llegaEnvio = faltaEnvio > 0 && precio >= faltaEnvio
      const otraCategoria = !categoriasEnCarrito.has(p.category)
      const pos = posicion(p.id)
      const puntaje =
        (completaPack ? 1000 : 0) +
        (llegaEnvio ? 500 : 0) +
        (otraCategoria ? 200 : 0) +
        (oferta ? 100 : 0) +
        (pos ? 50 - Math.min(pos, 50) : 0)
      const motivo = completaPack
        ? 'Completa tu pack'
        : llegaEnvio
          ? 'Llegas al envío gratis'
          : oferta
            ? `Oferta −${oferta.porcentaje}%`
            : null
      return { p, precio, oferta, puntaje, motivo }
    })
    .filter(Boolean)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, compacto ? 6 : 4)

  if (!sugerencias.length) return null

  return (
    <section aria-labelledby="completa-titulo" className={className}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="completa-titulo" className="text-[11px] uppercase tracking-luxe text-ink-soft">
          Completa tu pedido
        </h2>
        {faltaEnvio > 0 && (
          <span className="text-[11px] font-light text-ink-muted">Te faltan {formatPEN(faltaEnvio)} para envío gratis</span>
        )}
      </div>
      <ul
        className={
          compacto
            ? 'flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            : 'grid grid-cols-2 gap-4 sm:grid-cols-4'
        }
      >
        {sugerencias.map(({ p, precio, oferta, motivo }) => (
          <li key={p.id} className={compacto ? 'w-24 flex-shrink-0' : ''}>
            <Link to={`/producto/${p.id}`} onClick={onNavigate} className="group block">
              <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-cream-dark">
                <ResponsiveImage
                  src={p.image || p.images?.[0]}
                  alt={p.name}
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                  width={compacto ? 96 : 200}
                  height={compacto ? 128 : 267}
                />
              </div>
              <p className={`mt-2 truncate font-light text-ink group-hover:text-clay ${compacto ? 'text-[11px]' : 'text-xs'}`}>{p.name}</p>
              <p className={`mt-0.5 ${compacto ? 'text-[11px]' : 'text-xs'}`}>
                <span className="text-ink">{formatPEN(precio)}</span>
                {oferta && <span className="ml-1.5 text-ink-muted line-through">{formatPEN(oferta.precioAnteriorPEN)}</span>}
              </p>
              {motivo && <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-clay">{motivo}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
