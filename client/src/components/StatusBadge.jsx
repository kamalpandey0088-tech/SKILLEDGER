const STATUS_STYLES = {
  requested: 'bg-sky-50 text-sky-700 border-sky-200',
  confirmed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  no_show: 'bg-orange-50 text-orange-700 border-orange-200',
  disputed: 'bg-rose-50 text-rose-700 border-rose-200',
  resolved: 'bg-teal-50 text-teal-700 border-teal-200',
};

const LABELS = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-Show',
  disputed: 'Disputed',
  resolved: 'Resolved',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {LABELS[status] || status}
    </span>
  );
}
