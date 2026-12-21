# LeadPilot AI — BDE Productivity Platform

**LeadPilot AI** is a responsive SaaS web application (with PWA support and an optional Manifest V3 Chrome companion) built to help Business Development Executives (BDEs) organize authorized candidate leads, run evidence-based AI qualification, draft grounded outreach messages, and manage Day 0 / Day 1 / Day 7 / Day 29 follow-up sequences alongside LinkedIn Sales Navigator.

> **Compliance & Safety:** LeadPilot AI never scrapes LinkedIn or Sales Navigator, never reads or modifies LinkedIn DOM/pages, and never sends automated connection requests or messages. All LinkedIn actions remain manual.

## Key Features
- **Dashboard:** Live KPIs, date/campaign/user filters, charts, due follow-ups, priority leads, and activity feed.
- **Lead Management & Deduplication:** Full CRUD, star/unstar, bulk status updates, and automatic duplicate detection on normalized LinkedIn URL, email, and phone.
- **Campaigns:** Multiple campaigns with configurable scoring weights and independent qualification requirements.
- **AI Qualification Engine:** Evidence-backed 0–100 scoring across 5 dimensions. Missing fields are marked `Unknown` and never fabricated. Supports manual overrides with audit reasons.
- **AI Message Studio:** 11 outreach message types, tone controls, duplicate send-hash guard, and grounded Knowledge Base retrieval.
- **Unknown Question Learning:** Flags unanswered candidate questions for human BDE review and promotes approved answers into the verified Knowledge Base.
- **Follow-ups & Activity History:** Independent Day 0 / 1 / 7 / 29 sequences with Day 30 expiry, automatic pause on candidate reply, and starred-lead exclusion.
- **CSV Center & Analytics:** Validated CSV import/export with audit logging and real conversion/response metrics.
- **PWA & Optional Chrome Extension:** Installable mobile-friendly web app plus an independent Manifest V3 popup/side-panel companion (`chrome-extension/`).

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template:
   ```bash
   cp .env.example .env
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Run unit & UI tests:
   ```bash
   npm test
   ```
5. Build for production:
   ```bash
   npm run build
   ```

## Documentation
- [Architecture Guide](docs/ARCHITECTURE.md)
- [Deployment & Supabase Setup Guide](docs/DEPLOYMENT.md)
- [Security & Compliance Guide](docs/SECURITY.md)
