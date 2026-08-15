import React, { useState } from 'react';
import { X, Upload, Download, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { Deck, Flashcard } from '../types';
import { parseImportData } from '../utils/storage';

interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (deckData: Partial<Deck>, targetDeckId?: string) => void;
  targetDeckId?: string;
  targetDeckTitle?: string;
}

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
  targetDeckId,
  targetDeckTitle,
}) => {
  const [rawText, setRawText] = useState('');
  const [deckName, setDeckName] = useState(targetDeckTitle || '');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawText(content);
      if (!deckName) {
        setDeckName(file.name.replace(/\.[^/.]+$/, ''));
      }
    };
    reader.readAsText(file);
  };

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) {
      setError('Please paste card data or upload a file.');
      return;
    }

    try {
      const parsed = parseImportData(rawText, deckName || 'Imported Deck');
      if (!parsed.cards || parsed.cards.length === 0) {
        setError('Could not extract valid cards. Format as "Question,Answer" or JSON.');
        return;
      }

      onImportComplete(parsed, targetDeckId);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Import failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl text-neutral-100 animate-in fade-in zoom-in-95 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-emerald-400" />
            {targetDeckId ? `Import Cards to ${targetDeckTitle}` : 'Import Flashcard Deck'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleImport} className="space-y-4 text-xs">
          {!targetDeckId && (
            <div>
              <label className="block font-medium text-neutral-300 mb-1">
                Deck Name
              </label>
              <input
                type="text"
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                placeholder="e.g. Vocabulary Set 1"
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
              />
            </div>
          )}

          <div>
            <label className="block font-medium text-neutral-300 mb-1">
              Upload CSV, TSV, or JSON file
            </label>
            <input
              type="file"
              accept=".csv,.tsv,.json,.txt"
              onChange={handleFileUpload}
              className="w-full text-neutral-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-neutral-800 file:text-neutral-200 hover:file:bg-neutral-700 cursor-pointer"
            />
          </div>

          <div>
            <label className="block font-medium text-neutral-300 mb-1">
              Or Paste Raw Content (CSV / Tab-Separated / JSON)
            </label>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Front/Question, Back/Answer, Optional Hint&#10;What is RSC?, React Server Components, Zero JS bundle&#10;What is WAL?, Write-Ahead Logging, Database durability"
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-[11px] text-neutral-100 placeholder-neutral-500 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-neutral-800 px-4 py-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2 font-bold text-neutral-950 hover:bg-emerald-400 transition-colors"
            >
              Import Cards
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
