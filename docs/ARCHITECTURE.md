# LeadPilot AI — Architecture Guide

## System Overview
1. **Frontend (React + TypeScript + Vite + Tailwind CSS)**
   - Responsive SaaS workspace with a dark navy sidebar (`#0F172A`) and clean light content surface.
   - Works standalone in **Demo Mode** using `localStorage` with fictional sample data, or connected to **Supabase** when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured.
2. **Backend & Database (Supabase PostgreSQL + RLS)**
   - Defined in `supabase/migrations/001_initial_schema.sql` with 21 normalized tables, UUID primary keys, unique constraints, and team-scoped Row Level Security (`is_team_member`).
3. **Server-Side AI (`supabase/functions/ai-assist/index.ts`)**
   - Interchangeable OpenAI or Gemini provider configured via Supabase Edge Function secrets (`AI_PROVIDER`, `GEMINI_API_KEY`, `OPENAI_API_KEY`).
   - AI keys are never exposed in frontend code.
4. **PWA (`public/manifest.webmanifest`, `public/sw.js`)**
   - Caches only the static app shell. Private candidate data is never cached in the service worker.
5. **Optional Chrome Extension (`chrome-extension/`)**
   - Manifest V3 popup and side panel with `storage`, `notifications`, and `sidePanel` permissions only. No LinkedIn host permissions or content scripts.
