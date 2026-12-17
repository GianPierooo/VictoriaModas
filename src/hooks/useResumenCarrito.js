// ============================================================
// useResumenCarrito — un solo cálculo del carrito para CartPage, CartDrawer
// y CheckoutPage (antes cada uno sumaba por su cuenta).
// ------------------------------------------------------------
// Todo sale de datos reales:
//  · precio y oferta por variante → /api/stock (useStock)
//  · categoría de cada prenda    → catálogo de Supabase (useProducts)
//  · pack                         → ajustes.packs (useDatosVenta)
//  · cupón                        → CartContext
// Es solo para MOSTRAR. El cobro lo recalcula api/culqi-cobrar.js con la
// misma regla (src/lib/packs.js) leyendo todo de nuevo desde Supabase.
// ============================================================
import { useCart } from '../context/CartContext.jsx'
import { useStock } from './useStock.js'
import { useProducts } from './useProducts.js'
import { useDatosVenta } from './useDatosVenta.js'
import { calcularDescuento } from '../lib/cupones.js'
import { calcularPack, siguientePack } from '../lib/packs.js'

export function useResumenCarrito() {
  const { items, coupon } = useCart()
  const { getPrecio, getOferta, getStock } = useStock()
  const { getProductById } = useProducts()
  const { packs } = useDatosVenta()

  const lineas = items.map((it) => ({
    item: it,
    precio: getPrecio(it.id, it.selectedColor, it.selectedSize),
    oferta: getOferta(it.id, it.selectedColor, it.selectedSize),
    stock: getStock(it.id, it.selectedColor, it.selectedSize),
    categoria: getProductById(it.id)?.category || '',
    cantidad: it.quantity,
  }))

  const totalItems = items.reduce((s, it) => s + it.quantity, 0)
  const allPriced = lineas.length > 0 && lineas.every((l) => l.precio != null)
  const subtotal = lineas.reduce((s, l) => s + (l.precio ?? 0) * l.cantidad, 0)

  // Ahorro por ofertas reales (precio de antes − precio actual). Ya está
  // incluido en el subtotal; solo se muestra para que la clienta lo vea.
  const ahorroOfertas = lineas.reduce(
    (s, l) => s + (l.oferta && l.precio != null ? (l.oferta.precioAnteriorPEN - l.precio) * l.cantidad : 0),
    0
  )

  const pack = allPriced ? calcularPack(packs, lineas) : { descuento: 0, regla: null, grupos: 0 }
  const proximoPack = allPriced ? siguientePack(packs, lineas) : null
  const descuentoCupon = allPriced ? calcularDescuento(coupon, subtotal - pack.descuento) : 0
  const total = allPriced ? Math.max(0, subtotal - pack.descuento - descuentoCupon) : null
  const ahorroTotal = Math.round((ahorroOfertas + pack.descuento + descuentoCupon) * 100) / 100

  return {
    lineas,
    totalItems,
    allPriced,
    subtotal,
    ahorroOfertas,
    pack,
    proximoPack,
    coupon,
    descuentoCupon,
    total,
    ahorroTotal,
    packsConfig: packs,
  }
}
