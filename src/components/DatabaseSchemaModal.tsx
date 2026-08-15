import React, { useState } from 'react';
import { X, Database, Copy, Check, Terminal, ExternalLink } from 'lucide-react';
import { SUPABASE_SQL_SCHEMA } from '../lib/supabase';

interface DatabaseSchemaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DatabaseSchemaModal: React.FC<DatabaseSchemaModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-neutral-800 bg-neutral-900 shadow-2xl text-neutral-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 p-6 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-emerald-400 border border-neutral-800">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Supabase PostgreSQL Schema
              </h2>
              <p className="text-xs text-neutral-400">
                Execute this SQL in your Supabase SQL Editor to initialize tables
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Instructions */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950/70 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-neutral-200">
              <Terminal className="h-4 w-4 text-emerald-400" />
              <span>How to setup Supabase Database:</span>
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-neutral-400 text-[11px] leading-relaxed">
              <li>Open your <strong>Supabase Project Dashboard</strong> (<code>https://gczxrzuylrazqqrbnebv.supabase.co</code>).</li>
              <li>Navigate to the <strong>SQL Editor</strong> on the left sidebar.</li>
              <li>Click <strong>New Query</strong>, paste the SQL below, and click <strong>Run</strong>.</li>
              <li>Your decks, spaced repetition cards, and streak statistics will automatically persist to your Supabase PostgreSQL tables!</li>
            </ol>
          </div>

          {/* SQL Block */}
          <div className="relative rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800 mb-2">
              <span className="text-[11px] font-mono text-neutral-400">schema.sql (PostgreSQL)</span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 px-2.5 py-1 text-[11px] font-medium text-neutral-200 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied SQL</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-[11px] font-mono text-neutral-300 overflow-x-auto whitespace-pre leading-relaxed max-h-72">
              {SUPABASE_SQL_SCHEMA}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-800 p-4 bg-neutral-950 flex items-center justify-between">
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-emerald-400 transition-colors"
          >
            <span>Open Supabase Dashboard</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            onClick={onClose}
            className="rounded-xl bg-neutral-100 px-4 py-2 text-xs font-bold text-neutral-950 hover:bg-white transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
