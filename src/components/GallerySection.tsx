import { ZoomIn } from 'lucide-react';
import {
  GalleryFilter,
  GalleryItem,
  MEHENDI_CATEGORIES,
} from '../data/portfolioConfig';
import { filterGalleryItems } from '../utils/portfolioUtils';
import { SafeImage } from './SafeImage';

interface GallerySectionProps {
  items: GalleryItem[];
  activeFilter: GalleryFilter;
  onFilterChange: (filter: GalleryFilter) => void;
  onSelectItem: (item: GalleryItem) => void;
}

const FILTER_OPTIONS: GalleryFilter[] = ['All', ...MEHENDI_CATEGORIES];

export function GallerySection({
  items,
  activeFilter,
  onFilterChange,
  onSelectItem,
}: GallerySectionProps) {
  const filteredItems = filterGalleryItems(items, activeFilter);

  return (
    <section id="gallery" className="bg-cream py-16 sm:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="font-script text-2xl sm:text-3xl text-maroon mb-1">
            Curated Portfolio
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-ink [text-wrap:balance]">
            Mehendi Gallery Across Sacred Traditions
          </h2>
          <p className="mt-3 text-base text-brown max-w-2xl">
            Explore Bridal, Arabic, Traditional Indian, Rajasthani, Minimal, and Hands &amp; Feet
            Mehendi. Click any photograph to open the full-screen gallery viewer.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="group"
          aria-label="Filter mehendi designs by category"
          className="flex flex-wrap items-center gap-2 pb-8 border-b border-gold/25"
        >
          {FILTER_OPTIONS.map((category) => {
            const isActive = activeFilter === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(category)}
                className={`px-4 py-2.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                  isActive
                    ? 'bg-maroon text-cream border border-maroon'
                    : 'bg-beige/65 text-brown border border-transparent hover:bg-beige hover:text-maroon-dark'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        {filteredItems.length === 0 ? (
          <div className="py-16 text-center bg-cream-soft border border-beige-deep rounded-2xl mt-10 px-6">
            <p className="font-display text-2xl font-medium text-ink">
              No designs in {activeFilter} yet
            </p>
            <p className="mt-2 text-sm text-brown">
              View all portfolio pieces across Mandy Art&apos;s signature collections.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onFilterChange('All')}
                className="px-5 py-2.5 text-xs font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors"
              >
                Show All Designs
              </button>
            </div>
          </div>
        ) : (
          <div
            key={activeFilter}
            data-testid="gallery-grid"
            className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 animate-fade-up"
          >
            {filteredItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                aria-label={`View ${item.title} (${item.category})`}
                className="group text-left bg-cream-soft border border-beige-deep hover:border-gold/75 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1 shadow-[0_2px_14px_rgba(74,7,24,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-beige">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.alt}
                    title={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#4A0718]/65 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-end p-4"
                    aria-hidden="true"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cream">
                      <ZoomIn className="w-3.5 h-3.5 text-gold-light" />
                      <span>Open Full View</span>
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-brown">
                    <span className="font-medium text-maroon">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.applicationTime}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-2xl font-semibold text-ink leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-brown line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
