// ============================================================
// UrgenciaLinea — avisos reales bajo cada prenda del carrito
// ------------------------------------------------------------
//  · Oferta real: "−20% · Ahorras S/ 10" + cuenta regresiva si vence pronto.
//  · Pocas unidades: "Quedan 2 en esta talla" (1–3 reales, UMBRAL_POCAS).
//  · Si pidió más de lo que hay: lo dice, para que no se entere al pagar.
// Sin dato → no se muestra nada. Stock 0 tampoco se anuncia (regla de la
// tienda: nunca "agotado"; se coordina por WhatsApp).
// ============================================================
import CuentaRegresiva from '../producto/CuentaRegresiva.jsx'
import { formatPEN } from '../../utils/price.js'
import { UMBRAL_POCAS } from '../../utils/urgencia.js'

export default function UrgenciaLinea({ linea }) {
  const { oferta, precio, stock, cantidad } = linea
  const ahorro = oferta && precio != null ? (oferta.precioAnteriorPEN - precio) * cantidad : 0
  const pocas = typeof stock === 'number' && stock > 0 && stock <= UMBRAL_POCAS
  const excede = typeof stock === 'number' && stock > 0 && cantidad > stock

  if (!ahorro && !pocas && !excede) return null

  return (
    <div className="mt-1.5 space-y-0.5">
      {ahorro > 0 && (
        <p className="text-[11px] font-light text-clay">
          −{oferta.porcentaje}% · Ahorras {formatPEN(ahorro)}
        </p>
      )}
      {ahorro > 0 && oferta.hasta && <CuentaRegresiva hasta={oferta.hasta} porcentaje={oferta.porcentaje} compacta />}
      {excede ? (
        <p className="text-[11px] font-light text-clay-dark">
          Solo {stock === 1 ? 'queda 1' : `quedan ${stock}`} en esta talla: baja la cantidad para pagar en línea
        </p>
      ) : (
        pocas && (
          <p className="text-[11px] font-light text-clay-dark">
            {stock === 1 ? 'Queda 1' : `Quedan ${stock}`} en esta talla
          </p>
        )
      )}
    </div>
  )
}
