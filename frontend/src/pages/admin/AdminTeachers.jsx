import React, { useEffect, useState } from 'react';
import { Users, Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

const EMPTY_FORM = {
  name: '',
  email: '',
  facultyId: '',
  department: 'Department of Computer Science',
  password: '',
  isActive: true,
};

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus) params.status = filterStatus;
      if (search.trim()) params.search = search.trim();
      const res = await adminService.getTeachers(params);
      setTeachers(res.data.data || []);
    } catch {
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, [filterStatus]);

  const openCreate = () => {
    setEditingTeacher(null);
    setForm(EMPTY_FORM);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditingTeacher(t);
    setForm({
      name: t.name || '',
      email: t.email || '',
      facultyId: t.facultyId || '',
      department: t.department || 'Department of Computer Science',
      password: '',
      isActive: t.isActive !== false,
    });
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      if (editingTeacher) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await adminService.updateTeacher(editingTeacher._id, payload);
      } else {
        await adminService.createTeacher(form);
      }
      setModalOpen(false);
      fetchTeachers();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save teacher.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Delete teacher ${t.name} (${t.facultyId})?`)) return;
    try {
      await adminService.deleteTeacher(t._id);
      setTeachers((prev) => prev.filter((item) => item._id !== t._id));
    } catch {
      // ignore
    }
  };

  const filtered = teachers.filter((t) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.facultyId?.toLowerCase().includes(q) ||
      t.email?.toLowerCase().includes(q) ||
      t.department?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Teachers</h1>
          <p className="text-xs text-muted mt-0.5">
            View faculty profiles, assigned subjects, and update teacher records
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
        >
          <Plus className="w-4 h-4" />
          Add Teacher
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-sand rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, faculty ID, email, or department..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading teachers..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teachers found"
          description="Try adjusting your search or add a new teacher."
        />
      ) : (
        <div className="bg-white border border-sand rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                <tr>
                  <th className="px-5 py-3 font-semibold">Faculty ID</th>
                  <th className="px-5 py-3 font-semibold">Teacher</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Assigned Classes</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {filtered.map((t) => (
                  <tr key={t._id} className="hover:bg-ivory/40">
                    <td className="px-5 py-3 font-semibold text-forest text-xs whitespace-nowrap">
                      {t.facultyId || '—'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-xs font-semibold text-charcoal">{t.name}</div>
                      <div className="text-[11px] text-muted">{t.email}</div>
                    </td>
                    <td className="px-5 py-3 text-xs text-charcoal">{t.department || '—'}</td>
                    <td className="px-5 py-3 text-xs text-muted">
                      {t.offerings?.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {t.offerings.map((o) => (
                            <span
                              key={o._id}
                              className="px-2 py-0.5 rounded bg-ivory border border-sand text-[11px] text-charcoal"
                            >
                              {o.subject?.code} ({o.classGroup?.name})
                            </span>
                          ))}
                        </div>
                      ) : (
                        'No classes assigned'
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          t.isActive !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {t.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="p-1.5 rounded border border-sand text-charcoal hover:bg-ivory"
                          title="Edit teacher"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(t)}
                          className="p-1.5 rounded border border-sand text-red-600 hover:bg-red-50"
                          title="Delete teacher"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-charcoal">
                {editingTeacher ? 'Edit Teacher' : 'Add Teacher'}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Faculty ID</label>
                  <input
                    type="text"
                    required
                    value={form.facultyId}
                    onChange={(e) => setForm({ ...form, facultyId: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    {editingTeacher ? 'New Password (optional)' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required={!editingTeacher}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingTeacher ? 'Leave blank to keep' : 'Min 6 chars'}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-charcoal mb-1">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
              </div>

              {editingTeacher && (
                <label className="flex items-center gap-2 text-xs text-charcoal">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active Account
                </label>
              )}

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
                  {saving ? 'Saving...' : 'Save Teacher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
