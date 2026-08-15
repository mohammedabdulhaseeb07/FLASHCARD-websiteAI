import { Deck, UserStats, UserSettings, Flashcard } from '../types';
import { DEFAULT_DECKS } from '../data/defaultDecks';

const STORAGE_KEYS = {
  DECKS: 'flashcard_study_decks_v1',
  USER_STATS: 'flashcard_study_user_stats_v1',
  USER_SETTINGS: 'flashcard_study_settings_v1',
};

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  autoTTS: false,
  soundEffects: true,
  showKeyboardHints: true,
  defaultCardsPerSession: 10,
};

const DEFAULT_USER_STATS: UserStats = {
  streakDays: 3,
  lastStudyDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
  totalReviews: 48,
  totalCardsMastered: 12,
  totalStudyTimeSeconds: 1420,
  totalXp: 480,
  dailyReviewHistory: {
    [new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0]]: 12,
    [new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0]]: 18,
    [new Date(Date.now() - 86400000 * 1).toISOString().split('T')[0]]: 18,
  },
};

export function loadDecks(): Deck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DECKS);
    if (!raw) {
      saveDecks(DEFAULT_DECKS);
      return DEFAULT_DECKS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DECKS;
  } catch (err) {
    console.error('Failed to load decks from localStorage', err);
    return DEFAULT_DECKS;
  }
}

export function saveDecks(decks: Deck[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
  } catch (err) {
    console.error('Failed to save decks to localStorage', err);
  }
}

export function loadUserStats(): UserStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_STATS);
    if (!raw) return DEFAULT_USER_STATS;
    return { ...DEFAULT_USER_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_STATS;
  }
}

export function saveUserStats(stats: UserStats): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_STATS, JSON.stringify(stats));
  } catch (err) {
    console.error('Failed to save user stats', err);
  }
}

export function recordStudySessionCompletion(reviewedCount: number, durationSec: number, xp: number): UserStats {
  const currentStats = loadUserStats();
  const today = new Date().toISOString().split('T')[0];
  const lastDate = currentStats.lastStudyDate;

  let streak = currentStats.streakDays;
  if (!lastDate) {
    streak = 1;
  } else if (lastDate === today) {
    // Already studied today, keep streak
  } else {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (lastDate === yesterday) {
      streak += 1;
    } else {
      streak = 1; // broken streak
    }
  }

  const updatedHistory = { ...currentStats.dailyReviewHistory };
  updatedHistory[today] = (updatedHistory[today] || 0) + reviewedCount;

  const updated: UserStats = {
    streakDays: streak,
    lastStudyDate: today,
    totalReviews: currentStats.totalReviews + reviewedCount,
    totalCardsMastered: currentStats.totalCardsMastered,
    totalStudyTimeSeconds: currentStats.totalStudyTimeSeconds + durationSec,
    totalXp: currentStats.totalXp + xp,
    dailyReviewHistory: updatedHistory,
  };

  saveUserStats(updated);
  return updated;
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings', err);
  }
}

/** Export a deck to JSON file download */
export function exportDeckAsJSON(deck: Deck): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(deck, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  const cleanTitle = deck.title.toLowerCase().replace(/[^a-z0-9]/g, '-');
  downloadAnchor.setAttribute('download', `flashcards-${cleanTitle}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/** Export deck to CSV format */
export function exportDeckAsCSV(deck: Deck): void {
  const header = 'Front,Back,Hint,Tags,Difficulty\n';
  const rows = deck.cards.map((c) => {
    const front = `"${(c.front || '').replace(/"/g, '""')}"`;
    const back = `"${(c.back || '').replace(/"/g, '""')}"`;
    const hint = `"${(c.hint || '').replace(/"/g, '""')}"`;
    const tags = `"${(c.tags || []).join(';')}"`;
    const diff = `"${c.difficulty || 'medium'}"`;
    return [front, back, hint, tags, diff].join(',');
  });

  const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows.join('\n'));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', csvContent);
  const cleanTitle = deck.title.toLowerCase().replace(/[^a-z0-9]/g, '-');
  downloadAnchor.setAttribute('download', `flashcards-${cleanTitle}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/** Parse imported text (JSON or CSV) into Flashcards */
export function parseImportData(rawContent: string, deckTitleFallback: string): Partial<Deck> {
  // Check if JSON
  try {
    const parsed = JSON.parse(rawContent);
    if (parsed && Array.isArray(parsed.cards)) {
      return parsed;
    }
    if (Array.isArray(parsed)) {
      return {
        title: deckTitleFallback || 'Imported Deck',
        cards: parsed.map((item, idx) => ({
          id: `card-imp-${Date.now()}-${idx}`,
          front: item.front || item.question || item.term || 'No question',
          back: item.back || item.answer || item.definition || 'No answer',
          hint: item.hint || '',
          tags: Array.isArray(item.tags) ? item.tags : [],
          difficulty: item.difficulty || 'medium',
          status: 'new',
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          nextReviewDate: new Date().toISOString(),
          reviewCount: 0,
          correctCount: 0,
        })),
      };
    }
  } catch {
    // Treat as CSV or Tab/Semicolon separated
  }

  // Parse lines
  const lines = rawContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const cards: Flashcard[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip potential header
    if (i === 0 && (line.toLowerCase().includes('front') || line.toLowerCase().includes('question'))) {
      continue;
    }

    let delimiter = '\t';
    if (line.includes('\t')) delimiter = '\t';
    else if (line.includes(';')) delimiter = ';';
    else if (line.includes('|')) delimiter = '|';
    else delimiter = ',';

    const parts = line.split(delimiter).map((p) => p.replace(/^"|"$/g, '').trim());
    if (parts.length >= 2) {
      cards.push({
        id: `card-imp-${Date.now()}-${i}`,
        front: parts[0] || '',
        back: parts[1] || '',
        hint: parts[2] || '',
        tags: parts[3] ? parts[3].split(';').map((t) => t.trim()) : [],
        difficulty: 'medium',
        status: 'new',
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        nextReviewDate: new Date().toISOString(),
        reviewCount: 0,
        correctCount: 0,
      });
    }
  }

  return {
    title: deckTitleFallback || 'Imported Deck',
    cards,
  };
}
