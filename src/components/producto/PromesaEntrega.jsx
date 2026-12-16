import { useEffect, useState } from 'react'
import { TruckIcon, ArrowPathIcon, LockClosedIcon, GiftIcon } from '@heroicons/react/24/outline'
import { calcularDespacho, duracionCorta, fechaBonita } from '../../utils/urgencia.js'
import { FREE_SHIPPING_THRESHOLD, formatPEN } from '../../utils/price.js'

// ============================================================
// Promesa de entrega y confianza (ficha de producto).
// ------------------------------------------------------------
// La línea "Pídelo en las próximas 3 h 20 min y sale hoy" SOLO aparece si
// el dueño configuró su hora de corte en /admin/ajustes (clave "despacho")
// y la activó. Sin eso se muestran los plazos de siempre, que son reales.
// El aviso de envío gratis usa el umbral real (FREE_SHIPPING_THRESHOLD).
// ============================================================

export default function PromesaEntrega({ despachoConfig, subtotal }) {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    if (!despachoConfig?.activo) return
    const t = setInterval(() => setAhora(new Date()), 30000)
    return () => clearInterval(t)
  }, [despachoConfig])

  const despacho = calcularDespacho(despachoConfig, ahora)
  const falta = subtotal != null ? Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal) : null

  return (
    <ul className="divide-y divide-ink/[0.07] rounded-xl border border-ink/10 bg-white">
      <li className="flex gap-3.5 px-4 py-3.5">
        <TruckIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-clay" aria-hidden="true" />
        <div className="text-[13px] font-light leading-snug text-ink-soft">
          {despacho ? (
            <>
              {despacho.saleHoy ? (
                <p className="text-ink">
                  Pídelo en las próximas <strong className="font-medium text-clay-dark">{duracionCorta(despacho.minutosRestantes)}</strong> y sale hoy
                </p>
              ) : (
                <p className="text-ink">
                  Pídelo hoy y sale {despacho.esManana ? 'mañana' : `el ${fechaBonita(despacho.diaSalida)}`}
                </p>
              )}
              <p className="mt-0.5">
                Llega en Lima entre el {fechaBonita(despacho.llegaDesde)} y el {fechaBonita(despacho.llegaHasta)} · provincias por agencia
              </p>
            </>
          ) : (
            <>
              <p className="text-ink">Envío a todo el Perú</p>
              <p className="mt-0.5">Lima en 2 a 4 días hábiles · provincias en 4 a 7 por agencia</p>
            </>
          )}
        </div>
      </li>

      <li className="flex gap-3.5 px-4 py-3.5">
        <GiftIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-clay" aria-hidden="true" />
        <p className="text-[13px] font-light leading-snug text-ink-soft">
          {falta === 0 ? (
            <span className="text-ink">Esta compra ya tiene envío gratis</span>
          ) : falta != null ? (
            <>
              <span className="text-ink">Envío gratis desde {formatPEN(FREE_SHIPPING_THRESHOLD)}</span>
              <span className="block">Te faltan {formatPEN(falta.toFixed(2))} para tenerlo</span>
            </>
          ) : (
            <span className="text-ink">Envío gratis desde {formatPEN(FREE_SHIPPING_THRESHOLD)}</span>
          )}
        </p>
      </li>

      <li className="flex gap-3.5 px-4 py-3.5">
        <ArrowPathIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-clay" aria-hidden="true" />
        <p className="text-[13px] font-light leading-snug text-ink-soft">
          <span className="text-ink">Cambios dentro de 7 días</span>
          <span className="block">Sin uso y con su empaque; lo coordinas por WhatsApp</span>
        </p>
      </li>

      <li className="flex gap-3.5 px-4 py-3.5">
        <LockClosedIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-clay" aria-hidden="true" />
        <p className="text-[13px] font-light leading-snug text-ink-soft">
          <span className="text-ink">Pago seguro con tarjeta</span>
          <span className="block">Procesado por Culqi; tus datos no pasan por nuestra tienda</span>
        </p>
      </li>
    </ul>
  )
}
