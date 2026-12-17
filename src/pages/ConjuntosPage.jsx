import ProductsPage from '../components/ProductsPage'
import { useProducts } from '../hooks/useProducts.js'
import { useDocumentMeta } from '../hooks/useDocumentMeta.js'

// Conjuntos de dos piezas (top + falda, etc.), que se usan juntos o por separado.
export default function ConjuntosPage() {
  const { getProductsByCategory } = useProducts()
  useDocumentMeta({
    title: 'Conjuntos de dos piezas para mujer | Victoria Modas',
    description: 'Conjuntos de dos piezas en encaje y telas premium: top y falda para usar juntos o por separado. Moda femenina hecha en Perú.',
  })

  return <ProductsPage products={getProductsByCategory('conjuntos')} title="CONJUNTOS" />
}
