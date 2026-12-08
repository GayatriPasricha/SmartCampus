import React, { useEffect, useState } from 'react';
import { Megaphone, Plus, Pin, Pencil, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'Normal',
  targetAudience: 'ALL',
  isPinned: false,
};

const AUDIENCE_LABELS = {
  ALL: 'Students & Teachers',
  STUDENT: 'Students Only',
  TEACHER: 'Teachers Only',
};

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await adminService.getAnnouncements();
      setAnnouncements(res.data.data || []);
    } catch {
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const openCreate = () => {
    setEditingAnn(null);
    setForm(EMPTY_FORM);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (ann) => {
    setEditingAnn(ann);
    setForm({
      title: ann.title || '',
      description: ann.description || '',
      priority: ann.priority || 'Normal',
      targetAudience: ann.targetAudience || 'ALL',
      isPinned: Boolean(ann.isPinned),
    });
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      if (editingAnn) {
        await adminService.updateAnnouncement(editingAnn._id, form);
      } else {
        await adminService.createAnnouncement(form);
      }
      setModalOpen(false);
      fetchAnnouncements();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await adminService.deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Announcements</h1>
          <p className="text-xs text-muted mt-0.5">
            Publish official campus notices for students, teachers, or both
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
        >
          <Plus className="w-4 h-4" />
          New Announcement
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Click New Announcement to publish a notice."
        />
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <div
              key={ann._id}
              className={`bg-white border rounded-lg p-5 ${
                ann.isPinned ? 'border-forest/40 bg-sage-soft/20' : 'border-sand'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {ann.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sage-soft text-forest text-[11px] font-semibold">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                  <h2 className="font-display text-sm font-semibold text-charcoal">{ann.title}</h2>
                  <span className="px-2 py-0.5 rounded bg-ivory border border-sand text-[11px] font-medium text-muted">
                    {AUDIENCE_LABELS[ann.targetAudience] || ann.targetAudience}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <StatusBadge status={ann.priority} />
                  <button
                    type="button"
                    onClick={() => openEdit(ann)}
                    className="p-1.5 rounded border border-sand text-charcoal hover:bg-ivory"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ann._id)}
                    className="p-1.5 rounded border border-sand text-red-600 hover:bg-red-50"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-charcoal/85 mt-2.5 leading-relaxed">{ann.description}</p>

              <div className="mt-4 pt-3 border-t border-sand/70 flex flex-wrap items-center justify-between text-xs text-muted">
                <span>
                  Posted by <strong className="text-charcoal">{ann.author?.name}</strong> (
                  {ann.author?.role})
                </span>
                <span>
                  {new Date(ann.publishedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-charcoal">
                {editingAnn ? 'Edit Announcement' : 'Publish Announcement'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Announcement title"
                  className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Description</label>
                <textarea
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Write the announcement details..."
                  className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    Target Audience
                  </label>
                  <select
                    value={form.targetAudience}
                    onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                  >
                    <option value="ALL">Both (Students & Teachers)</option>
                    <option value="STUDENT">Students Only</option>
                    <option value="TEACHER">Teachers Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Important">Important</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                />
                Pin announcement to top
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-sand text-xs font-semibold text-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
                >
                  {saving ? 'Publishing...' : editingAnn ? 'Save Changes' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
