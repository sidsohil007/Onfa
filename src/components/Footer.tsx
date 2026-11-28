import { Instagram, Lock, MapPin } from 'lucide-react';
import { SiteSettings } from '../data/portfolioConfig';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  normalizeInstagramUsername,
} from '../utils/portfolioUtils';
import { BrandLogo } from './MandalaMotif';

interface FooterProps {
  settings: SiteSettings;
  onNavigateAdmin: () => void;
}

export function Footer({ settings, onNavigateAdmin }: FooterProps) {
  const instagramUrl = buildInstagramUrl(settings.instagramUsername || settings.instagramUrl);
  const cleanHandle = normalizeInstagramUsername(
    settings.instagramUsername || settings.instagramUrl
  );
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#340410] text-cream border-t border-gold/30 py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-gold/20">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <a href="#home" className="inline-flex items-center gap-3">
              <BrandLogo
                logoUrl={settings.logoUrl}
                brandName={settings.brandName}
                className="w-8 h-8 text-gold shrink-0"
              />
              <span className="font-display text-3xl font-semibold text-cream">
                {settings.brandName}
              </span>
            </a>
            <p className="font-script text-2xl text-gold-light">
              Celebrating Indian Traditions Through Mehendi
            </p>
            <p className="text-xs leading-relaxed text-cream/75 max-w-sm">
              Handcrafted organic Indian bridal, Rajasthani, Arabic, and minimal henna artistry
              designed for timeless celebrations.
            </p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3">
            <p className="text-xs font-medium tracking-wider text-gold-light mb-4">
              Explore
            </p>
            <nav aria-label="Footer navigation" className="flex flex-col gap-2.5 text-sm text-cream/85">
              <a href="#home" className="hover:text-gold-light transition-colors w-fit">
                Home
              </a>
              <a href="#about" className="hover:text-gold-light transition-colors w-fit">
                About
              </a>
              <a href="#gallery" className="hover:text-gold-light transition-colors w-fit">
                Mehendi Gallery
              </a>
              <a href="#pricing" className="hover:text-gold-light transition-colors w-fit">
                Price List
              </a>
              <a href="#reviews" className="hover:text-gold-light transition-colors w-fit">
                Reviews
              </a>
              <a href="#contact" className="hover:text-gold-light transition-colors w-fit">
                Contact
              </a>
            </nav>
          </div>

          {/* Contact & Social Column */}
          <div className="md:col-span-4 space-y-4">
            <p className="text-xs font-medium tracking-wider text-gold-light">
              Connect &amp; Studio Info
            </p>

            <div className="flex items-start gap-2.5 text-sm text-cream/85">
              <MapPin className="w-4 h-4 text-gold-light shrink-0 mt-0.5" aria-hidden="true" />
              <span>{settings.serviceLocation}</span>
            </div>

            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-maroon text-cream border border-gold/45 rounded-md hover:bg-maroon-soft transition-colors"
              >
                <Instagram className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>Instagram · @{cleanHandle}</span>
              </a>
            ) : (
              <a
                href="#contact"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-maroon text-cream border border-gold/45 rounded-md hover:bg-maroon-soft transition-colors"
              >
                <Instagram className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>Book via Contact</span>
              </a>
            )}

            {whatsappUrl && (
              <p className="text-xs text-cream/80">
                WhatsApp:{' '}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-gold-light"
                >
                  {settings.whatsappNumber}
                </a>
              </p>
            )}
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream/70">
          <p>
            © {currentYear} {settings.brandName}. All rights reserved.
          </p>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              onNavigateAdmin();
            }}
            className="inline-flex items-center gap-1.5 text-gold-light hover:text-cream underline underline-offset-4 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin Login</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
