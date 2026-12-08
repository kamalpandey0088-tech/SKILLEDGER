import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import SkillBadge from '../components/SkillBadge';
import ModalDialog from '../components/ModalDialog';

export default function SessionsPage() {
  const { user, refreshUser } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');

  // Modal state for completion (with partial-hour support)
  const [completeTarget, setCompleteTarget] = useState(null);
  const [actualMinutes, setActualMinutes] = useState('');

  // Modal state for dispute
  const [disputeTarget, setDisputeTarget] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/sessions/mine');
      setSessions(data.sessions || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const runAction = async (path, body = {}) => {
    setActionError('');
    try {
      await apiRequest(path, { method: 'POST', body });
      await Promise.all([fetchSessions(), refreshUser()]);
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleConfirmComplete = async (e) => {
    e.preventDefault();
    if (!completeTarget) return;
    await runAction(`/sessions/${completeTarget._id}/complete`, {
      actualMinutes: actualMinutes ? Number(actualMinutes) : undefined,
    });
    setCompleteTarget(null);
    setActualMinutes('');
  };

  const handleOpenDispute = async (e) => {
    e.preventDefault();
    if (!disputeTarget) return;
    await runAction(`/sessions/${disputeTarget._id}/dispute`, { reason: disputeReason });
    setDisputeTarget(null);
    setDisputeReason('');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Learning &amp; Teaching Sessions</h1>
        <p className="mt-1 text-sm text-slate-600">
          Sessions settle credits only when both participants confirm completion. Partial hours are
          settled proportionally (1 completed hour = 1 credit).
        </p>
      </div>

      {actionError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No sessions yet. Browse skills to book your first session!
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => {
            const isTeacher = String(s.teacherId) === String(user?._id);
            const myConfirmed = isTeacher ? s.teacherConfirmed : s.learnerConfirmed;
            const otherConfirmed = isTeacher ? s.learnerConfirmed : s.teacherConfirmed;

            return (
              <div
                key={s._id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                        {isTeacher ? 'Teaching' : 'Learning'}
                      </span>
                      <StatusBadge status={s.status} />
                      <SkillBadge status={s.skillVerificationStatus} />
                    </div>
                    <h2 className="mt-2 text-base font-bold text-slate-900">{s.skillTitle}</h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {isTeacher ? `Learner: ${s.learnerName}` : `Skill Sharer: ${s.teacherName}`} ·{' '}
                      Scheduled:{' '}
                      {new Date(s.scheduledAt).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>

                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-slate-900">
                      {s.creditsQuoted.toFixed(2)} cr quoted
                    </div>
                    <div className="text-xs text-slate-500">{s.durationHours} hr(s)</div>
                    {s.settlementId && (
                      <div className="mt-1 font-mono text-[11px] text-emerald-700">
                        Settled: {s.creditsSettled.toFixed(2)} cr ({s.settlementId})
                      </div>
                    )}
                  </div>
                </div>

                {s.notes && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    Notes: {s.notes}
                  </p>
                )}

                {s.status === 'confirmed' && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      Completion confirmations: You ({myConfirmed ? 'Confirmed' : 'Pending'}) ·
                      Partner ({otherConfirmed ? 'Confirmed' : 'Pending'})
                    </span>
                  </div>
                )}

                {s.dispute && (
                  <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <span className="font-semibold">Dispute ({s.dispute.status}): </span>
                    {s.dispute.reason}
                    {s.dispute.resolutionOutcome && (
                      <div className="mt-1 font-semibold text-teal-800">
                        Outcome: {s.dispute.resolutionOutcome.replace('_', ' ')} —{' '}
                        {s.dispute.resolutionNotes}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {s.status === 'requested' && isTeacher && (
                    <button
                      type="button"
                      onClick={() => runAction(`/sessions/${s._id}/confirm`)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Booking
                    </button>
                  )}

                  {s.status === 'confirmed' && !myConfirmed && (
                    <button
                      type="button"
                      onClick={() => {
                        setActualMinutes(String(s.actualMinutes || s.durationHours * 60));
                        setCompleteTarget(s);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Completion
                    </button>
                  )}

                  {['requested', 'confirmed'].includes(s.status) && (
                    <button
                      type="button"
                      onClick={() => runAction(`/sessions/${s._id}/cancel`, { reason: 'Schedule conflict' })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Session
                    </button>
                  )}

                  {s.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() =>
                        runAction(`/sessions/${s._id}/no-show`, { reason: 'Partner did not attend' })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-800 hover:bg-orange-100"
                    >
                      Report No-Show
                    </button>
                  )}

                  {['confirmed', 'cancelled', 'no_show'].includes(s.status) && !s.dispute && (
                    <button
                      type="button"
                      onClick={() => {
                        setDisputeReason('');
                        setDisputeTarget(s);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Open Dispute
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Completion Modal */}
      <ModalDialog
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title="Confirm Session Completion"
      >
        <form onSubmit={handleConfirmComplete} className="space-y-4">
          <p className="text-xs text-slate-600">
            Credits are settled proportionally (1 completed hour = 1 credit) once both participants
            confirm. Adjust actual minutes if the session ended early.
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Actual Completed Minutes (Max {completeTarget ? completeTarget.durationHours * 60 : 60}{' '}
              min)
            </label>
            <input
              type="number"
              min={15}
              max={completeTarget ? completeTarget.durationHours * 60 : 240}
              step={15}
              required
              autoFocus
              value={actualMinutes}
              onChange={(e) => setActualMinutes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-slate-900 focus:outline-none"
            />
            {actualMinutes && (
              <p className="mt-1 text-xs font-medium text-emerald-700 tabular-nums">
                Estimated settlement: {(Number(actualMinutes) / 60).toFixed(2)} credits
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCompleteTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Confirm Completion
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Open Dispute Modal */}
      <ModalDialog
        open={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title="Open Session Dispute"
      >
        <form onSubmit={handleOpenDispute} className="space-y-4">
          <p className="text-xs text-slate-600">
            A platform Coordinator will review this session and record the final credit outcome.
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Dispute Reason
            </label>
            <textarea
              rows={3}
              required
              autoFocus
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Explain what happened (e.g., partial attendance, cancellation disagreement)..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDisputeTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800"
            >
              Submit Dispute
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
