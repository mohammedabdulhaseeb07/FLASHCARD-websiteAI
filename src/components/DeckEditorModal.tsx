import React, { useState, useEffect } from 'react';
import { X, Layers, Sparkles } from 'lucide-react';
import { Deck } from '../types';

interface DeckEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveDeck: (deck: Partial<Deck>) => void;
  editingDeck?: Deck | null;
}

export const DeckEditorModal: React.FC<DeckEditorModalProps> = ({
  isOpen,
  onClose,
  onSaveDeck,
  editingDeck,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [tagsInput, setTagsInput] = useState('');
  const [color, setColor] = useState('emerald');

  useEffect(() => {
    if (editingDeck) {
      setTitle(editingDeck.title);
      setDescription(editingDeck.description || '');
      setCategory(editingDeck.category || 'Engineering');
      setTagsInput(editingDeck.tags ? editingDeck.tags.join(', ') : '');
      setColor(editingDeck.color || 'emerald');
    } else {
      setTitle('');
      setDescription('');
      setCategory('Engineering');
      setTagsInput('');
      setColor('emerald');
    }
  }, [editingDeck, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    onSaveDeck({
      id: editingDeck ? editingDeck.id : `deck-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || 'General',
      tags,
      color,
      cards: editingDeck ? editingDeck.cards : [],
      createdAt: editingDeck ? editingDeck.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    onClose();
  };

  const categories = ['Engineering', 'Architecture', 'Languages', 'Science', 'Cognition', 'Medical', 'Business', 'General'];
  const colors = [
    { id: 'emerald', label: 'Emerald', class: 'bg-emerald-500' },
    { id: 'blue', label: 'Blue', class: 'bg-blue-500' },
    { id: 'amber', label: 'Amber', class: 'bg-amber-500' },
    { id: 'purple', label: 'Purple', class: 'bg-purple-500' },
    { id: 'rose', label: 'Rose', class: 'bg-rose-500' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl text-neutral-100 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4 mb-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-400" />
            {editingDeck ? 'Edit Deck' : 'Create New Deck'}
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
              Deck Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Next.js 15 Deep Dive, Organic Chemistry"
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1">
              Short Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What concepts will you master in this deck?"
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-200 outline-none focus:border-emerald-500"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">
                Color Accent
              </label>
              <div className="flex items-center gap-1.5 pt-1">
                {colors.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setColor(col.id)}
                    className={`h-6 w-6 rounded-full ${col.class} transition-transform ${
                      color === col.id ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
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
              placeholder="React, TypeScript, Frontend"
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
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
              {editingDeck ? 'Save Changes' : 'Create Deck'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
