import { HelpCircle, X } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

export function HelpModal({ onClose }: HelpModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Controls and Code Runner Help"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-[#2A3340] bg-[#161B22] text-[#F0F4F8]">
        <div className="flex items-center justify-between border-b border-[#232B36] px-5 py-3.5 bg-[#12171E]">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#76B900]" aria-hidden="true" />
            <h2 className="text-base font-bold">How Debug Quest Works</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3340] bg-[#1C222B] px-3 py-1.5 text-xs font-semibold hover:bg-[#262E3B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-[#CBD5E1] leading-relaxed">
          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#F0F4F8]">3D Controls &amp; Keyboard Shortcuts</h3>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>
                <strong className="text-[#F0F4F8]">W / A / S / D or Up / Down:</strong> Walk forward, backward, and strafe through the factory.
              </li>
              <li>
                <strong className="text-[#F0F4F8]">Left / Right Arrows, Q / E, or Mouse Drag:</strong> Turn and look around (or click <em>Lock Mouse</em> for FPS look).
              </li>
              <li>
                <strong className="text-[#F0F4F8]">F or Click a Terminal:</strong> Open the coding terminal when near an unlocked zone console.
              </li>
              <li>
                <strong className="text-[#F0F4F8]">Zone Chips (1–5) &amp; Simplified 2D Map:</strong> Quickly travel to any unlocked zone console or switch to the 2D schematic view anytime.
              </li>
              <li>
                <strong className="text-[#F0F4F8]">Inside Code Editor:</strong> <code className="font-mono">Tab</code> indents; <code className="font-mono">Ctrl/Cmd+Enter</code> runs the Practice Test; <code className="font-mono">Esc</code> returns to 3D walking.
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#F0F4F8]">
              Java Practice Runner: Supported Subset
            </h3>
            <p className="text-xs">
              Your code is parsed and interpreted directly in your browser—never matched against a single hardcoded answer text, and never executed with JavaScript <code className="font-mono">eval</code>. Different valid implementations (such as <code className="font-mono">while</code> loops, enhanced <code className="font-mono">for (int x : arr)</code> loops, ternary expressions, or <code className="font-mono">Math.min</code>) are accepted.
            </p>
            <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3 text-xs space-y-1">
              <p className="font-semibold text-[#A3E635]">Supported syntax:</p>
              <p>
                <code className="font-mono">int</code>, <code className="font-mono">boolean</code>, <code className="font-mono">double</code>, <code className="font-mono">String</code>, <code className="font-mono">int[]</code>, <code className="font-mono">boolean[]</code>, <code className="font-mono">if / else</code>, <code className="font-mono">for</code>, <code className="font-mono">for-each</code>, <code className="font-mono">while</code>, <code className="font-mono">do-while</code>, <code className="font-mono">break</code>, <code className="font-mono">continue</code>, <code className="font-mono">return</code>, <code className="font-mono">arr.length</code>, <code className="font-mono">Math.min/max/abs</code>.
              </p>
              <p className="text-[#9FB0C3] pt-1">
                Safety limits: Each test case runs on fresh state and stops after 12,000 steps to catch infinite loops safely.
              </p>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#F0F4F8]">Privacy &amp; Fictional Setting</h3>
            <p className="text-xs">
              Progress, code edits, and notes stay locally in your browser (using <code className="font-mono">localStorage</code>) and are never sent to a server. Use <strong>Clear Progress</strong> anytime to erase saved work. This is a fictional educational adventure and does not represent NVIDIA’s real facilities, hardware specifications, or manufacturing processes.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
