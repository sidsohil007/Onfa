import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import {
  extractBearerToken,
  isValidEmail,
  normalizeEmail,
  requireAdmin,
  revokeSessionToken,
  signSessionToken,
  timingSafeStringEqual,
  verifyPassword,
  verifySessionToken,
} from './server/auth.ts';
import type { AuthenticatedRequest } from './server/auth.ts';
import {
  createFirstAdmin,
  createGalleryItem,
  createPendingReview,
  createService,
  deleteGalleryItem,
  deleteReview,
  deleteService,
  findAdminByEmail,
  getAdminCount,
  getSettings,
  listAllReviewsAdmin,
  listGallery,
  listPublicApprovedReviews,
  listRecentActivity,
  listServices,
  publishAllServices,
  updateGalleryItem,
  updateReviewModeration,
  updateService,
  updateSettings,
} from './server/db.ts';
import {
  galleryMulter,
  resolveSafeUploadFile,
  reviewPhotoMulter,
  saveValidatedImageBuffer,
} from './server/upload.ts';
import { INITIAL_PORTFOLIO_CONFIG, MEHENDI_CATEGORIES } from './src/data/portfolioConfig.ts';
import type { PricingMotif, ReviewStatus } from './src/data/portfolioConfig.ts';
import {
  buildInstagramUrl,
  normalizeInstagramUsername,
  validateSeoSettingsInput,
} from './src/utils/portfolioUtils.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const VALID_MOTIFS = new Set<PricingMotif>([
  'arabic-vine',
  'rajasthani-peacock',
  'bridal-lotus',
  'bridal-palace',
  'bridal-mandala',
  'event-paisley',
]);

function normalizeCategoryInput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === 'Traditional Mehendi') return 'Traditional Indian Mehendi';
  if (trimmed === 'Hands & Feet') return 'Hands & Feet Mehendi';
  if ((MEHENDI_CATEGORIES as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  return 'Bridal Mehendi';
}

function isSafeImagePath(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/images/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const envEmail = process.env.ADMIN_EMAIL?.trim() ?? '';
  const envPassword = process.env.ADMIN_PASSWORD ?? '';
  if (envEmail && envPassword) {
    return { email: normalizeEmail(envEmail), password: envPassword };
  }
  return null;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Serve validated local uploads with path confinement & nosniff header
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safePath = resolveSafeUploadFile(String(req.params.filename || ''));
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(safePath);
  });

  // --- Auth Routes ---

  app.get('/api/auth/status', (req: Request, res: Response) => {
    const envCreds = getEnvAdminCredentials();
    const adminCount = getAdminCount();
    const token = extractBearerToken(req);
    const session = token ? verifySessionToken(token) : null;

    res.json({
      needsSetup: !envCreds && adminCount === 0,
      envManaged: Boolean(envCreds),
      authenticated: Boolean(session),
      adminEmail: session?.email ?? null,
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    if (getEnvAdminCredentials() || getAdminCount() > 0) {
      res.status(409).json({
        error: 'An administrator account already exists. Please sign in with your email and password.',
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid administrator email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    try {
      const admin = createFirstAdmin(email, password);
      const token = signSessionToken(admin.id, admin.email);
      res.status(201).json({
        token,
        admin: { email: admin.email, role: 'admin' },
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'ADMIN_ALREADY_EXISTS') {
        res.status(409).json({ error: 'An administrator account already exists.' });
        return;
      }
      res.status(500).json({ error: 'Failed to create administrator account.' });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const emailOk = timingSafeStringEqual(email, envCreds.email);
      const passOk = timingSafeStringEqual(password, envCreds.password);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'Invalid administrator email or password.' });
        return;
      }
      const token = signSessionToken(1, envCreds.email);
      res.json({ token, admin: { email: envCreds.email, role: 'admin' } });
      return;
    }

    if (getAdminCount() === 0) {
      res.status(400).json({ error: 'Administrator setup has not been completed yet.' });
      return;
    }

    const admin = findAdminByEmail(email);
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      res.status(401).json({ error: 'Invalid administrator email or password.' });
      return;
    }

    const token = signSessionToken(admin.id, admin.email);
    res.json({ token, admin: { email: admin.email, role: 'admin' } });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      revokeSessionToken(token);
    }
    res.json({ ok: true });
  });

  // --- Public Site Data & Review Submission ---

  app.get('/api/public/site', (_req: Request, res: Response) => {
    const settings = getSettings();
    const gallery = listGallery();
    const allServices = listServices(false);
    const publishedServices = allServices.filter((s) => s.isPublished);
    const reviews = listPublicApprovedReviews();

    res.json({
      heroImage: INITIAL_PORTFOLIO_CONFIG.heroImage,
      heroDetailImage: INITIAL_PORTFOLIO_CONFIG.heroDetailImage,
      settings,
      gallery,
      services: publishedServices,
      reviews,
      pricingMeta: {
        hasPublishedServices: publishedServices.length > 0,
        unpublishedReferenceCount: allServices.filter((s) => !s.isPublished).length,
      },
    });
  });

  app.post(
    '/api/public/reviews',
    reviewPhotoMulter.single('photo'),
    (req: Request, res: Response) => {
      const customerName =
        typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
      const reviewText = typeof req.body?.reviewText === 'string' ? req.body.reviewText.trim() : '';
      const rawRating = Number(req.body?.rating);

      if (customerName.length < 2 || customerName.length > 80) {
        res.status(400).json({ error: 'Please enter your name (2 to 80 characters).' });
        return;
      }
      if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
        res.status(400).json({ error: 'Please choose a star rating between 1 and 5.' });
        return;
      }
      if (reviewText.length < 10 || reviewText.length > 1000) {
        res.status(400).json({ error: 'Please write a review between 10 and 1000 characters.' });
        return;
      }

      let photoUrl = '';
      if (req.file) {
        try {
          photoUrl = saveValidatedImageBuffer(req.file.buffer);
        } catch (err) {
          res.status(400).json({
            error: err instanceof Error ? err.message : 'Invalid review photo upload.',
          });
          return;
        }
      }

      createPendingReview({
        customerName,
        rating: rawRating,
        reviewText,
        photoUrl,
      });

      res.status(201).json({
        ok: true,
        message:
          'Thank you for your kind words! Your review has been received and will appear on the website once approved by Mandy Art.',
      });
    }
  );

  // --- Protected Admin Routes ---

  app.get('/api/admin/dashboard', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const gallery = listGallery();
    const services = listServices(false);
    const reviews = listAllReviewsAdmin();
    const settings = getSettings();
    const recentUpdates = listRecentActivity(12);

    res.json({
      summary: {
        totalPhotos: gallery.length,
        totalServices: services.length,
        publishedServices: services.filter((s) => s.isPublished).length,
        unpublishedServices: services.filter((s) => !s.isPublished).length,
        totalReviews: reviews.length,
        pendingReviews: reviews.filter((r) => r.status === 'pending').length,
        approvedReviews: reviews.filter((r) => r.status === 'approved').length,
      },
      recentUpdates,
      gallery,
      services,
      reviews,
      settings,
    });
  });

  // Upload multiple photos (supports phone gallery / desktop batch upload)
  app.post(
    '/api/admin/gallery/upload',
    requireAdmin,
    galleryMulter.array('photos', 10),
    (req: AuthenticatedRequest, res: Response) => {
      const files = req.files as Express.Multer.File[] | undefined;
      if (!files || files.length === 0) {
        res.status(400).json({ error: 'Please choose at least one photo to upload.' });
        return;
      }

      const urls: string[] = [];
      try {
        for (const file of files) {
          urls.push(saveValidatedImageBuffer(file.buffer));
        }
        res.status(201).json({ urls });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Invalid image upload.',
        });
      }
    }
  );

  app.post('/api/admin/gallery', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [req.body];
    if (rawItems.length === 0 || rawItems.length > 20) {
      res.status(400).json({ error: 'Provide between 1 and 20 gallery items.' });
      return;
    }

    const created = [];
    for (const entry of rawItems) {
      const title = typeof entry?.title === 'string' ? entry.title.trim() : '';
      const category = normalizeCategoryInput(
        typeof entry?.category === 'string' ? entry.category : 'Bridal Mehendi'
      );
      const imageUrl = typeof entry?.imageUrl === 'string' ? entry.imageUrl.trim() : '';
      const description = typeof entry?.description === 'string' ? entry.description.trim() : '';
      const applicationTime =
        typeof entry?.applicationTime === 'string' ? entry.applicationTime.trim() : '1 – 2 hours';

      if (!title || title.length > 140) {
        res.status(400).json({ error: 'Each design must have a title (1–140 characters).' });
        return;
      }
      if (!isSafeImagePath(imageUrl)) {
        res.status(400).json({ error: 'Each design requires a valid uploaded or HTTPS image URL.' });
        return;
      }

      created.push(
        createGalleryItem({
          title,
          category,
          imageUrl,
          description: description || `${category} showcase handcrafted by Mandy Art.`,
          applicationTime: applicationTime || '1 – 2 hours',
        })
      );
    }

    res.status(201).json({ items: created });
  });

  app.patch('/api/admin/gallery/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const updates: Parameters<typeof updateGalleryItem>[1] = {};

    if (typeof req.body?.title === 'string') {
      if (!req.body.title.trim()) {
        res.status(400).json({ error: 'Design title cannot be empty.' });
        return;
      }
      updates.title = req.body.title;
    }
    if (typeof req.body?.category === 'string') {
      updates.category = normalizeCategoryInput(req.body.category);
    }
    if (typeof req.body?.description === 'string') {
      updates.description = req.body.description;
    }
    if (typeof req.body?.applicationTime === 'string') {
      updates.applicationTime = req.body.applicationTime;
    }
    if (typeof req.body?.imageUrl === 'string') {
      if (!isSafeImagePath(req.body.imageUrl)) {
        res.status(400).json({ error: 'Invalid replacement image path.' });
        return;
      }
      updates.imageUrl = req.body.imageUrl;
    }

    const updated = updateGalleryItem(id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Gallery item not found.' });
      return;
    }
    res.json({ item: updated });
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    if (!deleteGalleryItem(id)) {
      res.status(404).json({ error: 'Gallery item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Services / Pricing Management
  app.post('/api/admin/services', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'Bridal Mehendi';
    const priceLabel = typeof req.body?.priceLabel === 'string' ? req.body.priceLabel.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const duration = typeof req.body?.duration === 'string' ? req.body.duration.trim() : '';
    const motif = VALID_MOTIFS.has(req.body?.motif) ? (req.body.motif as PricingMotif) : 'bridal-lotus';
    const isFeatured = Boolean(req.body?.isFeatured);
    const isPublished = req.body?.isPublished !== false;

    if (!name || name.length > 120) {
      res.status(400).json({ error: 'Service name is required (max 120 characters).' });
      return;
    }
    if (!priceLabel || priceLabel.length > 80) {
      res.status(400).json({ error: 'Price or price range is required (max 80 characters).' });
      return;
    }
    if (!description || description.length > 400) {
      res.status(400).json({ error: 'Service description is required (max 400 characters).' });
      return;
    }

    const service = createService({
      name,
      category,
      priceLabel,
      description,
      duration,
      motif,
      isFeatured,
      isPublished,
      isReferencePrice: !isPublished,
    });
    res.status(201).json({ service });
  });

  app.post(
    '/api/admin/services/publish-all',
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const services = publishAllServices();
      res.json({ services });
    }
  );

  app.patch('/api/admin/services/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const updates: Parameters<typeof updateService>[1] = {};

    if (typeof req.body?.name === 'string') {
      if (!req.body.name.trim()) {
        res.status(400).json({ error: 'Service name cannot be empty.' });
        return;
      }
      updates.name = req.body.name;
    }
    if (typeof req.body?.category === 'string') {
      updates.category = req.body.category;
    }
    if (typeof req.body?.priceLabel === 'string') {
      if (!req.body.priceLabel.trim()) {
        res.status(400).json({ error: 'Price cannot be empty.' });
        return;
      }
      updates.priceLabel = req.body.priceLabel;
    }
    if (typeof req.body?.description === 'string') {
      updates.description = req.body.description;
    }
    if (typeof req.body?.duration === 'string') {
      updates.duration = req.body.duration;
    }
    if (VALID_MOTIFS.has(req.body?.motif)) {
      updates.motif = req.body.motif as PricingMotif;
    }
    if (typeof req.body?.isFeatured === 'boolean') {
      updates.isFeatured = req.body.isFeatured;
    }
    if (typeof req.body?.isPublished === 'boolean') {
      updates.isPublished = req.body.isPublished;
    }
    if (typeof req.body?.isReferencePrice === 'boolean') {
      updates.isReferencePrice = req.body.isReferencePrice;
    }

    const service = updateService(id, updates);
    if (!service) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ service });
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    if (!deleteService(id)) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Review Moderation
  app.patch('/api/admin/reviews/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const updates: Parameters<typeof updateReviewModeration>[1] = {};

    if (typeof req.body?.status === 'string') {
      if (!['pending', 'approved', 'rejected'].includes(req.body.status)) {
        res.status(400).json({ error: 'Invalid review status.' });
        return;
      }
      updates.status = req.body.status as ReviewStatus;
    }
    if (typeof req.body?.isFeatured === 'boolean') {
      updates.isFeatured = req.body.isFeatured;
    }

    const review = updateReviewModeration(id, updates);
    if (!review) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ review });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    if (!deleteReview(id)) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Website Settings & Branding Upload
  app.post(
    '/api/admin/settings/upload',
    requireAdmin,
    galleryMulter.single('image'),
    (req: AuthenticatedRequest, res: Response) => {
      if (!req.file) {
        res.status(400).json({ error: 'Please select an image file.' });
        return;
      }
      try {
        const url = saveValidatedImageBuffer(req.file.buffer);
        res.status(201).json({ url });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Invalid image upload.',
        });
      }
    }
  );

  app.patch('/api/admin/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body ?? {};
    const updates: Record<string, unknown> = {};

    if (typeof body.brandName === 'string') updates.brandName = body.brandName;
    if (typeof body.logoUrl === 'string') {
      if (body.logoUrl !== '' && !isSafeImagePath(body.logoUrl)) {
        res.status(400).json({ error: 'Invalid logo image URL.' });
        return;
      }
      updates.logoUrl = body.logoUrl;
    }

    // Keep instagramUsername and instagramUrl synchronized cleanly
    if (typeof body.instagramUrl === 'string' || typeof body.instagramUsername === 'string') {
      const rawSource =
        typeof body.instagramUsername === 'string' && body.instagramUsername.trim()
          ? body.instagramUsername
          : typeof body.instagramUrl === 'string'
            ? body.instagramUrl
            : '';
      const cleanHandle = normalizeInstagramUsername(rawSource);
      updates.instagramUsername = cleanHandle;
      updates.instagramUrl = cleanHandle ? (buildInstagramUrl(cleanHandle) ?? '') : '';
    }

    if (typeof body.whatsappNumber === 'string') updates.whatsappNumber = body.whatsappNumber;
    if (typeof body.serviceLocation === 'string') updates.serviceLocation = body.serviceLocation;
    if (typeof body.availabilityNote === 'string') updates.availabilityNote = body.availabilityNote;
    if (typeof body.aboutTagline === 'string') updates.aboutTagline = body.aboutTagline;
    if (typeof body.aboutHeading === 'string') updates.aboutHeading = body.aboutHeading;
    if (Array.isArray(body.aboutParagraphs)) {
      updates.aboutParagraphs = body.aboutParagraphs.map(String);
    }
    if (typeof body.aboutImage === 'string') {
      if (!isSafeImagePath(body.aboutImage)) {
        res.status(400).json({ error: 'Invalid About section image URL.' });
        return;
      }
      updates.aboutImage = body.aboutImage;
    }
    if (typeof body.contactHeading === 'string') updates.contactHeading = body.contactHeading;
    if (typeof body.contactDescription === 'string') {
      updates.contactDescription = body.contactDescription;
    }

    if (typeof body.seoTitle === 'string' || typeof body.seoDescription === 'string') {
      const current = getSettings();
      const candidateTitle =
        typeof body.seoTitle === 'string' ? body.seoTitle : current.seoTitle;
      const candidateDesc =
        typeof body.seoDescription === 'string' ? body.seoDescription : current.seoDescription;
      const seoCheck = validateSeoSettingsInput({
        seoTitle: candidateTitle,
        seoDescription: candidateDesc,
      });
      if (!seoCheck.valid) {
        res.status(400).json({ error: seoCheck.error ?? 'Invalid SEO metadata.' });
        return;
      }
      updates.seoTitle = candidateTitle.trim();
      updates.seoDescription = candidateDesc.trim();
    }

    const settings = updateSettings(updates);
    res.json({ settings });
  });

  // Upload & Multer error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof Error) {
      if (err.message.includes('File too large')) {
        res.status(400).json({ error: 'Image file is too large. Maximum allowed size is 5 MB.' });
        return;
      }
      if (err.message.includes('Unexpected field') || err.message.includes('Too many files')) {
        res.status(400).json({ error: 'Maximum 10 photos can be uploaded in a single batch.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  // Frontend serving (Vite dev middleware in dev, dist/ in production)
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mandy Art server running at http://localhost:${PORT}`);
  });
}

startServer();
