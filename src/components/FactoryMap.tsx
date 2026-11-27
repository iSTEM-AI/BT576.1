import { CheckCircle2, Lock, Play, ShieldAlert } from 'lucide-react';
import type { GameState } from '../app/gameState';
import { getCompletedCount, getSpyStep, isMissionUnlocked } from '../app/gameState';
import { MISSIONS } from '../missions/missionData';

interface FactoryMapProps {
  state: GameState;
  onSelectMission: (missionId: number) => void;
  justActivatedMissionId: number | null;
}

interface ZoneCoord {
  id: number;
  x: number;
  y: number;
  shortLabel: string;
  moduleName: string;
}

const ZONE_COORDS: ZoneCoord[] = [
  { id: 1, x: 135, y: 155, shortLabel: '1. Circuit Bay', moduleName: 'Power Bus' },
  { id: 2, x: 545, y: 155, shortLabel: '2. Cooling Control', moduleName: 'Thermal Shroud' },
  { id: 3, x: 135, y: 390, shortLabel: '3. Core Workshop', moduleName: 'Compute Cores' },
  { id: 4, x: 545, y: 390, shortLabel: '4. Data Router', moduleName: 'Signal Bridge' },
  { id: 5, x: 340, y: 470, shortLabel: '5. Final Assembly', moduleName: 'Checksum Die' },
];

const SPY_WAYPOINTS = [
  { x: 90, y: 52, label: 'Facility Perimeter' },
  { x: 205, y: 52, label: 'Outer Atrium' },
  { x: 340, y: 52, label: 'Thermal Catwalk' },
  { x: 475, y: 52, label: 'Assembly Balcony' },
  { x: 590, y: 52, label: 'Signal Bridge' },
  { x: 645, y: 112, label: 'Demo Overlook' },
];

export function FactoryMap({
  state,
  onSelectMission,
  justActivatedMissionId,
}: FactoryMapProps) {
  const completedCount = getCompletedCount(state);
  const spyStep = getSpyStep(state);
  const spyPos = SPY_WAYPOINTS[Math.min(spyStep, SPY_WAYPOINTS.length - 1)];

  const m1Done = state.missions[1]?.completed;
  const m2Done = state.missions[2]?.completed;
  const m3Done = state.missions[3]?.completed;
  const m4Done = state.missions[4]?.completed;
  const m5Done = state.missions[5]?.completed;

  return (
    <section
      aria-label="Fictional AI chip factory map"
      className="flex flex-col rounded-xl border border-[#2A3340] bg-[#161B22] p-4 h-full"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#232B36]">
        <div>
          <h2 className="text-base font-semibold text-[#F0F4F8]">
            Factory Floor &amp; Chip Assembly
          </h2>
          <p className="text-xs text-[#9FB0C3]">
            Fictional training facility · {completedCount} of 5 modules online
          </p>
        </div>
        <span className="text-xs font-mono text-[#A3E635] tabular-nums">
          GPU Assembly: {Math.round((completedCount / 5) * 100)}%
        </span>
      </div>

      {state.simplifiedMap ? (
        <div
          data-testid="simplified-factory-map"
          className="mt-3 space-y-2.5 flex-1"
        >
          <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#CBD5E1]">
                Specter Route (Narrative Indicator)
              </span>
              <span className="font-mono text-[#F59E0B] tabular-nums">
                Checkpoint {spyStep} / 5 · {spyPos.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#9FB0C3]">
              Advances only when a mission is completed—never on errors, pauses, or hints.
            </p>
          </div>

          <div className="rounded-lg border border-[#2A3340] bg-[#0E1116] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#F0F4F8]">
                Central Blackwell-Inspired GPU Assembly
              </span>
              <span className="font-mono text-[#38BDF8] tabular-nums">
                {completedCount}/5 Modules
              </span>
            </div>
            <p className="mt-1 text-xs text-[#9FB0C3]">
              {m5Done
                ? 'All 5 modules connected. Facility exit is open.'
                : 'Complete each zone mission to illuminate circuits and attach modules.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-3 relative rounded-lg border border-[#232B36] bg-[#0E1116] overflow-hidden">
          <svg
            viewBox="0 0 680 540"
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`Isometric factory map showing 5 production zones, ${completedCount} completed GPU modules, and narrative spy at ${spyPos.label}`}
            data-testid="isometric-factory-svg"
          >
            <defs>
              <pattern id="isoGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="#1A222D"
                  strokeWidth="1"
                />
              </pattern>
              <linearGradient id="pcbBase" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1B2430" />
                <stop offset="100%" stopColor="#11161E" />
              </linearGradient>
            </defs>

            {/* Isometric tech floor */}
            <rect width="680" height="540" fill="url(#isoGrid)" />

            {/* Spy Separate Upper Catwalk (Specter Corridor) */}
            <g aria-label="Spy narrative route">
              <rect
                x="60"
                y="24"
                width="600"
                height="48"
                rx="6"
                fill="#141921"
                stroke="#2A3340"
                strokeWidth="1"
              />
              <text x="74" y="39" fill="#9FB0C3" fontSize="10" fontWeight="600">
                SPECTER CATWALK (STORY ROUTE — NO TIMER)
              </text>
              <line
                x1="90"
                y1="54"
                x2="590"
                y2="54"
                stroke="#2D3748"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <line
                x1="90"
                y1="54"
                x2={Math.min(spyPos.x, 590)}
                y2="54"
                stroke="#F59E0B"
                strokeWidth="2"
              />
              {SPY_WAYPOINTS.slice(0, 5).map((wp, idx) => (
                <g key={wp.label}>
                  <circle
                    cx={wp.x}
                    cy={wp.y}
                    r="4"
                    fill={idx <= spyStep ? '#F59E0B' : '#1E2530'}
                    stroke="#F59E0B"
                    strokeWidth="1.2"
                  />
                </g>
              ))}
              {/* Spy Silhouette */}
              <g
                transform={`translate(${spyPos.x}, ${spyPos.y - 4})`}
                className="transition-transform duration-500"
              >
                <circle cx="0" cy="-8" r="4.5" fill="#F59E0B" />
                <path d="M -5 4 L 0 -3 L 5 4 Z" fill="#F59E0B" />
                <title>{`Spy narrative position: ${spyPos.label}`}</title>
              </g>
              {/* Demo Room Endpoint */}
              <rect
                x="606"
                y="84"
                width="60"
                height="46"
                rx="4"
                fill="#161B22"
                stroke={m5Done ? '#F59E0B' : '#2A3340'}
                strokeWidth="1.2"
              />
              <text x="636" y="104" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontWeight="600">
                DEMO
              </text>
              <text x="636" y="116" textAnchor="middle" fill="#9FB0C3" fontSize="8">
                ROOM
              </text>
            </g>

            {/* Circuit Traces from Zones to Central GPU Assembly (340, 275) */}
            {/* Trace 1 -> GPU */}
            <path
              d="M 195 160 L 250 160 L 285 225"
              fill="none"
              stroke={m1Done ? '#76B900' : '#26303D'}
              strokeWidth={m1Done ? 3 : 2}
              className={m1Done && !state.reduceMotion ? 'animate-circuit-flow' : ''}
            />
            {/* Trace 2 -> GPU */}
            <path
              d="M 485 160 L 430 160 L 395 225"
              fill="none"
              stroke={m2Done ? '#38BDF8' : '#26303D'}
              strokeWidth={m2Done ? 3 : 2}
              className={m2Done && !state.reduceMotion ? 'animate-circuit-flow' : ''}
            />
            {/* Trace 3 -> GPU */}
            <path
              d="M 195 385 L 250 385 L 285 320"
              fill="none"
              stroke={m3Done ? '#76B900' : '#26303D'}
              strokeWidth={m3Done ? 3 : 2}
              className={m3Done && !state.reduceMotion ? 'animate-circuit-flow' : ''}
            />
            {/* Trace 4 -> GPU */}
            <path
              d="M 485 385 L 430 385 L 395 320"
              fill="none"
              stroke={m4Done ? '#38BDF8' : '#26303D'}
              strokeWidth={m4Done ? 3 : 2}
              className={m4Done && !state.reduceMotion ? 'animate-circuit-flow' : ''}
            />
            {/* Trace 5 -> GPU */}
            <path
              d="M 340 432 L 340 345"
              fill="none"
              stroke={m5Done ? '#76B900' : '#26303D'}
              strokeWidth={m5Done ? 3.5 : 2}
              className={m5Done && !state.reduceMotion ? 'animate-circuit-flow' : ''}
            />

            {/* Zone Doors along connecting corridors */}
            <rect
              x="236"
              y="153"
              width="12"
              height="14"
              rx="2"
              fill={m1Done ? '#76B900' : '#334155'}
              stroke="#0E1116"
              strokeWidth="1.5"
            />
            <rect
              x="432"
              y="153"
              width="12"
              height="14"
              rx="2"
              fill={m2Done ? '#38BDF8' : '#334155'}
              stroke="#0E1116"
              strokeWidth="1.5"
            />
            <rect
              x="236"
              y="378"
              width="12"
              height="14"
              rx="2"
              fill={m3Done ? '#76B900' : '#334155'}
              stroke="#0E1116"
              strokeWidth="1.5"
            />
            <rect
              x="432"
              y="378"
              width="12"
              height="14"
              rx="2"
              fill={m4Done ? '#38BDF8' : '#334155'}
              stroke="#0E1116"
              strokeWidth="1.5"
            />

            {/* Central Blackwell-Inspired Stylized GPU Assembly Platform */}
            <g transform="translate(340, 275)" aria-label="Central GPU Assembly">
              {/* Isometric Platform Base */}
              <polygon
                points="0,-68 104,-14 0,40 -104,-14"
                fill="url(#pcbBase)"
                stroke={m5Done ? '#76B900' : '#334155'}
                strokeWidth={m5Done ? 2 : 1.5}
              />
              <polygon
                points="-104,-14 0,40 0,56 -104,2"
                fill="#10151C"
                stroke="#26303D"
                strokeWidth="1"
              />
              <polygon
                points="104,-14 0,40 0,56 104,2"
                fill="#141B24"
                stroke="#26303D"
                strokeWidth="1"
              />

              {/* Layer 1: Power substrate (Mission 1) */}
              <polygon
                points="0,-52 76,-14 0,24 -76,-14"
                fill={m1Done ? '#1E3311' : '#161C24'}
                stroke={m1Done ? '#76B900' : '#2D3748'}
                strokeWidth="1.5"
              />

              {/* Layer 2: Cooling frame (Mission 2) */}
              {m2Done && (
                <polygon
                  points="0,-46 66,-14 0,18 -66,-14"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2"
                />
              )}

              {/* Layer 3: Dual Compute Core Chiplets (Mission 3) */}
              <g>
                <polygon
                  points="-18,-28 4,-17 -18,-6 -40,-17"
                  fill={m3Done ? '#76B900' : '#1E2631'}
                  stroke={m3Done ? '#BEF264' : '#334155'}
                  strokeWidth="1"
                />
                <polygon
                  points="18,-28 40,-17 18,-6 -4,-17"
                  fill={m3Done ? '#76B900' : '#1E2631'}
                  stroke={m3Done ? '#BEF264' : '#334155'}
                  strokeWidth="1"
                />
              </g>

              {/* Layer 4: High-Speed Interconnect Bridge (Mission 4) */}
              <line
                x1="-14"
                y1="-17"
                x2="14"
                y2="-17"
                stroke={m4Done ? '#38BDF8' : '#2D3748'}
                strokeWidth={m4Done ? 3 : 1.5}
              />

              {/* Layer 5: Top Blackwell-inspired Shroud & Checksum Seal (Mission 5) */}
              {m5Done && (
                <polygon
                  points="0,-38 48,-14 0,10 -48,-14"
                  fill="#76B900"
                  fillOpacity="0.22"
                  stroke="#A3E635"
                  strokeWidth="1.5"
                />
              )}

              <text
                x="0"
                y="72"
                textAnchor="middle"
                fill="#F0F4F8"
                fontSize="11"
                fontWeight="600"
              >
                SIMULATED GPU ASSEMBLY ({completedCount}/5)
              </text>
            </g>

            {/* Facility Exit Door (bottom right) */}
            <g transform="translate(560, 468)">
              <rect
                x="-46"
                y="-18"
                width="92"
                height="36"
                rx="4"
                fill={m5Done ? '#14260D' : '#161B22'}
                stroke={m5Done ? '#76B900' : '#334155'}
                strokeWidth="1.5"
              />
              <text
                x="0"
                y="-1"
                textAnchor="middle"
                fill={m5Done ? '#A3E635' : '#9FB0C3'}
                fontSize="10"
                fontWeight="700"
              >
                {m5Done ? 'EXIT OPEN' : 'EXIT LOCKED'}
              </text>
              <text
                x="0"
                y="11"
                textAnchor="middle"
                fill="#9FB0C3"
                fontSize="8.5"
              >
                {m5Done ? 'Route Clear' : 'Needs 5/5'}
              </text>
            </g>

            {/* Route from Zone 5 to Exit */}
            <path
              d="M 418 470 L 514 470"
              fill="none"
              stroke={m5Done ? '#76B900' : '#26303D'}
              strokeWidth={m5Done ? 3 : 1.8}
              strokeDasharray={m5Done ? 'none' : '4 4'}
            />

            {/* 5 Isometric Production Zone Nodes */}
            {ZONE_COORDS.map((zone) => {
              const progress = state.missions[zone.id];
              const unlocked = isMissionUnlocked(state, zone.id);
              const isCurrent = state.currentMissionId === zone.id;
              const done = progress?.completed;
              const isJustActivated = justActivatedMissionId === zone.id;

              const strokeColor = done
                ? '#76B900'
                : isCurrent
                  ? '#38BDF8'
                  : unlocked
                    ? '#475569'
                    : '#26303D';

              const fillColor = isCurrent ? '#1A2433' : '#141922';

              return (
                <g
                  key={zone.id}
                  transform={`translate(${zone.x}, ${zone.y})`}
                  onClick={() => unlocked && onSelectMission(zone.id)}
                  style={{ cursor: unlocked ? 'pointer' : 'not-allowed' }}
                  opacity={unlocked ? 1 : 0.55}
                >
                  {/* Isometric room base */}
                  <polygon
                    points="0,-46 78,-12 0,24 -78,-12"
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={isCurrent || isJustActivated ? 2.5 : 1.5}
                  />
                  <polygon
                    points="-78,-12 0,24 0,34 -78,-2"
                    fill="#0C1016"
                    stroke={strokeColor}
                    strokeWidth="1"
                  />
                  <polygon
                    points="78,-12 0,24 0,34 78,-2"
                    fill="#11161F"
                    stroke={strokeColor}
                    strokeWidth="1"
                  />

                  {/* Zone-specific visual cue inside isometric room */}
                  {zone.id === 1 && (
                    <g transform="translate(-26, -18)">
                      {[0, 1, 2].map((tileIdx) => {
                        const lit = done || tileIdx < 2;
                        return (
                          <rect
                            key={tileIdx}
                            x={tileIdx * 19}
                            y="0"
                            width="14"
                            height="10"
                            rx="2"
                            fill={lit ? '#76B900' : '#1E293B'}
                            stroke={lit ? '#BEF264' : '#475569'}
                            strokeWidth="1"
                          />
                        );
                      })}
                    </g>
                  )}

                  {zone.id === 2 && (
                    <g transform="translate(0, -14)">
                      <rect
                        x="-36"
                        y="-7"
                        width="72"
                        height="14"
                        rx="3"
                        fill={done ? '#142B18' : '#2B1F11'}
                        stroke={done ? '#76B900' : '#F59E0B'}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        fill={done ? '#A3E635' : '#FCD34D'}
                        fontSize="7.5"
                        fontWeight="700"
                      >
                        {done ? 'READY' : 'NEEDS CHECK'}
                      </text>
                    </g>
                  )}

                  {zone.id === 3 && (
                    <g transform="translate(-28, -18)">
                      {[1, 0, 1].map((bit, idx) => (
                        <g key={idx} transform={`translate(${idx * 20}, 0)`}>
                          <rect
                            x="0"
                            y="0"
                            width="16"
                            height="12"
                            rx="2"
                            fill={done && bit === 1 ? '#76B900' : '#1E293B'}
                            stroke={bit === 1 ? '#38BDF8' : '#475569'}
                            strokeWidth="1"
                          />
                          <text
                            x="8"
                            y="9"
                            textAnchor="middle"
                            fill="#F0F4F8"
                            fontSize="8"
                            fontWeight="600"
                          >
                            {bit}
                          </text>
                        </g>
                      ))}
                    </g>
                  )}

                  {zone.id === 4 && (
                    <g transform="translate(-32, -16)">
                      <line x1="0" y1="4" x2="64" y2="4" stroke="#38BDF8" strokeWidth="1.5" />
                      <circle cx="14" cy="4" r="3.5" fill={done ? '#76B900' : '#38BDF8'} />
                      <circle cx="32" cy="4" r="3.5" fill={done ? '#76B900' : '#38BDF8'} />
                      <rect
                        x="46"
                        y="-2"
                        width="16"
                        height="11"
                        rx="2"
                        fill="#1E293B"
                        stroke="#F59E0B"
                        strokeWidth="1"
                      />
                    </g>
                  )}

                  {zone.id === 5 && (
                    <g transform="translate(-34, -18)">
                      {[0, 1, 2, 3, 4].map((seg) => (
                        <rect
                          key={seg}
                          x={seg * 14}
                          y="0"
                          width="11"
                          height="10"
                          rx="1.5"
                          fill={done ? '#76B900' : '#1E293B'}
                          stroke={done ? '#BEF264' : '#38BDF8'}
                          strokeWidth="1"
                        />
                      ))}
                    </g>
                  )}

                  {/* Text label below node */}
                  <text
                    x="0"
                    y="48"
                    textAnchor="middle"
                    fill="#F0F4F8"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {zone.shortLabel}
                  </text>
                  <text
                    x="0"
                    y="60"
                    textAnchor="middle"
                    fill={done ? '#A3E635' : unlocked ? '#38BDF8' : '#64748B'}
                    fontSize="9"
                    fontWeight="600"
                  >
                    {done ? 'ONLINE' : isCurrent ? 'ACTIVE' : unlocked ? 'OPEN' : 'LOCKED'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Keyboard-Accessible Mission Zone Selector (works in both Isometric & Simplified modes) */}
      <div className="mt-3 space-y-1.5" role="list" aria-label="Production zone navigation">
        {MISSIONS.map((m) => {
          const unlocked = isMissionUnlocked(state, m.id);
          const done = state.missions[m.id]?.completed;
          const isCurrent = state.currentMissionId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              disabled={!unlocked}
              onClick={() => onSelectMission(m.id)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`w-full flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                isCurrent
                  ? 'border-[#38BDF8] bg-[#1A2433] text-[#F0F4F8]'
                  : unlocked
                    ? 'border-[#2A3340] bg-[#12171E] text-[#CBD5E1] hover:border-[#475569] hover:bg-[#19202B]'
                    : 'border-[#1E2530] bg-[#0E1116] text-[#64748B] cursor-not-allowed'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">
                  {m.id}. {m.zoneName}
                </div>
                <div className="text-[11px] text-[#9FB0C3] truncate">{m.title}</div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium shrink-0 whitespace-nowrap">
                {done ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#76B900]" aria-hidden="true" />
                    <span className="text-[#A3E635]">Complete</span>
                  </>
                ) : isCurrent ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                    <span className="text-[#38BDF8]">Current</span>
                  </>
                ) : unlocked ? (
                  <span className="text-[#CBD5E1]">Open</span>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    <span>Locked</span>
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-2.5 border-t border-[#232B36] flex items-start gap-2 text-[11px] text-[#9FB0C3]">
        <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Fictional educational setting. The spy advances only when you finish a mission—never for pauses, hints, or test errors.
        </span>
      </div>
    </section>
  );
}
