# Deployment & Setup Guide

## 1. GitHub Repository
Push your code to a private GitHub repository on the `main` branch. Never commit `.env` or API keys.

## 2. Supabase Setup
1. Create a project at [supabase.com](https://supabase.com).
2. Run the SQL migration `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.
3. Enable Email/Password authentication in **Authentication -> Providers**.
4. Deploy the AI Edge Function:
   ```bash
   supabase functions deploy ai-assist
   supabase secrets set AI_PROVIDER=gemini GEMINI_API_KEY=your-key-here
   ```

## 3. Vercel Deployment
1. Import your GitHub repository in [vercel.com](https://vercel.com).
2. Framework preset: **Vite** (`npm run build`, output directory: `dist`).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy from `main`. Open the live URL on your work laptop browser or mobile device.

## 4. Optional Chrome Extension Installation (Authorized Browsers Only)
1. Open `chrome://extensions` in Chrome on your personal or authorized browser.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `chrome-extension/` folder.
4. Enter your deployed Vercel URL in the extension popup to launch LeadPilot AI.
