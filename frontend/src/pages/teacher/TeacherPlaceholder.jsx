import React from 'react';
import { Construction } from 'lucide-react';

export default function TeacherPlaceholder({ title, description }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">{title}</h1>
        <p className="text-xs text-muted mt-0.5">{description}</p>
      </div>

      <div className="bg-white border border-sand rounded-lg p-12 text-center">
        <div className="w-10 h-10 rounded-lg bg-ivory border border-sand text-forest flex items-center justify-center mx-auto mb-3">
          <Construction className="w-5 h-5" />
        </div>
        <h2 className="font-display text-sm font-semibold text-charcoal">
          {title} Module Ready for Next Step
        </h2>
        <p className="text-xs text-muted mt-1 max-w-md mx-auto">
          We&apos;ll build the interactive teacher controls for {title.toLowerCase()} next so it
          syncs directly with the student portal.
        </p>
      </div>
    </div>
  );
}
