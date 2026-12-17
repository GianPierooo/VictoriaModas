import AnnouncementBanner from './AnnouncementBanner.jsx'
import Header from './Header.jsx'
import Footer from './Footer.jsx'
import WelcomePopup from './WelcomePopup.jsx'
import MetaPixelPageView from './MetaPixelPageView.jsx'
import PageTransition from '../motion/PageTransition.jsx'

// sinBienvenida: páginas donde la ruleta de bienvenida estorba (p. ej. la
// reseña de una clienta que ya compró).
export default function Layout({ children, fullWidth = false, sinBienvenida = false }) {
  return (
    <>
      <AnnouncementBanner />
      <Header />
      <PageTransition className={`min-h-screen ${fullWidth ? 'pt-0' : 'pt-28'}`}>
        {children}
      </PageTransition>
      <Footer />
      {!sinBienvenida && <WelcomePopup />}
      <MetaPixelPageView />
    </>
  )
}

