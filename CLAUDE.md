# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server with HMR
npm run build     # TypeScript compile + Vite production build (tsc -b && vite build)
npm run lint      # ESLint check
npm run preview   # Preview production build locally
```

No test suite is configured.

## Environment Variables

Requires a `.env.local` file (see `.env.example`):

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_ANTHROPIC_API_KEY=
```

## Architecture

**Nativ** is a mobile-first React SPA for English learning. Users select situations, practice conversation with an AI partner (Claude), then receive feedback. Users have a level (1–9) that determines which situations are shown and how the AI behaves.

### Tech Stack

- React 18 + TypeScript, Vite, React Router v6
- Tailwind CSS for styling
- Supabase (auth + PostgreSQL with RLS)
- Anthropic Claude API (`claude-sonnet-4-6`) called directly from the browser

### Key Structure

```
src/
  pages/        # Route-level components (Auth, Home, Diagnosis, Chat, Review, Progress)
  components/   # Shared UI (ChatBubble, ChatInput, SituationCard, LevelBadge, BottomNav)
  hooks/        # useUser (auth + profile), useSpeech (Web Speech API TTS)
  lib/
    anthropic.ts  # Claude API client + 9 level-specific system prompts
    supabase.ts   # Supabase client
  types/index.ts  # Shared types + LEVEL_INFO constant (9 levels)
supabase/
  schema.sql      # DB schema, RLS policies, 27 pre-seeded situations
```

### Data Flow

1. Auth via Supabase (email/password) → user row with `current_level` (1–9)
2. Home shows 3 situations for the user's current level from the `situations` table
3. Chat page (`/chat/:situationId`) streams messages with Claude using the level-matched system prompt from `anthropic.ts`
4. On session end, Claude generates structured feedback stored in the `feedback` table
5. Progress tracked in `progress` table (score = 0.2 × messages, max 1.0)

### API Calls

Claude API is called **directly from the browser** using `anthropic-dangerous-direct-browser-access: true`. The API key is exposed client-side via `VITE_ANTHROPIC_API_KEY`.

### Database Tables

`users` · `situations` (27 seeded) · `chat_sessions` · `feedback` · `progress` — all protected by RLS (users see only their own rows).
