import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  Volume2,
  HelpCircle,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  RotateCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Brain,
  Lightbulb,
  Keyboard,
  Layers,
  ArrowRight,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { Deck, Flashcard, Rating, StudyMode, StudySessionStats, AIExplanation } from '../types';
import { calculateNextReview, isCardDue } from '../utils/spacedRepetition';
import { speakText } from '../utils/speech';

interface StudyViewProps {
  deck: Deck;
  mode: StudyMode;
  onExit: () => void;
  onSessionComplete: (stats: StudySessionStats, updatedDeck: Deck) => void;
}

export const StudyView: React.FC<StudyViewProps> = ({
  deck,
  mode: initialMode,
  onExit,
  onSessionComplete,
}) => {
  const [mode, setMode] = useState<StudyMode>(initialMode);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [sessionStartTime] = useState<number>(Date.now());
  const [timerSeconds, setTimerSeconds] = useState(0);

  // Stats accumulator
  const [ratingCounts, setRatingCounts] = useState({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });
  const [failedCardIds, setFailedCardIds] = useState<string[]>([]);
  const [masteredCardIds, setMasteredCardIds] = useState<string[]>([]);

  // Working copy of deck cards being modified
  const [activeCards, setActiveCards] = useState<Flashcard[]>(() => {
    // Prioritize due cards first, then new/learning cards
    const due = deck.cards.filter(isCardDue);
    const notDue = deck.cards.filter((c) => !isCardDue(c));
    return due.length > 0 ? [...due, ...notDue] : [...deck.cards];
  });

  // AI Breakdown state
  const [isExplainOpen, setIsExplainOpen] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<AIExplanation | null>(null);

  // Type-In Recall Mode State
  const [typeAnswerInput, setTypeAnswerInput] = useState('');
  const [typeAnswerSubmitted, setTypeAnswerSubmitted] = useState(false);
  const [similarityScore, setSimilarityScore] = useState<number | null>(null);

  // Quiz Mode State
  const [quizSelectedOption, setQuizSelectedOption] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const currentCard = activeCards[currentIndex];

  // Timer interval
  useEffect(() => {
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Format timer HH:MM:SS
  const formattedTime = useMemo(() => {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, [timerSeconds]);

  // Generate Multiple Choice Quiz Options
  const quizOptions = useMemo(() => {
    if (!currentCard || mode !== 'quiz') return [];
    const correctAnswer = currentCard.back;
    const otherAnswers = deck.cards
      .filter((c) => c.id !== currentCard.id)
      .map((c) => c.back);

    // Shuffle and pick 3 distractors
    const shuffledOthers = [...otherAnswers].sort(() => 0.5 - Math.random()).slice(0, 3);
    const combined = [correctAnswer, ...shuffledOthers].sort(() => 0.5 - Math.random());
    return combined;
  }, [currentCard, deck.cards, mode]);

  // Request AI Explanation for current card
  const fetchAIExplanation = async () => {
    if (!currentCard) return;
    setIsExplainOpen(true);
    setIsAiLoading(true);
    setAiExplanation(null);

    try {
      const response = await fetch('/api/gemini/explain-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          front: currentCard.front,
          back: currentCard.back,
          deckTopic: deck.title,
        }),
      });
      const data = await response.json();
      if (data.success && data.explanation) {
        setAiExplanation(data.explanation);
      }
    } catch (err) {
      console.error('Error getting AI explanation', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  // String similarity for type-in active recall
  const calculateSimilarity = (str1: string, str2: string) => {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();
    if (s1 === s2) return 100;
    if (!s1 || !s2) return 0;

    const words1 = s1.split(/\s+/);
    const words2 = s2.split(/\s+/);
    const matches = words1.filter((w) => words2.includes(w)).length;
    const ratio = (matches * 2) / (words1.length + words2.length);
    return Math.round(ratio * 100);
  };

  const handleTypeAnswerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeAnswerInput.trim() || typeAnswerSubmitted) return;
    const score = calculateSimilarity(typeAnswerInput, currentCard.back);
    setSimilarityScore(score);
    setTypeAnswerSubmitted(true);
    setIsFlipped(true);
  };

  const handleQuizSelect = (option: string) => {
    if (quizSubmitted) return;
    setQuizSelectedOption(option);
    setQuizSubmitted(true);
    setIsFlipped(true);
  };

  // Advance to next card or finish session
  const handleRate = useCallback(
    (rating: Rating) => {
      if (!currentCard) return;

      // Update card using SM-2 algorithm
      const updateData = calculateNextReview(currentCard, rating);
      const updatedCard = { ...currentCard, ...updateData };

      // Update in active cards list
      const nextActiveCards = [...activeCards];
      nextActiveCards[currentIndex] = updatedCard as Flashcard;
      setActiveCards(nextActiveCards);

      // Track statistics
      setRatingCounts((prev) => ({
        ...prev,
        [rating]: prev[rating] + 1,
      }));

      if (rating === 'again') {
        setFailedCardIds((prev) => [...prev, currentCard.id]);
      } else if (rating === 'easy' || (updatedCard.status === 'mastered')) {
        setMasteredCardIds((prev) => [...prev, currentCard.id]);
      }

      // Check if finished
      if (currentIndex >= activeCards.length - 1) {
        // Session complete!
        const durationSec = Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));
        const totalXp = (ratingCounts.easy + (rating === 'easy' ? 1 : 0)) * 15 +
          (ratingCounts.good + (rating === 'good' ? 1 : 0)) * 10 +
          (ratingCounts.hard + (rating === 'hard' ? 1 : 0)) * 5;

        const sessionStats: StudySessionStats = {
          deckId: deck.id,
          deckTitle: deck.title,
          startTime: sessionStartTime,
          endTime: Date.now(),
          durationSeconds: durationSec,
          totalCards: activeCards.length,
          reviewedCards: activeCards.length,
          ratingCounts: {
            again: ratingCounts.again + (rating === 'again' ? 1 : 0),
            hard: ratingCounts.hard + (rating === 'hard' ? 1 : 0),
            good: ratingCounts.good + (rating === 'good' ? 1 : 0),
            easy: ratingCounts.easy + (rating === 'easy' ? 1 : 0),
          },
          cardsToReviewAgain: rating === 'again' ? [...failedCardIds, currentCard.id] : failedCardIds,
          masteredCards: (rating === 'easy' || updatedCard.status === 'mastered') ? [...masteredCardIds, currentCard.id] : masteredCardIds,
          xpEarned: totalXp,
        };

        const updatedFullDeck: Deck = {
          ...deck,
          cards: deck.cards.map((c) => {
            const found = nextActiveCards.find((ac) => ac.id === c.id);
            return found || c;
          }),
          updatedAt: new Date().toISOString(),
        };

        onSessionComplete(sessionStats, updatedFullDeck);
      } else {
        // Move to next card
        setCurrentIndex((prev) => prev + 1);
        setIsFlipped(false);
        setShowHint(false);
        setTypeAnswerInput('');
        setTypeAnswerSubmitted(false);
        setSimilarityScore(null);
        setQuizSelectedOption(null);
        setQuizSubmitted(false);
        setIsExplainOpen(false);
      }
    },
    [
      currentCard,
      activeCards,
      currentIndex,
      deck,
      failedCardIds,
      masteredCardIds,
      onSessionComplete,
      ratingCounts,
      sessionStartTime,
    ]
  );

  // Global Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in the active input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (isExplainOpen) {
          setIsExplainOpen(false);
        } else {
          onExit();
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === '1') {
        handleRate('again');
      } else if (e.key === '2') {
        handleRate('hard');
      } else if (e.key === '3') {
        handleRate('good');
      } else if (e.key === '4') {
        handleRate('easy');
      } else if (e.key.toLowerCase() === 'h') {
        setShowHint((prev) => !prev);
      } else if (e.key.toLowerCase() === 's') {
        if (currentCard) {
          speakText(isFlipped ? currentCard.back : currentCard.front);
        }
      } else if (e.key.toLowerCase() === 'e') {
        fetchAIExplanation();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCard, isExplainOpen, isFlipped, handleRate, onExit]);

  if (!currentCard) {
    return (
      <div className="flex min-h-[400px] items-center justify-center text-center p-6">
        <div className="space-y-3">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">Deck is Empty or Finished</h2>
          <button
            onClick={onExit}
            className="rounded-xl bg-neutral-100 px-4 py-2 text-xs font-bold text-neutral-950"
          >
            Return to Decks
          </button>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(((currentIndex + 1) / activeCards.length) * 100);

  return (
    <div id="active-study-screen" className="relative min-h-[calc(100vh-6rem)] flex flex-col justify-between py-4 animate-in fade-in duration-200">
      {/* Top Header Bar: Progress, Timer, Mode switcher, Exit */}
      <div className="flex items-center justify-between gap-4 border-b border-neutral-800/80 pb-4">
        {/* Left: Deck info & count */}
        <div className="flex items-center gap-3">
          <button
            id="study-exit-btn"
            onClick={onExit}
            title="Exit Study (Esc)"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-xs font-bold text-neutral-200 truncate max-w-[200px] sm:max-w-xs">
              {deck.title}
            </h2>
            <div className="flex items-center gap-2 text-[11px] text-neutral-500 font-mono">
              <span>
                Card {currentIndex + 1} of {activeCards.length}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-neutral-400">
                <Clock className="h-3 w-3" /> {formattedTime}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Mode Switcher */}
        <div className="hidden sm:flex items-center rounded-xl border border-neutral-800 bg-neutral-950 p-1 text-xs">
          <button
            onClick={() => setMode('flashcard')}
            className={`rounded-lg px-2.5 py-1 transition-all ${
              mode === 'flashcard' ? 'bg-neutral-800 text-white shadow-sm font-semibold' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Flashcard
          </button>
          <button
            onClick={() => setMode('quiz')}
            className={`rounded-lg px-2.5 py-1 transition-all ${
              mode === 'quiz' ? 'bg-neutral-800 text-white shadow-sm font-semibold' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Quiz
          </button>
          <button
            onClick={() => setMode('type_in')}
            className={`rounded-lg px-2.5 py-1 transition-all ${
              mode === 'type_in' ? 'bg-neutral-800 text-white shadow-sm font-semibold' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Type Recall
          </button>
        </div>

        {/* Right: Quick actions (TTS, Hint, AI Explain) */}
        <div className="flex items-center gap-2">
          {/* TTS Speech Button */}
          <button
            id="btn-tts-speak"
            onClick={() => speakText(isFlipped ? currentCard.back : currentCard.front)}
            title="Listen to card audio (S)"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-white transition-colors"
          >
            <Volume2 className="h-4 w-4" />
          </button>

          {/* Hint Trigger */}
          {currentCard.hint && (
            <button
              id="btn-card-hint"
              onClick={() => setShowHint(!showHint)}
              title="Reveal Hint (H)"
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium transition-all ${
                showHint
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hint</span>
            </button>
          )}

          {/* AI Explain Concept Trigger */}
          <button
            id="btn-ai-explain"
            onClick={fetchAIExplanation}
            title="AI Concept Deep Dive (E)"
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-all active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">AI Explain</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative my-3 h-1.5 w-full overflow-hidden rounded-full bg-neutral-900">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Main Flashcard Stage */}
      <div className="flex-1 flex flex-col justify-center items-center py-4">
        {mode === 'flashcard' && (
          <div
            id="flashcard-flip-container"
            onClick={() => setIsFlipped(!isFlipped)}
            className="relative w-full max-w-2xl min-h-[340px] sm:min-h-[380px] cursor-pointer perspective-1000 select-none group"
          >
            <div
              className={`relative h-full w-full rounded-3xl border transition-all duration-500 transform-style-3d shadow-2xl ${
                isFlipped
                  ? 'rotate-y-180 border-emerald-500/40 bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-950'
                  : 'border-neutral-800 bg-gradient-to-b from-neutral-900 via-neutral-900/90 to-neutral-950 group-hover:border-neutral-700'
              }`}
            >
              {/* FRONT OF CARD */}
              <div className="absolute inset-0 flex flex-col justify-between p-8 backface-hidden">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-neutral-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border border-neutral-800">
                    Question / Front
                  </span>
                  <span className="text-[11px] font-medium text-neutral-500">
                    Press <kbd className="rounded bg-neutral-800 px-1 py-0.5 text-neutral-300 font-mono text-[10px]">Space</kbd> to flip
                  </span>
                </div>

                <div className="my-auto text-center space-y-4">
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-relaxed">
                    {currentCard.front}
                  </h3>
                  {showHint && currentCard.hint && (
                    <div className="inline-block rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-300 animate-in fade-in duration-150">
                      💡 Hint: {currentCard.hint}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-neutral-500 border-t border-neutral-800/60 pt-4">
                  <div className="flex gap-1.5">
                    {currentCard.tags?.map((t, idx) => (
                      <span key={idx} className="text-[11px] text-neutral-500">
                        #{t}
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                    <RotateCw className="h-3 w-3" /> Click card or spacebar to reveal answer
                  </span>
                </div>
              </div>

              {/* BACK OF CARD */}
              <div className="absolute inset-0 flex flex-col justify-between p-8 backface-hidden rotate-y-180">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 border border-emerald-500/30">
                    Answer / Back
                  </span>
                  <span className="text-[11px] font-medium text-neutral-500">
                    Rate recall below (1-4)
                  </span>
                </div>

                <div className="my-auto text-center space-y-3 max-w-xl mx-auto">
                  <div className="text-lg sm:text-xl font-medium text-neutral-100 leading-relaxed">
                    {currentCard.back}
                  </div>
                  {currentCard.hint && (
                    <p className="text-xs text-neutral-400 italic">
                      Key takeaway: {currentCard.hint}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-neutral-500 border-t border-neutral-800/60 pt-4">
                  <span className="text-[11px] text-neutral-400">
                    Repetitions: {currentCard.repetitions} • Ease: {currentCard.easeFactor}x
                  </span>
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                    Select your recall quality below
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* QUIZ MODE */}
        {mode === 'quiz' && (
          <div className="w-full max-w-2xl space-y-6">
            <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-6 text-center shadow-lg">
              <span className="inline-block rounded-md bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-2 border border-sky-500/20">
                Multiple Choice Quiz
              </span>
              <h3 className="text-xl font-bold text-white">{currentCard.front}</h3>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {quizOptions.map((opt, idx) => {
                const isCorrect = opt === currentCard.back;
                const isSelected = quizSelectedOption === opt;

                let btnStyle = 'border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-700';
                if (quizSubmitted) {
                  if (isCorrect) {
                    btnStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-300 font-semibold';
                  } else if (isSelected && !isCorrect) {
                    btnStyle = 'border-red-500 bg-red-500/10 text-red-300';
                  } else {
                    btnStyle = 'border-neutral-800/50 bg-neutral-950/50 text-neutral-500 opacity-60';
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleQuizSelect(opt)}
                    disabled={quizSubmitted}
                    className={`flex items-center justify-between rounded-xl border p-4 text-left text-xs sm:text-sm transition-all shadow-sm ${btnStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-neutral-950 text-xs font-mono font-bold text-neutral-400 border border-neutral-800">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </div>
                    {quizSubmitted && isCorrect && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />}
                    {quizSubmitted && isSelected && !isCorrect && <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TYPE-IN RECALL MODE */}
        {mode === 'type_in' && (
          <div className="w-full max-w-2xl space-y-5">
            <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-6 text-center shadow-lg">
              <span className="inline-block rounded-md bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-2 border border-emerald-500/20">
                Active Recall: Type Your Answer
              </span>
              <h3 className="text-xl font-bold text-white">{currentCard.front}</h3>
            </div>

            {!typeAnswerSubmitted ? (
              <form onSubmit={handleTypeAnswerSubmit} className="space-y-3">
                <textarea
                  value={typeAnswerInput}
                  onChange={(e) => setTypeAnswerInput(e.target.value)}
                  placeholder="Type your explanation or definition here..."
                  rows={4}
                  autoFocus
                  className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 p-4 text-sm text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                />
                <button
                  type="submit"
                  disabled={!typeAnswerInput.trim()}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-xs font-bold text-neutral-950 hover:bg-emerald-400 disabled:opacity-40 transition-all"
                >
                  <span>Check Accuracy</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <span className="text-xs font-semibold text-neutral-400">Recall Accuracy Score</span>
                  <span
                    className={`text-sm font-bold ${
                      (similarityScore || 0) >= 70 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {similarityScore}% Match
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-neutral-500">Your Answer:</span>
                    <p className="rounded-lg bg-neutral-900 p-2.5 text-neutral-200 mt-1 font-mono">
                      {typeAnswerInput}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase text-emerald-400">Target Concept:</span>
                    <p className="rounded-lg bg-emerald-950/30 border border-emerald-500/20 p-2.5 text-emerald-200 mt-1">
                      {currentCard.back}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Spaced Repetition Rating Controls */}
      <div className="mt-4 border-t border-neutral-800/80 pt-4">
        <div className="mx-auto max-w-2xl">
          <div className="mb-2 flex items-center justify-between text-xs text-neutral-400 px-1">
            <span className="font-medium">Rate your recall difficulty:</span>
            <span className="hidden sm:inline text-[11px] text-neutral-500">
              Hotkeys: 1 (Again), 2 (Hard), 3 (Good), 4 (Easy)
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {/* Again */}
            <button
              id="rate-again-btn"
              onClick={() => handleRate('again')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 py-2.5 px-2 text-red-300 transition-all hover:bg-red-500/20 hover:border-red-500/60 active:scale-95 shadow-sm"
            >
              <div className="flex items-center gap-1">
                <span className="font-bold text-xs">Again</span>
                <kbd className="hidden sm:inline rounded bg-red-950/60 px-1 text-[9px] font-mono text-red-300">1</kbd>
              </div>
              <span className="text-[10px] text-red-400/80 mt-0.5">&lt; 10 min</span>
            </button>

            {/* Hard */}
            <button
              id="rate-hard-btn"
              onClick={() => handleRate('hard')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 py-2.5 px-2 text-amber-300 transition-all hover:bg-amber-500/20 hover:border-amber-500/60 active:scale-95 shadow-sm"
            >
              <div className="flex items-center gap-1">
                <span className="font-bold text-xs">Hard</span>
                <kbd className="hidden sm:inline rounded bg-amber-950/60 px-1 text-[9px] font-mono text-amber-300">2</kbd>
              </div>
              <span className="text-[10px] text-amber-400/80 mt-0.5">1-2 days</span>
            </button>

            {/* Good */}
            <button
              id="rate-good-btn"
              onClick={() => handleRate('good')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/10 py-2.5 px-2 text-sky-300 transition-all hover:bg-sky-500/20 hover:border-sky-500/60 active:scale-95 shadow-sm"
            >
              <div className="flex items-center gap-1">
                <span className="font-bold text-xs">Good</span>
                <kbd className="hidden sm:inline rounded bg-sky-950/60 px-1 text-[9px] font-mono text-sky-300">3</kbd>
              </div>
              <span className="text-[10px] text-sky-400/80 mt-0.5">3-4 days</span>
            </button>

            {/* Easy */}
            <button
              id="rate-easy-btn"
              onClick={() => handleRate('easy')}
              className="group flex flex-col items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 py-2.5 px-2 text-emerald-300 transition-all hover:bg-emerald-500/20 hover:border-emerald-500/60 active:scale-95 shadow-sm"
            >
              <div className="flex items-center gap-1">
                <span className="font-bold text-xs">Easy</span>
                <kbd className="hidden sm:inline rounded bg-emerald-950/60 px-1 text-[9px] font-mono text-emerald-300">4</kbd>
              </div>
              <span className="text-[10px] text-emerald-400/80 mt-0.5">7+ days</span>
            </button>
          </div>
        </div>
      </div>

      {/* AI Concept Breakdown Side Drawer */}
      {isExplainOpen && (
        <div
          id="ai-explain-drawer-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-xs p-4"
        >
          <div
            id="ai-explain-drawer"
            className="h-full max-h-[92vh] w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl text-neutral-100 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <Brain className="h-4 w-4" />
                  <span>AI Memory Mental Model</span>
                </div>
                <button
                  onClick={() => setIsExplainOpen(false)}
                  className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isAiLoading ? (
                <div className="flex flex-col items-center justify-center py-16 space-y-3">
                  <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
                  <p className="text-xs text-neutral-400">Synthesizing mental models & mnemonics with Gemini...</p>
                </div>
              ) : aiExplanation ? (
                <div className="space-y-4 text-xs">
                  {/* Core concept */}
                  <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Core Concept in Plain English
                    </span>
                    <p className="text-neutral-200 leading-relaxed">{aiExplanation.coreConcept}</p>
                  </div>

                  {/* Mnemonic Trick */}
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> Catchy Memory Trick (Mnemonic)
                    </span>
                    <p className="text-amber-100 leading-relaxed font-medium">{aiExplanation.mnemonic}</p>
                  </div>

                  {/* Practical Example */}
                  <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      Practical Example
                    </span>
                    <p className="text-neutral-300 leading-relaxed">{aiExplanation.example}</p>
                  </div>

                  {/* Common Pitfall */}
                  <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3.5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                      Common Trap to Avoid
                    </span>
                    <p className="text-red-200/90 leading-relaxed">{aiExplanation.commonPitfall}</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-neutral-400">
                  Could not load concept breakdown. Please try again.
                </div>
              )}
            </div>

            <button
              onClick={() => setIsExplainOpen(false)}
              className="mt-4 w-full rounded-xl bg-neutral-800 py-2.5 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 transition-colors"
            >
              Close Breakdown (Esc)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
