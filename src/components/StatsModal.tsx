import React from 'react';
import {
  X,
  Flame,
  BarChart3,
  Trophy,
  Clock,
  CheckCircle,
  BookOpen,
  Calendar,
  Zap,
} from 'lucide-react';
import { UserStats, Deck } from '../types';
import { getDeckStats } from '../utils/spacedRepetition';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: UserStats;
  decks: Deck[];
}

export const StatsModal: React.FC<StatsModalProps> = ({
  isOpen,
  onClose,
  stats,
  decks,
}) => {
  if (!isOpen) return null;

  // Aggregate stats across all decks
  let totalCardsAll = 0;
  let totalDueAll = 0;
  let totalMasteredAll = 0;
  let totalLearningAll = 0;

  decks.forEach((d) => {
    const s = getDeckStats(d.cards);
    totalCardsAll += s.total;
    totalDueAll += s.due;
    totalMasteredAll += s.mastered;
    totalLearningAll += s.learning;
  });

  const overallMastery = totalCardsAll > 0 ? Math.round((totalMasteredAll / totalCardsAll) * 100) : 0;

  // Last 14 days calendar
  const last14Days: { dateStr: string; label: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - 86400000 * i);
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'narrow' });
    const count = stats.dailyReviewHistory[dateStr] || 0;
    last14Days.push({ dateStr, label: dayName, count });
  }

  const formatHours = (secs: number) => {
    const hours = (secs / 3600).toFixed(1);
    return `${hours} hrs`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-neutral-800 bg-neutral-900 p-6 sm:p-7 shadow-2xl text-neutral-100 space-y-6 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-emerald-400 border border-neutral-800">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Study Analytics & Mastery</h2>
              <p className="text-xs text-neutral-400">Spaced repetition retention & neural recall streaks</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Highlight Score Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-center">
            <Flame className="mx-auto h-5 w-5 text-amber-400 fill-amber-400 mb-1" />
            <span className="block text-xl font-bold text-amber-400">{stats.streakDays} Days</span>
            <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">Current Streak</span>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-center">
            <Trophy className="mx-auto h-5 w-5 text-emerald-400 mb-1" />
            <span className="block text-xl font-bold text-emerald-400">{stats.totalReviews}</span>
            <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">Total Reviews</span>
          </div>

          <div className="rounded-2xl border border-sky-500/20 bg-sky-500/5 p-3.5 text-center">
            <CheckCircle className="mx-auto h-5 w-5 text-sky-400 mb-1" />
            <span className="block text-xl font-bold text-sky-400">{totalMasteredAll}</span>
            <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">Cards Mastered</span>
          </div>

          <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-3.5 text-center">
            <Zap className="mx-auto h-5 w-5 text-purple-400 fill-purple-400 mb-1" />
            <span className="block text-xl font-bold text-purple-400">{stats.totalXp} XP</span>
            <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">Study XP</span>
          </div>
        </div>

        {/* 14-Day Study Activity Heatmap */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-950/70 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-emerald-400" />
              14-Day Study Activity Heatmap
            </span>
            <span className="text-neutral-500 font-mono text-[11px]">
              Total Time: {formatHours(stats.totalStudyTimeSeconds)}
            </span>
          </div>

          <div className="flex items-end justify-between gap-1 pt-2">
            {last14Days.map((d, idx) => {
              const heightPct = Math.min(100, Math.max(15, (d.count / 20) * 100));
              const isToday = idx === 13;

              return (
                <div key={d.dateStr} className="flex flex-col items-center flex-1 gap-1.5 group relative">
                  <div
                    title={`${d.dateStr}: ${d.count} cards reviewed`}
                    className={`w-full rounded-md transition-all ${
                      d.count === 0
                        ? 'bg-neutral-800/60 h-4'
                        : d.count > 15
                        ? 'bg-emerald-400 h-14 shadow-sm shadow-emerald-500/30'
                        : d.count > 8
                        ? 'bg-emerald-500/80 h-10'
                        : 'bg-emerald-600/50 h-6'
                    } ${isToday ? 'ring-1 ring-emerald-400 ring-offset-1 ring-offset-neutral-950' : ''}`}
                  />
                  <span className="text-[9px] font-mono text-neutral-500">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Decks Mastery Breakdown */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-950/50 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-200">Deck Retention Status</span>
            <span className="text-emerald-400 font-semibold">{overallMastery}% Overall Mastery</span>
          </div>

          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
            {decks.map((deck) => {
              const dStats = getDeckStats(deck.cards);
              return (
                <div key={deck.id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-neutral-300 truncate max-w-[200px]">{deck.title}</span>
                    <span className="text-[11px] font-mono text-neutral-500">
                      {dStats.mastered}/{dStats.total} mastered ({dStats.masteryPercentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${dStats.masteryPercentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full rounded-xl bg-neutral-100 py-2.5 text-xs font-bold text-neutral-950 hover:bg-white transition-colors"
        >
          Close Analytics
        </button>
      </div>
    </div>
  );
};
