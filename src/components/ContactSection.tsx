import { Instagram, Lock, MapPin, MessageCircle } from 'lucide-react';
import { SiteSettings } from '../data/portfolioConfig';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  normalizeInstagramUsername,
} from '../utils/portfolioUtils';
import { MandalaMotif } from './MandalaMotif';
import { RevealSection } from './RevealSection';

interface ContactSectionProps {
  settings: SiteSettings;
  onNavigateAdmin: () => void;
}

export function ContactSection({ settings, onNavigateAdmin }: ContactSectionProps) {
  const instagramUrl = buildInstagramUrl(settings.instagramUsername || settings.instagramUrl);
  const cleanHandle = normalizeInstagramUsername(
    settings.instagramUsername || settings.instagramUrl
  );
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.brandName}, I would love to inquire about a Mehendi booking.`
  );

  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-maroon-dark bg-burgundy-lattice text-cream py-16 sm:py-24"
    >
      <MandalaMotif
        variant="medallion"
        className="pointer-events-none hidden lg:block absolute -bottom-24 -left-24 w-96 h-96 text-gold/15"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealSection className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Primary Instagram Contact Column */}
          <div className="lg:col-span-7">
            <p className="font-script text-2xl sm:text-3xl text-gold-light mb-1">
              Bookings &amp; Inquiries
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-cream leading-tight [text-wrap:balance]">
              {settings.contactHeading}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-cream/85 max-w-xl">
              {settings.contactDescription}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {instagramUrl ? (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="primary-instagram-link"
                  className="inline-flex items-center justify-center gap-3 px-7 py-4 text-sm sm:text-base font-medium bg-gold text-maroon-dark rounded-md hover:bg-gold-light transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream"
                >
                  <Instagram className="w-5 h-5" aria-hidden="true" />
                  <span>Message @{cleanHandle} on Instagram</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  data-testid="setup-instagram-button"
                  className="inline-flex items-center justify-center gap-3 px-7 py-4 text-sm sm:text-base font-medium bg-gold text-maroon-dark rounded-md hover:bg-gold-light transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Studio Admin: Connect Instagram</span>
                </button>
              )}

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-4 text-sm font-medium border border-gold/60 text-cream rounded-md hover:bg-maroon transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-light"
                >
                  <MessageCircle className="w-4 h-4 text-gold-light" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {/* Studio Details Card */}
          <div className="lg:col-span-5 bg-maroon/75 border border-gold/40 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs tracking-wide text-gold-light font-medium">
                Instagram Profile
              </p>
              {instagramUrl ? (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block font-display text-2xl font-semibold text-cream hover:text-gold-light underline underline-offset-4 transition-colors"
                >
                  @{cleanHandle}
                </a>
              ) : (
                <p className="mt-1 font-display text-xl font-medium text-cream/85">
                  Instagram Handle Pending Studio Update
                </p>
              )}
            </div>

            <div className="pt-5 border-t border-gold/25 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gold-light shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs tracking-wide text-gold-light font-medium">
                    Service Location &amp; Availability
                  </p>
                  <p className="mt-1 text-sm text-cream/90 leading-relaxed">
                    {settings.serviceLocation}
                  </p>
                  <p className="mt-1.5 text-xs text-cream/75 leading-relaxed">
                    {settings.availabilityNote}
                  </p>
                </div>
              </div>

              {whatsappUrl && (
                <div className="pt-4 border-t border-gold/25 flex items-start gap-3">
                  <MessageCircle
                    className="w-4 h-4 text-gold-light shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs tracking-wide text-gold-light font-medium">
                      WhatsApp Inquiries
                    </p>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-sm text-cream hover:text-gold-light underline underline-offset-4"
                    >
                      {settings.whatsappNumber}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
