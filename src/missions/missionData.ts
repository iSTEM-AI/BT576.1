import type { JavaType, TestCaseSpec } from '../runner/runnerContract';

export interface MissionSpec {
  id: number;
  slug: string;
  title: string;
  zoneName: string;
  concept: string;
  story: string;
  task: string;
  methodName: string;
  returnType: JavaType;
  paramTypes: JavaType[];
  paramNames: string[];
  starterCode: string;
  exampleSolution: string;
  hints: [string, string, string];
  practiceCase: TestCaseSpec;
  finalCases: TestCaseSpec[];
  animationSummary: string;
  spyCheckpointLabel: string;
}

export const MISSIONS: MissionSpec[] = [
  {
    id: 1,
    slug: 'missing-number',
    title: 'Mission 1: The Missing Number',
    zoneName: 'Circuit Activation Bay',
    concept: 'Loop boundaries and off-by-one errors',
    story: 'Three circuit tiles need to activate, but the last one remains dark.',
    task: 'Return the number of tiles activated when the loop should count from 1 through n, inclusive. Assume n is nonnegative.',
    methodName: 'countActivated',
    returnType: 'int',
    paramTypes: ['int'],
    paramNames: ['n'],
    starterCode: `public static int countActivated(int n) {
    int count = 0;

    for (int tile = 1; tile < n; tile++) {
        count++;
    }

    return count;
}`,
    exampleSolution: `public static int countActivated(int n) {
    int count = 0;

    for (int tile = 1; tile <= n; tile++) {
        count++;
    }

    return count;
}`,
    hints: [
      'Trace the value of tile at the moment just before the loop stops.',
      'What happens when tile equals n?',
      'Compare the meanings of < and <=.',
    ],
    practiceCase: {
      id: 'm1-practice',
      label: 'Practice: 3 tiles',
      inputDisplay: 'n = 3',
      args: [3],
      expected: 3,
      considerHint: 'What happens when the loop variable reaches the final tile?',
    },
    finalCases: [
      {
        id: 'm1-zero',
        label: 'Zero tiles',
        inputDisplay: 'n = 0',
        args: [0],
        expected: 0,
        considerHint: 'When n is 0, no tiles from 1 through 0 exist, so the loop should run 0 times.',
      },
      {
        id: 'm1-one',
        label: 'Single tile',
        inputDisplay: 'n = 1',
        args: [1],
        expected: 1,
        considerHint: 'When n is 1, tile = 1 should still activate once.',
      },
      {
        id: 'm1-three',
        label: 'Three tiles',
        inputDisplay: 'n = 3',
        args: [3],
        expected: 3,
        considerHint: 'Does tile = 3 pass the loop condition?',
      },
      {
        id: 'm1-seven',
        label: 'Seven tiles',
        inputDisplay: 'n = 7',
        args: [7],
        expected: 7,
        considerHint: 'Check whether your loop includes both 1 and n.',
      },
    ],
    animationSummary: 'Three circuit tiles illuminate one at a time in Circuit Activation Bay.',
    spyCheckpointLabel: 'Outer Atrium',
  },
  {
    id: 2,
    slug: 'cooling-check',
    title: 'Mission 2: Cooling System Check',
    zoneName: 'Cooling Control',
    concept: 'Boolean expressions and boundary values',
    story: 'A virtual cooling monitor must decide whether a simulated temperature is within its permitted range.',
    task: 'Return true when temp is 85 or lower; otherwise return false.',
    methodName: 'isSafe',
    returnType: 'boolean',
    paramTypes: ['int'],
    paramNames: ['temp'],
    starterCode: `public static boolean isSafe(int temp) {
    return temp < 85;
}`,
    exampleSolution: `public static boolean isSafe(int temp) {
    return temp <= 85;
}`,
    hints: [
      'Compare the instruction with the operator in the code.',
      'What result should the method return at exactly 85?',
      'Which comparison includes equality?',
    ],
    practiceCase: {
      id: 'm2-practice',
      label: 'Practice: boundary 85',
      inputDisplay: 'temp = 85',
      args: [85],
      expected: true,
      considerHint: 'Re-read "85 or lower" and check what temp < 85 returns when temp is 85.',
    },
    finalCases: [
      {
        id: 'm2-below',
        label: 'Below limit',
        inputDisplay: 'temp = 62',
        args: [62],
        expected: true,
        considerHint: 'Temperatures under 85 are within the permitted simulated range.',
      },
      {
        id: 'm2-exact',
        label: 'Exact boundary (85)',
        inputDisplay: 'temp = 85',
        args: [85],
        expected: true,
        considerHint: '85 itself is permitted because the rule says "85 or lower".',
      },
      {
        id: 'm2-above-1',
        label: 'Just above limit (86)',
        inputDisplay: 'temp = 86',
        args: [86],
        expected: false,
        considerHint: '86 exceeds 85, so the method must return false.',
      },
      {
        id: 'm2-high',
        label: 'Well above limit',
        inputDisplay: 'temp = 104',
        args: [104],
        expected: false,
        considerHint: 'Any value greater than 85 must return false.',
      },
    ],
    animationSummary: 'Cooling Control status transitions from "Needs inspection" to "Ready".',
    spyCheckpointLabel: 'Thermal Catwalk',
  },
  {
    id: 3,
    slug: 'core-assembly',
    title: 'Mission 3: Core Assembly',
    zoneName: 'Compute Core Workshop',
    concept: 'Arrays, loops, and counting',
    story: 'Some simulated cores are online and others are offline. The assembly robot needs an accurate count.',
    task: 'Given an array containing only 0 and 1, return the number of entries equal to 1.',
    methodName: 'onlineCores',
    returnType: 'int',
    paramTypes: ['int[]'],
    paramNames: ['status'],
    starterCode: `public static int onlineCores(int[] status) {
    int online = 0;

    for (int i = 0; i < status.length - 1; i++) {
        if (status[i] == 1) {
            online++;
        }
    }

    return online;
}`,
    exampleSolution: `public static int onlineCores(int[] status) {
    int online = 0;

    for (int i = 0; i < status.length; i++) {
        if (status[i] == 1) {
            online++;
        }
    }

    return online;
}`,
    hints: [
      'What is the index of the final element in an array?',
      'Does the loop visit that index?',
      'Compare i < status.length - 1 with i < status.length.',
    ],
    practiceCase: {
      id: 'm3-practice',
      label: 'Practice: [1, 0, 1]',
      inputDisplay: 'status = [1, 0, 1]',
      args: [[1, 0, 1]],
      expected: 2,
      considerHint: 'Notice the last entry in [1, 0, 1] is 1—did the loop inspect index 2?',
    },
    finalCases: [
      {
        id: 'm3-empty',
        label: 'Empty array',
        inputDisplay: 'status = []',
        args: [[]],
        expected: 0,
        considerHint: 'An empty array has 0 entries, so the count should be 0 without crashing.',
      },
      {
        id: 'm3-single',
        label: 'Single online core',
        inputDisplay: 'status = [1]',
        args: [[1]],
        expected: 1,
        considerHint: 'With length 1, index 0 is both the first and last element.',
      },
      {
        id: 'm3-zeros',
        label: 'All offline',
        inputDisplay: 'status = [0, 0, 0]',
        args: [[0, 0, 0]],
        expected: 0,
        considerHint: 'Only entries equal to 1 should increase the counter.',
      },
      {
        id: 'm3-last-one',
        label: 'Final entry is 1',
        inputDisplay: 'status = [0, 1, 0, 1]',
        args: [[0, 1, 0, 1]],
        expected: 2,
        considerHint: 'Check whether your loop reaches index status.length - 1.',
      },
    ],
    animationSummary: 'Labeled core tiles lock into a fictional compute module.',
    spyCheckpointLabel: 'Assembly Balcony',
  },
  {
    id: 4,
    slug: 'signal-router',
    title: 'Mission 4: Signal Router',
    zoneName: 'Data Routing Lab',
    concept: 'Conditionals and comparison',
    story: 'The simulated router cannot accept more packets than its capacity.',
    task: 'Return the number of packets accepted: the smaller of incoming and capacity. Both inputs are nonnegative integers.',
    methodName: 'routePackets',
    returnType: 'int',
    paramTypes: ['int', 'int'],
    paramNames: ['incoming', 'capacity'],
    starterCode: `public static int routePackets(int incoming, int capacity) {
    if (incoming < capacity) {
        return capacity;
    }

    return incoming;
}`,
    exampleSolution: `public static int routePackets(int incoming, int capacity) {
    if (incoming < capacity) {
        return incoming;
    }

    return capacity;
}`,
    hints: [
      'Try the visible example by hand.',
      'Which value should the method return when incoming packets exceed capacity?',
      'Check which value each branch currently returns.',
    ],
    practiceCase: {
      id: 'm4-practice',
      label: 'Practice: (8, 5)',
      inputDisplay: 'incoming = 8, capacity = 5',
      args: [8, 5],
      expected: 5,
      considerHint: '8 packets arrive, but the router only fits 5. Which branch ran and what did it return?',
    },
    finalCases: [
      {
        id: 'm4-below',
        label: 'Incoming below capacity',
        inputDisplay: 'incoming = 3, capacity = 7',
        args: [3, 7],
        expected: 3,
        considerHint: 'When fewer packets arrive than capacity, all incoming packets are accepted.',
      },
      {
        id: 'm4-equal',
        label: 'Incoming equals capacity',
        inputDisplay: 'incoming = 6, capacity = 6',
        args: [6, 6],
        expected: 6,
        considerHint: 'When both are equal, returning either yields 6.',
      },
      {
        id: 'm4-above',
        label: 'Incoming above capacity',
        inputDisplay: 'incoming = 8, capacity = 5',
        args: [8, 5],
        expected: 5,
        considerHint: 'When incoming exceeds capacity, excess packets must wait in the queue.',
      },
      {
        id: 'm4-zero-cap',
        label: 'Zero capacity',
        inputDisplay: 'incoming = 4, capacity = 0',
        args: [4, 0],
        expected: 0,
        considerHint: 'If capacity is 0, 0 packets can be accepted.',
      },
    ],
    animationSummary: 'Packets flow down the glowing bus while excess packets wait safely in the queue.',
    spyCheckpointLabel: 'Signal Bridge',
  },
  {
    id: 5,
    slug: 'gpu-integrity-check',
    title: 'Mission 5: GPU Integrity Check',
    zoneName: 'Final Assembly',
    concept: 'Array traversal and accumulation',
    story: 'The final virtual chip cannot be released until its signal checksum is correct.',
    task: 'Return the sum of every integer in signals. The input may be empty.',
    methodName: 'checksum',
    returnType: 'int',
    paramTypes: ['int[]'],
    paramNames: ['signals'],
    starterCode: `public static int checksum(int[] signals) {
    int total = 0;

    for (int i = 0; i < signals.length; i++) {
        total = signals[i];
    }

    return total;
}`,
    exampleSolution: `public static int checksum(int[] signals) {
    int total = 0;

    for (int i = 0; i < signals.length; i++) {
        total += signals[i];
    }

    return total;
}`,
    hints: [
      'Trace total after each loop iteration.',
      'Does the current statement preserve the previous total?',
      'How could you add the current element to total instead of replacing it?',
    ],
    practiceCase: {
      id: 'm5-practice',
      label: 'Practice: [2, 3, 4]',
      inputDisplay: 'signals = [2, 3, 4]',
      args: [[2, 3, 4]],
      expected: 9,
      considerHint: 'Notice that total = signals[i] overwrote 2 and 3, leaving only the last value 4.',
    },
    finalCases: [
      {
        id: 'm5-empty',
        label: 'Empty signals',
        inputDisplay: 'signals = []',
        args: [[]],
        expected: 0,
        considerHint: 'With no elements, the sum should stay at 0.',
      },
      {
        id: 'm5-one',
        label: 'Single signal',
        inputDisplay: 'signals = [11]',
        args: [[11]],
        expected: 11,
        considerHint: 'A single-element array should return that element.',
      },
      {
        id: 'm5-multi',
        label: 'Multiple positive signals',
        inputDisplay: 'signals = [2, 3, 4]',
        args: [[2, 3, 4]],
        expected: 9,
        considerHint: 'Each step should add signals[i] onto the running total.',
      },
      {
        id: 'm5-negative',
        label: 'Includes negative offset',
        inputDisplay: 'signals = [10, -3, 5]',
        args: [[10, -3, 5]],
        expected: 12,
        considerHint: 'Adding a negative integer reduces the running total: 10 + (-3) + 5 = 12.',
      },
    ],
    animationSummary: 'All five modules lock into the stylized Blackwell-inspired GPU and the exit opens.',
    spyCheckpointLabel: 'Demo Stage Overlook',
  },
];
