import { useEffect, useState } from 'react';
import { Plus, ShieldCheck, ExternalLink } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SkillBadge from '../components/SkillBadge';
import ModalDialog from '../components/ModalDialog';

export default function ProfileSkillsPage() {
  const { user, refreshUser } = useAuth();
  const [mySkills, setMySkills] = useState([]);
  const [loading, setLoading] = useState(true);

  const [bio, setBio] = useState(user?.bio || '');
  const [profileMsg, setProfileMsg] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Backend');
  const [level, setLevel] = useState('Intermediate');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const [verifySkill, setVerifySkill] = useState(null);
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [evidenceLink, setEvidenceLink] = useState('');
  const [verifyError, setVerifyError] = useState('');

  const fetchMySkills = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/skills/mine');
      setMySkills(data.skills || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMySkills();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    await apiRequest('/auth/me', { method: 'PATCH', body: { bio } });
    await refreshUser();
    setProfileMsg('Profile updated.');
  };

  const handleCreateSkill = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await apiRequest('/skills', {
        method: 'POST',
        body: { title, category, level, description },
      });
      setTitle('');
      setDescription('');
      setShowAddModal(false);
      fetchMySkills();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    if (!verifySkill) return;
    setVerifyError('');
    try {
      await apiRequest(`/skills/${verifySkill._id}/verify`, {
        method: 'POST',
        body: { summary: evidenceSummary, link: evidenceLink },
      });
      setVerifySkill(null);
      setEvidenceSummary('');
      setEvidenceLink('');
      fetchMySkills();
    } catch (err) {
      setVerifyError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      {/* Profile Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{user?.name}</h1>
            <p className="text-sm text-slate-500">
              {user?.email} · Role: <span className="font-semibold capitalize">{user?.role}</span>
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-right tabular-nums">
            <span className="block text-xs font-medium text-emerald-700">Credit Balance</span>
            <span className="text-lg font-bold text-emerald-900">
              {(user?.creditBalance || 0).toFixed(2)} cr
            </span>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-3">
          <label className="block text-xs font-semibold text-slate-700">Member Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Profile
            </button>
            {profileMsg && <span className="text-xs font-medium text-emerald-700">{profileMsg}</span>}
          </div>
        </form>
      </section>

      {/* My Skills Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Skills I Offer</h2>
            <p className="text-xs text-slate-600">
              New skills start as Self-Declared. Submit evidence for Coordinator Verification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add Skill
          </button>
        </div>

        {loading ? (
          <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ) : mySkills.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            You haven&apos;t added any skills to teach yet.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mySkills.map((skill) => (
              <div
                key={skill._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {skill.category} · {skill.level}
                    </span>
                    <SkillBadge status={skill.verificationStatus} />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{skill.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{skill.description}</p>

                  {skill.evidence?.summary && (
                    <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Submitted Evidence: </span>
                      {skill.evidence.summary}
                      {skill.evidence.link && (
                        <a
                          href={skill.evidence.link}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-2 inline-flex items-center gap-0.5 font-medium text-emerald-700 underline"
                        >
                          Link <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}

                  {skill.coordinatorNote && (
                    <p className="mt-2 text-xs font-medium text-slate-700">
                      Coordinator Note: {skill.coordinatorNote}
                    </p>
                  )}
                </div>

                {['self_declared', 'rejected'].includes(skill.verificationStatus) && (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyError('');
                        setEvidenceSummary(skill.evidence?.summary || '');
                        setEvidenceLink(skill.evidence?.link || '');
                        setVerifySkill(skill);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Submit Verification Evidence
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Skill Modal */}
      <ModalDialog
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Offer a New Skill"
      >
        <form onSubmit={handleCreateSkill} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Skill Title</label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. REST API Design with Express"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="Backend">Backend</option>
                <option value="Frontend">Frontend</option>
                <option value="Database">Database</option>
                <option value="Design">Design</option>
                <option value="QA & Testing">QA &amp; Testing</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will learners gain from this session?"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Publish (Self-Declared)
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Submit Evidence Modal */}
      <ModalDialog
        open={Boolean(verifySkill)}
        onClose={() => setVerifySkill(null)}
        title="Submit Verification Evidence"
      >
        <form onSubmit={handleSubmitVerification} className="space-y-4">
          <p className="text-xs text-slate-600">
            Coordinators review acceptable evidence (portfolio, GitHub repo, certificate, or work
            sample) before marking <strong>{verifySkill?.title}</strong> as Verified.
          </p>
          {verifyError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {verifyError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Evidence Summary
            </label>
            <textarea
              rows={3}
              required
              autoFocus
              value={evidenceSummary}
              onChange={(e) => setEvidenceSummary(e.target.value)}
              placeholder="Describe your credentials, project sample, or teaching experience..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Reference URL (Optional)
            </label>
            <input
              type="url"
              value={evidenceLink}
              onChange={(e) => setEvidenceLink(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVerifySkill(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Submit for Review
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
