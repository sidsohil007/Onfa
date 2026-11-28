import { Instagram, Lock, Sparkles } from 'lucide-react';
import { PricingTier } from '../data/portfolioConfig';
import { buildInstagramUrl, normalizeInstagramUsername } from '../utils/portfolioUtils';
import { MehendiIllustration } from './MandalaMotif';
import { RevealSection } from './RevealSection';

interface PricingSectionProps {
  tiers: PricingTier[];
  instagramUsername: string;
  unpublishedCount?: number;
  onNavigateAdmin: () => void;
}

export function PricingSection({
  tiers,
  instagramUsername,
  unpublishedCount = 0,
  onNavigateAdmin,
}: PricingSectionProps) {
  const instagramUrl = buildInstagramUrl(instagramUsername);
  const cleanHandle = normalizeInstagramUsername(instagramUsername);

  return (
    <section
      id="pricing"
      className="bg-beige/75 bg-silk-texture py-16 sm:py-24 border-y border-gold/25"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <p className="font-script text-2xl sm:text-3xl text-maroon mb-1">
            Bridal &amp; Festive Collections
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-ink [text-wrap:balance]">
            Mehendi Services &amp; Packages
          </h2>
          <p className="mt-3 text-base text-brown max-w-2xl">
            Explore curated packages crafted for bridal celebrations, engagements, festive
            gatherings, and intimate occasions.
          </p>
        </div>

        {tiers.length === 0 ? (
          <div className="rounded-2xl bg-gradient-to-b from-[#650D26] to-[#4A0718] text-cream border-2 border-gold/70 p-8 sm:p-10 shadow-[0_8px_28px_rgba(74,7,24,0.16)] max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-gold-light">
              Studio Rate Card · Pending Owner Confirmation
            </p>
            <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-cream">
              Custom Mehendi Packages &amp; Personalized Quotations
            </h3>
            <p className="mt-3 text-sm sm:text-base text-cream/90 leading-relaxed">
              {unpublishedCount > 0
                ? 'Studio pricing packages are currently awaiting final confirmation by Mandy Art. Please enquire directly for a tailored quotation based on your ceremony, design coverage, and event date.'
                : 'Please reach out directly for custom bridal, engagement, or guest Mehendi pricing tailored to your celebration.'}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              {instagramUrl ? (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-medium tracking-wider bg-gold text-maroon-dark rounded-md hover:bg-gold-light transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4" aria-hidden="true" />
                  <span>ENQUIRE ON INSTAGRAM</span>
                </a>
              ) : (
                <a
                  href="#contact"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-medium tracking-wider bg-gold text-maroon-dark rounded-md hover:bg-gold-light transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4" aria-hidden="true" />
                  <span>ENQUIRE ON INSTAGRAM</span>
                </a>
              )}

              <button
                type="button"
                onClick={onNavigateAdmin}
                className="inline-flex items-center gap-1.5 text-xs text-gold-light hover:text-cream underline underline-offset-4 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Studio Owner? Confirm &amp; publish prices in Admin</span>
              </button>
            </div>
          </div>
        ) : (
          <RevealSection>
            <div
              data-testid="pricing-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {tiers.map((tier) => {
                const isBridal = Boolean(tier.isBridalHighlight);
                return (
                  <article
                    key={tier.id}
                    data-bridal={isBridal ? 'true' : 'false'}
                    className={`flex flex-col justify-between rounded-2xl p-6 sm:p-7 transition-all duration-200 hover:-translate-y-1 ${
                      isBridal
                        ? 'bg-gradient-to-b from-[#650D26] to-[#4A0718] text-cream border-2 border-gold/75 shadow-[0_8px_28px_rgba(74,7,24,0.16)]'
                        : 'bg-cream-soft text-ink border border-beige-deep hover:border-gold/65 shadow-[0_2px_14px_rgba(74,7,24,0.04)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-medium tracking-wide ${
                              isBridal ? 'text-gold-light' : 'text-maroon'
                            }`}
                          >
                            {isBridal ? 'Featured Signature' : tier.category}
                          </p>
                          <h3
                            className={`mt-1.5 font-display text-2xl font-semibold leading-snug ${
                              isBridal ? 'text-cream' : 'text-ink'
                            }`}
                          >
                            {tier.name}
                          </h3>
                        </div>

                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                            isBridal
                              ? 'bg-maroon-dark/70 border-gold/55 text-gold-light'
                              : 'bg-beige/75 border-gold/40 text-maroon'
                          }`}
                        >
                          <MehendiIllustration motif={tier.motif} className="w-8 h-8" />
                        </div>
                      </div>

                      <div
                        className={`mt-5 pt-5 border-t ${
                          isBridal ? 'border-gold/30' : 'border-beige-deep'
                        }`}
                      >
                        <p
                          className={`font-display text-3xl font-semibold tabular-nums ${
                            isBridal ? 'text-gold-light' : 'text-maroon'
                          }`}
                        >
                          {tier.priceLabel}
                        </p>
                        {tier.duration && (
                          <p
                            className={`mt-1.5 text-xs font-medium ${
                              isBridal ? 'text-cream/85' : 'text-brown'
                            }`}
                          >
                            Estimated duration: {tier.duration}
                          </p>
                        )}
                      </div>

                      <p
                        className={`mt-4 text-sm leading-relaxed ${
                          isBridal ? 'text-cream/90' : 'text-brown'
                        }`}
                      >
                        {tier.description}
                      </p>
                    </div>

                    <div
                      className={`mt-7 pt-5 border-t space-y-3 ${
                        isBridal ? 'border-gold/30' : 'border-beige-deep/75'
                      }`}
                    >
                      {instagramUrl ? (
                        <a
                          href={instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Enquire on Instagram about ${tier.name} (@${cleanHandle})`}
                          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-medium tracking-wider rounded-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                            isBridal
                              ? 'bg-gold text-maroon-dark hover:bg-gold-light'
                              : 'bg-maroon text-cream hover:bg-maroon-dark'
                          }`}
                        >
                          <Instagram className="w-4 h-4" aria-hidden="true" />
                          <span>ENQUIRE ON INSTAGRAM</span>
                        </a>
                      ) : (
                        <a
                          href="#contact"
                          aria-label={`Enquire on Instagram about ${tier.name}`}
                          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-medium tracking-wider rounded-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                            isBridal
                              ? 'bg-gold text-maroon-dark hover:bg-gold-light'
                              : 'bg-maroon text-cream hover:bg-maroon-dark'
                          }`}
                        >
                          <Instagram className="w-4 h-4" aria-hidden="true" />
                          <span>ENQUIRE ON INSTAGRAM</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </RevealSection>
        )}

        {/* Required Pricing Note */}
        <div className="mt-10 pt-6 border-t border-gold/25 flex items-start gap-3 max-w-3xl">
          <Sparkles className="w-4 h-4 text-maroon shrink-0 mt-1" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-brown">
            Final prices may vary depending on design coverage, complexity, occasion, travel
            charges, and additional requirements. Please contact us for a personalized quotation.
          </p>
        </div>
      </div>
    </section>
  );
}
