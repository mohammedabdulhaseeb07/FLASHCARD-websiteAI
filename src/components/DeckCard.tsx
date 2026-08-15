import React, { useState } from 'react';
import {
  Play,
  Clock,
  CheckCircle,
  MoreVertical,
  Download,
  Trash2,
  Edit3,
  ListFilter,
  Sparkles,
  Flame,
} from 'lucide-react';
import { Deck } from '../types';
import { getDeckStats } from '../utils/spacedRepetition';
import { exportDeckAsJSON, exportDeckAsCSV } from '../utils/storage';

interface DeckCardProps {
  deck: Deck;
  onSelectDeck: (deck: Deck) => void;
  onStartStudy: (deck: Deck) => void;
  onEditDeck: (deck: Deck) => void;
  onDeleteDeck: (deckId: string) => void;
}

export const DeckCard: React.FC<DeckCardProps> = ({
  deck,
  onSelectDeck,
  onStartStudy,
  onEditDeck,
  onDeleteDeck,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const stats = getDeckStats(deck.cards);

  const getAccentColorClass = () => {
    switch (deck.color) {
      case 'blue':
        return 'from-blue-500/20 to-sky-500/5 text-blue-400 border-blue-500/30';
      case 'amber':
        return 'from-amber-500/20 to-orange-500/5 text-amber-400 border-amber-500/30';
      case 'purple':
        return 'from-purple-500/20 to-indigo-500/5 text-purple-400 border-purple-500/30';
      case 'rose':
        return 'from-rose-500/20 to-pink-500/5 text-rose-400 border-rose-500/30';
      default:
        return 'from-emerald-500/20 to-teal-500/5 text-emerald-400 border-emerald-500/30';
    }
  };

  return (
    <div
      id={`deck-card-${deck.id}`}
      className="group relative flex flex-col justify-between rounded-2xl border border-neutral-800/90 bg-neutral-900/60 p-5 transition-all duration-200 hover:border-neutral-700 hover:bg-neutral-900/90 hover:shadow-xl"
    >
      {/* Top Bar: Category & Menu */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${getAccentColorClass()}`}
          >
            {deck.category || 'General'}
          </span>

          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-8 z-30 w-44 rounded-xl border border-neutral-800 bg-neutral-950 p-1.5 shadow-2xl text-xs space-y-0.5 animate-in fade-in zoom-in-95">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onSelectDeck(deck);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-neutral-300 hover:bg-neutral-800 hover:text-white"
                  >
                    <ListFilter className="h-3.5 w-3.5 text-neutral-400" />
                    Manage Cards
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onEditDeck(deck);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-neutral-300 hover:bg-neutral-800 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-neutral-400" />
                    Edit Deck Info
                  </button>
                  <div className="my-1 border-t border-neutral-800" />
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      exportDeckAsJSON(deck);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-neutral-300 hover:bg-neutral-800 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5 text-neutral-400" />
                    Export JSON
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      exportDeckAsCSV(deck);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-neutral-300 hover:bg-neutral-800 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5 text-neutral-400" />
                    Export CSV
                  </button>
                  <div className="my-1 border-t border-neutral-800" />
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onDeleteDeck(deck.id);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Deck
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Title & Description */}
        <h3
          onClick={() => onSelectDeck(deck)}
          className="cursor-pointer text-base font-bold text-neutral-100 group-hover:text-white transition-colors line-clamp-1"
        >
          {deck.title}
        </h3>
        <p className="mt-1 text-xs text-neutral-400 line-clamp-2 min-h-[32px] leading-relaxed">
          {deck.description || 'No description provided.'}
        </p>

        {/* Tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {deck.tags?.slice(0, 3).map((tag, idx) => (
            <span
              key={idx}
              className="rounded-md bg-neutral-950 px-2 py-0.5 text-[10px] font-medium text-neutral-400 border border-neutral-800"
            >
              #{tag}
            </span>
          ))}
          {deck.tags && deck.tags.length > 3 && (
            <span className="text-[10px] text-neutral-500 self-center">
              +{deck.tags.length - 3} more
            </span>
          )}
        </div>
      </div>

      {/* Bottom Section: Progress & Study Action */}
      <div className="mt-5 pt-4 border-t border-neutral-800/80">
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-neutral-300">
              {stats.total} {stats.total === 1 ? 'card' : 'cards'}
            </span>
            {stats.due > 0 ? (
              <span className="flex items-center gap-1 font-semibold text-amber-400">
                <Clock className="h-3 w-3" />
                {stats.due} Due
              </span>
            ) : (
              <span className="flex items-center gap-1 font-medium text-emerald-400 text-[11px]">
                <CheckCircle className="h-3 w-3" />
                All Caught Up
              </span>
            )}
          </div>

          <span className="text-[11px] font-medium text-neutral-400">
            {stats.masteryPercentage}% Mastered
          </span>
        </div>

        {/* Mastery Progress Bar */}
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
            style={{ width: `${stats.masteryPercentage}%` }}
          />
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2">
          <button
            id={`study-btn-${deck.id}`}
            onClick={() => onStartStudy(deck)}
            disabled={stats.total === 0}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-neutral-100 py-2 text-xs font-bold text-neutral-950 shadow-sm transition-all hover:bg-white hover:shadow disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
          >
            <Play className="h-3.5 w-3.5 fill-neutral-950" />
            <span>{stats.due > 0 ? `Study (${stats.due} Due)` : 'Practice Deck'}</span>
          </button>

          <button
            onClick={() => onSelectDeck(deck)}
            title="Inspect & Edit Cards"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200 transition-colors"
          >
            <ListFilter className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
