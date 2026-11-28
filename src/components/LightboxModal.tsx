import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Instagram, X } from 'lucide-react';
import { GalleryItem } from '../data/portfolioConfig';
import { buildInstagramUrl } from '../utils/portfolioUtils';
import { SafeImage } from './SafeImage';

interface LightboxModalProps {
  items: GalleryItem[];
  currentIndex: number;
  instagramUsername: string;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
}

export function LightboxModal({
  items,
  currentIndex,
  instagramUsername,
  onClose,
  onNavigate,
}: LightboxModalProps) {
  const item = items[currentIndex];
  const instagramUrl = buildInstagramUrl(instagramUsername);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft' && items.length > 1) {
        onNavigate('prev');
      } else if (event.key === 'ArrowRight' && items.length > 1) {
        onNavigate('next');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, items.length, onClose, onNavigate]);

  if (!item) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full-screen gallery viewer: ${item.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#28040D]/95 backdrop-blur-md p-3 sm:p-6 lg:p-10"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl max-h-[92vh] bg-cream rounded-2xl overflow-hidden border border-gold/45 shadow-2xl grid grid-cols-1 lg:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lightbox"
          className="absolute top-3 right-3 z-20 inline-flex items-center justify-center w-10 h-10 rounded-full bg-cream/95 text-maroon-dark border border-gold/45 hover:bg-beige transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Full-Resolution Artwork Stage */}
        <div className="lg:col-span-8 relative bg-[#1E030A] flex items-center justify-center min-h-[20rem] sm:min-h-[30rem] lg:min-h-[38rem]">
          <SafeImage
            src={item.imageUrl}
            alt={item.alt}
            title={item.title}
            loading="eager"
            className="w-full h-full max-h-[65vh] lg:max-h-[88vh] object-contain"
          />

          {items.length > 1 && (
            <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex items-center justify-between pointer-events-none">
              <button
                type="button"
                onClick={() => onNavigate('prev')}
                aria-label="Previous design"
                className="pointer-events-auto inline-flex items-center justify-center w-11 h-11 rounded-full bg-cream/90 text-maroon-dark border border-gold/50 hover:bg-cream transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('next')}
                aria-label="Next design"
                className="pointer-events-auto inline-flex items-center justify-center w-11 h-11 rounded-full bg-cream/90 text-maroon-dark border border-gold/50 hover:bg-cream transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Details Panel */}
        <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between bg-cream-soft overflow-y-auto">
          <div>
            <div className="flex items-center gap-2 text-xs text-brown pr-10">
              <span className="font-medium text-maroon">{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {currentIndex + 1} of {items.length}
              </span>
            </div>

            <h3 className="mt-3 font-display text-3xl font-semibold text-ink leading-tight">
              {item.title}
            </h3>

            <p className="mt-4 text-sm sm:text-base leading-relaxed text-brown">
              {item.description}
            </p>

            <div className="mt-6 pt-5 border-t border-beige-deep">
              <p className="text-xs tracking-wide text-maroon font-medium">
                Estimated Application Time
              </p>
              <p className="mt-1 text-sm font-medium text-ink">{item.applicationTime}</p>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-beige-deep flex flex-col gap-3">
            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <Instagram className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>Inquire About This Design</span>
              </a>
            ) : (
              <a
                href="#contact"
                onClick={onClose}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <Instagram className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>Inquire via Contact Section</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
