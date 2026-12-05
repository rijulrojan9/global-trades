import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import Header from './components/Header';
import MobileFloatingWhatsApp from './components/MobileFloatingWhatsApp';
import Hero from './sections/Hero/Hero';
import { useProductCatalog } from './hooks/useProductCatalog';
import { useBrandCatalog } from './hooks/useBrandCatalog';
import { useMediaQuery } from './hooks/useMediaQuery';
import { isWebGLAvailable } from './utils/webgl';

// Resilient code-splitting with auto-recovery on deployment chunk hash mismatches
function lazyRetry(factory) {
  return lazy(() =>
    factory().catch((err) => {
      if (typeof window !== 'undefined') {
        const key = 'gt_lazy_retry_' + window.location.pathname;
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, 'true');
          window.location.reload();
        }
      }
      throw err;
    })
  );
}

const ProductsPage = lazyRetry(() => import('./pages/ProductsPage'));
const BrandsPage = lazyRetry(() => import('./pages/BrandsPage'));
const ContactPage = lazyRetry(() => import('./pages/ContactPage'));
const AdminPage = lazyRetry(() => import('./pages/AdminPage'));

// Lazy load below-the-fold homepage sections & footer so the Hero paints immediately on mobile
const BrandsShowcase = lazyRetry(() => import('./sections/BrandsShowcase/BrandsShowcase'));
const ShopByCategory = lazyRetry(() => import('./sections/ShopByCategory/ShopByCategory'));
const Carousel = lazyRetry(() => import('./sections/Carousel/Carousel'));
const WhyChooseUs = lazyRetry(() => import('./sections/WhyChooseUs/WhyChooseUs'));
const AlternatingText = lazyRetry(() => import('./sections/AlternatingText/AlternatingText'));
const BigText = lazyRetry(() => import('./sections/BigText/BigText'));
const Footer = lazyRetry(() => import('./components/Footer'));

// Lazy load 3D canvas only for desktop viewports
const ViewCanvas = lazyRetry(() => import('./components/ViewCanvas'));

function PageFallback() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#F4F8FC]">
      <div className="size-10 rounded-full border-3 border-[#1A4C98]/20 border-t-[#1A4C98] animate-spin" />
    </div>
  );
}

export default function App() {
  const isDesktop = useMediaQuery('(min-width: 768px)', false);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', false);
  const [enable3DCanvas, setEnable3DCanvas] = useState(false);
  const [showBelowFold, setShowBelowFold] = useState(false);

  const {
    products,
    addProduct,
    updateProduct,
    toggleFeatured,
    deleteProduct,
    resetToDefaultCatalog,
  } = useProductCatalog();

  const {
    brands,
    addBrand,
    updateBrand,
    deleteBrand,
    toggleBrandFeatured,
    resetToDefaultBrands,
  } = useBrandCatalog();

  const [adminTab, setAdminTab] = useState(() => {
    if (typeof window === 'undefined') return 'products';
    const hash = (window.location.hash || '').toLowerCase();
    if (hash.includes('brand')) return 'brands';
    try {
      const savedTab = sessionStorage.getItem('gt_admin_tab');
      if (savedTab === 'brands' || savedTab === 'products') return savedTab;
    } catch (e) {}
    return 'products';
  });

  const getPageFromLocation = useCallback(() => {
    if (typeof window === 'undefined') return 'home';
    const path = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
    const hash = (window.location.hash || '').toLowerCase();

    // Primary clean HTML5 path routing
    if (path === '/admin' || path.startsWith('/admin/')) return 'admin';
    if (path === '/brands' || path.startsWith('/brands/')) return 'brands';
    if (path === '/products' || path.startsWith('/products/')) return 'products';
    if (path === '/contact' || path.startsWith('/contact/')) return 'contact';

    // Backward-compatibility support for any incoming legacy hash links
    if (hash.includes('admin')) return 'admin';
    if (hash === '#brands' || hash === '#brands-page' || (hash.includes('brand') && !hash.includes('admin'))) return 'brands';
    if (hash.includes('products')) return 'products';
    if (hash.includes('contact')) return 'contact';

    return 'home';
  }, []);

  const [currentPage, setCurrentPage] = useState(getPageFromLocation);
  const [activeSection, setActiveSection] = useState('hero');
  const [productFilter, setProductFilter] = useState({ category: 'All', brand: 'All' });

  const navigateTo = useCallback((page, anchor, state) => {
    let targetPath = '/';
    if (page === 'admin') {
      targetPath = state?.tab === 'brands' ? '/admin?tab=brands' : '/admin';
    } else if (page === 'brands') {
      targetPath = '/brands';
    } else if (page === 'products') {
      targetPath = '/products';
    } else if (page === 'contact') {
      targetPath = '/contact';
    } else if (page === 'home') {
      targetPath = '/';
    }

    if (state?.tab) {
      setAdminTab(state.tab);
    }

    if (state) {
      setProductFilter({
        category: state.category || 'All',
        brand: state.brand || 'All',
      });
    }

    try {
      sessionStorage.setItem('gt_active_page', page);
      if (state?.tab) {
        sessionStorage.setItem('gt_admin_tab', state.tab);
      }
    } catch (e) {}

    // Push clean path to browser address bar without any #
    const currentFullPath = window.location.pathname + (window.location.search || '');
    if (currentFullPath !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }

    setCurrentPage(page);

    if (page === 'home' && anchor && anchor !== '#' && anchor !== '#hero') {
      setTimeout(() => {
        const el = document.querySelector(anchor);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    if (page === 'home' && typeof window !== 'undefined' && window.ScrollTrigger) {
      setTimeout(() => {
        window.ScrollTrigger.refresh();
      }, 100);
    }
  }, []);

  // Save active page in sessionStorage so refresh always stays on the exact same page
  useEffect(() => {
    try {
      sessionStorage.setItem('gt_active_page', currentPage);
    } catch (e) {}
  }, [currentPage]);

  // Clean up any legacy `#hash` in URL immediately so users never see `#`
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    if (hash) {
      let cleanPath = '/';
      if (hash.includes('admin')) {
        cleanPath = hash.includes('brand') ? '/admin?tab=brands' : '/admin';
      } else if (hash.includes('brand')) {
        cleanPath = '/brands';
      } else if (hash.includes('product')) {
        cleanPath = '/products';
      } else if (hash.includes('contact')) {
        cleanPath = '/contact';
      }
      window.history.replaceState(null, '', cleanPath);
    }
  }, []);

  // Synchronize route state with URL and popstate (back/forward buttons)
  useEffect(() => {
    const handleLocationChange = () => {
      const page = getPageFromLocation();
      setCurrentPage(page);
    };

    window.addEventListener('popstate', handleLocationChange);

    // Intercept internal link clicks to ensure instantaneous page transitions
    const handleGlobalClick = (e) => {
      const anchor = e.target.closest('a');
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href) return;

      if (
        href.startsWith('http://') ||
        href.startsWith('https://') ||
        href.startsWith('tel:') ||
        href.startsWith('mailto:') ||
        anchor.hasAttribute('download')
      ) {
        return;
      }

      if (href === '#products' || href === '/products') {
        e.preventDefault();
        navigateTo('products');
      } else if (href === '#brands' || href === '/brands' || href === '#brands-page') {
        e.preventDefault();
        navigateTo('brands');
      } else if (href === '#admin' || href === '/admin') {
        e.preventDefault();
        navigateTo('admin');
      } else if (href === '#contact' || href === '/contact' || href === '#contact-us') {
        e.preventDefault();
        navigateTo('contact');
      } else if (href === '#' || href === '#hero' || href === '/' || href === '/home') {
        e.preventDefault();
        navigateTo('home');
      } else if (href.startsWith('#')) {
        e.preventDefault();
        navigateTo('home', href);
      }
    };

    document.addEventListener('click', handleGlobalClick);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      document.removeEventListener('click', handleGlobalClick);
    };
  }, [getPageFromLocation, navigateTo]);

  // Track active section for header indicators as user scrolls through the home page
  useEffect(() => {
    if (currentPage !== 'home') return;

    const handleScroll = () => {
      const scrollPos = window.scrollY + 220;
      const heroEl = document.getElementById('hero');
      const carouselEl = document.getElementById('carousel');
      const benefitsEl = document.getElementById('benefits');
      const contactEl = document.getElementById('contact');

      if (contactEl && scrollPos >= contactEl.offsetTop) {
        setActiveSection('contact');
      } else if (benefitsEl && scrollPos >= benefitsEl.offsetTop) {
        setActiveSection('benefits');
      } else if (carouselEl && scrollPos >= carouselEl.offsetTop) {
        setActiveSection('showcase');
      } else {
        setActiveSection('hero');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentPage]);

  // Defer heavy Three.js / WebGL canvas until user interaction or post-load idle on desktop
  useEffect(() => {
    if (currentPage !== 'home' || !isDesktop || prefersReducedMotion || !isWebGLAvailable()) {
      setEnable3DCanvas(false);
      return;
    }

    let cancelled = false;
    const activate = () => {
      if (!cancelled) {
        setEnable3DCanvas(true);
      }
    };

    const onInteract = () => activate();
    window.addEventListener('pointermove', onInteract, { passive: true, once: true });
    window.addEventListener('scroll', onInteract, { passive: true, once: true });
    window.addEventListener('keydown', onInteract, { passive: true, once: true });

    const timerId = window.setTimeout(activate, 4500);
    return () => {
      cancelled = true;
      window.removeEventListener('pointermove', onInteract);
      window.removeEventListener('scroll', onInteract);
      window.removeEventListener('keydown', onInteract);
      window.clearTimeout(timerId);
    };
  }, [currentPage, isDesktop, prefersReducedMotion]);

  // Defer below-the-fold homepage sections until user scrolls/interacts or post-load idle
  useEffect(() => {
    if (currentPage !== 'home') {
      setShowBelowFold(true);
      return;
    }

    let revealed = false;
    const reveal = () => {
      if (!revealed) {
        revealed = true;
        setShowBelowFold(true);
      }
    };

    window.addEventListener('scroll', reveal, { passive: true, once: true });
    window.addEventListener('touchstart', reveal, { passive: true, once: true });

    const timerId = window.setTimeout(reveal, 3500);

    return () => {
      window.removeEventListener('scroll', reveal);
      window.removeEventListener('touchstart', reveal);
      window.clearTimeout(timerId);
    };
  }, [currentPage]);

  return (
    <div className="relative min-h-screen overflow-x-hidden font-sans bg-[#F4F8FC]">
      <Header
        currentPage={currentPage}
        activeSection={activeSection}
        onNavigate={navigateTo}
      />

      {currentPage === 'admin' ? (
        <main className="relative z-10">
          <Suspense fallback={<PageFallback />}>
            <AdminPage
              products={products}
              addProduct={addProduct}
              updateProduct={updateProduct}
              toggleFeatured={toggleFeatured}
              deleteProduct={deleteProduct}
              resetCatalog={resetToDefaultCatalog}
              brands={brands}
              addBrand={addBrand}
              updateBrand={updateBrand}
              deleteBrand={deleteBrand}
              toggleBrandFeatured={toggleBrandFeatured}
              resetBrands={resetToDefaultBrands}
              initialTab={adminTab}
              onNavigateHome={() => navigateTo('home')}
              onNavigateProducts={() => navigateTo('products')}
            />
          </Suspense>
        </main>
      ) : currentPage === 'brands' ? (
        <main className="relative z-10">
          <Suspense fallback={<PageFallback />}>
            <BrandsPage
              brands={brands}
              onNavigateHome={() => navigateTo('home')}
              onNavigateProducts={(brand) => navigateTo('products', null, brand ? { brand } : undefined)}
              onNavigateAdmin={() => navigateTo('admin', null, { tab: 'brands' })}
            />
          </Suspense>
        </main>
      ) : currentPage === 'products' ? (
        <main className="relative z-10">
          <Suspense fallback={<PageFallback />}>
            <ProductsPage
              products={products}
              isEmbedded={false}
              initialCategory={productFilter.category}
              initialBrand={productFilter.brand}
              onNavigateHome={() => navigateTo('home')}
              onNavigateAdmin={() => navigateTo('admin')}
            />
          </Suspense>
        </main>
      ) : currentPage === 'contact' ? (
        <main className="relative z-10">
          <Suspense fallback={<PageFallback />}>
            <ContactPage
              onNavigateHome={() => navigateTo('home')}
              onNavigateProducts={() => navigateTo('products')}
            />
          </Suspense>
        </main>
      ) : (
        <main className="relative">
          {/* 3D Animated Background Logo Canvas (desktop only, deferred after initial paint) */}
          {enable3DCanvas && (
            <Suspense fallback={null}>
              <ViewCanvas />
            </Suspense>
          )}

          {/* 1. Hero Section */}
          <Hero onNavigate={navigateTo} enable3D={enable3DCanvas} />

          {/* Below-the-fold sections deferred until scroll/post-LCP to keep initial mobile load fast */}
          {showBelowFold && (
            <Suspense fallback={null}>
              {/* 2. Featured Brands (Logos Only, Derived from Admin Portal) */}
              <BrandsShowcase brands={brands} onNavigate={navigateTo} />

              {/* 3. Shop by Category (Linked directly to catalogue filters) */}
              <ShopByCategory onNavigate={navigateTo} />

              {/* 4. 3D Product Carousel Showcase (Featured Products) */}
              <Carousel products={products} onNavigate={navigateTo} />

              {/* 5. Why Global Trades (6 Simple Cards) */}
              <WhyChooseUs />

              {/* 6. Social Proof & Reviews ("Trusted by Kozhikode Food Businesses") */}
              <AlternatingText />

              {/* 9. Brand Statement */}
              <BigText />
            </Suspense>
          )}
        </main>
      )}

      {(showBelowFold || currentPage !== 'home') && (
        <Suspense fallback={null}>
          <Footer onNavigate={navigateTo} />
        </Suspense>
      )}
      <MobileFloatingWhatsApp />
    </div>
  );
}
