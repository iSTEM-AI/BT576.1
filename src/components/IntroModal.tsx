import { useEffect } from 'react';
import { ArrowRight, Cpu, Terminal } from 'lucide-react';

interface IntroModalProps {
  onStart: () => void;
  hasSavedProgress: boolean;
}

export function IntroModal({ onStart, hasSavedProgress }: IntroModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#090C11]/72 px-4 py-8">
      <div className="w-full max-w-2xl rounded-2xl border border-[#2A3340] bg-[#141922]/96 p-7 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#76B900]/50 bg-[#76B900]/15">
            <Cpu className="h-6 w-6 text-[#84CC16]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#9FB0C3]">
              3D First-Person Java Adventure · Grade 10 &amp; AP Computer Science A
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F0F4F8] tracking-tight">
              Debug Quest: The Missing Number
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
          Explore a fictional NVIDIA AI chip factory in first person. Walk between five production bays, open glowing debugging terminals, illuminate floor circuits, and assemble the simulated Blackwell-inspired GPU before reaching the exit.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 space-y-1">
            <p className="font-semibold text-[#A3E635]">Walk &amp; Look</p>
            <p className="text-[#9FB0C3]">Move with WASD or Arrow keys. Drag mouse or use Q/E to look around.</p>
          </div>
          <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 space-y-1">
            <p className="font-semibold text-[#38BDF8]">Debug in Java</p>
            <p className="text-[#9FB0C3]">Press F or click any unlocked 3D terminal to inspect, test, and fix code.</p>
          </div>
          <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3.5 space-y-1">
            <p className="font-semibold text-[#F0F4F8]">Build &amp; Escape</p>
            <p className="text-[#9FB0C3]">No timers or penalties. The spy advances only when you solve a zone.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#232B36]">
          <div className="flex items-center gap-2 text-xs text-[#9FB0C3]">
            <Terminal className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <span>Runs locally in your browser · Enter or Space to start</span>
          </div>
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-lg bg-[#76B900] px-5 py-2.5 text-sm font-semibold text-[#0B0E13] hover:bg-[#84CC16] transition-colors"
          >
            {hasSavedProgress ? 'Continue Exploration' : 'Enter 3D Factory'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
