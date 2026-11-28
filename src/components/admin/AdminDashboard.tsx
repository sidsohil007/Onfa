import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  Settings,
} from 'lucide-react';
import { AdminDashboardPayload } from '../../data/portfolioConfig';
import { fetchAdminDashboard } from '../../services/api';
import { formatShortDate } from '../../utils/portfolioUtils';
import { BrandLogo } from '../MandalaMotif';
import { AdminPhotosTab } from './AdminPhotosTab';
import { AdminPricesTab } from './AdminPricesTab';
import { AdminReviewsTab } from './AdminReviewsTab';
import { AdminSeoTab } from './AdminSeoTab';
import { AdminSettingsTab } from './AdminSettingsTab';

type DashboardTab = 'overview' | 'photos' | 'prices' | 'reviews' | 'settings' | 'seo';

interface AdminDashboardProps {
  token: string;
  adminEmail: string;
  onLogout: () => void;
  onViewPublicSite: () => void;
  onPublicDataChanged: () => Promise<void>;
}

const NAV_TABS: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'photos', label: 'Manage Photos', icon: ImageIcon },
  { id: 'prices', label: 'Manage Prices', icon: IndianRupee },
  { id: 'reviews', label: 'Manage Reviews', icon: MessageSquareHeart },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'seo', label: 'SEO Settings', icon: Globe },
];

export function AdminDashboard({
  token,
  adminEmail,
  onLogout,
  onViewPublicSite,
  onPublicDataChanged,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setError(null);
    try {
      const payload = await fetchAdminDashboard(token);
      setData(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load dashboard.';
      setError(msg);
      if (msg.toLowerCase().includes('session') || msg.toLowerCase().includes('authentication')) {
        onLogout();
      }
    } finally {
      setLoading(false);
    }
  }, [token, onLogout]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRefreshAll = async () => {
    await Promise.all([loadDashboard(), onPublicDataChanged()]);
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-6">
        <p className="font-display text-2xl text-maroon-dark">Loading Studio Dashboard...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-6 gap-4 text-center">
        <p className="text-sm font-medium text-maroon">{error ?? 'Unable to load dashboard.'}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="px-5 py-2.5 text-xs font-medium bg-maroon text-cream rounded-md"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-maroon-dark text-cream border-r border-gold/30 shrink-0">
        <div className="p-6 border-b border-gold/25 flex items-center gap-3">
          <BrandLogo
            logoUrl={data.settings.logoUrl}
            brandName={data.settings.brandName}
            className="w-9 h-9 text-gold shrink-0"
          />
          <div className="min-w-0">
            <p className="font-display text-2xl font-semibold text-cream truncate">
              {data.settings.brandName}
            </p>
            <p className="text-xs text-gold-light truncate">Studio Admin Portal</p>
          </div>
        </div>

        <nav aria-label="Admin dashboard navigation" className="p-4 space-y-1.5 flex-1">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const badge =
              tab.id === 'reviews' && data.summary.pendingReviews > 0
                ? data.summary.pendingReviews
                : null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full min-h-11 flex items-center justify-between gap-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-gold text-maroon-dark'
                    : 'text-cream/85 hover:bg-maroon hover:text-cream'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                      isActive ? 'bg-maroon-dark text-cream' : 'bg-gold text-maroon-dark'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gold/25 space-y-2.5">
          <p className="px-2 text-xs text-cream/70 truncate">Signed in: {adminEmail}</p>
          <button
            type="button"
            onClick={onViewPublicSite}
            className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-gold/50 text-cream rounded-md hover:bg-maroon transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
            <span>View Public Website</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#340410] text-gold-light rounded-md hover:bg-maroon transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar & Touch Tabs */}
      <header className="lg:hidden sticky top-0 z-30 bg-maroon-dark text-cream border-b border-gold/30">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              logoUrl={data.settings.logoUrl}
              brandName={data.settings.brandName}
              className="w-7 h-7 text-gold shrink-0"
            />
            <span className="font-display text-xl font-semibold truncate">
              {data.settings.brandName} Admin
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onViewPublicSite}
              className="min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gold/50 rounded-md text-cream"
            >
              <ExternalLink className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
              <span>Site</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gold text-maroon-dark rounded-md"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Mobile admin navigation"
          className="px-3 pb-3 flex items-center gap-2 overflow-x-auto"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-gold text-maroon-dark'
                    : 'bg-maroon/70 text-cream/90 hover:bg-maroon'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 max-w-6xl w-full mx-auto">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <p className="font-script text-2xl sm:text-3xl text-maroon">
                Welcome Back
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
                Studio Overview
              </h1>
              <p className="text-sm text-brown mt-1">
                Manage your public Mehendi portfolio, Ahmedabad service packages, client reviews,
                and Instagram booking links.
              </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <div className="bg-cream-soft border border-beige-deep rounded-2xl p-5 space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-brown">
                  Total Gallery Photos
                </p>
                <p className="font-display text-4xl font-semibold text-maroon tabular-nums">
                  {data.summary.totalPhotos}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('photos')}
                  className="pt-2 text-xs font-medium text-maroon underline underline-offset-4"
                >
                  Manage Photos
                </button>
              </div>

              <div className="bg-cream-soft border border-beige-deep rounded-2xl p-5 space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-brown">
                  Total Pricing Packages
                </p>
                <p className="font-display text-4xl font-semibold text-maroon tabular-nums">
                  {data.summary.totalServices}
                </p>
                <p className="text-xs text-brown">
                  {data.summary.publishedServices} live · {data.summary.unpublishedServices}{' '}
                  unpublished
                </p>
              </div>

              <div className="bg-cream-soft border border-beige-deep rounded-2xl p-5 space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-brown">
                  Total Customer Reviews
                </p>
                <p className="font-display text-4xl font-semibold text-maroon tabular-nums">
                  {data.summary.totalReviews}
                </p>
                <p className="text-xs text-brown">
                  {data.summary.pendingReviews} pending · {data.summary.approvedReviews} approved
                </p>
              </div>

              <div className="bg-gradient-to-b from-[#650D26] to-[#4A0718] text-cream border border-gold/60 rounded-2xl p-5 space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-gold-light">
                  Instagram Status
                </p>
                <p className="font-display text-2xl font-semibold text-cream truncate">
                  {data.settings.instagramUsername
                    ? `@${data.settings.instagramUsername}`
                    : 'Not Connected Yet'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="pt-2 text-xs font-medium text-gold-light underline underline-offset-4"
                >
                  Update Website Settings
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-beige/60 border border-gold/30 rounded-2xl p-5 sm:p-6">
              <h2 className="font-display text-2xl font-semibold text-ink mb-4">Quick Actions</h2>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('photos')}
                  className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark"
                >
                  Upload Mehendi Photos
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('prices')}
                  className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-medium border border-maroon/35 bg-cream text-maroon-dark rounded-md hover:bg-cream-soft"
                >
                  Review &amp; Publish Prices
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-medium border border-maroon/35 bg-cream text-maroon-dark rounded-md hover:bg-cream-soft"
                >
                  Moderate Reviews ({data.summary.pendingReviews} pending)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-medium border border-maroon/35 bg-cream text-maroon-dark rounded-md hover:bg-cream-soft"
                >
                  Website Settings
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('seo')}
                  className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-medium border border-maroon/35 bg-cream text-maroon-dark rounded-md hover:bg-cream-soft"
                >
                  SEO Settings
                </button>
              </div>
            </div>

            {/* Recent Updates */}
            <div className="bg-cream-soft border border-beige-deep rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-maroon" aria-hidden="true" />
                <h2 className="font-display text-2xl font-semibold text-ink">Recent Updates</h2>
              </div>

              {data.recentUpdates.length === 0 ? (
                <p className="text-sm text-brown">No updates logged yet.</p>
              ) : (
                <ul className="divide-y divide-beige-deep">
                  {data.recentUpdates.map((entry) => (
                    <li
                      key={entry.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
                    >
                      <div>
                        <span className="font-medium text-maroon-dark">{entry.action}: </span>
                        <span className="text-brown">{entry.detail}</span>
                      </div>
                      <span className="text-xs text-brown/80 shrink-0">
                        {formatShortDate(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {activeTab === 'photos' && (
          <AdminPhotosTab token={token} gallery={data.gallery} onRefresh={handleRefreshAll} />
        )}

        {activeTab === 'prices' && (
          <AdminPricesTab token={token} services={data.services} onRefresh={handleRefreshAll} />
        )}

        {activeTab === 'reviews' && (
          <AdminReviewsTab token={token} reviews={data.reviews} onRefresh={handleRefreshAll} />
        )}

        {activeTab === 'settings' && (
          <AdminSettingsTab token={token} settings={data.settings} onRefresh={handleRefreshAll} />
        )}

        {activeTab === 'seo' && (
          <AdminSeoTab token={token} settings={data.settings} onRefresh={handleRefreshAll} />
        )}
      </main>
    </div>
  );
}
