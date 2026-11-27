import { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, X } from 'lucide-react';
import type { MissionSpec } from '../missions/missionData';
import { runJavaSuite } from '../runner/javaRunner';
import { SUPPORT_PROMPT_TEMPLATE } from './MissionPanel';

type ManualSection = 'basics' | 'read' | 'trace' | 'results' | 'routine' | 'help';

interface ManualPanelProps {
  mission: MissionSpec;
  currentCode: string;
  onClose?: () => void;
  isModal?: boolean;
}

const SECTIONS: { id: ManualSection; label: string }[] = [
  { id: 'basics', label: 'Java Basics' },
  { id: 'read', label: 'Read the Problem' },
  { id: 'trace', label: 'Trace the Code' },
  { id: 'results', label: 'Test Results' },
  { id: 'routine', label: 'Debugging Routine' },
  { id: 'help', label: 'Ask for Help' },
];

export function ManualContent({ mission, currentCode, onClose, isModal = false }: ManualPanelProps) {
  const [section, setSection] = useState<ManualSection>('basics');
  const [copied, setCopied] = useState(false);

  const traceRun = useMemo(() => {
    return runJavaSuite({
      code: currentCode,
      expectedMethodName: mission.methodName,
      expectedReturnType: mission.returnType,
      expectedParamTypes: mission.paramTypes,
      cases: [mission.practiceCase],
      mode: 'practice',
      captureTrace: true,
    });
  }, [currentCode, mission]);

  const traceRows = traceRun.results[0]?.trace ?? [];
  const variableNames = useMemo(() => {
    const names = new Set<string>();
    for (const row of traceRows) {
      for (const key of Object.keys(row.variables)) {
        names.add(key);
      }
    }
    return Array.from(names);
  }, [traceRows]);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_PROMPT_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#161B22] text-[#F0F4F8] rounded-xl border border-[#2A3340] overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[#232B36] px-5 py-3.5 bg-[#12171E]">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-[#F0F4F8]">Engineering Manual</h2>
            <p className="text-xs text-[#9FB0C3]">
              Reference guide for {mission.title} · Closing returns to your unchanged code
            </p>
          </div>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manual"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3340] bg-[#1C222B] px-3 py-1.5 text-xs font-semibold text-[#F0F4F8] hover:bg-[#262E3B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Return to Code
          </button>
        )}
      </div>

      {/* Section Tabs */}
      <nav
        aria-label="Manual sections"
        className="flex flex-wrap gap-1.5 border-b border-[#232B36] bg-[#12171E] px-4 py-2.5"
      >
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSection(s.id)}
            aria-current={section === s.id ? 'page' : undefined}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              section === s.id
                ? 'bg-[#38BDF8]/20 text-[#E0F2FE] border border-[#38BDF8]/50'
                : 'text-[#CBD5E1] hover:bg-[#1C222B] border border-transparent'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {/* Section Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm text-[#CBD5E1] leading-relaxed">
        {section === 'basics' && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#F0F4F8]">Java Basics Quick Reference</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 space-y-1.5">
                <h4 className="font-semibold text-[#A3E635]">Variables &amp; Types</h4>
                <p className="text-xs">
                  <code className="font-mono text-[#F0F4F8]">int count = 0;</code> stores whole numbers.{' '}
                  <code className="font-mono text-[#F0F4F8]">boolean ok = true;</code> stores{' '}
                  <code className="font-mono">true</code> or <code className="font-mono">false</code>.
                </p>
              </div>
              <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 space-y-1.5">
                <h4 className="font-semibold text-[#A3E635]">Arrays</h4>
                <p className="text-xs">
                  <code className="font-mono text-[#F0F4F8]">status.length</code> gives the number of items. Valid indices run from{' '}
                  <code className="font-mono">0</code> to <code className="font-mono">status.length - 1</code>.
                </p>
              </div>
              <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 space-y-1.5">
                <h4 className="font-semibold text-[#A3E635]">Comparisons &amp; Conditions</h4>
                <p className="text-xs">
                  <code className="font-mono text-[#F0F4F8]">&lt;</code> means strictly less than;{' '}
                  <code className="font-mono text-[#F0F4F8]">&lt;=</code> means less than or equal to. Use{' '}
                  <code className="font-mono text-[#F0F4F8]">==</code> to compare two integers.
                </p>
              </div>
              <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 space-y-1.5">
                <h4 className="font-semibold text-[#A3E635]">Loops &amp; Return</h4>
                <p className="text-xs">
                  A <code className="font-mono text-[#F0F4F8]">for</code> loop checks its condition before every repetition.{' '}
                  <code className="font-mono text-[#F0F4F8]">return</code> immediately exits the method with the result.
                </p>
              </div>
            </div>
          </div>
        )}

        {section === 'read' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#F0F4F8]">Read the Problem Carefully</h3>
            <p className="text-xs text-[#9FB0C3]">
              Before editing code, identify what the method receives and what it must send back.
            </p>
            <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-4 space-y-2">
              <div>
                <span className="text-xs font-semibold text-[#38BDF8]">Method name: </span>
                <code className="font-mono text-xs text-[#F0F4F8]">{mission.methodName}</code>
              </div>
              <div>
                <span className="text-xs font-semibold text-[#38BDF8]">Inputs received: </span>
                <code className="font-mono text-xs text-[#F0F4F8]">
                  {mission.paramTypes.map((t, i) => `${t} ${mission.paramNames[i]}`).join(', ')}
                </code>
              </div>
              <div>
                <span className="text-xs font-semibold text-[#38BDF8]">Value to return: </span>
                <code className="font-mono text-xs text-[#F0F4F8]">{mission.returnType}</code>
              </div>
              <p className="pt-1 text-xs text-[#E2E8F0]">{mission.task}</p>
            </div>
          </div>
        )}

        {section === 'trace' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#F0F4F8]">
              Live Trace Table ({mission.practiceCase.inputDisplay})
            </h3>
            <p className="text-xs text-[#9FB0C3]">
              This table traces your current code on the visible practice input so you can watch variables change step by step.
            </p>
            {traceRun.compileError ? (
              <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#FDE68A]">
                Fix the syntax issue first ({traceRun.compileError.message}) to generate a step-by-step trace.
              </div>
            ) : traceRows.length === 0 ? (
              <p className="text-xs text-[#9FB0C3]">No variable steps recorded yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[#2A3340]">
                <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="bg-[#0E1116] border-b border-[#232B36] text-[#9FB0C3]">
                      <th className="px-3 py-2">Step</th>
                      <th className="px-3 py-2">Line</th>
                      {variableNames.map((v) => (
                        <th key={v} className="px-3 py-2 text-[#38BDF8]">
                          {v}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {traceRows.map((row) => (
                      <tr key={row.step} className="border-b border-[#1E2530] bg-[#12171E]">
                        <td className="px-3 py-1.5 text-[#9FB0C3]">{row.step}</td>
                        <td className="px-3 py-1.5 text-[#CBD5E1]">{row.line}</td>
                        {variableNames.map((v) => (
                          <td key={v} className="px-3 py-1.5 text-[#F0F4F8]">
                            {row.variables[v] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {section === 'results' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#F0F4F8]">Understanding Test Results</h3>
            <ul className="space-y-2.5 text-xs">
              <li className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
                <strong className="text-[#F0F4F8]">Practice Test vs. Final Checks:</strong> The Practice Test checks one visible example quickly. Final Checks test edge cases such as empty arrays, zero values, and exact boundary numbers.
              </li>
              <li className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
                <strong className="text-[#F0F4F8]">Expected vs. Your Result:</strong> Compare the two values. When they differ by 1, check <code className="font-mono">&lt;</code> vs <code className="font-mono">&lt;=</code> or starting/ending indices.
              </li>
              <li className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
                <strong className="text-[#F0F4F8]">Syntax &amp; Runtime Messages:</strong> Look at the highlighted line number for missing semicolons, mismatched braces, or array indices past <code className="font-mono">length - 1</code>.
              </li>
            </ul>
          </div>
        )}

        {section === 'routine' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#F0F4F8]">Engineering Debugging Routine</h3>
            <ol className="space-y-2 text-xs">
              <li className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
                <strong className="text-[#A3E635]">1. Observe:</strong> Read the method header and starter code carefully.
              </li>
              <li className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
                <strong className="text-[#A3E635]">2. Predict:</strong> Write a short note predicting what the current code will output before running it.
              </li>
              <li className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
                <strong className="text-[#A3E635]">3. Test:</strong> Run the Practice Test, compare Expected vs. Your Result, and use the Trace Table if needed.
              </li>
              <li className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
                <strong className="text-[#A3E635]">4. Explain:</strong> Once Final Checks pass, describe what you changed and why it works in your own words or with a classmate.
              </li>
            </ol>
          </div>
        )}

        {section === 'help' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#F0F4F8]">Ask a Peer, Teacher, or Approved Helper</h3>
            <p className="text-xs text-[#9FB0C3]">
              Notice: This is a copyable prompt for talking with a human or an approved tool—it does not send messages automatically, and the app does not assess oral explanations.
            </p>
            <blockquote className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 text-xs text-[#F0F4F8] italic">
              “{SUPPORT_PROMPT_TEMPLATE}”
            </blockquote>
            <button
              type="button"
              onClick={copyPrompt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3340] bg-[#1C222B] px-3.5 py-2 text-xs font-semibold text-[#F0F4F8] hover:bg-[#262E3B]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#76B900]" aria-hidden="true" />
                  Copied to Clipboard
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                  Copy Prompt
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ManualModal({ mission, currentCode, onClose }: ManualPanelProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Engineering Manual"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-3xl h-[82vh] max-h-[680px]">
        <ManualContent
          mission={mission}
          currentCode={currentCode}
          onClose={onClose}
          isModal={true}
        />
      </div>
    </div>
  );
}
