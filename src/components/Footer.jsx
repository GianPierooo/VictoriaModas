import { Link } from 'react-router-dom'
import ChatWidget from './ChatWidget.jsx'
import CartDrawer from './CartDrawer.jsx'

const WHATSAPP_NUMBER = '51994347405'
const CONTACT_EMAIL = 'victoriamodas1053@gmail.com'
const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61593438460245'
const INSTAGRAM_URL = 'https://www.instagram.com/victoria_modas_store/'

// Abrigos oculto hasta tener stock (ver nota en Header.jsx para reactivar)
const tienda = [
  { name: 'Vestidos', href: '/vestidos' },
  { name: 'Blusas', href: '/blusas' },
  { name: 'Pantalones', href: '/pantalones' },
]

const ayuda = [
  { name: 'Contacto', href: '/contacto' },
  { name: 'Preguntas frecuentes', href: '/preguntas-frecuentes' },
  { name: 'Nosotros', href: '/nosotros' },
  { name: 'Favoritos', href: '/favoritos' },
]

const legal = [
  { name: 'Términos y Condiciones', href: '/terminos-y-condiciones' },
  { name: 'Cambios y devoluciones', href: '/politica-de-cambios' },
  { name: 'Libro de Reclamaciones', href: '/libro-de-reclamaciones' },
]

export default function Footer() {
  return (
    <footer className="bg-ink text-cream">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4">
          {/* Marca */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              {/* Isotipo claro → normal → solo texto (no se ve roto si faltan archivos) */}
              <img
                src="/logo/isotipo-blanco.png"
                alt=""
                aria-hidden="true"
                className="h-9 w-auto"
                onError={(e) => {
                  const img = e.currentTarget
                  if (!img.dataset.fallback) {
                    img.dataset.fallback = '1'
                    img.src = '/logo/isotipo.png'
                  } else {
                    img.style.display = 'none'
                  }
                }}
              />
              <span className="font-serif text-2xl font-light tracking-wide text-cream">
                Victoria<span className="italic font-normal text-clay-light">Modas</span>
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-sm font-light leading-relaxed text-cream/60">
              Moda femenina, hecha en Perú
            </p>

            {/* Redes sociales */}
            <div className="mt-7 flex gap-3">
              <a
                href={FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream/70 transition-colors duration-300 hover:border-cream hover:text-cream"
                aria-label="Facebook"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream/70 transition-colors duration-300 hover:border-cream hover:text-cream"
                aria-label="Instagram"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                </svg>
              </a>
              {/* TikTok: descomentar cuando exista la cuenta.
              <a
                href="https://tiktok.com/@victoriamodas"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream/70 transition-colors duration-300 hover:border-cream hover:text-cream"
                aria-label="TikTok"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
                </svg>
              </a>
              */}
            </div>
          </div>

          {/* Tienda */}
          <div>
            <h2 className="mb-4 text-[11px] uppercase tracking-luxe text-cream/50">Tienda</h2>
            <ul className="space-y-1">
              {tienda.map((item) => (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className="inline-block py-1.5 text-sm font-light text-cream/70 transition-colors duration-300 hover:text-cream"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Ayuda */}
          <div>
            <h2 className="mb-4 text-[11px] uppercase tracking-luxe text-cream/50">Ayuda</h2>
            <ul className="space-y-1">
              {ayuda.map((item) => (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className="inline-block py-1.5 text-sm font-light text-cream/70 transition-colors duration-300 hover:text-cream"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contacto */}
          <div>
            <h2 className="mb-4 text-[11px] uppercase tracking-luxe text-cream/50">Contacto</h2>
            <ul className="space-y-1 text-sm font-light text-cream/70">
              <li>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1.5 transition-colors duration-300 hover:text-cream"
                >
                  WhatsApp +51 994 347 405
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-block break-all py-1.5 transition-colors duration-300 hover:text-cream"
                >
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li className="py-1.5 text-cream/50">Lima, Perú</li>
            </ul>
          </div>
        </div>

        {/* Legal — visible en todas las páginas, como exige INDECOPI */}
        <div className="mt-14 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-cream/10 pt-8 text-center sm:justify-start sm:text-left">
          {legal.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className="text-xs font-light text-cream/60 underline-offset-4 transition-colors duration-300 hover:text-cream hover:underline"
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* Línea final */}
        <div className="mt-6 flex flex-col items-center gap-2 pt-2 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs font-light text-cream/50">
            © 2026 Victoria Modas — Lima, Perú
          </p>
          <p className="text-xs font-light italic text-cream/60">
            Hecho en Perú
          </p>
        </div>
      </div>

      {/* Botón flotante de WhatsApp */}
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}`}
        target="_blank"
        rel="noopener noreferrer"
        className="vm-flotante group fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-soft transition-transform duration-300 hover:scale-105"
        style={{ backgroundColor: '#25D366', animation: 'fadeIn 0.6s ease-out both' }}
        aria-label="Escríbenos por WhatsApp"
      >
        <svg className="h-7 w-7" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
        {/* Tooltip discreto (solo desktop) */}
        <span className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-full bg-ink px-4 py-2 text-xs font-light text-cream opacity-0 shadow-soft transition-opacity duration-300 group-hover:opacity-100 lg:block">
          ¿Tienes dudas? Escríbenos
        </span>
      </a>

      {/* Asistente on-site (abajo-izquierda; no choca con WhatsApp abajo-derecha).
          Vive aquí, junto al botón de WhatsApp, para aparecer en todas las
          páginas (el Footer es el único elemento presente en todas ellas). */}
      <ChatWidget />

      {/* Mini-carrito lateral (global; se controla desde CartContext). */}
      <CartDrawer />
    </footer>
  )
}
