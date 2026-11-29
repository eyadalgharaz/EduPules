/**
 * persist() — replaces the old "fake success" toasts.
 *
 * Before: buttons such as "Save", "Send warning", "Create module" only showed
 * a green "✓ saved" toast; nothing was sent to any server.
 * Now: the action calls its contract endpoint and the toast reports the REAL
 * outcome. Failures (including "endpoint not implemented yet") are shown with
 * a leading "✗" so the toast renders in the error style.
 */
import { apiFetch, ApiError } from './api';
import { ownerForPath } from './contractOwners';

export function failureText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.isNotImplemented) {
      const o = ownerForPath(e.path);
      return `Not saved — ${e.method} /api/v1${e.path} is not implemented yet${o ? ` (${o.team})` : ''}`;
    }
    return `Not saved — ${e.message}`;
  }
  return `Not saved — ${e instanceof Error ? e.message : String(e)}`;
}

export async function persist(
  show: (msg: string) => void,
  okMessage: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<boolean> {
  try {
    await apiFetch(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    show(okMessage);
    return true;
  } catch (e) {
    show('✗ ' + failureText(e));
    return false;
  }
}

/** Tailwind classes for a toast: error style when the message starts with ✗. */
export const toastClass = (msg: string) =>
  msg.startsWith('✗') ? 'bg-red-600' : 'bg-emerald-600';
export const toastText = (msg: string) => (msg.startsWith('✗') ? msg : `✓ ${msg}`);
