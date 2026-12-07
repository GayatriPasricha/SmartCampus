import React from 'react';

export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-7 h-7 border-2 border-forest border-t-transparent rounded-full animate-spin mb-3" />
      <p className="text-xs text-muted font-medium tracking-wide">{message}</p>
    </div>
  );
}
