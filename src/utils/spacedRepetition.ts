import { Flashcard, Rating } from '../types';

/**
 * SuperMemo SM-2 Spaced Repetition Algorithm
 * Rating Scale:
 * - 'again' (Score: 0-1): Complete blackout, reset repetition to 0, review soon
 * - 'hard'  (Score: 2-3): Correct response with serious difficulty, small interval growth
 * - 'good'  (Score: 4): Correct response after a hesitation, standard interval growth
 * - 'easy'  (Score: 5): Perfect recall with zero effort, bonus interval multiplier
 */
export function calculateNextReview(card: Flashcard, rating: Rating): Partial<Flashcard> {
  const now = new Date();
  let repetitions = card.repetitions || 0;
  let intervalDays = card.intervalDays || 0;
  let easeFactor = card.easeFactor || 2.5;
  let correctCount = card.correctCount || 0;
  const reviewCount = (card.reviewCount || 0) + 1;

  let qualityScore = 4;
  if (rating === 'again') qualityScore = 1;
  else if (rating === 'hard') qualityScore = 3;
  else if (rating === 'good') qualityScore = 4;
  else if (rating === 'easy') qualityScore = 5;

  if (qualityScore >= 3) {
    correctCount += 1;
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = rating === 'easy' ? 4 : 2;
    } else {
      const modifier = rating === 'easy' ? 1.3 : rating === 'hard' ? 0.85 : 1.0;
      intervalDays = Math.round(intervalDays * easeFactor * modifier);
    }
    repetitions += 1;
  } else {
    // Failed recall: reset repetitions to 0 and set interval to 0 (review same day or tomorrow)
    repetitions = 0;
    intervalDays = 0;
  }

  // Update Ease Factor (standard SM-2 formula)
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const newEaseFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - qualityScore) * (0.08 + (5 - qualityScore) * 0.02))
  );

  // Determine card status
  let status: Flashcard['status'] = 'learning';
  if (repetitions >= 4 && intervalDays >= 7) {
    status = 'mastered';
  } else if (repetitions > 0) {
    status = 'review';
  } else {
    status = 'learning';
  }

  // Calculate Next Review Date
  const nextDate = new Date(now);
  if (intervalDays === 0) {
    // 10 minutes in the future for "again"
    nextDate.setMinutes(nextDate.getMinutes() + 10);
  } else {
    nextDate.setDate(nextDate.getDate() + intervalDays);
    // Set to start of day for consistent daily reviews
    nextDate.setHours(4, 0, 0, 0);
  }

  return {
    repetitions,
    intervalDays,
    easeFactor: Number(newEaseFactor.toFixed(2)),
    lastReviewed: now.toISOString(),
    nextReviewDate: nextDate.toISOString(),
    reviewCount,
    correctCount,
    status,
  };
}

export function isCardDue(card: Flashcard): boolean {
  if (!card.nextReviewDate) return true;
  return new Date(card.nextReviewDate).getTime() <= Date.now();
}

export function getDeckStats(cards: Flashcard[]) {
  const total = cards.length;
  if (total === 0) {
    return { total: 0, due: 0, mastered: 0, learning: 0, newCards: 0, masteryPercentage: 0 };
  }

  const due = cards.filter(isCardDue).length;
  const mastered = cards.filter((c) => c.status === 'mastered').length;
  const learning = cards.filter((c) => c.status === 'learning' || c.status === 'review').length;
  const newCards = cards.filter((c) => c.status === 'new').length;
  const masteryPercentage = Math.round((mastered / total) * 100);

  return {
    total,
    due,
    mastered,
    learning,
    newCards,
    masteryPercentage,
  };
}
