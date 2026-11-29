/**
 * useResource — the single data-loading hook for production pages.
 *
 * It exposes an explicit status so every page renders a real loading, error,
 * empty, unauthorized or "contract not implemented yet" state. It NEVER
 * substitutes fake data when a request fails.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from './api';

export type ResourceStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'empty'
  | 'error'
  | 'unauthorized'
  | 'forbidden'
  | 'not_implemented';

export interface Resource<T> {
  status: ResourceStatus;
  data: T | null;
  error: ApiError | Error | null;
  reload: () => void;
}

interface Options<T> {
  /** Skip the request (e.g. while an id is not selected yet). */
  enabled?: boolean;
  /** Decide whether a successful payload is "empty". Defaults: [] / null / {} with only empty arrays. */
  isEmpty?: (data: T) => boolean;
}

function defaultIsEmpty(data: unknown): boolean {
  if (data === null || data === undefined) return true;
  if (Array.isArray(data)) return data.length === 0;
  return false;
}

export function statusForError(err: unknown): ResourceStatus {
  if (err instanceof ApiError) {
    if (err.status === 401) return 'unauthorized';
    if (err.status === 403) return 'forbidden';
    if (err.isNotImplemented) return 'not_implemented';
  }
  return 'error';
}

export function useResource<T>(
  fetcher: () => Promise<T>,
  deps: ReadonlyArray<unknown> = [],
  options: Options<T> = {},
): Resource<T> {
  const enabled = options.enabled !== false;
  const isEmpty = options.isEmpty ?? (defaultIsEmpty as (d: T) => boolean);
  const [state, setState] = useState<Omit<Resource<T>, 'reload'>>({
    status: enabled ? 'loading' : 'idle',
    data: null,
    error: null,
  });
  const seq = useRef(0);

  const load = useCallback(() => {
    if (!enabled) {
      setState({ status: 'idle', data: null, error: null });
      return;
    }
    const mySeq = ++seq.current;
    setState(prev => ({ ...prev, status: 'loading', error: null }));
    fetcher()
      .then(data => {
        if (mySeq !== seq.current) return;
        setState({ status: isEmpty(data) ? 'empty' : 'ready', data, error: null });
      })
      .catch((err: unknown) => {
        if (mySeq !== seq.current) return;
        setState({
          status: statusForError(err),
          data: null,
          error: err instanceof Error ? err : new Error(String(err)),
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  useEffect(() => {
    load();
    return () => { seq.current++; };
  }, [load]);

  return { ...state, reload: load };
}

/**
 * Combine several resources into one page-level resource. The combined status
 * is the "worst" member status (loading > unauthorized > forbidden > error >
 * not_implemented); when every member succeeded, data holds each member's
 * payload (empty members contribute their empty payload, e.g. []).
 */
const SEVERITY: ResourceStatus[] = ['loading', 'unauthorized', 'forbidden', 'error', 'not_implemented'];
export function combineResources<M extends Record<string, Resource<unknown>>>(
  members: M,
): Resource<{ [K in keyof M]: NonNullable<M[K]['data']> }> {
  const list = Object.values(members);
  const reload = () => list.forEach(r => r.reload());
  for (const s of SEVERITY) {
    const hit = list.find(r => r.status === s);
    if (hit) return { status: s, data: null, error: hit.error, reload };
  }
  const data = Object.fromEntries(
    Object.entries(members).map(([k, r]) => [k, r.data ?? []]),
  ) as { [K in keyof M]: NonNullable<M[K]['data']> };
  const allEmpty = list.every(r => r.status === 'empty' || r.status === 'idle');
  return { status: allEmpty ? 'empty' : 'ready', data, error: null, reload };
}

/**
 * Run a mutation and surface its real outcome. Returns the result, or throws.
 * Use together with local UI state; never show "Saved" before this resolves.
 */
export function useMutation<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | Error | null>(null);
  const [status, setStatus] = useState<ResourceStatus>('idle');

  const run = useCallback(async (...args: TArgs): Promise<TResult | undefined> => {
    setPending(true);
    setError(null);
    try {
      const r = await fn(...args);
      setStatus('ready');
      return r;
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      setStatus(statusForError(e));
      return undefined;
    } finally {
      setPending(false);
    }
  }, [fn]);

  return { run, pending, error, status };
}
