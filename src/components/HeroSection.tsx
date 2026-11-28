import { ArrowRight, CalendarHeart } from 'lucide-react';
import { BrandLogo, MandalaMotif } from './MandalaMotif';
import { SafeImage } from './SafeImage';
import { normalizeInstagramUsername } from '../utils/portfolioUtils';

interface HeroSectionProps {
  brandName: string;
  logoUrl?: string;
  heroImage: string;
  instagramUsername: string;
}

const CRAFT_PILLARS = [
  {
    title: '100% Organic Henna',
    detail: 'Triple-sifted Rajasthani henna blended fresh with pure essential oils for a deep natural stain.',
  },
  {
    title: 'Bridal Storytelling',
    detail: 'Bespoke motifs tailored around your ceremony, heirloom jewelry, and personal milestones.',
  },
  {
    title: 'Six Signature Styles',
    detail: 'From royal Marwari bridal to bold Arabic trails, traditional motifs, and modern minimalism.',
  },
  {
    title: 'Calm Studio & Travel',
    detail: 'Unhurried, meticulous application at your ceremony venue or by private appointment.',
  },
] as const;

export function HeroSection({
  brandName,
  logoUrl,
  heroImage,
  instagramUsername,
}: HeroSectionProps) {
  const cleanHandle = normalizeInstagramUsername(instagramUsername);

  return (
    <section id="home" className="bg-cream">
      {/* Cinematic Luxury Editorial Hero */}
      <div className="relative overflow-hidden bg-maroon-dark min-h-[34rem] sm:min-h-[38rem] lg:min-h-[42rem] flex items-center">
        {/* Full-Bleed Hero Bridal Mehendi Photograph */}
        <div className="absolute inset-0">
          <SafeImage
            src={heroImage}
            alt="Indian bride wearing antique gold bangles with dark mahogany bridal mehendi resting on deep burgundy silk"
            title="Mandy Art Luxury Bridal Mehendi"
            loading="eager"
            className="w-full h-full object-cover object-right lg:object-center"
          />
          {/* Measured gradient scrim for WCAG AAA contrast on left copy while illuminating bridal hands */}
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#4A0718]/90 via-[#4A0718]/78 to-[#4A0718]/88 lg:bg-gradient-to-r lg:from-[#4A0718] lg:via-[#4A0718]/82 lg:to-[#4A0718]/15"
            aria-hidden="true"
          />
        </div>

        {/* Subtle Decorative Mandala Filigree */}
        <MandalaMotif
          variant="medallion"
          className="pointer-events-none hidden lg:block absolute -top-20 -left-20 w-80 h-80 text-gold/15"
        />

        {/* Editorial Hero Content */}
        <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="max-w-xl animate-fade-up">
            <div className="inline-flex items-center gap-3 text-gold-light mb-4">
              <BrandLogo logoUrl={logoUrl} brandName={brandName} className="w-9 h-9 text-gold shrink-0" />
              <div className="h-5 w-px bg-gold/40" aria-hidden="true" />
              <span className="font-script text-2xl sm:text-3xl tracking-normal text-gold-light">
                {brandName} Atelier
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[4rem] font-semibold leading-[1.04] tracking-tight text-cream [text-wrap:balance]">
              Art That Tells a Story
            </h1>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-cream/90 max-w-lg">
              Celebrating Indian Traditions Through Beautiful Mehendi Art.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#gallery"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium bg-gold text-maroon-dark rounded-md hover:bg-gold-light transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream"
              >
                <span>Explore Gallery</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href="#contact"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium border border-gold/60 text-cream bg-maroon-dark/50 backdrop-blur-sm rounded-md hover:bg-maroon transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-light"
              >
                <CalendarHeart className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>Book Your Mehendi</span>
              </a>
            </div>

            <p className="mt-6 text-xs text-beige/85">
              {cleanHandle
                ? `Indian Bridal, Rajasthani & Festive Henna · Instagram @${cleanHandle}`
                : 'Indian Bridal, Rajasthani & Festive Henna · Direct Booking via Instagram'}
            </p>
          </div>
        </div>
      </div>

      {/* Craft Heritage Strip below Hero */}
      <div className="bg-cream bg-silk-texture border-b border-gold/25">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {CRAFT_PILLARS.map((pillar, idx) => (
            <div key={pillar.title} className="space-y-2">
              <p className="text-xs font-medium tracking-widest text-gold tabular-nums">
                0{idx + 1}.
              </p>
              <h2 className="font-display text-xl font-semibold text-maroon-dark">
                {pillar.title}
              </h2>
              <p className="text-sm leading-relaxed text-brown">{pillar.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
