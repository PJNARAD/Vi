/**
 * Safe expression parsing built on mathjs.
 * - No JavaScript eval/Function: expressions are parsed into an AST, validated against a
 *   whitelist of node types, functions and variables, then compiled by mathjs.
 * - `predictable: true` makes e.g. sqrt(-1) return NaN instead of a complex number, so
 *   real-valued scenes can detect undefined regions.
 */
import { create, all, type MathNode } from 'mathjs';

const math = create(all, { predictable: true });

export const ALLOWED_FUNCTIONS = [
  'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'atan2',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'exp', 'log', 'log10', 'log2', 'log1p', 'sqrt', 'cbrt', 'abs', 'sign',
  'floor', 'ceil', 'round', 'min', 'max', 'mod', 'pow', 'hypot',
] as const;

const FUNCTION_SET = new Set<string>(ALLOWED_FUNCTIONS);
const CONSTANTS = new Set(['pi', 'e', 'tau', 'PI', 'E']);
const ALLOWED_NODE_TYPES = new Set(['ConstantNode', 'SymbolNode', 'OperatorNode', 'ParenthesisNode', 'FunctionNode']);
const ALLOWED_OPERATORS = new Set(['add', 'subtract', 'multiply', 'divide', 'pow', 'unaryMinus', 'unaryPlus', 'mod', 'factorial']);

export const MAX_EXPRESSION_LENGTH = 300;
export const MAX_NODES = 250;

export type Scope = Record<string, number>;

export interface CompiledExpression {
  ok: true;
  source: string;
  tex: string;
  variables: string[];
  /** Evaluate with a scope; returns NaN for undefined/non-real results (never throws). */
  evaluate: (scope: Scope) => number;
}

export interface ExpressionError {
  ok: false;
  source: string;
  error: string;
}

export type ParseResult = CompiledExpression | ExpressionError;

const cache = new Map<string, ParseResult>();

function friendly(message: string): string {
  return message
    .replace(/^SyntaxError: /, '')
    .replace(/Unexpected end of expression/i, 'Expression ends unexpectedly — check for a missing operand or closing parenthesis')
    .replace(/Parenthesis \) expected/i, 'Missing closing parenthesis “)”')
    .replace(/Value expected/i, 'A number, variable or function was expected');
}

export function compileExpression(source: string, allowedVariables: readonly string[]): ParseResult {
  const key = `${source}\u0000${allowedVariables.join(',')}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const result = compileUncached(source, allowedVariables);
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  cache.set(key, result);
  return result;
}

function compileUncached(source: string, allowedVariables: readonly string[]): ParseResult {
  const src = source.trim();
  if (!src) return { ok: false, source, error: 'Enter an expression.' };
  if (src.length > MAX_EXPRESSION_LENGTH) return { ok: false, source, error: `Expression is too long (max ${MAX_EXPRESSION_LENGTH} characters).` };
  let node: MathNode;
  try {
    node = math.parse(src);
  } catch (err) {
    return { ok: false, source, error: friendly(String((err as Error).message ?? err)) };
  }
  const allowed = new Set(allowedVariables);
  let count = 0;
  let problem: string | null = null;
  const used = new Set<string>();
  node.traverse((n: MathNode, path: string, parent: MathNode | null) => {
    if (problem) return;
    count++;
    if (!ALLOWED_NODE_TYPES.has(n.type)) {
      problem = n.type === 'AssignmentNode' || n.type === 'FunctionAssignmentNode' ? 'Assignments are not allowed — enter an expression only.' : `Unsupported syntax (${n.type.replace('Node', '')}).`;
      return;
    }
    if (n.type === 'OperatorNode') {
      const fn = (n as unknown as { fn: string }).fn;
      if (!ALLOWED_OPERATORS.has(fn)) problem = `Operator “${(n as unknown as { op: string }).op}” is not supported.`;
    }
    if (n.type === 'FunctionNode') {
      const fnNode = (n as unknown as { fn: MathNode }).fn;
      if (fnNode.type !== 'SymbolNode') {
        problem = 'Unsupported function call.';
        return;
      }
      const name = (fnNode as unknown as { name: string }).name;
      if (!FUNCTION_SET.has(name)) problem = `Unknown function “${name}”. Supported: ${ALLOWED_FUNCTIONS.join(', ')}.`;
    }
    if (n.type === 'SymbolNode' && !(parent?.type === 'FunctionNode' && path === 'fn')) {
      const name = (n as unknown as { name: string }).name;
      if (CONSTANTS.has(name)) return;
      if (!allowed.has(name)) {
        problem = FUNCTION_SET.has(name)
          ? `“${name}” is a function — call it with parentheses, e.g. ${name}(x).`
          : `Unknown variable “${name}”. Allowed variables: ${allowedVariables.join(', ') || 'none'}.`;
        return;
      }
      used.add(name);
    }
  });
  if (!problem && count > MAX_NODES) problem = `Expression is too complex (${count} nodes, max ${MAX_NODES}).`;
  if (problem) return { ok: false, source, error: problem };
  let compiled: { evaluate: (scope?: object) => unknown };
  try {
    compiled = node.compile();
  } catch (err) {
    return { ok: false, source, error: friendly(String((err as Error).message ?? err)) };
  }
  let tex = src;
  try {
    tex = node.toTex({ parenthesis: 'auto', implicit: 'hide' });
  } catch {
    /* keep plain source */
  }
  const evaluate = (scope: Scope): number => {
    try {
      const v = compiled.evaluate(scope);
      return typeof v === 'number' ? v : NaN;
    } catch {
      return NaN;
    }
  };
  // Probe evaluation to surface runtime errors (e.g. wrong number of arguments) early.
  const probeScope: Scope = {};
  for (const v of allowedVariables) probeScope[v] = 0.5;
  try {
    compiled.evaluate(probeScope);
  } catch (err) {
    return { ok: false, source, error: friendly(String((err as Error).message ?? err)) };
  }
  return { ok: true, source: src, tex, variables: [...used], evaluate };
}

/** Convenience: compile or return null (for callers that only care about success). */
export function tryCompile(source: string, vars: readonly string[]): CompiledExpression | null {
  const r = compileExpression(source, vars);
  return r.ok ? r : null;
}
