import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock } from 'lucide-react';
import { teacherService } from '../../services/api';
import LoadingState from '../../components/LoadingState';

export default function TeacherProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    teacherService
      .getProfile()
      .then((res) => setProfile(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading faculty profile..." />;

  const fields = [
    { label: 'Full Name', value: profile?.name },
    { label: 'Faculty ID', value: profile?.facultyId },
    { label: 'Registered Email', value: profile?.email },
    { label: 'Department', value: profile?.department },
    { label: 'Role', value: 'Faculty / Teacher' },
    {
      label: 'Account Created',
      value: profile?.createdAt
        ? new Date(profile.createdAt).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })
        : '—',
    },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">My Profile</h1>
        <p className="text-xs text-muted mt-0.5">
          Faculty account details (managed by Administrator)
        </p>
      </div>

      <div className="bg-white border border-sand rounded-lg p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4 pb-5 border-b border-sand/70">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-forest text-white text-base font-bold flex items-center justify-center">
              {(profile?.name || 'FC')
                .replace(/^(Dr\.|Prof\.)\s*/i, '')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-charcoal">{profile?.name}</h2>
              <p className="text-xs text-muted mt-0.5">
                {profile?.facultyId} &bull; {profile?.department}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sage-soft border border-sage/50 text-forest text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Read-Only Record
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.label} className="p-3.5 rounded-md bg-ivory/70 border border-sand">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {f.label}
              </div>
              <div className="text-sm font-semibold text-charcoal mt-1">{f.value || '—'}</div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-sand/70 flex justify-end">
          <Link
            to="/teacher/settings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-forest hover:bg-forest-hover text-white text-xs font-medium transition-colors"
          >
            <Lock className="w-3.5 h-3.5" /> Change Password
          </Link>
        </div>
      </div>
    </div>
  );
}
