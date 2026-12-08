import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import CreditLedgerTable from '../components/CreditLedgerTable';

export default function LedgerPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/ledger/mine')
      .then((data) => setEntries(data.entries || []))
      .finally(() => setLoading(false));
  }, []);

  const total = user?.creditBalance || 0;
  const reserved = user?.reservedCredits || 0;
  const available = Math.max(0, total - reserved);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Transparent Credit Ledger</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every earned, spent, cancelled, no-show, and dispute adjustment is recorded with an
          idempotent settlement key.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Balance
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {total.toFixed(2)} cr
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Reserved in Sessions
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
            {reserved.toFixed(2)} cr
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Available to Book
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-900 tabular-nums">
            {available.toFixed(2)} cr
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <CreditLedgerTable entries={entries} />
      )}
    </div>
  );
}
