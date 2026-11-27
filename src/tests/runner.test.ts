import test from 'node:test';
import assert from 'node:assert/strict';
import { runJavaSuite } from '../runner/javaRunner';

test('executes basic for-loop and catches off-by-one vs inclusive', () => {
  const buggy = `
    public static int countActivated(int n) {
      int count = 0;
      for (int tile = 1; tile < n; tile++) {
        count++;
      }
      return count;
    }
  `;
  const fixed = `
    public static int countActivated(int n) {
      int count = 0;
      for (int tile = 1; tile <= n; tile++) {
        count++;
      }
      return count;
    }
  `;
  const altMath = `
    public static int countActivated(int n) {
      return n;
    }
  `;

  const resBuggy = runJavaSuite({
    code: buggy,
    expectedMethodName: 'countActivated',
    expectedReturnType: 'int',
    expectedParamTypes: ['int'],
    mode: 'practice',
    cases: [{ id: 't1', label: '3', inputDisplay: 'n=3', args: [3], expected: 3, considerHint: 'hint' }],
  });
  assert.equal(resBuggy.ok, true);
  assert.equal(resBuggy.allPassed, false);
  assert.equal(resBuggy.results[0].actualDisplay, '2');

  const resFixed = runJavaSuite({
    code: fixed,
    expectedMethodName: 'countActivated',
    expectedReturnType: 'int',
    expectedParamTypes: ['int'],
    mode: 'final',
    cases: [
      { id: 't0', label: '0', inputDisplay: 'n=0', args: [0], expected: 0, considerHint: 'h' },
      { id: 't1', label: '1', inputDisplay: 'n=1', args: [1], expected: 1, considerHint: 'h' },
      { id: 't3', label: '3', inputDisplay: 'n=3', args: [3], expected: 3, considerHint: 'h' },
    ],
  });
  assert.equal(resFixed.allPassed, true);

  const resAlt = runJavaSuite({
    code: altMath,
    expectedMethodName: 'countActivated',
    expectedReturnType: 'int',
    expectedParamTypes: ['int'],
    mode: 'final',
    cases: [{ id: 't3', label: '3', inputDisplay: 'n=3', args: [3], expected: 3, considerHint: 'h' }],
  });
  assert.equal(resAlt.allPassed, true);
});

test('supports enhanced for-each loop and Math.min alternative implementations', () => {
  const forEachSum = `
    public static int checksum(int[] signals) {
      int total = 0;
      for (int s : signals) {
        total += s;
      }
      return total;
    }
  `;
  const sumRes = runJavaSuite({
    code: forEachSum,
    expectedMethodName: 'checksum',
    expectedReturnType: 'int',
    expectedParamTypes: ['int[]'],
    mode: 'final',
    cases: [
      { id: 'e', label: 'empty', inputDisplay: '[]', args: [[]], expected: 0, considerHint: 'h' },
      { id: 'n', label: 'neg', inputDisplay: '[10, -3, 5]', args: [[10, -3, 5]], expected: 12, considerHint: 'h' },
    ],
  });
  assert.equal(sumRes.allPassed, true);

  const mathMinRouter = `
    public static int routePackets(int incoming, int capacity) {
      return Math.min(incoming, capacity);
    }
  `;
  const minRes = runJavaSuite({
    code: mathMinRouter,
    expectedMethodName: 'routePackets',
    expectedReturnType: 'int',
    expectedParamTypes: ['int', 'int'],
    mode: 'final',
    cases: [
      { id: 'a', label: '8,5', inputDisplay: '8,5', args: [8, 5], expected: 5, considerHint: 'h' },
      { id: 'b', label: '3,7', inputDisplay: '3,7', args: [3, 7], expected: 3, considerHint: 'h' },
    ],
  });
  assert.equal(minRes.allPassed, true);
});

test('terminates infinite loops cleanly without hanging', () => {
  const inf = `
    public static int countActivated(int n) {
      int count = 0;
      while (true) {
        count++;
      }
      return count;
    }
  `;
  const res = runJavaSuite({
    code: inf,
    expectedMethodName: 'countActivated',
    expectedReturnType: 'int',
    expectedParamTypes: ['int'],
    mode: 'practice',
    cases: [{ id: 't1', label: '3', inputDisplay: 'n=3', args: [3], expected: 3, considerHint: 'h' }],
  });
  assert.equal(res.allPassed, false);
  assert.equal(res.results[0].error?.kind, 'timeout');
});

test('reports syntax errors with line numbers and catches array out-of-bounds', () => {
  const missingSemi = `
    public static int countActivated(int n) {
      int count = 0
      return count;
    }
  `;
  const synRes = runJavaSuite({
    code: missingSemi,
    expectedMethodName: 'countActivated',
    expectedReturnType: 'int',
    expectedParamTypes: ['int'],
    mode: 'practice',
    cases: [{ id: 't1', label: '3', inputDisplay: 'n=3', args: [3], expected: 3, considerHint: 'h' }],
  });
  assert.equal(synRes.ok, false);
  assert.equal(synRes.compileError?.kind, 'syntax');
  assert.equal(typeof synRes.compileError?.line, 'number');

  const oob = `
    public static int onlineCores(int[] status) {
      return status[10];
    }
  `;
  const oobRes = runJavaSuite({
    code: oob,
    expectedMethodName: 'onlineCores',
    expectedReturnType: 'int',
    expectedParamTypes: ['int[]'],
    mode: 'practice',
    cases: [{ id: 't1', label: 'arr', inputDisplay: '[1,0,1]', args: [[1, 0, 1]], expected: 2, considerHint: 'h' }],
  });
  assert.equal(oobRes.allPassed, false);
  assert.equal(oobRes.results[0].error?.kind, 'runtime');
  assert.match(oobRes.results[0].error?.message ?? '', /out of bounds/i);
});

test('captures trace rows when requested', () => {
  const code = `
    public static int countActivated(int n) {
      int count = 0;
      for (int tile = 1; tile <= n; tile++) {
        count++;
      }
      return count;
    }
  `;
  const res = runJavaSuite({
    code,
    expectedMethodName: 'countActivated',
    expectedReturnType: 'int',
    expectedParamTypes: ['int'],
    mode: 'practice',
    captureTrace: true,
    cases: [{ id: 't1', label: '3', inputDisplay: 'n=3', args: [3], expected: 3, considerHint: 'h' }],
  });
  assert.equal(res.allPassed, true);
  assert.ok((res.results[0].trace?.length ?? 0) > 0);
});
