import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Sparkles, Star, Upload, X } from 'lucide-react';
import { CustomerReview } from '../data/portfolioConfig';
import { submitPublicReview } from '../services/api';
import {
  formatShortDate,
  validateReviewInput,
  validateUploadFileMeta,
} from '../utils/portfolioUtils';
import { RevealSection } from './RevealSection';
import { SafeImage } from './SafeImage';

interface ReviewsSectionProps {
  brandName: string;
  reviews: CustomerReview[];
}

export function ReviewsSection({ brandName, reviews }: ReviewsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [thankYouMessage, setThankYouMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  const resetModalState = () => {
    setCustomerName('');
    setRating(5);
    setReviewText('');
    setPhotoFile(null);
    setFormError(null);
    setThankYouMessage(null);
  };

  const handleOpenModal = () => {
    resetModalState();
    setModalOpen(true);
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateUploadFileMeta(file, 3 * 1024 * 1024);
    if (!validation.valid) {
      setFormError(validation.error ?? 'Invalid review photo.');
      e.target.value = '';
      return;
    }
    setFormError(null);
    setPhotoFile(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateReviewInput({ customerName, rating, reviewText });
    if (!check.valid) {
      setFormError(check.error ?? 'Please review the form fields.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const result = await submitPublicReview({
        customerName: customerName.trim(),
        rating,
        reviewText: reviewText.trim(),
        photoFile,
      });
      setThankYouMessage(result.message);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit review right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="bg-cream py-16 sm:py-24 border-b border-gold/25">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="font-script text-2xl sm:text-3xl text-maroon mb-1">
              Cherished Experiences
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-ink [text-wrap:balance]">
              Client Stories &amp; Reviews
            </h2>
            <p className="mt-3 text-base text-brown max-w-2xl">
              Reflections shared by brides and families after celebrating with {brandName}. Every
              submitted review is verified before appearing here.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            className="self-start md:self-auto inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <MessageSquarePlus className="w-4 h-4 text-gold-light" aria-hidden="true" />
            <span>Write a Review</span>
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-cream-soft border border-gold/35 rounded-2xl p-8 sm:p-12 text-center">
            <p className="font-display text-2xl font-semibold text-ink">
              Share Your Celebration Story
            </p>
            <p className="mt-2 text-sm sm:text-base text-brown max-w-xl mx-auto">
              Had your bridal or festive Mehendi crafted by {brandName}? Leave an honest rating and
              note—approved stories appear right here for future brides.
            </p>
            <button
              type="button"
              onClick={handleOpenModal}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-medium border border-maroon/40 text-maroon bg-cream rounded-md hover:bg-beige/70 transition-colors"
            >
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              <span>Write the First Review</span>
            </button>
          </div>
        ) : (
          <RevealSection>
            <div
              data-testid="public-reviews-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className={`flex flex-col justify-between rounded-2xl p-6 transition-all ${
                    review.isFeatured
                      ? 'bg-cream-soft border-2 border-gold/80 shadow-[0_6px_22px_rgba(74,7,24,0.07)]'
                      : 'bg-cream-soft border border-beige-deep shadow-[0_2px_12px_rgba(74,7,24,0.03)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className="inline-flex items-center gap-1"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= review.rating
                                ? 'fill-gold text-gold'
                                : 'text-beige-deep'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      {review.isFeatured && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-maroon">
                          <Sparkles className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      )}
                    </div>

                    <p className="mt-4 text-sm sm:text-base leading-relaxed text-brown">
                      &ldquo;{review.reviewText}&rdquo;
                    </p>

                    {review.photoUrl && (
                      <div className="mt-4 aspect-[16/10] w-full rounded-xl overflow-hidden border border-beige-deep bg-beige">
                        <SafeImage
                          src={review.photoUrl}
                          alt={`Mehendi photo shared by ${review.customerName}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-beige-deep/75 flex items-center justify-between gap-2 text-xs">
                    <span className="font-display text-lg font-semibold text-ink">
                      {review.customerName}
                    </span>
                    <span className="text-brown/80">{formatShortDate(review.createdAt)}</span>
                  </div>
                </article>
              ))}
            </div>
          </RevealSection>
        )}
      </div>

      {/* Write a Review Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Write a customer review"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 backdrop-blur-sm p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-cream rounded-2xl border border-gold/50 shadow-2xl p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-beige-deep">
              <div>
                <p className="font-script text-2xl text-maroon">Share Your Experience</p>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                  Review {brandName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close review form"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full text-brown hover:bg-beige transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {thankYouMessage ? (
              <div className="py-8 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-maroon mx-auto" aria-hidden="true" />
                <h4 className="font-display text-2xl font-semibold text-ink">
                  Thank You for Your Review
                </h4>
                <p className="text-sm sm:text-base text-brown leading-relaxed">
                  {thankYouMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="mt-2 px-6 py-3 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors"
                >
                  Back to Website
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="review-customer-name"
                    className="block text-xs font-medium uppercase tracking-wider text-brown mb-1.5"
                  >
                    Your Name
                  </label>
                  <input
                    id="review-customer-name"
                    type="text"
                    required
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Priya Patel"
                    className="w-full px-3.5 py-2.5 text-sm bg-cream-soft border border-beige-deep rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium uppercase tracking-wider text-brown mb-2">
                    Your Rating ({rating} of 5 Stars)
                  </span>
                  <div className="flex items-center gap-2" role="group" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const active = starValue <= rating;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => setRating(starValue)}
                          aria-label={`Rate ${starValue} star${starValue > 1 ? 's' : ''}`}
                          aria-pressed={rating === starValue}
                          className="w-11 h-11 rounded-md border border-beige-deep bg-cream-soft flex items-center justify-center hover:border-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              active ? 'fill-gold text-gold' : 'text-brown/40'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-text"
                    className="block text-xs font-medium uppercase tracking-wider text-brown mb-1.5"
                  >
                    Your Review
                  </label>
                  <textarea
                    id="review-text"
                    required
                    rows={4}
                    maxLength={1000}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share what you loved about the Mehendi design, stain richness, or experience..."
                    className="w-full px-3.5 py-2.5 text-sm bg-cream-soft border border-beige-deep rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-brown mb-1.5">
                    Optional Mehendi Photo (JPG, PNG, WebP · max 3 MB)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-maroon/35 text-maroon bg-cream-soft rounded-md hover:bg-beige/60 cursor-pointer">
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>{photoFile ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="sr-only"
                        onChange={handlePhotoChange}
                      />
                    </label>
                    {photoFile && (
                      <button
                        type="button"
                        onClick={() => setPhotoFile(null)}
                        className="text-xs text-brown hover:text-maroon underline underline-offset-4"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                  {photoPreviewUrl && (
                    <div className="mt-3 w-36 h-24 rounded-lg overflow-hidden border border-beige-deep">
                      <img
                        src={photoPreviewUrl}
                        alt="Selected review photo preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-maroon bg-beige/60 p-3 rounded-md">
                    {formError}
                  </p>
                )}

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 text-xs font-medium text-brown hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 text-xs sm:text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
