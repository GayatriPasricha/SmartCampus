import React, { useEffect, useState } from 'react';
import {
  Plus,
  BookOpen,
  FileText,
  Presentation,
  ExternalLink,
  Download,
  Trash2,
  X,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { teacherService, downloadAuthenticatedFile } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

export default function TeacherMaterials() {
  const [materials, setMaterials] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Upload Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [offeringId, setOfferingId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('PDF');
  const [externalUrl, setExternalUrl] = useState('');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const fetchAll = () => {
    setLoading(true);
    Promise.all([teacherService.getMaterials(), teacherService.getClasses()])
      .then(([matRes, clsRes]) => {
        setMaterials(matRes.data.data || []);
        const clsList = clsRes.data.data || [];
        setClasses(clsList);
        if (clsList.length > 0 && !offeringId) {
          setOfferingId(clsList[0]._id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openUploadModal = () => {
    if (classes.length > 0) setOfferingId(classes[0]._id);
    setTitle('');
    setDescription('');
    setType('PDF');
    setExternalUrl('');
    setFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!offeringId || !title.trim()) {
      setFormError('Please select a class and enter a title.');
      return;
    }

    if (type === 'LINK' && !externalUrl.trim()) {
      setFormError('Please enter a reference URL.');
      return;
    }

    if (type !== 'LINK' && !file) {
      setFormError('Please select a file to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('offeringId', offeringId);
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('type', type);
    if (type === 'LINK') {
      formData.append('externalUrl', externalUrl.trim());
    } else {
      formData.append('file', file);
    }

    setSaving(true);
    try {
      await teacherService.createMaterial(formData);
      setModalOpen(false);
      setFeedbackMsg('Study material uploaded and shared with students.');
      fetchAll();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to upload material.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this study material?')) return;
    try {
      await teacherService.deleteMaterial(id);
      setFeedbackMsg('Study material removed.');
      fetchAll();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to delete material.');
    }
  };

  const getTypeIcon = (t) => {
    if (t === 'PPT') return { Icon: Presentation, bg: 'bg-terracotta-soft text-terracotta' };
    if (t === 'LINK') return { Icon: ExternalLink, bg: 'bg-sage-soft text-forest' };
    return { Icon: FileText, bg: 'bg-ivory border border-sand text-forest' };
  };

  const filtered = materials.filter((m) => {
    if (classFilter && m.subject?._id !== classFilter) return false;
    if (typeFilter && m.type !== typeFilter) return false;
    return true;
  });

  if (loading) return <LoadingState message="Loading study materials..." />;

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Study Materials</h1>
          <p className="text-xs text-muted mt-0.5">
            Upload class-wise lecture notes, presentations, and reference links for your students
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c.subject?._id}>
                {c.subject?.code} — {c.subject?.name} (Class {c.classGroup?.name})
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          >
            <option value="">All Types</option>
            <option value="PDF">PDF</option>
            <option value="PPT">PPT</option>
            <option value="LINK">Link</option>
          </select>

          <button
            type="button"
            onClick={openUploadModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest hover:bg-forest-hover text-white text-xs font-semibold rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" /> Upload Material
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-md bg-[#E9F2EA] border border-[#C6DFCA] text-xs text-[#2D5A36] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {feedbackMsg}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No study materials uploaded yet"
          description="Click Upload Material to share notes, slides, or links with a class."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((mat) => {
            const { Icon, bg } = getTypeIcon(mat.type);
            return (
              <div
                key={mat._id}
                className="bg-white border border-sand rounded-lg p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${bg}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted bg-ivory border border-sand px-2 py-0.5 rounded">
                      {mat.type} {mat.fileSizeLabel ? `• ${mat.fileSizeLabel}` : ''}
                    </span>
                  </div>

                  <div className="mt-3">
                    <span className="text-[11px] font-semibold text-forest">
                      {mat.subject?.code}
                      {mat.classGroup?.name ? ` • Class ${mat.classGroup.name}` : ''}
                    </span>
                    <h3 className="font-display text-sm font-semibold text-charcoal mt-1">
                      {mat.title}
                    </h3>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      {mat.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-sand/70 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-muted">
                    {new Date(mat.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    {mat.type === 'LINK' ? (
                      <a
                        href={mat.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sage-soft text-forest hover:bg-sage/30 text-xs font-medium"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          downloadAuthenticatedFile(
                            `/files/materials/${mat._id}`,
                            mat.fileName || mat.title
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-ivory border border-sand text-charcoal hover:bg-sand-light text-xs font-medium"
                      >
                        <Download className="w-3 h-3" /> File
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(mat._id)}
                      className="p-1.5 rounded-md border border-terracotta/40 bg-terracotta-soft hover:bg-terracotta/20 text-[#9E2A2B]"
                      title="Delete material"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Material Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-charcoal/45 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-sand rounded-xl max-w-lg w-full p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-charcoal">
                Upload Study Material
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-muted hover:text-charcoal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-md bg-terracotta-soft border border-terracotta/40 text-xs text-[#9E2A2B] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {formError}
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Select Class
                </label>
                <select
                  value={offeringId}
                  onChange={(e) => setOfferingId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
                  required
                >
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.subject?.code} — {c.subject?.name} (Class {c.classGroup?.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Material Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Unit 3: Java Multithreading Notes"
                  className="w-full px-3.5 py-2 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief summary of what this resource covers..."
                  className="w-full px-3.5 py-2 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Material Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
                >
                  <option value="PDF">PDF Document</option>
                  <option value="PPT">Presentation (PPT / PPTX)</option>
                  <option value="LINK">External Reference Link</option>
                </select>
              </div>

              {type === 'LINK' ? (
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1.5">
                    Reference URL
                  </label>
                  <input
                    type="url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
                    required
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1.5">
                    Attach {type} File
                  </label>
                  <label className="flex items-center justify-center gap-2 border border-dashed border-sand hover:border-forest rounded-md p-3 cursor-pointer bg-ivory/60 text-xs text-charcoal">
                    <UploadCloud className="w-4 h-4 text-forest" />
                    <span>{file ? file.name : `Choose ${type} file to upload`}</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-charcoal bg-ivory border border-sand hover:bg-sand-light rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-forest hover:bg-forest-hover disabled:opacity-60 rounded-md"
                >
                  {saving ? 'Uploading...' : 'Upload Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
