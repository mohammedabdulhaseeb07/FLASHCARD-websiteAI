import React, { useState, useEffect } from 'react';
import { X, Plus, Edit2, Lightbulb } from 'lucide-react';
import { Flashcard, CardDifficulty } from '../types';

interface CardEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveCard: (card: Partial<Flashcard>) => void;
  editingCard?: Flashcard | null;
}

export const CardEditorModal: React.FC<CardEditorModalProps> = ({
  isOpen,
  onClose,
  onSaveCard,
  editingCard,
}) => {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [hint, setHint] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [difficulty, setDifficulty] = useState<CardDifficulty>('medium');

  useEffect(() => {
    if (editingCard) {
      setFront(editingCard.front);
      setBack(editingCard.back);
      setHint(editingCard.hint || '');
      setTagsInput(editingCard.tags ? editingCard.tags.join(', ') : '');
      setDifficulty(editingCard.difficulty || 'medium');
    } else {
      setFront('');
      setBack('');
      setHint('');
      setTagsInput('');
      setDifficulty('medium');
    }
  }, [editingCard, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    onSaveCard({
      id: editingCard ? editingCard.id : `card-${Date.now()}`,
      front: front.trim(),
      back: back.trim(),
      hint: hint.trim(),
      tags,
      difficulty,
      status: editingCard ? editingCard.status : 'new',
      repetitions: editingCard ? editingCard.repetitions : 0,
      intervalDays: editingCard ? editingCard.intervalDays : 0,
      easeFactor: editingCard ? editingCard.easeFactor : 2.5,
      nextReviewDate: editingCard ? editingCard.nextReviewDate : new Date().toISOString(),
      reviewCount: editingCard ? editingCard.reviewCount : 0,
      correctCount: editingCard ? editingCard.correctCount : 0,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl text-neutral-100 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4 mb-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            {editingCard ? <Edit2 className="h-4 w-4 text-emerald-400" /> : <Plus className="h-4 w-4 text-emerald-400" />}
            {editingCard ? 'Edit Flashcard' : 'Add Flashcard'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1">
              Front (Question / Concept / Term) *
            </label>
            <textarea
              required
              rows={3}
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder="e.g. What is the difference between RSC and Client Components in React 19?"
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1">
              Back (Answer / Definition / Solution) *
            </label>
            <textarea
              required
              rows={4}
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="e.g. RSCs execute only on server with 0kb bundle footprint. Client Components render on both and enable interactivity."
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">
                Hint (Optional)
              </label>
              <input
                type="text"
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                placeholder="Key keyword or clue"
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as CardDifficulty)}
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-200 outline-none focus:border-emerald-500"
              >
                <option value="easy">Easy / Fundamental</option>
                <option value="medium">Medium / Standard</option>
                <option value="hard">Hard / Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="React, Hook, State"
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-neutral-800 px-4 py-2 text-xs font-medium text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-neutral-950 hover:bg-emerald-400 transition-colors"
            >
              {editingCard ? 'Update Card' : 'Add Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
