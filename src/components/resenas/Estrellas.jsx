// Estrellas de solo lectura (con medias) o seleccionables (formulario).
// Color clay, sin brillos: estética de la tienda.
import { StarIcon } from '@heroicons/react/24/solid'

export default function Estrellas({ valor = 0, tamano = 'h-3.5 w-3.5', onElegir, etiqueta }) {
  if (onElegir) {
    return (
      <div role="radiogroup" aria-label={etiqueta || 'Calificación'} className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={valor === n}
            aria-label={`${n} de 5 estrellas`}
            onClick={() => onElegir(n)}
            className="rounded p-0.5 transition-transform active:scale-95"
          >
            <StarIcon className={`${tamano} transition-colors ${n <= valor ? 'text-clay' : 'text-ink/15 hover:text-clay/40'}`} />
          </button>
        ))}
      </div>
    )
  }
  return (
    <span className="inline-flex gap-0.5" aria-label={`${valor} de 5 estrellas`} role="img">
      {[1, 2, 3, 4, 5].map((n) => {
        const relleno = Math.max(0, Math.min(1, valor - (n - 1)))
        return (
          <span key={n} className={`relative inline-block ${tamano}`}>
            <StarIcon className={`absolute inset-0 ${tamano} text-ink/15`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${relleno * 100}%` }}>
              <StarIcon className={`${tamano} text-clay`} />
            </span>
          </span>
        )
      })}
    </span>
  )
}
