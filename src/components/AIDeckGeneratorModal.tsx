import React, { useState } from 'react';
import {
  Sparkles,
  X,
  BookOpen,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import { Deck, Flashcard } from '../types';

interface AIDeckGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeckCreated: (newDeck: Deck) => void;
}

export const AIDeckGeneratorModal: React.FC<AIDeckGeneratorModalProps> = ({
  isOpen,
  onClose,
  onDeckCreated,
}) => {
  const [topic, setTopic] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [count, setCount] = useState<number>(8);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [activeTab, setActiveTab] = useState<'topic' | 'notes'>('topic');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generated deck preview state
  const [previewDeck, setPreviewDeck] = useState<{
    title: string;
    description: string;
    category: string;
    tags: string[];
    cards: Array<{ front: string; back: string; hint?: string; tags?: string[]; difficulty?: string }>;
  } | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() && !sourceText.trim()) {
      setError('Please provide either a topic or paste study notes.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/generate-deck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          sourceText: sourceText.trim(),
          count,
          difficulty,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate flashcard deck.');
      }

      setPreviewDeck(data.deck);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error communicating with Gemini API.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveDeck = () => {
    if (!previewDeck) return;

    const newCards: Flashcard[] = previewDeck.cards.map((c, index) => ({
      id: `card-${Date.now()}-${index}`,
      front: c.front,
      back: c.back,
      hint: c.hint || '',
      tags: c.tags || previewDeck.tags || [],
      difficulty: (c.difficulty as any) || difficulty,
      status: 'new',
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      nextReviewDate: new Date().toISOString(),
      reviewCount: 0,
      correctCount: 0,
    }));

    const newDeck: Deck = {
      id: `deck-ai-${Date.now()}`,
      title: previewDeck.title || topic || 'AI Generated Deck',
      description: previewDeck.description || 'Generated with Gemini 3.7 Flash',
      category: previewDeck.category || 'General',
      tags: previewDeck.tags || ['AI Generated'],
      color: 'emerald',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cards: newCards,
    };

    onDeckCreated(newDeck);
    handleReset();
    onClose();
  };

  const handleReset = () => {
    setPreviewDeck(null);
    setTopic('');
    setSourceText('');
    setError(null);
  };

  const handleRemovePreviewCard = (index: number) => {
    if (!previewDeck) return;
    const updated = [...previewDeck.cards];
    updated.splice(index, 1);
    setPreviewDeck({ ...previewDeck, cards: updated });
  };

  return (
    <div
      id="ai-generator-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        id="ai-generator-modal"
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-neutral-800 bg-neutral-900 shadow-2xl text-neutral-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-6 py-4 bg-neutral-950/40">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">AI Deck Generator</h2>
              <p className="text-xs text-neutral-400">Generate high-yield spaced repetition flashcards with Gemini</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {!previewDeck ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              {/* Tab Selector */}
              <div className="flex rounded-xl border border-neutral-800 bg-neutral-950 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('topic')}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-all ${
                    activeTab === 'topic'
                      ? 'bg-neutral-800 text-white shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Prompt / Topic
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('notes')}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-all ${
                    activeTab === 'notes'
                      ? 'bg-neutral-800 text-white shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Paste Study Notes / Syllabus
                </button>
              </div>

              {activeTab === 'topic' ? (
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Study Subject or Topic
                  </label>
                  <input
                    id="ai-topic-input"
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Next.js App Router Caching, PostgreSQL B-Trees, Medical Biochemistry..."
                    className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="text-[11px] text-neutral-500">Quick ideas:</span>
                    {[
                      'Next.js 15 Server Actions',
                      'TypeScript Mapped Types',
                      'Distributed System Consensus (Raft)',
                      'Spanish Subjunctive Verbs',
                      'Human Anatomy Cranial Nerves',
                    ].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTopic(s)}
                        className="rounded-md border border-neutral-800 bg-neutral-950/80 px-2 py-0.5 text-[11px] text-neutral-400 hover:border-neutral-700 hover:text-neutral-200 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Paste Lecture Notes, Article, or Textbook Excerpt
                  </label>
                  <textarea
                    id="ai-source-text-input"
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    rows={6}
                    placeholder="Paste paragraphs, code snippets, summaries, or lecture slides here. Gemini will deconstruct them into atomic question/answer flashcards..."
                    className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-mono"
                  />
                </div>
              )}

              {/* Options: Count & Difficulty */}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Number of Cards
                  </label>
                  <select
                    id="ai-count-select"
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-200 outline-none focus:border-emerald-500"
                  >
                    <option value={5}>5 Flashcards (Quick review)</option>
                    <option value={8}>8 Flashcards (Recommended)</option>
                    <option value={12}>12 Flashcards (Comprehensive)</option>
                    <option value={16}>16 Flashcards (Deep Dive)</option>
                    <option value={20}>20 Flashcards (Mastery)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Target Difficulty
                  </label>
                  <select
                    id="ai-difficulty-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-200 outline-none focus:border-emerald-500"
                  >
                    <option value="easy">Beginner / Fundamentals</option>
                    <option value="medium">Intermediate / Standard</option>
                    <option value="hard">Advanced / Edge Cases</option>
                  </select>
                </div>
              </div>

              {/* Generate Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  id="btn-submit-ai-generate"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-xs font-bold text-neutral-950 shadow-md hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.99]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Synthesizing Flashcards with Gemini 3.7 Flash...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 fill-neutral-950" />
                      <span>Generate Deck</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* Preview Screen */
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-block rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 mb-1">
                      {previewDeck.category || 'General'}
                    </span>
                    <h3 className="text-sm font-bold text-white">{previewDeck.title}</h3>
                    <p className="text-xs text-neutral-400 mt-0.5">{previewDeck.description}</p>
                  </div>
                  <span className="rounded-lg bg-neutral-800 px-2.5 py-1 text-xs font-semibold text-neutral-200">
                    {previewDeck.cards.length} cards
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {previewDeck.cards.map((c, idx) => (
                  <div
                    key={idx}
                    className="group relative rounded-xl border border-neutral-800 bg-neutral-950/70 p-3 hover:border-neutral-700 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 flex-1 text-xs">
                        <div className="font-semibold text-neutral-200">
                          <span className="text-neutral-500 mr-1.5">Q{idx + 1}:</span>
                          {c.front}
                        </div>
                        <div className="text-neutral-400">
                          <span className="text-neutral-500 mr-1.5">A:</span>
                          {c.back}
                        </div>
                        {c.hint && (
                          <div className="text-[11px] text-amber-400/80">
                            💡 Hint: {c.hint}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleRemovePreviewCard(idx)}
                        title="Remove Card"
                        className="opacity-60 group-hover:opacity-100 p-1 text-neutral-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-xl border border-neutral-800 px-3.5 py-2 text-xs font-medium text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
                >
                  ← Try Another Prompt
                </button>
                <button
                  type="button"
                  id="btn-save-ai-deck"
                  onClick={handleSaveDeck}
                  className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-neutral-950 hover:bg-emerald-400 transition-all shadow-md active:scale-95"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save Deck ({previewDeck.cards.length} Cards)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
