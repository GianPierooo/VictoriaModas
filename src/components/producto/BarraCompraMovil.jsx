import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatPEN } from '../../utils/price.js'

// ============================================================
// Barra de compra fija (solo celular/tablet).
// ------------------------------------------------------------
// Aparece cuando los botones de compra de la ficha salen de pantalla (la
// clienta bajó a ver detalles) y se esconde cuando vuelven a verse. Mientras
// está visible, sube los botones flotantes de WhatsApp y del asistente
// (clase vm-con-barra en <html>; ver index.css) para que nada se tape.
// ============================================================

export default function BarraCompraMovil({ anclaRef, precio, precioAntes, talla, color, onAgregar }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = anclaRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([e]) => setVisible(!e.isIntersecting && e.boundingClientRect.top < 0),
      { threshold: 0 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [anclaRef])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('vm-con-barra', visible)
    return () => root.classList.remove('vm-con-barra')
  }, [visible])

  // Portal a <body>: la página vive dentro de un contenedor con animación de
  // entrada (transform), y un `fixed` dentro de un transform deja de ser fijo.
  return createPortal(
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-cream/95 backdrop-blur-md transition-transform duration-500 ease-out lg:hidden ${
        visible ? 'translate-y-0' : 'pointer-events-none translate-y-full'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-hidden={!visible}
    >
      <div className="mx-auto flex max-w-xl items-center gap-4 px-5 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            {color} · Talla {talla}
          </p>
          <p className="mt-0.5 flex items-baseline gap-2">
            <span className={`text-base font-light ${precioAntes ? 'text-clay-dark' : 'text-ink'}`}>
              {formatPEN(precio) || 'Precio a consultar'}
            </span>
            {precioAntes && <span className="text-xs font-light text-ink-muted line-through">{formatPEN(precioAntes)}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onAgregar}
          tabIndex={visible ? 0 : -1}
          className="flex-shrink-0 rounded-full bg-ink px-6 py-3.5 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors duration-300 hover:bg-clay active:scale-[0.98]"
        >
          Agregar al carrito
        </button>
      </div>
    </div>,
    document.body
  )
}
