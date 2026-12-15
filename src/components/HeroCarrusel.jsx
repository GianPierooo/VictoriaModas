// ============================================================
// HeroCarrusel — portada estilo campaña (pantalla completa)
// ------------------------------------------------------------
// Foto a sangre + texto en HTML encima (ver src/data/bannersHome.js):
//  - Celular: foto vertical propia (<picture>) o recorte de la horizontal con
//    `foco`. Escritorio: horizontal a todo el alto disponible.
//  - Fundido lento entre slides (900 ms) y un acercamiento muy suave de la
//    foto mientras está activa. Sin rebotes ni giros (paleta de CLAUDE.md).
//  - Avanza solo cada 7 s; la línea de progreso del slide activo ES el
//    temporizador. Se pausa con el botón, con el mouse o el foco dentro, y
//    siempre con "reducir movimiento".
//  - Flechas (escritorio), líneas de progreso, flechas del teclado y deslizar
//    con el dedo.
//  - Solo monta el slide actual y el siguiente; el primero va con prioridad
//    alta porque es el LCP de la portada.
// ============================================================
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/outline'
import { BANNERS_HOME, rutaBanner } from '../data/bannersHome.js'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.js'

const DURACION_MS = 7000
const UMBRAL_DESLIZAR_PX = 50

function FotoSlide({ b, prioridad }) {
  const props = {
    alt: b.alt,
    draggable: false,
    decoding: 'async',
    loading: prioridad ? 'eager' : 'lazy',
    fetchPriority: prioridad ? 'high' : undefined,
  }
  // En celular la foto horizontal llena el alto de la pantalla, así que se
  // dibuja ~3 veces más ancha que la vista: `sizes` lo dice para que el
  // navegador baje la versión grande y el recorte no se vea borroso.
  const srcSet = `${rutaBanner(b.desktop, 1200)} 1200w, ${rutaBanner(b.desktop)} 2400w`
  const img = (
    <img
      {...props}
      src={rutaBanner(b.desktop)}
      srcSet={srcSet}
      sizes="(max-width: 767px) 300vw, 100vw"
      width={2400}
      height={1357}
      style={{ objectPosition: b.foco || '50% 50%' }}
      className="h-full w-full select-none object-cover"
    />
  )
  if (!b.movil) return img
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={rutaBanner(b.movil)} />
      {img}
    </picture>
  )
}

export default function HeroCarrusel() {
  const reducido = usePrefersReducedMotion()
  const n = BANNERS_HOME.length
  const [actual, setActual] = useState(0)
  const [pausadoPorClienta, setPausadoPorClienta] = useState(false)
  const [encima, setEncima] = useState(false) // mouse o foco dentro
  const [montados, setMontados] = useState([0, 1])
  const inicioX = useRef(null)
  const deslizo = useRef(false)

  const pausa = pausadoPorClienta || encima || reducido

  useEffect(() => {
    const siguiente = (actual + 1) % n
    setMontados((prev) => [...new Set([...prev, actual, siguiente])])
  }, [actual, n])

  const ir = (i) => setActual(((i % n) + n) % n)
  const anterior = () => ir(actual - 1)
  const siguiente = () => ir(actual + 1)

  const alSoltar = (e) => {
    if (inicioX.current == null) return
    const dx = e.clientX - inicioX.current
    inicioX.current = null
    if (Math.abs(dx) >= UMBRAL_DESLIZAR_PX) {
      deslizo.current = true
      ir(actual + (dx < 0 ? 1 : -1))
    }
  }
  // Un deslizamiento con el dedo o el mouse no cuenta como clic en un enlace.
  const evitarClicTrasDeslizar = (e) => {
    if (deslizo.current) {
      e.preventDefault()
      deslizo.current = false
    }
  }

  return (
    <section
      className="relative bg-ink pt-8"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Campañas de Victoria Modas"
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setEncima(true)}
      onBlur={() => setEncima(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') anterior()
        if (e.key === 'ArrowRight') siguiente()
      }}
    >
      <h1 className="sr-only">Victoria Modas — Moda femenina, hecha en Perú</h1>

      <div
        className="group/hero relative h-[calc(100svh-2rem)] max-h-[960px] min-h-[560px] w-full touch-pan-y overflow-hidden bg-ink"
        onPointerDown={(e) => {
          inicioX.current = e.clientX
          deslizo.current = false
        }}
        onPointerUp={alSoltar}
        onPointerCancel={() => {
          inicioX.current = null
        }}
      >
        {BANNERS_HOME.map((b, i) => {
          const activo = i === actual
          const claro = b.tono !== 'oscuro'
          return (
            <div
              key={b.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${n}: ${b.titulo || b.alt}`}
              aria-hidden={!activo}
              className={`absolute inset-0 transition-opacity duration-[900ms] ease-out ${activo ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
            >
              {montados.includes(i) && (
                <>
                  {/* Foto: acercamiento muy lento solo en el slide activo */}
                  <div
                    className={`absolute inset-0 ${reducido ? '' : 'transition-transform duration-[7000ms] ease-out'} ${activo && !reducido ? 'scale-100' : 'scale-[1.04]'}`}
                  >
                    <FotoSlide b={b} prioridad={i === 0} />
                  </div>

                  {/* Velo superior: el header flota transparente encima de la foto */}
                  <div aria-hidden="true" className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink/45 to-transparent" />

                  {!b.textoEnImagen && (
                    <>
                      {/* Velo inferior para que el texto se lea sobre cualquier foto */}
                      <div
                        aria-hidden="true"
                        className={`absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t ${claro ? 'from-ink/70 via-ink/25' : 'from-cream/80 via-cream/30'} to-transparent`}
                      />

                      <div className="absolute inset-x-0 bottom-0 flex justify-center px-6 pb-28 text-center lg:pb-28">
                        <div
                          key={activo ? `in-${actual}` : 'out'}
                          className={`max-w-2xl ${claro ? 'text-cream' : 'text-ink'}`}
                          style={activo && !reducido ? { animation: 'heroLineIn 0.9s 0.15s cubic-bezier(0.22,1,0.36,1) both' } : undefined}
                        >
                          {b.eyebrow && (
                            <p className={`mb-3 text-[11px] uppercase tracking-luxe ${claro ? 'text-cream/85' : 'text-clay'}`}>{b.eyebrow}</p>
                          )}
                          {i === 0 ? (
                            <h2 className="font-serif text-5xl font-light leading-[1.02] tracking-[-0.01em] sm:text-6xl lg:text-7xl">{b.titulo}</h2>
                          ) : (
                            <p className="font-serif text-5xl font-light leading-[1.02] tracking-[-0.01em] sm:text-6xl lg:text-7xl">{b.titulo}</p>
                          )}
                          {b.bajada && (
                            <p className={`mx-auto mt-4 max-w-md text-sm font-light sm:text-base ${claro ? 'text-cream/85' : 'text-ink-soft'}`}>{b.bajada}</p>
                          )}
                          {b.ctas?.length > 0 && (
                            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
                              {b.ctas.map((c) => (
                                <Link
                                  key={c.to + c.texto}
                                  to={c.to}
                                  tabIndex={activo ? 0 : -1}
                                  draggable={false}
                                  onClickCapture={evitarClicTrasDeslizar}
                                  className={`group/cta inline-flex items-center gap-1.5 border-b pb-1 text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-300 ${claro ? 'border-cream/60 hover:border-cream' : 'border-ink/40 hover:border-ink'}`}
                                >
                                  {c.texto}
                                  <ChevronRightIcon className="h-3.5 w-3.5 transition-transform duration-300 group-hover/cta:translate-x-0.5" />
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Banners viejos con el texto en la foto: toda la imagen es el enlace */}
                  {b.textoEnImagen && b.ctas?.[0] && (
                    <Link
                      to={b.ctas[0].to}
                      tabIndex={activo ? 0 : -1}
                      draggable={false}
                      onClickCapture={evitarClicTrasDeslizar}
                      aria-label={b.alt}
                      className="absolute inset-0"
                    />
                  )}
                </>
              )}
            </div>
          )
        })}

        {/* Flechas: solo escritorio, aparecen al pasar el mouse */}
        <button
          type="button"
          onClick={anterior}
          aria-label="Campaña anterior"
          className="absolute left-5 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/40 text-cream opacity-0 backdrop-blur-[2px] transition-opacity duration-300 hover:border-cream focus-visible:opacity-100 group-hover/hero:opacity-100 md:flex"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={siguiente}
          aria-label="Campaña siguiente"
          className="absolute right-5 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/40 text-cream opacity-0 backdrop-blur-[2px] transition-opacity duration-300 hover:border-cream focus-visible:opacity-100 group-hover/hero:opacity-100 md:flex"
        >
          <ChevronRightIcon className="h-5 w-5" />
        </button>

        {/* Pie: pausa + líneas de progreso, al centro (los botones flotantes de
            chat y WhatsApp ocupan las esquinas en celular) */}
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-3 px-5 pb-6 sm:pb-8">
          {!reducido && (
            <button
              type="button"
              onClick={() => setPausadoPorClienta((v) => !v)}
              aria-label={pausadoPorClienta ? 'Reanudar el carrusel' : 'Pausar el carrusel'}
              className="flex h-8 w-8 items-center justify-center text-cream/80 transition-colors hover:text-cream"
            >
              {pausadoPorClienta ? <PlayIcon className="h-4 w-4" /> : <PauseIcon className="h-4 w-4" />}
            </button>
          )}

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Elegir campaña">
            {BANNERS_HOME.map((b, i) => {
              const activo = i === actual
              return (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={activo}
                  aria-label={`Ir a ${b.titulo || `la campaña ${i + 1}`}`}
                  onClick={() => ir(i)}
                  className="group flex h-6 items-center"
                >
                  <span className={`relative block h-[2px] overflow-hidden bg-cream/35 transition-[width] duration-500 ${activo ? 'w-14 sm:w-20' : 'w-6 group-hover:bg-cream/60 sm:w-10'}`}>
                    {activo && (
                      <span
                        key={actual}
                        className={`absolute inset-y-0 left-0 bg-cream ${reducido ? 'w-full' : 'vm-progreso'}`}
                        style={{ animationDuration: `${DURACION_MS}ms`, animationPlayState: pausa ? 'paused' : 'running' }}
                        onAnimationEnd={siguiente}
                      />
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
