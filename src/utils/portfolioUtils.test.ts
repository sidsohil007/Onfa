import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  filterGalleryItems,
  getNextLightboxIndex,
  loadPortfolioConfig,
  normalizeInstagramUsername,
  savePortfolioConfig,
  shouldShowScrollToTop,
  validateGalleryImageInput,
  validateReviewInput,
  validateSeoSettingsInput,
  validateServiceInput,
  validateUploadFileMeta,
} from './portfolioUtils';
import { INITIAL_PORTFOLIO_CONFIG } from '../data/portfolioConfig';
import {
  hashPassword,
  revokeSessionToken,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../../server/auth';
import { detectImageFormatFromBuffer, resolveSafeUploadFile } from '../../server/upload';

test('normalizeInstagramUsername handles @handles, URLs, and invalid strings', () => {
  assert.equal(normalizeInstagramUsername('@mandy.art'), 'mandy.art');
  assert.equal(normalizeInstagramUsername('  mandy_henna  '), 'mandy_henna');
  assert.equal(
    normalizeInstagramUsername('https://www.instagram.com/mandy.art/?igsh=123'),
    'mandy.art'
  );
  assert.equal(normalizeInstagramUsername(''), '');
  assert.equal(normalizeInstagramUsername('invalid handle with spaces'), '');
});

test('buildInstagramUrl constructs universal profile URL or returns null when unset', () => {
  assert.equal(buildInstagramUrl(''), null);
  assert.equal(buildInstagramUrl('@mandy.art'), 'https://www.instagram.com/mandy.art/');
  assert.equal(
    buildInstagramUrl('https://instagram.com/mandy_studio/'),
    'https://www.instagram.com/mandy_studio/'
  );
});

test('buildWhatsAppUrl formats clean wa.me link with optional encoded message', () => {
  assert.equal(buildWhatsAppUrl(''), null);
  assert.equal(buildWhatsAppUrl('1234'), null);
  assert.equal(
    buildWhatsAppUrl('+91 98765-43210', 'Hello Mandy Art'),
    'https://wa.me/919876543210?text=Hello%20Mandy%20Art'
  );
});

test('filterGalleryItems returns all items or exact category matches', () => {
  const all = filterGalleryItems(INITIAL_PORTFOLIO_CONFIG.gallery, 'All');
  assert.equal(all.length, INITIAL_PORTFOLIO_CONFIG.gallery.length);

  const bridal = filterGalleryItems(INITIAL_PORTFOLIO_CONFIG.gallery, 'Bridal Mehendi');
  assert.equal(bridal.length, 1);
  assert.equal(bridal[0].category, 'Bridal Mehendi');

  const rajasthani = filterGalleryItems(INITIAL_PORTFOLIO_CONFIG.gallery, 'Rajasthani Mehendi');
  assert.equal(rajasthani.length, 1);
  assert.equal(rajasthani[0].category, 'Rajasthani Mehendi');

  const handsFeet = filterGalleryItems(INITIAL_PORTFOLIO_CONFIG.gallery, 'Hands & Feet Mehendi');
  assert.equal(handsFeet.length, 1);
  assert.equal(handsFeet[0].category, 'Hands & Feet Mehendi');
});

test('initial gallery uses unique images with zero duplicates', () => {
  const urls = INITIAL_PORTFOLIO_CONFIG.gallery.map((item) => item.imageUrl);
  const uniqueUrls = new Set(urls);
  assert.equal(uniqueUrls.size, 7);
  assert.equal(uniqueUrls.size, urls.length);
  assert.equal(uniqueUrls.has(INITIAL_PORTFOLIO_CONFIG.heroImage), false);
  assert.equal(uniqueUrls.has(INITIAL_PORTFOLIO_CONFIG.aboutImage), false);
});

test('getNextLightboxIndex wraps cleanly forward and backward', () => {
  assert.equal(getNextLightboxIndex(0, 6, 'prev'), 5);
  assert.equal(getNextLightboxIndex(5, 6, 'next'), 0);
  assert.equal(getNextLightboxIndex(2, 6, 'next'), 3);
  assert.equal(getNextLightboxIndex(0, 0, 'next'), -1);
});

test('validateGalleryImageInput checks title, category, and safe image path', () => {
  assert.equal(
    validateGalleryImageInput('', 'Bridal Mehendi', '/src/assets/images/test.jpg').valid,
    false
  );
  assert.equal(validateGalleryImageInput('Bridal Motif', 'Bridal Mehendi', 'ftp://bad').valid, false);
  assert.equal(
    validateGalleryImageInput('Bridal Motif', 'Bridal Mehendi', '/src/assets/images/test.jpg')
      .valid,
    true
  );
});

test('loadPortfolioConfig and savePortfolioConfig round-trip safely', () => {
  const mem: Record<string, string> = {};
  const mockStorage = {
    getItem: (k: string) => mem[k] ?? null,
    setItem: (k: string, v: string) => {
      mem[k] = v;
    },
  };

  const updated = {
    ...INITIAL_PORTFOLIO_CONFIG,
    contact: {
      ...INITIAL_PORTFOLIO_CONFIG.contact,
      instagramUsername: 'mandy.henna',
    },
  };

  assert.equal(savePortfolioConfig(updated, mockStorage), true);
  const loaded = loadPortfolioConfig(mockStorage);
  assert.equal(loaded.contact.instagramUsername, 'mandy.henna');
  assert.equal(loaded.pricing.length, 6);

  mem['mandy_art_portfolio_config_v3'] = '{broken json';
  const fallback = loadPortfolioConfig(mockStorage);
  assert.equal(fallback.brandName, 'Mandy Art');
});

test('initial pricing contains exact 6 Ahmedabad reference packages unpublished until confirmed', () => {
  assert.equal(INITIAL_PORTFOLIO_CONFIG.pricing.length, 6);
  assert.equal(INITIAL_PORTFOLIO_CONFIG.pricing[0].priceLabel, '₹300 – ₹1,000');
  assert.equal(INITIAL_PORTFOLIO_CONFIG.pricing[4].priceLabel, '₹4,499');
  assert.equal(
    INITIAL_PORTFOLIO_CONFIG.pricing.every(
      (tier) => tier.isReferencePrice === true && tier.isPublished === false
    ),
    true
  );
  assert.equal(
    INITIAL_PORTFOLIO_CONFIG.pricing.filter((tier) => tier.isBridalHighlight).length,
    3
  );
});

test('validateReviewInput enforces name, 1-5 rating, and review length', () => {
  assert.equal(
    validateReviewInput({ customerName: 'A', rating: 5, reviewText: 'Amazing bridal henna!' }).valid,
    false
  );
  assert.equal(
    validateReviewInput({ customerName: 'Ananya', rating: 6, reviewText: 'Amazing bridal henna!' })
      .valid,
    false
  );
  assert.equal(
    validateReviewInput({ customerName: 'Ananya', rating: 5, reviewText: 'Short' }).valid,
    false
  );
  assert.equal(
    validateReviewInput({
      customerName: 'Ananya Sharma',
      rating: 5,
      reviewText: 'Loved the deep organic stain and intricate bridal storytelling!',
    }).valid,
    true
  );
});

test('validateServiceInput and validateUploadFileMeta validate inputs and file limits', () => {
  assert.equal(
    validateServiceInput({ name: '', priceLabel: '₹500', description: 'Arabic vine' }).valid,
    false
  );
  assert.equal(
    validateServiceInput({ name: 'Arabic Hand', priceLabel: '₹500 – ₹1,000', description: 'Floral' })
      .valid,
    true
  );
  assert.equal(
    validateUploadFileMeta({ type: 'image/svg+xml', size: 1024, name: 'xss.svg' }).valid,
    false
  );
  assert.equal(
    validateUploadFileMeta({ type: 'image/jpeg', size: 6 * 1024 * 1024, name: 'huge.jpg' }).valid,
    false
  );
  assert.equal(
    validateUploadFileMeta({ type: 'image/png', size: 120000, name: 'bridal.png' }).valid,
    true
  );
});

test('server auth scrypt hashing and HMAC session tokens verify and revoke properly', () => {
  const hash = hashPassword('MandyBridal!2026');
  assert.equal(verifyPassword('MandyBridal!2026', hash), true);
  assert.equal(verifyPassword('WrongPassword', hash), false);

  const token = signSessionToken(1, 'owner@mandyart.in');
  const verified = verifySessionToken(token);
  assert.equal(verified?.email, 'owner@mandyart.in');
  assert.equal(verified?.role, 'admin');

  revokeSessionToken(token);
  assert.equal(verifySessionToken(token), null);
});

test('server upload magic-byte detector and path confinement reject spoofed or traversal paths', () => {
  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(detectImageFormatFromBuffer(pngHeader), 'png');

  const fakeSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.equal(detectImageFormatFromBuffer(fakeSvg), null);

  assert.equal(resolveSafeUploadFile('../etc/passwd'), null);
  assert.equal(resolveSafeUploadFile('valid-uuid_123.png') !== null, true);
});

test('shouldShowScrollToTop reveals button only after scrolling past hero section', () => {
  assert.equal(shouldShowScrollToTop(720, 0), false);
  assert.equal(shouldShowScrollToTop(140, 600), false);
  assert.equal(shouldShowScrollToTop(75, 820), true);
  assert.equal(shouldShowScrollToTop(-120, 1200), true);
  assert.equal(shouldShowScrollToTop(0, 0), false);
  assert.equal(shouldShowScrollToTop(null, 400), false);
  assert.equal(shouldShowScrollToTop(null, 600), true);
});

test('validateSeoSettingsInput enforces title and description bounds', () => {
  assert.equal(
    validateSeoSettingsInput({ seoTitle: 'Hi', seoDescription: 'Valid length meta description for Mandy Art studio.' }).valid,
    false
  );
  assert.equal(
    validateSeoSettingsInput({ seoTitle: 'Mandy Art – Bridal Henna', seoDescription: 'Too short' }).valid,
    false
  );
  assert.equal(
    validateSeoSettingsInput({
      seoTitle: 'Mandy Art – Ahmedabad Bridal Mehendi Studio',
      seoDescription:
        'Book luxury bridal, Rajasthani, and Arabic Mehendi artistry in Ahmedabad with Mandy Art.',
    }).valid,
    true
  );
});
