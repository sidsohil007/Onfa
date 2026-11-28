import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { INITIAL_PORTFOLIO_CONFIG } from '../src/data/portfolioConfig.ts';
import type {
  ActivityLogEntry,
  CustomerReview,
  GalleryItem,
  PricingMotif,
  PricingTier,
  ReviewStatus,
  SiteSettings,
} from '../src/data/portfolioConfig.ts';
import { hashPassword, normalizeEmail } from './auth.ts';
import { deleteUploadedFileIfLocal } from './upload.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.resolve(DATA_DIR, 'mandy_art.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      alt TEXT NOT NULL,
      description TEXT NOT NULL,
      application_time TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Bridal Mehendi',
      price_label TEXT NOT NULL,
      description TEXT NOT NULL,
      duration TEXT NOT NULL DEFAULT '',
      motif TEXT NOT NULL DEFAULT 'bridal-lotus',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_reference_price INTEGER NOT NULL DEFAULT 1,
      is_published INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      review_text TEXT NOT NULL,
      photo_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      brand_name TEXT NOT NULL,
      logo_url TEXT NOT NULL DEFAULT '',
      instagram_username TEXT NOT NULL DEFAULT '',
      instagram_url TEXT NOT NULL DEFAULT '',
      whatsapp_number TEXT NOT NULL DEFAULT '',
      service_location TEXT NOT NULL,
      availability_note TEXT NOT NULL,
      about_tagline TEXT NOT NULL,
      about_heading TEXT NOT NULL,
      about_paragraphs TEXT NOT NULL,
      about_image TEXT NOT NULL,
      contact_heading TEXT NOT NULL,
      contact_description TEXT NOT NULL,
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const settingsColumns = db.prepare('PRAGMA table_info(settings)').all() as Array<{
    name: string;
  }>;
  const colNames = new Set(settingsColumns.map((c) => c.name));
  if (!colNames.has('seo_title')) {
    db.exec("ALTER TABLE settings ADD COLUMN seo_title TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has('seo_description')) {
    db.exec("ALTER TABLE settings ADD COLUMN seo_description TEXT NOT NULL DEFAULT '';");
  }
}

function seedInitialData(): void {
  const now = new Date().toISOString();

  const galleryCountRow = db.prepare('SELECT COUNT(*) as count FROM gallery').get() as {
    count: number;
  };
  if (galleryCountRow.count === 0) {
    const insertGallery = db.prepare(`
      INSERT INTO gallery (id, title, category, image_url, alt, description, application_time, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    INITIAL_PORTFOLIO_CONFIG.gallery.forEach((item, idx) => {
      insertGallery.run(
        item.id,
        item.title,
        item.category,
        item.imageUrl,
        item.alt,
        item.description,
        item.applicationTime,
        idx,
        now
      );
    });
  }

  const serviceCountRow = db.prepare('SELECT COUNT(*) as count FROM services').get() as {
    count: number;
  };
  if (serviceCountRow.count === 0) {
    const insertService = db.prepare(`
      INSERT INTO services (
        id, name, category, price_label, description, duration, motif,
        is_featured, is_reference_price, is_published, sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    INITIAL_PORTFOLIO_CONFIG.pricing.forEach((tier, idx) => {
      insertService.run(
        tier.id,
        tier.name,
        tier.category,
        tier.priceLabel,
        tier.description,
        tier.duration ?? '',
        tier.motif,
        tier.isBridalHighlight ? 1 : 0,
        tier.isReferencePrice ? 1 : 0,
        tier.isPublished ? 1 : 0,
        idx,
        now
      );
    });
  }

  const settingsRow = db.prepare('SELECT COUNT(*) as count FROM settings WHERE id = 1').get() as {
    count: number;
  };
  if (settingsRow.count === 0) {
    const s = INITIAL_PORTFOLIO_CONFIG.settings;
    db.prepare(`
      INSERT INTO settings (
        id, brand_name, logo_url, instagram_username, instagram_url, whatsapp_number,
        service_location, availability_note, about_tagline, about_heading, about_paragraphs,
        about_image, contact_heading, contact_description, seo_title, seo_description, updated_at
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      s.brandName,
      s.logoUrl,
      s.instagramUsername,
      s.instagramUrl,
      s.whatsappNumber,
      s.serviceLocation,
      s.availabilityNote,
      s.aboutTagline,
      s.aboutHeading,
      JSON.stringify(s.aboutParagraphs),
      s.aboutImage,
      s.contactHeading,
      s.contactDescription,
      s.seoTitle,
      s.seoDescription,
      now
    );
  }
}

initSchema();
seedInitialData();

export function logActivity(action: string, detail: string): void {
  db.prepare('INSERT INTO activity_log (action, detail, created_at) VALUES (?, ?, ?)').run(
    action,
    detail,
    new Date().toISOString()
  );
}

// --- Users / Admin Auth ---

export function getAdminCount(): number {
  const row = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get() as {
    count: number;
  };
  return row.count;
}

export function findAdminByEmail(email: string): {
  id: number;
  email: string;
  password_hash: string;
  role: string;
} | null {
  const row = db
    .prepare("SELECT id, email, password_hash, role FROM users WHERE email = ? AND role = 'admin'")
    .get(normalizeEmail(email)) as
    | { id: number; email: string; password_hash: string; role: string }
    | undefined;
  return row ?? null;
}

export function createFirstAdmin(email: string, password: string): { id: number; email: string } {
  const normalized = normalizeEmail(email);
  const passwordHash = hashPassword(password);
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    const existing = db
      .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'")
      .get() as { count: number };
    if (existing.count > 0) {
      throw new Error('ADMIN_ALREADY_EXISTS');
    }
    const result = db
      .prepare("INSERT INTO users (email, password_hash, role, created_at) VALUES (?, ?, 'admin', ?)")
      .run(normalized, passwordHash, now);
    db.exec('COMMIT;');
    logActivity('Admin Account Configured', `Admin access claimed for ${normalized}`);
    return { id: Number(result.lastInsertRowid), email: normalized };
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

// --- Gallery ---

interface GalleryRow {
  id: string;
  title: string;
  category: string;
  image_url: string;
  alt: string;
  description: string;
  application_time: string;
  sort_order: number;
  created_at: string;
}

function mapGalleryRow(row: GalleryRow): GalleryItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category as GalleryItem['category'],
    imageUrl: row.image_url,
    alt: row.alt,
    description: row.description,
    applicationTime: row.application_time,
    createdAt: row.created_at,
  };
}

export function listGallery(): GalleryItem[] {
  const rows = db
    .prepare('SELECT * FROM gallery ORDER BY sort_order ASC, created_at DESC')
    .all() as unknown as GalleryRow[];
  return rows.map(mapGalleryRow);
}

export function createGalleryItem(input: {
  title: string;
  category: string;
  imageUrl: string;
  alt?: string;
  description: string;
  applicationTime: string;
}): GalleryItem {
  const id = `art-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const minSortRow = db.prepare('SELECT COALESCE(MIN(sort_order), 0) as minSort FROM gallery').get() as {
    minSort: number;
  };
  const nextSort = minSortRow.minSort - 1;
  const altText =
    input.alt && input.alt.trim() ? input.alt.trim() : `${input.title.trim()} — ${input.category}`;

  db.prepare(`
    INSERT INTO gallery (id, title, category, image_url, alt, description, application_time, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.title.trim(),
    input.category.trim(),
    input.imageUrl.trim(),
    altText,
    input.description.trim(),
    input.applicationTime.trim() || '1 – 2 hours',
    nextSort,
    now
  );

  logActivity('Photo Added', `${input.title.trim()} (${input.category.trim()})`);
  const created = db.prepare('SELECT * FROM gallery WHERE id = ?').get(id) as unknown as GalleryRow;
  return mapGalleryRow(created);
}

export function updateGalleryItem(
  id: string,
  updates: Partial<{
    title: string;
    category: string;
    imageUrl: string;
    alt: string;
    description: string;
    applicationTime: string;
  }>
): GalleryItem | null {
  const existing = db.prepare('SELECT * FROM gallery WHERE id = ?').get(id) as unknown as
    | GalleryRow
    | undefined;
  if (!existing) {
    return null;
  }

  const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
  const nextCategory = updates.category !== undefined ? updates.category.trim() : existing.category;
  const nextImageUrl = updates.imageUrl !== undefined ? updates.imageUrl.trim() : existing.image_url;
  const nextAlt =
    updates.alt !== undefined
      ? updates.alt.trim()
      : updates.title !== undefined || updates.category !== undefined
        ? `${nextTitle} — ${nextCategory}`
        : existing.alt;
  const nextDesc =
    updates.description !== undefined ? updates.description.trim() : existing.description;
  const nextTime =
    updates.applicationTime !== undefined
      ? updates.applicationTime.trim()
      : existing.application_time;

  if (nextImageUrl !== existing.image_url) {
    deleteUploadedFileIfLocal(existing.image_url);
  }

  db.prepare(`
    UPDATE gallery
    SET title = ?, category = ?, image_url = ?, alt = ?, description = ?, application_time = ?
    WHERE id = ?
  `).run(nextTitle, nextCategory, nextImageUrl, nextAlt, nextDesc, nextTime, id);

  logActivity('Photo Updated', `${nextTitle} (${nextCategory})`);
  const updated = db.prepare('SELECT * FROM gallery WHERE id = ?').get(id) as unknown as GalleryRow;
  return mapGalleryRow(updated);
}

export function deleteGalleryItem(id: string): boolean {
  const existing = db.prepare('SELECT * FROM gallery WHERE id = ?').get(id) as unknown as
    | GalleryRow
    | undefined;
  if (!existing) {
    return false;
  }
  db.prepare('DELETE FROM gallery WHERE id = ?').run(id);
  deleteUploadedFileIfLocal(existing.image_url);
  logActivity('Photo Deleted', `${existing.title} (${existing.category})`);
  return true;
}

// --- Services / Pricing ---

interface ServiceRow {
  id: string;
  name: string;
  category: string;
  price_label: string;
  description: string;
  duration: string;
  motif: string;
  is_featured: number;
  is_reference_price: number;
  is_published: number;
  sort_order: number;
  updated_at: string;
}

function mapServiceRow(row: ServiceRow): PricingTier {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    priceLabel: row.price_label,
    description: row.description,
    duration: row.duration || undefined,
    motif: (row.motif || 'bridal-lotus') as PricingMotif,
    isBridalHighlight: row.is_featured === 1,
    isReferencePrice: row.is_reference_price === 1,
    isPublished: row.is_published === 1,
    updatedAt: row.updated_at,
  };
}

export function listServices(onlyPublished = false): PricingTier[] {
  const sql = onlyPublished
    ? 'SELECT * FROM services WHERE is_published = 1 ORDER BY sort_order ASC, updated_at DESC'
    : 'SELECT * FROM services ORDER BY sort_order ASC, updated_at DESC';
  const rows = db.prepare(sql).all() as unknown as ServiceRow[];
  return rows.map(mapServiceRow);
}

export function createService(input: {
  name: string;
  category: string;
  priceLabel: string;
  description: string;
  duration?: string;
  motif?: PricingMotif;
  isFeatured?: boolean;
  isPublished?: boolean;
  isReferencePrice?: boolean;
}): PricingTier {
  const id = `svc-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const maxSortRow = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as maxSort FROM services').get() as {
    maxSort: number;
  };
  const nextSort = maxSortRow.maxSort + 1;

  db.prepare(`
    INSERT INTO services (
      id, name, category, price_label, description, duration, motif,
      is_featured, is_reference_price, is_published, sort_order, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.name.trim(),
    input.category.trim() || 'Bridal Mehendi',
    input.priceLabel.trim(),
    input.description.trim(),
    (input.duration ?? '').trim(),
    input.motif ?? 'bridal-lotus',
    input.isFeatured ? 1 : 0,
    input.isReferencePrice ? 1 : 0,
    input.isPublished !== false ? 1 : 0,
    nextSort,
    now
  );

  logActivity('Service Added', `${input.name.trim()} (${input.priceLabel.trim()})`);
  const created = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as unknown as ServiceRow;
  return mapServiceRow(created);
}

export function updateService(
  id: string,
  updates: Partial<{
    name: string;
    category: string;
    priceLabel: string;
    description: string;
    duration: string;
    motif: PricingMotif;
    isFeatured: boolean;
    isReferencePrice: boolean;
    isPublished: boolean;
  }>
): PricingTier | null {
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as unknown as
    | ServiceRow
    | undefined;
  if (!existing) {
    return null;
  }

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  const nextCategory = updates.category !== undefined ? updates.category.trim() : existing.category;
  const nextPrice = updates.priceLabel !== undefined ? updates.priceLabel.trim() : existing.price_label;
  const nextDesc =
    updates.description !== undefined ? updates.description.trim() : existing.description;
  const nextDuration = updates.duration !== undefined ? updates.duration.trim() : existing.duration;
  const nextMotif = updates.motif !== undefined ? updates.motif : existing.motif;
  const nextFeatured =
    updates.isFeatured !== undefined ? (updates.isFeatured ? 1 : 0) : existing.is_featured;
  const nextPublished =
    updates.isPublished !== undefined ? (updates.isPublished ? 1 : 0) : existing.is_published;
  const nextRef =
    updates.isReferencePrice !== undefined
      ? updates.isReferencePrice
        ? 1
        : 0
      : updates.priceLabel !== undefined || nextPublished === 1
        ? 0
        : existing.is_reference_price;
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE services
    SET name = ?, category = ?, price_label = ?, description = ?, duration = ?, motif = ?,
        is_featured = ?, is_reference_price = ?, is_published = ?, updated_at = ?
    WHERE id = ?
  `).run(
    nextName,
    nextCategory,
    nextPrice,
    nextDesc,
    nextDuration,
    nextMotif,
    nextFeatured,
    nextRef,
    nextPublished,
    now,
    id
  );

  logActivity('Service Updated', `${nextName} · ${nextPrice}`);
  const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as unknown as ServiceRow;
  return mapServiceRow(updated);
}

export function publishAllServices(): PricingTier[] {
  const now = new Date().toISOString();
  db.prepare('UPDATE services SET is_published = 1, is_reference_price = 0, updated_at = ?').run(now);
  logActivity('All Prices Confirmed', 'Published all Mehendi service rates to live website');
  return listServices(false);
}

export function deleteService(id: string): boolean {
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as unknown as
    | ServiceRow
    | undefined;
  if (!existing) {
    return false;
  }
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  logActivity('Service Removed', existing.name);
  return true;
}

// --- Reviews ---

interface ReviewRow {
  id: string;
  customer_name: string;
  rating: number;
  review_text: string;
  photo_url: string;
  status: string;
  is_featured: number;
  created_at: string;
}

function mapReviewRow(row: ReviewRow): CustomerReview {
  return {
    id: row.id,
    customerName: row.customer_name,
    rating: row.rating,
    reviewText: row.review_text,
    photoUrl: row.photo_url || undefined,
    status: row.status as ReviewStatus,
    isFeatured: row.is_featured === 1,
    createdAt: row.created_at,
  };
}

export function listPublicApprovedReviews(): CustomerReview[] {
  const rows = db
    .prepare("SELECT * FROM reviews WHERE status = 'approved' ORDER BY is_featured DESC, created_at DESC")
    .all() as unknown as ReviewRow[];
  return rows.map(mapReviewRow);
}

export function listAllReviewsAdmin(): CustomerReview[] {
  const rows = db
    .prepare('SELECT * FROM reviews ORDER BY created_at DESC')
    .all() as unknown as ReviewRow[];
  return rows.map(mapReviewRow);
}

export function createPendingReview(input: {
  customerName: string;
  rating: number;
  reviewText: string;
  photoUrl?: string;
}): CustomerReview {
  const id = `rev-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO reviews (id, customer_name, rating, review_text, photo_url, status, is_featured, created_at)
    VALUES (?, ?, ?, ?, ?, 'pending', 0, ?)
  `).run(
    id,
    input.customerName.trim(),
    input.rating,
    input.reviewText.trim(),
    (input.photoUrl ?? '').trim(),
    now
  );

  logActivity('New Review Submitted', `Pending approval from ${input.customerName.trim()} (${input.rating}★)`);
  const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as unknown as ReviewRow;
  return mapReviewRow(created);
}

export function updateReviewModeration(
  id: string,
  updates: Partial<{ status: ReviewStatus; isFeatured: boolean }>
): CustomerReview | null {
  const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as unknown as
    | ReviewRow
    | undefined;
  if (!existing) {
    return null;
  }

  const nextStatus = updates.status ?? (existing.status as ReviewStatus);
  const nextFeatured =
    updates.isFeatured !== undefined ? (updates.isFeatured ? 1 : 0) : existing.is_featured;

  db.prepare('UPDATE reviews SET status = ?, is_featured = ? WHERE id = ?').run(
    nextStatus,
    nextFeatured,
    id
  );

  logActivity(
    'Review Moderated',
    `${existing.customer_name} marked as ${nextStatus}${nextFeatured === 1 ? ' (Featured)' : ''}`
  );
  const updated = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as unknown as ReviewRow;
  return mapReviewRow(updated);
}

export function deleteReview(id: string): boolean {
  const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as unknown as
    | ReviewRow
    | undefined;
  if (!existing) {
    return false;
  }
  db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  if (existing.photo_url) {
    deleteUploadedFileIfLocal(existing.photo_url);
  }
  logActivity('Review Deleted', `Removed review from ${existing.customer_name}`);
  return true;
}

// --- Settings ---

interface SettingsRow {
  id: number;
  brand_name: string;
  logo_url: string;
  instagram_username: string;
  instagram_url: string;
  whatsapp_number: string;
  service_location: string;
  availability_note: string;
  about_tagline: string;
  about_heading: string;
  about_paragraphs: string;
  about_image: string;
  contact_heading: string;
  contact_description: string;
  seo_title?: string;
  seo_description?: string;
  updated_at: string;
}

function mapSettingsRow(row: SettingsRow): SiteSettings {
  let parsedParagraphs = INITIAL_PORTFOLIO_CONFIG.settings.aboutParagraphs;
  try {
    const arr = JSON.parse(row.about_paragraphs);
    if (Array.isArray(arr) && arr.length > 0) {
      parsedParagraphs = arr.map(String);
    }
  } catch {
    // fallback to default paragraphs
  }

  return {
    brandName: row.brand_name,
    logoUrl: row.logo_url,
    instagramUsername: row.instagram_username,
    instagramUrl: row.instagram_url,
    whatsappNumber: row.whatsapp_number,
    serviceLocation: row.service_location,
    availabilityNote: row.availability_note,
    aboutTagline: row.about_tagline,
    aboutHeading: row.about_heading,
    aboutParagraphs: parsedParagraphs,
    aboutImage: row.about_image,
    contactHeading: row.contact_heading,
    contactDescription: row.contact_description,
    seoTitle: row.seo_title?.trim() || INITIAL_PORTFOLIO_CONFIG.settings.seoTitle,
    seoDescription: row.seo_description?.trim() || INITIAL_PORTFOLIO_CONFIG.settings.seoDescription,
    updatedAt: row.updated_at,
  };
}

export function getSettings(): SiteSettings {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get() as unknown as SettingsRow;
  return mapSettingsRow(row);
}

export function updateSettings(updates: Partial<SiteSettings>): SiteSettings {
  const current = getSettings();
  const next: SiteSettings = {
    ...current,
    ...updates,
    aboutParagraphs:
      Array.isArray(updates.aboutParagraphs) && updates.aboutParagraphs.length > 0
        ? updates.aboutParagraphs.map((p) => p.trim()).filter(Boolean)
        : current.aboutParagraphs,
    updatedAt: new Date().toISOString(),
  };

  if (updates.logoUrl !== undefined && updates.logoUrl !== current.logoUrl) {
    deleteUploadedFileIfLocal(current.logoUrl);
  }
  if (updates.aboutImage !== undefined && updates.aboutImage !== current.aboutImage) {
    deleteUploadedFileIfLocal(current.aboutImage);
  }

  db.prepare(`
    UPDATE settings
    SET brand_name = $brandName, logo_url = $logoUrl, instagram_username = $instagramUsername,
        instagram_url = $instagramUrl, whatsapp_number = $whatsappNumber,
        service_location = $serviceLocation, availability_note = $availabilityNote,
        about_tagline = $aboutTagline, about_heading = $aboutHeading,
        about_paragraphs = $aboutParagraphs, about_image = $aboutImage,
        contact_heading = $contactHeading, contact_description = $contactDescription,
        seo_title = $seoTitle, seo_description = $seoDescription,
        updated_at = $updatedAt
    WHERE id = 1
  `).run({
    $brandName: next.brandName.trim() || 'Mandy Art',
    $logoUrl: next.logoUrl.trim(),
    $instagramUsername: next.instagramUsername.trim(),
    $instagramUrl: next.instagramUrl.trim(),
    $whatsappNumber: next.whatsappNumber.trim(),
    $serviceLocation: next.serviceLocation.trim(),
    $availabilityNote: next.availabilityNote.trim(),
    $aboutTagline: next.aboutTagline.trim(),
    $aboutHeading: next.aboutHeading.trim(),
    $aboutParagraphs: JSON.stringify(next.aboutParagraphs),
    $aboutImage: next.aboutImage.trim() || INITIAL_PORTFOLIO_CONFIG.settings.aboutImage,
    $contactHeading: next.contactHeading.trim(),
    $contactDescription: next.contactDescription.trim(),
    $seoTitle: next.seoTitle.trim() || INITIAL_PORTFOLIO_CONFIG.settings.seoTitle,
    $seoDescription: next.seoDescription.trim() || INITIAL_PORTFOLIO_CONFIG.settings.seoDescription,
    $updatedAt: next.updatedAt ?? new Date().toISOString(),
  });

  const isSeoOnlyUpdate =
    (updates.seoTitle !== undefined || updates.seoDescription !== undefined) &&
    updates.brandName === undefined &&
    updates.instagramUsername === undefined &&
    updates.aboutHeading === undefined;

  logActivity(
    isSeoOnlyUpdate ? 'SEO Settings Updated' : 'Website Settings Updated',
    isSeoOnlyUpdate
      ? `Updated global title (${next.seoTitle.trim()}) and meta description`
      : 'Updated studio branding, social links, or contact details'
  );
  return getSettings();
}

export function listRecentActivity(limit = 12): ActivityLogEntry[] {
  const rows = db
    .prepare('SELECT id, action, detail, created_at FROM activity_log ORDER BY id DESC LIMIT ?')
    .all(limit) as unknown as Array<{
    id: number;
    action: string;
    detail: string;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    action: r.action,
    detail: r.detail,
    createdAt: r.created_at,
  }));
}
