"use client";

import { X, HelpCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HowToPlay({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-[#2E5E4B] flex items-center justify-center">
              <HelpCircle className="h-4 w-4" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">How to Play Sum Merge</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="h-8 w-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mini Visual Merge Example */}
        <div className="rounded-xl bg-[#2E5E4B] p-3.5 flex items-center justify-center gap-3 text-sm font-black">
          <div className="h-11 w-11 rounded-lg bg-[#D4EB8C] text-[#264819] shadow-[0_3px_0_#B0CC59] flex items-center justify-center">
            2
          </div>
          <span className="text-emerald-100">+</span>
          <div className="h-11 w-11 rounded-lg bg-[#D4EB8C] text-[#264819] shadow-[0_3px_0_#B0CC59] flex items-center justify-center">
            2
          </div>
          <ArrowRight className="h-4 w-4 text-emerald-200" />
          <div className="h-11 w-11 rounded-lg bg-[#FFD395] text-[#7A4500] shadow-[0_3px_0_#E4AC5D] flex items-center justify-center">
            4
          </div>
        </div>

        <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <li>
            <strong>1. Merge Equal Neighbours:</strong> Tap or drag a tile onto an{" "}
            <strong>up, down, left, or right</strong> neighbour with the same number.
          </li>
          <li>
            <strong>2. Result Cell:</strong> Merging A onto B puts the doubled sum in B&apos;s cell and leaves A empty.
          </li>
          <li>
            <strong>3. No Sliding or Diagonals:</strong> Empty gaps stay empty and diagonals never merge.
          </li>
          <li>
            <strong>4. Wildcard Tiles (Hard/Expert):</strong> A <strong>×2</strong> tile doubles any adjacent number tile when merged.
          </li>
          <li>
            <strong>5. Win Goal:</strong> Keep merging until <strong>only 1 tile remains</strong> on the board.
          </li>
        </ul>

        <Button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-[#2E5E4B] hover:bg-[#254D3D] text-white font-bold text-xs cursor-pointer"
        >
          Got it, Let&apos;s Play
        </Button>
      </div>
    </div>
  );
}
