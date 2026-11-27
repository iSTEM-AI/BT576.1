import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStaticColliders,
  findNearestConsole,
  isPlayerInExitZone,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  resolvePlayerMovement,
  ZONE_LAYOUTS,
} from '../game3d/collision';

test('player spawn is clear of all static colliders', () => {
  const colliders = buildStaticColliders(false);
  const resolved = resolvePlayerMovement(PLAYER_SPAWN.x, PLAYER_SPAWN.z, 0, 0, colliders);
  assert.equal(resolved.x, PLAYER_SPAWN.x);
  assert.equal(resolved.z, PLAYER_SPAWN.z);
});

test('all 5 zone stand positions are reachable and detect nearest console', () => {
  const colliders = buildStaticColliders(false);
  for (const layout of ZONE_LAYOUTS) {
    const len = Math.hypot(-layout.consolePos.x, -layout.consolePos.z);
    const standX = layout.consolePos.x + (-layout.consolePos.x / len) * 2.7;
    const standZ = layout.consolePos.z + (-layout.consolePos.z / len) * 2.7;

    const resolved = resolvePlayerMovement(standX, standZ, 0, 0, colliders);
    assert.ok(Math.abs(resolved.x - standX) < 0.01);
    assert.ok(Math.abs(resolved.z - standZ) < 0.01);

    const near = findNearestConsole(standX, standZ, (id) => id === layout.id);
    assert.ok(near !== null);
    assert.equal(near.zone.id, layout.id);
    assert.equal(near.unlocked, true);
  }
});

test('locked exit door blocks entry while unlocked exit door permits reaching exit zone', () => {
  const lockedColliders = buildStaticColliders(false);
  const blocked = resolvePlayerMovement(0, -19.5, 0, -3.0, lockedColliders, PLAYER_RADIUS);
  assert.ok(blocked.z > -20.5, 'Closed exit door should block player before -20.5');
  assert.equal(isPlayerInExitZone(blocked.x, blocked.z), false);

  const openColliders = buildStaticColliders(true);
  const passed = resolvePlayerMovement(0, -19.5, 0, -3.0, openColliders, PLAYER_RADIUS);
  assert.ok(passed.z <= -22.0, 'Open exit corridor should let player walk into exit alcove');
  assert.equal(isPlayerInExitZone(passed.x, passed.z), true);
});
