export interface AABB2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface ZoneLayoutSpec {
  id: number;
  name: string;
  bayCenter: { x: number; z: number };
  consolePos: { x: number; z: number };
  consoleYaw: number;
  doorPos: { x: number; z: number };
  corridorAngle: number;
}

export const PLAYER_RADIUS = 0.55;
export const PLAYER_EYE_HEIGHT = 1.68;
export const CONSOLE_INTERACT_RANGE = 4.2;

// Player spawns in the open south-east quadrant of the central rotunda facing the Central GPU Assembly & Zone 1
export const PLAYER_SPAWN = {
  x: 0,
  z: 7.2,
  yaw: 0, // Looking toward -Z (Central GPU at 0,0 and Zone 5 / Exit beyond, or we place Zone 1 ahead-left!)
};

// 5 Radial Zones + Exit around the Central GPU Assembly (0, 0)
// Angles arranged cleanly around the rotunda so every corridor is >= 5m wide and clearly visible
export const ZONE_LAYOUTS: ZoneLayoutSpec[] = [
  {
    id: 1,
    name: 'Circuit Activation Bay',
    bayCenter: { x: -13.5, z: -7.5 },
    consolePos: { x: -12.8, z: -7.2 },
    consoleYaw: Math.atan2(12.8, 7.2),
    doorPos: { x: -9.0, z: -5.0 },
    corridorAngle: Math.atan2(-7.5, -13.5),
  },
  {
    id: 2,
    name: 'Cooling Control',
    bayCenter: { x: 13.5, z: -7.5 },
    consolePos: { x: 12.8, z: -7.2 },
    consoleYaw: Math.atan2(-12.8, 7.2),
    doorPos: { x: 9.0, z: -5.0 },
    corridorAngle: Math.atan2(-7.5, 13.5),
  },
  {
    id: 3,
    name: 'Compute Core Workshop',
    bayCenter: { x: -14.5, z: 5.5 },
    consolePos: { x: -13.5, z: 5.2 },
    consoleYaw: Math.atan2(13.5, -5.2),
    doorPos: { x: -9.6, z: 3.6 },
    corridorAngle: Math.atan2(5.5, -14.5),
  },
  {
    id: 4,
    name: 'Data Routing Lab',
    bayCenter: { x: 14.5, z: 5.5 },
    consolePos: { x: 13.5, z: 5.2 },
    consoleYaw: Math.atan2(-13.5, -5.2),
    doorPos: { x: 9.6, z: 3.6 },
    corridorAngle: Math.atan2(5.5, 14.5),
  },
  {
    id: 5,
    name: 'Final Assembly',
    bayCenter: { x: 0, z: -15.5 },
    consolePos: { x: 2.2, z: -14.5 },
    consoleYaw: Math.atan2(-2.2, 14.5),
    doorPos: { x: 0, z: -20.5 }, // Exit Blast Door directly behind Zone 5
    corridorAngle: -Math.PI / 2,
  },
];

export const EXIT_TARGET = { x: 0, z: -23.5 };

export function buildStaticColliders(exitOpen: boolean): AABB2D[] {
  const boxes: AABB2D[] = [
    // Central GPU Assembly Pedestal (radius ~2.7m)
    { minX: -2.7, maxX: 2.7, minZ: -2.7, maxZ: 2.7, label: 'gpu-pedestal' },

    // Outer perimeter containment walls around the facility (-21..21 X, -25..13 Z)
    { minX: -22, maxX: 22, minZ: 12.2, maxZ: 13.5, label: 'south-wall' },
    { minX: -22, maxX: -20.2, minZ: -22, maxZ: 13.5, label: 'west-wall' },
    { minX: 20.2, maxX: 22, minZ: -22, maxZ: 13.5, label: 'east-wall' },

    // North perimeter flanking walls leaving the Exit Corridor (-3.2..3.2) open when exitOpen
    { minX: -22, maxX: -3.4, minZ: -21.5, maxZ: -20.0, label: 'north-west-wall' },
    { minX: 3.4, maxX: 22, minZ: -21.5, maxZ: -20.0, label: 'north-east-wall' },

    // Exit alcove side walls & back wall
    { minX: -4.2, maxX: -3.2, minZ: -26.0, maxZ: -20.0, label: 'exit-left-wall' },
    { minX: 3.2, maxX: 4.2, minZ: -26.0, maxZ: -20.0, label: 'exit-right-wall' },
    { minX: -4.2, maxX: 4.2, minZ: -26.5, maxZ: -25.4, label: 'exit-back-wall' },
  ];

  // Structural columns positioned well away from spawn and corridor paths
  const pillars: [number, number][] = [
    [-7.5, -12.0],
    [7.5, -12.0],
    [-8.0, 9.5],
    [8.0, 9.5],
  ];
  for (const [px, pz] of pillars) {
    boxes.push({
      minX: px - 0.75,
      maxX: px + 0.75,
      minZ: pz - 0.75,
      maxZ: pz + 0.75,
      label: 'pillar',
    });
  }

  // Exit blast door collider when locked
  if (!exitOpen) {
    boxes.push({
      minX: -3.4,
      maxX: 3.4,
      minZ: -21.0,
      maxZ: -20.0,
      label: 'exit-door-closed',
    });
  }

  return boxes;
}

export function resolvePlayerMovement(
  x: number,
  z: number,
  dx: number,
  dz: number,
  colliders: AABB2D[],
  radius = PLAYER_RADIUS
): { x: number; z: number } {
  const totalDist = Math.hypot(dx, dz);
  const maxStep = Math.max(0.05, radius * 0.5);
  const steps = Math.max(1, Math.ceil(totalDist / maxStep));
  const stepDx = dx / steps;
  const stepDz = dz / steps;

  let nx = x;
  let nz = z;

  for (let s = 0; s < steps; s++) {
    nx += stepDx;
    nz += stepDz;

    // Iterative circle-vs-AABB push-out for clean wall sliding
    for (let pass = 0; pass < 2; pass++) {
      for (const box of colliders) {
        const closestX = Math.max(box.minX, Math.min(nx, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(nz, box.maxZ));
        const distX = nx - closestX;
        const distZ = nz - closestZ;
        const distSq = distX * distX + distZ * distZ;

        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = radius - dist;
            nx += (distX / dist) * overlap;
            nz += (distZ / dist) * overlap;
          } else {
            // Center inside AABB fallback: push out along shallowest axis
            const penLeft = Math.abs(nx - box.minX);
            const penRight = Math.abs(box.maxX - nx);
            const penTop = Math.abs(nz - box.minZ);
            const penBottom = Math.abs(box.maxZ - nz);
            const minPen = Math.min(penLeft, penRight, penTop, penBottom);
            if (minPen === penLeft) nx = box.minX - radius;
            else if (minPen === penRight) nx = box.maxX + radius;
            else if (minPen === penTop) nz = box.minZ - radius;
            else nz = box.maxZ + radius;
          }
        }
      }
    }
  }

  return { x: nx, z: nz };
}

export function findNearestConsole(
  px: number,
  pz: number,
  unlockedChecker: (id: number) => boolean
): { zone: ZoneLayoutSpec; distance: number; unlocked: boolean } | null {
  let best: { zone: ZoneLayoutSpec; distance: number; unlocked: boolean } | null = null;
  for (const zone of ZONE_LAYOUTS) {
    const dx = px - zone.consolePos.x;
    const dz = pz - zone.consolePos.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= CONSOLE_INTERACT_RANGE) {
      if (!best || dist < best.distance) {
        best = { zone, distance: dist, unlocked: unlockedChecker(zone.id) };
      }
    }
  }
  return best;
}

export function isPlayerInExitZone(px: number, pz: number): boolean {
  return Math.abs(px - EXIT_TARGET.x) <= 2.5 && pz <= -21.2;
}
