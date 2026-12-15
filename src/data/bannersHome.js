// ============================================================
// SLIDES DEL CARRUSEL DE LA PORTADA — Victoria Modas
// ------------------------------------------------------------
// Estilo campaña (tipo Moncler): foto a pantalla completa SIN texto dentro de
// la imagen. El título, la bajada y los enlaces los pinta HeroCarrusel encima,
// así se leen igual en celular y en escritorio y se pueden cambiar sin rehacer
// la foto.
//
// Archivos en public/imagenes/banners/:
//   <desktop>.webp        horizontal 16:9 (≈2400 px de ancho)
//   <desktop>-1200.webp   la misma, 1200 px (pantallas medianas)
//   <movil>.webp          (opcional) vertical 4:5 para celular
// Sin `movil`, en celular se recorta la horizontal alrededor de `foco`
// (object-position: dónde está la modelo en la foto, p. ej. '20% 50%').
//
// `tono`: 'claro' = texto crema sobre foto oscura (por defecto); 'oscuro' =
// texto tinta sobre foto clara.
// `textoEnImagen: true` marca los banners viejos que ya traen el título dentro
// de la foto: se muestran sin texto encima hasta reemplazarlos.
//
// El ORDEN del arreglo es el orden en pantalla.
// ============================================================
export const BANNERS_HOME = [
  {
    id: 'scuba-normal',
    desktop: 'campana-scuba-normal',
    foco: '20% 50%',
    alt: 'Modelo con pantalón Scuba negro de pierna recta y blusa crema caminando por una calle de Barranco',
    eyebrow: 'Nueva colección',
    titulo: 'Scuba Normal',
    bajada: 'El básico que combina con todo. Hecho en Perú.',
    ctas: [
      { texto: 'Comprar', to: '/producto/pantalon-scuba-vena' },
      { texto: 'Ver pantalones', to: '/pantalones' },
    ],
  },
  {
    id: 'scuba-correa',
    desktop: 'campana-scuba-correa',
    foco: '76% 50%',
    alt: 'Modelo con pantalón Scuba beige con correa y hebilla circular en una galería de arte',
    eyebrow: 'Detalles que elevan',
    titulo: 'Scuba con Correa',
    bajada: 'Hebilla circular y caída impecable, de la oficina a la noche.',
    ctas: [
      { texto: 'Comprar', to: '/producto/pantalon-scuba-correa' },
      { texto: 'Ver pantalones', to: '/pantalones' },
    ],
  },
  {
    id: 'vestidos-noche',
    desktop: 'campana-vestidos',
    foco: '18% 50%',
    alt: 'Modelo con vestido azul marino de cuello drapeado en una terraza de Miraflores al anochecer',
    eyebrow: 'Para tus noches',
    titulo: 'Vestidos',
    bajada: 'Siluetas que estilizan, en telas que se sienten bien.',
    ctas: [{ texto: 'Ver vestidos', to: '/vestidos' }],
  },
  {
    id: 'blusas',
    desktop: 'campana-blusas',
    foco: '72% 40%',
    alt: 'Modelo con blusa de seda francesa azul de mangas abullonadas en una cafetería de Barranco',
    eyebrow: 'Seda francesa',
    titulo: 'Blusas',
    bajada: 'Ligeras, frescas y con caída de lujo.',
    ctas: [{ texto: 'Ver blusas', to: '/blusas' }],
  },
]

export const rutaBanner = (archivo, ancho) => `/imagenes/banners/${archivo}${ancho ? `-${ancho}` : ''}.webp`
