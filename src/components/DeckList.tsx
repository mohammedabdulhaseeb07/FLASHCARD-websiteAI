import React, { useState, useMemo } from 'react';
import {
  Layers,
  Sparkles,
  Plus,
  Play,
  Clock,
  CheckCircle,
  Filter,
  Flame,
  Search,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { Deck, StudyMode } from '../types';
import { DeckCard } from './DeckCard';
import { getDeckStats } from '../utils/spacedRepetition';

interface DeckListProps {
  decks: Deck[];
  onSelectDeck: (deck: Deck) => void;
  onStartStudy: (deck: Deck, mode?: StudyMode) => void;
  onEditDeck: (deck: Deck) => void;
  onDeleteDeck: (deckId: string) => void;
  onOpenAIDeckModal: () => void;
  onOpenNewDeckModal: () => void;
  searchQuery: string;
}

export const DeckList: React.FC<DeckListProps> = ({
  decks,
  onSelectDeck,
  onStartStudy,
  onEditDeck,
  onDeleteDeck,
  onOpenAIDeckModal,
  onOpenNewDeckModal,
  searchQuery,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Compute aggregate statistics
  const aggregateStats = useMemo(() => {
    let totalCards = 0;
    let totalDue = 0;
    let totalMastered = 0;

    decks.forEach((d) => {
      const s = getDeckStats(d.cards);
      totalCards += s.total;
      totalDue += s.due;
      totalMastered += s.mastered;
    });

    return { totalCards, totalDue, totalMastered };
  }, [decks]);

  // Extract all categories and tags
  const categories = useMemo(() => {
    const set = new Set<string>();
    decks.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return ['All', ...Array.from(set)];
  }, [decks]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    decks.forEach((d) => {
      d.tags?.forEach((t) => set.add(t));
    });
    return Array.from(set).slice(0, 8);
  }, [decks]);

  // Filter decks
  const filteredDecks = useMemo(() => {
    return decks.filter((d) => {
      // Category filter
      if (selectedCategory !== 'All' && d.category !== selectedCategory) {
        return false;
      }
      // Tag filter
      if (selectedTag && !d.tags?.includes(selectedTag)) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = d.title.toLowerCase().includes(q);
        const matchesDesc = d.description?.toLowerCase().includes(q);
        const matchesTags = d.tags?.some((t) => t.toLowerCase().includes(q));
        const matchesCards = d.cards.some(
          (c) => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesDesc && !matchesTags && !matchesCards) {
          return false;
        }
      }
      return true;
    });
  }, [decks, selectedCategory, selectedTag, searchQuery]);

  // Find first deck with due cards for quick start
  const firstDueDeck = useMemo(() => {
    return decks.find((d) => d.cards.some((c) => getDeckStats(d.cards).due > 0));
  }, [decks]);

  return (
    <div id="deck-list-container" className="space-y-6 animate-in fade-in duration-200">
      {/* Hero Overview Banner */}
      <div className="rounded-3xl border border-neutral-800 bg-gradient-to-br from-neutral-900 via-neutral-900/90 to-neutral-950 p-6 sm:p-7 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Spaced Repetition SM-2 Active Recall</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Study Decks & Spaced Practice
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-xl leading-relaxed">
              Retain more in less time. High-contrast, distraction-free flashcards powered by neural memory intervals and Gemini AI.
            </p>
          </div>

          {/* Quick Start Action Box */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {aggregateStats.totalDue > 0 && firstDueDeck && (
              <button
                id="btn-quick-study-due"
                onClick={() => onStartStudy(firstDueDeck)}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-xs font-bold text-neutral-950 shadow-lg hover:brightness-110 active:scale-95 transition-all"
              >
                <Play className="h-4 w-4 fill-neutral-950" />
                <span>Review {aggregateStats.totalDue} Due Cards</span>
              </button>
            )}

            <button
              id="btn-hero-ai-deck"
              onClick={onOpenAIDeckModal}
              className="flex items-center gap-2 rounded-2xl border border-neutral-700 bg-neutral-900/80 px-4 py-3 text-xs font-bold text-white hover:bg-neutral-800 hover:border-neutral-600 active:scale-95 transition-all"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>Generate with AI</span>
            </button>
          </div>
        </div>

        {/* Quick Metrics Strip */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-neutral-800/80 pt-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 border border-neutral-800 text-neutral-400">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-base font-bold text-white leading-tight">
                {decks.length}
              </span>
              <span className="text-[11px] text-neutral-500 font-medium">Decks Available</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-base font-bold text-amber-400 leading-tight">
                {aggregateStats.totalDue}
              </span>
              <span className="text-[11px] text-neutral-500 font-medium">Due for Review</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <CheckCircle className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-base font-bold text-emerald-400 leading-tight">
                {aggregateStats.totalMastered}
              </span>
              <span className="text-[11px] text-neutral-500 font-medium">Cards Mastered</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs & Tag Filter Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4 overflow-x-auto pb-1">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-neutral-800 bg-neutral-950 p-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-neutral-800 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* New Deck Button */}
          <button
            onClick={onOpenNewDeckModal}
            className="shrink-0 flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-neutral-200 hover:border-neutral-700 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-400" />
            <span>Create Deck</span>
          </button>
        </div>

        {/* Tags Sub-Filter */}
        {allTags.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] text-neutral-400">
            <span className="text-neutral-500 flex items-center gap-1">
              <Filter className="h-3 w-3" /> Tags:
            </span>
            {selectedTag && (
              <button
                onClick={() => setSelectedTag(null)}
                className="rounded-md bg-emerald-500/20 text-emerald-300 px-2 py-0.5 font-medium border border-emerald-500/30"
              >
                #{selectedTag} ✕
              </button>
            )}
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`rounded-md px-2 py-0.5 border transition-colors ${
                  selectedTag === tag
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-semibold'
                    : 'border-neutral-800/80 bg-neutral-900/60 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Decks Grid */}
      {filteredDecks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-800 p-12 text-center bg-neutral-950/40">
          <BookOpen className="mx-auto h-10 w-10 text-neutral-500 mb-3" />
          <h3 className="text-base font-bold text-neutral-200">No decks found</h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
            {searchQuery
              ? `No flashcard decks match your search for "${searchQuery}".`
              : 'Start by generating a deck with Gemini AI or creating one manually.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              onClick={onOpenAIDeckModal}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-neutral-950 hover:bg-emerald-400 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 fill-neutral-950" />
              Generate with AI
            </button>
            <button
              onClick={onOpenNewDeckModal}
              className="flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Manually
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDecks.map((deck) => (
            <DeckCard
              key={deck.id}
              deck={deck}
              onSelectDeck={onSelectDeck}
              onStartStudy={(d) => onStartStudy(d, 'flashcard')}
              onEditDeck={onEditDeck}
              onDeleteDeck={onDeleteDeck}
            />
          ))}
        </div>
      )}
    </div>
  );
};
