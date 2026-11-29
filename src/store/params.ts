/**
 * Typed, validated parameter stores.
 * Every explorer declares its parameters once (defaults, ranges, enums); the same schema powers
 * the UI, reset-to-defaults, and URL (de)serialisation with validation.
 */
import { createStore, useStore, type StoreApi } from 'zustand';

export interface NumberSpec { kind: 'number'; default: number; min: number; max: number; step?: number; int?: boolean }
export interface BoolSpec { kind: 'bool'; default: boolean }
export interface EnumSpec<T extends string> { kind: 'enum'; default: T; values: readonly T[] }
export interface StringSpec { kind: 'string'; default: string; maxLength: number }
export interface CustomSpec<T> { kind: 'custom'; default: T; encode: (v: T) => string; decode: (s: string) => T | null }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Spec = NumberSpec | BoolSpec | EnumSpec<string> | StringSpec | CustomSpec<any>;
export type Schema = Record<string, Spec>;

export const num = (d: number, min: number, max: number, step?: number, int = false): NumberSpec => ({ kind: 'number', default: d, min, max, step, int });
export const bool = (d: boolean): BoolSpec => ({ kind: 'bool', default: d });
export const enumOf = <T extends string>(values: readonly T[], d: T): EnumSpec<T> => ({ kind: 'enum', default: d, values });
export const str = (d: string, maxLength = 300): StringSpec => ({ kind: 'string', default: d, maxLength });
export const custom = <T>(d: T, encode: (v: T) => string, decode: (s: string) => T | null): CustomSpec<T> => ({ kind: 'custom', default: d, encode, decode });

export type Values<S extends Schema> = {
  [K in keyof S]: S[K] extends EnumSpec<infer E> ? E : S[K] extends CustomSpec<infer C> ? C : S[K] extends NumberSpec ? number : S[K] extends BoolSpec ? boolean : S[K] extends StringSpec ? string : never;
};

export interface ParamState<S extends Schema> {
  values: Values<S>;
  set: (patch: Partial<Values<S>>) => void;
  reset: () => void;
}

export interface ParamStore<S extends Schema> {
  schema: S;
  store: StoreApi<ParamState<S>>;
  defaults: () => Values<S>;
  use: <T>(selector: (v: Values<S>) => T) => T;
  get: () => Values<S>;
  set: (patch: Partial<Values<S>>) => void;
  reset: () => void;
  serialize: () => Record<string, string>;
  hydrate: (params: URLSearchParams) => string[];
  subscribe: (cb: () => void) => () => void;
}

function clampNumber(spec: NumberSpec, v: number): number {
  let x = Math.min(spec.max, Math.max(spec.min, v));
  if (spec.int) x = Math.round(x);
  return x;
}

function sanitize(spec: Spec, value: unknown): unknown {
  switch (spec.kind) {
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) ? clampNumber(spec, value) : spec.default;
    case 'bool':
      return typeof value === 'boolean' ? value : spec.default;
    case 'enum':
      return spec.values.includes(value as string) ? value : spec.default;
    case 'string':
      return typeof value === 'string' ? value.slice(0, spec.maxLength) : spec.default;
    default:
      return value === undefined ? spec.default : value;
  }
}

function encodeNumber(v: number): string {
  return String(Number(v.toPrecision(10)));
}

export function defineParams<S extends Schema>(schema: S): ParamStore<S> {
  const defaults = () => {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(schema)) {
      const d = schema[k].default;
      out[k] = typeof d === 'object' && d !== null ? structuredClone(d) : d;
    }
    return out as Values<S>;
  };
  const store = createStore<ParamState<S>>()((setState) => ({
    values: defaults(),
    set: (patch) =>
      setState((s) => {
        const next = { ...s.values } as Record<string, unknown>;
        for (const [k, v] of Object.entries(patch)) {
          if (!(k in schema)) continue;
          next[k] = sanitize(schema[k], v);
        }
        return { values: next as Values<S> };
      }),
    reset: () => setState({ values: defaults() }),
  }));

  const serialize = () => {
    const v = store.getState().values as Record<string, unknown>;
    const d = defaults() as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, spec] of Object.entries(schema)) {
      const value = v[k];
      let enc: string;
      if (spec.kind === 'number') enc = encodeNumber(value as number);
      else if (spec.kind === 'bool') enc = value ? '1' : '0';
      else if (spec.kind === 'custom') enc = (spec as CustomSpec<unknown>).encode(value);
      else enc = String(value);
      let defEnc: string;
      const dv = d[k];
      if (spec.kind === 'number') defEnc = encodeNumber(dv as number);
      else if (spec.kind === 'bool') defEnc = dv ? '1' : '0';
      else if (spec.kind === 'custom') defEnc = (spec as CustomSpec<unknown>).encode(dv);
      else defEnc = String(dv);
      if (enc !== defEnc) out[k] = enc;
    }
    return out;
  };

  /** Validates every incoming value; returns a list of rejected keys (for a non-blocking notice). */
  const hydrate = (params: URLSearchParams) => {
    const rejected: string[] = [];
    const patch: Record<string, unknown> = {};
    for (const [k, spec] of Object.entries(schema)) {
      const raw = params.get(k);
      if (raw === null) continue;
      if (raw.length > 2000) {
        rejected.push(k);
        continue;
      }
      switch (spec.kind) {
        case 'number': {
          const n = Number(raw);
          if (raw.trim() === '' || !Number.isFinite(n)) rejected.push(k);
          else patch[k] = n;
          break;
        }
        case 'bool':
          if (raw === '1' || raw === 'true') patch[k] = true;
          else if (raw === '0' || raw === 'false') patch[k] = false;
          else rejected.push(k);
          break;
        case 'enum':
          if (spec.values.includes(raw)) patch[k] = raw;
          else rejected.push(k);
          break;
        case 'string':
          patch[k] = raw.slice(0, spec.maxLength);
          break;
        case 'custom': {
          let decoded: unknown = null;
          try {
            decoded = (spec as CustomSpec<unknown>).decode(raw);
          } catch {
            decoded = null;
          }
          if (decoded === null) rejected.push(k);
          else patch[k] = decoded;
        }
      }
    }
    store.getState().reset();
    store.getState().set(patch as Partial<Values<S>>);
    return rejected;
  };

  return {
    schema,
    store,
    defaults,
    use: (selector) => useStore(store, (s) => selector(s.values)),
    get: () => store.getState().values,
    set: (patch) => store.getState().set(patch),
    reset: () => store.getState().reset(),
    serialize,
    hydrate,
    subscribe: (cb) => store.subscribe(cb),
  };
}
