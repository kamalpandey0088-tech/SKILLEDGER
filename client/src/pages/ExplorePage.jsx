import { useEffect, useState } from 'react';
import { Search, Calendar, Clock } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SkillBadge from '../components/SkillBadge';
import ModalDialog from '../components/ModalDialog';

export default function ExplorePage({ onRequireAuth, onBooked }) {
  const { user, refreshUser } = useAuth();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [durationHours, setDurationHours] = useState('1');
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date(Date.now() + 48 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [notes, setNotes] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  const fetchSkills = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'all') params.set('verificationStatus', statusFilter);
      const data = await apiRequest(`/skills?${params.toString()}`);
      setSkills(data.skills || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSkills();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSkills();
  };

  const openBookModal = (skill) => {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setBookingError('');
    setNotes('');
    setDurationHours('1');
    setSelectedSkill(skill);
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSkill) return;
    setBookingError('');
    setBookingSubmitting(true);
    try {
      await apiRequest('/sessions', {
        method: 'POST',
        body: {
          skillId: selectedSkill._id,
          durationHours: Number(durationHours),
          scheduledAt,
          notes,
        },
      });
      await refreshUser();
      setSelectedSkill(null);
      onBooked?.();
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Explore Community Skills</h1>
          <p className="mt-1 text-sm text-slate-600">
            Verified skills carry coordinator-reviewed evidence. 1 completed hour = 1 credit.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search skills..."
              className="rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by verification status"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All Skills</option>
            <option value="verified">Coordinator Verified</option>
            <option value="self_declared">Self-Declared</option>
            <option value="pending_verification">Verification Pending</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Filter
          </button>
        </form>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : skills.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No skills matched your current filters.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => {
            const isOwn = user && String(skill.ownerId) === String(user._id);
            return (
              <article
                key={skill._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {skill.category} · {skill.level}
                    </span>
                    <SkillBadge status={skill.verificationStatus} />
                  </div>
                  <h2 className="mt-3 text-base font-bold text-slate-900">{skill.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {skill.description}
                  </p>
                  {skill.verificationStatus === 'verified' && skill.coordinatorNote && (
                    <p className="mt-2.5 rounded-lg bg-emerald-50/70 px-2.5 py-1.5 text-xs text-emerald-800">
                      {skill.coordinatorNote}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <div className="text-xs">
                    <span className="block font-semibold text-slate-800">{skill.ownerName}</span>
                    <span className="text-slate-500">1.0 credit / hr</span>
                  </div>
                  {isOwn ? (
                    <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                      Your Skill
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openBookModal(skill)}
                      className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Book Session
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={Boolean(selectedSkill)}
        onClose={() => setSelectedSkill(null)}
        title={selectedSkill ? `Book: ${selectedSkill.title}` : 'Book Session'}
      >
        {selectedSkill && (
          <form onSubmit={handleBookSubmit} className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">
                Skill Sharer: {selectedSkill.ownerName}
              </div>
              <div className="mt-1">
                Credits are reserved upon booking and settled only after dual completion confirmation.
              </div>
            </div>

            {bookingError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {bookingError}
              </div>
            )}

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5" /> Duration (0.5 hr = 0.5 credit)
              </label>
              <select
                autoFocus
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="0.5">0.5 hours (0.50 credits)</option>
                <option value="1">1.0 hour (1.00 credit)</option>
                <option value="1.5">1.5 hours (1.50 credits)</option>
                <option value="2">2.0 hours (2.00 credits)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5" /> Proposed Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Learning Goals / Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Topics you want to cover..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bookingSubmitting}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {bookingSubmitting ? 'Reserving...' : `Reserve ${Number(durationHours).toFixed(2)} Credits`}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
