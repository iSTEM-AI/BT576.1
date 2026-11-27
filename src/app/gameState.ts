import { MISSIONS } from '../missions/missionData';
import type { RunSuiteResult } from '../runner/runnerContract';

export type ReflectionStatus = 'pending' | 'saved' | 'discuss' | 'skipped';

export interface MissionLogEntry {
  id: string;
  missionId: number;
  kind: 'predict' | 'test-pass' | 'test-fail' | 'hint' | 'reflect' | 'reset';
  message: string;
  timestamp: string;
}

export interface MissionProgress {
  code: string;
  prediction: string;
  hintsRevealed: number;
  attemptsCount: number;
  practicePassed: boolean;
  completed: boolean;
  solutionRevealed: boolean;
  reflectionText: string;
  reflectionStatus: ReflectionStatus;
  lastRun: RunSuiteResult | null;
}

export interface GameState {
  screen: 'intro' | 'playing';
  currentMissionId: number;
  missions: Record<number, MissionProgress>;
  log: MissionLogEntry[];
  reduceMotion: boolean;
  muted: boolean;
  simplifiedMap: boolean;
  victoryDismissed: boolean;
}

export const STORAGE_KEY = 'debug_quest_missing_number_v1';

export function createInitialMissions(): Record<number, MissionProgress> {
  const map: Record<number, MissionProgress> = {};
  for (const m of MISSIONS) {
    map[m.id] = {
      code: m.starterCode,
      prediction: '',
      hintsRevealed: 0,
      attemptsCount: 0,
      practicePassed: false,
      completed: false,
      solutionRevealed: false,
      reflectionText: '',
      reflectionStatus: 'pending',
      lastRun: null,
    };
  }
  return map;
}

export function createInitialGameState(autostart = false): GameState {
  return {
    screen: autostart ? 'playing' : 'intro',
    currentMissionId: 1,
    missions: createInitialMissions(),
    log: [],
    reduceMotion: false,
    muted: false,
    simplifiedMap: false,
    victoryDismissed: false,
  };
}

export function isMissionUnlocked(state: GameState, missionId: number): boolean {
  if (missionId === 1) return true;
  const prev = state.missions[missionId - 1];
  return Boolean(prev?.completed || state.missions[missionId]?.completed);
}

export function getCompletedCount(state: GameState): number {
  return MISSIONS.filter((m) => state.missions[m.id]?.completed).length;
}

export function isAllMissionsCompleted(state: GameState): boolean {
  return getCompletedCount(state) === MISSIONS.length;
}

export function getSpyStep(state: GameState): number {
  // Spy advances ONLY on completed missions — never on errors, pauses, or hints.
  return getCompletedCount(state);
}

export function formatTimeStamp(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function appendLogEntry(
  state: GameState,
  missionId: number,
  kind: MissionLogEntry['kind'],
  message: string
): MissionLogEntry[] {
  const entry: MissionLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    missionId,
    kind,
    message,
    timestamp: formatTimeStamp(),
  };
  return [entry, ...state.log].slice(0, 40);
}

export function loadGameState(autostart = false): GameState {
  const base = createInitialGameState(autostart);
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const mergedMissions = createInitialMissions();
    if (parsed.missions) {
      for (const m of MISSIONS) {
        const saved = parsed.missions[m.id];
        if (saved && typeof saved.code === 'string') {
          mergedMissions[m.id] = {
            ...mergedMissions[m.id],
            code: saved.code,
            prediction: typeof saved.prediction === 'string' ? saved.prediction : '',
            hintsRevealed: typeof saved.hintsRevealed === 'number' ? saved.hintsRevealed : 0,
            attemptsCount: typeof saved.attemptsCount === 'number' ? saved.attemptsCount : 0,
            practicePassed: Boolean(saved.practicePassed),
            completed: Boolean(saved.completed),
            solutionRevealed: Boolean(saved.solutionRevealed),
            reflectionText: typeof saved.reflectionText === 'string' ? saved.reflectionText : '',
            reflectionStatus: saved.reflectionStatus ?? 'pending',
            lastRun: null,
          };
        }
      }
    }
    const currentId =
      typeof parsed.currentMissionId === 'number' &&
      parsed.currentMissionId >= 1 &&
      parsed.currentMissionId <= MISSIONS.length
        ? parsed.currentMissionId
        : 1;

    return {
      screen: autostart ? 'playing' : parsed.screen === 'playing' ? 'playing' : 'intro',
      currentMissionId: currentId,
      missions: mergedMissions,
      log: Array.isArray(parsed.log) ? parsed.log.slice(0, 40) : [],
      reduceMotion: Boolean(parsed.reduceMotion),
      muted: Boolean(parsed.muted),
      simplifiedMap: Boolean(parsed.simplifiedMap),
      victoryDismissed: Boolean(parsed.victoryDismissed),
    };
  } catch {
    return base;
  }
}

export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSavedGameState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
