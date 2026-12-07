import React, { useEffect, useState } from 'react';
import { Megaphone, Pin } from 'lucide-react';
import { announcementService } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    announcementService
      .getAll()
      .then((res) => {
        if (active) setAnnouncements(res.data.data || []);
      })
      .catch(() => {
        if (active) setAnnouncements([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-xl font-bold text-charcoal">Announcements</h1>

      {loading ? (
        <LoadingState message="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements found"
          description="There are no notices matching your current filters."
        />
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <div
              key={ann._id}
              className={`bg-white border rounded-lg p-5 transition-colors ${
                ann.isPinned ? 'border-forest/40 bg-sage-soft/20' : 'border-sand'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {ann.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sage-soft text-forest text-[11px] font-semibold">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                  <h2 className="font-display text-sm font-semibold text-charcoal">
                    {ann.title}
                  </h2>
                </div>
                <StatusBadge status={ann.priority} />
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
    </div>
  );
}
