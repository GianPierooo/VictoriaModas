// ============================================================
// ResenasProducto — opiniones verificadas en la ficha
// ------------------------------------------------------------
// Solo reseñas APROBADAS de clientas con pedido despachado (ver
// lib/resenas.js). Sin reseñas → la sección no aparece (no se muestra
// "0 reseñas" ni nada inventado). Resume promedio, reparto por estrellas
// y cómo queda la talla según quienes la compraron.
// ============================================================
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckBadgeIcon } from '@heroicons/react/24/outline'
import Estrellas from './Estrellas.jsx'
import { resenasDeProducto, urlFoto, AJUSTE_LABEL } from '../../lib/resenas.js'

const POR_PAGINA = 4

export default function ResenasProducto({ productoId }) {
  const [resenas, setResenas] = useState(null)
  const [soloFotos, setSoloFotos] = useState(false)
  const [mostrar, setMostrar] = useState(POR_PAGINA)
  const [foto, setFoto] = useState(null)

  useEffect(() => {
    let vivo = true
    setResenas(null)
    setMostrar(POR_PAGINA)
    setSoloFotos(false)
    resenasDeProducto(productoId).then((r) => vivo && setResenas(r))
    return () => {
      vivo = false
    }
  }, [productoId])

  const datos = useMemo(() => {
    if (!resenas?.length) return null
    const n = resenas.length
    const promedio = resenas.reduce((s, r) => s + r.calificacion, 0) / n
    const reparto = [5, 4, 3, 2, 1].map((e) => ({ e, c: resenas.filter((r) => r.calificacion === e).length }))
    const conAjuste = resenas.filter((r) => r.ajuste)
    const ajustes = ['pequena', 'perfecta', 'grande'].map((a) => ({ a, c: conAjuste.filter((r) => r.ajuste === a).length }))
    const fotos = resenas.flatMap((r) => (r.fotos || []).map((f) => urlFoto(f))).filter(Boolean)
    return { n, promedio, reparto, conAjuste: conAjuste.length, ajustes, fotos }
  }, [resenas])

  // Visor de foto: Escape cierra. Va en un portal porque la ficha vive dentro
  // de un contenedor animado (transform) que rompe position: fixed.
  useEffect(() => {
    if (!foto) return
    const cerrar = (e) => e.key === 'Escape' && setFoto(null)
    window.addEventListener('keydown', cerrar)
    return () => window.removeEventListener('keydown', cerrar)
  }, [foto])

  if (!datos) return null
  const lista = soloFotos ? resenas.filter((r) => r.fotos?.length) : resenas
  const mayorAjuste = [...datos.ajustes].sort((a, b) => b.c - a.c)[0]

  return (
    <section id="resenas" aria-labelledby="resenas-titulo" className="mx-auto max-w-7xl scroll-mt-28 px-6 py-16 lg:px-8">
      <p className="mb-3 text-[11px] uppercase tracking-luxe text-clay">Compras verificadas</p>
      <h2 id="resenas-titulo" className="mb-10 font-serif text-3xl font-light text-ink md:text-4xl">
        Opiniones de clientas
      </h2>

      <div className="grid gap-12 lg:grid-cols-[18rem_1fr]">
        {/* Resumen */}
        <div>
          <div className="flex items-end gap-3">
            <span className="font-serif text-5xl font-light leading-none text-ink">{datos.promedio.toFixed(1)}</span>
            <div className="pb-1">
              <Estrellas valor={datos.promedio} tamano="h-4 w-4" />
              <p className="mt-1 text-xs font-light text-ink-muted">
                {datos.n} {datos.n === 1 ? 'reseña' : 'reseñas'}
              </p>
            </div>
          </div>

          <ul className="mt-6 space-y-1.5">
            {datos.reparto.map(({ e, c }) => (
              <li key={e} className="flex items-center gap-3 text-xs text-ink-soft">
                <span className="w-3 tabular-nums">{e}</span>
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
                  <span className="block h-full rounded-full bg-clay" style={{ width: `${(c / datos.n) * 100}%` }} />
                </span>
                <span className="w-5 text-right tabular-nums text-ink-muted">{c}</span>
              </li>
            ))}
          </ul>

          {datos.conAjuste >= 2 && (
            <div className="mt-8">
              <p className="mb-3 text-[11px] uppercase tracking-[0.14em] text-ink-soft">¿Cómo queda la talla?</p>
              <div className="flex overflow-hidden rounded-full bg-ink/10 text-[10px]">
                {datos.ajustes.map(({ a, c }) =>
                  c ? (
                    <span
                      key={a}
                      className={`h-1.5 ${a === 'perfecta' ? 'bg-clay' : 'bg-clay-light'}`}
                      style={{ width: `${(c / datos.conAjuste) * 100}%` }}
                    />
                  ) : null
                )}
              </div>
              <div className="mt-2 flex justify-between text-[11px] font-light text-ink-muted">
                <span>Pequeña</span>
                <span>Perfecta</span>
                <span>Grande</span>
              </div>
              <p className="mt-3 text-xs font-light text-ink-soft">
                {mayorAjuste.c} de {datos.conAjuste} dicen: <span className="text-ink">{AJUSTE_LABEL[mayorAjuste.a].toLowerCase()}</span>
              </p>
            </div>
          )}
        </div>

        {/* Lista */}
        <div>
          {datos.fotos.length > 0 && (
            <div className="mb-8">
              <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {datos.fotos.slice(0, 10).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setFoto(u)}
                    className="h-24 w-20 flex-shrink-0 overflow-hidden rounded-md bg-cream-dark"
                    aria-label="Ver foto de clienta"
                  >
                    <img src={u} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSoloFotos((v) => !v)}
                aria-pressed={soloFotos}
                className={`mt-4 rounded-full border px-4 py-1.5 text-xs transition-colors ${
                  soloFotos ? 'border-ink bg-ink text-cream' : 'border-ink/20 text-ink-soft hover:border-ink'
                }`}
              >
                Solo con fotos
              </button>
            </div>
          )}

          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {lista.slice(0, mostrar).map((r) => (
              <li key={r.id} className="py-7">
                <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Estrellas valor={r.calificacion} />
                  {r.titulo && <span className="text-sm text-ink">{r.titulo}</span>}
                </div>
                <p className="whitespace-pre-line text-sm font-light leading-relaxed text-ink-soft">{r.texto}</p>
                {r.fotos?.length > 0 && (
                  <div className="mt-3 flex gap-2">
                    {r.fotos.map((f) => (
                      <button key={f} type="button" onClick={() => setFoto(urlFoto(f))} className="h-20 w-16 overflow-hidden rounded-md bg-cream-dark" aria-label="Ver foto">
                        <img src={urlFoto(f)} alt="" loading="lazy" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
                <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted">
                  <span className="text-ink-soft">{r.nombre_publico}</span>
                  <span className="inline-flex items-center gap-1 text-clay">
                    <CheckBadgeIcon className="h-3.5 w-3.5" /> Compra verificada
                  </span>
                  {(r.talla || r.ajuste) && (
                    <span>
                      · {r.talla ? `Talla ${r.talla}` : ''}
                      {r.talla && r.ajuste ? ', ' : ''}
                      {r.ajuste ? AJUSTE_LABEL[r.ajuste].toLowerCase() : ''}
                    </span>
                  )}
                  <span>· {new Date(r.created_at).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </p>
                {r.respuesta && (
                  <p className="mt-3 border-l-2 border-clay/40 pl-3 text-xs font-light leading-relaxed text-ink-soft">
                    <span className="text-clay">Victoria Modas: </span>
                    {r.respuesta}
                  </p>
                )}
              </li>
            ))}
          </ul>

          {lista.length > mostrar && (
            <button
              type="button"
              onClick={() => setMostrar((m) => m + POR_PAGINA)}
              className="mt-6 rounded-full border border-ink/20 px-8 py-3 text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:border-ink"
            >
              Ver más opiniones
            </button>
          )}
        </div>
      </div>

      {foto &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Foto de clienta (toca para cerrar)"
            onClick={() => setFoto(null)}
            className="fixed inset-0 z-[80] flex cursor-zoom-out items-center justify-center bg-ink/80 p-6"
          >
            <img src={foto} alt="Foto de clienta" className="max-h-full max-w-full rounded-lg object-contain" />
          </div>,
          document.body
        )}
    </section>
  )
}
