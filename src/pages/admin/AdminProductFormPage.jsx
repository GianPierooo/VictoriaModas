import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ChevronLeftIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline'
import {
  listCategorias,
  listTallas,
  listColores,
  getProductoAdmin,
  upsertProducto,
  replaceVariantes,
  uploadProductoImagen,
  deleteProductoImagen,
  getMedidasProducto,
  replaceMedidasTallas,
} from '../../lib/supabaseAdmin.js'
import { useToast } from '../../context/ToastContext.jsx'
import { useDocumentMeta } from '../../hooks/useDocumentMeta.js'
import { esEtiquetaDeDescuento, fechaLima } from '../../utils/urgencia.js'

const labelClass = 'mb-2 block text-[10px] uppercase tracking-luxe text-ink-muted'
const inputClass =
  'w-full rounded-lg border border-ink/15 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-clay focus:outline-none'

const MEDIDA_CAMPOS = [
  'cintura_min_cm', 'cintura_max_cm', 'cadera_min_cm', 'cadera_max_cm',
  'peso_min_kg', 'peso_max_kg', 'altura_min_cm', 'altura_max_cm',
]

function medidaVacia(talla) {
  const fila = { talla_id: talla.id, talla_nombre: talla.nombre }
  for (const campo of MEDIDA_CAMPOS) fila[campo] = ''
  return fila
}

// Combina las tallas del catálogo (siempre todas, para poder cargar la que
// falte) con las filas ya guardadas en tallas_medidas para este producto.
function combinarMedidas(tallasCatalogo, filasGuardadas) {
  const porTalla = new Map(filasGuardadas.map((f) => [f.talla_id, f]))
  return tallasCatalogo.map((t) => {
    const guardada = porTalla.get(t.id)
    if (!guardada) return medidaVacia(t)
    const fila = { talla_id: t.id, talla_nombre: t.nombre }
    for (const campo of MEDIDA_CAMPOS) fila[campo] = guardada[campo] ?? ''
    return fila
  })
}

function emptyVariante() {
  return {
    _key: crypto.randomUUID(),
    talla_id: '',
    color_id: '',
    stock: 0,
    precio_menor_pen: '',
    precio_mayor_pen: '',
    precio_anterior_pen: '',
    oferta_hasta: '',
    canal: 'menor',
    activo: true,
  }
}

export default function AdminProductFormPage() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const toast = useToast()
  useDocumentMeta({ title: `${isNew ? 'Nuevo producto' : 'Editar producto'} | Panel admin` })

  const [categorias, setCategorias] = useState([])
  const [tallas, setTallas] = useState([])
  const [colores, setColores] = useState([])

  const [productoId, setProductoId] = useState(id || '')
  const [form, setForm] = useState({ nombre: '', sku: '', categoria_id: '', tela: '', descripcion: '', badge: '', activo: true })
  const [variantes, setVariantes] = useState([])
  const [imagenes, setImagenes] = useState([])
  const [medidas, setMedidas] = useState([])
  const [colorImagenNueva, setColorImagenNueva] = useState('')
  const [medidasGuardadas, setMedidasGuardadas] = useState([])
  const [loading, setLoading] = useState(!isNew)
  const [guardando, setGuardando] = useState(false)
  const [guardandoMedidas, setGuardandoMedidas] = useState(false)

  useEffect(() => {
    listCategorias().then(setCategorias).catch(() => {})
    listTallas().then(setTallas).catch(() => {})
    listColores().then(setColores).catch(() => {})
  }, [])

  useEffect(() => {
    if (isNew) return
    getProductoAdmin(id)
      .then((data) => {
        if (!data) {
          toast.error('Ese producto no existe.')
          navigate('/admin/productos')
          return
        }
        setForm({
          nombre: data.nombre || '',
          sku: data.sku || '',
          categoria_id: data.categoria_id || '',
          tela: data.tela || '',
          descripcion: data.descripcion || '',
          badge: data.badge || '',
          activo: data.activo,
        })
        setVariantes(
          (data.producto_variantes || []).map((v) => ({
            _key: v.id,
            id: v.id,
            talla_id: v.talla_id,
            color_id: v.color_id,
            stock: v.stock,
            precio_menor_pen: v.precio_menor_pen ?? '',
            precio_mayor_pen: v.precio_mayor_pen ?? '',
            precio_anterior_pen: v.precio_anterior_pen ?? '',
            oferta_hasta: fechaLima(v.oferta_hasta),
            canal: v.canal,
            activo: v.activo,
          }))
        )
        setImagenes(data.producto_imagenes || [])
      })
      .catch((err) => toast.error('No se pudo cargar el producto: ' + err.message))
      .finally(() => setLoading(false))
    getMedidasProducto(id).then(setMedidasGuardadas).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Combina el catálogo de tallas (siempre completo) con lo ya guardado —
  // recién cuando ambos llegaron (pueden resolver en cualquier orden).
  useEffect(() => {
    if (tallas.length === 0) return
    setMedidas(combinarMedidas(tallas, medidasGuardadas))
  }, [tallas, medidasGuardadas])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const guardarDatosBasicos = async (e) => {
    e.preventDefault()
    if (isNew && !productoId.trim()) {
      toast.error('Escribe un identificador para el producto (ej. "vestido-nuevo-modelo").')
      return
    }
    if (!form.nombre.trim()) {
      toast.error('El nombre es obligatorio.')
      return
    }
    if (esEtiquetaDeDescuento(form.badge)) {
      toast.error('La etiqueta no puede llevar números ni "oferta". Para una rebaja real, carga el "P. antes" en las variantes: la web calcula el % sola.')
      return
    }
    setGuardando(true)
    try {
      // '' → null: la columna sku es UNIQUE, y en Postgres un '' sí cuenta
      // como valor igual a otro '' (a diferencia de NULL, que nunca choca
      // consigo mismo) — dejarlo así rompería el segundo producto sin código.
      await upsertProducto({ id: productoId.trim(), ...form, sku: form.sku.trim() || null })
      toast.success('Datos guardados.')
      if (isNew) navigate(`/admin/productos/${productoId.trim()}`, { replace: true })
    } catch (err) {
      toast.error(
        'No se pudo guardar: ' +
          (err.message.includes('duplicate') && err.message.includes('sku')
            ? 'ya existe otro producto con ese código.'
            : err.message)
      )
    } finally {
      setGuardando(false)
    }
  }

  const guardarVariantes = async () => {
    const incompletas = variantes.some((v) => !v.talla_id || !v.color_id)
    if (incompletas) {
      toast.error('Cada variante necesita talla y color.')
      return
    }
    // "P. antes" solo tiene sentido si es MAYOR al precio actual (si no, no
    // es una rebaja real) — la web lo ignoraría igual (ver api/stock.js),
    // pero mejor avisar acá que dejar cargado un número que no hace nada.
    const ofertaInvalida = variantes.some((v) => {
      if (v.precio_anterior_pen === '') return false
      const antes = Number(v.precio_anterior_pen)
      const ahora = Number(v.precio_menor_pen)
      return !(antes > ahora)
    })
    if (ofertaInvalida) {
      toast.error('"P. antes" debe ser mayor al precio menor actual para que cuente como oferta real.')
      return
    }
    setGuardando(true)
    try {
      await replaceVariantes(productoId, variantes)
      toast.success('Variantes guardadas.')
      const data = await getProductoAdmin(productoId)
      setVariantes(
        (data.producto_variantes || []).map((v) => ({
          _key: v.id, id: v.id, talla_id: v.talla_id, color_id: v.color_id, stock: v.stock,
          precio_menor_pen: v.precio_menor_pen ?? '', precio_mayor_pen: v.precio_mayor_pen ?? '',
          precio_anterior_pen: v.precio_anterior_pen ?? '', oferta_hasta: fechaLima(v.oferta_hasta),
          canal: v.canal, activo: v.activo,
        }))
      )
    } catch (err) {
      toast.error('No se pudo guardar: ' + (err.message.includes('duplicate') ? 'ya existe una variante con esa talla y color.' : err.message))
    } finally {
      setGuardando(false)
    }
  }

  const actualizarMedida = (tallaId, campo, valor) => {
    setMedidas((prev) => prev.map((m) => (m.talla_id === tallaId ? { ...m, [campo]: valor } : m)))
  }

  const guardarMedidas = async () => {
    setGuardandoMedidas(true)
    try {
      await replaceMedidasTallas(productoId, medidas)
      toast.success('Guía de tallas guardada.')
      const data = await getMedidasProducto(productoId)
      setMedidasGuardadas(data)
    } catch (err) {
      toast.error('No se pudo guardar la guía de tallas: ' + err.message)
    } finally {
      setGuardandoMedidas(false)
    }
  }

  const actualizarVariante = (key, campo, valor) => {
    setVariantes((prev) => prev.map((v) => (v._key === key ? { ...v, [campo]: valor } : v)))
  }

  const quitarVariante = (key) => {
    setVariantes((prev) => prev.filter((v) => v._key !== key))
  }

  // Acepta varias fotos a la vez (todas del color elegido), en el orden en
  // que se seleccionaron.
  const subirImagen = async (e) => {
    const files = [...(e.target.files || [])]
    if (!files.length) return
    if (!colorImagenNueva) {
      toast.error('Elige a qué color pertenece la foto antes de subirla.')
      e.target.value = ''
      return
    }
    const color = colores.find((c) => c.id === colorImagenNueva)
    try {
      for (const [i, file] of files.entries()) {
        const nueva = await uploadProductoImagen(productoId, colorImagenNueva, file, imagenes.length + i)
        setImagenes((prev) => [...prev, { ...nueva, colores: { nombre: color?.nombre } }])
      }
      toast.success(files.length > 1 ? `${files.length} fotos subidas.` : 'Foto subida.')
    } catch (err) {
      toast.error('No se pudo subir la foto: ' + err.message)
    } finally {
      e.target.value = ''
    }
  }

  const borrarImagen = async (imagen) => {
    if (!window.confirm('¿Quitar esta foto del producto?')) return
    try {
      await deleteProductoImagen(imagen)
      setImagenes((prev) => prev.filter((i) => i.id !== imagen.id))
    } catch (err) {
      toast.error('No se pudo quitar: ' + err.message)
    }
  }

  if (loading) return <p className="text-ink-muted">Cargando…</p>

  return (
    <div className="max-w-4xl">
      <Link to="/admin/productos" className="mb-6 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-ink-muted transition-colors hover:text-clay">
        <ChevronLeftIcon className="h-4 w-4" />
        Volver a productos
      </Link>
      <h1 className="mb-8 font-serif text-3xl font-light text-ink">
        {isNew ? 'Nuevo producto' : `Editar: ${form.nombre}`}
      </h1>

      {/* ---- Datos básicos ---- */}
      <form onSubmit={guardarDatosBasicos} className="mb-10 space-y-6 rounded-xl bg-white p-6 shadow-soft ring-1 ring-ink/10">
        <h2 className="font-serif text-lg font-light text-ink">Datos básicos</h2>

        <div>
          <label className={labelClass}>Identificador (id) *</label>
          <input
            type="text"
            value={productoId}
            onChange={(e) => setProductoId(e.target.value)}
            disabled={!isNew}
            placeholder="vestido-nuevo-modelo"
            className={`${inputClass} disabled:bg-cream disabled:text-ink-muted`}
          />
          {isNew && <p className="mt-1.5 text-xs text-ink-muted">Minúsculas y guiones, no se puede cambiar después.</p>}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Nombre *</label>
            <input type="text" name="nombre" value={form.nombre} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Código (SKU)</label>
            <input
              type="text"
              name="sku"
              value={form.sku}
              onChange={handleChange}
              placeholder="Ej. PTV-01"
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-ink-muted">Opcional — para identificarlo rápido (ej. en el catálogo de Meta).</p>
          </div>
          <div>
            <label className={labelClass}>Categoría</label>
            <select name="categoria_id" value={form.categoria_id} onChange={handleChange} className={inputClass}>
              <option value="">Sin categoría</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Tela</label>
            <input type="text" name="tela" value={form.tela} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Etiqueta (badge)</label>
            <input type="text" name="badge" value={form.badge} onChange={handleChange} placeholder="Nuevo, Edición limitada…" className={inputClass} />
          </div>
        </div>

        <div>
          <label className={labelClass}>Descripción</label>
          <textarea name="descripcion" value={form.descripcion} onChange={handleChange} rows={3} className={`${inputClass} resize-none`} />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" name="activo" checked={form.activo} onChange={handleChange} className="h-4 w-4 rounded border-ink/30 text-clay focus:ring-clay" />
          Producto activo (visible en el panel)
        </label>

        <button type="submit" disabled={guardando} className="rounded-full bg-ink px-8 py-3 text-xs uppercase tracking-[0.15em] text-cream transition-colors hover:bg-clay disabled:opacity-60">
          {isNew ? 'Crear producto' : 'Guardar datos'}
        </button>
      </form>

      {!isNew && (
        <>
          {/* ---- Imágenes ---- */}
          <div className="mb-10 rounded-xl bg-white p-6 shadow-soft ring-1 ring-ink/10">
            <h2 className="mb-5 font-serif text-lg font-light text-ink">Imágenes por color</h2>
            <div className="mb-6 flex flex-wrap items-end gap-3">
              <div>
                <label className={labelClass}>Color de la foto</label>
                <select value={colorImagenNueva} onChange={(e) => setColorImagenNueva(e.target.value)} className={inputClass}>
                  <option value="">Elige un color…</option>
                  {colores.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-xs uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink">
                <PlusIcon className="h-4 w-4" />
                Subir fotos
                <input type="file" accept="image/*" multiple onChange={subirImagen} className="hidden" />
              </label>
            </div>

            {imagenes.length === 0 ? (
              <p className="text-sm text-ink-muted">Aún no hay fotos.</p>
            ) : (
              <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {imagenes.map((img) => (
                  <div key={img.id} className="group relative aspect-[3/4] overflow-hidden rounded-lg bg-cream-dark ring-1 ring-ink/10">
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                    <span className="absolute bottom-0 left-0 right-0 bg-ink/60 px-1.5 py-1 text-center text-[10px] text-cream">
                      {img.colores?.nombre || 'General'}
                    </span>
                    <button
                      type="button"
                      onClick={() => borrarImagen(img)}
                      className="absolute right-1 top-1 rounded-full bg-ink/70 p-1 text-cream opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label="Quitar foto"
                    >
                      <XMarkIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ---- Variantes ---- */}
          <div className="mb-10 rounded-xl bg-white p-6 shadow-soft ring-1 ring-ink/10">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-serif text-lg font-light text-ink">Variantes (talla × color × stock)</h2>
              <button
                type="button"
                onClick={() => setVariantes((prev) => [...prev, emptyVariante()])}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-4 py-2 text-xs uppercase tracking-[0.1em] text-ink transition-colors hover:border-ink"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Agregar
              </button>
            </div>

            <p className="mb-4 max-w-2xl text-xs font-light leading-relaxed text-ink-muted">
              <strong className="text-ink-soft">P. antes</strong> y <strong className="text-ink-soft">Oferta hasta</strong> son
              opcionales — solo úsalos cuando de verdad vas a bajar el precio (ese es el número que se muestra tachado en la
              web). Vacíos = precio normal, sin oferta. Nunca escribas ahí un precio inventado solo para que se vea más
              rebajado — es publicidad engañosa y puede traerte un reclamo real.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-luxe text-ink-muted">
                    <th className="px-2 py-2">Talla</th>
                    <th className="px-2 py-2">Color</th>
                    <th className="px-2 py-2">Stock</th>
                    <th className="px-2 py-2">P. menor (S/)</th>
                    <th className="px-2 py-2">P. mayor (S/)</th>
                    <th className="px-2 py-2">P. antes (S/)</th>
                    <th className="px-2 py-2">Oferta hasta</th>
                    <th className="px-2 py-2">Canal</th>
                    <th className="px-2 py-2">Activo</th>
                    <th className="px-2 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {variantes.map((v) => (
                    <tr key={v._key} className="border-t border-ink/5">
                      <td className="px-2 py-2">
                        <select value={v.talla_id} onChange={(e) => actualizarVariante(v._key, 'talla_id', e.target.value)} className="rounded-md border border-ink/15 px-2 py-1.5 text-sm">
                          <option value="">—</option>
                          {tallas.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <select value={v.color_id} onChange={(e) => actualizarVariante(v._key, 'color_id', e.target.value)} className="rounded-md border border-ink/15 px-2 py-1.5 text-sm">
                          <option value="">—</option>
                          {colores.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <input type="number" min="0" value={v.stock} onChange={(e) => actualizarVariante(v._key, 'stock', e.target.value)} className="w-20 rounded-md border border-ink/15 px-2 py-1.5 text-sm" />
                      </td>
                      <td className="px-2 py-2">
                        <input type="number" min="0" step="0.01" value={v.precio_menor_pen} onChange={(e) => actualizarVariante(v._key, 'precio_menor_pen', e.target.value)} className="w-24 rounded-md border border-ink/15 px-2 py-1.5 text-sm" />
                      </td>
                      <td className="px-2 py-2">
                        <input type="number" min="0" step="0.01" value={v.precio_mayor_pen} onChange={(e) => actualizarVariante(v._key, 'precio_mayor_pen', e.target.value)} className="w-24 rounded-md border border-ink/15 px-2 py-1.5 text-sm" />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={v.precio_anterior_pen}
                          onChange={(e) => actualizarVariante(v._key, 'precio_anterior_pen', e.target.value)}
                          placeholder="Sin oferta"
                          className="w-24 rounded-md border border-ink/15 px-2 py-1.5 text-sm placeholder:text-ink-muted/50"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="date"
                          value={v.oferta_hasta}
                          onChange={(e) => actualizarVariante(v._key, 'oferta_hasta', e.target.value)}
                          className="rounded-md border border-ink/15 px-2 py-1.5 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <select value={v.canal} onChange={(e) => actualizarVariante(v._key, 'canal', e.target.value)} className="rounded-md border border-ink/15 px-2 py-1.5 text-sm">
                          <option value="menor">Menor</option>
                          <option value="mayor">Mayor</option>
                          <option value="ambos">Ambos</option>
                        </select>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input type="checkbox" checked={v.activo} onChange={(e) => actualizarVariante(v._key, 'activo', e.target.checked)} className="h-4 w-4 rounded border-ink/30 text-clay focus:ring-clay" />
                      </td>
                      <td className="px-2 py-2">
                        <button type="button" onClick={() => quitarVariante(v._key)} aria-label="Quitar variante" className="text-ink-muted hover:text-red-500">
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {variantes.length === 0 && <p className="py-4 text-sm text-ink-muted">Sin variantes todavía — agrega la primera.</p>}
            </div>

            <button
              type="button"
              onClick={guardarVariantes}
              disabled={guardando || variantes.length === 0}
              className="mt-6 rounded-full bg-ink px-8 py-3 text-xs uppercase tracking-[0.15em] text-cream transition-colors hover:bg-clay disabled:opacity-60"
            >
              Guardar variantes
            </button>
          </div>

          {/* ---- Guía de tallas ---- */}
          <div className="mb-10 rounded-xl bg-white p-6 shadow-soft ring-1 ring-ink/10">
            <h2 className="mb-2 font-serif text-lg font-light text-ink">Guía de tallas inteligente</h2>
            <p className="mb-5 max-w-2xl text-xs font-light leading-relaxed text-ink-muted">
              Mide la prenda real (plano, cinta métrica, sin estirar la tela) y carga el rango que le queda bien a cada
              talla. <strong className="text-ink-soft">Cintura/Cadera</strong> es el modo preciso; <strong className="text-ink-soft">Peso/Altura</strong> es
              opcional, para quien no sabe sus medidas exactas — solo aparece en la web si lo llenas. Deja vacía una talla
              que no aplique a esta prenda.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-luxe text-ink-muted">
                    <th className="px-2 py-2">Talla</th>
                    <th className="px-2 py-2" colSpan={2}>Cintura (cm)</th>
                    <th className="px-2 py-2" colSpan={2}>Cadera (cm)</th>
                    <th className="px-2 py-2" colSpan={2}>Peso (kg)</th>
                    <th className="px-2 py-2" colSpan={2}>Altura (cm)</th>
                  </tr>
                  <tr className="text-[10px] uppercase tracking-luxe text-ink-muted/70">
                    <th></th>
                    <th className="px-2 pb-2">Min</th>
                    <th className="px-2 pb-2">Max</th>
                    <th className="px-2 pb-2">Min</th>
                    <th className="px-2 pb-2">Max</th>
                    <th className="px-2 pb-2">Min</th>
                    <th className="px-2 pb-2">Max</th>
                    <th className="px-2 pb-2">Min</th>
                    <th className="px-2 pb-2">Max</th>
                  </tr>
                </thead>
                <tbody>
                  {medidas.map((m) => (
                    <tr key={m.talla_id} className="border-t border-ink/5">
                      <td className="px-2 py-2 font-medium text-ink">{m.talla_nombre}</td>
                      {MEDIDA_CAMPOS.map((campo) => (
                        <td key={campo} className="px-2 py-2">
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={m[campo]}
                            onChange={(e) => actualizarMedida(m.talla_id, campo, e.target.value)}
                            className="w-16 rounded-md border border-ink/15 px-2 py-1.5 text-sm"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={guardarMedidas}
              disabled={guardandoMedidas}
              className="mt-6 rounded-full bg-ink px-8 py-3 text-xs uppercase tracking-[0.15em] text-cream transition-colors hover:bg-clay disabled:opacity-60"
            >
              Guardar guía de tallas
            </button>
          </div>
        </>
      )}
    </div>
  )
}
