import { useEffect, useState } from 'react'
import { fechaBonita, fechaLima } from '../../utils/urgencia.js'

// ============================================================
// Cuenta regresiva de una oferta REAL.
// ------------------------------------------------------------
// `hasta` es el `oferta_hasta` que el dueño cargó en el panel (lo valida y
// lo entrega api/stock.js). La cuenta es la misma para todas las clientas,
// no se reinicia al recargar y, al llegar a cero, el bloque desaparece (y
// el servidor deja de marcar la oferta). Sin fecha → no se renderiza.
//
// Con más de 7 días por delante no tiene sentido un reloj: se muestra solo
// la fecha. Los últimos 7 días, el reloj con días/horas/minutos/segundos.
// ============================================================

const SIETE_DIAS = 7 * 24 * 3600 * 1000

function partes(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

const dos = (n) => String(n).padStart(2, '0')

export default function CuentaRegresiva({ hasta, porcentaje, compacta = false, claseCompacta = 'text-clay-dark' }) {
  const fin = hasta ? new Date(hasta).getTime() : NaN
  const [ahora, setAhora] = useState(() => Date.now())
  const restante = fin - ahora
  const conReloj = restante > 0 && restante <= SIETE_DIAS

  useEffect(() => {
    if (!conReloj) return
    const t = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [conReloj])

  if (Number.isNaN(fin) || restante <= 0) return null
  const fechaFin = fechaBonita(fechaLima(hasta))
  const { d, h, m, s } = partes(restante)

  if (compacta) {
    return (
      <p className={`text-[10px] uppercase tracking-[0.14em] ${claseCompacta}`}>
        {conReloj ? (
          <>
            Termina en{' '}
            <span className="tabular-nums">
              {d > 0 && `${d} d `}
              {dos(h)}:{dos(m)}:{dos(s)}
            </span>
          </>
        ) : (
          <>Oferta hasta el {fechaFin}</>
        )}
      </p>
    )
  }

  const casillas = [
    ...(d > 0 ? [{ v: d, l: d === 1 ? 'día' : 'días' }] : []),
    { v: dos(h), l: 'horas' },
    { v: dos(m), l: 'min' },
    { v: dos(s), l: 'seg' },
  ]

  return (
    <div className="rounded-xl border border-clay/20 bg-cream px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-[10px] uppercase tracking-luxe text-clay-dark">
          Oferta{porcentaje ? ` −${porcentaje}%` : ''}
        </p>
        <p className="text-[11px] font-light text-ink-muted">Termina el {fechaFin}</p>
      </div>

      {conReloj ? (
        <div className="mt-3 flex items-end gap-4" role="timer" aria-label={`La oferta termina el ${fechaFin}`}>
          {casillas.map((c, i) => (
            <div key={c.l} className="flex items-end gap-4">
              {i > 0 && <span className="pb-4 font-serif text-xl font-light text-ink/25" aria-hidden="true">:</span>}
              <div className="text-center">
                <span className="block font-serif text-3xl font-light leading-none tabular-nums text-ink" aria-hidden="true">
                  {c.v}
                </span>
                <span className="mt-1.5 block text-[9px] uppercase tracking-[0.2em] text-ink-muted" aria-hidden="true">
                  {c.l}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-sm font-light text-ink-soft">
          Precio especial por tiempo limitado: vuelve a su precio normal después del {fechaFin}.
        </p>
      )}
    </div>
  )
}
