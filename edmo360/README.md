# EDMO 360 — AI Campaign Planner (Connected University)

An end-to-end, agentic admissions marketing MVP built for **Connected University**. Marketing teams can draft event briefs, review 6-channel AI campaign recommendations with live CPR & budget modeling, generate compliant marketing assets, enforce server-side compliance guardrails, approve drafts, simulate launches, and inspect an immutable MongoDB audit trail.

---

## Features

- **5-Step Campaign Planning Workflow** with a persistent progress indicator:
  1. **Event Brief** — Zod-validated form for event type, academic program, title, date/time/timezone, target audience, registration goal, and paid advertising cap.
  2. **Campaign Recommendations** — Generates 6 channels (Meta Ads, LinkedIn Ads, Google Search Ads, Retargeting, Organic Social Media, Email Marketing). Enforces `Estimated registrations = Budget / Channel CPR`, keeps Organic & Email at `$0` paid spend, and blocks overspending past the paid budget cap.
  3. **Generate Marketing Drafts** — Produces tailored ad copy for every selected channel, 1 landing page (hero, details, benefits, CTA), and 1 registration form (name, email, phone, academic interest, mandatory email consent checkbox). Supports inline edit, regenerate, approve, and approval status tracking.
  4. **Validation & Compliance** — Server-side engine blocking approval if:
     - Google Search headline exceeds 30 characters
     - Google Search description exceeds 90 characters
     - Copy promises guaranteed admission
     - Copy promises guaranteed jobs, scholarships, or unsupported outcomes
     - Registration form omits explicit mandatory email consent
  5. **Simulated Launch** — Re-verifies role, plan approval, asset approvals, and compliance rules server-side before displaying a confirmation modal, transitioning status to `LIVE`, recording launch timestamp & channels, and logging the event.
- **Common `TextGenerator` Interface**:
  - `TemplateGenerator` (mandatory, offline-ready, zero API keys required)
  - `GroqGenerator` (optional LLM provider powered by `GROQ_API_KEY` env var with automatic safe fallback)
- **JWT Authentication & Strict RBAC**:
  - `marketing`: Full dashboard, planner, creation, editing, approval, launch, and audit log access.
  - `admissions_advisor`: Read-only dashboard & campaign visibility; blocked from planner, edits, approvals, launch, and audit logs (enforced with **HTTP 403** on backend APIs and restricted UI states on frontend).
- **MongoDB Audit Logging**: Persists user ID, role, action, campaign ID, asset ID, details, and timestamp across campaign creation, plan approval, asset edits, regenerations, validations, blocked approvals, approvals, and launches.
- **Polished SaaS UI**: Dark navy sidebar, light workspace, semantic badges, responsive mobile drawer, skeletons, empty states, and toast notifications.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) + TypeScript |
| Styling & UI | Tailwind CSS v4, shadcn/ui-style primitives, Lucide Icons |
| Database | MongoDB + Mongoose |
| Auth | JWT (`jose`, HS256 HTTP-only cookie) + `bcryptjs` |
| Validation | Zod + custom server-side compliance engine |
| AI Generation | `TextGenerator` interface (`TemplateGenerator` + optional `GroqGenerator`) |
| Testing | Vitest |

---

## Architecture Diagram

```mermaid
flowchart LR
    U["Browser (Marketing / Advisor)"] --> MW["Next.js Middleware (JWT Check)"]
    MW --> UI["App Router Pages & 5-Step Planner"]
    UI --> API["Next.js API Route Handlers"]
    API --> RBAC["requireAuth + Role Guard (401/403)"]
    RBAC --> ZOD["Zod Validation & Launch Rules"]
    ZOD --> COMP["Server-Side Compliance Engine"]
    ZOD --> AI["TextGenerator Factory"]
    AI --> TPL["TemplateGenerator (Offline)"]
    AI --> GROQ["GroqGenerator (Optional Env Key)"]
    ZOD --> DB["MongoDB / Mongoose Models"]
    DB --> AUDIT["AuditLog Collection"]
```

---

## Database Schema

- **User**: `name`, `email` (unique), `passwordHash`, `role` (`marketing` | `admissions_advisor`), `createdAt`
- **Campaign**: `eventBrief`, `recommendations[]`, `selectedChannels[]`, `totalBudget`, `estimatedRegistrations`, `status`, `planApprovedAt`, `planApprovedBy`, `launchedAt`, `launchedBy`, `launchedChannels[]`, `createdBy`, `createdAt`, `updatedAt`
- **Asset**: `campaignId`, `type` (`channel_ad` | `landing_page` | `registration_form`), `channel`, `label`, `content`, `generatorProvider`, `approvalStatus` (`PENDING` | `APPROVED` | `NEEDS_REVISION`), `validationErrors[]`, `validationChecks[]`, `approvedAt`, `approvedBy`, `updatedAt`
- **AuditLog**: `userId`, `userName`, `userRole`, `action`, `campaignId`, `assetId`, `details`, `timestamp`

---

## Setup Instructions (5 Commands or Fewer)

```bash
git clone <your-repo-url> edmo360 && cd edmo360
npm install
cp .env.example .env.local   # Add MONGODB_URI and JWT_SECRET
npm run seed                 # Optional: auto-seeds on first login if DB is empty
npm run dev
```

Open `http://localhost:3000`.

---

## Environment Variables

Create `.env.local` (never commit `.env` or secrets). See [`.env.example`](.env.example):

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/edmo360?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-chars
GROQ_API_KEY=
AI_PROVIDER=template
```

- `AI_PROVIDER=template` works completely offline with zero LLM API key.
- Set `AI_PROVIDER=groq` and supply `GROQ_API_KEY` to enable live Groq copy generation (falls back safely to `TemplateGenerator` if unavailable).

---

## Demo Credentials (Fictional `example.edu` Accounts)

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| **Marketing** (Full Access) | Maya Lin | `marketing@example.edu` | `Marketing123!` |
| **Admissions Advisor** (Read-Only) | Devon Brooks | `advisor@example.edu` | `Advisor123!` |

> Demo users and 2 realistic Connected University sample campaigns (one `LIVE`, one `IN_REVIEW`) are seeded via `npm run seed` and automatically initialized on first login if the database is empty.

---

## Running Tests

```bash
npm test
```

Vitest suite (`tests/`) covers **15 automated assertions** across:
1. Google Search headline 30-char limit (blocked & exact boundary)
2. Google Search description 90-char limit
3. Guaranteed admission promise detection
4. Guaranteed job / scholarship / outcome promise detection
5. Missing & valid explicit email consent on registration form
6. Approval/launch blocked for invalid compliance assets
7. Launch blocked when assets are pending approval
8. Admissions Advisor denied access (HTTP 403) & unauthenticated (HTTP 401)
9. Successful launch with approved, compliant assets and Marketing role
10. Budget math, CPR registration calculations, paid cap overflow, and non-paid Organic/Email channels
11. `TemplateGenerator` compliance across Google Search & registration form

---

## Deployment (Vercel + MongoDB Atlas)

1. **Create a MongoDB Atlas cluster** (M0 free tier works), create a database user, allow Vercel/network access (`0.0.0.0/0` or Atlas IP integration), and copy the connection string.
2. **Push this repository** to GitHub/GitLab/Bitbucket.
3. **Import in Vercel** as a Next.js project.
4. **Add Environment Variables** in Vercel Project Settings:
   - `MONGODB_URI`
   - `JWT_SECRET` (strong random string, ≥ 16 chars)
   - `AI_PROVIDER` (`template` or `groq`)
   - `GROQ_API_KEY` (optional)
5. **Deploy**. On the first demo login, Connected University demo accounts and sample campaigns seed automatically, or run `npm run seed` locally pointed at Atlas.

---

## Security & Validation Decisions

- **Never trust the client**: User-submitted approval statuses are ignored on `PATCH /api/assets/[id]`; the server always resets approval status and re-runs `validateAssetCompliance`.
- **Double verification at launch**: `POST /api/campaigns/[id]/launch` re-evaluates user role, plan approval, required assets presence, approval statuses, and live compliance checks across every asset inside MongoDB.
- **HTTP-only HS256 JWT cookies**: Signed with `jose` (Edge-middleware safe) and verified on both page middleware and every API route handler.
- **RBAC everywhere**: `requireAuth(request, ["marketing"])` returns HTTP 401 for missing/invalid tokens and HTTP 403 for Admissions Advisor attempts on write/planner/audit endpoints.
- **Zero secret leaks**: API keys exist strictly in server environment variables and are never serialized to clients.

---

## AI Coding Tools Used

- Built with assistance from Google Antigravity (Gemini) for scaffolding, TypeScript domain modeling, UI implementation, and Vitest test authoring. All architecture, security checks, compliance rules, and build verifications were reviewed and tested end-to-end.

---

## Future Improvements

- Real-time webhook integrations for HubSpot/Salesforce CRM and ad platforms (behind feature flags).
- Version history and side-by-side diff view for regenerated marketing drafts.
- Role-based multi-approver workflows (Legal + Compliance + Marketing sign-off).
- Campaign performance tracking dashboard with actual vs. projected CPR & registration charts.
- Configurable per-university compliance rulebooks stored in MongoDB.
