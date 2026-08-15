import React, { useState, useEffect } from 'react';
import {
  X,
  LogIn,
  LogOut,
  ShieldCheck,
  Database,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  ExternalLink,
  Key,
  Info,
} from 'lucide-react';
import { AuthUser } from '../types';
import { startGoogleSignIn, logoutUser, fetchAuthConfig } from '../lib/authClient';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
  onOpenSchemaModal: () => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  onOpenSchemaModal,
  onLogout,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [showConfigHelper, setShowConfigHelper] = useState(false);

  const [authConfig, setAuthConfig] = useState<{
    googleConfigured: boolean;
    googleClientId: string | null;
    callbackUrl: string;
    appUrl: string;
  }>({
    googleConfigured: false,
    googleClientId: null,
    callbackUrl: `${window.location.origin}/api/auth/google/callback`,
    appUrl: window.location.origin,
  });

  useEffect(() => {
    if (isOpen) {
      fetchAuthConfig().then(setAuthConfig).catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUrl(label);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError(null);

      // 1. Request Google OAuth authorization URL from Passport backend
      const { authUrl } = await startGoogleSignIn();

      // 2. Open Google OAuth provider URL directly in popup (required by OAuth guidelines)
      const popup = window.open(
        authUrl,
        'google_oauth_popup',
        'width=550,height=650,left=200,top=100'
      );

      if (!popup) {
        setError('Popup was blocked by browser. Please allow popups for this site to sign in.');
      }
    } catch (err: any) {
      console.error('Sign in error:', err);
      setError(err.message || 'Failed to start Google sign in');
      setShowConfigHelper(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setLoading(true);
      setError(null);
      await logoutUser();
      onLogout();
      onClose();
    } catch (err: any) {
      console.error('Sign out error:', err);
      setError(err.message || 'Failed to sign out');
    } finally {
      setLoading(false);
    }
  };

  const devCallbackUrl = 'https://ais-dev-vhdatg7pgoc6yrcwkocly7-599915316807.asia-southeast1.run.app/api/auth/google/callback';
  const sharedCallbackUrl = 'https://ais-pre-vhdatg7pgoc6yrcwkocly7-599915316807.asia-southeast1.run.app/api/auth/google/callback';
  const vercelCallbackUrl = 'https://flashcard-website-ai.vercel.app/api/auth/google/callback';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md max-h-[92vh] flex flex-col rounded-3xl border border-neutral-800 bg-neutral-900 shadow-2xl text-neutral-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 p-6 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-emerald-400 border border-neutral-800">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                {user ? 'Account & Supabase DB' : 'Google Auth (Passport.js)'}
              </h2>
              <p className="text-xs text-neutral-400">
                {user ? 'Authenticated with Google' : 'Sign in to sync with PostgreSQL'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Authentication Notice</p>
                <p className="text-red-200/90 leading-relaxed text-[11px]">{error}</p>
              </div>
            </div>
          )}

          {user ? (
            /* Logged In State */
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full border border-neutral-700 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-base border border-emerald-500/30">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate">{user.name}</h3>
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> Google
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 truncate">{user.email}</p>
                </div>
              </div>

              {/* Supabase PostgreSQL Status */}
              <div className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-emerald-400" />
                    Supabase PostgreSQL Database
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                    Connected
                  </span>
                </div>
                <p className="text-neutral-400 leading-relaxed text-[11px]">
                  Your decks, spaced repetition card reviews, and daily study statistics are persistently saved to your Supabase PostgreSQL tables under user ID: <code className="font-mono text-emerald-400 bg-neutral-900 px-1 rounded">{user.id.slice(0, 12)}...</code>.
                </p>
                <button
                  onClick={onOpenSchemaModal}
                  className="pt-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  <span>View PostgreSQL Schema & SQL Migration</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>

              {/* Sign Out Button */}
              <button
                onClick={handleSignOut}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-neutral-800 bg-neutral-950 py-2.5 text-xs font-semibold text-neutral-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 transition-all active:scale-95 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{loading ? 'Signing out...' : 'Sign Out of Google'}</span>
              </button>
            </div>
          ) : (
            /* Logged Out / Sign In State */
            <div className="space-y-5">
              <div className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-200">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span>Google Auth + Supabase PostgreSQL</span>
                </div>
                <ul className="space-y-2 text-xs text-neutral-400">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Passport.js Google OAuth 2.0 authentication</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Persistent storage in Supabase PostgreSQL tables</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Cross-device deck and review sync</span>
                  </li>
                </ul>
              </div>

              {/* Google Sign In Button */}
              <button
                id="google-signin-btn"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 rounded-2xl bg-white py-3 px-4 text-xs font-bold text-neutral-950 hover:bg-neutral-100 active:scale-95 transition-all shadow-lg"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>{loading ? 'Connecting Google...' : 'Sign in with Google (Passport)'}</span>
              </button>

              {/* OAuth Configuration Help Section */}
              <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4 space-y-3">
                <button
                  onClick={() => setShowConfigHelper(!showConfigHelper)}
                  className="w-full flex items-center justify-between text-left text-xs font-semibold text-neutral-300 hover:text-white"
                >
                  <span className="flex items-center gap-1.5">
                    <Key className="h-3.5 w-3.5 text-amber-400" />
                    Google Cloud Console OAuth Setup
                  </span>
                  <span className="text-[10px] text-neutral-500">
                    {showConfigHelper ? 'Hide' : 'Show details'}
                  </span>
                </button>

                {showConfigHelper && (
                  <div className="space-y-3 pt-2 border-t border-neutral-800 text-[11px] text-neutral-400">
                    <p className="leading-relaxed">
                      To enable Google sign in with Passport.js, create an OAuth 2.0 Client ID in your{' '}
                      <a
                        href="https://console.cloud.google.com/apis/credentials"
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-400 underline inline-flex items-center gap-0.5"
                      >
                        Google Cloud Console <ExternalLink className="h-2.5 w-2.5" />
                      </a>{' '}
                      and register these Authorized Redirect URIs:
                    </p>

                    {/* Callback URLs List */}
                    <div className="space-y-2">
                      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-neutral-400">
                          <span>Vercel Production URL</span>
                          <button
                            onClick={() => handleCopy(vercelCallbackUrl, 'vercel')}
                            className="flex items-center gap-1 text-emerald-400 hover:underline"
                          >
                            {copiedUrl === 'vercel' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedUrl === 'vercel' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <code className="block text-[10px] font-mono text-emerald-300 break-all">
                          {vercelCallbackUrl}
                        </code>
                      </div>

                      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-neutral-400">
                          <span>AI Studio Development URL</span>
                          <button
                            onClick={() => handleCopy(devCallbackUrl, 'dev')}
                            className="flex items-center gap-1 text-emerald-400 hover:underline"
                          >
                            {copiedUrl === 'dev' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedUrl === 'dev' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <code className="block text-[10px] font-mono text-emerald-300 break-all">
                          {devCallbackUrl}
                        </code>
                      </div>

                      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-neutral-400">
                          <span>AI Studio Shared URL</span>
                          <button
                            onClick={() => handleCopy(sharedCallbackUrl, 'shared')}
                            className="flex items-center gap-1 text-emerald-400 hover:underline"
                          >
                            {copiedUrl === 'shared' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedUrl === 'shared' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <code className="block text-[10px] font-mono text-emerald-300 break-all">
                          {sharedCallbackUrl}
                        </code>
                      </div>
                    </div>

                    <p className="text-[10px] text-neutral-500">
                      Then add <code className="text-emerald-400 font-mono">GOOGLE_CLIENT_ID</code> and <code className="text-emerald-400 font-mono">GOOGLE_CLIENT_SECRET</code> to your Settings or environment variables.
                    </p>
                  </div>
                )}
              </div>

              {/* Supabase Schema Helper */}
              <div className="border-t border-neutral-800/80 pt-3 flex items-center justify-between text-[11px]">
                <span className="text-neutral-400 flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-emerald-400" />
                  Supabase PostgreSQL configured
                </span>
                <button
                  onClick={onOpenSchemaModal}
                  className="font-semibold text-emerald-400 hover:underline"
                >
                  View Database Schema →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
