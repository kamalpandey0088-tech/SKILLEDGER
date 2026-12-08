import {
  ShieldCheck,
  Clock,
  Scale,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Lock,
  Layers,
} from 'lucide-react';

const TEAM = [
  {
    name: 'Saumy Mishra',
    badge: 'Team Leader',
    role: 'Backend & Integration',
    details:
      'Build Express APIs; design MongoDB models; implement JWT/bcrypt authentication; coordinate integration.',
  },
  {
    name: 'Adrika Srivastava',
    badge: 'Frontend',
    role: 'Frontend Development',
    details:
      'Build responsive React screens for profiles, skills and sessions; connect screens to backend APIs.',
  },
  {
    name: 'Muskan Sarathe',
    badge: 'Rules & QA',
    role: 'Core Rules & QA',
    details:
      'Implement credit and verification rules; define session exceptions; test workflows and document results.',
  },
];

const STACK = [
  { tech: 'React.js + Vite + Tailwind CSS', purpose: 'Responsive frontend interface.' },
  { tech: 'Node.js + Express.js', purpose: 'Backend APIs, accounts, booking rules and credit transactions.' },
  { tech: 'MongoDB + Mongoose', purpose: 'Store and validate profiles, skills, sessions and credit records.' },
  { tech: 'JWT + bcrypt', purpose: 'Authenticated API access and secure password hashing.' },
  { tech: 'MVC + Service Layer', purpose: 'Separate routes, controllers, business logic and models.' },
];

export default function LandingPage({ onNavigate }) {
  return (
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Trust-First Skill Exchange Platform
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Exchange knowledge through{' '}
              <span className="text-emerald-700">verified time credits</span>, not cash.
            </h1>
            <p className="text-lg leading-relaxed text-slate-600">
              SkillLedger lets community members teach skills they know and learn from others
              fairly. Coordinators verify skills with evidence, sessions are tracked through
              dual confirmation, and an immutable ledger prevents duplicate settlements.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                Launch Platform / Demo Login
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Browse Available Skills
              </button>
            </div>
          </div>

          {/* Key Metric Strip */}
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Clock className="h-4 w-4 text-emerald-600" />1 Completed Hour = 1 Credit
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                Supports partial-hour settlements (0.5 hr increments) with dual completion confirmation.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Verified vs. Self-Declared
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                Coordinators review submitted portfolio or credential evidence before granting verification.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Lock className="h-4 w-4 text-emerald-600" />
                Idempotent Credit Ledger
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                Unique settlement keys enforce atomic credit rules and prevent duplicate settlements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Solution Overview */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900">
              <BookOpen className="h-5 w-5 text-slate-700" />
              For Skill Sharers & Learners
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Offer skills you know and arrange structured learning sessions without cash.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Track session status from booking request through dual-confirmed completion.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Start with 3.0 starter time credits and earn more by teaching others.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900">
              <Scale className="h-5 w-5 text-emerald-700" />
              Trust & Accountability Rules
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Separate self-declared skills from coordinator-verified skills with evidence.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Clear credit rules for early vs. late cancellations (&lt;24h) and no-shows.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Coordinator-reviewed dispute resolution with transparent ledger adjustments.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Team Members & Roles */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Team Members & Roles</h2>
          <p className="text-sm text-slate-600">
            Built by the SkillLedger project team with clear separation of responsibilities.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {TEAM.map((m) => (
            <div key={m.name} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900">{m.name}</h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {m.badge}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-emerald-700">{m.role}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{m.details}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Fixed Technology Stack */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-5 w-5 text-slate-700" />
            <h2 className="text-lg font-bold text-slate-900">Approved Technology Stack</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STACK.map((item) => (
              <div key={item.tech} className="rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                <div className="text-sm font-semibold text-slate-900">{item.tech}</div>
                <div className="mt-1 text-xs text-slate-600">{item.purpose}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
