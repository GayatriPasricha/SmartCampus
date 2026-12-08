import React, { useEffect, useState } from 'react';
import { FileText, Presentation, ExternalLink, Download, Search, BookOpen } from 'lucide-react';
import { materialService, attendanceService, downloadAuthenticatedFile } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function StudyMaterials() {
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    attendanceService
      .getSubjects()
      .then((res) => setSubjects(res.data.data || []))
      .catch(() => { });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    materialService
      .getAll({
        search: search.trim() || undefined,
        subject: subjectFilter || undefined,
        type: typeFilter || undefined,
      })
      .then((res) => {
        if (active) setMaterials(res.data.data || []);
      })
      .catch(() => {
        if (active) setMaterials([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, subjectFilter, typeFilter]);

  const getTypeIcon = (type) => {
    if (type === 'PPT') return { Icon: Presentation, bg: 'bg-terracotta-soft text-terracotta' };
    if (type === 'LINK') return { Icon: ExternalLink, bg: 'bg-sage-soft text-forest' };
    return { Icon: FileText, bg: 'bg-ivory border border-sand text-forest' };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">Study Materials</h1>

      </div>

      {/* Filters */}
      <div className="bg-white border border-sand rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search materials..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal placeholder:text-muted/80 focus:outline-none focus:border-forest"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s._id} value={s._id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="">All Types</option>
          <option value="PDF">PDF Documents</option>
          <option value="PPT">Presentations (PPT)</option>
          <option value="LINK">Reference Links</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading study materials..." />
      ) : materials.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No study materials found"
          description="Try adjusting your subject or file type filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {materials.map((mat) => {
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
                      {mat.subject?.code} — {mat.subject?.name}
                    </span>
                    <h3 className="font-display text-sm font-semibold text-charcoal mt-1">
                      {mat.title}
                    </h3>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">{mat.description}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-sand/70 flex items-center justify-between">
                  <div className="text-[11px] text-muted">
                    {new Date(mat.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    &bull; {mat.uploadedBy?.name}
                  </div>

                  {mat.type === 'LINK' ? (
                    <a
                      href={mat.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sage-soft text-forest hover:bg-sage/30 text-xs font-medium transition-colors"
                    >
                      Open Link <ExternalLink className="w-3.5 h-3.5" />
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-forest text-white hover:bg-forest-hover text-xs font-medium transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
