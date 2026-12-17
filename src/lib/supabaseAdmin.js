// ============================================================
// supabaseAdmin — acceso a las tablas del panel admin/vendedor.
// ------------------------------------------------------------
// Todo pasa por el cliente normal (`anon` key) + RLS: la seguridad real
// vive en las políticas de Supabase (solo `perfiles.rol = 'admin'` puede
// escribir en catálogo; ver el esquema). Nunca se usa `service_role` aquí.
//
// Si `supabase` es null (faltan las env vars), cada función devuelve un
// resultado vacío/seguro en vez de reventar — mismo criterio que el resto
// del proyecto (ver `src/lib/supabaseClient.js`).
// ============================================================
import { supabase } from './supabaseClient.js'
import { finDeDiaLima } from '../utils/urgencia.js'
import { comprimirAWebp } from '../utils/imagenes.js'
import { validarCupon, calcularDescuento } from './cupones.js'

const BUCKET = 'productos-imagenes'

function guard(fallback) {
  if (!supabase) {
    console.warn('[supabaseAdmin] Supabase no configurado — devolviendo valor vacío.')
    return fallback
  }
  return null
}

// ---------------------------------------------------------
// Catálogo base: categorías, tallas, colores
// ---------------------------------------------------------
export async function listCategorias() {
  if (guard(true)) return []
  const { data, error } = await supabase.from('categorias').select('*').order('orden')
  if (error) throw error
  return data
}

export async function listTallas() {
  if (guard(true)) return []
  const { data, error } = await supabase.from('tallas').select('*').order('orden')
  if (error) throw error
  return data
}

export async function listColores() {
  if (guard(true)) return []
  const { data, error } = await supabase.from('colores').select('*').order('orden')
  if (error) throw error
  return data
}

const LOOKUP_TABLES = { categorias: 'categorias', tallas: 'tallas', colores: 'colores' }

export async function createLookup(tabla, valores) {
  const { data, error } = await supabase.from(LOOKUP_TABLES[tabla]).insert(valores).select().single()
  if (error) throw error
  return data
}

export async function updateLookup(tabla, id, valores) {
  const { error } = await supabase.from(LOOKUP_TABLES[tabla]).update(valores).eq('id', id)
  if (error) throw error
}

export async function deleteLookup(tabla, id) {
  const { error } = await supabase.from(LOOKUP_TABLES[tabla]).delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------
// Productos
// ---------------------------------------------------------

// Lista para /admin/productos: info básica + conteo de variantes/stock.
export async function listProductosAdmin() {
  if (guard(true)) return []
  const { data, error } = await supabase
    .from('productos')
    .select('*, categorias(nombre), producto_variantes(stock), producto_imagenes(url, orden)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map((p) => ({
    ...p,
    categoriaNombre: p.categorias?.nombre || '—',
    variantesCount: p.producto_variantes?.length || 0,
    stockTotal: (p.producto_variantes || []).reduce((sum, v) => sum + (v.stock || 0), 0),
    miniatura: [...(p.producto_imagenes || [])].sort((a, b) => (a.orden || 0) - (b.orden || 0))[0]?.url || null,
  }))
}

// Detalle para el formulario: producto + variantes (con nombre de talla/color) + imágenes.
export async function getProductoAdmin(id) {
  if (guard(null)) return null
  const { data, error } = await supabase
    .from('productos')
    .select(`
      *,
      producto_variantes(id, producto_id, talla_id, color_id, stock, precio_menor_pen, precio_menor_usd, canal, activo, precio_anterior_pen, oferta_hasta, codigo, tallas(nombre), colores(nombre, hex)),
      producto_imagenes(*, colores(nombre))
    `)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return data
  // El precio de mayoreo no es legible por SELECT (ni para el staff): se pide
  // por RPC, que exige es_staff(). Ver migración 20261217_precio_mayor_privado.
  const { data: mayor, error: errMayor } = await supabase.rpc('admin_precios_mayor', { p_producto_id: id })
  if (errMayor) throw errMayor
  const porId = new Map((mayor || []).map((m) => [m.id, m.precio_mayor_pen]))
  data.producto_variantes = (data.producto_variantes || []).map((v) => ({ ...v, precio_mayor_pen: porId.get(v.id) ?? null }))
  return data
}

// Crea o actualiza los datos básicos del producto (no toca variantes/imágenes).
// Requiere el objeto COMPLETO (con nombre, etc.) — ver updateProductoParcial
// para cambiar un solo campo de un producto que ya existe.
export async function upsertProducto(producto) {
  const { data, error } = await supabase.from('productos').upsert(producto).select().single()
  if (error) throw error
  return data
}

// Cambia SOLO los campos indicados de un producto que ya existe (ej. activar/
// desactivar desde el listado). A propósito usa `.update()` y no `.upsert()`:
// con Postgres, `INSERT ... ON CONFLICT DO UPDATE` arma primero la fila
// completa a insertar (usando NULL en las columnas que falten) y ahí mismo
// revienta cualquier restricción NOT NULL (ej. "nombre") — pasa AUNQUE la fila
// ya exista y el insert nunca se vaya a ejecutar de verdad. `.update()` no
// tiene ese problema: solo toca las columnas que se le pasan.
export async function updateProductoParcial(id, cambios) {
  const { error } = await supabase.from('productos').update(cambios).eq('id', id)
  if (error) throw error
}

// ¿Alguna variante de este producto aparece en una venta? Si sí, no se puede
// borrar (la base lo bloquea por la relación con venta_items) — se desactiva.
export async function productoTieneVentas(productoId) {
  const { count, error } = await supabase
    .from('venta_items')
    .select('id, producto_variantes!inner(producto_id)', { count: 'exact', head: true })
    .eq('producto_variantes.producto_id', productoId)
  if (error) throw error
  return (count || 0) > 0
}

export async function deleteProducto(id) {
  const { error } = await supabase.from('productos').delete().eq('id', id)
  if (error) throw error
}

// Reemplaza TODAS las variantes de un producto por la lista dada (batch:
// simple de razonar para un formulario chico como este — borra las que ya
// no están y upsertea el resto).
export async function replaceVariantes(productoId, variantes) {
  const { data: actuales, error: errList } = await supabase
    .from('producto_variantes')
    .select('id')
    .eq('producto_id', productoId)
  if (errList) throw errList

  const idsNuevos = new Set(variantes.filter((v) => v.id).map((v) => v.id))
  const idsABorrar = (actuales || []).map((v) => v.id).filter((id) => !idsNuevos.has(id))
  if (idsABorrar.length) {
    const { error } = await supabase.from('producto_variantes').delete().in('id', idsABorrar)
    if (error) throw error
  }

  const filas = variantes.map((v) => ({
    ...(v.id ? { id: v.id } : {}),
    producto_id: productoId,
    talla_id: v.talla_id,
    color_id: v.color_id,
    stock: Number(v.stock) || 0,
    precio_menor_pen: v.precio_menor_pen === '' ? null : Number(v.precio_menor_pen),
    precio_menor_usd: v.precio_menor_usd === '' ? null : Number(v.precio_menor_usd),
    // Precio "de antes" para mostrar tachado — SOLO si es un número real que
    // el dueño cargó a propósito (nunca se calcula ni se inventa). Vacío =
    // sin oferta. Ver api/stock.js#ofertaFor (solo cuenta como oferta si es
    // mayor al precio actual).
    precio_anterior_pen: v.precio_anterior_pen === '' ? null : Number(v.precio_anterior_pen),
    // La fecha elegida cuenta hasta las 23:59 de ese día en Lima (antes se
    // guardaba como medianoche UTC = 7 p. m. del día anterior en Lima).
    oferta_hasta: v.oferta_hasta === '' ? null : finDeDiaLima(v.oferta_hasta),
    canal: v.canal || 'menor',
    activo: v.activo !== false,
  }))
  if (filas.length) {
    // Sin precio_mayor_pen: el upsert necesitaría leer esa columna, y nadie
    // puede. Se guarda aparte con la RPC admin_guardar_precios_mayor.
    const { data: guardadas, error } = await supabase
      .from('producto_variantes')
      .upsert(filas)
      .select('id, talla_id, color_id')
    if (error) throw error
    const idPor = new Map((guardadas || []).map((g) => [`${g.talla_id}|${g.color_id}`, g.id]))
    const precios = variantes
      .map((v) => ({
        id: v.id || idPor.get(`${v.talla_id}|${v.color_id}`),
        precio: v.precio_mayor_pen === '' || v.precio_mayor_pen == null ? null : Number(v.precio_mayor_pen),
      }))
      .filter((p) => p.id)
    if (precios.length) {
      const { error: errMayor } = await supabase.rpc('admin_guardar_precios_mayor', { p_precios: precios })
      if (errMayor) throw errMayor
    }
  }
}

// ---------------------------------------------------------
// Guía de tallas inteligente — medidas reales por prenda + talla (cintura/
// cadera en cm y/o peso/altura). Ver src/lib/tallas.js para la lógica de
// recomendación que consume estos datos del lado público.
// ---------------------------------------------------------
export async function getMedidasProducto(productoId) {
  if (guard(true)) return []
  const { data, error } = await supabase.from('tallas_medidas').select('*').eq('producto_id', productoId)
  if (error) throw error
  return data
}

// Mismo patrón que replaceVariantes: reemplaza TODAS las filas de medidas
// de un producto por las dadas. `filas` trae una entrada por talla del
// catálogo (aunque esté vacía) — solo se guardan las que tengan al menos un
// número cargado; las que quedaron vacías se borran si ya existían.
export async function replaceMedidasTallas(productoId, filas) {
  const { data: actuales, error: errList } = await supabase
    .from('tallas_medidas')
    .select('id, talla_id')
    .eq('producto_id', productoId)
  if (errList) throw errList

  const numOrNull = (v) => (v === '' || v == null ? null : Number(v))
  const conDatos = filas.filter((f) =>
    [f.cintura_min_cm, f.cintura_max_cm, f.cadera_min_cm, f.cadera_max_cm, f.peso_min_kg, f.peso_max_kg, f.altura_min_cm, f.altura_max_cm].some(
      (v) => v !== '' && v != null
    )
  )
  const tallasConDatos = new Set(conDatos.map((f) => f.talla_id))
  const idsABorrar = (actuales || []).filter((a) => !tallasConDatos.has(a.talla_id)).map((a) => a.id)
  if (idsABorrar.length) {
    const { error } = await supabase.from('tallas_medidas').delete().in('id', idsABorrar)
    if (error) throw error
  }

  const filasAGuardar = conDatos.map((f) => ({
    producto_id: productoId,
    talla_id: f.talla_id,
    cintura_min_cm: numOrNull(f.cintura_min_cm),
    cintura_max_cm: numOrNull(f.cintura_max_cm),
    cadera_min_cm: numOrNull(f.cadera_min_cm),
    cadera_max_cm: numOrNull(f.cadera_max_cm),
    peso_min_kg: numOrNull(f.peso_min_kg),
    peso_max_kg: numOrNull(f.peso_max_kg),
    altura_min_cm: numOrNull(f.altura_min_cm),
    altura_max_cm: numOrNull(f.altura_max_cm),
  }))
  if (filasAGuardar.length) {
    const { error } = await supabase.from('tallas_medidas').upsert(filasAGuardar, { onConflict: 'producto_id,talla_id' })
    if (error) throw error
  }
}

// ---------------------------------------------------------
// Stock (vista general — todas las variantes de todos los productos, para
// la página /admin/stock). Separado de `listProductosAdmin` a propósito:
// esa es sobre productos (nombre/fotos/descripción), esta es sobre
// cantidades — pensada para revisar y ajustar stock rápido, sin entrar al
// formulario de cada producto.
// ---------------------------------------------------------
export async function listStockGeneral() {
  if (guard(true)) return []
  const { data, error } = await supabase
    .from('producto_variantes')
    .select('id, codigo, stock, precio_menor_pen, activo, productos(id, nombre, sku, categoria_id, activo), tallas(nombre), colores(nombre)')
    .order('stock', { ascending: true })
  if (error) throw error
  return data.map((v) => ({
    id: v.id,
    codigo: v.codigo,
    stock: v.stock,
    precioMenorPEN: v.precio_menor_pen,
    activo: v.activo,
    productoId: v.productos?.id,
    productoNombre: v.productos?.nombre || '—',
    productoSku: v.productos?.sku || '',
    productoActivo: v.productos?.activo !== false,
    categoriaId: v.productos?.categoria_id || null,
    talla: v.tallas?.nombre || '—',
    color: v.colores?.nombre || '—',
  }))
}

// Ajuste rápido de stock de una variante (usado en /admin/stock). Pasa por
// la función SQL `ajustar_stock` para que quede en el historial con motivo.
export async function updateVarianteStock(varianteId, stock, motivo = 'ajuste') {
  const { error } = await supabase.rpc('ajustar_stock', {
    p_variante: varianteId,
    p_stock: Math.max(0, Number(stock) || 0),
    p_motivo: motivo,
  })
  if (error) throw error
}

// Historial de cambios de stock de una variante (tabla stock_movimientos,
// llenada por un trigger en la base — incluye ventas web de Culqi).
export async function listMovimientosStock(varianteId) {
  if (guard(true)) return []
  const { data, error } = await supabase
    .from('stock_movimientos')
    .select('*, ventas(codigo)')
    .eq('variante_id', varianteId)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return data
}

export async function listMovimientosRecientes(limite = 15) {
  if (guard(true)) return []
  const { data, error } = await supabase
    .from('stock_movimientos')
    .select('*, ventas(codigo), producto_variantes(codigo, productos(nombre), tallas(nombre), colores(nombre))')
    .order('created_at', { ascending: false })
    .limit(limite)
  if (error) throw error
  return data
}

// ---------------------------------------------------------
// Imágenes (Supabase Storage, bucket público `productos-imagenes`)
// ---------------------------------------------------------
// Las fotos de IA o del celular pesan 2–5 MB: antes de subirlas se reducen a
// 1600 px como máximo por lado y se pasan a WebP (≈150–300 KB), para que la
// tienda no se vuelva lenta. Si el navegador no puede convertir, sube el original.
export async function uploadProductoImagen(productoId, colorId, original, orden = 0) {
  const file = await comprimirAWebp(original)
  const ext = file.name.split('.').pop()
  const path = `${productoId}/${colorId || 'general'}-${Date.now()}.${ext}`
  const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (upErr) throw upErr
  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path)
  const { data, error } = await supabase
    .from('producto_imagenes')
    .insert({ producto_id: productoId, color_id: colorId || null, url: pub.publicUrl, orden })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteProductoImagen(imagen) {
  // Borra el registro; el archivo en Storage se deja (barato, evita borrar
  // de más si algo más lo referencia) — limpieza de Storage es manual.
  const { error } = await supabase.from('producto_imagenes').delete().eq('id', imagen.id)
  if (error) throw error
}

// ---------------------------------------------------------
// Cupones
// ---------------------------------------------------------
export async function listCupones() {
  if (guard(true)) return []
  const { data, error } = await supabase.from('cupones').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createCupon(cupon) {
  const { data: userData } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('cupones')
    .insert({ ...cupon, codigo: cupon.codigo.trim().toUpperCase(), created_by: userData?.user?.id || null })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateCupon(id, cupon) {
  const payload = { ...cupon }
  if (payload.codigo) payload.codigo = payload.codigo.trim().toUpperCase()
  const { error } = await supabase.from('cupones').update(payload).eq('id', id)
  if (error) throw error
}

export async function deleteCupon(id) {
  const { error } = await supabase.from('cupones').delete().eq('id', id)
  if (error) throw error
}

function codigoRecompraAleatorio() {
  const sufijo = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `GRACIAS${sufijo}`
}

// Genera el cupón "gracias por tu compra": 10%, 1 solo uso, vence en 30
// días — para que la vendedora se lo pase a la clienta (WhatsApp) al cerrar
// una venta. Reintenta si el código al azar choca con uno existente (muy
// improbable, pero el código es corto). Si falla tras varios intentos,
// devuelve null — NUNCA debe tumbar la venta ya registrada por esto.
async function generarCuponRecompra(ventaId) {
  const fechaFin = new Date()
  fechaFin.setDate(fechaFin.getDate() + 30)

  for (let intento = 0; intento < 3; intento++) {
    const { data, error } = await supabase
      .from('cupones')
      .insert({
        codigo: codigoRecompraAleatorio(),
        descripcion: `Gracias por tu compra — venta ${ventaId.slice(0, 8)}`,
        tipo: 'porcentaje',
        valor: 10,
        monto_minimo: 0,
        usos_maximos: 1,
        canal: 'recompra',
        fecha_fin: fechaFin.toISOString(),
        activo: true,
      })
      .select()
      .single()
    if (!error) return data
    if (error.code !== '23505') return null // error real (no choque de código) — no vale la pena reintentar
  }
  return null
}

// Genera la recompensa de referido (S/15, 1 solo uso, vence en 30 días)
// para `referenteUserId` cuando el cupón aplicado en una venta resulta ser
// su propio código de referido (canal='referido'). Mismo criterio
// best-effort que arriba: si falla, no debe tumbar la venta.
async function generarCuponRecompensaReferido(referenteUserId, ventaId) {
  const fechaFin = new Date()
  fechaFin.setDate(fechaFin.getDate() + 30)

  for (let intento = 0; intento < 3; intento++) {
    const sufijo = Math.random().toString(36).slice(2, 6).toUpperCase()
    const { data, error } = await supabase
      .from('cupones')
      .insert({
        codigo: `REFE${sufijo}`,
        descripcion: `Recompensa por referir — venta ${ventaId.slice(0, 8)}`,
        tipo: 'monto_fijo',
        valor: 15,
        monto_minimo: 0,
        usos_maximos: 1,
        canal: 'recompensa_referido',
        created_by: referenteUserId,
        fecha_fin: fechaFin.toISOString(),
        activo: true,
      })
      .select()
      .single()
    if (!error) return data
    if (error.code !== '23505') return null
  }
  return null
}

// ---------------------------------------------------------
// Clientes (ficha de mostrador — no requiere que tengan cuenta en la web;
// si más adelante inician sesión con el mismo correo, `user_id` los liga).
// ---------------------------------------------------------
export async function listClientes() {
  if (guard(true)) return []
  const { data, error } = await supabase.from('clientes').select('*').order('nombre')
  if (error) throw error
  return data
}

export async function createCliente(cliente) {
  const { data: userData } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('clientes')
    .insert({ ...cliente, creado_por: userData?.user?.id || null })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateCliente(id, cliente) {
  const { error } = await supabase.from('clientes').update(cliente).eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------
// Ventas (para "Mis pedidos" del cliente; el panel vendedor las escribe)
// ---------------------------------------------------------

// Ventas del cliente que tiene sesión — busca primero su ficha de cliente
// (por user_id) y luego sus ventas. Si nunca compró (sin ficha), vacío.
export async function listVentasCliente(userId) {
  if (guard(true) || !userId) return []
  const { data: cliente } = await supabase.from('clientes').select('id').eq('user_id', userId).maybeSingle()
  if (!cliente) return []
  const { data, error } = await supabase
    .from('ventas')
    // Columnas explícitas de la variante: nunca traer precio_mayor_pen al navegador.
    .select('id, codigo, estado, subtotal, descuento, total, direccion_envio, created_at, token_resena, venta_items(id, cantidad, precio_unitario, producto_variantes(productos(nombre), tallas(nombre), colores(nombre)))')
    .eq('cliente_id', cliente.id)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// Todas las ventas — para el panel vendedor.
export async function listVentasStaff() {
  if (guard(true)) return []
  const { data, error } = await supabase
    .from('ventas')
    .select('*, clientes(id, codigo, nombre, telefono, email, tipo_documento, documento), cupones(codigo), venta_items(*, producto_variantes(id, codigo, productos(id, nombre), tallas(nombre), colores(nombre)))')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// Cancela la venta en la base: devuelve el stock, libera el uso del cupón y
// anota el motivo. Ver función SQL `cancelar_venta`.
export async function cancelarVenta(id, motivo = '') {
  const { error } = await supabase.rpc('cancelar_venta', { p_venta: id, p_motivo: motivo })
  if (error) throw error
}

export async function updateVentaNotas(id, notas) {
  const { error } = await supabase.from('ventas').update({ notas, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function updateVentaEstado(id, estado) {
  const { error } = await supabase.from('ventas').update({ estado, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

// Catálogo para armar una venta: productos activos con sus variantes (stock,
// precio) y nombre de talla/color — lo que necesita el selector de la nueva
// venta.
export async function listProductosParaVenta() {
  if (guard(true)) return []
  const { data, error } = await supabase
    .from('productos')
    .select('id, nombre, producto_variantes(id, producto_id, talla_id, color_id, stock, precio_menor_pen, precio_menor_usd, canal, activo, precio_anterior_pen, oferta_hasta, codigo, tallas(nombre), colores(nombre))')
    .eq('activo', true)
    .order('nombre')
  if (error) throw error
  return data
}

// Teléfono → identidad estable para los límites de cupón: últimos 9 dígitos
// (mismo criterio exacto que /api/culqi-cobrar#normalizarTelefono — si uno
// de los dos cambia, el límite deja de contar bien y se puede evadir).
function identidadTelefono(valor) {
  const digitos = String(valor || '').replace(/\D/g, '')
  return digitos.length >= 9 ? digitos.slice(-9) : digitos
}

// Cuántas veces usó ya esta persona un cupón — por ficha de cliente y/o por
// teléfono, para que no se evada cambiando de una a la otra.
async function contarUsosDeCuponPorPersona(cuponId, clienteId, telefono) {
  const tel = identidadTelefono(telefono)
  const filtros = []
  if (clienteId) filtros.push(`cliente_id.eq.${clienteId}`)
  if (tel) filtros.push(`telefono.eq.${tel}`)
  if (!filtros.length) return 0
  const { count, error } = await supabase
    .from('cupones_usados')
    .select('id', { count: 'exact', head: true })
    .eq('cupon_id', cuponId)
    .or(filtros.join(','))
  if (error) {
    console.warn('[createVenta] no se pudo contar usos previos del cupón:', error.message)
    return 0 // no bloquear la venta por un fallo de lectura
  }
  return count || 0
}

// Crea la venta + sus items, y descuenta el stock vendido de cada variante
// (PB-002: "integrar las ventas con la actualización de stock"). No es
// atómico (son varias llamadas), pero valida stock disponible ANTES de
// escribir nada — si algo no alcanza, no se crea la venta a medias.
// `cuponCodigo` (opcional) — si viene, se valida contra el subtotal real de
// la venta (igual que en la web) y, si es válido, descuenta el total y deja
// constancia del uso (incrementa `usos_actuales` + fila en `cupones_usados`).
// Este es hoy el ÚNICO punto de "transacción confirmada" del sistema (la web
// pública todavía cierra por WhatsApp) — por eso el uso del cupón se cuenta
// aquí y no al aplicarlo en el carrito.
export async function createVenta({ clienteId, items, canal = 'menor', direccionEnvio = '', telefonoContacto = '', notas = '', cuponCodigo = '' }) {
  if (!items.length) throw new Error('La venta necesita al menos un producto.')

  // Verifica stock disponible antes de comprometer nada.
  const ids = items.map((it) => it.variante_id)
  const { data: variantesActuales, error: errStock } = await supabase
    .from('producto_variantes')
    .select('id, stock')
    .in('id', ids)
  if (errStock) throw errStock
  for (const it of items) {
    const actual = variantesActuales.find((v) => v.id === it.variante_id)
    if (!actual || actual.stock < it.cantidad) {
      throw new Error(`No hay stock suficiente para uno de los productos elegidos.`)
    }
  }

  const subtotal = items.reduce((sum, it) => sum + it.precio_unitario * it.cantidad, 0)

  let cupon = null
  let descuento = 0
  if (cuponCodigo.trim()) {
    const resultado = await validarCupon(cuponCodigo, subtotal)
    if (!resultado.ok) throw new Error(resultado.motivo)
    cupon = resultado.cupon
    // Límite de usos POR PERSONA (mismo criterio que /api/culqi-cobrar): sin
    // esto, el panel sería la puerta de atrás para reusar un cupón que la web
    // ya rechazaría. Se cuenta por ficha de cliente y por teléfono, porque la
    // misma persona puede aparecer de las dos formas.
    if (cupon.usos_por_persona != null) {
      const usados = await contarUsosDeCuponPorPersona(cupon.id, clienteId, telefonoContacto)
      if (usados >= cupon.usos_por_persona) {
        throw new Error(
          cupon.usos_por_persona === 1
            ? 'Esta clienta ya usó ese cupón en una compra anterior.'
            : `Esta clienta ya usó ese cupón ${cupon.usos_por_persona} veces.`
        )
      }
    }
    descuento = calcularDescuento(cupon, subtotal)
  }

  const { data: userData } = await supabase.auth.getUser()

  const { data: venta, error: errVenta } = await supabase
    .from('ventas')
    .insert({
      cliente_id: clienteId,
      vendedor_user_id: userData?.user?.id || null,
      canal,
      estado: 'confirmado',
      subtotal,
      descuento,
      total: subtotal - descuento,
      cupon_id: cupon?.id || null,
      direccion_envio: direccionEnvio,
      telefono_contacto: telefonoContacto,
      notas,
    })
    .select()
    .single()
  if (errVenta) throw errVenta

  const filasItems = items.map((it) => ({
    venta_id: venta.id,
    producto_variante_id: it.variante_id,
    cantidad: it.cantidad,
    precio_unitario: it.precio_unitario,
  }))
  const { error: errItems } = await supabase.from('venta_items').insert(filasItems)
  if (errItems) throw errItems

  // Descuenta stock en una sola transacción del lado de la base (queda en el
  // historial de stock con motivo "venta"). Si otra venta se llevó las
  // últimas piezas entre la validación y este paso, se deshace la venta.
  const { error: errDescuento } = await supabase.rpc('descontar_stock_venta', { p_venta: venta.id })
  if (errDescuento) {
    await supabase.from('ventas').delete().eq('id', venta.id)
    throw new Error(errDescuento.message || 'No hay stock suficiente para uno de los productos.')
  }

  // Deja constancia del uso del cupón (best-effort: si falla, la venta ya
  // quedó registrada — no vale la pena revertirla por esto).
  if (cupon) {
    // El teléfono va NORMALIZADO (solo dígitos) — es parte de la identidad
    // con la que se cuenta el límite de usos por persona.
    await supabase.from('cupones_usados').insert({
      cupon_id: cupon.id,
      cliente_id: clienteId,
      venta_id: venta.id,
      telefono: identidadTelefono(telefonoContacto) || null,
    })
    await supabase.from('cupones').update({ usos_actuales: (cupon.usos_actuales || 0) + 1 }).eq('id', cupon.id)
  }

  // Cupón de agradecimiento para la próxima compra (best-effort, igual que
  // arriba: si falla, no debe tumbar una venta que ya se registró bien).
  let cuponRecompra = null
  try {
    cuponRecompra = await generarCuponRecompra(venta.id)
  } catch (err) {
    console.warn('[createVenta] no se pudo generar el cupón de recompra:', err)
  }

  // Si el cupón aplicado era un código de referido, recompensa a quien
  // refirió (best-effort, mismo criterio).
  let cuponRecompensaReferido = null
  if (cupon?.canal === 'referido' && cupon.created_by) {
    try {
      cuponRecompensaReferido = await generarCuponRecompensaReferido(cupon.created_by, venta.id)
    } catch (err) {
      console.warn('[createVenta] no se pudo generar la recompensa de referido:', err)
    }
  }

  return { ...venta, cuponRecompra, cuponRecompensaReferido }
}

// ---------------------------------------------------------
// Libro de reclamaciones (solo lectura/respuesta — el registro público lo
// hace src/lib/reclamaciones.js sin necesitar sesión).
// ---------------------------------------------------------
export async function listReclamaciones() {
  if (guard(true)) return []
  const { data, error } = await supabase.from('reclamaciones').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// Marcar como prueba / notas internas (no cambia nada de lo que registró la
// clienta — el Libro de Reclamaciones no se borra ni se edita).
export async function updateReclamacionInterna(id, cambios) {
  const permitido = {}
  if ('es_prueba' in cambios) permitido.es_prueba = !!cambios.es_prueba
  if ('notas_internas' in cambios) permitido.notas_internas = cambios.notas_internas
  const { error } = await supabase.from('reclamaciones').update(permitido).eq('id', id)
  if (error) throw error
}

export async function responderReclamacion(id, respuesta) {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const { data: userData } = await supabase.auth.getUser()
  const { error } = await supabase
    .from('reclamaciones')
    .update({
      respuesta,
      estado: 'respondido',
      respondido_por: userData?.user?.id || null,
      respondido_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------
// Resumen por cliente (compras, total gastado, última compra) — se calcula
// sobre las ventas no canceladas. A esta escala alcanza con traerlas todas.
// ---------------------------------------------------------
export async function listResumenVentasPorCliente() {
  if (guard(true)) return {}
  const { data, error } = await supabase.from('ventas').select('cliente_id, total, estado, created_at')
  if (error) throw error
  const resumen = {}
  for (const v of data) {
    if (!v.cliente_id || v.estado === 'cancelado') continue
    const r = (resumen[v.cliente_id] ||= { compras: 0, total: 0, ultima: null })
    r.compras += 1
    r.total += Number(v.total) || 0
    if (!r.ultima || v.created_at > r.ultima) r.ultima = v.created_at
  }
  return resumen
}

// ---------------------------------------------------------
// Equipo (solo admin) — funciones SQL con SECURITY DEFINER que verifican
// que quien llama es admin. El rol ya NO se puede cambiar desde el cliente
// con un update directo (ver migración 20261029).
// ---------------------------------------------------------
export async function listEquipo() {
  if (guard(true)) return []
  const { data, error } = await supabase.rpc('admin_listar_equipo')
  if (error) throw error
  return data
}

export async function setRolUsuario(userId, rol) {
  const { error } = await supabase.rpc('admin_set_rol', { p_user: userId, p_rol: rol })
  if (error) throw error
}

// ---------------------------------------------------------
// Ajustes editables (tabla `ajustes`, lectura pública / escritura admin).
// ---------------------------------------------------------
export async function getAjuste(clave) {
  if (guard(true)) return null
  const { data, error } = await supabase.from('ajustes').select('valor').eq('clave', clave).maybeSingle()
  if (error) throw error
  return data?.valor ?? null
}

export async function setAjuste(clave, valor) {
  const { data: userData } = await supabase.auth.getUser()
  const { error } = await supabase
    .from('ajustes')
    .upsert({ clave, valor, updated_at: new Date().toISOString(), updated_by: userData?.user?.id || null })
  if (error) throw error
}

// ---------------------------------------------------------
// Inicio del panel: todo lo necesario para el resumen en una sola carga.
// ---------------------------------------------------------
export async function getResumenPanel() {
  if (guard(true)) return null
  const [ventasRes, stockRes, reclamosRes, clientesRes] = await Promise.all([
    supabase
      .from('ventas')
      .select('id, codigo, total, estado, origen, created_at, clientes(nombre), venta_items(cantidad, precio_unitario, producto_variantes(productos(id, nombre)))')
      .order('created_at', { ascending: false }),
    supabase.from('producto_variantes').select('id, stock, activo, productos(nombre, activo), tallas(nombre), colores(nombre)').lte('stock', 3).eq('activo', true),
    supabase.from('reclamaciones').select('id, codigo, created_at, estado, es_prueba, nombres, apellido_paterno').eq('estado', 'pendiente'),
    supabase.from('clientes').select('id', { count: 'exact', head: true }),
  ])
  for (const r of [ventasRes, stockRes, reclamosRes]) if (r.error) throw r.error
  return {
    ventas: ventasRes.data,
    stockBajo: stockRes.data.filter((v) => v.productos?.activo !== false),
    reclamosPendientes: reclamosRes.data.filter((r) => !r.es_prueba),
    totalClientes: clientesRes.count || 0,
  }
}
