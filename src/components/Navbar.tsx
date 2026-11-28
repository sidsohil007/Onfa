import { useState } from 'react';
import { Instagram, Menu, X } from 'lucide-react';
import { buildInstagramUrl, normalizeInstagramUsername } from '../utils/portfolioUtils';
import { BrandLogo } from './MandalaMotif';

interface NavbarProps {
  brandName: string;
  logoUrl?: string;
  instagramUsername: string;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Mehendi Gallery', href: '#gallery' },
  { label: 'Price List', href: '#pricing' },
  { label: 'Contact', href: '#contact' },
] as const;

export function Navbar({
  brandName,
  logoUrl,
  instagramUsername,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const instagramUrl = buildInstagramUrl(instagramUsername);
  const cleanHandle = normalizeInstagramUsername(instagramUsername);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-md border-b border-gold/30 shadow-[0_1px_12px_rgba(74,7,24,0.04)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <a
          href="#home"
          className="inline-flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-maroon-dark whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-sm"
        >
          <BrandLogo logoUrl={logoUrl} brandName={brandName} className="w-7 h-7 text-gold shrink-0" />
          <span>{brandName}</span>
        </a>

        {/* Zone 2: 5 single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-brown"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 hover:text-maroon transition-colors whitespace-nowrap shrink-0 after:absolute after:left-0 after:bottom-0 after:h-px after:w-0 after:bg-gold after:transition-all after:duration-200 hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {instagramUrl ? (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Contact ${brandName} on Instagram (@${cleanHandle})`}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wide bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <Instagram className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
              <span>Contact on Instagram</span>
            </a>
          ) : (
            <a
              href="#contact"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wide bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <Instagram className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
              <span>Contact on Instagram</span>
            </a>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-maroon-dark hover:bg-beige/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="lg:hidden bg-cream border-b border-gold/30 px-4 pb-6 pt-2 shadow-md"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-beige-deep/70">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleNavClick}
                className="py-3.5 text-base font-medium text-ink hover:text-maroon transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 pt-4 border-t border-beige-deep/70">
            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleNavClick}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors"
              >
                <Instagram className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>Contact on Instagram (@{cleanHandle})</span>
              </a>
            ) : (
              <a
                href="#contact"
                onClick={handleNavClick}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors"
              >
                <Instagram className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>Book via Contact Section</span>
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
