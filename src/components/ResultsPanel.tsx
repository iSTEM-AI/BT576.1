import { ArrowRight, CheckCircle2, AlertTriangle, Info, Terminal } from 'lucide-react';
import type { RunSuiteResult } from '../runner/runnerContract';

interface ResultsPanelProps {
  result: RunSuiteResult | null;
  missionId: number;
  animationSummary: string;
  onNextMission?: () => void;
}

export function ResultsPanel({
  result,
  missionId,
  animationSummary,
  onNextMission,
}: ResultsPanelProps) {
  if (!result) {
    return (
      <section
        aria-label="Test output"
        aria-live="polite"
        className="rounded-lg border border-[#2A3340] bg-[#12171E] p-4"
      >
        <div className="flex items-center gap-2 text-sm font-medium text-[#CBD5E1]">
          <Terminal className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <span>Test Output</span>
        </div>
        <p className="mt-2 text-sm text-[#9FB0C3]">
          Run the <strong className="text-[#F0F4F8]">Practice Test</strong> to check the visible example, or{' '}
          <strong className="text-[#F0F4F8]">Run Final Checks</strong> to test edge cases and activate this zone.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Test output"
      aria-live="polite"
      className="rounded-lg border border-[#2A3340] bg-[#12171E] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232B36] pb-2.5">
        <div className="flex items-center gap-2">
          {result.allPassed ? (
            <CheckCircle2 className="h-4 w-4 text-[#76B900] shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
          )}
          <h3 className="text-sm font-semibold text-[#F0F4F8]">
            {result.mode === 'practice' ? 'Practice Test Results' : 'Final Check Results'}
          </h3>
        </div>
        <span className="text-xs font-medium text-[#9FB0C3] tabular-nums">
          {result.mode === 'practice' ? 'Visible example only' : 'Includes boundary checks'}
        </span>
      </div>

      {result.compileError ? (
        <div className="rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#FCD34D]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {result.compileError.line
                ? `Check line ${result.compileError.line}: ${result.compileError.kind} issue`
                : `${result.compileError.kind} issue`}
            </span>
          </div>
          <p className="text-sm text-[#FDE68A]">{result.compileError.message}</p>
          {result.compileError.suggestion && (
            <p className="text-xs text-[#E2E8F0]">
              <strong className="text-[#F0F4F8]">Consider:</strong> {result.compileError.suggestion}
            </p>
          )}
        </div>
      ) : (
        <>
          <p
            className={`text-sm font-medium ${
              result.allPassed ? 'text-[#A3E635]' : 'text-[#FCD34D]'
            }`}
          >
            {result.summary}
          </p>

          {result.allPassed && result.mode === 'final' && (
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-[#76B900]/40 bg-[#76B900]/10 p-3 text-sm text-[#ECFCCB]">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#84CC16]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#D9F99D]">Zone Activated — Final Checks Passed</p>
                  <p className="mt-0.5 text-xs text-[#CBD5E1]">{animationSummary}</p>
                  <p className="mt-1 text-xs text-[#9FB0C3]">
                    Passing the checks shows your method worked on these test cases. Try explaining why in the Mission panel.
                  </p>
                </div>
              </div>
              {missionId < 5 && onNextMission && (
                <button
                  type="button"
                  onClick={onNextMission}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#76B900] px-3 py-1.5 text-xs font-semibold text-[#0B0E13] hover:bg-[#84CC16] transition-colors shrink-0 whitespace-nowrap"
                >
                  Next: Mission {missionId + 1}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {result.allPassed && result.mode === 'practice' && (
            <div className="flex items-start gap-2 rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/10 p-3 text-sm text-[#E0F2FE]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
              <p className="text-xs leading-relaxed">
                Practice check passed. Run <strong className="text-white">Final Checks</strong> next to verify boundary cases (such as empty inputs or exact limits) and activate this zone.
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            {result.results.map((tc) => (
              <div
                key={tc.testId}
                className={`rounded-md border p-3 ${
                  tc.passed
                    ? 'border-[#76B900]/30 bg-[#161D19]'
                    : 'border-[#F59E0B]/35 bg-[#1B1815]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F0F4F8]">{tc.label}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      tc.passed ? 'text-[#A3E635]' : 'text-[#FCD34D]'
                    }`}
                  >
                    {tc.passed ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Passed
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        Needs adjustment
                      </>
                    )}
                  </span>
                </div>

                <dl className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="rounded bg-[#0E1116] px-2.5 py-1.5 border border-[#232B36]">
                    <dt className="text-[#9FB0C3]">Input</dt>
                    <dd className="mt-0.5 font-mono text-[#F0F4F8] tabular-nums">{tc.inputDisplay}</dd>
                  </div>
                  <div className="rounded bg-[#0E1116] px-2.5 py-1.5 border border-[#232B36]">
                    <dt className="text-[#9FB0C3]">Expected</dt>
                    <dd className="mt-0.5 font-mono text-[#A3E635] tabular-nums">{tc.expectedDisplay}</dd>
                  </div>
                  <div className="rounded bg-[#0E1116] px-2.5 py-1.5 border border-[#232B36]">
                    <dt className="text-[#9FB0C3]">Your result</dt>
                    <dd
                      className={`mt-0.5 font-mono tabular-nums ${
                        tc.passed ? 'text-[#A3E635]' : 'text-[#FCD34D]'
                      }`}
                    >
                      {tc.actualDisplay}
                    </dd>
                  </div>
                </dl>

                {tc.error && (
                  <p className="mt-2 text-xs text-[#FDE68A]">
                    {tc.error.line ? `Line ${tc.error.line}: ` : ''}
                    {tc.error.message}
                  </p>
                )}

                {!tc.passed && tc.considerHint && (
                  <p className="mt-2 text-xs text-[#CBD5E1] leading-relaxed">
                    <strong className="text-[#F0F4F8]">Consider:</strong> {tc.considerHint}
                  </p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
