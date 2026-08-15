import React from 'react';
import { X, Keyboard, Zap } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Space / Enter', desc: 'Flip flashcard between Front and Back' },
    { key: '1', desc: 'Rate card "Again" (< 10 minutes interval)' },
    { key: '2', desc: 'Rate card "Hard" (1-2 days interval)' },
    { key: '3', desc: 'Rate card "Good" (3-4 days interval)' },
    { key: '4', desc: 'Rate card "Easy" (7+ days interval)' },
    { key: 'H', desc: 'Toggle Card Hint' },
    { key: 'E', desc: 'Toggle AI Memory Model & Mnemonic Breakdown' },
    { key: 'S', desc: 'Pronounce Card Text via Speech Synthesis (TTS)' },
    { key: 'Esc', desc: 'Exit Study Session / Close Drawer' },
    { key: '/', desc: 'Quick Focus Search Bar on Decks view' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl text-neutral-100 animate-in fade-in zoom-in-95 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Productivity Keyboard Shortcuts</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-xl bg-neutral-950/70 border border-neutral-800/80 px-3 py-2 text-xs"
            >
              <span className="text-neutral-400">{s.desc}</span>
              <kbd className="rounded-lg bg-neutral-900 border border-neutral-700/80 px-2 py-1 font-mono font-bold text-emerald-400 text-[11px] shadow-inner">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-full rounded-xl bg-neutral-800 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
};
