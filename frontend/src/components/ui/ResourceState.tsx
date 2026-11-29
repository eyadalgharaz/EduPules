/**
 * <ResourceState> — renders the loading / error / empty / unauthorized /
 * not-implemented state of a `useResource` result, or its children when ready.
 *
 *   const r = useResource(() => AcademicAPI.sections.mine());
 *   <ResourceState resource={r} emptyTitle="No sections yet">
 *     {(sections) => <SectionGrid sections={sections} />}
 *   </ResourceState>
 */
import type { ReactNode } from 'react';
import { AlertTriangle, Loader2, Inbox, Lock, Construction, RefreshCcw } from 'lucide-react';
import type { Resource } from '../../lib/useResource';
import { ApiError } from '../../lib/api';
import { ownerForPath } from '../../lib/contractOwners';

interface Props<T> {
  resource: Resource<T>;
  children: (data: T) => ReactNode;
  emptyTitle?: string;
  emptyMessage?: string;
  /** Compact inline rendering (inside cards / table bodies). */
  compact?: boolean;
  /** Render children even when empty (component handles its own empty UI). */
  renderEmpty?: boolean;
}

function Shell({ icon, title, message, tone, action, compact }: {
  icon: ReactNode; title: string; message?: ReactNode; tone: string; action?: ReactNode; compact?: boolean;
}) {
  return (
    <div
      role="status"
      className={`flex ${compact ? 'flex-row items-center gap-3 p-3' : 'flex-col items-center justify-center gap-2 p-8 text-center'} rounded-xl border ${tone}`}
    >
      <div className="shrink-0">{icon}</div>
      <div className={compact ? 'text-left' : ''}>
        <p className="text-sm font-semibold">{title}</p>
        {message && <div className="text-xs opacity-80 mt-0.5">{message}</div>}
      </div>
      {action}
    </div>
  );
}

export function ResourceState<T>({ resource, children, emptyTitle, emptyMessage, compact, renderEmpty }: Props<T>) {
  const { status, data, error, reload } = resource;
  const retry = (
    <button
      onClick={reload}
      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg border border-current/30 hover:bg-black/5 dark:hover:bg-white/5"
    >
      <RefreshCcw size={12} /> Retry
    </button>
  );

  switch (status) {
    case 'idle':
      return null;
    case 'loading':
      return (
        <Shell compact={compact} tone="border-neutral-200 dark:border-neutral-800 text-neutral-500"
          icon={<Loader2 size={compact ? 16 : 22} className="animate-spin" />} title="Loading…" />
      );
    case 'unauthorized':
      return (
        <Shell compact={compact} tone="border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-900/10"
          icon={<Lock size={compact ? 16 : 22} />} title="Please sign in again" message="Your session has expired." />
      );
    case 'forbidden':
      return (
        <Shell compact={compact} tone="border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-900/10"
          icon={<Lock size={compact ? 16 : 22} />} title="You don't have access to this data"
          message="Ask an administrator to grant the required permission." />
      );
    case 'not_implemented': {
      const e = error instanceof ApiError ? error : null;
      const owner = e ? ownerForPath(e.path) : null;
      return (
        <Shell compact={compact} tone="border-sky-200 dark:border-sky-900/50 text-sky-700 dark:text-sky-400 bg-sky-50/50 dark:bg-sky-900/10"
          icon={<Construction size={compact ? 16 : 22} />} title="This feature is not connected yet"
          message={e ? (
            <span>
              API <code className="font-mono">{e.method} /api/v1{e.path}</code> is defined in the contract
              {owner ? <> owned by <strong>{owner.team}</strong> ({owner.contract})</> : null} but is not implemented on the server yet.
            </span>
          ) : undefined} />
      );
    }
    case 'error':
      return (
        <Shell compact={compact} tone="border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 bg-red-50/50 dark:bg-red-900/10"
          icon={<AlertTriangle size={compact ? 16 : 22} />} title="Couldn't load this data"
          message={error?.message} action={retry} />
      );
    case 'empty':
      if (renderEmpty && data !== null) return <>{children(data)}</>;
      return (
        <Shell compact={compact} tone="border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500"
          icon={<Inbox size={compact ? 16 : 22} />} title={emptyTitle ?? 'Nothing here yet'} message={emptyMessage} />
      );
    case 'ready':
      return <>{children(data as T)}</>;
  }
}

/**
 * Page-level wrapper: while data is not ready it renders the page title and
 * the state block; once ready it renders the original page view.
 */
export function PageResource<T>({ resource, title, subtitle, children, emptyTitle, emptyMessage, renderEmpty }: Props<T> & { title: string; subtitle?: string }) {
  const ready = resource.status === 'ready' || (renderEmpty && resource.status === 'empty' && resource.data !== null);
  if (ready) return <>{children(resource.data as T)}</>;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">{title}</h1>
        {subtitle && <p className="text-sm text-neutral-500 mt-0.5">{subtitle}</p>}
      </div>
      <ResourceState resource={resource} emptyTitle={emptyTitle} emptyMessage={emptyMessage}>{children}</ResourceState>
    </div>
  );
}

/** Inline banner for a failed mutation (save/submit). */
export function MutationError({ error }: { error: Error | null }) {
  if (!error) return null;
  const e = error instanceof ApiError ? error : null;
  const notImpl = e?.isNotImplemented;
  return (
    <div role="alert" className={`text-xs rounded-lg px-3 py-2 border ${notImpl
      ? 'border-sky-200 text-sky-700 bg-sky-50 dark:bg-sky-900/10 dark:border-sky-900/50 dark:text-sky-400'
      : 'border-red-200 text-red-700 bg-red-50 dark:bg-red-900/10 dark:border-red-900/50 dark:text-red-400'}`}>
      {notImpl
        ? <>Not saved — <code className="font-mono">{e!.method} /api/v1{e!.path}</code> is not implemented on the server yet{(() => { const o = ownerForPath(e!.path); return o ? ` (${o.team})` : ''; })()}.</>
        : <>Not saved — {error.message}</>}
    </div>
  );
}

/** Small helper: "—" for missing values instead of fabricated numbers. */
export function fmt(v: number | null | undefined, suffix = '', digits = 1): string {
  return v === null || v === undefined || Number.isNaN(v) ? '—' : `${Number(v).toFixed(digits)}${suffix}`;
}
