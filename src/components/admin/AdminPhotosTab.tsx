import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Check, Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import {
  GalleryItem,
  MEHENDI_CATEGORIES,
  MehendiCategory,
} from '../../data/portfolioConfig';
import {
  createAdminGalleryItems,
  deleteAdminGalleryItem,
  updateAdminGalleryItem,
  uploadAdminGalleryPhotos,
} from '../../services/api';
import { formatShortDate, validateUploadFileMeta } from '../../utils/portfolioUtils';
import { SafeImage } from '../SafeImage';

interface AdminPhotosTabProps {
  token: string;
  gallery: GalleryItem[];
  onRefresh: () => Promise<void>;
}

interface PendingUploadItem {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
  category: MehendiCategory;
  description: string;
  applicationTime: string;
}

export function AdminPhotosTab({ token, gallery, onRefresh }: AdminPhotosTabProps) {
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>([]);
  const [defaultCategory, setDefaultCategory] = useState<MehendiCategory>('Bridal Mehendi');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Edit existing photo state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<MehendiCategory>('Bridal Mehendi');
  const [editDescription, setEditDescription] = useState('');
  const [editTime, setEditTime] = useState('');
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      pendingUploads.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, [pendingUploads]);

  const handleSelectFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setError(null);
    setNotice(null);
    const chosen: PendingUploadItem[] = [];

    for (const file of Array.from(fileList).slice(0, 10)) {
      const check = validateUploadFileMeta(file, 5 * 1024 * 1024);
      if (!check.valid) {
        setError(check.error ?? 'Unsupported file selected.');
        continue;
      }
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      chosen.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        title: cleanName ? cleanName.slice(0, 80) : 'Custom Mehendi Design',
        category: defaultCategory,
        description: `${defaultCategory} artwork crafted by Mandy Art.`,
        applicationTime: '1 – 2 hours',
      });
    }

    if (chosen.length > 0) {
      setPendingUploads((prev) => [...prev, ...chosen].slice(0, 10));
    }
    e.target.value = '';
  };

  const updatePendingItem = (
    id: string,
    field: keyof Pick<PendingUploadItem, 'title' | 'category' | 'description' | 'applicationTime'>,
    value: string
  ) => {
    setPendingUploads((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removePendingItem = (id: string) => {
    setPendingUploads((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleUploadBatch = async (e: FormEvent) => {
    e.preventDefault();
    if (pendingUploads.length === 0) {
      setError('Select one or more photos from your phone or computer gallery first.');
      return;
    }

    for (const item of pendingUploads) {
      if (!item.title.trim()) {
        setError('Please enter a title for every selected photo.');
        return;
      }
    }

    setUploading(true);
    setError(null);
    setNotice(null);
    try {
      const uploadedUrls = await uploadAdminGalleryPhotos(
        token,
        pendingUploads.map((p) => p.file)
      );
      await createAdminGalleryItems(
        token,
        pendingUploads.map((p, idx) => ({
          title: p.title.trim(),
          category: p.category,
          imageUrl: uploadedUrls[idx],
          description: p.description.trim() || `${p.category} design by Mandy Art.`,
          applicationTime: p.applicationTime.trim() || '1 – 2 hours',
        }))
      );

      pendingUploads.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      const count = pendingUploads.length;
      setPendingUploads([]);
      await onRefresh();
      setNotice(`${count} photo${count > 1 ? 's' : ''} uploaded and published to the public gallery.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photos.');
    } finally {
      setUploading(false);
    }
  };

  const startEditing = (item: GalleryItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditCategory(item.category);
    setEditDescription(item.description);
    setEditTime(item.applicationTime);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim()) {
      setError('Design title cannot be empty.');
      return;
    }
    setBusyItemId(id);
    setError(null);
    try {
      await updateAdminGalleryItem(token, id, {
        title: editTitle.trim(),
        category: editCategory,
        description: editDescription.trim(),
        applicationTime: editTime.trim() || '1 – 2 hours',
      });
      setEditingId(null);
      await onRefresh();
      setNotice('Photo details updated on the live website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update photo.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleReplacePhoto = async (id: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFileMeta(file, 5 * 1024 * 1024);
    if (!check.valid) {
      setError(check.error ?? 'Unsupported image file.');
      e.target.value = '';
      return;
    }

    setBusyItemId(id);
    setError(null);
    try {
      const [newUrl] = await uploadAdminGalleryPhotos(token, [file]);
      await updateAdminGalleryItem(token, id, { imageUrl: newUrl });
      await onRefresh();
      setNotice('Photo replaced and updated on the public website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to replace photo.');
    } finally {
      setBusyItemId(null);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    setBusyItemId(id);
    setError(null);
    try {
      await deleteAdminGalleryItem(token, id);
      setConfirmDeleteId(null);
      await onRefresh();
      setNotice('Photo removed from the public website gallery.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete photo.');
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Mobile-Friendly Multi-Photo Upload Section */}
      <form
        onSubmit={handleUploadBatch}
        className="bg-cream-soft border border-gold/45 rounded-2xl p-5 sm:p-7 space-y-5 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              Upload Mehendi Photos
            </h2>
            <p className="text-xs sm:text-sm text-brown mt-1">
              Select one or multiple photos directly from your mobile gallery or computer (JPG, PNG,
              WebP, GIF · max 5 MB per photo).
            </p>
          </div>

          <div className="sm:w-56">
            <label
              htmlFor="default-upload-category"
              className="block text-xs font-medium text-brown mb-1"
            >
              Default Category
            </label>
            <select
              id="default-upload-category"
              value={defaultCategory}
              onChange={(e) => setDefaultCategory(e.target.value as MehendiCategory)}
              className="w-full px-3 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
            >
              {MEHENDI_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gold/65 bg-beige/40 hover:bg-beige/70 rounded-xl p-6 sm:p-8 cursor-pointer transition-colors text-center">
          <Upload className="w-7 h-7 text-maroon" aria-hidden="true" />
          <span className="text-sm font-medium text-maroon-dark">
            Tap to Choose Photos from Phone Gallery or Computer
          </span>
          <span className="text-xs text-brown">
            Supports batch upload (up to 10 photos at once)
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={handleSelectFiles}
            className="sr-only"
          />
        </label>

        {pendingUploads.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs font-medium uppercase tracking-wider text-maroon">
              Preview &amp; Details ({pendingUploads.length} selected)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingUploads.map((item) => (
                <div
                  key={item.id}
                  className="bg-cream border border-beige-deep rounded-xl p-4 flex flex-col sm:flex-row gap-4"
                >
                  <div className="relative w-full sm:w-32 h-36 sm:h-32 rounded-lg overflow-hidden bg-beige shrink-0">
                    <img
                      src={item.previewUrl}
                      alt={`Preview of ${item.title}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePendingItem(item.id)}
                      aria-label={`Remove selected photo ${item.title}`}
                      className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-cream/95 text-maroon-dark flex items-center justify-center shadow"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex-1 space-y-2.5 min-w-0">
                    <div>
                      <label className="block text-xs text-brown mb-1">Title</label>
                      <input
                        type="text"
                        required
                        value={item.title}
                        onChange={(e) => updatePendingItem(item.id, 'title', e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-cream-soft border border-beige-deep rounded-md text-ink"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-brown mb-1">Category</label>
                        <select
                          value={item.category}
                          onChange={(e) => updatePendingItem(item.id, 'category', e.target.value)}
                          className="w-full px-2.5 py-2 text-xs bg-cream-soft border border-beige-deep rounded-md text-ink"
                        >
                          {MEHENDI_CATEGORIES.map((cat) => (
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
                          value={item.applicationTime}
                          onChange={(e) =>
                            updatePendingItem(item.id, 'applicationTime', e.target.value)
                          }
                          className="w-full px-2.5 py-2 text-xs bg-cream-soft border border-beige-deep rounded-md text-ink"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-brown mb-1">Description</label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updatePendingItem(item.id, 'description', e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-cream-soft border border-beige-deep rounded-md text-ink"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="w-full sm:w-auto min-h-12 inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark disabled:opacity-60 transition-colors"
            >
              <Plus className="w-4 h-4 text-gold-light" aria-hidden="true" />
              <span>
                {uploading
                  ? 'Uploading Photos...'
                  : `Upload & Publish ${pendingUploads.length} Photo${pendingUploads.length > 1 ? 's' : ''}`}
              </span>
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
      </form>

      {/* Existing Gallery Items */}
      <div className="space-y-4">
        <h3 className="font-display text-2xl font-semibold text-ink">
          Published Gallery Designs ({gallery.length})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {gallery.map((item) => {
            const isEditing = editingId === item.id;
            const isBusy = busyItemId === item.id;

            return (
              <article
                key={item.id}
                className="bg-cream-soft border border-beige-deep rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-beige">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.alt}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 text-xs font-medium bg-maroon-dark/90 text-cream rounded-md">
                    {item.category}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs text-brown mb-1">Title</label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs text-brown mb-1">Category</label>
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value as MehendiCategory)}
                            className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                          >
                            {MEHENDI_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-brown mb-1">Application Time</label>
                          <input
                            type="text"
                            value={editTime}
                            onChange={(e) => setEditTime(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-brown mb-1">Description</label>
                        <textarea
                          rows={2}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-cream border border-beige-deep rounded-md"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveEdit(item.id)}
                          className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark"
                        >
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Save Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="min-h-11 px-4 py-2 text-xs font-medium text-brown hover:text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <h4 className="font-display text-xl font-semibold text-ink">
                          {item.title}
                        </h4>
                        <p className="mt-1 text-xs text-brown">
                          {item.applicationTime}
                          {item.createdAt ? ` · Added ${formatShortDate(item.createdAt)}` : ''}
                        </p>
                        <p className="mt-2 text-sm text-brown line-clamp-2">{item.description}</p>
                      </div>

                      <div className="pt-3 border-t border-beige-deep flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(item)}
                          className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-beige-deep bg-cream rounded-md text-ink hover:bg-beige/70"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit Info</span>
                        </button>

                        <label className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-beige-deep bg-cream rounded-md text-ink hover:bg-beige/70 cursor-pointer">
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Replace Photo</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="sr-only"
                            onChange={(e) => handleReplacePhoto(item.id, e)}
                          />
                        </label>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-2 ml-auto">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(item.id)}
                              className="min-h-11 px-3.5 py-2 text-xs font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark"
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
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="min-h-11 ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-maroon hover:bg-beige/80 rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
