// ============================================================
// CartDrawer — Mini-carrito lateral (drawer)
// ------------------------------------------------------------
// Ver y editar el carrito sin salir de la página. Controlado por CartContext
// (drawerOpen / openDrawer / closeDrawer). Headless UI Dialog aporta trampa de
// foco, Escape y overlay; las transiciones respetan prefers-reduced-motion
// (la capa de animación global neutraliza la duración).
//
// SEGMENTACIÓN: solo precio RETAIL (de /api/stock); nunca el de mayoreo.
// El pago se cierra por WhatsApp.
// ============================================================
import { Link } from 'react-router-dom'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { XMarkIcon, ShoppingBagIcon, TrashIcon } from '@heroicons/react/24/outline'
import ResponsiveImage from './ResponsiveImage.jsx'
import QuantitySelector from './QuantitySelector'
import FreeShippingBar from './FreeShippingBar.jsx'
import CouponField from './CouponField.jsx'
import AvisoPack from './carrito/AvisoPack.jsx'
import CompletaPedido from './carrito/CompletaPedido.jsx'
import UrgenciaLinea from './carrito/UrgenciaLinea.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useResumenCarrito } from '../hooks/useResumenCarrito.js'
import { formatPEN } from '../utils/price.js'
import { cartItemKey } from '../utils/cart.js'
import { nombrePrenda } from '../lib/packs.js'

export default function CartDrawer() {
  const { items, drawerOpen, closeDrawer, updateQuantity, removeItem, coupon } = useCart()
  const resumen = useResumenCarrito()
  const { lineas, totalItems, allPriced, pack, proximoPack, ahorroTotal } = resumen
  const total = resumen.subtotal
  const descuento = resumen.descuentoCupon
  const totalConDescuento = resumen.total

  return (
    <Dialog open={drawerOpen} onClose={closeDrawer} className="relative z-[70]">
      {/* Overlay */}
      <DialogBackdrop className="fixed inset-0 bg-ink/30 backdrop-blur-sm" />

      {/* Panel derecho, anclado a la derecha (posición natural, en pantalla). */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute inset-y-0 right-0 flex max-w-full">
          <DialogPanel className="flex h-full w-screen max-w-md flex-col bg-cream shadow-soft">

            {/* Encabezado */}
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <DialogTitle className="font-serif text-2xl font-light text-ink">
                Tu carrito
                {totalItems > 0 && <span className="ml-2 text-sm font-light text-ink-muted">({totalItems})</span>}
              </DialogTitle>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Cerrar carrito"
                className="rounded-md p-1.5 text-ink-muted transition-colors hover:text-ink"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

                {items.length === 0 ? (
                  /* Vacío — invitación */
                  <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                    <ShoppingBagIcon className="mb-5 h-12 w-12 text-ink/15" strokeWidth={1} />
                    <p className="mb-2 font-serif text-xl font-light text-ink">Tu carrito está vacío</p>
                    <p className="mb-8 text-sm font-light leading-relaxed text-ink-soft">
                      Descubre la colección y encuentra tu próxima favorita.
                    </p>
                    <Link
                      to="/vestidos"
                      onClick={closeDrawer}
                      className="rounded-full bg-ink px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-cream transition-colors duration-500 hover:bg-clay"
                    >
                      Explorar la colección
                    </Link>
                  </div>
                ) : (
                  <>
                    {/* Barra de envío gratis */}
                    <div className="space-y-2.5 px-6 pt-5">
                      <FreeShippingBar total={total} allPriced={allPriced} />
                      <AvisoPack pack={pack} proximoPack={proximoPack} onNavigate={closeDrawer} />
                    </div>

                    {/* Líneas del carrito + sugerencias (todo desplazable) */}
                    <div className="flex-1 overflow-y-auto px-6">
                    <ul className="divide-y divide-ink/10">
                      {lineas.map((linea) => {
                        const { item } = linea
                        const key = cartItemKey(item)
                        const unit = linea.precio
                        return (
                          <li key={key} className="flex gap-4 py-5">
                            <Link
                              to={`/producto/${item.id}`}
                              onClick={closeDrawer}
                              className="aspect-[3/4] w-20 flex-shrink-0 overflow-hidden rounded-lg bg-cream-dark"
                            >
                              <ResponsiveImage
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover object-top"
                                loading="lazy"
                                width={120}
                                height={160}
                              />
                            </Link>
                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <Link
                                    to={`/producto/${item.id}`}
                                    onClick={closeDrawer}
                                    className="font-serif text-base font-light leading-snug text-ink transition-colors hover:text-clay"
                                  >
                                    {item.name}
                                  </Link>
                                  {(item.selectedColor || item.selectedSize) && (
                                    <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                                      {[item.selectedColor, item.selectedSize].filter(Boolean).join(' · ')}
                                    </p>
                                  )}
                                  <UrgenciaLinea linea={linea} />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeItem(key)}
                                  aria-label={`Quitar ${item.name}`}
                                  className="-mr-1 flex-shrink-0 rounded-md p-1 text-ink-muted transition-colors hover:text-clay"
                                >
                                  <TrashIcon className="h-4 w-4" />
                                </button>
                              </div>
                              <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                                <QuantitySelector
                                  quantity={item.quantity}
                                  onQuantityChange={(q) => updateQuantity(key, q)}
                                  min={1}
                                  max={10}
                                  showLabel={false}
                                />
                                <span className="text-sm font-light text-ink">
                                  {formatPEN(unit != null ? unit * item.quantity : null) || (
                                    <span className="text-ink-muted">A consultar</span>
                                  )}
                                </span>
                              </div>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                    <CompletaPedido resumen={resumen} compacto onNavigate={closeDrawer} className="border-t border-ink/10 py-5" />
                    </div>

                    {/* Pie */}
                    <div className="border-t border-ink/10 px-6 py-5">
                      <div className="mb-4">
                        <CouponField subtotal={total} />
                      </div>
                      <div className="mb-1 flex items-center justify-between text-xs text-ink-muted">
                        <span>Artículos</span>
                        <span>{totalItems}</span>
                      </div>
                      {allPriced && pack.descuento > 0 && (
                        <div className="mb-1 flex items-center justify-between text-xs text-clay">
                          <span>Pack ({pack.grupos * pack.regla.cantidad} {nombrePrenda(pack.regla.categoria, 2)})</span>
                          <span>-{formatPEN(pack.descuento)}</span>
                        </div>
                      )}
                      {descuento > 0 && (
                        <div className="mb-1 flex items-center justify-between text-xs text-clay">
                          <span>Descuento ({coupon.codigo})</span>
                          <span>-{formatPEN(descuento)}</span>
                        </div>
                      )}
                      <div className={`flex items-baseline justify-between ${allPriced && ahorroTotal > 0 ? 'mb-0.5' : 'mb-4'}`}>
                        <span className="text-sm font-light text-ink-soft">Subtotal</span>
                        <span className="font-serif text-xl font-light text-ink">
                          {allPriced ? formatPEN(totalConDescuento) : <span className="text-base text-ink-muted">A consultar</span>}
                        </span>
                      </div>
                      {allPriced && ahorroTotal > 0 && (
                        <p className="mb-4 text-right text-[11px] text-clay">Ahorras {formatPEN(ahorroTotal)} en este pedido</p>
                      )}

                      <Link
                        to="/checkout"
                        onClick={closeDrawer}
                        className="block w-full rounded-full bg-ink py-4 text-center text-xs uppercase tracking-[0.2em] text-cream transition-all duration-500 hover:bg-clay active:scale-[0.99]"
                      >
                        Finalizar pedido
                      </Link>
                      <Link
                        to="/carrito"
                        onClick={closeDrawer}
                        className="mt-3 block text-center text-[11px] uppercase tracking-[0.15em] text-ink-muted transition-colors hover:text-clay"
                      >
                        Ver carrito completo
                      </Link>
                      <p className="mt-4 text-center text-[11px] font-light text-ink-muted">
                        Paga con tarjeta o coordina por WhatsApp.
                      </p>
                    </div>
                  </>
                )}
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  )
}
