"use client";

import { AlertTriangle } from "lucide-react";

export default function DeadEndBanner({ visible }) {
  if (!visible) return null;

  return (
    <div
      role="status"
      className="w-full rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-amber-900"
    >
      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
      <span>No way forward from here. Undo or Restart.</span>
    </div>
  );
}
