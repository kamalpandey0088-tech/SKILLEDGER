import { ShieldCheck, Clock, FileText, XCircle } from 'lucide-react';

const CONFIG = {
  verified: {
    label: 'Coordinator Verified',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: ShieldCheck,
  },
  pending_verification: {
    label: 'Verification Pending',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    Icon: Clock,
  },
  self_declared: {
    label: 'Self-Declared',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: FileText,
  },
  rejected: {
    label: 'Evidence Rejected',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: XCircle,
  },
};

export default function SkillBadge({ status }) {
  const cfg = CONFIG[status] || CONFIG.self_declared;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
}
