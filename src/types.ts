export type CardDifficulty = 'easy' | 'medium' | 'hard';
export type CardStatus = 'new' | 'learning' | 'review' | 'mastered';
export type Rating = 'again' | 'hard' | 'good' | 'easy';
export type StudyMode = 'flashcard' | 'quiz' | 'type_in' | 'speed_match';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  tags?: string[];
  difficulty?: CardDifficulty;
  
  // Spaced Repetition (SM-2 Algorithm) fields
  status: CardStatus;
  repetitions: number;
  intervalDays: number;
  easeFactor: number; // starts at 2.5
  lastReviewed?: string; // ISO date string
  nextReviewDate: string; // ISO date string
  reviewCount: number;
  correctCount: number;
}

export interface Deck {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  color: string;
  createdAt: string;
  updatedAt: string;
  cards: Flashcard[];
}

export interface StudySessionStats {
  deckId: string;
  deckTitle: string;
  startTime: number;
  endTime?: number;
  durationSeconds: number;
  totalCards: number;
  reviewedCards: number;
  ratingCounts: {
    again: number;
    hard: number;
    good: number;
    easy: number;
  };
  cardsToReviewAgain: string[]; // Card IDs
  masteredCards: string[];
  xpEarned: number;
}

export interface UserStats {
  streakDays: number;
  lastStudyDate?: string;
  totalReviews: number;
  totalCardsMastered: number;
  totalStudyTimeSeconds: number;
  totalXp: number;
  dailyReviewHistory: { [dateStr: string]: number }; // "YYYY-MM-DD" -> count
}

export interface UserSettings {
  theme: 'dark' | 'light';
  autoTTS: boolean;
  soundEffects: boolean;
  showKeyboardHints: boolean;
  defaultCardsPerSession: number;
}

export interface AIExplanation {
  coreConcept: string;
  mnemonic: string;
  example: string;
  commonPitfall: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  provider: 'google';
  createdAt?: string;
}
