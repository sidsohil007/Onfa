import { FormEvent, useState } from 'react';
import { Check, CheckCircle2, Eye, EyeOff, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  PricingMotif,
  PricingTier,
  SERVICE_CATEGORIES,
} from '../../data/portfolioConfig';
import {
  createAdminService,
  deleteAdminService,
  publishAllAdminServices,
  updateAdminService,
} from '../../services/api';
import { validateServiceInput } from '../../utils/portfolioUtils';

interface AdminPricesTabProps {
  token: string;
  services: PricingTier[];
  onRefresh: () => Promise<void>;
}

const MOTIF_OPTIONS: Array<{ value: PricingMotif; label: string }> = [
  { value: 'bridal-lotus', label: 'Bridal Lotus' },
  { value: 'bridal-palace', label: 'Royal Palace Arch' },
  { value: 'bridal-mandala', label: 'Bridal Mandala' },
  { value: 'arabic-vine', label: 'Arabic Floral Vine' },
  { value: 'rajasthani-peacock', label: 'Rajasthani Peacock' },
  { value: 'event-paisley', label: 'Festive Paisley' },
];

export function AdminPricesTab({ token, services, onRefresh }: AdminPricesTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<string>(SERVICE_CATEGORIES[0]);
  const [newPrice, setNewPrice] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [newMotif, setNewMotif] = useState<PricingMotif>('bridal-lotus');
  const [newFeatured, setNewFeatured] = useState(false);
  const [newPublished, setNewPublished] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    category: string;
    priceLabel: string;
    description: string;
    duration: string;
    motif: PricingMotif;
    isFeatured: boolean;
    isPublished: boolean;
  } | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const unpublishedCount = services.filter((s) => !s.isPublished).length;

  const handleAddService = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateServiceInput({
      name: newName,
      priceLabel: newPrice,
      description: newDescription,
    });
    if (!check.valid) {
      setError(check.error ?? 'Invalid service details.');
      return;
    }

    setBusyId('add');
    setError(null);
    setNotice(null);
    try {
      await createAdminService(token, {
        name: newName.trim(),
        category: newCategory,
        priceLabel: newPrice.trim(),
        description: newDescription.trim(),
        duration: newDuration.trim(),
        motif: newMotif,
        isFeatured: newFeatured,
        isPublished: newPublished,
      });
      setNewName('');
      setNewPrice('');
      setNewDescription('');
      setNewDuration('');
      setNewFeatured(false);
      setShowAddForm(false);
      await onRefresh();
      setNotice('New service package saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add service.');
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (tier: PricingTier) => {
    setEditingId(tier.id);
    setEditDraft({
      name: tier.name,
      category: tier.category,
      priceLabel: tier.priceLabel,
      description: tier.description,
      duration: tier.duration ?? '',
      motif: tier.motif,
      isFeatured: Boolean(tier.isBridalHighlight),
      isPublished: true,
    });
    setConfirmDeleteId(null);
    setError(null);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editDraft) return;
    const check = validateServiceInput({
      name: editDraft.name,
      priceLabel: editDraft.priceLabel,
      description: editDraft.description,
    });
    if (!check.valid) {
      setError(check.error ?? 'Invalid service fields.');
      return;
    }

    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await updateAdminService(token, id, {
        name: editDraft.name.trim(),
        category: editDraft.category,
        priceLabel: editDraft.priceLabel.trim(),
        description: editDraft.description.trim(),
        duration: editDraft.duration.trim(),
        motif: editDraft.motif,
        isFeatured: editDraft.isFeatured,
        isPublished: editDraft.isPublished,
        isReferencePrice: !editDraft.isPublished,
      });
      setEditingId(null);
      setEditDraft(null);
      await onRefresh();
      setNotice('Service price updated and synced to the public website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update service.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePublished = async (tier: PricingTier) => {
    setBusyId(tier.id);
    setError(null);
    try {
      const nextPub = !tier.isPublished;
      await updateAdminService(token, tier.id, {
        isPublished: nextPub,
        isReferencePrice: !nextPub,
      });
      await onRefresh();
      setNotice(
        nextPub
          ? `"${tier.name}" confirmed and published on the public website.`
          : `"${tier.name}" hidden from the public website.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update publish status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (tier: PricingTier) => {
    setBusyId(tier.id);
    setError(null);
    try {
      await updateAdminService(token, tier.id, {
        isFeatured: !tier.isBridalHighlight,
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update featured status.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishAll = async () => {
    setBusyId('publish-all');
    setError(null);
    try {
      await publishAllAdminServices(token);
      await onRefresh();
      setNotice('All service packages confirmed and published to the live website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish services.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await deleteAdminService(token, id);
      setConfirmDeleteId(null);
      await onRefresh();
      setNotice('Service deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete service.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Add Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
            Manage Mehendi Prices &amp; Packages
          </h2>
          <p className="text-xs sm:text-sm text-brown mt-1">
            Any confirmed price edit or new service automatically appears on the live public
            website.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-gold-light" aria-hidden="true" />
          <span>{showAddForm ? 'Close Add Form' : 'Add New Service'}</span>
        </button>
      </div>

      {/* Reference Rate Confirmation Banner */}
      {unpublishedCount > 0 && (
        <div className="bg-maroon-dark text-cream rounded-2xl p-5 sm:p-6 border border-gold/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-gold-light uppercase tracking-wider">
              Unpublished Market Reference Prices ({unpublishedCount})
            </p>
            <p className="text-sm text-cream/90 mt-1">
              Initial Ahmedabad reference rates remain hidden from public visitors until you edit or
              confirm them below.
            </p>
          </div>
          <button
            type="button"
            disabled={busyId === 'publish-all'}
            onClick={handlePublishAll}
            className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium bg-gold text-maroon-dark rounded-md hover:bg-gold-light transition-colors shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Confirm &amp; Publish All</span>
          </button>
        </div>
      )}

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

      {/* Add Service Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddService}
          className="bg-cream-soft border border-gold/50 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <h3 className="font-display text-xl font-semibold text-ink">Add New Mehendi Service</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-svc-name" className="block text-xs text-brown mb-1">
                Service Name
              </label>
              <input
                id="new-svc-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Engagement Semi-Bridal"
                className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md"
              />
            </div>
            <div>
              <label htmlFor="new-svc-price" className="block text-xs text-brown mb-1">
                Price or Price Range (₹)
              </label>
              <input
                id="new-svc-price"
                type="text"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="e.g. ₹2,500 – ₹4,500"
                className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md"
              />
            </div>
            <div>
              <label htmlFor="new-svc-cat" className="block text-xs text-brown mb-1">
                Category
              </label>
              <select
                id="new-svc-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md"
              >
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-svc-dur" className="block text-xs text-brown mb-1">
                Estimated Duration (optional)
              </label>
              <input
                id="new-svc-dur"
                type="text"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                placeholder="e.g. Approximately 2 hours"
                className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="new-svc-desc" className="block text-xs text-brown mb-1">
                Description
              </label>
              <input
                id="new-svc-desc"
                type="text"
                required
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Describe coverage, motifs, or inclusions"
                className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md"
              />
            </div>
            <div>
              <label htmlFor="new-svc-motif" className="block text-xs text-brown mb-1">
                Illustration Motif
              </label>
              <select
                id="new-svc-motif"
                value={newMotif}
                onChange={(e) => setNewMotif(e.target.value as PricingMotif)}
                className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md"
              >
                {MOTIF_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={newFeatured}
                onChange={(e) => setNewFeatured(e.target.checked)}
                className="w-4 h-4 rounded border-beige-deep text-maroon"
              />
              <span>Highlight as Featured Package</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={newPublished}
                onChange={(e) => setNewPublished(e.target.checked)}
                className="w-4 h-4 rounded border-beige-deep text-maroon"
              />
              <span>Publish immediately on public website</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={busyId === 'add'}
            className="min-h-11 px-6 py-2.5 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark"
          >
            {busyId === 'add' ? 'Saving Service...' : 'Save Service'}
          </button>
        </form>
      )}

      {/* Services List */}
      <div className="space-y-4">
        {services.map((tier) => {
          const isEditing = editingId === tier.id && editDraft !== null;
          const isBusy = busyId === tier.id;

          return (
            <article
              key={tier.id}
              className={`rounded-2xl p-5 sm:p-6 border ${
                tier.isBridalHighlight
                  ? 'bg-cream-soft border-gold/80 shadow-sm'
                  : 'bg-cream-soft border-beige-deep'
              }`}
            >
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-brown mb-1">Service Name</label>
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-brown mb-1">Price / Range (₹)</label>
                      <input
                        type="text"
                        value={editDraft.priceLabel}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, priceLabel: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-brown mb-1">Category</label>
                      <select
                        value={editDraft.category}
                        onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                      >
                        {SERVICE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-brown mb-1">Duration</label>
                      <input
                        type="text"
                        value={editDraft.duration}
                        onChange={(e) => setEditDraft({ ...editDraft, duration: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-brown mb-1">Description</label>
                    <input
                      type="text"
                      value={editDraft.description}
                      onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-6">
                    <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editDraft.isFeatured}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, isFeatured: e.target.checked })
                        }
                        className="w-4 h-4"
                      />
                      <span>Featured Package</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editDraft.isPublished}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, isPublished: e.target.checked })
                        }
                        className="w-4 h-4"
                      />
                      <span>Confirmed &amp; Published on Public Website</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveEdit(tier.id)}
                      className="min-h-11 inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Save &amp; Update Website</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditDraft(null);
                      }}
                      className="min-h-11 px-4 py-2 text-xs font-medium text-brown"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-maroon">{tier.category}</span>
                      <span
                        className={`px-2 py-0.5 rounded font-medium ${
                          tier.isPublished
                            ? 'bg-gold/25 text-maroon-dark'
                            : 'bg-beige text-brown'
                        }`}
                      >
                        {tier.isPublished ? 'Published Live' : 'Unpublished (Reference)'}
                      </span>
                      {tier.isBridalHighlight && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-maroon text-cream">
                          <Sparkles className="w-3 h-3 text-gold-light" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-2xl font-semibold text-ink">{tier.name}</h3>
                    <p className="font-display text-2xl font-semibold text-maroon">
                      {tier.priceLabel}
                    </p>
                    {tier.duration && (
                      <p className="text-xs text-brown">Duration: {tier.duration}</p>
                    )}
                    <p className="text-sm text-brown">{tier.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTogglePublished(tier)}
                      className={`min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors ${
                        tier.isPublished
                          ? 'border border-beige-deep bg-cream text-brown hover:bg-beige/70'
                          : 'bg-maroon text-cream hover:bg-maroon-dark'
                      }`}
                    >
                      {tier.isPublished ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Unpublish</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Confirm &amp; Publish</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleFeatured(tier)}
                      className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-beige-deep bg-cream rounded-md text-ink hover:bg-beige/70"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                      <span>{tier.isBridalHighlight ? 'Unfeature' : 'Feature'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startEdit(tier)}
                      className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-beige-deep bg-cream rounded-md text-ink hover:bg-beige/70"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === tier.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(tier.id)}
                          className="min-h-11 px-3.5 py-2 text-xs font-medium bg-maroon text-cream rounded-md"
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
                        onClick={() => setConfirmDeleteId(tier.id)}
                        aria-label={`Delete ${tier.name}`}
                        className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-maroon hover:bg-beige/80 rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
