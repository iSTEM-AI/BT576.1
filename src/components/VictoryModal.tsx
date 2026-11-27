import { Award, CheckCircle2, RotateCcw, X } from 'lucide-react';

interface VictoryModalProps {
  completedCount: number;
  reflectionsCount: number;
  onRevisit: () => void;
  onRestart: () => void;
}

export function VictoryModal({
  completedCount,
  reflectionsCount,
  onRevisit,
  onRestart,
}: VictoryModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Facility exit unlocked"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#76B900]/50 bg-[#161B22] p-6 space-y-5 text-[#F0F4F8]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#76B900]/20 border border-[#76B900]/50">
              <Award className="h-6 w-6 text-[#A3E635]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#A3E635]">All 5 Modules Connected</p>
              <h2 className="text-xl font-bold">Exit Open — Simulated GPU Complete</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onRevisit}
            aria-label="Close summary and revisit missions"
            className="rounded-lg border border-[#2A3340] bg-[#1C222B] p-1.5 text-[#CBD5E1] hover:bg-[#262E3B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-[#CBD5E1] leading-relaxed">
          You debugged every zone in the fictional facility, connected all five simulated modules into the Blackwell-inspired GPU assembly, and reached the exit just as the spy arrived at the demonstration overlook.
        </p>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-[#2A3340] bg-[#12171E] p-3">
            <p className="text-[#9FB0C3]">Final Checks Passed</p>
            <p className="mt-1 text-lg font-bold text-[#A3E635] tabular-nums">
              {completedCount} / 5
            </p>
          </div>
          <div className="rounded-lg border border-[#2A3340] bg-[#12171E] p-3">
            <p className="text-[#9FB0C3]">Reflections Recorded</p>
            <p className="mt-1 text-lg font-bold text-[#38BDF8] tabular-nums">
              {reflectionsCount} / 5
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-[#2A3340] bg-[#12171E] p-3 text-xs text-[#9FB0C3]">
          <CheckCircle2 className="h-4 w-4 text-[#76B900] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Passing all test checks shows your methods handled these test cases. Keep practicing by revisiting any zone or explaining your fixes to a classmate or teacher.
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onRevisit}
            className="rounded-lg bg-[#76B900] px-4 py-2 text-sm font-semibold text-[#0B0E13] hover:bg-[#84CC16]"
          >
            Revisit Missions
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3340] bg-[#12171E] px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-[#1C222B]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset &amp; Replay
          </button>
        </div>
      </div>
    </div>
  );
}
