import { useEffect, useState } from 'react';
import { ShieldCheck, Scale, ExternalLink, Check, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function CoordinatorPage() {
  const [verifications, setVerifications] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notesById, setNotesById] = useState({});
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [vRes, dRes] = await Promise.all([
        apiRequest('/coordinator/verifications'),
        apiRequest('/coordinator/disputes'),
      ]);
      setVerifications(vRes.skills || []);
      setDisputes(dRes.disputes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReviewSkill = async (skillId, decision) => {
    setError('');
    try {
      await apiRequest(`/coordinator/verifications/${skillId}/review`, {
        method: 'POST',
        body: { decision, note: notesById[skillId] || '' },
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResolveDispute = async (disputeId, outcome) => {
    setError('');
    try {
      await apiRequest(`/coordinator/disputes/${disputeId}/resolve`, {
        method: 'POST',
        body: { outcome, notes: notesById[disputeId] || `Resolved via ${outcome}` },
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Coordinator Console</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review acceptable evidence for skill verification and record transparent dispute outcomes.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <>
          {/* Skill Verification Queue */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Pending Skill Verifications ({verifications.length})
              </h2>
            </div>

            {verifications.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                No pending skill verification requests.
              </div>
            ) : (
              <div className="space-y-3">
                {verifications.map((skill) => (
                  <div
                    key={skill._id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{skill.title}</h3>
                        <p className="text-xs text-slate-500">
                          Submitted by {skill.ownerName} · {skill.category} ({skill.level})
                        </p>
                      </div>
                      {skill.evidence?.link && (
                        <a
                          href={skill.evidence.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-slate-50"
                        >
                          Inspect Evidence <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                      <span className="font-semibold">Evidence Summary: </span>
                      {skill.evidence?.summary}
                    </div>

                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={notesById[skill._id] || ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [skill._id]: e.target.value }))
                        }
                        placeholder="Coordinator review note..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviewSkill(skill._id, 'verified')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve (Verify)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewSkill(skill._id, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Dispute Resolution Queue */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-slate-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Session Disputes ({disputes.length})
              </h2>
            </div>

            {disputes.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                No disputes filed.
              </div>
            ) : (
              <div className="space-y-3">
                {disputes.map((d) => (
                  <div
                    key={d._id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={d.status === 'open' ? 'disputed' : 'resolved'} />
                          <h3 className="text-base font-bold text-slate-900">{d.skillTitle}</h3>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          Teacher: {d.teacherName} · Learner: {d.learnerName} · Opened by:{' '}
                          {d.openedByName}
                        </p>
                      </div>
                      {d.session && (
                        <span className="text-xs font-semibold text-slate-700 tabular-nums">
                          {d.session.creditsQuoted.toFixed(2)} cr quoted
                        </span>
                      )}
                    </div>

                    <p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">
                      <span className="font-semibold">Reason: </span>
                      {d.reason}
                    </p>

                    {d.status === 'open' ? (
                      <div className="mt-4 space-y-3">
                        <input
                          type="text"
                          value={notesById[d._id] || ''}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [d._id]: e.target.value }))
                          }
                          placeholder="Resolution notes for audit trail..."
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleResolveDispute(d._id, 'award_teacher')}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Award Teacher
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveDispute(d._id, 'split_credit')}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Split 50/50
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveDispute(d._id, 'refund_learner')}
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            Refund Learner
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 text-xs font-medium text-teal-800">
                        Resolved ({d.resolutionOutcome?.replace('_', ' ')}) by {d.resolvedByName}:{' '}
                        {d.resolutionNotes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
