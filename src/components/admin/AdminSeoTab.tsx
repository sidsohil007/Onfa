import { FormEvent, useEffect, useState } from 'react';
import { Check, Globe, RotateCcw } from 'lucide-react';
import { INITIAL_PORTFOLIO_CONFIG, SiteSettings } from '../../data/portfolioConfig';
import { updateAdminSettings } from '../../services/api';
import { validateSeoSettingsInput } from '../../utils/portfolioUtils';

interface AdminSeoTabProps {
  token: string;
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}

function getTitleLengthNote(len: number): string {
  if (len === 0) return 'Required · 5–120 characters';
  if (len < 30) return 'Short · aim for 30–60 characters for search snippets';
  if (len <= 60) return 'Optimal length for search results';
  if (len <= 120) return 'Acceptable · may truncate past 60 characters in search';
  return 'Exceeds 120-character limit';
}

function getDescriptionLengthNote(len: number): string {
  if (len === 0) return 'Required · 20–320 characters';
  if (len < 120) return 'Short · aim for 120–160 characters for rich snippets';
  if (len <= 160) return 'Optimal length for search results';
  if (len <= 320) return 'Acceptable · may truncate past 160 characters in search';
  return 'Exceeds 320-character limit';
}

export function AdminSeoTab({ token, settings, onRefresh }: AdminSeoTabProps) {
  const [seoTitle, setSeoTitle] = useState(
    settings.seoTitle || INITIAL_PORTFOLIO_CONFIG.settings.seoTitle
  );
  const [seoDescription, setSeoDescription] = useState(
    settings.seoDescription || INITIAL_PORTFOLIO_CONFIG.settings.seoDescription
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setSeoTitle(settings.seoTitle || INITIAL_PORTFOLIO_CONFIG.settings.seoTitle);
    setSeoDescription(
      settings.seoDescription || INITIAL_PORTFOLIO_CONFIG.settings.seoDescription
    );
  }, [settings.seoTitle, settings.seoDescription]);

  const trimmedTitle = seoTitle.trim();
  const trimmedDesc = seoDescription.trim();
  const previewUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://mandyart.studio';

  const handleResetDefaults = () => {
    setSeoTitle(INITIAL_PORTFOLIO_CONFIG.settings.seoTitle);
    setSeoDescription(INITIAL_PORTFOLIO_CONFIG.settings.seoDescription);
    setError(null);
    setNotice('Studio defaults loaded into draft. Click Save SEO Settings to publish.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const validation = validateSeoSettingsInput({
      seoTitle: trimmedTitle,
      seoDescription: trimmedDesc,
    });
    if (!validation.valid) {
      setError(validation.error ?? 'Please enter valid SEO settings.');
      return;
    }

    setSaving(true);
    try {
      await updateAdminSettings(token, {
        seoTitle: trimmedTitle,
        seoDescription: trimmedDesc,
      });
      await onRefresh();
      setNotice('SEO title and meta description saved and applied to the live document head.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save SEO settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
          SEO Settings
        </h2>
        <p className="text-xs sm:text-sm text-brown mt-1">
          Update the website&apos;s global document title and meta description. Changes sync
          automatically to the browser tab title, search meta tags, and social share cards without
          editing code.
        </p>
      </div>

      <section className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-beige-deep pb-3">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-maroon" aria-hidden="true" />
            <h3 className="font-display text-xl font-semibold text-ink">
              Global Document Head Metadata
            </h3>
          </div>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-beige-deep rounded-md text-brown hover:bg-beige/70 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset to Defaults</span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="seo-global-title" className="block text-xs font-medium text-brown">
              Global Page Title (&lt;title&gt;)
            </label>
            <span className="text-xs text-brown/85 tabular-nums">
              {trimmedTitle.length} / 60 recommended · {getTitleLengthNote(trimmedTitle.length)}
            </span>
          </div>
          <input
            id="seo-global-title"
            type="text"
            required
            maxLength={120}
            value={seoTitle}
            onChange={(e) => {
              setSeoTitle(e.target.value);
              setNotice(null);
            }}
            placeholder="e.g. Mandy Art – Bridal & Traditional Indian Mehendi Artist"
            className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="seo-meta-description"
              className="block text-xs font-medium text-brown"
            >
              Global Meta Description (&lt;meta name=&quot;description&quot;&gt;)
            </label>
            <span className="text-xs text-brown/85 tabular-nums">
              {trimmedDesc.length} / 160 recommended ·{' '}
              {getDescriptionLengthNote(trimmedDesc.length)}
            </span>
          </div>
          <textarea
            id="seo-meta-description"
            rows={4}
            required
            maxLength={320}
            value={seoDescription}
            onChange={(e) => {
              setSeoDescription(e.target.value);
              setNotice(null);
            }}
            placeholder="Summarize Mandy Art's bridal, Arabic, Rajasthani, and minimal mehendi artistry..."
            className="w-full px-3.5 py-2.5 text-sm bg-cream border border-beige-deep rounded-md text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          />
        </div>
      </section>

      {/* Search Engine Result Preview */}
      <section className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-brown">
          Live Search Snippet Preview
        </p>
        <div className="border-t border-beige-deep pt-3.5 space-y-1.5">
          <p className="text-xs text-brown/80 truncate">{previewUrl}</p>
          <p className="text-base sm:text-lg font-medium text-maroon-dark leading-snug break-words">
            {trimmedTitle || INITIAL_PORTFOLIO_CONFIG.settings.seoTitle}
          </p>
          <p className="text-xs sm:text-sm text-brown leading-relaxed break-words">
            {trimmedDesc || INITIAL_PORTFOLIO_CONFIG.settings.seoDescription}
          </p>
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="text-xs sm:text-sm font-medium text-maroon bg-beige/80 p-3 rounded-md"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="text-xs sm:text-sm font-medium text-maroon-dark bg-gold/20 border border-gold/50 p-3 rounded-md"
        >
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
          <span>{saving ? 'Saving SEO Settings...' : 'Save SEO Settings'}</span>
        </button>
      </div>
    </form>
  );
}
