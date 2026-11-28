import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB per image
export const MAX_REVIEW_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB for public reviews
export const MAX_BATCH_FILES = 10;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export type AllowedImageFormat = 'jpg' | 'png' | 'webp' | 'gif';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

/**
 * Verifies actual image file signature (magic bytes) so renamed scripts/SVG/HTML
 * files cannot bypass MIME type filters.
 */
export function detectImageFormatFromBuffer(buf: Buffer): AllowedImageFormat | null {
  if (buf.length < 12) {
    return null;
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // GIF: GIF87a or GIF89a
  const header6 = buf.subarray(0, 6).toString('ascii');
  if (header6 === 'GIF87a' || header6 === 'GIF89a') {
    return 'gif';
  }
  // WebP: RIFF....WEBP
  const riff = buf.subarray(0, 4).toString('ascii');
  const webp = buf.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'webp';
  }
  return null;
}

export const galleryMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: MAX_BATCH_FILES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      cb(new Error('Only JPEG, PNG, WebP, and GIF images are supported.'));
      return;
    }
    cb(null, true);
  },
});

export const reviewPhotoMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_REVIEW_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      cb(new Error('Only JPEG, PNG, WebP, and GIF images are allowed for review photos.'));
      return;
    }
    cb(null, true);
  },
});

/**
 * Validates image buffer magic bytes and writes it with a random UUID filename
 * strictly confined inside UPLOAD_DIR.
 */
export function saveValidatedImageBuffer(buffer: Buffer): string {
  const format = detectImageFormatFromBuffer(buffer);
  if (!format) {
    throw new Error('Invalid or unsupported image file content. Please upload a real JPG, PNG, WebP, or GIF image.');
  }

  const filename = `${crypto.randomUUID()}.${format}`;
  const destination = path.resolve(UPLOAD_DIR, filename);
  if (!destination.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid upload destination path.');
  }

  fs.writeFileSync(destination, buffer);
  return `/uploads/${filename}`;
}

export function resolveSafeUploadFile(filename: string): string | null {
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp|gif)$/.test(filename)) {
    return null;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export function deleteUploadedFileIfLocal(imageUrl: string): void {
  if (!imageUrl.startsWith('/uploads/')) {
    return;
  }
  const filename = imageUrl.slice('/uploads/'.length);
  const safePath = resolveSafeUploadFile(filename);
  if (safePath && fs.existsSync(safePath)) {
    try {
      fs.unlinkSync(safePath);
    } catch {
      // Ignore cleanup errors
    }
  }
}
