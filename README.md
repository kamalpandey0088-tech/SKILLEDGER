# SKILLLEDGER

**Trust-First Skill Exchange Platform**

SkillLedger enables community members to teach skills they know and learn from others through **time credits** instead of cash payments (`1 completed hour = 1 credit`).

## Core Features
- **Verified vs. Self-Declared Skills**: Members can publish skills as self-declared and submit portfolio/credential evidence for Coordinator-led verification.
- **Session Lifecycle & Partial-Hour Settlement**: Supports booking with credit reservation, teacher confirmation, dual completion confirmation, and proportional partial-hour settlement.
- **Cancellations, No-Shows & Disputes**: Enforces early vs. late (`<24h`) cancellation rules, no-show reporting, and Coordinator-reviewed dispute resolution (`award_teacher`, `refund_learner`, `split_credit`).
- **Idempotent Credit Ledger**: Unique `settlementKey` and `settlementId` guards prevent duplicate credit settlement for the same exchange.

## Technology Stack
- **Frontend**: React.js + Vite + Tailwind CSS
- **Backend**: Node.js + Express.js (MVC + Service Layer)
- **Database**: MongoDB + Mongoose (with automatic local JSON fallback when `MONGO_URI` is unset)
- **Auth**: JWT + bcrypt

## Team Members & Roles
- **Saumy Mishra (Team Leader)** — Backend & integration
- **Adrika Srivastava** — Frontend development
- **Muskan Sarathe** — Core rules & QA

## Getting Started

```bash
npm run install:all
```

Run the backend API (`http://localhost:5001`) and frontend dev server (`http://localhost:5173`):

```bash
npm run dev:server
npm run dev:client
```

Run the end-to-end HTTP test suite:

```bash
node server/test_e2e.js
```
