import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../missions/missionData';
import { runJavaSuite } from '../runner/javaRunner';
import {
  createInitialGameState,
  getCompletedCount,
  getSpyStep,
  isMissionUnlocked,
} from '../app/gameState';

test('all 5 missions starter code exhibits the intended bug on practice or final checks', () => {
  for (const m of MISSIONS) {
    const practiceRes = runJavaSuite({
      code: m.starterCode,
      expectedMethodName: m.methodName,
      expectedReturnType: m.returnType,
      expectedParamTypes: m.paramTypes,
      cases: [m.practiceCase],
      mode: 'practice',
    });
    assert.equal(
      practiceRes.allPassed,
      false,
      `Mission ${m.id} starter code should fail its visible practice case`
    );
  }
});

test('all 5 missions example solutions pass every practice and final test case', () => {
  for (const m of MISSIONS) {
    const finalRes = runJavaSuite({
      code: m.exampleSolution,
      expectedMethodName: m.methodName,
      expectedReturnType: m.returnType,
      expectedParamTypes: m.paramTypes,
      cases: [m.practiceCase, ...m.finalCases],
      mode: 'final',
    });
    assert.equal(
      finalRes.allPassed,
      true,
      `Mission ${m.id} example solution failed: ${finalRes.summary}`
    );
  }
});

test('alternative valid solutions pass all 5 missions', () => {
  const alternatives: Record<number, string> = {
    1: `public static int countActivated(int n) {
      int count = 0;
      int tile = 1;
      while (tile <= n) {
        count = count + 1;
        tile++;
      }
      return count;
    }`,
    2: `public static boolean isSafe(int temp) {
      if (temp > 85) {
        return false;
      }
      return true;
    }`,
    3: `public static int onlineCores(int[] status) {
      int online = 0;
      for (int core : status) {
        if (core == 1) {
          online += 1;
        }
      }
      return online;
    }`,
    4: `public static int routePackets(int incoming, int capacity) {
      return incoming <= capacity ? incoming : capacity;
    }`,
    5: `public static int checksum(int[] signals) {
      int total = 0;
      for (int val : signals) {
        total = total + val;
      }
      return total;
    }`,
  };

  for (const m of MISSIONS) {
    const res = runJavaSuite({
      code: alternatives[m.id],
      expectedMethodName: m.methodName,
      expectedReturnType: m.returnType,
      expectedParamTypes: m.paramTypes,
      cases: m.finalCases,
      mode: 'final',
    });
    assert.equal(res.allPassed, true, `Alternative solution failed for mission ${m.id}`);
  }
});

test('game progression unlocks sequential missions and spy only advances on completion', () => {
  const state = createInitialGameState(true);
  assert.equal(isMissionUnlocked(state, 1), true);
  assert.equal(isMissionUnlocked(state, 2), false);
  assert.equal(getSpyStep(state), 0);

  // Failed attempts do not advance spy
  state.missions[1].attemptsCount = 5;
  assert.equal(getSpyStep(state), 0);

  // Completing mission 1 unlocks mission 2 and advances spy by 1
  state.missions[1].completed = true;
  assert.equal(isMissionUnlocked(state, 2), true);
  assert.equal(isMissionUnlocked(state, 3), false);
  assert.equal(getCompletedCount(state), 1);
  assert.equal(getSpyStep(state), 1);
});
