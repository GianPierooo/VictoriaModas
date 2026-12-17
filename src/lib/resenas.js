// ============================================================
// Reseñas verificadas — acceso a Supabase
// ------------------------------------------------------------
// Ver supabase/migrations/20261216_resenas_verificadas.sql. Solo opina quien
// compró: el enlace privado /resena/<token> sale de cada venta despachada.
// Las reseñas entran "pendientes" y el staff las publica en /admin/resenas.
// ============================================================
import { supabase } from './supabaseClient.js'
import { comprimirAWebp } from '../utils/imagenes.js'

const BUCKET = 'resenas-fotos'
const SITIO = 'https://www.victoriamodas.online'

export const AJUSTE_LABEL = { pequena: 'Queda pequeña', perfecta: 'Talla perfecta', grande: 'Queda grande' }

export function enlaceResena(token) {
  return `${SITIO}/resena/${token}`
}

export function urlFoto(path) {
  if (!supabase || !path) return null
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

// ---- Clienta (con el enlace) ----
export async function cargarPedidoResena(token) {
  if (!supabase) return { ok: false, motivo: 'sin_conexion' }
  const { data, error } = await supabase.rpc('resena_pedido', { p_token: token })
  if (error) return { ok: false, motivo: 'no_existe' }
  return data
}

export async function subirFotoResena(token, original) {
  const file = await comprimirAWebp(original, 1400)
  if (file.size > 3 * 1024 * 1024) throw new Error('La foto pesa más de 3 MB. Prueba con otra.')
  const ext = file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg'
  const path = `pendientes/${token}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (error) throw new Error('No se pudo subir la foto. Intenta de nuevo.')
  return path
}

export async function crearResena(token, r) {
  const { error } = await supabase.rpc('crear_resena', {
    p_token: token,
    p_producto_id: r.productoId,
    p_calificacion: r.calificacion,
    p_texto: r.texto,
    p_nombre_publico: r.nombre,
    p_titulo: r.titulo || null,
    p_ajuste: r.ajuste || null,
    p_talla: r.talla || null,
    p_fotos: r.fotos || [],
  })
  if (error) throw new Error(error.message || 'No se pudo enviar tu reseña.')
}

// ---- Público ----
const COLUMNAS_PUBLICAS = 'id, calificacion, titulo, texto, ajuste, talla, fotos, nombre_publico, respuesta, created_at'

export async function resenasDeProducto(productoId) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('resenas')
    .select(COLUMNAS_PUBLICAS)
    .eq('producto_id', productoId)
    .eq('estado', 'aprobada')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) return []
  return data || []
}

let resumenCache = null
let resumenInflight = null
export function cargarResumenResenas() {
  if (resumenCache) return Promise.resolve(resumenCache)
  if (!supabase) return Promise.resolve((resumenCache = new Map()))
  resumenInflight ||= supabase
    .rpc('resumen_resenas')
    .then(({ data }) => (resumenCache = new Map((data || []).map((r) => [String(r.producto_id), r]))), () => (resumenCache = new Map()))
  return resumenInflight
}

// ---- Panel ----
export async function adminListarResenas() {
  const { data, error } = await supabase.rpc('admin_listar_resenas')
  if (error) throw error
  return data || []
}

export async function adminActualizarResena(id, cambios) {
  const { error } = await supabase
    .from('resenas')
    .update({ ...cambios, revisado_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

export async function adminBorrarResena(resena) {
  if (resena.fotos?.length) await supabase.storage.from(BUCKET).remove(resena.fotos)
  const { error } = await supabase.from('resenas').delete().eq('id', resena.id)
  if (error) throw error
}
