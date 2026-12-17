import CuentaRegresiva from './producto/CuentaRegresiva.jsx'

// ============================================================
// Franja de ofertas de la categoría.
// ------------------------------------------------------------
// Solo aparece si hay prendas de esta categoría con una oferta REAL (precio
// anterior cargado en el panel y vigente, ver api/stock.js#ofertaFor).
// Muestra el mayor % real y, si alguna oferta tiene fecha de fin, la cuenta
// regresiva a la que termina primero. Sin ofertas → no se renderiza.
// ============================================================
export default function FranjaOferta({ ofertas, categoria, activo, onVer }) {
  if (!ofertas.length) return null
  const maximo = Math.max(...ofertas.map((o) => o.porcentaje))
  const fechas = ofertas.map((o) => o.hasta).filter(Boolean).sort()
  const primera = fechas[0] || null

  return (
    <div className="bg-ink text-cream">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-6 py-5 text-center md:flex-row md:justify-between md:text-left lg:px-8">
        <div>
          <p className="text-[10px] uppercase tracking-luxe text-clay-light">
            {ofertas.length === 1 ? '1 prenda en oferta' : `${ofertas.length} prendas en oferta`}
          </p>
          <p className="mt-1 font-serif text-2xl font-light leading-tight">
            Hasta −{maximo}% en {categoria}
          </p>
          {primera && (
            <div className="mt-1.5">
              <CuentaRegresiva hasta={primera} compacta claseCompacta="text-cream/80" />
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onVer}
          aria-pressed={activo}
          className="rounded-full border border-cream/40 px-7 py-3 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors duration-300 hover:border-cream hover:bg-cream hover:text-ink"
        >
          {activo ? 'Ver toda la colección' : 'Ver ofertas'}
        </button>
      </div>
    </div>
  )
}
