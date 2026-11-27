import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  HelpCircle,
  Lock,
  Map as MapIcon,
  Sparkles,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  appendLogEntry,
  clearSavedGameState,
  createInitialGameState,
  getCompletedCount,
  getSpyStep,
  isAllMissionsCompleted,
  isMissionUnlocked,
  loadGameState,
  saveGameState,
  type GameState,
  type ReflectionStatus,
} from './app/gameState';
import { CodeWorkspace } from './components/CodeWorkspace';
import { FactoryMap } from './components/FactoryMap';
import { FactoryViewport3D, type TeleportCommand } from './components/FactoryViewport3D';
import { HelpModal } from './components/HelpModal';
import { IntroModal } from './components/IntroModal';
import { ManualContent, ManualModal } from './components/ManualModal';
import { MissionPanel } from './components/MissionPanel';
import { VictoryModal } from './components/VictoryModal';
import { MISSIONS } from './missions/missionData';
import { runJavaSuite } from './runner/javaRunner';
import { playCue } from './utils/sound';

type TerminalMobileTab = 'code' | 'guide' | 'manual';

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [state, setState] = useState<GameState>(() => loadGameState(autostart));
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalTab, setTerminalTab] = useState<TerminalMobileTab>('code');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [nearbyZone, setNearbyZone] = useState<{ id: number | null; unlocked: boolean }>({
    id: null,
    unlocked: false,
  });
  const [teleportCmd, setTeleportCmd] = useState<TeleportCommand | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [justActivatedId, setJustActivatedId] = useState<number | null>(null);

  const currentMission = useMemo(
    () => MISSIONS.find((m) => m.id === state.currentMissionId) ?? MISSIONS[0],
    [state.currentMissionId]
  );

  const currentProgress = state.missions[currentMission.id];
  const completedCount = getCompletedCount(state);
  const spyStep = getSpyStep(state);
  const allCompleted = isAllMissionsCompleted(state);
  const hasSavedProgress = completedCount > 0 || state.log.length > 0;

  const completedMap = useMemo(() => {
    const rec: Record<number, boolean> = {};
    for (const m of MISSIONS) rec[m.id] = Boolean(state.missions[m.id]?.completed);
    return rec;
  }, [state.missions]);

  const unlockedMap = useMemo(() => {
    const rec: Record<number, boolean> = {};
    for (const m of MISSIONS) rec[m.id] = isMissionUnlocked(state, m.id);
    return rec;
  }, [state]);

  // Sync body state attribute, reduce-motion class, and localStorage
  useEffect(() => {
    saveGameState(state);
    if (typeof document !== 'undefined') {
      document.body.dataset.state =
        state.screen === 'intro' ? 'title' : allCompleted && !state.victoryDismissed ? 'gameover' : 'playing';
      document.documentElement.classList.toggle('reduce-motion', state.reduceMotion);
    }
  }, [state, allCompleted]);

  // Global keyboard shortcuts: Escape closes terminal/modals; H collapses HUD dock when walking
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (manualOpen) setManualOpen(false);
        else if (helpOpen) setHelpOpen(false);
        else if (terminalOpen) setTerminalOpen(false);
      } else if ((e.key === 'h' || e.key === 'H') && state.screen === 'playing' && !terminalOpen && !manualOpen && !helpOpen) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.screen, terminalOpen, manualOpen, helpOpen]);

  const handleStart = useCallback(() => {
    setState((prev) => ({ ...prev, screen: 'playing' }));
  }, []);

  const handleOpenZoneTerminal = useCallback((missionId: number) => {
    setState((prev) => {
      if (!isMissionUnlocked(prev, missionId)) return prev;
      return { ...prev, currentMissionId: missionId };
    });
    setTerminalOpen(true);
    setTerminalTab('code');
  }, []);

  const handleZoneChipClick = useCallback(
    (missionId: number) => {
      if (!isMissionUnlocked(state, missionId)) return;
      setState((prev) => ({ ...prev, currentMissionId: missionId }));
      setTeleportCmd({ zoneId: missionId, nonce: Date.now() });
    },
    [state]
  );

  const handleNearbyChange = useCallback((id: number | null, unlocked: boolean) => {
    setNearbyZone((prev) => (prev.id === id && prev.unlocked === unlocked ? prev : { id, unlocked }));
  }, []);

  const handleCodeChange = useCallback((newCode: string) => {
    setState((prev) => ({
      ...prev,
      missions: {
        ...prev.missions,
        [prev.currentMissionId]: {
          ...prev.missions[prev.currentMissionId],
          code: newCode,
        },
      },
    }));
  }, []);

  const handlePredictionChange = useCallback((text: string) => {
    setState((prev) => ({
      ...prev,
      missions: {
        ...prev.missions,
        [prev.currentMissionId]: {
          ...prev.missions[prev.currentMissionId],
          prediction: text,
        },
      },
    }));
  }, []);

  const executeTests = useCallback(
    (mode: 'practice' | 'final') => {
      const mission = MISSIONS.find((m) => m.id === state.currentMissionId) ?? MISSIONS[0];
      const prog = state.missions[mission.id];
      const cases = mode === 'practice' ? [mission.practiceCase] : mission.finalCases;

      const result = runJavaSuite({
        code: prog.code,
        expectedMethodName: mission.methodName,
        expectedReturnType: mission.returnType,
        expectedParamTypes: mission.paramTypes,
        cases,
        mode,
        captureTrace: mode === 'practice',
      });

      if (result.allPassed) {
        playCue(mode === 'final' ? 'final-pass' : 'practice-pass', state.muted);
        if (mode === 'final') {
          setJustActivatedId(mission.id);
          setTimeout(() => setJustActivatedId(null), 1600);
        }
      } else {
        playCue('needs-work', state.muted);
      }

      setState((prev) => {
        const prevProg = prev.missions[mission.id];
        const newlyCompleted = mode === 'final' && result.allPassed;
        const logMsg = result.compileError
          ? `${mode === 'practice' ? 'Practice' : 'Final'} syntax check: ${result.compileError.message}`
          : result.allPassed
            ? `${mode === 'practice' ? 'Practice test' : 'Final checks'} passed (${result.results.length}/${result.results.length}).`
            : `${mode === 'practice' ? 'Practice test' : 'Final checks'}: ${
                result.results.filter((r) => r.passed).length
              }/${result.results.length} passed.`;

        return {
          ...prev,
          missions: {
            ...prev.missions,
            [mission.id]: {
              ...prevProg,
              attemptsCount: prevProg.attemptsCount + 1,
              practicePassed: prevProg.practicePassed || (mode === 'practice' && result.allPassed),
              completed: prevProg.completed || newlyCompleted,
              lastRun: result,
            },
          },
          log: appendLogEntry(prev, mission.id, result.allPassed ? 'test-pass' : 'test-fail', logMsg),
          victoryDismissed: newlyCompleted && mission.id === 5 ? false : prev.victoryDismissed,
        };
      });
    },
    [state.currentMissionId, state.missions, state.muted]
  );

  const handleResetCode = useCallback(() => {
    setState((prev) => {
      const m = MISSIONS.find((item) => item.id === prev.currentMissionId) ?? MISSIONS[0];
      return {
        ...prev,
        missions: {
          ...prev.missions,
          [m.id]: {
            ...prev.missions[m.id],
            code: m.starterCode,
            lastRun: null,
          },
        },
        log: appendLogEntry(prev, m.id, 'reset', 'Reset code to starter template.'),
      };
    });
  }, []);

  const handleRevealHint = useCallback(() => {
    playCue('hint', state.muted);
    setState((prev) => {
      const m = MISSIONS.find((item) => item.id === prev.currentMissionId) ?? MISSIONS[0];
      const prog = prev.missions[m.id];
      const nextCount = Math.min(prog.hintsRevealed + 1, m.hints.length);
      return {
        ...prev,
        missions: {
          ...prev.missions,
          [m.id]: {
            ...prog,
            hintsRevealed: nextCount,
          },
        },
        log: appendLogEntry(prev, m.id, 'hint', `Viewed Hint ${nextCount}.`),
      };
    });
  }, [state.muted]);

  const handleRevealSolution = useCallback(() => {
    setState((prev) => {
      const m = MISSIONS.find((item) => item.id === prev.currentMissionId) ?? MISSIONS[0];
      return {
        ...prev,
        missions: {
          ...prev.missions,
          [m.id]: {
            ...prev.missions[m.id],
            solutionRevealed: true,
          },
        },
      };
    });
  }, []);

  const handleReflectionChange = useCallback((text: string) => {
    setState((prev) => ({
      ...prev,
      missions: {
        ...prev.missions,
        [prev.currentMissionId]: {
          ...prev.missions[prev.currentMissionId],
          reflectionText: text,
        },
      },
    }));
  }, []);

  const handleSetReflectionStatus = useCallback((status: ReflectionStatus) => {
    setState((prev) => {
      const mId = prev.currentMissionId;
      const msg =
        status === 'saved'
          ? 'Recorded explanation note.'
          : status === 'discuss'
            ? 'Marked explanation for peer/teacher discussion.'
            : 'Skipped explanation for now.';
      return {
        ...prev,
        missions: {
          ...prev.missions,
          [mId]: {
            ...prev.missions[mId],
            reflectionStatus: status,
          },
        },
        log: appendLogEntry(prev, mId, 'reflect', msg),
      };
    });
  }, []);

  const handleClearProgress = useCallback(() => {
    clearSavedGameState();
    setConfirmClear(false);
    setTerminalOpen(false);
    setState((prev) => ({
      ...createInitialGameState(true),
      reduceMotion: prev.reduceMotion,
      muted: prev.muted,
      simplifiedMap: prev.simplifiedMap,
    }));
  }, []);

  const reflectionsCount = MISSIONS.filter(
    (m) => state.missions[m.id]?.reflectionStatus === 'saved'
  ).length;

  const nearbyMission = nearbyZone.id
    ? MISSIONS.find((m) => m.id === nearbyZone.id) ?? null
    : null;

  // Simplified 2D Fallback Mode (accessible 2D schematic + code + guide)
  if (state.screen === 'playing' && state.simplifiedMap) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0E1116] text-[#F0F4F8]">
        <header className="border-b border-[#232B36] bg-[#12171E] px-4 lg:px-6 py-3">
          <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-5 w-5 text-[#76B900]" aria-hidden="true" />
              <span className="font-display text-lg font-bold tracking-tight">
                Debug Quest: Simplified 2D View
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setState((p) => ({ ...p, simplifiedMap: false }))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#76B900] px-3 py-1.5 text-xs font-semibold text-[#0B0E13] hover:bg-[#84CC16]"
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Return to 3D Factory
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3340] bg-[#161B22] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1]"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                Help
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-[1440px] p-4 lg:p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4">
              <FactoryMap
                state={state}
                onSelectMission={(id) => setState((p) => ({ ...p, currentMissionId: id }))}
                justActivatedMissionId={justActivatedId}
              />
            </div>
            <div className="lg:col-span-5">
              <CodeWorkspace
                mission={currentMission}
                progress={currentProgress}
                onCodeChange={handleCodeChange}
                onPredictionChange={handlePredictionChange}
                onRunPractice={() => executeTests('practice')}
                onRunFinal={() => executeTests('final')}
                onResetCode={handleResetCode}
                onOpenManual={() => setManualOpen(true)}
                onNextMission={() => {
                  if (currentMission.id < MISSIONS.length) {
                    setState((p) => ({ ...p, currentMissionId: currentMission.id + 1 }));
                  }
                }}
              />
            </div>
            <div className="lg:col-span-3">
              <MissionPanel
                mission={currentMission}
                progress={currentProgress}
                completedCount={completedCount}
                totalMissions={MISSIONS.length}
                logEntries={state.log}
                onRevealHint={handleRevealHint}
                onRevealSolution={handleRevealSolution}
                onReflectionChange={handleReflectionChange}
                onSetReflectionStatus={handleSetReflectionStatus}
              />
            </div>
          </div>
        </main>

        {manualOpen && (
          <ManualModal
            mission={currentMission}
            currentCode={currentProgress.code}
            onClose={() => setManualOpen(false)}
          />
        )}
        {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
        {allCompleted && !state.victoryDismissed && (
          <VictoryModal
            completedCount={completedCount}
            reflectionsCount={reflectionsCount}
            onRevisit={() => setState((p) => ({ ...p, victoryDismissed: true }))}
            onRestart={handleClearProgress}
          />
        )}
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0B0F15] text-[#F0F4F8]">
      {/* Full-Bleed 3D First-Person Factory World */}
      <FactoryViewport3D
        isPlaying={state.screen === 'playing'}
        terminalOpen={terminalOpen || manualOpen || helpOpen || (allCompleted && !state.victoryDismissed)}
        reduceMotion={state.reduceMotion}
        completedMissions={completedMap}
        unlockedMissions={unlockedMap}
        currentMissionId={state.currentMissionId}
        teleportCmd={teleportCmd}
        dockCollapsed={dockCollapsed}
        onOpenZoneTerminal={handleOpenZoneTerminal}
        onReachExit={() => setState((p) => ({ ...p, victoryDismissed: false }))}
        onNearbyZoneChange={handleNearbyChange}
      />

      {/* Title Screen Overlay */}
      {state.screen === 'intro' && (
        <IntroModal onStart={handleStart} hasSavedProgress={hasSavedProgress} />
      )}

      {/* Playing 3D HUD (Zero backdrop-filter; >85% center viewport unobstructed) */}
      {state.screen === 'playing' && !terminalOpen && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4">
          {/* Top-Left Compact World HUD Readout */}
          <div className="flex items-start justify-between gap-4">
            <div className="pointer-events-auto rounded-xl border border-[#2A3340] bg-[#0E1116]/92 px-4 py-2.5 space-y-0.5">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#76B900]" aria-hidden="true" />
                <span className="font-display text-sm font-bold tracking-tight text-[#F0F4F8]">
                  Debug Quest · 3D Factory
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1] tabular-nums">
                <span className="text-[#A3E635] font-semibold">
                  GPU: {completedCount}/5 Modules
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#FCD34D]">
                  Spy (Catwalk): {spyStep}/5
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#9FB0C3]">
                  {allCompleted ? 'Exit Door Open North' : `Active: Zone ${currentMission.id}`}
                </span>
              </div>
            </div>
          </div>

          {/* Center-Bottom Proximity Prompt + Collapsible Unified Bottom Control Dock */}
          <div className="flex flex-col items-center gap-2.5">
            {nearbyMission && (
              <div className="pointer-events-auto">
                {nearbyZone.unlocked ? (
                  <button
                    type="button"
                    onClick={() => handleOpenZoneTerminal(nearbyMission.id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#76B900] bg-[#10180F]/95 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#D9F99D] hover:bg-[#192816] transition-colors shadow-lg whitespace-nowrap"
                  >
                    <Terminal className="h-4 w-4 text-[#84CC16]" aria-hidden="true" />
                    [F] Open Zone {nearbyMission.id} Terminal
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#F59E0B]/50 bg-[#18140F]/95 px-3.5 py-2 text-xs font-medium text-[#FCD34D]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Zone {nearbyMission.id} Locked — Complete Mission {nearbyMission.id - 1} first
                  </div>
                )}
              </div>
            )}

            {/* Collapse / Expand Dock Toggle */}
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-[#2A3340] bg-[#0E1116]/92 px-3 py-1 text-[11px] font-medium text-[#9FB0C3] hover:text-[#F0F4F8]"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Show Controls [H]
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  Hide Controls [H]
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="pointer-events-auto w-full max-w-[960px] rounded-xl border border-[#2A3340] bg-[#0E1116]/94 p-2 sm:p-2.5 space-y-1.5 sm:space-y-2 shadow-2xl">
                {/* Zone Quick-Walk & Terminal Launch Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Zone quick-travel">
                    {MISSIONS.map((m) => {
                      const unlocked = unlockedMap[m.id];
                      const done = completedMap[m.id];
                      const isCurrent = state.currentMissionId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => handleZoneChipClick(m.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            isCurrent
                              ? 'border-[#38BDF8] bg-[#1A2433] text-[#F0F4F8]'
                              : unlocked
                                ? 'border-[#2A3340] bg-[#161B22] text-[#CBD5E1] hover:bg-[#1E2530]'
                                : 'border-[#1E2530] bg-[#0B0E13] text-[#64748B] cursor-not-allowed'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#76B900]" aria-hidden="true" />
                          ) : !unlocked ? (
                            <Lock className="h-3 w-3 text-[#64748B]" aria-hidden="true" />
                          ) : null}
                          <span>
                            {m.id}. {m.zoneName.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenZoneTerminal(state.currentMissionId)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#76B900] px-3.5 py-1.5 text-xs font-semibold text-[#0B0E13] hover:bg-[#84CC16] transition-colors whitespace-nowrap"
                  >
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Zone {state.currentMissionId} Terminal
                  </button>
                </div>

                {/* Utility & Accessibility Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#232B36] pt-2 text-[11px] text-[#9FB0C3]">
                  <span className="hidden sm:inline">
                    WASD / Arrows move · Drag or Q/E look · Click console or press F to code
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setManualOpen(true)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2A3340] bg-[#161B22] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:bg-[#1E2530]"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                      Manual
                    </button>
                    <button
                      type="button"
                      onClick={() => setState((p) => ({ ...p, simplifiedMap: true }))}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2A3340] bg-[#161B22] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:bg-[#1E2530]"
                    >
                      <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      2D Map
                    </button>
                    <button
                      type="button"
                      onClick={() => setState((p) => ({ ...p, reduceMotion: !p.reduceMotion }))}
                      aria-pressed={state.reduceMotion}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                        state.reduceMotion
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#E0F2FE]'
                          : 'border-[#2A3340] bg-[#161B22] text-[#CBD5E1]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {state.reduceMotion ? 'Motion Reduced' : 'Reduce Motion'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setState((p) => ({ ...p, muted: !p.muted }))}
                      aria-pressed={state.muted}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2A3340] bg-[#161B22] px-2.5 py-1 text-xs font-medium text-[#CBD5E1]"
                    >
                      {state.muted ? (
                        <VolumeX className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {state.muted ? 'Muted' : 'Sound'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHelpOpen(true)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2A3340] bg-[#161B22] px-2.5 py-1 text-xs font-medium text-[#CBD5E1]"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                      Help
                    </button>
                    {confirmClear ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/50 bg-[#1B1815] px-2 py-1 text-xs">
                        <button
                          type="button"
                          onClick={handleClearProgress}
                          className="font-semibold text-[#FDE68A] underline"
                        >
                          Confirm Clear
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClear(false)}
                          className="text-[#9FB0C3]"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#2A3340] bg-[#161B22] px-2.5 py-1 text-xs font-medium text-[#9FB0C3] hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* In-World 3D Coding Terminal Modal Overlay */}
      {state.screen === 'playing' && terminalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Zone ${currentMission.id} Coding Terminal`}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#090C11]/82 p-3 lg:p-6"
        >
          <div className="flex h-full max-h-[860px] w-full max-w-[1220px] flex-col rounded-2xl border border-[#2A3340] bg-[#0E1116] overflow-hidden shadow-2xl">
            {/* Terminal Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232B36] bg-[#12171E] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Terminal className="h-5 w-5 text-[#76B900]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-[#F0F4F8]">
                    Zone {currentMission.id} Terminal · {currentMission.zoneName}
                  </h2>
                  <p className="text-xs text-[#9FB0C3]">
                    {completedCount}/5 Modules Online · Changes immediately illuminate the 3D factory
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTerminalOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#76B900] px-3.5 py-1.5 text-xs font-semibold text-[#0B0E13] hover:bg-[#84CC16] transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Return to 3D Factory (Esc)
                </button>
              </div>
            </div>

            {/* Mobile Sub-tabs inside Terminal */}
            <div className="lg:hidden flex border-b border-[#232B36] bg-[#12171E] px-3 py-2 gap-2">
              {(['code', 'guide', 'manual'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTerminalTab(tab)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold capitalize ${
                    terminalTab === tab
                      ? 'bg-[#76B900] text-[#0B0E13]'
                      : 'bg-[#161B22] text-[#CBD5E1] border border-[#2A3340]'
                  }`}
                >
                  {tab === 'code' ? 'Code' : tab === 'guide' ? 'Hints & Log' : 'Manual'}
                </button>
              ))}
            </div>

            {/* Terminal Body: CodeWorkspace + MissionPanel */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className={`lg:col-span-8 ${terminalTab === 'code' ? 'block' : 'hidden lg:block'}`}>
                  <CodeWorkspace
                    mission={currentMission}
                    progress={currentProgress}
                    onCodeChange={handleCodeChange}
                    onPredictionChange={handlePredictionChange}
                    onRunPractice={() => executeTests('practice')}
                    onRunFinal={() => executeTests('final')}
                    onResetCode={handleResetCode}
                    onOpenManual={() => setManualOpen(true)}
                    onNextMission={() => {
                      if (currentMission.id < MISSIONS.length) {
                        const nextId = currentMission.id + 1;
                        setState((p) => ({ ...p, currentMissionId: nextId }));
                        setTeleportCmd({ zoneId: nextId, nonce: Date.now() });
                      }
                    }}
                  />
                </div>
                <div className={`lg:col-span-4 ${terminalTab === 'guide' ? 'block' : 'hidden lg:block'}`}>
                  <MissionPanel
                    mission={currentMission}
                    progress={currentProgress}
                    completedCount={completedCount}
                    totalMissions={MISSIONS.length}
                    logEntries={state.log}
                    onRevealHint={handleRevealHint}
                    onRevealSolution={handleRevealSolution}
                    onReflectionChange={handleReflectionChange}
                    onSetReflectionStatus={handleSetReflectionStatus}
                  />
                </div>
                {terminalTab === 'manual' && (
                  <div className="lg:hidden">
                    <ManualContent mission={currentMission} currentCode={currentProgress.code} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {manualOpen && (
        <ManualModal
          mission={currentMission}
          currentCode={currentProgress.code}
          onClose={() => setManualOpen(false)}
        />
      )}

      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}

      {state.screen === 'playing' && allCompleted && !state.victoryDismissed && (
        <VictoryModal
          completedCount={completedCount}
          reflectionsCount={reflectionsCount}
          onRevisit={() => {
            setState((p) => ({ ...p, victoryDismissed: true }));
          }}
          onRestart={handleClearProgress}
        />
      )}
    </div>
  );
}
