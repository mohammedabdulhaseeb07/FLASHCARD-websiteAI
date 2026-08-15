import React, { useState } from 'react';
import {
  ArrowLeft,
  Play,
  Plus,
  Search,
  Filter,
  CheckCircle,
  Clock,
  Sparkles,
  Edit2,
  Trash2,
  Volume2,
  BookOpen,
  HelpCircle,
  Upload,
  Layers,
  FileCode2,
} from 'lucide-react';
import { Deck, Flashcard, StudyMode } from '../types';
import { getDeckStats, isCardDue } from '../utils/spacedRepetition';
import { speakText } from '../utils/speech';

interface DeckDetailProps {
  deck: Deck;
  onBack: () => void;
  onStartStudy: (deck: Deck, mode: StudyMode) => void;
  onAddCard: (deckId: string) => void;
  onEditCard: (deckId: string, card: Flashcard) => void;
  onDeleteCard: (deckId: string, cardId: string) => void;
  onImportCards: (deckId: string) => void;
}

export const DeckDetail: React.FC<DeckDetailProps> = ({
  deck,
  onBack,
  onStartStudy,
  onAddCard,
  onEditCard,
  onDeleteCard,
  onImportCards,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'due' | 'new' | 'learning' | 'mastered'>('all');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [flippedCards, setFlippedCards] = useState<{ [id: string]: boolean }>({});

  const stats = getDeckStats(deck.cards);

  const toggleFlip = (cardId: string) => {
    setFlippedCards((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  const filteredCards = deck.cards.filter((card) => {
    const matchesSearch =
      card.front.toLowerCase().includes(search.toLowerCase()) ||
      card.back.toLowerCase().includes(search.toLowerCase()) ||
      card.tags?.some((t) => t.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;

    if (statusFilter === 'due') return isCardDue(card);
    if (statusFilter === 'new') return card.status === 'new';
    if (statusFilter === 'learning') return card.status === 'learning' || card.status === 'review';
    if (statusFilter === 'mastered') return card.status === 'mastered';

    return true;
  });

  return (
    <div id="deck-detail-view" className="space-y-6 animate-in fade-in duration-200">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Decks</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onImportCards(deck.id)}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Cards</span>
          </button>
          <button
            id="btn-add-card"
            onClick={() => onAddCard(deck.id)}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-neutral-950 hover:bg-emerald-400 transition-all active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>Add Flashcard</span>
          </button>
        </div>
      </div>

      {/* Deck Hero Banner */}
      <div className="rounded-2xl border border-neutral-800 bg-gradient-to-b from-neutral-900 to-neutral-950 p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                {deck.category || 'General'}
              </span>
              <span className="text-xs text-neutral-500">•</span>
              <span className="text-xs text-neutral-400">
                {deck.cards.length} Total Cards
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white">{deck.title}</h1>
            <p className="text-xs text-neutral-400 leading-relaxed">{deck.description}</p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {deck.tags?.map((tag, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-neutral-950 px-2 py-0.5 text-[11px] font-medium text-neutral-400 border border-neutral-800"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Mastery & Mode Launcher */}
          <div className="flex flex-col gap-3 shrink-0 md:w-72 bg-neutral-950/60 p-4 rounded-xl border border-neutral-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400">Mastery Progress</span>
              <span className="font-bold text-emerald-400">{stats.masteryPercentage}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                style={{ width: `${stats.masteryPercentage}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
              <div className="rounded-lg bg-neutral-900 p-1.5 border border-neutral-800">
                <span className="block font-bold text-amber-400">{stats.due}</span>
                <span className="text-neutral-500 text-[10px]">Due</span>
              </div>
              <div className="rounded-lg bg-neutral-900 p-1.5 border border-neutral-800">
                <span className="block font-bold text-sky-400">{stats.learning}</span>
                <span className="text-neutral-500 text-[10px]">Learning</span>
              </div>
              <div className="rounded-lg bg-neutral-900 p-1.5 border border-neutral-800">
                <span className="block font-bold text-emerald-400">{stats.mastered}</span>
                <span className="text-neutral-500 text-[10px]">Mastered</span>
              </div>
            </div>

            {/* Launch Study Mode Buttons */}
            <div className="pt-2 flex flex-col gap-2">
              <button
                id="btn-study-flashcards"
                onClick={() => onStartStudy(deck, 'flashcard')}
                disabled={deck.cards.length === 0}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-neutral-100 py-2.5 text-xs font-bold text-neutral-950 shadow hover:bg-white active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <Play className="h-3.5 w-3.5 fill-neutral-950" />
                <span>Study Spaced Repetition</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => onStartStudy(deck, 'quiz')}
                  disabled={deck.cards.length < 3}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 py-1.5 text-[11px] font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-40"
                  title={deck.cards.length < 3 ? 'Needs at least 3 cards' : 'Multiple Choice Quiz'}
                >
                  <CheckCircle className="h-3 w-3 text-sky-400" />
                  Quiz Mode
                </button>
                <button
                  onClick={() => onStartStudy(deck, 'type_in')}
                  disabled={deck.cards.length === 0}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 py-1.5 text-[11px] font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-40"
                  title="Active Recall: Type in the answer"
                >
                  <FileCode2 className="h-3 w-3 text-emerald-400" />
                  Type-In Recall
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cards List Control Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between border-b border-neutral-800 pb-4">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search within this deck..."
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900 py-1.5 pl-9 pr-3 text-xs text-neutral-200 placeholder-neutral-500 outline-none focus:border-emerald-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: `All (${deck.cards.length})` },
            { id: 'due', label: `Due (${stats.due})` },
            { id: 'new', label: `New (${stats.newCards})` },
            { id: 'learning', label: `Learning (${stats.learning})` },
            { id: 'mastered', label: `Mastered (${stats.mastered})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === tab.id
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Flashcards List */}
      {filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 p-12 text-center">
          <Layers className="mx-auto h-8 w-8 text-neutral-500 mb-2" />
          <h3 className="text-sm font-semibold text-neutral-300">No flashcards found</h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            {search
              ? `No cards match "${search}". Try clearing your search.`
              : 'This deck currently has no cards matching the selected filter.'}
          </p>
          <button
            onClick={() => onAddCard(deck.id)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-neutral-950 hover:bg-emerald-400 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add First Card
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCards.map((card, idx) => {
            const isFlipped = flippedCards[card.id] || false;
            const due = isCardDue(card);

            return (
              <div
                key={card.id}
                id={`card-item-${card.id}`}
                className="group relative flex flex-col justify-between rounded-2xl border border-neutral-800 bg-neutral-900/50 p-4 hover:border-neutral-700 transition-all hover:bg-neutral-900/80"
              >
                {/* Header status */}
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-medium text-neutral-500">
                      #{idx + 1}
                    </span>
                    {due ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400 border border-amber-500/20">
                        <Clock className="h-2.5 w-2.5" /> Due for Review
                      </span>
                    ) : card.status === 'mastered' ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
                        <CheckCircle className="h-2.5 w-2.5" /> Mastered ({card.intervalDays}d interval)
                      </span>
                    ) : (
                      <span className="rounded-md bg-neutral-950 px-2 py-0.5 text-[10px] font-medium text-neutral-400 border border-neutral-800">
                        {card.status} ({card.intervalDays}d)
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => speakText(isFlipped ? card.back : card.front)}
                      title="Speak Text"
                      className="p-1 text-neutral-400 hover:text-white transition-colors"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onEditCard(deck.id, card)}
                      title="Edit Card"
                      className="p-1 text-neutral-400 hover:text-white transition-colors"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteCard(deck.id, card.id)}
                      title="Delete Card"
                      className="p-1 text-neutral-400 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Flip Card Content Body */}
                <div
                  onClick={() => toggleFlip(card.id)}
                  className="cursor-pointer min-h-[90px] rounded-xl bg-neutral-950/80 p-3.5 border border-neutral-800/60 hover:border-neutral-700 transition-all flex flex-col justify-center"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1 flex items-center justify-between">
                    <span>{isFlipped ? 'Answer (Back)' : 'Question (Front)'}</span>
                    <span className="text-[10px] font-normal text-neutral-600">Click to flip ↺</span>
                  </div>
                  <div className="text-xs text-neutral-100 font-medium leading-relaxed">
                    {isFlipped ? card.back : card.front}
                  </div>
                  {isFlipped && card.hint && (
                    <div className="mt-2 text-[11px] text-amber-400/80">
                      💡 Hint: {card.hint}
                    </div>
                  )}
                </div>

                {/* Card footer tags */}
                {card.tags && card.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {card.tags.map((t, i) => (
                      <span
                        key={i}
                        className="rounded bg-neutral-950 px-1.5 py-0.5 text-[10px] text-neutral-400 border border-neutral-800/80"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
