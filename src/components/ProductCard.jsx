import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { HeartIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid'
import { COLOR_HEX } from '../utils/colorMap.js'
import { useWishlist } from '../context/WishlistContext.jsx'
import ResponsiveImage from './ResponsiveImage.jsx'
import { useInViewReveal } from '../motion/useInViewReveal.js'
import { useStock } from '../hooks/useStock.js'
import { useResumenResenas } from '../hooks/useResumenResenas.js'
import Estrellas from './resenas/Estrellas.jsx'
import { useDatosVenta } from '../hooks/useDatosVenta.js'
import { formatPEN } from '../utils/price.js'
import { etiquetaSegura } from '../utils/urgencia.js'
import CuentaRegresiva from './producto/CuentaRegresiva.jsx'

const MAX_SWATCHES = 4

// `prioridad`: la primera fila del catálogo carga sus fotos de inmediato y con
// prioridad alta (es el contenido principal de la vista; ver Lighthouse LCP).
// Fotos digitalizadas (fondo blanco) — ver CLAUDE.md, "Fotos digitalizadas".
const esFotoDigital = (url) => typeof url === 'string' && url.includes('-digital-')

export default function ProductCard({ product, index = 0, prioridad = false }) {
  const { id, name, image, badge, category, colors, colorImages } = product

  const { isFavorite, toggleFavorite } = useWishlist()
  const fav = isFavorite(id)
  const [revealRef, inView] = useInViewReveal({ amount: 0.15 })

  // Stock agregado del producto (todas sus variantes). Solo se señala la
  // urgencia ('ultimas'); 'disponible'/'consultar' no muestran nada para no
  // ensuciar la card. Nunca se muestra "agotado" — decisión de negocio.
  const { getEstadoProducto, getPrecioProducto, getOfertaProducto } = useStock()
  const estadoProducto = getEstadoProducto(id)
  const precio = getPrecioProducto(id)
  // Oferta REAL (precio de antes + % calculados por el servidor a partir de
  // datos reales cargados en /admin/productos) — null si no hay ninguna.
  // Nunca se muestra un "-X%" que no venga de un precio de antes real (ver
  // api/stock.js#ofertaFor).
  const oferta = getOfertaProducto(id)

  const [activeColor, setActiveColor] = useState(null)

  const handleToggleFavorite = (e) => {
    // El corazón vive dentro del <Link>: evitar navegar al togglear
    e.preventDefault()
    e.stopPropagation()
    toggleFavorite(id)
  }

  // Imágenes vigentes: las del color activo; sin color elegido, las del color
  // que tenga foto digitalizada (fondo blanco), o las generales del producto.
  const images = useMemo(() => {
    if (activeColor && colorImages?.[activeColor]?.length) return colorImages[activeColor]
    const conDigital = Object.values(colorImages || {}).find((urls) => urls.some(esFotoDigital))
    if (conDigital) return conDigital
    if (product.images?.length) return product.images
    return image ? [image] : []
  }, [activeColor, colorImages, product.images, image])

  // Como en las tiendas de moda: en el catálogo va la foto digitalizada y al
  // pasar por encima, la prenda puesta en modelo. Sin foto digital, como antes
  // (frente y espalda en modelo). En la ficha, el modelo va primero.
  const digitales = images.filter(esFotoDigital)
  const enModelo = images.filter((u) => !esFotoDigital(u))
  const front = digitales[0] || images[0]
  const back = digitales.length ? enModelo[0] || digitales[1] || null : images[1] || null

  // Capa inferior del crossfade al cambiar de color: conserva la imagen anterior
  // mientras la nueva aparece encima con fade
  const prevFrontRef = useRef(front)
  useEffect(() => {
    prevFrontRef.current = front
  }, [front])

  const swatchColors = colors && colorImages ? colors.slice(0, MAX_SWATCHES) : []
  const extraColors = colors && colorImages ? colors.length - swatchColors.length : 0
  // Con oferta real, el badge lo calcula el servidor (nunca texto suelto);
  // el campo "badge" del admin queda solo para etiquetas sin número
  // ("Nuevo", "Edición limitada") cuando no hay una rebaja real que mostrar.
  // Candado: una etiqueta de texto con número, "%" u "oferta" NUNCA se
  // muestra (sería un descuento que no existe). Ver utils/urgencia.js.
  // "Más vendido" solo si el ranking real (30 días, 3+ pedidos) lo dice.
  const { esMasVendido } = useDatosVenta()
  const resumen = useResumenResenas()(id)
  const badgeTexto = oferta ? `−${oferta.porcentaje}%` : esMasVendido(id) ? 'Más vendido' : etiquetaSegura(badge)
  const isOffer = Boolean(oferta)

  return (
    <article
      ref={revealRef}
      className={`reveal ${inView ? 'reveal-in' : ''} group`}
      style={{ transitionDelay: `${(index % 4) * 0.07}s` }}
    >
      {/* Wrapper de elevación al hover (transform separado del reveal) */}
      <div className="transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
        <Link to={`/producto/${id}`} className="block">
          {/* Imagen */}
          <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-cream-dark transition-shadow duration-500 group-hover:shadow-rose-lg">
            {/* Badge discreto */}
            {badgeTexto && (
              <span
                className={`absolute top-3 left-3 z-10 px-3 py-1 bg-cream/90 backdrop-blur-sm text-[10px] uppercase tracking-luxe font-medium rounded-full ${
                  isOffer ? 'text-clay-dark' : 'text-ink'
                }`}
              >
                {badgeTexto}
              </span>
            )}

            {/* Favorito — pop satisfactorio al marcar (CSS) */}
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label={fav ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
              aria-pressed={fav}
              className="absolute top-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-cream/80 backdrop-blur-sm transition-all duration-300 hover:bg-cream active:scale-90"
            >
              {fav ? (
                <HeartIconSolid className="heart-pop h-5 w-5 text-clay" />
              ) : (
                <HeartIcon className="h-5 w-5 text-ink-soft" />
              )}
            </button>

            {/* Capa base: imagen anterior (para el crossfade al cambiar de color) */}
            <ResponsiveImage
              src={prevFrontRef.current}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover object-top"
              loading={prioridad ? 'eager' : 'lazy'}
              fetchPriority={prioridad ? 'high' : undefined}
              width={900}
              height={1200}
            />

            {/* Imagen frontal vigente: entra con fade sobre la anterior */}
            <ResponsiveImage
              key={front}
              src={front}
              alt={name}
              style={{ animation: 'fadeIn 0.5s ease-out both' }}
              className={`absolute inset-0 h-full w-full object-cover object-top ${
                back
                  ? ''
                  : 'transition-transform duration-[1200ms] ease-out group-hover:scale-[1.08]'
              }`}
              loading={prioridad ? 'eager' : 'lazy'}
              fetchPriority={prioridad ? 'high' : undefined}
              width={900}
              height={1200}
            />

            {/* Segunda vista (espalda/lado): crossfade al hover */}
            {back && (
              <ResponsiveImage
                src={back}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
                loading="lazy"
                width={900}
                height={1200}
              />
            )}

            {/* Velo cálido sutil al hover */}
            <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/5 transition-colors duration-500" />

            {/* Quick-add: siempre visible en móvil; sube al hover en desktop */}
            <div className="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3 lg:translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 transition-all duration-500 ease-out">
              <span className="block w-full text-center bg-cream/90 backdrop-blur-sm text-ink text-[11px] sm:text-xs uppercase tracking-[0.2em] py-3 rounded-md font-medium">
                Ver detalle
              </span>
            </div>
          </div>
        </Link>

        {/* Swatches de color (fuera del Link para no navegar al tocarlos) */}
        {swatchColors.length > 1 && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-y-1">
            {swatchColors.map((color) => (
              <button
                key={color}
                type="button"
                onMouseEnter={() => setActiveColor(color)}
                onFocus={() => setActiveColor(color)}
                onClick={() => setActiveColor(color)}
                className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center active:scale-90 transition-transform"
                title={color}
                aria-label={`Ver color ${color}`}
                aria-pressed={activeColor === color}
              >
                <span
                  className={`block h-4 w-4 rounded-full border border-ink/15 transition-all duration-300 ${
                    activeColor === color
                      ? 'ring-1 ring-clay ring-offset-2 ring-offset-cream scale-110'
                      : ''
                  }`}
                  style={{ backgroundColor: COLOR_HEX[color] || '#CCCCCC' }}
                />
              </button>
            ))}
            {extraColors > 0 && (
              <span className="ml-1 text-[10px] text-ink-muted">+{extraColors}</span>
            )}
          </div>
        )}

        {/* Info */}
        <Link to={`/producto/${id}`} className="block">
          <div className={`${swatchColors.length > 1 ? 'pt-1' : 'pt-4'} text-center`}>
            {category && (
              <p className="text-[10px] text-ink-muted uppercase tracking-luxe mb-1.5">
                {category}
              </p>
            )}
            <h3 className="font-serif text-base sm:text-lg text-ink font-light leading-snug group-hover:text-clay transition-colors duration-300">
              {name}
            </h3>
            {resumen && (
              <p className="mt-1 flex items-center justify-center gap-1.5 text-[11px] font-light text-ink-muted">
                <Estrellas valor={resumen.promedio} tamano="h-3 w-3" />
                <span>({resumen.cantidad})</span>
              </p>
            )}
            {oferta ? (
              <p className="mt-1 flex items-center justify-center gap-2 text-sm font-light">
                <span className="text-ink-muted line-through">{formatPEN(oferta.precioAnteriorPEN)}</span>
                <span className="font-medium text-clay-dark">{formatPEN(precio)}</span>
              </p>
            ) : (
              <p className="mt-1 text-sm font-light text-ink-soft">
                {formatPEN(precio) || 'Precio a consultar'}
              </p>
            )}
            {oferta?.hasta && (
              <div className="mt-0.5">
                <CuentaRegresiva hasta={oferta.hasta} compacta />
              </div>
            )}
            {estadoProducto === 'ultimas' && (
              <p className="mt-1.5 text-[10px] uppercase tracking-[0.18em] text-clay-dark">
                Últimas piezas
              </p>
            )}
          </div>
        </Link>
      </div>
    </article>
  )
}
