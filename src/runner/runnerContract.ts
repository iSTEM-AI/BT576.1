export type JavaPrimitiveValue = number | boolean | string;
export type JavaArrayValue = number[] | boolean[];
export type JavaValue = JavaPrimitiveValue | JavaArrayValue;

export type JavaType = 'int' | 'boolean' | 'double' | 'String' | 'int[]' | 'boolean[]' | 'void';

export interface TestCaseSpec {
  id: string;
  label: string;
  inputDisplay: string;
  args: JavaValue[];
  expected: JavaValue;
  considerHint: string;
}

export interface ExecutionTraceRow {
  step: number;
  line: number;
  variables: Record<string, string>;
}

export interface TestCaseResult {
  testId: string;
  label: string;
  inputDisplay: string;
  expectedDisplay: string;
  actualDisplay: string;
  passed: boolean;
  considerHint?: string;
  error?: RunnerError;
  trace?: ExecutionTraceRow[];
}

export interface RunnerError {
  kind: 'syntax' | 'runtime' | 'timeout' | 'signature' | 'unsupported';
  message: string;
  line?: number;
  column?: number;
  suggestion?: string;
}

export interface RunSuiteResult {
  ok: boolean;
  allPassed: boolean;
  mode: 'practice' | 'final';
  results: TestCaseResult[];
  compileError?: RunnerError;
  summary: string;
}

export interface RunMethodRequest {
  code: string;
  expectedMethodName: string;
  expectedReturnType: JavaType;
  expectedParamTypes: JavaType[];
  cases: TestCaseSpec[];
  mode: 'practice' | 'final';
  captureTrace?: boolean;
}
