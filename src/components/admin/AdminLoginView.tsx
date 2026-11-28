import { FormEvent, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { AuthStatusResponse, loginAdmin, setupFirstAdmin } from '../../services/api';
import { BrandLogo, MandalaMotif } from '../MandalaMotif';

interface AdminLoginViewProps {
  brandName: string;
  logoUrl?: string;
  authStatus: AuthStatusResponse;
  onAuthenticated: (token: string, email: string) => void;
  onBackToSite: () => void;
}

export function AdminLoginView({
  brandName,
  logoUrl,
  authStatus,
  onAuthenticated,
  onBackToSite,
}: AdminLoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetupMode = authStatus.needsSetup;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your administrator email address.');
      return;
    }

    if (isSetupMode) {
      if (password.length < 8) {
        setError('Please choose a password of at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const session = isSetupMode
        ? await setupFirstAdmin(cleanEmail, password)
        : await loginAdmin(cleanEmail, password);
      onAuthenticated(session.token, session.admin.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-maroon-dark bg-burgundy-lattice text-cream flex flex-col justify-center px-4 py-12 relative overflow-hidden">
      <MandalaMotif
        variant="medallion"
        className="pointer-events-none hidden lg:block absolute -top-24 -right-24 w-96 h-96 text-gold/15"
      />

      <div className="relative z-10 w-full max-w-md mx-auto">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-xs font-medium text-gold-light hover:text-cream mb-6 transition-colors min-h-11"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to {brandName} Website</span>
        </button>

        <div className="bg-cream text-ink rounded-2xl border border-gold/50 shadow-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 pb-5 border-b border-beige-deep">
            <BrandLogo logoUrl={logoUrl} brandName={brandName} className="w-10 h-10 text-maroon" />
            <div>
              <p className="font-script text-xl text-maroon leading-none">{brandName}</p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                {isSetupMode ? 'Admin Account Setup' : 'Admin Portal Login'}
              </h1>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 text-xs text-brown bg-beige/60 border border-beige-deep rounded-lg p-3.5">
            {isSetupMode ? (
              <>
                <ShieldCheck className="w-4 h-4 text-maroon shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Create your private administrator email and password to secure the {brandName}{' '}
                  dashboard. Once created, only authorized sign-in can modify photos, prices,
                  reviews, and settings.
                </p>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-maroon shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Protected studio dashboard. Sign in with your administrator email and password to
                  manage gallery designs, service rates, customer reviews, and site settings.
                </p>
              </>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-medium uppercase tracking-wider text-brown mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-3 text-sm bg-cream-soft border border-beige-deep rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-medium uppercase tracking-wider text-brown mb-1.5"
              >
                {isSetupMode ? 'Create Password (min 8 characters)' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-3 pr-11 text-sm bg-cream-soft border border-beige-deep rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-gold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded text-brown hover:text-maroon"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isSetupMode && (
              <div>
                <label
                  htmlFor="admin-login-confirm"
                  className="block text-xs font-medium uppercase tracking-wider text-brown mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-login-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-3 text-sm bg-cream-soft border border-beige-deep rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-maroon bg-beige/80 border border-maroon/25 rounded-md p-3"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-12 px-5 py-3 text-sm font-medium bg-maroon text-cream rounded-md hover:bg-maroon-dark disabled:opacity-60 transition-colors"
            >
              {submitting
                ? isSetupMode
                  ? 'Securing Admin Account...'
                  : 'Signing In...'
                : isSetupMode
                  ? 'Create Admin Account & Enter Dashboard'
                  : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
