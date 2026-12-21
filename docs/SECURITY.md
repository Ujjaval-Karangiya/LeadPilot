# Security & Compliance Guide

- **No LinkedIn Automation or Scraping:** LeadPilot AI has zero LinkedIn host permissions, content scripts, DOM readers, or automated outreach senders.
- **Row Level Security (RLS):** Every team-scoped table in PostgreSQL enforces `is_team_member(team_id)` so users can never access another team's leads by modifying an ID.
- **Server-Side AI Keys:** `OPENAI_API_KEY` and `GEMINI_API_KEY` are stored strictly in Supabase Edge Function secrets, never in `VITE_*` frontend variables.
- **Duplicate & Audit Protection:** Lead deduplication checks normalized URL, email, and phone; message sending checks normalized message hashes; all CSV exports are logged in `export_logs`.
- **Sample Data Policy:** Use only fictional sample records during development until your organization approves the cloud storage provider.
