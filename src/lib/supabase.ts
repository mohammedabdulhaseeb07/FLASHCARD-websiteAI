import { createClient } from '@supabase/supabase-js';

// Supabase PostgreSQL Database Configuration
const DEFAULT_SUPABASE_URL = 'https://gczxrzuylrazqqrbnebv.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdjenhyenV5bHJhenFxcmJuZWJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY3ODAzNTksImV4cCI6MjEwMjM1NjM1OX0.VKXs67-qIDJl4ItZIsjQ0K6YUDiG0nik8nkk4dPhp7Q';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * Supabase client instance strictly used for PostgreSQL database CRUD operations.
 * (Authentication is handled via Passport Google Auth).
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

/**
 * Comprehensive Idempotent PostgreSQL Schema for Supabase SQL Editor
 * Supports Users (Google OAuth / Passport), Decks, Spaced Repetition Cards, Study Sessions & User Stats.
 */
export const SUPABASE_SQL_SCHEMA = `-- PostgreSQL Schema for Flashcard Study (Supabase DB)

-- 1. Users Profile Table (for Passport.js Google Authenticated Users)
create table if not exists public.users (
  id text primary key,
  email text not null,
  name text default '',
  avatar text default '',
  provider text default 'google',
  last_login_at timestamptz default timezone('utc'::text, now()),
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 2. Decks Table
create table if not exists public.decks (
  id text primary key,
  user_id text not null,
  title text not null,
  description text default '',
  category text default 'General',
  tags text[] default array[]::text[],
  color text default 'emerald',
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 3. Flashcards Table (Spaced Repetition SM-2 fields)
create table if not exists public.flashcards (
  id text primary key,
  deck_id text references public.decks(id) on delete cascade not null,
  user_id text not null,
  front text not null,
  back text not null,
  hint text default '',
  tags text[] default array[]::text[],
  difficulty text default 'medium',
  status text default 'new',
  repetitions integer default 0,
  interval_days integer default 0,
  ease_factor double precision default 2.5,
  last_reviewed timestamptz,
  next_review_date timestamptz default timezone('utc'::text, now()) not null,
  review_count integer default 0,
  correct_count integer default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 4. User Statistics & Analytics Table
create table if not exists public.user_stats (
  user_id text primary key,
  streak_days integer default 0,
  last_study_date date,
  total_reviews integer default 0,
  total_cards_mastered integer default 0,
  total_study_time_seconds integer default 0,
  total_xp integer default 0,
  daily_review_history jsonb default '{}'::jsonb,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 5. Study Logs / Session History Table (Optional study audit log)
create table if not exists public.study_sessions (
  id text primary key,
  user_id text not null,
  deck_id text references public.decks(id) on delete cascade,
  cards_reviewed integer default 0,
  correct_count integer default 0,
  accuracy double precision default 0,
  duration_seconds integer default 0,
  xp_earned integer default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 6. Indexes for Performance
create index if not exists idx_users_email on public.users(email);
create index if not exists idx_decks_user_id on public.decks(user_id);
create index if not exists idx_flashcards_deck_id on public.flashcards(deck_id);
create index if not exists idx_flashcards_user_id on public.flashcards(user_id);
create index if not exists idx_flashcards_next_review on public.flashcards(next_review_date);
create index if not exists idx_study_sessions_user_id on public.study_sessions(user_id);

-- 7. Enable Row Level Security (RLS)
alter table public.users enable row level security;
alter table public.decks enable row level security;
alter table public.flashcards enable row level security;
alter table public.user_stats enable row level security;
alter table public.study_sessions enable row level security;

-- 8. Safe Idempotent Policies
drop policy if exists "Allow all access to users" on public.users;
create policy "Allow all access to users" 
  on public.users for all 
  using (true) 
  with check (true);

drop policy if exists "Allow all access to decks" on public.decks;
create policy "Allow all access to decks" 
  on public.decks for all 
  using (true) 
  with check (true);

drop policy if exists "Allow all access to flashcards" on public.flashcards;
create policy "Allow all access to flashcards" 
  on public.flashcards for all 
  using (true) 
  with check (true);

drop policy if exists "Allow all access to user_stats" on public.user_stats;
create policy "Allow all access to user_stats" 
  on public.user_stats for all 
  using (true) 
  with check (true);

drop policy if exists "Allow all access to study_sessions" on public.study_sessions;
create policy "Allow all access to study_sessions" 
  on public.study_sessions for all 
  using (true) 
  with check (true);
`;
