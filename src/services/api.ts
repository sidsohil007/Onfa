import type {
  AdminDashboardPayload,
  CustomerReview,
  GalleryItem,
  PricingMotif,
  PricingTier,
  PublicSitePayload,
  ReviewStatus,
  SiteSettings,
} from '../data/portfolioConfig';

export interface AuthStatusResponse {
  needsSetup: boolean;
  envManaged: boolean;
  authenticated: boolean;
  adminEmail: string | null;
}

export interface AuthSessionResponse {
  token: string;
  admin: {
    email: string;
    role: 'admin';
  };
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Unexpected server response.');
    }
  }
  if (!res.ok) {
    const errMsg =
      typeof (data as { error?: string })?.error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function fetchPublicSite(): Promise<PublicSitePayload> {
  const res = await fetch('/api/public/site', { cache: 'no-store' });
  return parseJsonResponse<PublicSitePayload>(res);
}

export async function submitPublicReview(input: {
  customerName: string;
  rating: number;
  reviewText: string;
  photoFile?: File | null;
}): Promise<{ ok: boolean; message: string }> {
  const form = new FormData();
  form.append('customerName', input.customerName);
  form.append('rating', String(input.rating));
  form.append('reviewText', input.reviewText);
  if (input.photoFile) {
    form.append('photo', input.photoFile);
  }
  const res = await fetch('/api/public/reviews', {
    method: 'POST',
    body: form,
  });
  return parseJsonResponse<{ ok: boolean; message: string }>(res);
}

export async function fetchAuthStatus(token?: string | null): Promise<AuthStatusResponse> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/auth/status', { headers, cache: 'no-store' });
  return parseJsonResponse<AuthStatusResponse>(res);
}

export async function setupFirstAdmin(email: string, password: string): Promise<AuthSessionResponse> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonResponse<AuthSessionResponse>(res);
}

export async function loginAdmin(email: string, password: string): Promise<AuthSessionResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonResponse<AuthSessionResponse>(res);
}

export async function logoutAdmin(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Session token will still be cleared locally in memory
  }
}

function authHeaders(token: string, json = true): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (json) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardPayload> {
  const res = await fetch('/api/admin/dashboard', {
    headers: authHeaders(token, false),
    cache: 'no-store',
  });
  return parseJsonResponse<AdminDashboardPayload>(res);
}

export async function uploadAdminGalleryPhotos(token: string, files: File[]): Promise<string[]> {
  const form = new FormData();
  for (const file of files) {
    form.append('photos', file);
  }
  const res = await fetch('/api/admin/gallery/upload', {
    method: 'POST',
    headers: authHeaders(token, false),
    body: form,
  });
  const data = await parseJsonResponse<{ urls: string[] }>(res);
  return data.urls;
}

export async function createAdminGalleryItems(
  token: string,
  items: Array<{
    title: string;
    category: string;
    imageUrl: string;
    description: string;
    applicationTime: string;
  }>
): Promise<GalleryItem[]> {
  const res = await fetch('/api/admin/gallery', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ items }),
  });
  const data = await parseJsonResponse<{ items: GalleryItem[] }>(res);
  return data.items;
}

export async function updateAdminGalleryItem(
  token: string,
  id: string,
  updates: Partial<{
    title: string;
    category: string;
    imageUrl: string;
    description: string;
    applicationTime: string;
  }>
): Promise<GalleryItem> {
  const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  const data = await parseJsonResponse<{ item: GalleryItem }>(res);
  return data.item;
}

export async function deleteAdminGalleryItem(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function createAdminService(
  token: string,
  input: {
    name: string;
    category: string;
    priceLabel: string;
    description: string;
    duration?: string;
    motif?: PricingMotif;
    isFeatured?: boolean;
    isPublished?: boolean;
  }
): Promise<PricingTier> {
  const res = await fetch('/api/admin/services', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(input),
  });
  const data = await parseJsonResponse<{ service: PricingTier }>(res);
  return data.service;
}

export async function updateAdminService(
  token: string,
  id: string,
  updates: Partial<{
    name: string;
    category: string;
    priceLabel: string;
    description: string;
    duration: string;
    motif: PricingMotif;
    isFeatured: boolean;
    isPublished: boolean;
    isReferencePrice: boolean;
  }>
): Promise<PricingTier> {
  const res = await fetch(`/api/admin/services/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  const data = await parseJsonResponse<{ service: PricingTier }>(res);
  return data.service;
}

export async function publishAllAdminServices(token: string): Promise<PricingTier[]> {
  const res = await fetch('/api/admin/services/publish-all', {
    method: 'POST',
    headers: authHeaders(token, false),
  });
  const data = await parseJsonResponse<{ services: PricingTier[] }>(res);
  return data.services;
}

export async function deleteAdminService(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function moderateAdminReview(
  token: string,
  id: string,
  updates: Partial<{ status: ReviewStatus; isFeatured: boolean }>
): Promise<CustomerReview> {
  const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  const data = await parseJsonResponse<{ review: CustomerReview }>(res);
  return data.review;
}

export async function deleteAdminReview(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function uploadAdminSettingsImage(token: string, file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const res = await fetch('/api/admin/settings/upload', {
    method: 'POST',
    headers: authHeaders(token, false),
    body: form,
  });
  const data = await parseJsonResponse<{ url: string }>(res);
  return data.url;
}

export async function updateAdminSettings(
  token: string,
  updates: Partial<SiteSettings>
): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  const data = await parseJsonResponse<{ settings: SiteSettings }>(res);
  return data.settings;
}
