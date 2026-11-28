import { MandalaMotif } from './MandalaMotif';
import { RevealSection } from './RevealSection';
import { SafeImage } from './SafeImage';

interface AboutSectionProps {
  brandName: string;
  aboutTagline: string;
  aboutHeading: string;
  aboutParagraphs: string[];
  aboutImage: string;
}

export function AboutSection({
  brandName,
  aboutTagline,
  aboutHeading,
  aboutParagraphs,
  aboutImage,
}: AboutSectionProps) {
  return (
    <section id="about" className="bg-beige/75 bg-silk-texture py-16 sm:py-24 border-b border-gold/25">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealSection className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Artist Photograph */}
          <div className="lg:col-span-5 flex">
            <div className="relative w-full rounded-2xl overflow-hidden border border-gold/45 bg-cream p-3 shadow-sm">
              <div className="relative w-full h-96 sm:h-[30rem] lg:h-full rounded-xl overflow-hidden">
                <SafeImage
                  src={aboutImage}
                  alt={`${brandName} artist delicately applying organic mehendi with a traditional cone`}
                  title={`${brandName} — Mehendi Artist`}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          </div>

          {/* Personal Story & Philosophy */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="font-script text-2xl sm:text-3xl text-maroon mb-1">
              {aboutTagline}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-ink leading-tight [text-wrap:balance]">
              {aboutHeading}
            </h2>

            <div className="mt-6 space-y-4 text-base leading-relaxed text-brown">
              {aboutParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <MandalaMotif variant="divider" className="my-8 max-w-xs" />

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <dt className="text-xs tracking-wide text-maroon font-medium">
                  Signature Style
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold text-ink">
                  Fine Jaali &amp; Florals
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide text-maroon font-medium">
                  Paste Purity
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold text-ink">
                  100% Natural Henna
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide text-maroon font-medium">
                  Approach
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold text-ink">
                  Custom Hand-Drawn
                </dd>
              </div>
            </dl>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
