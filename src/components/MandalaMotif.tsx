import { PricingMotif } from '../data/portfolioConfig';

interface BrandCrestProps {
  className?: string;
}

export function BrandCrest({ className = 'w-8 h-8' }: BrandCrestProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
      <circle cx="20" cy="20" r="14.5" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 2" />
      <path
        d="M20 7C22.8 12.2 22.8 17 20 21.5C17.2 17 17.2 12.2 20 7Z"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M20 21.5C14.8 19.6 11.4 15.6 12 10.6C16.2 12 19 16 20 21.5Z"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <path
        d="M20 21.5C25.2 19.6 28.6 15.6 28 10.6C23.8 12 21 16 20 21.5Z"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <path
        d="M11 26.5C15.5 24 24.5 24 29 26.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="29.5" r="1.8" fill="currentColor" />
      <circle cx="14.5" cy="28.8" r="1.1" fill="currentColor" fillOpacity="0.7" />
      <circle cx="25.5" cy="28.8" r="1.1" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

interface BrandLogoProps {
  logoUrl?: string;
  brandName: string;
  className?: string;
}

export function BrandLogo({ logoUrl, brandName, className = 'w-8 h-8' }: BrandLogoProps) {
  if (logoUrl && logoUrl.trim()) {
    return (
      <img
        src={logoUrl}
        alt={`${brandName} logo`}
        className={`${className} object-cover rounded-full border border-gold/50 shrink-0`}
      />
    );
  }
  return <BrandCrest className={className} />;
}

interface MandalaMotifProps {
  className?: string;
  variant?: 'divider' | 'medallion';
}

export function MandalaMotif({ className = '', variant = 'medallion' }: MandalaMotifProps) {
  if (variant === 'divider') {
    return (
      <div className={`flex items-center justify-center gap-4 ${className}`} aria-hidden="true">
        <span className="h-px flex-1 max-w-28 bg-gradient-to-r from-transparent to-gold/55" />
        <svg
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="text-gold shrink-0"
        >
          <circle cx="18" cy="18" r="3.2" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M18 3.5C20.4 8.2 20.4 11.4 18 14.2C15.6 11.4 15.6 8.2 18 3.5Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path
            d="M18 32.5C20.4 27.8 20.4 24.6 18 21.8C15.6 24.6 15.6 27.8 18 32.5Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path
            d="M3.5 18C8.2 15.6 11.4 15.6 14.2 18C11.4 20.4 8.2 20.4 3.5 18Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path
            d="M32.5 18C27.8 15.6 24.6 15.6 21.8 18C24.6 20.4 27.8 20.4 32.5 18Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <circle cx="18" cy="18" r="12" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 2.5" />
        </svg>
        <span className="h-px flex-1 max-w-28 bg-gradient-to-l from-transparent to-gold/55" />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="100" cy="100" r="94" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 4" />
      <circle cx="100" cy="100" r="76" stroke="currentColor" strokeWidth="0.85" />
      <circle cx="100" cy="100" r="52" stroke="currentColor" strokeWidth="0.75" />
      <circle cx="100" cy="100" r="24" stroke="currentColor" strokeWidth="1" />
      <circle cx="100" cy="100" r="6" fill="currentColor" fillOpacity="0.35" />
      {Array.from({ length: 12 }).map((_, index) => {
        const angle = index * 30;
        return (
          <g key={angle} transform={`rotate(${angle} 100 100)`}>
            <path
              d="M100 24C106 38 106 46 100 52C94 46 94 38 100 24Z"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <path
              d="M100 54C105 64 105 70 100 76C95 70 95 64 100 54Z"
              stroke="currentColor"
              strokeWidth="0.8"
            />
            <circle cx="100" cy="14" r="2" fill="currentColor" fillOpacity="0.55" />
          </g>
        );
      })}
    </svg>
  );
}

interface MehendiIllustrationProps {
  motif: PricingMotif;
  className?: string;
}

export function MehendiIllustration({ motif, className = '' }: MehendiIllustrationProps) {
  switch (motif) {
    case 'arabic-vine':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 38C15 28 23 20 38 10"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M18 28C13 25 12 20 16 17C20 19 21 24 18 28Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M27 20C30 15 35 15 37 19C35 23 30 24 27 20Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="24" cy="24" r="2.2" fill="currentColor" fillOpacity="0.45" />
          <circle cx="38" cy="10" r="1.6" fill="currentColor" />
          <circle cx="14" cy="34" r="1.4" stroke="currentColor" strokeWidth="1" />
        </svg>
      );

    case 'rajasthani-peacock':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 36C12 25 22 18 32 14C34 19 31 27 22 33"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M26 20C28 14 33 11 38 13C37 18 33 22 28 24"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="23" cy="25" r="5" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 2" />
          <circle cx="14" cy="16" r="2" stroke="currentColor" strokeWidth="1.1" />
          <path d="M16 15L20 18" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="38" cy="13" r="1.5" fill="currentColor" />
        </svg>
      );

    case 'bridal-lotus':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 9C28 16 28 23 24 29C20 23 20 16 24 9Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M24 29C17 26 12 20 13 13C18 15 22 21 24 29Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M24 29C31 26 36 20 35 13C30 15 26 21 24 29Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M11 33C17 31 31 31 37 33"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="24" cy="37" r="2" fill="currentColor" fillOpacity="0.6" />
          <circle cx="17" cy="36.5" r="1.3" fill="currentColor" fillOpacity="0.45" />
          <circle cx="31" cy="36.5" r="1.3" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );

    case 'bridal-palace':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M11 37V22C11 16 17 12 24 8C31 12 37 16 37 22V37"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M16 37V25C16 21 19 18 24 15C29 18 32 21 32 25V37"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <circle cx="24" cy="25" r="3.5" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <path d="M9 37H39" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'bridal-mandala':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2.5 2.5" />
          <circle cx="24" cy="24" r="10" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="3.5" stroke="currentColor" strokeWidth="1.2" />
          <path d="M24 9V14M24 34V39M9 24H14M34 24H39" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="24" cy="24" r="1.5" fill="currentColor" />
        </svg>
      );

    case 'event-paisley':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M27 11C19 11 13 17 13 25C13 31 18 36 24 36C31 36 35 30 33 24C31 19 26 18 24 22C22 25 25 28 28 26"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="19" cy="25" r="1.5" fill="currentColor" fillOpacity="0.6" />
          <circle cx="33" cy="14" r="1.5" stroke="currentColor" strokeWidth="1" />
          <circle cx="37" cy="19" r="1.2" fill="currentColor" fillOpacity="0.5" />
        </svg>
      );
  }
}
