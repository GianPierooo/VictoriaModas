// ============================================================
// /resena/:token — la clienta reseña las prendas de SU pedido
// ------------------------------------------------------------
// El enlace es privado (token por venta) y solo funciona con pedidos
// despachados o entregados. Una reseña por prenda; entra "pendiente" y se
// publica cuando la tienda la aprueba. noindex: no debe aparecer en Google.
// ============================================================
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CameraIcon, XMarkIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import Layout from '../components/Layout.jsx'
import ResponsiveImage from '../components/ResponsiveImage.jsx'
import Estrellas from '../components/resenas/Estrellas.jsx'
import { useDocumentMeta } from '../hooks/useDocumentMeta.js'
import { cargarPedidoResena, crearResena, subirFotoResena, AJUSTE_LABEL } from '../lib/resenas.js'

const MOTIVOS = {
  no_existe: 'Este enlace no es válido. Revisa que lo hayas copiado completo o escríbenos por WhatsApp.',
  aun_no: 'Podrás dejar tu reseña cuando tu pedido ya esté en camino. ¡Gracias por la paciencia!',
  vencido: 'Este enlace ya venció. Si quieres contarnos qué tal te fue, escríbenos por WhatsApp.',
  sin_conexion: 'No pudimos conectarnos. Intenta de nuevo en unos minutos.',
}

export default function ResenaPage() {
  const { token } = useParams()
  const [pedido, setPedido] = useState(null)
  useDocumentMeta({ title: 'Tu reseña | Victoria Modas' })

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex,nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    cargarPedidoResena(token).then(setPedido)
  }, [token])

  const marcarHecha = (productoId) =>
    setPedido((p) => ({ ...p, productos: p.productos.map((x) => (x.producto_id === productoId ? { ...x, ya_resenado: true } : x)) }))

  return (
    <Layout sinBienvenida>
      <div className="bg-white">
        <div className="mx-auto max-w-2xl px-6 py-12 lg:py-16">
          <p className="mb-3 text-[11px] uppercase tracking-luxe text-clay">Compra verificada</p>
          <h1 className="mb-4 font-serif text-4xl font-light leading-[1.05] text-ink md:text-5xl">
            {pedido?.ok && pedido.nombre ? `${pedido.nombre}, ¿qué tal te quedó?` : '¿Qué tal te quedó?'}
          </h1>

          {pedido === null && <p className="text-sm font-light text-ink-muted">Cargando tu pedido…</p>}

          {pedido && !pedido.ok && (
            <div className="mt-6 rounded-xl bg-cream p-6 text-sm font-light leading-relaxed text-ink-soft">
              {MOTIVOS[pedido.motivo] || MOTIVOS.no_existe}
              <div className="mt-5">
                <Link to="/" className="text-xs uppercase tracking-[0.15em] text-clay hover:underline">Volver a la tienda</Link>
              </div>
            </div>
          )}

          {pedido?.ok && (
            <>
              <p className="mb-10 max-w-lg font-light leading-relaxed text-ink-soft">
                Tu opinión ayuda a otras clientas a elegir su talla y su prenda. Pedido {pedido.codigo}. Solo toma un minuto.
              </p>
              <ul className="space-y-6">
                {pedido.productos.map((p) => (
                  <li key={p.producto_id} className="rounded-xl border border-ink/10 p-5 md:p-6">
                    <div className="flex gap-4">
                      <div className="aspect-[3/4] w-16 flex-shrink-0 overflow-hidden rounded-md bg-cream-dark">
                        {p.imagen && (
                          <ResponsiveImage src={p.imagen} alt={p.nombre} className="h-full w-full object-cover object-top" width={64} height={85} />
                        )}
                      </div>
                      <div>
                        <p className="font-serif text-lg font-light text-ink">{p.nombre}</p>
                        <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                          {[p.color, p.talla].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>
                    {p.ya_resenado ? (
                      <p className="mt-4 flex items-center gap-2 text-sm font-light text-clay">
                        <CheckCircleIcon className="h-5 w-5" /> ¡Gracias! Recibimos tu reseña de esta prenda.
                      </p>
                    ) : (
                      <FormularioResena token={token} producto={p} nombreInicial={pedido.nombre || ''} onEnviada={() => marcarHecha(p.producto_id)} />
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </Layout>
  )
}

const MAX_FOTOS = 3

function FormularioResena({ token, producto, nombreInicial, onEnviada }) {
  const [calificacion, setCalificacion] = useState(0)
  const [ajuste, setAjuste] = useState('')
  const [titulo, setTitulo] = useState('')
  const [texto, setTexto] = useState('')
  const [nombre, setNombre] = useState(nombreInicial)
  const [fotos, setFotos] = useState([]) // { file, url }
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  // Vistas previas locales: se liberan al salir de la página.
  const urlsCreadas = useRef([])
  useEffect(() => () => urlsCreadas.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const agregarFotos = (e) => {
    const nuevas = [...e.target.files].filter((f) => f.type.startsWith('image/')).slice(0, MAX_FOTOS - fotos.length)
    const conUrl = nuevas.map((file) => ({ file, url: URL.createObjectURL(file) }))
    urlsCreadas.current.push(...conUrl.map((f) => f.url))
    setFotos((prev) => [...prev, ...conUrl])
    e.target.value = ''
  }

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    if (!calificacion) return setError('Elige de 1 a 5 estrellas.')
    if (texto.trim().length < 10) return setError('Cuéntanos un poco más (al menos 10 letras).')
    if (nombre.trim().length < 2) return setError('Escribe cómo quieres que aparezca tu nombre.')
    setEnviando(true)
    try {
      const paths = []
      for (const f of fotos) paths.push(await subirFotoResena(token, f.file))
      await crearResena(token, {
        productoId: producto.producto_id,
        calificacion,
        texto: texto.trim(),
        titulo: titulo.trim(),
        ajuste,
        talla: producto.talla || '',
        nombre: nombre.trim(),
        fotos: paths,
      })
      onEnviada()
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  const label = 'mb-2 block text-[11px] uppercase tracking-[0.14em] text-ink-soft'
  const input = 'w-full rounded-lg border border-ink/15 bg-white px-4 py-3 text-sm font-light text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none'

  return (
    <form onSubmit={enviar} className="mt-5 space-y-5 border-t border-ink/10 pt-5">
      <div>
        <p className={label}>Tu calificación</p>
        <Estrellas valor={calificacion} onElegir={setCalificacion} tamano="h-7 w-7" etiqueta={`Calificación de ${producto.nombre}`} />
      </div>

      <div>
        <p className={label}>¿Cómo te quedó la talla{producto.talla ? ` ${producto.talla}` : ''}?</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(AJUSTE_LABEL).map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => setAjuste(ajuste === v ? '' : v)}
              aria-pressed={ajuste === v}
              className={`rounded-full border px-4 py-2 text-xs transition-colors ${
                ajuste === v ? 'border-ink bg-ink text-cream' : 'border-ink/20 text-ink-soft hover:border-ink'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={label} htmlFor={`titulo-${producto.producto_id}`}>Título (opcional)</label>
        <input id={`titulo-${producto.producto_id}`} maxLength={80} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Me encantó la tela" className={input} />
      </div>

      <div>
        <label className={label} htmlFor={`texto-${producto.producto_id}`}>Tu reseña</label>
        <textarea
          id={`texto-${producto.producto_id}`}
          rows={4}
          maxLength={1000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="¿Cómo es la tela, el color, el calce? ¿Para qué ocasión la usaste?"
          className={input}
        />
      </div>

      <div>
        <p className={label}>Fotos con la prenda (opcional, hasta {MAX_FOTOS})</p>
        <div className="flex flex-wrap gap-3">
          {fotos.map((f, i) => (
            <div key={f.url} className="relative h-20 w-16 overflow-hidden rounded-md bg-cream-dark">
              <img src={f.url} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setFotos((prev) => prev.filter((x) => x !== f))}
                aria-label={`Quitar foto ${i + 1}`}
                className="absolute right-0.5 top-0.5 rounded-full bg-ink/70 p-0.5 text-cream"
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {fotos.length < MAX_FOTOS && (
            <label className="flex h-20 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-ink/25 text-ink-muted transition-colors hover:border-clay hover:text-clay">
              <CameraIcon className="h-5 w-5" />
              <span className="text-[10px]">Agregar</span>
              <input type="file" accept="image/*" multiple onChange={agregarFotos} className="sr-only" />
            </label>
          )}
        </div>
      </div>

      <div>
        <label className={label} htmlFor={`nombre-${producto.producto_id}`}>Tu nombre como aparecerá</label>
        <input id={`nombre-${producto.producto_id}`} maxLength={40} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: María G." className={input} />
        <p className="mt-1.5 text-xs font-light text-ink-muted">
          Te recomendamos nombre e inicial. Publicamos tu reseña tal cual, con la etiqueta «Compra verificada», después de revisarla.
        </p>
      </div>

      {error && <p className="text-sm text-clay-dark">{error}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-full bg-ink py-4 text-xs uppercase tracking-[0.2em] text-cream transition-colors duration-500 hover:bg-clay disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {enviando ? 'Enviando…' : 'Enviar reseña'}
      </button>
    </form>
  )
}
