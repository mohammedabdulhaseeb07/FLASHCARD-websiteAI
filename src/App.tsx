import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { DeckList } from './components/DeckList';
import { DeckDetail } from './components/DeckDetail';
import { StudyView } from './components/StudyView';
import { AIDeckGeneratorModal } from './components/AIDeckGeneratorModal';
import { DeckEditorModal } from './components/DeckEditorModal';
import { CardEditorModal } from './components/CardEditorModal';
import { StatsModal } from './components/StatsModal';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { ExportImportModal } from './components/ExportImportModal';
import { StudySummaryModal } from './components/StudySummaryModal';
import { AuthModal } from './components/AuthModal';
import { DatabaseSchemaModal } from './components/DatabaseSchemaModal';

import {
  Deck,
  Flashcard,
  StudyMode,
  StudySessionStats,
  UserStats,
  UserSettings,
  AuthUser,
} from './types';
import {
  loadDecks,
  saveDecks,
  loadUserStats,
  saveUserStats,
  recordStudySessionCompletion,
  loadSettings,
  saveSettings,
} from './utils/storage';
import {
  fetchDecksFromSupabase,
  syncDeckToSupabase,
  deleteDeckFromSupabase,
  syncUserStatsToSupabase,
  fetchUserStatsFromSupabase,
} from './utils/supabaseSync';
import {
  fetchCurrentUser,
  saveAuthSession,
  clearAuthSession,
} from './lib/authClient';

export default function App() {
  // Passport Google Auth & User State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSchemaModalOpen, setIsSchemaModalOpen] = useState(false);

  // Theme & Settings
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [settings, setSettings] = useState<UserSettings>(loadSettings);
  const [userStats, setUserStats] = useState<UserStats>(loadUserStats);
  const [decks, setDecks] = useState<Deck[]>(loadDecks);

  // Navigation & Views
  const [activeView, setActiveView] = useState<'decks' | 'detail' | 'study'>('decks');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [studyMode, setStudyMode] = useState<StudyMode>('flashcard');
  const [studyDeckOverride, setStudyDeckOverride] = useState<Deck | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isAIDeckModalOpen, setIsAIDeckModalOpen] = useState(false);
  const [isDeckEditorOpen, setIsDeckEditorOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);

  const [isCardEditorOpen, setIsCardEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [cardTargetDeckId, setCardTargetDeckId] = useState<string | null>(null);

  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [isExportImportModalOpen, setIsExportImportModalOpen] = useState(false);
  const [importTargetDeckId, setImportTargetDeckId] = useState<string | undefined>(undefined);

  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [lastSessionStats, setLastSessionStats] = useState<StudySessionStats | null>(null);
  const [lastStudiedDeck, setLastStudiedDeck] = useState<Deck | null>(null);

  // 1. Check current session on mount and listen for Google OAuth popup messages
  useEffect(() => {
    fetchCurrentUser().then((user) => {
      if (user) setCurrentUser(user);
    });

    const handleAuthMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        const { token, user } = event.data;
        if (token && user) {
          saveAuthSession(token, user);
          setCurrentUser(user);
          setIsAuthModalOpen(false);
        }
      }
    };

    window.addEventListener('message', handleAuthMessage);
    return () => {
      window.removeEventListener('message', handleAuthMessage);
    };
  }, []);

  // 2. Fetch or Sync with Supabase on user sign-in
  useEffect(() => {
    if (!currentUser) return;

    const loadRemoteData = async () => {
      try {
        const remoteDecks = await fetchDecksFromSupabase(currentUser.id);
        if (remoteDecks && remoteDecks.length > 0) {
          setDecks(remoteDecks);
        } else if (decks.length > 0) {
          // If Supabase has no decks yet, seed local decks to Supabase
          for (const d of decks) {
            await syncDeckToSupabase(d, currentUser.id);
          }
        }

        const remoteStats = await fetchUserStatsFromSupabase(currentUser.id);
        if (remoteStats) {
          setUserStats(remoteStats);
        } else {
          await syncUserStatsToSupabase(userStats, currentUser.id);
        }
      } catch (err) {
        console.error('Failed to sync with Supabase on login:', err);
      }
    };

    loadRemoteData();
  }, [currentUser]);

  // Sync theme with HTML document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Persist decks to local storage
  useEffect(() => {
    saveDecks(decks);
  }, [decks]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    const updatedSettings = { ...settings, theme: nextTheme };
    setSettings(updatedSettings);
    saveSettings(updatedSettings);
  };

  // Keyboard shortcut '/' to focus search on decks view
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        activeView === 'decks' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        const searchInput = document.getElementById('search-decks-input');
        searchInput?.focus();
      } else if (
        e.key === '?' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        setIsShortcutsModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [activeView]);

  // Selected deck object
  const currentDeck = decks.find((d) => d.id === selectedDeckId) || null;

  // Handlers for Decks
  const handleSelectDeck = (deck: Deck) => {
    setSelectedDeckId(deck.id);
    setActiveView('detail');
  };

  const handleStartStudy = (deck: Deck, mode: StudyMode = 'flashcard') => {
    setSelectedDeckId(deck.id);
    setStudyDeckOverride(null);
    setStudyMode(mode);
    setActiveView('study');
  };

  const handleSaveDeck = (deckData: Partial<Deck>) => {
    let savedDeck: Deck;
    if (editingDeck) {
      // Edit existing
      savedDeck = { ...editingDeck, ...deckData, updatedAt: new Date().toISOString() } as Deck;
      setDecks((prev) => prev.map((d) => (d.id === editingDeck.id ? savedDeck : d)));
    } else {
      // Create new
      savedDeck = {
        id: deckData.id || `deck-${Date.now()}`,
        title: deckData.title || 'Untitled Deck',
        description: deckData.description || '',
        category: deckData.category || 'General',
        tags: deckData.tags || [],
        color: deckData.color || 'emerald',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        cards: deckData.cards || [],
      };
      setDecks((prev) => [savedDeck, ...prev]);
      setSelectedDeckId(savedDeck.id);
      setActiveView('detail');
    }

    // Sync to Supabase PostgreSQL if logged in
    if (currentUser) {
      syncDeckToSupabase(savedDeck, currentUser.id);
    }
  };

  const handleDeleteDeck = (deckId: string) => {
    if (confirm('Are you sure you want to delete this deck and all its flashcards?')) {
      setDecks((prev) => prev.filter((d) => d.id !== deckId));
      if (selectedDeckId === deckId) {
        setSelectedDeckId(null);
        setActiveView('decks');
      }
      if (currentUser) {
        deleteDeckFromSupabase(deckId);
      }
    }
  };

  // Handlers for Cards
  const handleOpenAddCard = (deckId: string) => {
    setCardTargetDeckId(deckId);
    setEditingCard(null);
    setIsCardEditorOpen(true);
  };

  const handleOpenEditCard = (deckId: string, card: Flashcard) => {
    setCardTargetDeckId(deckId);
    setEditingCard(card);
    setIsCardEditorOpen(true);
  };

  const handleSaveCard = (cardData: Partial<Flashcard>) => {
    if (!cardTargetDeckId) return;

    setDecks((prev) =>
      prev.map((deck) => {
        if (deck.id !== cardTargetDeckId) return deck;

        let updatedCards = [...deck.cards];
        if (editingCard) {
          updatedCards = updatedCards.map((c) =>
            c.id === editingCard.id ? ({ ...c, ...cardData } as Flashcard) : c
          );
        } else {
          updatedCards.push(cardData as Flashcard);
        }

        const updatedDeck = {
          ...deck,
          cards: updatedCards,
          updatedAt: new Date().toISOString(),
        };

        if (currentUser) {
          syncDeckToSupabase(updatedDeck, currentUser.id);
        }

        return updatedDeck;
      })
    );
  };

  const handleDeleteCard = (deckId: string, cardId: string) => {
    setDecks((prev) =>
      prev.map((deck) => {
        if (deck.id !== deckId) return deck;
        const updatedDeck = {
          ...deck,
          cards: deck.cards.filter((c) => c.id !== cardId),
          updatedAt: new Date().toISOString(),
        };
        if (currentUser) {
          syncDeckToSupabase(updatedDeck, currentUser.id);
        }
        return updatedDeck;
      })
    );
  };

  // Study session completion handler
  const handleSessionComplete = (stats: StudySessionStats, updatedDeck: Deck) => {
    // 1. Update the deck in state
    setDecks((prev) => prev.map((d) => (d.id === updatedDeck.id ? updatedDeck : d)));

    // 2. Record daily streak & XP in user stats
    const newStats = recordStudySessionCompletion(
      stats.reviewedCards,
      stats.durationSeconds,
      stats.xpEarned
    );
    setUserStats(newStats);

    // 3. Sync to Supabase
    if (currentUser) {
      syncDeckToSupabase(updatedDeck, currentUser.id);
      syncUserStatsToSupabase(newStats, currentUser.id);
    }

    // 4. Open summary modal
    setLastSessionStats(stats);
    setLastStudiedDeck(updatedDeck);
    setIsSummaryModalOpen(true);
    setActiveView('detail');
  };

  // Review failed cards only
  const handleReviewFailedCards = (failedCardIds: string[]) => {
    setIsSummaryModalOpen(false);
    if (!lastStudiedDeck) return;

    const failedCards = lastStudiedDeck.cards.filter((c) => failedCardIds.includes(c.id));
    if (failedCards.length === 0) return;

    const miniDeck: Deck = {
      ...lastStudiedDeck,
      title: `${lastStudiedDeck.title} (Missed Cards)`,
      cards: failedCards,
    };

    setStudyDeckOverride(miniDeck);
    setActiveView('study');
  };

  const handleRestartFullDeck = () => {
    setIsSummaryModalOpen(false);
    if (lastStudiedDeck) {
      handleStartStudy(lastStudiedDeck, studyMode);
    }
  };

  // Import handler
  const handleImportComplete = (deckData: Partial<Deck>, targetId?: string) => {
    if (targetId) {
      // Append cards to existing deck
      setDecks((prev) =>
        prev.map((d) => {
          if (d.id !== targetId) return d;
          const updated = {
            ...d,
            cards: [...d.cards, ...(deckData.cards || [])],
            updatedAt: new Date().toISOString(),
          };
          if (currentUser) {
            syncDeckToSupabase(updated, currentUser.id);
          }
          return updated;
        })
      );
    } else {
      // Create new deck from import
      const newDeck: Deck = {
        id: `deck-imp-${Date.now()}`,
        title: deckData.title || 'Imported Deck',
        description: deckData.description || 'Imported flashcard set',
        category: deckData.category || 'General',
        tags: deckData.tags || ['Imported'],
        color: 'emerald',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        cards: deckData.cards || [],
      };
      setDecks((prev) => [newDeck, ...prev]);
      setSelectedDeckId(newDeck.id);
      setActiveView('detail');
      if (currentUser) {
        syncDeckToSupabase(newDeck, currentUser.id);
      }
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Navigation */}
      <Navbar
        stats={userStats}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenAIDeckModal={() => setIsAIDeckModalOpen(true)}
        onOpenNewDeckModal={() => {
          setEditingDeck(null);
          setIsDeckEditorOpen(true);
        }}
        onOpenStatsModal={() => setIsStatsModalOpen(true)}
        onOpenShortcutsModal={() => setIsShortcutsModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        user={currentUser}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeView={activeView}
        onBackToDecks={() => {
          setSelectedDeckId(null);
          setStudyDeckOverride(null);
          setActiveView('decks');
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {activeView === 'decks' && (
          <DeckList
            decks={decks}
            onSelectDeck={handleSelectDeck}
            onStartStudy={(d, m) => handleStartStudy(d, m || 'flashcard')}
            onEditDeck={(d) => {
              setEditingDeck(d);
              setIsDeckEditorOpen(true);
            }}
            onDeleteDeck={handleDeleteDeck}
            onOpenAIDeckModal={() => setIsAIDeckModalOpen(true)}
            onOpenNewDeckModal={() => {
              setEditingDeck(null);
              setIsDeckEditorOpen(true);
            }}
            searchQuery={searchQuery}
          />
        )}

        {activeView === 'detail' && currentDeck && (
          <DeckDetail
            deck={currentDeck}
            onBack={() => {
              setSelectedDeckId(null);
              setActiveView('decks');
            }}
            onStartStudy={(d, m) => handleStartStudy(d, m)}
            onAddCard={handleOpenAddCard}
            onEditCard={handleOpenEditCard}
            onDeleteCard={handleDeleteCard}
            onImportCards={(deckId) => {
              setImportTargetDeckId(deckId);
              setIsExportImportModalOpen(true);
            }}
          />
        )}

        {activeView === 'study' && (studyDeckOverride || currentDeck) && (
          <StudyView
            deck={studyDeckOverride || currentDeck!}
            mode={studyMode}
            onExit={() => {
              if (selectedDeckId) {
                setActiveView('detail');
              } else {
                setActiveView('decks');
              }
            }}
            onSessionComplete={handleSessionComplete}
          />
        )}
      </main>

      {/* MODALS */}

      {/* 1. Auth & Supabase Cloud Sync Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={currentUser}
        onLogout={() => setCurrentUser(null)}
        onOpenSchemaModal={() => {
          setIsAuthModalOpen(false);
          setIsSchemaModalOpen(true);
        }}
      />

      {/* 2. Supabase PostgreSQL Schema Modal */}
      <DatabaseSchemaModal
        isOpen={isSchemaModalOpen}
        onClose={() => setIsSchemaModalOpen(false)}
      />

      {/* 3. AI Deck Generator */}
      <AIDeckGeneratorModal
        isOpen={isAIDeckModalOpen}
        onClose={() => setIsAIDeckModalOpen(false)}
        onDeckCreated={(newDeck) => {
          setDecks((prev) => [newDeck, ...prev]);
          setSelectedDeckId(newDeck.id);
          setActiveView('detail');
          if (currentUser) {
            syncDeckToSupabase(newDeck, currentUser.id);
          }
        }}
      />

      {/* 4. Deck Editor (Create / Edit) */}
      <DeckEditorModal
        isOpen={isDeckEditorOpen}
        onClose={() => setIsDeckEditorOpen(false)}
        onSaveDeck={handleSaveDeck}
        editingDeck={editingDeck}
      />

      {/* 5. Card Editor (Add / Edit Card) */}
      <CardEditorModal
        isOpen={isCardEditorOpen}
        onClose={() => setIsCardEditorOpen(false)}
        onSaveCard={handleSaveCard}
        editingCard={editingCard}
      />

      {/* 6. Stats & Heatmap Modal */}
      <StatsModal
        isOpen={isStatsModalOpen}
        onClose={() => setIsStatsModalOpen(false)}
        stats={userStats}
        decks={decks}
      />

      {/* 7. Keyboard Shortcuts Cheat Sheet */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsModalOpen}
        onClose={() => setIsShortcutsModalOpen(false)}
      />

      {/* 8. Import / Export Modal */}
      <ExportImportModal
        isOpen={isExportImportModalOpen}
        onClose={() => {
          setIsExportImportModalOpen(false);
          setImportTargetDeckId(undefined);
        }}
        onImportComplete={handleImportComplete}
        targetDeckId={importTargetDeckId}
        targetDeckTitle={currentDeck?.title}
      />

      {/* 9. Study Summary Celebration Modal */}
      <StudySummaryModal
        isOpen={isSummaryModalOpen}
        stats={lastSessionStats}
        deck={lastStudiedDeck}
        onClose={() => setIsSummaryModalOpen(false)}
        onReviewFailedCards={handleReviewFailedCards}
        onRestartDeck={handleRestartFullDeck}
      />
    </div>
  );
}
