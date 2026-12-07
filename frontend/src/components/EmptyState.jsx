import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', description }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-white border border-sand rounded-lg">
      <div className="w-10 h-10 rounded-lg bg-ivory border border-sand flex items-center justify-center text-muted mb-3">
        <Icon className="w-4 h-4" />
      </div>
      <h4 className="text-sm font-semibold text-charcoal">{title}</h4>
      {description && <p className="text-xs text-muted mt-1 max-w-sm">{description}</p>}
    </div>
  );
}
