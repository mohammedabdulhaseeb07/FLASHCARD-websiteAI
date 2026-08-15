import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Award,
  Flame,
  Clock,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { StudySessionStats, Deck } from '../types';

interface StudySummaryModalProps {
  stats: StudySessionStats | null;
  deck: Deck | null;
  isOpen: boolean;
  onClose: () => void;
  onReviewFailedCards: (failedCardIds: string[]) => void;
  onRestartDeck: () => void;
}

export const StudySummaryModal: React.FC<StudySummaryModalProps> = ({
  stats,
  deck,
  isOpen,
  onClose,
  onReviewFailedCards,
  onRestartDeck,
}) => {
  useEffect(() => {
    if (isOpen) {
      // Fire celebratory confetti!
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#10b981', '#06b6d4', '#f59e0b', '#8b5cf6'],
        });
      } catch (e) {
        // Safe fallback if confetti canvas fails
      }
    }
  }, [isOpen]);

  if (!isOpen || !stats) return null;

  const total = stats.reviewedCards || 1;
  const goodEasy = (stats.ratingCounts.good || 0) + (stats.ratingCounts.easy || 0);
  const accuracy = Math.round((goodEasy / total) * 100);

  const formatMinutes = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    if (mins === 0) return `${s}s`;
    return `${mins}m ${s}s`;
  };

  return (
    <div
      id="study-summary-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        id="study-summary-modal"
        className="w-full max-w-lg rounded-3xl border border-neutral-800 bg-neutral-900 p-6 sm:p-8 shadow-2xl text-neutral-100 space-y-6"
      >
        {/* Trophy Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-emerald-400 p-0.5 shadow-lg">
            <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-neutral-950">
              <Trophy className="h-8 w-8 text-amber-400 fill-amber-400/20" />
            </div>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            Session Completed!
          </h2>
          <p className="text-xs text-neutral-400">
            Great job! You've strengthened your neural recall pathways for{' '}
            <span className="font-semibold text-neutral-200">{stats.deckTitle}</span>.
          </p>
        </div>

        {/* Highlight Score Grid */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950/70 p-3.5">
            <span className="block text-xl sm:text-2xl font-black text-emerald-400">
              {accuracy}%
            </span>
            <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
              Accuracy
            </span>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-950/70 p-3.5">
            <span className="block text-xl sm:text-2xl font-black text-amber-400 flex items-center justify-center gap-1">
              +{stats.xpEarned}
            </span>
            <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
              XP Earned
            </span>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-950/70 p-3.5">
            <span className="block text-xl sm:text-2xl font-black text-sky-400">
              {formatMinutes(stats.durationSeconds)}
            </span>
            <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
              Time Spent
            </span>
          </div>
        </div>

        {/* Rating Breakdown */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-950/50 p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between text-neutral-400 font-medium mb-1">
            <span>Recall Distribution</span>
            <span>{stats.reviewedCards} cards reviewed</span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 py-2">
              <span className="block font-bold text-red-400">{stats.ratingCounts.again}</span>
              <span className="text-neutral-500 text-[10px]">Again</span>
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 py-2">
              <span className="block font-bold text-amber-400">{stats.ratingCounts.hard}</span>
              <span className="text-neutral-500 text-[10px]">Hard</span>
            </div>
            <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 py-2">
              <span className="block font-bold text-sky-400">{stats.ratingCounts.good}</span>
              <span className="text-neutral-500 text-[10px]">Good</span>
            </div>
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 py-2">
              <span className="block font-bold text-emerald-400">{stats.ratingCounts.easy}</span>
              <span className="text-neutral-500 text-[10px]">Easy</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          {stats.cardsToReviewAgain.length > 0 && (
            <button
              onClick={() => onReviewFailedCards(stats.cardsToReviewAgain)}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-xs font-bold text-neutral-950 shadow hover:brightness-110 active:scale-95 transition-all"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Review {stats.cardsToReviewAgain.length} Missed Cards Now</span>
            </button>
          )}

          <div className="flex gap-2">
            <button
              onClick={onRestartDeck}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950 py-2.5 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Practice All Again</span>
            </button>

            <button
              onClick={onClose}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-neutral-100 py-2.5 text-xs font-bold text-neutral-950 hover:bg-white active:scale-95 transition-all"
            >
              <span>Back to Decks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
