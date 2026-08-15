import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Deck, Flashcard, UserStats } from '../types';

/**
 * Fetch all decks and their nested flashcards from Supabase
 */
export async function fetchDecksFromSupabase(userId: string): Promise<Deck[] | null> {
  if (!supabase || !isSupabaseConfigured) return null;

  try {
    // 1. Fetch decks for this authenticated user
    const { data: decksData, error: decksError } = await supabase
      .from('decks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (decksError) throw decksError;
    if (!decksData || decksData.length === 0) return [];

    const deckIds = decksData.map((d) => d.id);

    // 2. Fetch cards for these decks
    const { data: cardsData, error: cardsError } = await supabase
      .from('flashcards')
      .select('*')
      .in('deck_id', deckIds);

    if (cardsError) throw cardsError;

    // 3. Map into client Deck shape
    const decks: Deck[] = decksData.map((d) => {
      const cards: Flashcard[] = (cardsData || [])
        .filter((c) => c.deck_id === d.id)
        .map((c) => ({
          id: c.id,
          front: c.front,
          back: c.back,
          hint: c.hint || '',
          tags: c.tags || [],
          difficulty: c.difficulty || 'medium',
          status: c.status || 'new',
          repetitions: c.repetitions || 0,
          intervalDays: c.interval_days || 0,
          easeFactor: c.ease_factor || 2.5,
          lastReviewed: c.last_reviewed || undefined,
          nextReviewDate: c.next_review_date || new Date().toISOString(),
          reviewCount: c.review_count || 0,
          correctCount: c.correct_count || 0,
        }));

      return {
        id: d.id,
        title: d.title,
        description: d.description || '',
        category: d.category || 'General',
        tags: d.tags || [],
        color: d.color || 'emerald',
        createdAt: d.created_at || new Date().toISOString(),
        updatedAt: d.updated_at || new Date().toISOString(),
        cards,
      };
    });

    return decks;
  } catch (err) {
    console.error('Error fetching decks from Supabase:', err);
    return null;
  }
}

/**
 * Upsert a single deck and its cards to Supabase PostgreSQL
 */
export async function syncDeckToSupabase(deck: Deck, userId: string): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) return false;

  try {
    // 1. Upsert deck
    const { error: deckError } = await supabase.from('decks').upsert(
      {
        id: deck.id,
        user_id: userId,
        title: deck.title,
        description: deck.description,
        category: deck.category,
        tags: deck.tags,
        color: deck.color,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (deckError) throw deckError;

    // 2. Upsert cards
    if (deck.cards && deck.cards.length > 0) {
      const rows = deck.cards.map((c) => ({
        id: c.id,
        deck_id: deck.id,
        user_id: userId,
        front: c.front,
        back: c.back,
        hint: c.hint || '',
        tags: c.tags || [],
        difficulty: c.difficulty || 'medium',
        status: c.status || 'new',
        repetitions: c.repetitions || 0,
        interval_days: c.intervalDays || 0,
        ease_factor: c.easeFactor || 2.5,
        last_reviewed: c.lastReviewed || null,
        next_review_date: c.nextReviewDate || new Date().toISOString(),
        review_count: c.reviewCount || 0,
        correct_count: c.correctCount || 0,
        updated_at: new Date().toISOString(),
      }));

      const { error: cardsError } = await supabase
        .from('flashcards')
        .upsert(rows, { onConflict: 'id' });

      if (cardsError) throw cardsError;
    }

    return true;
  } catch (err) {
    console.error('Failed to sync deck to Supabase:', err);
    return false;
  }
}

/**
 * Delete a deck from Supabase
 */
export async function deleteDeckFromSupabase(deckId: string): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) return false;

  try {
    const { error } = await supabase.from('decks').delete().eq('id', deckId);
    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Failed to delete deck from Supabase:', err);
    return false;
  }
}

/**
 * Sync user statistics and streaks with Supabase PostgreSQL
 */
export async function syncUserStatsToSupabase(stats: UserStats, userId: string): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) return false;

  try {
    const { error } = await supabase.from('user_stats').upsert(
      {
        user_id: userId,
        streak_days: stats.streakDays,
        last_study_date: stats.lastStudyDate || null,
        total_reviews: stats.totalReviews,
        total_cards_mastered: stats.totalCardsMastered,
        total_study_time_seconds: stats.totalStudyTimeSeconds,
        total_xp: stats.totalXp,
        daily_review_history: stats.dailyReviewHistory,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Failed to sync user stats to Supabase:', err);
    return false;
  }
}

/**
 * Fetch user statistics from Supabase
 */
export async function fetchUserStatsFromSupabase(userId: string): Promise<UserStats | null> {
  if (!supabase || !isSupabaseConfigured) return null;

  try {
    const { data, error } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 is not found
    if (!data) return null;

    return {
      streakDays: data.streak_days || 0,
      lastStudyDate: data.last_study_date || undefined,
      totalReviews: data.total_reviews || 0,
      totalCardsMastered: data.total_cards_mastered || 0,
      totalStudyTimeSeconds: data.total_study_time_seconds || 0,
      totalXp: data.total_xp || 0,
      dailyReviewHistory: data.daily_review_history || {},
    };
  } catch (err) {
    console.error('Failed to fetch user stats from Supabase:', err);
    return null;
  }
}
