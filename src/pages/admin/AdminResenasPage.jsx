// ============================================================
// /admin/resenas — moderar reseñas verificadas
// ------------------------------------------------------------
// Toda reseña llega "pendiente". Publicar = aprobar. Rechazar la oculta.
// Se puede responder en nombre de la tienda (se ve debajo de la reseña).
// Regla de honestidad: no se edita el texto de la clienta ni se borran
// reseñas negativas reales por ser negativas; se rechaza solo lo que no
// cumple (insultos, datos personales, spam, otra prenda).
// ============================================================
import { useEffect, useMemo, useState } from 'react'
import { useToast } from '../../context/ToastContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useDocumentMeta } from '../../hooks/useDocumentMeta.js'
import Estrellas from '../../components/resenas/Estrellas.jsx'
import { PageHeader, Chip, btnPrimary, btnSecondary, inputClass } from '../../components/admin/AdminUI.jsx'
import { fechaCorta } from '../../utils/adminUtils.js'
import { adminListarResenas, adminActualizarResena, adminBorrarResena, urlFoto, AJUSTE_LABEL } from '../../lib/resenas.js'

const FILTROS = [
  { v: 'pendiente', l: 'Por revisar' },
  { v: 'aprobada', l: 'Publicadas' },
  { v: 'rechazada', l: 'Rechazadas' },
  { v: '', l: 'Todas' },
]
const TONO = { pendiente: 'clay', aprobada: 'ok', rechazada: 'neutral' }
const ETIQUETA = { pendiente: 'Por revisar', aprobada: 'Publicada', rechazada: 'Rechazada' }

export default function AdminResenasPage() {
  useDocumentMeta({ title: 'Reseñas | Panel admin' })
  const toast = useToast()
  const { profile } = useAuth()
  const [lista, setLista] = useState(null)
  const [filtro, setFiltro] = useState('pendiente')

  const cargar = () =>
    adminListarResenas()
      .then(setLista)
      .catch((e) => {
        setLista([])
        toast.error('No se pudieron cargar las reseñas: ' + e.message)
      })

  useEffect(() => {
    cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const visibles = useMemo(() => (lista || []).filter((r) => !filtro || r.estado === filtro), [lista, filtro])
  const pendientes = (lista || []).filter((r) => r.estado === 'pendiente').length

  const cambiar = async (r, cambios, msg) => {
    try {
      await adminActualizarResena(r.id, cambios)
      setLista((l) => l.map((x) => (x.id === r.id ? { ...x, ...cambios } : x)))
      toast.success(msg)
    } catch (e) {
      toast.error('No se pudo guardar: ' + e.message)
    }
  }

  const borrar = async (r) => {
    if (!window.confirm('¿Borrar esta reseña y sus fotos para siempre? No se puede deshacer.')) return
    try {
      await adminBorrarResena(r)
      setLista((l) => l.filter((x) => x.id !== r.id))
      toast.success('Reseña borrada.')
    } catch (e) {
      toast.error('No se pudo borrar: ' + e.message)
    }
  }

  return (
    <div>
      <PageHeader
        title="Reseñas"
        subtitle="Solo pueden opinar clientas con un pedido despachado (enlace privado por pedido). Publica las reales aunque no sean de 5 estrellas: dan confianza."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.v}
            type="button"
            onClick={() => setFiltro(f.v)}
            aria-pressed={filtro === f.v}
            className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-wide transition-colors ${
              filtro === f.v ? 'border-ink bg-ink text-cream' : 'border-ink/20 text-ink-soft hover:border-ink'
            }`}
          >
            {f.l}
            {f.v === 'pendiente' && pendientes > 0 && ` (${pendientes})`}
          </button>
        ))}
      </div>

      {lista === null && <p className="text-sm text-ink-muted">Cargando…</p>}
      {lista && visibles.length === 0 && (
        <div className="rounded-xl bg-white p-8 text-center text-sm font-light text-ink-soft shadow-soft ring-1 ring-ink/10">
          {filtro === 'pendiente' ? 'No hay reseñas por revisar.' : 'No hay reseñas aquí todavía.'}
          <p className="mt-2 text-xs text-ink-muted">
            Para pedir una reseña: Ventas → abre un pedido despachado → «Pedir reseña por WhatsApp».
          </p>
        </div>
      )}

      <ul className="space-y-4">
        {visibles.map((r) => (
          <TarjetaResena key={r.id} r={r} esAdmin={profile?.rol === 'admin'} onCambiar={cambiar} onBorrar={borrar} />
        ))}
      </ul>
    </div>
  )
}

function TarjetaResena({ r, esAdmin, onCambiar, onBorrar }) {
  const [respuesta, setRespuesta] = useState(r.respuesta || '')
  const [abierta, setAbierta] = useState(false)

  return (
    <li className="rounded-xl bg-white p-5 shadow-soft ring-1 ring-ink/10">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Chip tone={TONO[r.estado]}>{ETIQUETA[r.estado]}</Chip>
        <span className="font-serif text-base font-light text-ink">{r.producto_nombre}</span>
        <span className="text-xs text-ink-muted">
          {r.venta_codigo} · {fechaCorta(r.created_at)}
        </span>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <Estrellas valor={r.calificacion} tamano="h-4 w-4" />
        <span className="text-sm text-ink">{r.nombre_publico}</span>
        {r.ajuste && <span className="text-xs text-ink-soft">{AJUSTE_LABEL[r.ajuste]}{r.talla ? ` (talla ${r.talla})` : ''}</span>}
      </div>
      {r.titulo && <p className="mb-1 text-sm font-medium text-ink">{r.titulo}</p>}
      <p className="whitespace-pre-line text-sm font-light leading-relaxed text-ink-soft">{r.texto}</p>
      {r.fotos?.length > 0 && (
        <div className="mt-3 flex gap-2">
          {r.fotos.map((f) => (
            <a key={f} href={urlFoto(f)} target="_blank" rel="noreferrer" className="block h-24 w-20 overflow-hidden rounded-md bg-cream-dark">
              <img src={urlFoto(f)} alt="Foto de la clienta" className="h-full w-full object-cover" loading="lazy" />
            </a>
          ))}
        </div>
      )}

      {abierta ? (
        <div className="mt-4">
          <textarea
            rows={3}
            maxLength={600}
            value={respuesta}
            onChange={(e) => setRespuesta(e.target.value)}
            placeholder="Respuesta de Victoria Modas (se publica debajo de la reseña)"
            className={inputClass}
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className={btnPrimary}
              onClick={() => onCambiar(r, { respuesta: respuesta.trim() || null }, 'Respuesta guardada.').then(() => setAbierta(false))}
            >
              Guardar respuesta
            </button>
            <button type="button" className={btnSecondary} onClick={() => setAbierta(false)}>Cancelar</button>
          </div>
        </div>
      ) : (
        r.respuesta && (
          <p className="mt-3 border-l-2 border-clay/40 pl-3 text-xs font-light text-ink-soft">
            <span className="text-clay">Respuesta de la tienda: </span>
            {r.respuesta}
          </p>
        )
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/5 pt-4">
        {r.estado !== 'aprobada' && (
          <button type="button" className={btnPrimary} onClick={() => onCambiar(r, { estado: 'aprobada' }, 'Reseña publicada.')}>
            Publicar
          </button>
        )}
        {r.estado !== 'rechazada' && (
          <button type="button" className={btnSecondary} onClick={() => onCambiar(r, { estado: 'rechazada' }, 'Reseña oculta.')}>
            {r.estado === 'aprobada' ? 'Ocultar' : 'Rechazar'}
          </button>
        )}
        {!abierta && (
          <button type="button" className={btnSecondary} onClick={() => setAbierta(true)}>
            {r.respuesta ? 'Editar respuesta' : 'Responder'}
          </button>
        )}
        {esAdmin && (
          <button type="button" onClick={() => onBorrar(r)} className="ml-auto text-xs uppercase tracking-wide text-ink-muted hover:text-clay-dark">
            Borrar
          </button>
        )}
      </div>
    </li>
  )
}
