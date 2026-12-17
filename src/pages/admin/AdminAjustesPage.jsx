import { useEffect, useState } from 'react'
import { PlusIcon, TrashIcon, ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline'
import { getAjuste, setAjuste } from '../../lib/supabaseAdmin.js'
import { useToast } from '../../context/ToastContext.jsx'
import { useDocumentMeta } from '../../hooks/useDocumentMeta.js'
import { FREE_SHIPPING_THRESHOLD } from '../../utils/price.js'
import { calcularDespacho, duracionCorta, fechaBonita } from '../../utils/urgencia.js'
import { reglasValidas, nombrePrenda } from '../../lib/packs.js'
import { PageHeader, btnPrimary, btnSecondary, inputClass, labelClass } from '../../components/admin/AdminUI.jsx'

const MAX_ANUNCIOS = 6
const MAX_LARGO = 70

export default function AdminAjustesPage() {
  useDocumentMeta({ title: 'Ajustes | Panel admin' })
  const toast = useToast()
  const [anuncios, setAnuncios] = useState(null)
  const [original, setOriginal] = useState('[]')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    getAjuste('anuncios')
      .then((v) => {
        const lista = Array.isArray(v) ? v : []
        setAnuncios(lista)
        setOriginal(JSON.stringify(lista))
      })
      .catch((e) => toast.error('No se pudo cargar: ' + e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cambiar = (i, texto) => setAnuncios((prev) => prev.map((a, j) => (j === i ? texto.slice(0, MAX_LARGO) : a)))
  const mover = (i, d) =>
    setAnuncios((prev) => {
      const n = [...prev]
      ;[n[i], n[i + d]] = [n[i + d], n[i]]
      return n
    })

  const guardar = async () => {
    const limpios = anuncios.map((a) => a.trim()).filter(Boolean)
    if (!limpios.length) {
      toast.error('Deja al menos un anuncio.')
      return
    }
    setGuardando(true)
    try {
      await setAjuste('anuncios', limpios)
      setAnuncios(limpios)
      setOriginal(JSON.stringify(limpios))
      toast.success('Anuncios publicados. Se ven en la web al recargar la página.')
    } catch (err) {
      toast.error('No se pudo guardar: ' + err.message)
    } finally {
      setGuardando(false)
    }
  }

  if (anuncios === null) return <p className="text-ink-muted">Cargando…</p>
  const cambiado = JSON.stringify(anuncios) !== original

  return (
    <div className="max-w-3xl">
      <PageHeader title="Ajustes de la tienda" />

      <section className="rounded-xl bg-white p-6 shadow-soft ring-1 ring-ink/10">
        <h2 className="mb-1 font-serif text-lg font-light text-ink">Barra de anuncios</h2>
        <p className="mb-5 text-sm font-light text-ink-soft">
          Los mensajes que rotan en la franja oscura de arriba de la web, cada 4 segundos. Máximo {MAX_ANUNCIOS}, de {MAX_LARGO} caracteres.
        </p>

        <div className="mb-4 space-y-3">
          {anuncios.map((a, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-5 text-right text-xs text-ink-muted">{i + 1}</span>
              <input
                type="text"
                value={a}
                onChange={(e) => cambiar(i, e.target.value)}
                aria-label={`Anuncio ${i + 1}`}
                className={inputClass}
              />
              <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir" className="p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                <ArrowUpIcon className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => mover(i, 1)} disabled={i === anuncios.length - 1} aria-label="Bajar" className="p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                <ArrowDownIcon className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setAnuncios((p) => p.filter((_, j) => j !== i))} aria-label="Quitar" className="p-1 text-ink-muted hover:text-red-500">
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {anuncios.length < MAX_ANUNCIOS && (
          <button type="button" onClick={() => setAnuncios((p) => [...p, ''])} className={`mb-6 ${btnSecondary}`}>
            <PlusIcon className="h-4 w-4" />
            Agregar anuncio
          </button>
        )}

        <p className={labelClass}>Vista previa</p>
        <div className="mb-4 space-y-1 rounded-lg bg-ink px-4 py-3 text-center">
          {anuncios.filter((a) => a.trim()).map((a, i) => (
            <p key={i} className="text-[10px] font-light uppercase tracking-[0.2em] text-cream">{a}</p>
          ))}
        </div>
        <p className="mb-6 text-xs text-ink-muted">
          Ojo: el envío gratis real se calcula en el carrito con el monto fijo de S/ {FREE_SHIPPING_THRESHOLD}. Si lo mencionas en un anuncio, usa ese mismo monto.
        </p>

        <button type="button" onClick={guardar} disabled={!cambiado || guardando} className={btnPrimary}>
          {guardando ? 'Publicando…' : 'Publicar cambios'}
        </button>
      </section>

      <AjustesDespacho />
      <AjustesPacks />
    </div>
  )
}

// ------------------------------------------------------------
// Despacho: hora de corte real. Con esto la ficha de producto muestra
// "Pídelo en las próximas 3 h 20 min y sale hoy" y la fecha estimada de
// llegada. Apagado (o sin guardar) → la web no muestra esa línea.
// ------------------------------------------------------------
const DIAS = [
  { n: 1, l: 'Lun' }, { n: 2, l: 'Mar' }, { n: 3, l: 'Mié' }, { n: 4, l: 'Jue' },
  { n: 5, l: 'Vie' }, { n: 6, l: 'Sáb' }, { n: 0, l: 'Dom' },
]
const DESPACHO_INICIAL = { activo: false, hora_corte: '15:00', dias: [1, 2, 3, 4, 5, 6], lima_min: 2, lima_max: 4, feriados: [] }

function AjustesDespacho() {
  const toast = useToast()
  const [cfg, setCfg] = useState(null)
  const [original, setOriginal] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    getAjuste('despacho')
      .then((v) => {
        const c = { ...DESPACHO_INICIAL, ...(v || {}) }
        setCfg(c)
        setOriginal(JSON.stringify(c))
      })
      .catch((e) => toast.error('No se pudo cargar el despacho: ' + e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!cfg) return null
  const cambiado = JSON.stringify(cfg) !== original
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }))
  const toggleDia = (n) => set('dias', cfg.dias.includes(n) ? cfg.dias.filter((d) => d !== n) : [...cfg.dias, n].sort())
  const despacho = calcularDespacho({ ...cfg, activo: true })

  const guardar = async () => {
    if (!cfg.dias.length) return toast.error('Elige al menos un día de despacho.')
    if (Number(cfg.lima_max) < Number(cfg.lima_min)) return toast.error('El máximo de días no puede ser menor que el mínimo.')
    if ((cfg.feriados || []).some((f) => !/^\d{4}-\d{2}-\d{2}$/.test(f))) return toast.error('Escribe los feriados como AAAA-MM-DD, separados por coma.')
    setGuardando(true)
    try {
      const limpio = { ...cfg, lima_min: Number(cfg.lima_min), lima_max: Number(cfg.lima_max) }
      await setAjuste('despacho', limpio)
      setCfg(limpio)
      setOriginal(JSON.stringify(limpio))
      toast.success(limpio.activo ? 'Despacho publicado. Se ve en las fichas de producto.' : 'Guardado. La línea de despacho está apagada en la web.')
    } catch (err) {
      toast.error('No se pudo guardar: ' + err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="mt-8 rounded-xl bg-white p-6 shadow-soft ring-1 ring-ink/10">
      <h2 className="mb-1 font-serif text-lg font-light text-ink">Despacho y hora de corte</h2>
      <p className="mb-5 text-sm font-light text-ink-soft">
        Si la tienda despacha el mismo día los pedidos que llegan antes de cierta hora, la ficha de producto lo dice con una cuenta real
        («Pídelo en las próximas 3 h 20 min y sale hoy»). Actívalo solo si lo cumples siempre: es una promesa a la clienta.
      </p>

      <label className="mb-5 flex items-center gap-2.5 text-sm text-ink">
        <input type="checkbox" checked={cfg.activo} onChange={(e) => set('activo', e.target.checked)} className="h-4 w-4 accent-clay" />
        Mostrar en la web
      </label>

      <div className="mb-5 grid gap-5 sm:grid-cols-3">
        <div>
          <label className={labelClass} htmlFor="hora-corte">Hora de corte (Lima)</label>
          <input id="hora-corte" type="time" value={cfg.hora_corte} onChange={(e) => set('hora_corte', e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="lima-min">Llega a Lima en (mín.)</label>
          <input id="lima-min" type="number" min="0" max="10" value={cfg.lima_min} onChange={(e) => set('lima_min', e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="lima-max">… (máx.) días hábiles</label>
          <input id="lima-max" type="number" min="0" max="15" value={cfg.lima_max} onChange={(e) => set('lima_max', e.target.value)} className={inputClass} />
        </div>
      </div>

      <p className={labelClass}>Días que despachas</p>
      <div className="mb-6 flex flex-wrap gap-2">
        {DIAS.map((d) => (
          <button
            key={d.n}
            type="button"
            onClick={() => toggleDia(d.n)}
            aria-pressed={cfg.dias.includes(d.n)}
            className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-wide transition-colors ${
              cfg.dias.includes(d.n) ? 'border-ink bg-ink text-cream' : 'border-ink/20 text-ink-soft hover:border-ink'
            }`}
          >
            {d.l}
          </button>
        ))}
      </div>

      <div className="mb-6">
        <label className={labelClass} htmlFor="feriados">Feriados extra (no se despacha ni se entrega)</label>
        <input
          id="feriados"
          type="text"
          value={(cfg.feriados || []).join(', ')}
          onChange={(e) => set('feriados', e.target.value.split(/[,\s]+/).filter(Boolean))}
          placeholder="2027-03-25, 2027-03-26"
          className={inputClass}
        />
        <p className="mt-1.5 text-xs text-ink-muted">
          Los feriados nacionales fijos ya están incluidos. Agrega aquí Jueves y Viernes Santo de cada año o días que no trabajes, como AAAA-MM-DD.
        </p>
      </div>

      {despacho && (
        <>
          <p className={labelClass}>Así se vería ahora mismo</p>
          <div className="mb-6 rounded-lg bg-cream px-4 py-3 text-sm font-light text-ink-soft">
            <p className="text-ink">
              {despacho.saleHoy
                ? `Pídelo en las próximas ${duracionCorta(despacho.minutosRestantes)} y sale hoy`
                : `Pídelo hoy y sale ${despacho.esManana ? 'mañana' : `el ${fechaBonita(despacho.diaSalida)}`}`}
            </p>
            <p>Llega en Lima entre el {fechaBonita(despacho.llegaDesde)} y el {fechaBonita(despacho.llegaHasta)} · provincias por agencia</p>
          </div>
        </>
      )}

      <button type="button" onClick={guardar} disabled={!cambiado || guardando} className={btnPrimary}>
        {guardando ? 'Guardando…' : 'Guardar despacho'}
      </button>
    </section>
  )
}

// ------------------------------------------------------------
// Packs: "Lleva 2 pantalones y ahorra S/ 10". Lo que se guarda aquí es lo
// que se COBRA: api/culqi-cobrar.js lee esta misma configuración y aplica
// src/lib/packs.js en el servidor. Apagado por defecto.
// ------------------------------------------------------------
const CATEGORIAS_PACK = [
  { v: '', l: 'Cualquier prenda' },
  { v: 'pantalones', l: 'Pantalones' },
  { v: 'vestidos', l: 'Vestidos' },
  { v: 'blusas', l: 'Blusas' },
  { v: 'conjuntos', l: 'Conjuntos' },
  { v: 'abrigos', l: 'Abrigos' },
]
const PACKS_INICIAL = { activo: false, reglas: [{ categoria: 'pantalones', cantidad: 2, monto: 10 }] }
const MAX_REGLAS = 4

function AjustesPacks() {
  const toast = useToast()
  const [cfg, setCfg] = useState(null)
  const [original, setOriginal] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    getAjuste('packs')
      .then((v) => {
        const c = { ...PACKS_INICIAL, ...(v || {}) }
        setCfg(c)
        setOriginal(JSON.stringify(c))
      })
      .catch((e) => toast.error('No se pudieron cargar los packs: ' + e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!cfg) return null
  const cambiado = JSON.stringify(cfg) !== original
  const setRegla = (i, k, v) => setCfg((c) => ({ ...c, reglas: c.reglas.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }))
  const quitar = (i) => setCfg((c) => ({ ...c, reglas: c.reglas.filter((_, j) => j !== i) }))
  const agregar = () => setCfg((c) => ({ ...c, reglas: [...c.reglas, { categoria: '', cantidad: 2, monto: 10 }] }))

  const guardar = async () => {
    const limpias = cfg.reglas.map((r) => ({ categoria: r.categoria, cantidad: Math.floor(Number(r.cantidad)), monto: Number(r.monto) }))
    if (limpias.some((r) => !(r.cantidad >= 2 && r.cantidad <= 10))) return toast.error('La cantidad de cada pack va de 2 a 10 prendas.')
    if (limpias.some((r) => !(r.monto > 0 && r.monto <= 200))) return toast.error('El ahorro de cada pack debe ser mayor a S/ 0 (máximo S/ 200).')
    if (cfg.activo && !limpias.length) return toast.error('Agrega al menos un pack o apágalos.')
    setGuardando(true)
    try {
      const limpio = { activo: cfg.activo, reglas: limpias }
      await setAjuste('packs', limpio)
      setCfg(limpio)
      setOriginal(JSON.stringify(limpio))
      toast.success(limpio.activo ? 'Packs publicados. Ya se aplican en el carrito y en el cobro.' : 'Guardado. Los packs están apagados.')
    } catch (err) {
      toast.error('No se pudo guardar: ' + err.message)
    } finally {
      setGuardando(false)
    }
  }

  const vista = reglasValidas({ ...cfg, activo: true })

  return (
    <section className="mt-8 rounded-xl bg-white p-6 shadow-soft ring-1 ring-ink/10">
      <h2 className="mb-1 font-serif text-lg font-light text-ink">Packs (lleva más y ahorra)</h2>
      <p className="mb-5 text-sm font-light text-ink-soft">
        Ahorro fijo en soles por cada grupo completo de prendas. Por ejemplo, «2 pantalones, S/ 10»: con 2 pantalones ahorra S/ 10 y con 4
        ahorra S/ 20. Si hay varios packs no se suman: se aplica el que más ahorra. El cupón se calcula después del pack. Esto se cobra de
        verdad en el pago con tarjeta.
      </p>

      <label className="mb-5 flex items-center gap-2.5 text-sm text-ink">
        <input type="checkbox" checked={cfg.activo} onChange={(e) => setCfg((c) => ({ ...c, activo: e.target.checked }))} className="h-4 w-4 accent-clay" />
        Packs activos en la web
      </label>

      <div className="mb-4 space-y-3">
        {cfg.reglas.map((r, i) => (
          <div key={i} className="grid grid-cols-[1fr_5rem_6rem_auto] items-end gap-3">
            <div>
              <label className={labelClass} htmlFor={`pack-cat-${i}`}>Prendas</label>
              <select id={`pack-cat-${i}`} value={r.categoria} onChange={(e) => setRegla(i, 'categoria', e.target.value)} className={inputClass}>
                {CATEGORIAS_PACK.map((c) => (
                  <option key={c.v} value={c.v}>{c.l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor={`pack-n-${i}`}>Cantidad</label>
              <input id={`pack-n-${i}`} type="number" min="2" max="10" value={r.cantidad} onChange={(e) => setRegla(i, 'cantidad', e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor={`pack-m-${i}`}>Ahorro S/</label>
              <input id={`pack-m-${i}`} type="number" min="1" step="0.5" value={r.monto} onChange={(e) => setRegla(i, 'monto', e.target.value)} className={inputClass} />
            </div>
            <button type="button" onClick={() => quitar(i)} aria-label="Quitar pack" className="mb-1 rounded-md p-2 text-ink-muted hover:text-clay">
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      {cfg.reglas.length < MAX_REGLAS && (
        <button type="button" onClick={agregar} className={`${btnSecondary} mb-6`}>
          <PlusIcon className="h-4 w-4" /> Agregar pack
        </button>
      )}

      {vista.length > 0 && (
        <>
          <p className={labelClass}>Así se lee en la ficha de producto</p>
          <div className="mb-6 space-y-1 rounded-lg bg-cream px-4 py-3 text-sm font-light text-clay">
            {vista.map((r, i) => (
              <p key={i}>
                Lleva {r.cantidad} {nombrePrenda(r.categoria, r.cantidad)} y ahorra S/ {r.monto}
              </p>
            ))}
          </div>
        </>
      )}

      <button type="button" onClick={guardar} disabled={!cambiado || guardando} className={btnPrimary}>
        {guardando ? 'Guardando…' : 'Guardar packs'}
      </button>
    </section>
  )
}
