import type { KeyboardEvent } from 'react';
import { BookOpen, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import type { MissionProgress } from '../app/gameState';
import type { MissionSpec } from '../missions/missionData';
import { ResultsPanel } from './ResultsPanel';

interface CodeWorkspaceProps {
  mission: MissionSpec;
  progress: MissionProgress;
  onCodeChange: (newCode: string) => void;
  onPredictionChange: (text: string) => void;
  onRunPractice: () => void;
  onRunFinal: () => void;
  onResetCode: () => void;
  onOpenManual: () => void;
  onNextMission?: () => void;
}

export function CodeWorkspace({
  mission,
  progress,
  onCodeChange,
  onPredictionChange,
  onRunPractice,
  onRunFinal,
  onResetCode,
  onOpenManual,
  onNextMission,
}: CodeWorkspaceProps) {
  const lines = progress.code.split('\n');
  const errorLine = progress.lastRun?.compileError?.line;

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = progress.code.slice(0, start) + '    ' + progress.code.slice(end);
      onCodeChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunPractice();
    }
  };

  return (
    <section
      aria-label="Coding workspace"
      className="flex flex-col rounded-xl border border-[#2A3340] bg-[#161B22] p-4 space-y-4"
    >
      {/* Mission Header */}
      <header className="space-y-2 border-b border-[#232B36] pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9FB0C3]">
          <span>
            {mission.zoneName} · {mission.concept}
          </span>
          <span className="font-mono text-[#38BDF8]">
            Java practice runner: supported subset
          </span>
        </div>
        <h2 className="text-xl font-bold text-[#F0F4F8] tracking-tight">
          {mission.title}
        </h2>
        <p className="text-sm text-[#CBD5E1] leading-relaxed">{mission.story}</p>
        <div className="rounded-lg border border-[#2A3340] bg-[#12171E] px-3 py-2.5">
          <p className="text-xs font-semibold text-[#A3E635]">Goal</p>
          <p className="mt-0.5 text-sm text-[#F0F4F8] leading-relaxed">{mission.task}</p>
          <p className="mt-1 text-xs font-mono text-[#9FB0C3]">
            Visible practice case: {mission.practiceCase.inputDisplay} →{' '}
            <span className="text-[#F0F4F8]">{String(mission.practiceCase.expected)}</span>
          </p>
        </div>
      </header>

      {/* Step 2: Optional Prediction Note */}
      <div>
        <label
          htmlFor={`prediction-${mission.id}`}
          className="block text-xs font-medium text-[#CBD5E1]"
        >
          Predict (optional): What do you think will happen when you run this code?
        </label>
        <input
          id={`prediction-${mission.id}`}
          type="text"
          value={progress.prediction}
          onChange={(e) => onPredictionChange(e.target.value)}
          placeholder="Example: It might stop one step early because..."
          className="mt-1.5 w-full rounded-lg border border-[#2A3340] bg-[#0E1116] px-3 py-2 text-sm text-[#F0F4F8] placeholder:text-[#64748B]"
        />
      </div>

      {/* Java Code Editor */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`java-editor-${mission.id}`}
            className="text-xs font-semibold text-[#CBD5E1]"
          >
            Java Method ({mission.methodName})
          </label>
          <span className="text-[11px] text-[#9FB0C3]">
            Tab indents · Ctrl/Cmd+Enter runs Practice Test
          </span>
        </div>

        <div className="flex rounded-lg border border-[#2A3340] bg-[#0B0E13] overflow-hidden focus-within:border-[#76B900]">
          <div
            aria-hidden="true"
            className="select-none bg-[#10151C] border-r border-[#232B36] px-2.5 py-3 text-right font-mono text-xs leading-6 text-[#64748B] tabular-nums"
          >
            {lines.map((_, idx) => {
              const lineNum = idx + 1;
              const isErr = errorLine === lineNum;
              return (
                <div
                  key={lineNum}
                  className={isErr ? 'text-[#F59E0B] font-bold' : undefined}
                >
                  {lineNum}
                </div>
              );
            })}
          </div>
          <textarea
            id={`java-editor-${mission.id}`}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            value={progress.code}
            onChange={(e) => onCodeChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={Math.max(10, lines.length + 1)}
            className="code-editor w-full resize-y overflow-x-auto whitespace-pre bg-transparent px-3 py-3 font-mono text-[13px] leading-6 text-[#F0F4F8] focus:outline-none"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onRunPractice}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/60 bg-[#0EA5E9]/15 px-3 py-2 text-xs font-semibold text-[#E0F2FE] hover:bg-[#0EA5E9]/25 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          Run Practice Test
        </button>

        <button
          type="button"
          onClick={onRunFinal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#76B900] px-3 py-2 text-xs font-semibold text-[#0B0E13] hover:bg-[#84CC16] transition-colors whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Run Final Checks
        </button>

        <button
          type="button"
          onClick={onResetCode}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3340] bg-[#12171E] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#1C222B] transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Code
        </button>

        <button
          type="button"
          onClick={onOpenManual}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3340] bg-[#12171E] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#1C222B] transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          Open Manual
        </button>
      </div>

      {/* Output & Diagnostics */}
      <ResultsPanel
        result={progress.lastRun}
        missionId={mission.id}
        animationSummary={mission.animationSummary}
        onNextMission={onNextMission}
      />
    </section>
  );
}
