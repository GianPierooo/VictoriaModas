// Las fotos del celular pesan 2–5 MB: antes de subirlas se reducen al lado
// máximo indicado y se pasan a WebP (≈150–300 KB). Si el navegador no puede
// convertir, devuelve el original. Compartido por el panel (fotos de
// producto) y por las reseñas de clientas.
export async function comprimirAWebp(file, ladoMax = 1600) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  try {
    const bitmap = await createImageBitmap(file)
    const escala = Math.min(1, ladoMax / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * escala)
    canvas.height = Math.round(bitmap.height * escala)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/webp', 0.82))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
  } catch {
    return file
  }
}
