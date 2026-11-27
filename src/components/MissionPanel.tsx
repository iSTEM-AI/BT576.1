import { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  ScrollText,
} from 'lucide-react';
import type { MissionLogEntry, MissionProgress, ReflectionStatus } from '../app/gameState';
import type { MissionSpec } from '../missions/missionData';

interface MissionPanelProps {
  mission: MissionSpec;
  progress: MissionProgress;
  completedCount: number;
  totalMissions: number;
  logEntries: MissionLogEntry[];
  onRevealHint: () => void;
  onRevealSolution: () => void;
  onReflectionChange: (text: string) => void;
  onSetReflectionStatus: (status: ReflectionStatus) => void;
}

export const SUPPORT_PROMPT_TEMPLATE =
  'I expected ______, but I got ______. I think the problem may be ______. Can you help me trace what happens next?';

export function MissionPanel({
  mission,
  progress,
  completedCount,
  totalMissions,
  logEntries,
  onRevealHint,
  onRevealSolution,
  onReflectionChange,
  onSetReflectionStatus,
}: MissionPanelProps) {
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_PROMPT_TEMPLATE);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const canRevealNextHint = progress.hintsRevealed < mission.hints.length;
  const missionLogs = logEntries.filter((e) => e.missionId === mission.id).slice(0, 6);

  return (
    <aside
      aria-label="Mission guidance, hints, and reflection"
      className="flex flex-col rounded-xl border border-[#2A3340] bg-[#161B22] p-4 space-y-5 h-full"
    >
      {/* Objective & Progress */}
      <section className="space-y-2 border-b border-[#232B36] pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#F0F4F8]">Mission Guide</h2>
          <span className="text-xs font-mono text-[#A3E635] tabular-nums">
            {completedCount} / {totalMissions} complete
          </span>
        </div>
        <p className="text-xs text-[#9FB0C3] leading-relaxed">
          Routine: Observe → Predict → Practice Test → Final Checks → Explain. Hints and retries never reduce progress.
        </p>
        <div className="flex items-center justify-between text-xs pt-1">
          <span className="text-[#CBD5E1]">
            Practice check:{' '}
            <strong className={progress.practicePassed ? 'text-[#A3E635]' : 'text-[#9FB0C3]'}>
              {progress.practicePassed ? 'Passed' : 'Not passed yet'}
            </strong>
          </span>
          <span className="text-[#CBD5E1]">
            Final check:{' '}
            <strong className={progress.completed ? 'text-[#A3E635]' : 'text-[#9FB0C3]'}>
              {progress.completed ? 'Passed' : 'Pending'}
            </strong>
          </span>
        </div>
      </section>

      {/* Staged Hints */}
      <section aria-label="Staged hints" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Lightbulb className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#F0F4F8]">
              Manual Hints ({progress.hintsRevealed} of {mission.hints.length})
            </h3>
          </div>
          {canRevealNextHint && (
            <button
              type="button"
              onClick={onRevealHint}
              className="rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-1 text-xs font-semibold text-[#FCD34D] hover:bg-[#F59E0B]/20 transition-colors whitespace-nowrap"
            >
              Reveal Hint {progress.hintsRevealed + 1}
            </button>
          )}
        </div>

        {progress.hintsRevealed === 0 ? (
          <p className="text-xs text-[#9FB0C3]">
            Stuck on a boundary or operator? Reveal one hint at a time—no points are deducted.
          </p>
        ) : (
          <ol className="space-y-2">
            {mission.hints.slice(0, progress.hintsRevealed).map((hint, idx) => (
              <li
                key={idx}
                className="rounded-lg border border-[#2A3340] bg-[#12171E] p-2.5 text-xs text-[#E2E8F0] leading-relaxed"
              >
                <span className="font-semibold text-[#FCD34D]">Hint {idx + 1}: </span>
                {hint}
              </li>
            ))}
          </ol>
        )}

        {/* Optional Reveal Example Solution after attempting */}
        {progress.attemptsCount > 0 && (
          <div className="pt-1">
            {!progress.solutionRevealed ? (
              <button
                type="button"
                onClick={onRevealSolution}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9FB0C3] hover:text-[#F0F4F8] underline underline-offset-4"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Optional: Reveal example solution
              </button>
            ) : (
              <div className="rounded-lg border border-[#2A3340] bg-[#0B0E13] p-2.5 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#CBD5E1]">
                  Example solution (other valid solutions also pass)
                </p>
                <pre className="overflow-x-auto font-mono text-[11px] text-[#A3E635] leading-5">
                  {mission.exampleSolution}
                </pre>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Ask a Peer or Teacher */}
      <section
        aria-label="Ask a peer or teacher"
        className="rounded-lg border border-[#2A3340] bg-[#12171E] p-3 space-y-2"
      >
        <div className="flex items-center gap-1.5">
          <HelpCircle className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#F0F4F8]">Ask a peer or teacher</h3>
        </div>
        <p className="text-xs text-[#9FB0C3]">
          Copyable prompt (this prototype does not connect to live chat or send messages automatically):
        </p>
        <blockquote className="rounded border border-[#232B36] bg-[#0E1116] p-2.5 text-xs text-[#E2E8F0] italic leading-relaxed">
          “{SUPPORT_PROMPT_TEMPLATE}”
        </blockquote>
        <button
          type="button"
          onClick={handleCopyPrompt}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A3340] bg-[#1C222B] px-3 py-1.5 text-xs font-medium text-[#F0F4F8] hover:bg-[#262E3B] transition-colors"
        >
          {copiedPrompt ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#76B900]" aria-hidden="true" />
              Prompt Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
              Copy Prompt
            </>
          )}
        </button>
      </section>

      {/* Optional Reflection */}
      <section
        aria-label="Reflection"
        className="rounded-lg border border-[#2A3340] bg-[#12171E] p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="h-4 w-4 text-[#76B900]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#F0F4F8]">Explain in your own words</h3>
          </div>
          {progress.reflectionStatus !== 'pending' && (
            <span className="text-[11px] font-medium text-[#A3E635]">
              {progress.reflectionStatus === 'saved'
                ? 'Note saved'
                : progress.reflectionStatus === 'discuss'
                  ? 'Marked for discussion'
                  : 'Skipped'}
            </span>
          )}
        </div>

        <label
          htmlFor={`reflection-${mission.id}`}
          className="block text-xs text-[#CBD5E1]"
        >
          Optional: What did you change, and why did it work?
        </label>
        <textarea
          id={`reflection-${mission.id}`}
          rows={3}
          value={progress.reflectionText}
          onChange={(e) => onReflectionChange(e.target.value)}
          placeholder="Example: I changed < to <= so the loop runs when tile equals n."
          className="w-full rounded-md border border-[#2A3340] bg-[#0E1116] px-2.5 py-2 text-xs text-[#F0F4F8] placeholder:text-[#64748B]"
        />
        <p className="text-[11px] text-[#9FB0C3]">
          Notes are saved locally for your review. This prototype does not automatically grade written or oral explanations.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!progress.reflectionText.trim()}
            onClick={() => onSetReflectionStatus('saved')}
            className="rounded-md bg-[#76B900]/20 border border-[#76B900]/50 px-2.5 py-1 text-xs font-semibold text-[#D9F99D] hover:bg-[#76B900]/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Save Note
          </button>
          <button
            type="button"
            onClick={() => onSetReflectionStatus('discuss')}
            className="rounded-md border border-[#2A3340] bg-[#1C222B] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:bg-[#262E3B] transition-colors"
          >
            Discuss instead
          </button>
          <button
            type="button"
            onClick={() => onSetReflectionStatus('skipped')}
            className="rounded-md border border-[#2A3340] bg-transparent px-2.5 py-1 text-xs font-medium text-[#9FB0C3] hover:text-[#F0F4F8] transition-colors"
          >
            Skip for now
          </button>
        </div>
      </section>

      {/* Mission Log */}
      <section aria-label="Mission log" className="space-y-2 border-t border-[#232B36] pt-3">
        <div className="flex items-center gap-1.5">
          <ScrollText className="h-4 w-4 text-[#9FB0C3]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#F0F4F8]">Mission Log</h3>
        </div>
        {missionLogs.length === 0 ? (
          <p className="text-xs text-[#9FB0C3]">
            Your test runs, hints, and reflections for this mission will appear here.
          </p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {missionLogs.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-2 text-[#CBD5E1]"
              >
                <span className="leading-snug">{entry.message}</span>
                <span className="font-mono text-[11px] text-[#64748B] shrink-0 tabular-nums">
                  {entry.timestamp}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
