import React from 'react';
import {
  Layers,
  Sparkles,
  Plus,
  BarChart3,
  Moon,
  Sun,
  Flame,
  HelpCircle,
  Search,
  BookOpen,
  User as UserIcon,
  Database,
} from 'lucide-react';
import { UserStats, AuthUser } from '../types';

interface NavbarProps {
  stats: UserStats;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenAIDeckModal: () => void;
  onOpenNewDeckModal: () => void;
  onOpenStatsModal: () => void;
  onOpenShortcutsModal: () => void;
  onOpenAuthModal: () => void;
  user: AuthUser | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeView: 'decks' | 'detail' | 'study';
  onBackToDecks: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  stats,
  theme,
  onToggleTheme,
  onOpenAIDeckModal,
  onOpenNewDeckModal,
  onOpenStatsModal,
  onOpenShortcutsModal,
  onOpenAuthModal,
  user,
  searchQuery,
  onSearchChange,
  activeView,
  onBackToDecks,
}) => {
  return (
    <header
      id="app-header"
      className="sticky top-0 z-30 border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-md transition-colors duration-200"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand & Breadcrumbs */}
        <div className="flex items-center gap-3">
          <button
            id="brand-logo-btn"
            onClick={onBackToDecks}
            className="group flex items-center gap-2.5 text-left transition-transform active:scale-95"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 border border-neutral-700/60 shadow-inner group-hover:border-emerald-500/50 group-hover:bg-emerald-950/30 transition-all">
              <Layers className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="hidden sm:block">
              <span className="text-base font-bold tracking-tight text-neutral-100 flex items-center gap-1.5">
                Flashcard<span className="text-emerald-400">Study</span>
              </span>
              <span className="block text-[11px] font-medium text-neutral-400 tracking-wide">
                Spaced Repetition & AI
              </span>
            </div>
          </button>

          {activeView !== 'decks' && (
            <button
              id="nav-back-to-decks"
              onClick={onBackToDecks}
              className="ml-2 hidden md:flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900/60 px-2.5 py-1 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 text-neutral-400" />
              All Decks
            </button>
          )}
        </div>

        {/* Center: Search Bar */}
        {activeView === 'decks' && (
          <div className="hidden md:flex flex-1 max-w-md mx-6">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                id="search-decks-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search decks, tags, or concepts... (Press '/' to focus)"
                className="w-full rounded-xl border border-neutral-800 bg-neutral-900/90 py-1.5 pl-9 pr-3 text-xs text-neutral-200 placeholder-neutral-500 outline-none transition-all focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-neutral-200"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Daily Streak */}
          <div
            id="user-streak-badge"
            title={`${stats.streakDays} day streak • Total XP: ${stats.totalXp}`}
            className="flex items-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 shadow-sm"
          >
            <Flame className="h-4 w-4 text-amber-400 fill-amber-400 animate-pulse" />
            <span>{stats.streakDays}d</span>
          </div>

          {/* AI Generator Button */}
          <button
            id="btn-open-ai-generator"
            onClick={onOpenAIDeckModal}
            className="group relative flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 text-xs font-semibold text-neutral-950 shadow-sm transition-all hover:brightness-110 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5 fill-neutral-950" />
            <span className="hidden sm:inline">AI Deck</span>
            <span className="sm:hidden">AI</span>
          </button>

          {/* New Deck Button */}
          <button
            id="btn-create-deck"
            onClick={onOpenNewDeckModal}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-white active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Deck</span>
          </button>

          {/* Stats Button */}
          <button
            id="btn-open-stats"
            onClick={onOpenStatsModal}
            title="Study Analytics & Streaks"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-300 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-white"
          >
            <BarChart3 className="h-4 w-4" />
          </button>

          {/* Keyboard Shortcuts */}
          <button
            id="btn-open-shortcuts"
            onClick={onOpenShortcutsModal}
            title="Keyboard Shortcuts (?)"
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-400 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-neutral-200"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* Theme Toggle */}
          <button
            id="btn-toggle-theme"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-300 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-white"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-sky-400" />}
          </button>

          {/* User Account / Google Auth Button */}
          <button
            id="btn-open-auth-modal"
            onClick={onOpenAuthModal}
            title={user ? `Signed in as ${user.email}` : 'Sign In with Google & Cloud Sync'}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-all active:scale-95 ${
              user
                ? 'border-emerald-500/30 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-950/60'
                : 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-800 hover:text-white'
            }`}
          >
            {user ? (
              <>
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-4 w-4 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
                <span className="hidden md:inline max-w-[90px] truncate">
                  {user.name.split(' ')[0] || user.email.split('@')[0]}
                </span>
              </>
            ) : (
              <>
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24">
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
                <span className="hidden sm:inline">Sign In</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
