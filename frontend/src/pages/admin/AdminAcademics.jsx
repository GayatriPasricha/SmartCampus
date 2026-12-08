import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Pencil, Archive, RotateCcw, AlertTriangle, X } from 'lucide-react';
import { adminService } from '../../services/api';
import LoadingState from '../../components/LoadingState';

const TABS = [
  { key: 'offerings', label: 'Course Offerings (Teacher Assignments)' },
  { key: 'classGroups', label: 'Class Groups' },
  { key: 'subjects', label: 'Subjects' },
  { key: 'specializations', label: 'Specializations' },
];

export default function AdminAcademics() {
  const [activeTab, setActiveTab] = useState('offerings');
  const [meta, setMeta] = useState({
    classGroups: [],
    subjects: [],
    specializations: [],
    offerings: [],
    teachers: [],
  });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMeta = async () => {
    setLoading(true);
    try {
      const res = await adminService.getMeta();
      setMeta(
        res.data.data || {
          classGroups: [],
          subjects: [],
          specializations: [],
          offerings: [],
          teachers: [],
        }
      );
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeta();
  }, []);

  const openCreate = () => {
    setEditingItem(null);
    setErrorMsg('');
    if (activeTab === 'specializations') {
      setForm({ code: '', name: '', description: '' });
    } else if (activeTab === 'classGroups') {
      setForm({
        name: '',
        semester: '5',
        specialization: meta.specializations[0]?._id || '',
        academicYear: '2026–27',
      });
    } else if (activeTab === 'subjects') {
      setForm({
        code: '',
        name: '',
        credits: '4',
        semester: '5',
        specialization: meta.specializations[0]?._id || '',
        accentColor: '#6D1B22',
      });
    } else {
      setForm({
        classGroup: meta.classGroups[0]?._id || '',
        subject: meta.subjects[0]?._id || '',
        teacher: meta.teachers.find((t) => t.isActive !== false)?._id || '',
        academicYear: meta.classGroups[0]?.academicYear || '2026–27',
      });
    }
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setErrorMsg('');
    if (activeTab === 'specializations') {
      setForm({
        code: item.code || '',
        name: item.name || '',
        description: item.description || '',
      });
    } else if (activeTab === 'classGroups') {
      setForm({
        name: item.name || '',
        semester: String(item.semester || 5),
        specialization: item.specialization?._id || item.specialization || '',
        academicYear: item.academicYear || '',
      });
    } else if (activeTab === 'subjects') {
      setForm({
        code: item.code || '',
        name: item.name || '',
        credits: String(item.credits || 4),
        semester: String(item.semester || 5),
        specialization: item.specialization?._id || item.specialization || '',
        accentColor: item.accentColor || '#6D1B22',
      });
    } else {
      setForm({
        classGroup: item.classGroup?._id || '',
        subject: item.subject?._id || '',
        teacher: item.teacher?._id || '',
        academicYear: item.academicYear || '',
      });
    }
    setModalOpen(true);
  };

  const handleToggleActive = async (item) => {
    const nextActive = item.isActive === false;
    try {
      if (activeTab === 'specializations') {
        await adminService.updateSpecialization(item._id, { isActive: nextActive });
      } else if (activeTab === 'classGroups') {
        await adminService.updateClassGroup(item._id, { isActive: nextActive });
      } else if (activeTab === 'subjects') {
        await adminService.updateSubject(item._id, { isActive: nextActive });
      } else {
        await adminService.updateOffering(item._id, { isActive: nextActive });
      }
      fetchMeta();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      if (activeTab === 'specializations') {
        if (editingItem) await adminService.updateSpecialization(editingItem._id, form);
        else await adminService.createSpecialization(form);
      } else if (activeTab === 'classGroups') {
        if (editingItem) await adminService.updateClassGroup(editingItem._id, form);
        else await adminService.createClassGroup(form);
      } else if (activeTab === 'subjects') {
        if (editingItem) await adminService.updateSubject(editingItem._id, form);
        else await adminService.createSubject(form);
      } else {
        if (editingItem) await adminService.updateOffering(editingItem._id, form);
        else await adminService.createOffering(form);
      }
      setModalOpen(false);
      fetchMeta();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Academic Structure</h1>
          <p className="text-xs text-muted mt-0.5">
            Manage specializations, class groups, subjects, and teacher course offerings
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
        >
          <Plus className="w-4 h-4" />
          Add {activeTab === 'offerings' ? 'Assignment' : activeTab === 'classGroups' ? 'Class Group' : activeTab === 'subjects' ? 'Subject' : 'Specialization'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-sand pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === t.key
                ? 'bg-forest text-white'
                : 'bg-white border border-sand text-charcoal hover:bg-ivory'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading academic records..." />
      ) : (
        <div className="bg-white border border-sand rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            {activeTab === 'offerings' && (
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Class</th>
                    <th className="px-5 py-3 font-semibold">Subject</th>
                    <th className="px-5 py-3 font-semibold">Assigned Teacher</th>
                    <th className="px-5 py-3 font-semibold">Academic Year</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {meta.offerings.map((o) => (
                    <tr key={o._id} className="hover:bg-ivory/40">
                      <td className="px-5 py-3 text-xs font-semibold text-charcoal">
                        {o.classGroup?.name} (Sem {o.classGroup?.semester})
                      </td>
                      <td className="px-5 py-3 text-xs text-charcoal">
                        <span className="font-semibold text-forest">{o.subject?.code}</span> — {o.subject?.name}
                      </td>
                      <td className="px-5 py-3 text-xs text-charcoal">
                        <div className="flex items-center gap-2">
                          <span>{o.teacher?.name || 'Unassigned'}</span>
                          <span className="text-[11px] text-muted">({o.teacher?.facultyId})</span>
                          {o.reassignmentRequired && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                              <AlertTriangle className="w-3 h-3" /> Reassign
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted">{o.academicYear}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            o.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-sand/60 text-muted'
                          }`}
                        >
                          {o.isActive !== false ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(o)}
                            className="p-1.5 rounded border border-sand text-charcoal hover:bg-ivory"
                            title="Change teacher"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(o)}
                            className="p-1.5 rounded border border-sand text-muted hover:text-charcoal"
                            title={o.isActive !== false ? 'Archive' : 'Restore'}
                          >
                            {o.isActive !== false ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'classGroups' && (
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Class Name</th>
                    <th className="px-5 py-3 font-semibold">Semester</th>
                    <th className="px-5 py-3 font-semibold">Specialization</th>
                    <th className="px-5 py-3 font-semibold">Academic Year</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {meta.classGroups.map((cg) => (
                    <tr key={cg._id} className="hover:bg-ivory/40">
                      <td className="px-5 py-3 text-xs font-bold text-forest">{cg.name}</td>
                      <td className="px-5 py-3 text-xs text-charcoal">Semester {cg.semester}</td>
                      <td className="px-5 py-3 text-xs text-charcoal">
                        {cg.specialization?.code} — {cg.specialization?.name}
                      </td>
                      <td className="px-5 py-3 text-xs text-muted">{cg.academicYear}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            cg.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-sand/60 text-muted'
                          }`}
                        >
                          {cg.isActive !== false ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => openEdit(cg)} className="p-1.5 rounded border border-sand">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleToggleActive(cg)} className="p-1.5 rounded border border-sand">
                            {cg.isActive !== false ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'subjects' && (
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Code</th>
                    <th className="px-5 py-3 font-semibold">Subject Name</th>
                    <th className="px-5 py-3 font-semibold">Credits</th>
                    <th className="px-5 py-3 font-semibold">Semester</th>
                    <th className="px-5 py-3 font-semibold">Specialization</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {meta.subjects.map((sub) => (
                    <tr key={sub._id} className="hover:bg-ivory/40">
                      <td className="px-5 py-3 text-xs font-bold text-forest">{sub.code}</td>
                      <td className="px-5 py-3 text-xs font-medium text-charcoal">{sub.name}</td>
                      <td className="px-5 py-3 text-xs text-charcoal">{sub.credits}</td>
                      <td className="px-5 py-3 text-xs text-charcoal">Sem {sub.semester}</td>
                      <td className="px-5 py-3 text-xs text-muted">{sub.specialization?.code || '—'}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            sub.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-sand/60 text-muted'
                          }`}
                        >
                          {sub.isActive !== false ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => openEdit(sub)} className="p-1.5 rounded border border-sand">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleToggleActive(sub)} className="p-1.5 rounded border border-sand">
                            {sub.isActive !== false ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'specializations' && (
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Code</th>
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-5 py-3 font-semibold">Description</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {meta.specializations.map((sp) => (
                    <tr key={sp._id} className="hover:bg-ivory/40">
                      <td className="px-5 py-3 text-xs font-bold text-forest">{sp.code}</td>
                      <td className="px-5 py-3 text-xs font-medium text-charcoal">{sp.name}</td>
                      <td className="px-5 py-3 text-xs text-muted">{sp.description || '—'}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            sp.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-sand/60 text-muted'
                          }`}
                        >
                          {sp.isActive !== false ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => openEdit(sp)} className="p-1.5 rounded border border-sand">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleToggleActive(sp)} className="p-1.5 rounded border border-sand">
                            {sp.isActive !== false ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-charcoal flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-forest" />
                {editingItem ? 'Edit Record' : 'Create Record'}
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

              {activeTab === 'specializations' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Code</label>
                    <input
                      type="text"
                      required
                      value={form.code || ''}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      placeholder="e.g., AFS"
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Name</label>
                    <input
                      type="text"
                      required
                      value={form.name || ''}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Description</label>
                    <input
                      type="text"
                      value={form.description || ''}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                    />
                  </div>
                </>
              )}

              {activeTab === 'classGroups' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Class Name</label>
                    <input
                      type="text"
                      required
                      value={form.name || ''}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g., G3"
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal mb-1">Semester</label>
                      <input
                        type="number"
                        min="1"
                        max="8"
                        required
                        value={form.semester || '5'}
                        onChange={(e) => setForm({ ...form, semester: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal mb-1">Academic Year</label>
                      <input
                        type="text"
                        required
                        value={form.academicYear || ''}
                        onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Specialization</label>
                    <select
                      required
                      value={form.specialization || ''}
                      onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                    >
                      {meta.specializations.map((sp) => (
                        <option key={sp._id} value={sp._id}>
                          {sp.code} — {sp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {activeTab === 'subjects' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal mb-1">Subject Code</label>
                      <input
                        type="text"
                        required
                        value={form.code || ''}
                        onChange={(e) => setForm({ ...form, code: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal mb-1">Credits</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={form.credits || '4'}
                        onChange={(e) => setForm({ ...form, credits: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Subject Name</label>
                    <input
                      type="text"
                      required
                      value={form.name || ''}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal mb-1">Semester</label>
                      <input
                        type="number"
                        min="1"
                        max="8"
                        required
                        value={form.semester || '5'}
                        onChange={(e) => setForm({ ...form, semester: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal mb-1">Specialization</label>
                      <select
                        required
                        value={form.specialization || ''}
                        onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                      >
                        {meta.specializations.map((sp) => (
                          <option key={sp._id} value={sp._id}>
                            {sp.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'offerings' && (
                <>
                  {!editingItem && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-charcoal mb-1">Class Group</label>
                        <select
                          required
                          value={form.classGroup || ''}
                          onChange={(e) => setForm({ ...form, classGroup: e.target.value })}
                          className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                        >
                          {meta.classGroups.map((cg) => (
                            <option key={cg._id} value={cg._id}>
                              {cg.name} (Sem {cg.semester})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-charcoal mb-1">Subject</label>
                        <select
                          required
                          value={form.subject || ''}
                          onChange={(e) => setForm({ ...form, subject: e.target.value })}
                          className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                        >
                          {meta.subjects.map((sub) => (
                            <option key={sub._id} value={sub._id}>
                              {sub.code} — {sub.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Assigned Teacher</label>
                    <select
                      required
                      value={form.teacher || ''}
                      onChange={(e) => setForm({ ...form, teacher: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                    >
                      <option value="">Select Teacher</option>
                      {meta.teachers
                        .filter((t) => t.isActive !== false)
                        .map((t) => (
                          <option key={t._id} value={t._id}>
                            {t.name} ({t.facultyId})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Academic Year</label>
                    <input
                      type="text"
                      required
                      value={form.academicYear || ''}
                      onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                    />
                  </div>
                </>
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
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
