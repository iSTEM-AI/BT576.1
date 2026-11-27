import type {
  ExecutionTraceRow,
  JavaArrayValue,
  JavaType,
  JavaValue,
  RunMethodRequest,
  RunnerError,
  RunSuiteResult,
  TestCaseResult,
} from './runnerContract';

type TokenType =
  | 'keyword'
  | 'ident'
  | 'number'
  | 'string'
  | 'operator'
  | 'punct'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

const KEYWORDS = new Set([
  'public',
  'private',
  'protected',
  'static',
  'final',
  'class',
  'void',
  'int',
  'boolean',
  'double',
  'String',
  'true',
  'false',
  'if',
  'else',
  'for',
  'while',
  'do',
  'return',
  'break',
  'continue',
  'new',
]);

const UNSUPPORTED_KEYWORDS = new Set([
  'try',
  'catch',
  'finally',
  'throw',
  'throws',
  'switch',
  'case',
  'interface',
  'extends',
  'implements',
  'import',
  'package',
]);

class RunnerDiagnosticError extends Error {
  public readonly detail: RunnerError;
  constructor(detail: RunnerError) {
    super(detail.message);
    this.detail = detail;
  }
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let column = 1;

  const advance = (count = 1) => {
    for (let k = 0; k < count; k++) {
      if (source[i] === '\n') {
        line++;
        column = 1;
      } else {
        column++;
      }
      i++;
    }
  };

  while (i < source.length) {
    const ch = source[i];

    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      advance(1);
      continue;
    }

    // Single-line comment
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') {
        advance(1);
      }
      continue;
    }

    // Multi-line comment
    if (ch === '/' && source[i + 1] === '*') {
      const startLine = line;
      const startCol = column;
      advance(2);
      let closed = false;
      while (i < source.length) {
        if (source[i] === '*' && source[i + 1] === '/') {
          advance(2);
          closed = true;
          break;
        }
        advance(1);
      }
      if (!closed) {
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: startLine,
          column: startCol,
          message: 'Unclosed block comment starting with /*.',
          suggestion: 'Add a closing */ at the end of your comment.',
        });
      }
      continue;
    }

    // String literal
    if (ch === '"') {
      const startLine = line;
      const startCol = column;
      advance(1);
      let str = '';
      let closed = false;
      while (i < source.length) {
        const c = source[i];
        if (c === '\\' && i + 1 < source.length) {
          const next = source[i + 1];
          if (next === 'n') str += '\n';
          else if (next === 't') str += '\t';
          else if (next === '"' || next === '\\') str += next;
          else str += next;
          advance(2);
          continue;
        }
        if (c === '"') {
          advance(1);
          closed = true;
          break;
        }
        if (c === '\n') break;
        str += c;
        advance(1);
      }
      if (!closed) {
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: startLine,
          column: startCol,
          message: 'Unclosed string literal.',
          suggestion: 'Add a closing double quote (") on the same line.',
        });
      }
      tokens.push({ type: 'string', value: str, line: startLine, column: startCol });
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch)) {
      const startLine = line;
      const startCol = column;
      let numStr = '';
      let seenDot = false;
      while (i < source.length) {
        const c = source[i];
        if (/[0-9]/.test(c)) {
          numStr += c;
          advance(1);
        } else if (c === '.' && !seenDot && /[0-9]/.test(source[i + 1] ?? '')) {
          seenDot = true;
          numStr += c;
          advance(1);
        } else {
          break;
        }
      }
      tokens.push({ type: 'number', value: numStr, line: startLine, column: startCol });
      continue;
    }

    // Identifier / keyword
    if (/[A-Za-z_$]/.test(ch)) {
      const startLine = line;
      const startCol = column;
      let ident = '';
      while (i < source.length && /[A-Za-z0-9_$]/.test(source[i])) {
        ident += source[i];
        advance(1);
      }
      if (UNSUPPORTED_KEYWORDS.has(ident)) {
        throw new RunnerDiagnosticError({
          kind: 'unsupported',
          line: startLine,
          column: startCol,
          message: `The keyword "${ident}" is not part of the Java practice runner subset.`,
          suggestion: 'Write a single static method using variables, arrays, loops, and if/else statements.',
        });
      }
      tokens.push({
        type: KEYWORDS.has(ident) ? 'keyword' : 'ident',
        value: ident,
        line: startLine,
        column: startCol,
      });
      continue;
    }

    // Multi-character operators
    const twoChar = source.slice(i, i + 2);
    const twoCharOps = new Set([
      '<=',
      '>=',
      '==',
      '!=',
      '&&',
      '||',
      '++',
      '--',
      '+=',
      '-=',
      '*=',
      '/=',
      '%=',
    ]);
    if (twoCharOps.has(twoChar)) {
      tokens.push({ type: 'operator', value: twoChar, line, column });
      advance(2);
      continue;
    }

    // Single-character operators
    const singleOps = new Set(['+', '-', '*', '/', '%', '<', '>', '=', '!', '?', ':']);
    if (singleOps.has(ch)) {
      tokens.push({ type: 'operator', value: ch, line, column });
      advance(1);
      continue;
    }

    // Punctuation
    const puncts = new Set(['(', ')', '{', '}', '[', ']', ';', ',', '.']);
    if (puncts.has(ch)) {
      tokens.push({ type: 'punct', value: ch, line, column });
      advance(1);
      continue;
    }

    throw new RunnerDiagnosticError({
      kind: 'syntax',
      line,
      column,
      message: `Unexpected character "${ch}".`,
      suggestion: 'Check for stray symbols or smart quotes.',
    });
  }

  tokens.push({ type: 'eof', value: '', line, column });
  return tokens;
}

// AST definitions
interface ParamDecl {
  type: JavaType;
  name: string;
}

interface MethodDecl {
  name: string;
  returnType: JavaType;
  params: ParamDecl[];
  body: BlockStmt;
  line: number;
}

type Stmt =
  | BlockStmt
  | VarDeclStmt
  | ExprStmt
  | IfStmt
  | ForStmt
  | ForEachStmt
  | WhileStmt
  | DoWhileStmt
  | ReturnStmt
  | BreakStmt
  | ContinueStmt
  | EmptyStmt;

interface BlockStmt {
  kind: 'block';
  statements: Stmt[];
  line: number;
}

interface VarDeclItem {
  name: string;
  init?: Expr;
}

interface VarDeclStmt {
  kind: 'varDecl';
  varType: JavaType;
  items: VarDeclItem[];
  line: number;
}

interface ExprStmt {
  kind: 'exprStmt';
  expr: Expr;
  line: number;
}

interface IfStmt {
  kind: 'if';
  condition: Expr;
  thenBranch: Stmt;
  elseBranch?: Stmt;
  line: number;
}

interface ForStmt {
  kind: 'for';
  init?: VarDeclStmt | Expr[];
  condition?: Expr;
  updates: Expr[];
  body: Stmt;
  line: number;
}

interface ForEachStmt {
  kind: 'forEach';
  itemType: JavaType;
  itemName: string;
  iterable: Expr;
  body: Stmt;
  line: number;
}

interface WhileStmt {
  kind: 'while';
  condition: Expr;
  body: Stmt;
  line: number;
}

interface DoWhileStmt {
  kind: 'doWhile';
  body: Stmt;
  condition: Expr;
  line: number;
}

interface ReturnStmt {
  kind: 'return';
  value?: Expr;
  line: number;
}

interface BreakStmt {
  kind: 'break';
  line: number;
}

interface ContinueStmt {
  kind: 'continue';
  line: number;
}

interface EmptyStmt {
  kind: 'empty';
  line: number;
}

type Expr =
  | { kind: 'literal'; value: JavaValue; line: number }
  | { kind: 'var'; name: string; line: number }
  | { kind: 'arrayInit'; elemType: 'int' | 'boolean'; elements: Expr[]; line: number }
  | { kind: 'arrayAlloc'; elemType: 'int' | 'boolean'; size: Expr; line: number }
  | { kind: 'index'; target: Expr; index: Expr; line: number }
  | { kind: 'member'; target: Expr; property: string; line: number }
  | { kind: 'call'; callee: Expr; args: Expr[]; line: number }
  | { kind: 'unary'; op: string; expr: Expr; prefix: boolean; line: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'assign'; op: string; target: Expr; value: Expr; line: number }
  | { kind: 'ternary'; condition: Expr; whenTrue: Expr; whenFalse: Expr; line: number };

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private match(value: string): boolean {
    if (this.peek().value === value) {
      this.pos++;
      return true;
    }
    return false;
  }

  private expect(value: string, suggestion?: string): Token {
    const tok = this.peek();
    if (tok.value !== value) {
      throw new RunnerDiagnosticError({
        kind: 'syntax',
        line: tok.line,
        column: tok.column,
        message: `Expected "${value}", but found "${tok.value || 'end of file'}".`,
        suggestion: suggestion ?? `Check line ${tok.line} for a missing "${value}".`,
      });
    }
    this.pos++;
    return tok;
  }

  private isTypeStart(offset = 0): boolean {
    const v = this.peek(offset).value;
    return v === 'int' || v === 'boolean' || v === 'double' || v === 'String' || v === 'void';
  }

  private parseType(): JavaType {
    const tok = this.peek();
    if (!this.isTypeStart()) {
      throw new RunnerDiagnosticError({
        kind: 'syntax',
        line: tok.line,
        column: tok.column,
        message: `Expected a Java type (such as int, boolean, or int[]), but found "${tok.value || 'end of file'}".`,
      });
    }
    this.pos++;
    let base = tok.value as JavaType;
    if (this.peek().value === '[' && this.peek(1).value === ']') {
      this.pos += 2;
      if (base === 'int') base = 'int[]';
      else if (base === 'boolean') base = 'boolean[]';
      else {
        throw new RunnerDiagnosticError({
          kind: 'unsupported',
          line: tok.line,
          column: tok.column,
          message: `Array type "${base}[]" is not supported in this practice runner.`,
        });
      }
    }
    return base;
  }

  public parseProgram(): MethodDecl[] {
    // Allow optional wrapper `class Foo { ... }`
    while (
      this.peek().value === 'public' ||
      this.peek().value === 'private' ||
      this.peek().value === 'protected'
    ) {
      if (this.peek(1).value === 'class') {
        this.pos += 2;
        if (this.peek().type === 'ident') this.pos++;
        this.expect('{');
        const methods = this.parseMethodList(true);
        this.expect('}');
        return methods;
      }
      break;
    }

    if (this.peek().value === 'class') {
      this.pos++;
      if (this.peek().type === 'ident') this.pos++;
      this.expect('{');
      const methods = this.parseMethodList(true);
      this.expect('}');
      return methods;
    }

    return this.parseMethodList(false);
  }

  private parseMethodList(insideClass: boolean): MethodDecl[] {
    const methods: MethodDecl[] = [];
    while (this.peek().type !== 'eof') {
      if (insideClass && this.peek().value === '}') {
        break;
      }
      methods.push(this.parseMethod());
    }
    return methods;
  }

  private parseMethod(): MethodDecl {
    const startTok = this.peek();
    while (
      this.peek().value === 'public' ||
      this.peek().value === 'private' ||
      this.peek().value === 'protected' ||
      this.peek().value === 'static' ||
      this.peek().value === 'final'
    ) {
      this.pos++;
    }

    const returnType = this.parseType();
    const nameTok = this.peek();
    if (nameTok.type !== 'ident') {
      throw new RunnerDiagnosticError({
        kind: 'syntax',
        line: nameTok.line,
        column: nameTok.column,
        message: `Expected a method name, but found "${nameTok.value || 'end of file'}".`,
        suggestion: 'Keep the method signature intact, e.g. public static int countActivated(int n).',
      });
    }
    this.pos++;

    this.expect('(', 'Method parameters must be enclosed in parentheses ( ).');
    const params: ParamDecl[] = [];
    if (this.peek().value !== ')') {
      do {
        const pType = this.parseType();
        const pNameTok = this.peek();
        if (pNameTok.type !== 'ident') {
          throw new RunnerDiagnosticError({
            kind: 'syntax',
            line: pNameTok.line,
            column: pNameTok.column,
            message: `Expected parameter name after type "${pType}".`,
          });
        }
        this.pos++;
        params.push({ type: pType, name: pNameTok.value });
      } while (this.match(','));
    }
    this.expect(')');
    const body = this.parseBlock();

    return {
      name: nameTok.value,
      returnType,
      params,
      body,
      line: startTok.line,
    };
  }

  private parseBlock(): BlockStmt {
    const openTok = this.expect('{', 'Expected "{" to begin a code block.');
    const statements: Stmt[] = [];
    while (this.peek().type !== 'eof' && this.peek().value !== '}') {
      statements.push(this.parseStatement());
    }
    this.expect('}', 'Missing closing brace "}". Make sure every "{" has a matching "}".');
    return { kind: 'block', statements, line: openTok.line };
  }

  private parseStatement(): Stmt {
    const tok = this.peek();

    if (tok.value === '{') {
      return this.parseBlock();
    }
    if (tok.value === ';') {
      this.pos++;
      return { kind: 'empty', line: tok.line };
    }
    if (tok.value === 'if') {
      return this.parseIf();
    }
    if (tok.value === 'for') {
      return this.parseFor();
    }
    if (tok.value === 'while') {
      return this.parseWhile();
    }
    if (tok.value === 'do') {
      return this.parseDoWhile();
    }
    if (tok.value === 'return') {
      this.pos++;
      let value: Expr | undefined;
      if (this.peek().value !== ';') {
        value = this.parseExpression();
      }
      this.expect(';', 'Every return statement must end with a semicolon (;).');
      return { kind: 'return', value, line: tok.line };
    }
    if (tok.value === 'break') {
      this.pos++;
      this.expect(';');
      return { kind: 'break', line: tok.line };
    }
    if (tok.value === 'continue') {
      this.pos++;
      this.expect(';');
      return { kind: 'continue', line: tok.line };
    }

    if (tok.value === 'final' || this.isTypeStart()) {
      const decl = this.parseVarDecl();
      this.expect(';', 'Variable declarations must end with a semicolon (;).');
      return decl;
    }

    const expr = this.parseExpression();
    this.expect(';', 'Statements must end with a semicolon (;).');
    return { kind: 'exprStmt', expr, line: tok.line };
  }

  private parseVarDecl(): VarDeclStmt {
    const line = this.peek().line;
    if (this.peek().value === 'final') {
      this.pos++;
    }
    const varType = this.parseType();
    const items: VarDeclItem[] = [];
    do {
      const nameTok = this.peek();
      if (nameTok.type !== 'ident') {
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: nameTok.line,
          column: nameTok.column,
          message: `Expected variable name after "${varType}".`,
        });
      }
      this.pos++;
      let init: Expr | undefined;
      if (this.match('=')) {
        init = this.parseExpression();
      }
      items.push({ name: nameTok.value, init });
    } while (this.match(','));

    return { kind: 'varDecl', varType, items, line };
  }

  private parseIf(): IfStmt {
    const line = this.peek().line;
    this.expect('if');
    this.expect('(', 'Condition in an if statement must be inside parentheses ( ).');
    const condition = this.parseExpression();
    this.expect(')');
    const thenBranch = this.parseStatement();
    let elseBranch: Stmt | undefined;
    if (this.match('else')) {
      elseBranch = this.parseStatement();
    }
    return { kind: 'if', condition, thenBranch, elseBranch, line };
  }

  private parseFor(): ForStmt | ForEachStmt {
    const line = this.peek().line;
    this.expect('for');
    this.expect('(', 'A for loop header must be inside parentheses ( ).');

    // Check enhanced for-each: `for (int x : arr)`
    if (
      this.isTypeStart() &&
      this.peek(1).type === 'ident' &&
      this.peek(2).value === ':'
    ) {
      const itemType = this.parseType();
      const itemName = this.peek().value;
      this.pos++;
      this.expect(':');
      const iterable = this.parseExpression();
      this.expect(')');
      const body = this.parseStatement();
      return { kind: 'forEach', itemType, itemName, iterable, body, line };
    }

    let init: VarDeclStmt | Expr[] | undefined;
    if (this.peek().value !== ';') {
      if (this.peek().value === 'final' || this.isTypeStart()) {
        init = this.parseVarDecl();
      } else {
        init = [];
        do {
          init.push(this.parseExpression());
        } while (this.match(','));
      }
    }
    this.expect(';', 'Expected semicolon after for-loop initializer.');

    let condition: Expr | undefined;
    if (this.peek().value !== ';') {
      condition = this.parseExpression();
    }
    this.expect(';', 'Expected semicolon after for-loop condition.');

    const updates: Expr[] = [];
    if (this.peek().value !== ')') {
      do {
        updates.push(this.parseExpression());
      } while (this.match(','));
    }
    this.expect(')');

    const body = this.parseStatement();
    return { kind: 'for', init, condition, updates, body, line };
  }

  private parseWhile(): WhileStmt {
    const line = this.peek().line;
    this.expect('while');
    this.expect('(');
    const condition = this.parseExpression();
    this.expect(')');
    const body = this.parseStatement();
    return { kind: 'while', condition, body, line };
  }

  private parseDoWhile(): DoWhileStmt {
    const line = this.peek().line;
    this.expect('do');
    const body = this.parseStatement();
    this.expect('while');
    this.expect('(');
    const condition = this.parseExpression();
    this.expect(')');
    this.expect(';');
    return { kind: 'doWhile', body, condition, line };
  }

  private parseExpression(): Expr {
    return this.parseAssignment();
  }

  private parseAssignment(): Expr {
    const left = this.parseTernary();
    const tok = this.peek();
    const assignOps = new Set(['=', '+=', '-=', '*=', '/=', '%=']);
    if (assignOps.has(tok.value)) {
      this.pos++;
      const value = this.parseAssignment();
      if (left.kind !== 'var' && left.kind !== 'index') {
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: tok.line,
          column: tok.column,
          message: 'Left side of an assignment must be a variable or array element.',
        });
      }
      return { kind: 'assign', op: tok.value, target: left, value, line: tok.line };
    }
    return left;
  }

  private parseTernary(): Expr {
    const expr = this.parseOr();
    if (this.match('?')) {
      const line = expr.line;
      const whenTrue = this.parseExpression();
      this.expect(':');
      const whenFalse = this.parseTernary();
      return { kind: 'ternary', condition: expr, whenTrue, whenFalse, line };
    }
    return expr;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.peek().value === '||') {
      const tok = this.peek();
      this.pos++;
      const right = this.parseAnd();
      left = { kind: 'binary', op: '||', left, right, line: tok.line };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseEquality();
    while (this.peek().value === '&&') {
      const tok = this.peek();
      this.pos++;
      const right = this.parseEquality();
      left = { kind: 'binary', op: '&&', left, right, line: tok.line };
    }
    return left;
  }

  private parseEquality(): Expr {
    let left = this.parseRelational();
    while (this.peek().value === '==' || this.peek().value === '!=') {
      const tok = this.peek();
      this.pos++;
      const right = this.parseRelational();
      left = { kind: 'binary', op: tok.value, left, right, line: tok.line };
    }
    return left;
  }

  private parseRelational(): Expr {
    let left = this.parseAdditive();
    while (
      this.peek().value === '<' ||
      this.peek().value === '<=' ||
      this.peek().value === '>' ||
      this.peek().value === '>='
    ) {
      const tok = this.peek();
      this.pos++;
      const right = this.parseAdditive();
      left = { kind: 'binary', op: tok.value, left, right, line: tok.line };
    }
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.peek().value === '+' || this.peek().value === '-') {
      const tok = this.peek();
      this.pos++;
      const right = this.parseMultiplicative();
      left = { kind: 'binary', op: tok.value, left, right, line: tok.line };
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parseUnary();
    while (
      this.peek().value === '*' ||
      this.peek().value === '/' ||
      this.peek().value === '%'
    ) {
      const tok = this.peek();
      this.pos++;
      const right = this.parseUnary();
      left = { kind: 'binary', op: tok.value, left, right, line: tok.line };
    }
    return left;
  }

  private parseUnary(): Expr {
    const tok = this.peek();
    if (
      tok.value === '!' ||
      tok.value === '-' ||
      tok.value === '+' ||
      tok.value === '++' ||
      tok.value === '--'
    ) {
      this.pos++;
      const expr = this.parseUnary();
      return { kind: 'unary', op: tok.value, expr, prefix: true, line: tok.line };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      const tok = this.peek();
      if (tok.value === '[') {
        this.pos++;
        const index = this.parseExpression();
        this.expect(']');
        expr = { kind: 'index', target: expr, index, line: tok.line };
      } else if (tok.value === '.') {
        this.pos++;
        const propTok = this.peek();
        if (propTok.type !== 'ident') {
          throw new RunnerDiagnosticError({
            kind: 'syntax',
            line: propTok.line,
            column: propTok.column,
            message: `Expected property or method name after ".".`,
          });
        }
        this.pos++;
        expr = { kind: 'member', target: expr, property: propTok.value, line: tok.line };
      } else if (tok.value === '(') {
        this.pos++;
        const args: Expr[] = [];
        if (this.peek().value !== ')') {
          do {
            args.push(this.parseExpression());
          } while (this.match(','));
        }
        this.expect(')');
        expr = { kind: 'call', callee: expr, args, line: tok.line };
      } else if (tok.value === '++' || tok.value === '--') {
        this.pos++;
        expr = { kind: 'unary', op: tok.value, expr, prefix: false, line: tok.line };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const tok = this.peek();

    if (tok.type === 'number') {
      this.pos++;
      return { kind: 'literal', value: Number(tok.value), line: tok.line };
    }

    if (tok.type === 'string') {
      this.pos++;
      return { kind: 'literal', value: tok.value, line: tok.line };
    }

    if (tok.value === 'true') {
      this.pos++;
      return { kind: 'literal', value: true, line: tok.line };
    }

    if (tok.value === 'false') {
      this.pos++;
      return { kind: 'literal', value: false, line: tok.line };
    }

    if (tok.value === 'new') {
      this.pos++;
      const elemTok = this.peek();
      if (elemTok.value !== 'int' && elemTok.value !== 'boolean') {
        throw new RunnerDiagnosticError({
          kind: 'unsupported',
          line: elemTok.line,
          column: elemTok.column,
          message: `Only int[] and boolean[] arrays can be created with "new".`,
        });
      }
      const elemType = elemTok.value;
      this.pos++;
      this.expect('[');
      if (this.match(']')) {
        this.expect('{');
        const elements: Expr[] = [];
        if (this.peek().value !== '}') {
          do {
            elements.push(this.parseExpression());
          } while (this.match(','));
        }
        this.expect('}');
        return { kind: 'arrayInit', elemType, elements, line: tok.line };
      } else {
        const size = this.parseExpression();
        this.expect(']');
        return { kind: 'arrayAlloc', elemType, size, line: tok.line };
      }
    }

    if (tok.type === 'ident') {
      this.pos++;
      return { kind: 'var', name: tok.value, line: tok.line };
    }

    if (tok.value === '(') {
      this.pos++;
      const inner = this.parseExpression();
      this.expect(')');
      return inner;
    }

    throw new RunnerDiagnosticError({
      kind: 'syntax',
      line: tok.line,
      column: tok.column,
      message: `Unexpected token "${tok.value || 'end of file'}" in expression.`,
      suggestion: 'Check for missing operands, extra operators, or misplaced semicolons.',
    });
  }
}

interface EnvFrame {
  vars: Map<string, { value: JavaValue; type?: JavaType }>;
  parent?: EnvFrame;
}

type FlowSignal =
  | { type: 'none' }
  | { type: 'return'; value: JavaValue | undefined }
  | { type: 'break' }
  | { type: 'continue' };

const MAX_EXECUTION_STEPS = 12000;
const MAX_CALL_DEPTH = 60;
const MAX_ARRAY_LENGTH = 10000;
const MAX_TRACE_ROWS = 40;

class Interpreter {
  private steps = 0;
  private depth = 0;
  private readonly methods = new Map<string, MethodDecl>();
  public readonly trace: ExecutionTraceRow[] = [];

  constructor(
    methodList: MethodDecl[],
    private readonly captureTrace: boolean
  ) {
    for (const m of methodList) {
      this.methods.set(m.name, m);
    }
  }

  private tick(line: number, env?: EnvFrame) {
    this.steps++;
    if (this.steps > MAX_EXECUTION_STEPS) {
      throw new RunnerDiagnosticError({
        kind: 'timeout',
        line,
        message: `Execution stopped after ${MAX_EXECUTION_STEPS} steps (possible infinite loop).`,
        suggestion:
          'Check your loop condition and update expression (for example, make sure your loop counter moves toward the stopping boundary).',
      });
    }
    if (this.captureTrace && env && this.trace.length < MAX_TRACE_ROWS) {
      this.recordTrace(line, env);
    }
  }

  private recordTrace(line: number, env: EnvFrame) {
    const snapshot: Record<string, string> = {};
    const chain: EnvFrame[] = [];
    let cur: EnvFrame | undefined = env;
    while (cur) {
      chain.unshift(cur);
      cur = cur.parent;
    }
    for (const frame of chain) {
      for (const [k, entry] of frame.vars.entries()) {
        snapshot[k] = formatJavaValue(entry.value);
      }
    }
    this.trace.push({
      step: this.trace.length + 1,
      line,
      variables: snapshot,
    });
  }

  private lookup(env: EnvFrame, name: string, line: number): { value: JavaValue; type?: JavaType } {
    let cur: EnvFrame | undefined = env;
    while (cur) {
      const found = cur.vars.get(name);
      if (found) return found;
      cur = cur.parent;
    }
    throw new RunnerDiagnosticError({
      kind: 'runtime',
      line,
      message: `Cannot find variable "${name}".`,
      suggestion: `Make sure "${name}" is declared before it is used and spelled consistently.`,
    });
  }

  private declare(env: EnvFrame, name: string, value: JavaValue, type: JavaType, line: number) {
    if (env.vars.has(name)) {
      throw new RunnerDiagnosticError({
        kind: 'syntax',
        line,
        message: `Variable "${name}" is already defined in this scope.`,
        suggestion: `Use "${name} = ..." without repeating the type "${type}" to update an existing variable.`,
      });
    }
    env.vars.set(name, { value, type });
  }

  public invokeMethod(name: string, args: JavaValue[]): JavaValue {
    const method = this.methods.get(name);
    if (!method) {
      throw new RunnerDiagnosticError({
        kind: 'signature',
        message: `Method "${name}" was not found.`,
        suggestion: `Make sure your code defines the method "${name}".`,
      });
    }
    if (args.length !== method.params.length) {
      throw new RunnerDiagnosticError({
        kind: 'signature',
        line: method.line,
        message: `Method "${name}" expects ${method.params.length} parameter(s), but found ${method.params.length} vs ${args.length}.`,
      });
    }

    this.depth++;
    if (this.depth > MAX_CALL_DEPTH) {
      throw new RunnerDiagnosticError({
        kind: 'timeout',
        line: method.line,
        message: 'Maximum recursion depth exceeded.',
        suggestion: 'Check your base case if your method calls itself.',
      });
    }

    try {
      const frame: EnvFrame = { vars: new Map() };
      method.params.forEach((p, idx) => {
        const arg = args[idx];
        frame.vars.set(p.name, {
          value: (Array.isArray(arg) ? [...arg] : arg) as JavaValue,
          type: p.type,
        });
      });

      const signal = this.execBlock(method.body, frame, false);
      if (signal.type === 'return') {
        if (method.returnType === 'void') return 0;
        if (signal.value === undefined) {
          throw new RunnerDiagnosticError({
            kind: 'syntax',
            line: method.line,
            message: `Missing return value in method "${method.name}".`,
          });
        }
        return signal.value;
      }
      if (method.returnType !== 'void') {
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: method.line,
          message: `Method "${method.name}" might finish without executing a return statement.`,
          suggestion: `Make sure every path returns a ${method.returnType} value.`,
        });
      }
      return 0;
    } finally {
      this.depth--;
    }
  }

  private execBlock(block: BlockStmt, parentEnv: EnvFrame, newScope = true): FlowSignal {
    const env: EnvFrame = newScope ? { vars: new Map(), parent: parentEnv } : parentEnv;
    for (const stmt of block.statements) {
      const sig = this.execStmt(stmt, env);
      if (sig.type !== 'none') return sig;
    }
    return { type: 'none' };
  }

  private execStmt(stmt: Stmt, env: EnvFrame): FlowSignal {
    this.tick(stmt.line);
    switch (stmt.kind) {
      case 'empty':
        return { type: 'none' };
      case 'block':
        return this.execBlock(stmt, env, true);
      case 'varDecl': {
        for (const item of stmt.items) {
          let val: JavaValue;
          if (item.init) {
            val = this.evalExpr(item.init, env);
            if (stmt.varType === 'int' && typeof val === 'number') {
              val = Math.trunc(val);
            }
          } else {
            val = defaultForType(stmt.varType);
          }
          this.declare(env, item.name, val, stmt.varType, stmt.line);
        }
        if (this.captureTrace && this.trace.length < MAX_TRACE_ROWS) {
          this.recordTrace(stmt.line, env);
        }
        return { type: 'none' };
      }
      case 'exprStmt':
        this.evalExpr(stmt.expr, env);
        if (this.captureTrace && this.trace.length < MAX_TRACE_ROWS) {
          this.recordTrace(stmt.line, env);
        }
        return { type: 'none' };
      case 'if': {
        const cond = this.evalBoolean(stmt.condition, env);
        if (cond) {
          return this.execStmt(stmt.thenBranch, env);
        } else if (stmt.elseBranch) {
          return this.execStmt(stmt.elseBranch, env);
        }
        return { type: 'none' };
      }
      case 'for': {
        const loopEnv: EnvFrame = { vars: new Map(), parent: env };
        if (stmt.init) {
          if (Array.isArray(stmt.init)) {
            for (const expr of stmt.init) this.evalExpr(expr, loopEnv);
          } else {
            this.execStmt(stmt.init, loopEnv);
          }
        }
        while (true) {
          this.tick(stmt.line, loopEnv);
          if (stmt.condition) {
            if (!this.evalBoolean(stmt.condition, loopEnv)) break;
          }
          const sig = this.execStmt(stmt.body, loopEnv);
          if (sig.type === 'return') return sig;
          if (sig.type === 'break') break;
          for (const upd of stmt.updates) {
            this.evalExpr(upd, loopEnv);
          }
        }
        return { type: 'none' };
      }
      case 'forEach': {
        const arrVal = this.evalExpr(stmt.iterable, env);
        if (!Array.isArray(arrVal)) {
          throw new RunnerDiagnosticError({
            kind: 'runtime',
            line: stmt.line,
            message: 'Enhanced for-loop requires an array.',
          });
        }
        for (const elem of arrVal) {
          this.tick(stmt.line);
          const iterEnv: EnvFrame = { vars: new Map(), parent: env };
          iterEnv.vars.set(stmt.itemName, { value: elem, type: stmt.itemType });
          if (this.captureTrace && this.trace.length < MAX_TRACE_ROWS) {
            this.recordTrace(stmt.line, iterEnv);
          }
          const sig = this.execStmt(stmt.body, iterEnv);
          if (sig.type === 'return') return sig;
          if (sig.type === 'break') break;
        }
        return { type: 'none' };
      }
      case 'while': {
        while (true) {
          this.tick(stmt.line, env);
          if (!this.evalBoolean(stmt.condition, env)) break;
          const sig = this.execStmt(stmt.body, env);
          if (sig.type === 'return') return sig;
          if (sig.type === 'break') break;
        }
        return { type: 'none' };
      }
      case 'doWhile': {
        do {
          this.tick(stmt.line, env);
          const sig = this.execStmt(stmt.body, env);
          if (sig.type === 'return') return sig;
          if (sig.type === 'break') break;
        } while (this.evalBoolean(stmt.condition, env));
        return { type: 'none' };
      }
      case 'return': {
        const val = stmt.value ? this.evalExpr(stmt.value, env) : undefined;
        if (this.captureTrace && this.trace.length < MAX_TRACE_ROWS) {
          this.recordTrace(stmt.line, env);
        }
        return { type: 'return', value: val };
      }
      case 'break':
        return { type: 'break' };
      case 'continue':
        return { type: 'continue' };
    }
  }

  private evalBoolean(expr: Expr, env: EnvFrame): boolean {
    const val = this.evalExpr(expr, env);
    if (typeof val !== 'boolean') {
      throw new RunnerDiagnosticError({
        kind: 'runtime',
        line: expr.line,
        message: `Condition must evaluate to a boolean (true or false), got ${formatJavaValue(val)}.`,
      });
    }
    return val;
  }

  private evalNumber(expr: Expr, env: EnvFrame): number {
    const val = this.evalExpr(expr, env);
    if (typeof val !== 'number') {
      throw new RunnerDiagnosticError({
        kind: 'runtime',
        line: expr.line,
        message: `Expected a number, got ${formatJavaValue(val)}.`,
      });
    }
    return val;
  }

  private evalExpr(expr: Expr, env: EnvFrame): JavaValue {
    switch (expr.kind) {
      case 'literal':
        return expr.value;
      case 'var':
        return this.lookup(env, expr.name, expr.line).value;
      case 'arrayInit': {
        const arr = expr.elements.map((e) => this.evalExpr(e, env));
        return arr as JavaArrayValue;
      }
      case 'arrayAlloc': {
        const size = Math.trunc(this.evalNumber(expr.size, env));
        if (size < 0 || size > MAX_ARRAY_LENGTH) {
          throw new RunnerDiagnosticError({
            kind: 'runtime',
            line: expr.line,
            message: `Invalid array size ${size}.`,
          });
        }
        if (expr.elemType === 'boolean') return new Array<boolean>(size).fill(false);
        return new Array<number>(size).fill(0);
      }
      case 'index': {
        const target = this.evalExpr(expr.target, env);
        const idx = Math.trunc(this.evalNumber(expr.index, env));
        if (!Array.isArray(target)) {
          throw new RunnerDiagnosticError({
            kind: 'runtime',
            line: expr.line,
            message: 'Cannot index into a non-array value.',
          });
        }
        if (idx < 0 || idx >= target.length) {
          throw new RunnerDiagnosticError({
            kind: 'runtime',
            line: expr.line,
            message: `Array index ${idx} is out of bounds for length ${target.length}.`,
            suggestion:
              target.length === 0
                ? 'This array is empty (length 0), so there are no valid indices.'
                : `Valid indices are 0 through ${target.length - 1}.`,
          });
        }
        return target[idx];
      }
      case 'member': {
        const target = this.evalExpr(expr.target, env);
        if (Array.isArray(target) && expr.property === 'length') {
          return target.length;
        }
        if (typeof target === 'string' && expr.property === 'length') {
          return target.length;
        }
        throw new RunnerDiagnosticError({
          kind: 'unsupported',
          line: expr.line,
          message: `Property "${expr.property}" is not supported here.`,
        });
      }
      case 'call': {
        if (
          expr.callee.kind === 'member' &&
          expr.callee.target.kind === 'var' &&
          expr.callee.target.name === 'Math'
        ) {
          const fn = expr.callee.property;
          const args = expr.args.map((a) => this.evalNumber(a, env));
          if (fn === 'min' && args.length === 2) return Math.min(args[0], args[1]);
          if (fn === 'max' && args.length === 2) return Math.max(args[0], args[1]);
          if (fn === 'abs' && args.length === 1) return Math.abs(args[0]);
          throw new RunnerDiagnosticError({
            kind: 'unsupported',
            line: expr.line,
            message: `Math.${fn} is not supported in this practice runner.`,
            suggestion: 'Supported Math helpers are Math.min(a, b), Math.max(a, b), and Math.abs(x).',
          });
        }
        if (expr.callee.kind === 'var') {
          const argVals = expr.args.map((a) => this.evalExpr(a, env));
          return this.invokeMethod(expr.callee.name, argVals);
        }
        throw new RunnerDiagnosticError({
          kind: 'unsupported',
          line: expr.line,
          message: 'Unsupported method call.',
        });
      }
      case 'unary': {
        if (expr.op === '!') {
          return !this.evalBoolean(expr.expr, env);
        }
        if (expr.op === '-') {
          return -this.evalNumber(expr.expr, env);
        }
        if (expr.op === '+') {
          return +this.evalNumber(expr.expr, env);
        }
        if (expr.op === '++' || expr.op === '--') {
          const delta = expr.op === '++' ? 1 : -1;
          if (expr.expr.kind === 'var') {
            const entry = this.lookup(env, expr.expr.name, expr.line);
            if (typeof entry.value !== 'number') {
              throw new RunnerDiagnosticError({
                kind: 'runtime',
                line: expr.line,
                message: `Cannot apply "${expr.op}" to a non-numeric variable.`,
              });
            }
            const before = entry.value;
            const after = before + delta;
            entry.value = after;
            return expr.prefix ? after : before;
          }
          if (expr.expr.kind === 'index') {
            const arr = this.evalExpr(expr.expr.target, env);
            const idx = Math.trunc(this.evalNumber(expr.expr.index, env));
            if (!Array.isArray(arr) || idx < 0 || idx >= arr.length) {
              throw new RunnerDiagnosticError({
                kind: 'runtime',
                line: expr.line,
                message: `Array index ${idx} out of bounds.`,
              });
            }
            const before = arr[idx] as number;
            const after = before + delta;
            (arr as number[])[idx] = after;
            return expr.prefix ? after : before;
          }
        }
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: expr.line,
          message: `Invalid unary operator "${expr.op}".`,
        });
      }
      case 'binary': {
        if (expr.op === '&&') {
          const l = this.evalBoolean(expr.left, env);
          return l ? this.evalBoolean(expr.right, env) : false;
        }
        if (expr.op === '||') {
          const l = this.evalBoolean(expr.left, env);
          return l ? true : this.evalBoolean(expr.right, env);
        }
        const l = this.evalExpr(expr.left, env);
        const r = this.evalExpr(expr.right, env);
        switch (expr.op) {
          case '==':
            return l === r;
          case '!=':
            return l !== r;
          case '<':
            return (l as number) < (r as number);
          case '<=':
            return (l as number) <= (r as number);
          case '>':
            return (l as number) > (r as number);
          case '>=':
            return (l as number) >= (r as number);
          case '+':
            if (typeof l === 'string' || typeof r === 'string') {
              return String(l) + String(r);
            }
            return (l as number) + (r as number);
          case '-':
            return (l as number) - (r as number);
          case '*':
            return (l as number) * (r as number);
          case '/': {
            const divisor = r as number;
            if (divisor === 0) {
              throw new RunnerDiagnosticError({
                kind: 'runtime',
                line: expr.line,
                message: 'Division by zero (ArithmeticException).',
                suggestion: 'Make sure the denominator is never 0 before dividing.',
              });
            }
            if (Number.isInteger(l) && Number.isInteger(divisor)) {
              return Math.trunc((l as number) / divisor);
            }
            return (l as number) / divisor;
          }
          case '%': {
            const divisor = r as number;
            if (divisor === 0) {
              throw new RunnerDiagnosticError({
                kind: 'runtime',
                line: expr.line,
                message: 'Modulo by zero (ArithmeticException).',
              });
            }
            return (l as number) % divisor;
          }
        }
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: expr.line,
          message: `Unsupported operator "${expr.op}".`,
        });
      }
      case 'assign': {
        const rhs = this.evalExpr(expr.value, env);
        if (expr.target.kind === 'var') {
          const entry = this.lookup(env, expr.target.name, expr.line);
          const next = applyAssignOp(expr.op, entry.value, rhs, entry.type, expr.line);
          entry.value = next;
          return next;
        }
        if (expr.target.kind === 'index') {
          const arr = this.evalExpr(expr.target.target, env);
          const idx = Math.trunc(this.evalNumber(expr.target.index, env));
          if (!Array.isArray(arr) || idx < 0 || idx >= arr.length) {
            throw new RunnerDiagnosticError({
              kind: 'runtime',
              line: expr.line,
              message: `Array index ${idx} is out of bounds.`,
            });
          }
          const next = applyAssignOp(expr.op, arr[idx], rhs, undefined, expr.line);
          (arr as (number | boolean)[])[idx] = next as number | boolean;
          return next;
        }
        throw new RunnerDiagnosticError({
          kind: 'syntax',
          line: expr.line,
          message: 'Invalid assignment target.',
        });
      }
      case 'ternary': {
        return this.evalBoolean(expr.condition, env)
          ? this.evalExpr(expr.whenTrue, env)
          : this.evalExpr(expr.whenFalse, env);
      }
    }
  }
}

function applyAssignOp(
  op: string,
  current: JavaValue,
  rhs: JavaValue,
  targetType: JavaType | undefined,
  line: number
): JavaValue {
  let result: JavaValue;
  if (op === '=') {
    result = rhs;
  } else {
    const l = current as number;
    const r = rhs as number;
    switch (op) {
      case '+=':
        result = typeof current === 'string' ? current + String(rhs) : l + r;
        break;
      case '-=':
        result = l - r;
        break;
      case '*=':
        result = l * r;
        break;
      case '/=':
        if (r === 0) {
          throw new RunnerDiagnosticError({
            kind: 'runtime',
            line,
            message: 'Division by zero in /= assignment.',
          });
        }
        result = Number.isInteger(l) && Number.isInteger(r) ? Math.trunc(l / r) : l / r;
        break;
      case '%=':
        if (r === 0) {
          throw new RunnerDiagnosticError({
            kind: 'runtime',
            line,
            message: 'Modulo by zero in %= assignment.',
          });
        }
        result = l % r;
        break;
      default:
        result = rhs;
    }
  }
  if (targetType === 'int' && typeof result === 'number') {
    return Math.trunc(result);
  }
  return result;
}

function defaultForType(t: JavaType): JavaValue {
  if (t === 'boolean') return false;
  if (t === 'String') return '';
  if (t === 'int[]') return [];
  if (t === 'boolean[]') return [];
  return 0;
}

export function formatJavaValue(v: JavaValue): string {
  if (Array.isArray(v)) {
    return `[${v.join(', ')}]`;
  }
  if (typeof v === 'string') {
    return `"${v}"`;
  }
  return String(v);
}

function valuesEqual(a: JavaValue, b: JavaValue): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((val, i) => val === b[i]);
  }
  return a === b;
}

export function runJavaSuite(request: RunMethodRequest): RunSuiteResult {
  let methods: MethodDecl[];
  try {
    const tokens = tokenize(request.code);
    const parser = new Parser(tokens);
    methods = parser.parseProgram();
  } catch (err) {
    const detail: RunnerError =
      err instanceof RunnerDiagnosticError
        ? err.detail
        : {
            kind: 'syntax',
            message: err instanceof Error ? err.message : 'Unable to parse Java code.',
          };
    return {
      ok: false,
      allPassed: false,
      mode: request.mode,
      results: [],
      compileError: detail,
      summary: detail.line
        ? `Syntax issue on line ${detail.line}: ${detail.message}`
        : `Syntax issue: ${detail.message}`,
    };
  }

  const target = methods.find((m) => m.name === request.expectedMethodName);
  if (!target) {
    const foundNames = methods.map((m) => m.name).join(', ');
    const compileError: RunnerError = {
      kind: 'signature',
      message: `Expected a method named "${request.expectedMethodName}"${
        foundNames ? ` (found: ${foundNames})` : ''
      }.`,
      suggestion: `Keep the method name "${request.expectedMethodName}" so the test runner can call it.`,
    };
    return {
      ok: false,
      allPassed: false,
      mode: request.mode,
      results: [],
      compileError,
      summary: compileError.message,
    };
  }

  if (target.returnType !== request.expectedReturnType) {
    const compileError: RunnerError = {
      kind: 'signature',
      line: target.line,
      message: `Method "${target.name}" should return ${request.expectedReturnType}, not ${target.returnType}.`,
      suggestion: `Change the return type back to ${request.expectedReturnType}.`,
    };
    return {
      ok: false,
      allPassed: false,
      mode: request.mode,
      results: [],
      compileError,
      summary: compileError.message,
    };
  }

  if (
    target.params.length !== request.expectedParamTypes.length ||
    target.params.some((p, i) => p.type !== request.expectedParamTypes[i])
  ) {
    const expectedSig = request.expectedParamTypes.join(', ');
    const compileError: RunnerError = {
      kind: 'signature',
      line: target.line,
      message: `Method "${target.name}" should accept parameter types (${expectedSig}).`,
      suggestion: 'Restore the original parameter list in the method signature.',
    };
    return {
      ok: false,
      allPassed: false,
      mode: request.mode,
      results: [],
      compileError,
      summary: compileError.message,
    };
  }

  const results: TestCaseResult[] = [];
  for (let i = 0; i < request.cases.length; i++) {
    const tc = request.cases[i];
    // Run every test case on a completely fresh Interpreter instance!
    const interpreter = new Interpreter(methods, Boolean(request.captureTrace && i === 0));
    try {
      const actual = interpreter.invokeMethod(request.expectedMethodName, tc.args);
      const passed = valuesEqual(actual, tc.expected);
      results.push({
        testId: tc.id,
        label: tc.label,
        inputDisplay: tc.inputDisplay,
        expectedDisplay: formatJavaValue(tc.expected),
        actualDisplay: formatJavaValue(actual),
        passed,
        considerHint: passed ? undefined : tc.considerHint,
        trace: interpreter.trace,
      });
    } catch (err) {
      const detail: RunnerError =
        err instanceof RunnerDiagnosticError
          ? err.detail
          : {
              kind: 'runtime',
              message: err instanceof Error ? err.message : 'Runtime error.',
            };
      results.push({
        testId: tc.id,
        label: tc.label,
        inputDisplay: tc.inputDisplay,
        expectedDisplay: formatJavaValue(tc.expected),
        actualDisplay: detail.kind === 'timeout' ? 'Timed out (step limit)' : 'Error',
        passed: false,
        considerHint: detail.suggestion ?? tc.considerHint,
        error: detail,
        trace: interpreter.trace,
      });
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  const allPassed = passedCount === results.length && results.length > 0;
  const label = request.mode === 'practice' ? 'Practice test' : 'Final checks';

  return {
    ok: true,
    allPassed,
    mode: request.mode,
    results,
    summary: allPassed
      ? `${label}: ${passedCount} of ${results.length} passed.`
      : `${label}: ${passedCount} of ${results.length} passed. Inspect the comparison below to see what changed.`,
  };
}
