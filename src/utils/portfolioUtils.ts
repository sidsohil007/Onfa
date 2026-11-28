import { INITIAL_PORTFOLIO_CONFIG } from '../data/portfolioConfig.ts';
import type {
  GalleryFilter,
  GalleryItem,
  MehendiCategory,
  PortfolioConfig,
} from '../data/portfolioConfig.ts';

export const PORTFOLIO_STORAGE_KEY = 'mandy_art_portfolio_config_v3';
const LEGACY_STORAGE_KEY_V2 = 'mandy_art_portfolio_config_v2';

export function normalizeInstagramUsername(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return '';
  }

  const handle = trimmed
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^instagram\.com\//i, '')
    .split(/[?#]/)[0]
    .replace(/^@+/, '')
    .replace(/\/+$/, '')
    .trim();

  if (!/^[a-zA-Z0-9._]{1,30}$/.test(handle)) {
    return '';
  }
  return handle;
}

export function buildInstagramUrl(rawUsername: string): string | null {
  const handle = normalizeInstagramUsername(rawUsername);
  if (!handle) {
    return null;
  }
  return `https://www.instagram.com/${handle}/`;
}

export function buildWhatsAppUrl(rawPhone: string, prefillMessage?: string): string | null {
  const digitsOnly = rawPhone.replace(/[^\d]/g, '');
  if (digitsOnly.length < 8 || digitsOnly.length > 15) {
    return null;
  }
  const base = `https://wa.me/${digitsOnly}`;
  if (prefillMessage && prefillMessage.trim().length > 0) {
    return `${base}?text=${encodeURIComponent(prefillMessage.trim())}`;
  }
  return base;
}

export function filterGalleryItems(items: GalleryItem[], category: GalleryFilter): GalleryItem[] {
  if (category === 'All') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

export function getNextLightboxIndex(
  currentIndex: number,
  total: number,
  direction: 'prev' | 'next'
): number {
  if (total <= 0) {
    return -1;
  }
  if (direction === 'next') {
    return (currentIndex + 1) % total;
  }
  return (currentIndex - 1 + total) % total;
}

export function validateGalleryImageInput(
  title: string,
  category: MehendiCategory | string,
  imageUrl: string
): { valid: boolean; error?: string } {
  if (!title.trim()) {
    return { valid: false, error: 'Please provide a title for the Mehendi design.' };
  }
  if (!category.trim()) {
    return { valid: false, error: 'Please select a design category.' };
  }
  const trimmedUrl = imageUrl.trim();
  if (!trimmedUrl) {
    return { valid: false, error: 'Please enter an image URL or upload an image file.' };
  }
  const isAllowedUrl =
    trimmedUrl.startsWith('/') ||
    trimmedUrl.startsWith('https://') ||
    trimmedUrl.startsWith('http://') ||
    trimmedUrl.startsWith('data:image/');
  if (!isAllowedUrl) {
    return {
      valid: false,
      error: 'Image path must start with /, https://, http://, or be an uploaded image.',
    };
  }
  return { valid: true };
}

export function validateReviewInput(input: {
  customerName: string;
  rating: number;
  reviewText: string;
}): { valid: boolean; error?: string } {
  const name = input.customerName.trim();
  const text = input.reviewText.trim();
  if (name.length < 2 || name.length > 80) {
    return { valid: false, error: 'Please enter your name (2 to 80 characters).' };
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { valid: false, error: 'Please select a star rating from 1 to 5.' };
  }
  if (text.length < 10 || text.length > 1000) {
    return { valid: false, error: 'Please share at least 10 characters about your experience.' };
  }
  return { valid: true };
}

export function validateServiceInput(input: {
  name: string;
  priceLabel: string;
  description: string;
}): { valid: boolean; error?: string } {
  if (!input.name.trim()) {
    return { valid: false, error: 'Service name is required.' };
  }
  if (!input.priceLabel.trim()) {
    return { valid: false, error: 'Please enter a price or price range (e.g. ₹1,500 – ₹4,000).' };
  }
  if (!input.description.trim()) {
    return { valid: false, error: 'Please provide a brief service description.' };
  }
  return { valid: true };
}

export function validateUploadFileMeta(
  file: { type: string; size: number; name?: string },
  maxBytes = 5 * 1024 * 1024
): { valid: boolean; error?: string } {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `${file.name ? `"${file.name}"` : 'Selected file'} must be a JPG, PNG, WebP, or GIF image.`,
    };
  }
  if (file.size <= 0 || file.size > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return {
      valid: false,
      error: `${file.name ? `"${file.name}"` : 'Selected image'} exceeds the ${maxMb} MB size limit.`,
    };
  }
  return { valid: true };
}

export function formatShortDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '';
  }
}

export function shouldShowScrollToTop(
  heroBottom: number | null,
  scrollY: number,
  headerOffset = 80,
  fallbackScrollY = 560
): boolean {
  if (typeof heroBottom === 'number' && Number.isFinite(heroBottom)) {
    return heroBottom <= headerOffset && scrollY > 120;
  }
  return scrollY >= fallbackScrollY;
}

export function validateSeoSettingsInput(input: {
  seoTitle: string;
  seoDescription: string;
}): { valid: boolean; error?: string } {
  const title = input.seoTitle.trim();
  const description = input.seoDescription.trim();

  if (title.length < 5 || title.length > 120) {
    return {
      valid: false,
      error: 'Global page title must be between 5 and 120 characters.',
    };
  }
  if (description.length < 20 || description.length > 320) {
    return {
      valid: false,
      error: 'Meta description must be between 20 and 320 characters.',
    };
  }
  return { valid: true };
}

export function loadPortfolioConfig(storage?: Pick<Storage, 'getItem'>): PortfolioConfig {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) {
      return INITIAL_PORTFOLIO_CONFIG;
    }
    const raw = store.getItem(PORTFOLIO_STORAGE_KEY);
    if (!raw) {
      const legacyV2 = store.getItem(LEGACY_STORAGE_KEY_V2);
      if (legacyV2) {
        const parsedLegacy = JSON.parse(legacyV2) as Partial<PortfolioConfig>;
        return {
          ...INITIAL_PORTFOLIO_CONFIG,
          contact: {
            ...INITIAL_PORTFOLIO_CONFIG.contact,
            ...(parsedLegacy.contact ?? {}),
          },
          pricing:
            Array.isArray(parsedLegacy.pricing) && parsedLegacy.pricing.length === 6
              ? parsedLegacy.pricing
              : INITIAL_PORTFOLIO_CONFIG.pricing,
        };
      }
      return INITIAL_PORTFOLIO_CONFIG;
    }
    const parsed = JSON.parse(raw) as Partial<PortfolioConfig>;
    return {
      ...INITIAL_PORTFOLIO_CONFIG,
      ...parsed,
      heroImage: INITIAL_PORTFOLIO_CONFIG.heroImage,
      heroDetailImage: INITIAL_PORTFOLIO_CONFIG.heroDetailImage,
      aboutImage: INITIAL_PORTFOLIO_CONFIG.aboutImage,
      contact: {
        ...INITIAL_PORTFOLIO_CONFIG.contact,
        ...(parsed.contact ?? {}),
      },
      gallery:
        Array.isArray(parsed.gallery) && parsed.gallery.length > 0
          ? parsed.gallery
          : INITIAL_PORTFOLIO_CONFIG.gallery,
      pricing:
        Array.isArray(parsed.pricing) && parsed.pricing.length > 0
          ? parsed.pricing
          : INITIAL_PORTFOLIO_CONFIG.pricing,
    };
  } catch {
    return INITIAL_PORTFOLIO_CONFIG;
  }
}

export function savePortfolioConfig(
  config: PortfolioConfig,
  storage?: Pick<Storage, 'setItem'>
): boolean {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) {
      return false;
    }
    store.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}
