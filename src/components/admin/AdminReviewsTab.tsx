import { useState } from 'react';
import { CheckCircle2, Sparkles, Star, Trash2, XCircle } from 'lucide-react';
import { CustomerReview, ReviewStatus } from '../../data/portfolioConfig';
import { deleteAdminReview, moderateAdminReview } from '../../services/api';
import { formatShortDate } from '../../utils/portfolioUtils';
import { SafeImage } from '../SafeImage';

interface AdminReviewsTabProps {
  token: string;
  reviews: CustomerReview[];
  onRefresh: () => Promise<void>;
}

type ReviewFilter = 'all' | ReviewStatus;

export function AdminReviewsTab({ token, reviews, onRefresh }: AdminReviewsTabProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const counts = {
    all: reviews.length,
    pending: reviews.filter((r) => r.status === 'pending').length,
    approved: reviews.filter((r) => r.status === 'approved').length,
    rejected: reviews.filter((r) => r.status === 'rejected').length,
  };

  const filtered = filter === 'all' ? reviews : reviews.filter((r) => r.status === filter);

  const handleModerate = async (
    id: string,
    updates: Partial<{ status: ReviewStatus; isFeatured: boolean }>,
    msg: string
  ) => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await moderateAdminReview(token, id, updates);
      await onRefresh();
      setNotice(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await deleteAdminReview(token, id);
      setConfirmDeleteId(null);
      await onRefresh();
      setNotice('Review permanently deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete review.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
          Manage Customer Reviews
        </h2>
        <p className="text-xs sm:text-sm text-brown mt-1">
          Submitted client reviews remain hidden from the public website until you approve them.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter reviews">
        {(
          [
            { id: 'all', label: `All (${counts.all})` },
            { id: 'pending', label: `Pending (${counts.pending})` },
            { id: 'approved', label: `Approved (${counts.approved})` },
            { id: 'rejected', label: `Rejected (${counts.rejected})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-11 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors ${
              filter === tab.id
                ? 'bg-maroon text-cream'
                : 'bg-cream-soft border border-beige-deep text-brown hover:bg-beige/70'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs sm:text-sm font-medium text-maroon bg-beige/80 p-3 rounded-md">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-xs sm:text-sm font-medium text-maroon-dark bg-gold/20 border border-gold/50 p-3 rounded-md">
          {notice}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="bg-cream-soft border border-beige-deep rounded-2xl p-8 text-center">
          <p className="font-display text-2xl font-medium text-ink">
            No {filter === 'all' ? '' : filter} reviews yet
          </p>
          <p className="mt-2 text-sm text-brown">
            When brides and guests submit reviews via the &ldquo;Write a Review&rdquo; button on
            the website, they will appear here for moderation.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((review) => {
            const isBusy = busyId === review.id;
            return (
              <article
                key={review.id}
                className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-semibold text-ink">
                        {review.customerName}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 text-xs font-medium rounded ${
                          review.status === 'approved'
                            ? 'bg-gold/25 text-maroon-dark'
                            : review.status === 'rejected'
                              ? 'bg-beige text-brown'
                              : 'bg-maroon text-cream'
                        }`}
                      >
                        {review.status === 'pending'
                          ? 'Pending Approval'
                          : review.status === 'approved'
                            ? 'Approved & Live'
                            : 'Rejected (Hidden)'}
                      </span>
                      {review.isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-maroon-dark text-gold-light rounded">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex items-center gap-3 text-xs text-brown">
                      <div className="inline-flex items-center gap-0.5" aria-label={`${review.rating} stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= review.rating ? 'fill-gold text-gold' : 'text-beige-deep'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span>Submitted {formatShortDate(review.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-brown leading-relaxed">
                  &ldquo;{review.reviewText}&rdquo;
                </p>

                {review.photoUrl && (
                  <div className="w-48 h-32 rounded-xl overflow-hidden border border-beige-deep bg-beige">
                    <SafeImage
                      src={review.photoUrl}
                      alt={`Photo uploaded by ${review.customerName}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="pt-3 border-t border-beige-deep flex flex-wrap items-center gap-2">
                  {review.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleModerate(
                          review.id,
                          { status: 'approved' },
                          `Approved review from ${review.customerName}. It is now visible publicly.`
                        )
                      }
                      className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark"
                    >
                      <CheckCircle2 className="w-4 h-4 text-gold-light" aria-hidden="true" />
                      <span>Approve</span>
                    </button>
                  )}

                  {review.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleModerate(
                          review.id,
                          { status: 'rejected', isFeatured: false },
                          `Rejected review from ${review.customerName}.`
                        )
                      }
                      className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-beige-deep bg-cream text-brown hover:bg-beige/70 rounded-md"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  )}

                  {review.status === 'approved' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleModerate(
                          review.id,
                          { isFeatured: !review.isFeatured },
                          review.isFeatured ? 'Removed featured badge.' : 'Review marked as Featured.'
                        )
                      }
                      className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-gold/60 bg-cream text-maroon-dark hover:bg-beige/70 rounded-md"
                    >
                      <Sparkles className="w-4 h-4 text-gold" aria-hidden="true" />
                      <span>{review.isFeatured ? 'Unfeature' : 'Feature Review'}</span>
                    </button>
                  )}

                  {confirmDeleteId === review.id ? (
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(review.id)}
                        className="min-h-11 px-4 py-2 text-xs font-medium bg-maroon text-cream rounded-md"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-11 px-2.5 py-2 text-xs text-brown"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(review.id)}
                      aria-label={`Delete review by ${review.customerName}`}
                      className="min-h-11 ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-maroon hover:bg-beige/80 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
