// ============================================================
// AvisoPack — "Agrega 1 pantalón más y ahorras S/ 10" / "Pack aplicado"
// ------------------------------------------------------------
// Solo existe si el dueño activó packs en /admin/ajustes. El monto es el que
// se cobra de verdad (api/culqi-cobrar.js usa la misma regla).
// ============================================================
import { Link } from 'react-router-dom'
import { SparklesIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { formatPEN } from '../../utils/price.js'
import { nombrePrenda } from '../../lib/packs.js'

export default function AvisoPack({ pack, proximoPack, onNavigate }) {
  if (pack?.descuento > 0 && !proximoPack) {
    const n = pack.grupos * pack.regla.cantidad
    return (
      <p className="flex items-center gap-2 rounded-lg border border-clay/25 px-4 py-3 text-xs font-light text-ink-soft">
        <CheckCircleIcon className="h-4 w-4 flex-shrink-0 text-clay" />
        <span>
          Pack aplicado: {n} {nombrePrenda(pack.regla.categoria, n)} · <span className="text-clay">ahorras {formatPEN(pack.descuento)}</span>
        </span>
      </p>
    )
  }
  if (!proximoPack) return null
  const { regla, faltan } = proximoPack
  const destino = regla.categoria ? `/${regla.categoria}` : '/vestidos'
  return (
    <div className="flex items-center gap-3 rounded-lg border border-clay/25 px-4 py-3 text-xs font-light text-ink-soft">
      <SparklesIcon className="h-4 w-4 flex-shrink-0 text-clay" />
      <p className="flex-1">
        Agrega {faltan} {nombrePrenda(regla.categoria, faltan)} más y ahorras{' '}
        <span className="text-clay">{formatPEN(regla.monto)}</span>
        {pack?.descuento > 0 && <> · ya ahorras {formatPEN(pack.descuento)}</>}
      </p>
      <Link
        to={destino}
        onClick={onNavigate}
        className="flex-shrink-0 text-[11px] uppercase tracking-[0.12em] text-clay underline-offset-4 hover:underline"
      >
        Ver
      </Link>
    </div>
  )
}
