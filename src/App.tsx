import { useCallback, useEffect, useState } from 'react';
import {
  GalleryFilter,
  GalleryItem,
  INITIAL_PORTFOLIO_CONFIG,
  PublicSitePayload,
} from './data/portfolioConfig';
import {
  AuthStatusResponse,
  fetchAuthStatus,
  fetchPublicSite,
  logoutAdmin,
} from './services/api';
import { getNextLightboxIndex } from './utils/portfolioUtils';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { GallerySection } from './components/GallerySection';
import { LightboxModal } from './components/LightboxModal';
import { PricingSection } from './components/PricingSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { AdminDashboard } from './components/admin/AdminDashboard';

const INITIAL_PUBLIC_SITE: PublicSitePayload = {
  heroImage: INITIAL_PORTFOLIO_CONFIG.heroImage,
  heroDetailImage: INITIAL_PORTFOLIO_CONFIG.heroDetailImage,
  settings: INITIAL_PORTFOLIO_CONFIG.settings,
  gallery: INITIAL_PORTFOLIO_CONFIG.gallery,
  services: [],
  reviews: [],
  pricingMeta: {
    hasPublishedServices: false,
    unpublishedReferenceCount: INITIAL_PORTFOLIO_CONFIG.pricing.length,
  },
};

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.startsWith('/admin');
}

function upsertMetaTag(
  selectorAttr: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${selectorAttr}="${attrValue}"]`
  );
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(selectorAttr, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export default function App() {
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() => isAdminPath());
  const [siteData, setSiteData] = useState<PublicSitePayload>(INITIAL_PUBLIC_SITE);
  const [activeFilter, setActiveFilter] = useState<GalleryFilter>('All');
  const [lightboxItemId, setLightboxItemId] = useState<string | null>(null);

  // Admin auth token held strictly in React memory (never persisted in localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse>({
    needsSetup: false,
    envManaged: false,
    authenticated: false,
    adminEmail: null,
  });

  const loadPublicData = useCallback(async () => {
    try {
      const payload = await fetchPublicSite();
      setSiteData(payload);
    } catch {
      // Keep fallback render cleanly if network hiccups
    }
  }, []);

  const refreshAuthStatus = useCallback(async (token: string | null) => {
    try {
      const status = await fetchAuthStatus(token);
      setAuthStatus(status);
      if (token && !status.authenticated) {
        setAuthToken(null);
        setAdminEmail('');
      }
    } catch {
      // Ignore transient check errors
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const title = siteData.settings.seoTitle?.trim() || INITIAL_PORTFOLIO_CONFIG.settings.seoTitle;
    const description =
      siteData.settings.seoDescription?.trim() || INITIAL_PORTFOLIO_CONFIG.settings.seoDescription;

    document.title = title;
    upsertMetaTag('name', 'description', description);
    upsertMetaTag('property', 'og:title', title);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('name', 'twitter:title', title);
    upsertMetaTag('name', 'twitter:description', description);
  }, [siteData.settings.seoTitle, siteData.settings.seoDescription]);

  useEffect(() => {
    if (routeIsAdmin) {
      refreshAuthStatus(authToken);
    }
  }, [routeIsAdmin, authToken, refreshAuthStatus]);

  useEffect(() => {
    const handlePopState = () => {
      setRouteIsAdmin(isAdminPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (target: '/' | '/admin') => {
    if (typeof window !== 'undefined' && window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setRouteIsAdmin(target === '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAuthenticated = (token: string, email: string) => {
    setAuthToken(token);
    setAdminEmail(email);
    setAuthStatus((prev) => ({ ...prev, needsSetup: false, authenticated: true, adminEmail: email }));
  };

  const handleLogout = async () => {
    await logoutAdmin(authToken);
    setAuthToken(null);
    setAdminEmail('');
    await refreshAuthStatus(null);
  };

  if (routeIsAdmin) {
    if (authToken && authStatus.authenticated) {
      return (
        <AdminDashboard
          token={authToken}
          adminEmail={adminEmail || authStatus.adminEmail || 'Admin'}
          onLogout={handleLogout}
          onViewPublicSite={() => navigateTo('/')}
          onPublicDataChanged={loadPublicData}
        />
      );
    }

    return (
      <AdminLoginView
        brandName={siteData.settings.brandName}
        logoUrl={siteData.settings.logoUrl}
        authStatus={authStatus}
        onAuthenticated={handleAuthenticated}
        onBackToSite={() => navigateTo('/')}
      />
    );
  }

  const filteredGallery =
    activeFilter === 'All'
      ? siteData.gallery
      : siteData.gallery.filter((item) => item.category === activeFilter);
  const currentLightboxIndex = lightboxItemId
    ? filteredGallery.findIndex((item) => item.id === lightboxItemId)
    : -1;

  const handleSelectGalleryItem = (item: GalleryItem) => {
    setLightboxItemId(item.id);
  };

  const handleNavigateLightbox = (direction: 'prev' | 'next') => {
    if (currentLightboxIndex < 0) return;
    const nextIndex = getNextLightboxIndex(
      currentLightboxIndex,
      filteredGallery.length,
      direction
    );
    if (nextIndex >= 0 && filteredGallery[nextIndex]) {
      setLightboxItemId(filteredGallery[nextIndex].id);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-ink">
      <Navbar
        brandName={siteData.settings.brandName}
        logoUrl={siteData.settings.logoUrl}
        instagramUsername={siteData.settings.instagramUsername || siteData.settings.instagramUrl}
      />

      <main className="flex-1">
        <HeroSection
          brandName={siteData.settings.brandName}
          logoUrl={siteData.settings.logoUrl}
          heroImage={siteData.heroImage}
          instagramUsername={siteData.settings.instagramUsername || siteData.settings.instagramUrl}
        />

        <AboutSection
          brandName={siteData.settings.brandName}
          aboutTagline={siteData.settings.aboutTagline}
          aboutHeading={siteData.settings.aboutHeading}
          aboutParagraphs={siteData.settings.aboutParagraphs}
          aboutImage={siteData.settings.aboutImage}
        />

        <GallerySection
          items={siteData.gallery}
          activeFilter={activeFilter}
          onFilterChange={(filter) => {
            setActiveFilter(filter);
            setLightboxItemId(null);
          }}
          onSelectItem={handleSelectGalleryItem}
        />

        <PricingSection
          tiers={siteData.services}
          instagramUsername={siteData.settings.instagramUsername || siteData.settings.instagramUrl}
          unpublishedCount={siteData.pricingMeta.unpublishedReferenceCount}
          onNavigateAdmin={() => navigateTo('/admin')}
        />

        <ReviewsSection brandName={siteData.settings.brandName} reviews={siteData.reviews} />

        <ContactSection
          settings={siteData.settings}
          onNavigateAdmin={() => navigateTo('/admin')}
        />
      </main>

      <Footer settings={siteData.settings} onNavigateAdmin={() => navigateTo('/admin')} />

      <ScrollToTopButton hidden={currentLightboxIndex >= 0} />

      {currentLightboxIndex >= 0 && (
        <LightboxModal
          items={filteredGallery}
          currentIndex={currentLightboxIndex}
          instagramUsername={siteData.settings.instagramUsername || siteData.settings.instagramUrl}
          onClose={() => setLightboxItemId(null)}
          onNavigate={handleNavigateLightbox}
        />
      )}
    </div>
  );
}
