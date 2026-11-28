import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Check, RotateCcw, Upload } from 'lucide-react';
import { SiteSettings } from '../../data/portfolioConfig';
import { updateAdminSettings, uploadAdminSettingsImage } from '../../services/api';
import {
  buildInstagramUrl,
  normalizeInstagramUsername,
  validateUploadFileMeta,
} from '../../utils/portfolioUtils';
import { BrandLogo } from '../MandalaMotif';
import { SafeImage } from '../SafeImage';

interface AdminSettingsTabProps {
  token: string;
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}

export function AdminSettingsTab({ token, settings, onRefresh }: AdminSettingsTabProps) {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [aboutText, setAboutText] = useState(settings.aboutParagraphs.join('\n\n'));
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingAbout, setUploadingAbout] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
    setAboutText(settings.aboutParagraphs.join('\n\n'));
  }, [settings]);

  const handleInstagramChange = (raw: string, source: 'username' | 'url') => {
    const clean = normalizeInstagramUsername(raw);
    const derivedUrl = clean ? (buildInstagramUrl(clean) ?? '') : '';
    if (source === 'username') {
      setDraft((prev) => ({
        ...prev,
        instagramUsername: raw,
        instagramUrl: derivedUrl,
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        instagramUsername: clean,
        instagramUrl: raw,
      }));
    }
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'about'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFileMeta(file, 5 * 1024 * 1024);
    if (!check.valid) {
      setError(check.error ?? 'Invalid image file.');
      e.target.value = '';
      return;
    }

    setError(null);
    setNotice(null);
    if (target === 'logo') setUploadingLogo(true);
    else setUploadingAbout(true);

    try {
      const url = await uploadAdminSettingsImage(token, file);
      setDraft((prev) =>
        target === 'logo' ? { ...prev, logoUrl: url } : { ...prev, aboutImage: url }
      );
      setNotice(
        target === 'logo'
          ? 'Logo image uploaded. Click Save Website Settings to publish.'
          : 'About portrait uploaded. Click Save Website Settings to publish.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploadingLogo(false);
      setUploadingAbout(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const paragraphs = aboutText
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    try {
      await updateAdminSettings(token, {
        ...draft,
        aboutParagraphs: paragraphs.length > 0 ? paragraphs : draft.aboutParagraphs,
      });
      await onRefresh();
      setNotice('Website settings saved and updated on the live public website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
          Website Settings &amp; Branding
        </h2>
        <p className="text-xs sm:text-sm text-brown mt-1">
          Update the Mandy Art logo, Instagram profile, WhatsApp contact, location, About story,
          and Contact messaging. Changes reflect immediately on the live website.
        </p>
      </div>

      {/* Logo & Brand Name */}
      <section className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-xl font-semibold text-ink border-b border-beige-deep pb-3">
          Studio Logo &amp; Identity
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-maroon-dark text-gold flex items-center justify-center border border-gold/50 shrink-0 overflow-hidden">
            <BrandLogo
              logoUrl={draft.logoUrl}
              brandName={draft.brandName}
              className="w-14 h-14 text-gold"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="min-h-11 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark cursor-pointer">
              <Upload className="w-4 h-4 text-gold-light" aria-hidden="true" />
              <span>{uploadingLogo ? 'Uploading...' : 'Upload Custom Logo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(e) => handleImageUpload(e, 'logo')}
              />
            </label>
            {draft.logoUrl && (
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, logoUrl: '' }))}
                className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-beige-deep rounded-md text-brown hover:bg-beige/70"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Use Default Crest</span>
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="settings-brand-name" className="block text-xs text-brown mb-1">
            Brand Name
          </label>
          <input
            id="settings-brand-name"
            type="text"
            required
            value={draft.brandName}
            onChange={(e) => setDraft((prev) => ({ ...prev, brandName: e.target.value }))}
            className="w-full sm:max-w-md px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
          />
        </div>
      </section>

      {/* Instagram, WhatsApp & Location */}
      <section className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-xl font-semibold text-ink border-b border-beige-deep pb-3">
          Instagram, WhatsApp &amp; Business Location
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-ig-username" className="block text-xs text-brown mb-1">
              Instagram Username
            </label>
            <input
              id="settings-ig-username"
              type="text"
              value={draft.instagramUsername}
              onChange={(e) => handleInstagramChange(e.target.value, 'username')}
              placeholder="e.g. mandy.mehendi"
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
            />
          </div>

          <div>
            <label htmlFor="settings-ig-url" className="block text-xs text-brown mb-1">
              Instagram Profile URL
            </label>
            <input
              id="settings-ig-url"
              type="url"
              value={draft.instagramUrl}
              onChange={(e) => handleInstagramChange(e.target.value, 'url')}
              placeholder="https://www.instagram.com/mandy.mehendi/"
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
            />
          </div>

          <div>
            <label htmlFor="settings-whatsapp" className="block text-xs text-brown mb-1">
              WhatsApp Contact Number (with country code)
            </label>
            <input
              id="settings-whatsapp"
              type="text"
              value={draft.whatsappNumber}
              onChange={(e) => setDraft((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
              placeholder="e.g. +91 98765 43210"
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
            />
          </div>

          <div>
            <label htmlFor="settings-location" className="block text-xs text-brown mb-1">
              Business Location / Studio Area
            </label>
            <input
              id="settings-location"
              type="text"
              required
              value={draft.serviceLocation}
              onChange={(e) => setDraft((prev) => ({ ...prev, serviceLocation: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
            />
          </div>
        </div>

        <div>
          <label htmlFor="settings-availability" className="block text-xs text-brown mb-1">
            Booking Availability Note
          </label>
          <input
            id="settings-availability"
            type="text"
            value={draft.availabilityNote}
            onChange={(e) => setDraft((prev) => ({ ...prev, availabilityNote: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
          />
        </div>
      </section>

      {/* About Section */}
      <section className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-xl font-semibold text-ink border-b border-beige-deep pb-3">
          About Mandy Section
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-24 h-24 rounded-xl overflow-hidden border border-gold/40 bg-beige shrink-0">
            <SafeImage
              src={draft.aboutImage}
              alt="Artist portrait preview"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <label className="min-h-11 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-maroon/35 text-maroon bg-cream rounded-md hover:bg-beige/70 cursor-pointer self-start">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{uploadingAbout ? 'Uploading...' : 'Change Artist Portrait'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => handleImageUpload(e, 'about')}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-about-tagline" className="block text-xs text-brown mb-1">
              Script Tagline
            </label>
            <input
              id="settings-about-tagline"
              type="text"
              value={draft.aboutTagline}
              onChange={(e) => setDraft((prev) => ({ ...prev, aboutTagline: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
            />
          </div>
          <div>
            <label htmlFor="settings-about-heading" className="block text-xs text-brown mb-1">
              Section Heading
            </label>
            <input
              id="settings-about-heading"
              type="text"
              value={draft.aboutHeading}
              onChange={(e) => setDraft((prev) => ({ ...prev, aboutHeading: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
            />
          </div>
        </div>

        <div>
          <label htmlFor="settings-about-story" className="block text-xs text-brown mb-1">
            Artist Story Paragraphs (separate paragraphs with a blank line)
          </label>
          <textarea
            id="settings-about-story"
            rows={5}
            value={aboutText}
            onChange={(e) => setAboutText(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
          />
        </div>
      </section>

      {/* Contact Section Copy */}
      <section className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-xl font-semibold text-ink border-b border-beige-deep pb-3">
          Contact Section Messaging
        </h3>
        <div>
          <label htmlFor="settings-contact-heading" className="block text-xs text-brown mb-1">
            Contact Heading
          </label>
          <input
            id="settings-contact-heading"
            type="text"
            value={draft.contactHeading}
            onChange={(e) => setDraft((prev) => ({ ...prev, contactHeading: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
          />
        </div>
        <div>
          <label htmlFor="settings-contact-desc" className="block text-xs text-brown mb-1">
            Contact Description
          </label>
          <textarea
            id="settings-contact-desc"
            rows={3}
            value={draft.contactDescription}
            onChange={(e) => setDraft((prev) => ({ ...prev, contactDescription: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink"
          />
        </div>
      </section>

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

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto min-h-12 inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark disabled:opacity-60 transition-colors"
        >
          <Check className="w-4 h-4 text-gold-light" aria-hidden="true" />
          <span>{saving ? 'Saving Settings...' : 'Save Website Settings'}</span>
        </button>
      </div>
    </form>
  );
}
