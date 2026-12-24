import { createClient } from '@supabase/supabase-js';

const clean = (v?: string) => (v ?? '').trim().replace(/\/+$/, '');
export const env = { api: clean(import.meta.env.VITE_API_URL), supabase: clean(import.meta.env.VITE_SUPABASE_URL), key: clean(import.meta.env.VITE_SUPABASE_ANON_KEY) };
export const configured = !!(env.api && env.supabase && env.key);
export const supabase = configured ? createClient(env.supabase, env.key, { auth: { flowType: 'pkce' } }) : null;

export class ApiError extends Error { constructor(message: string, public code: string, public status: number) { super(message); } }
export const isAbort = (e: unknown) => (e as Error)?.name === 'AbortError';
export const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : 'We could not reach the server. If it was asleep, wait a minute and try again.');

async function request(method: string, path: string, o: { body?: object; signal?: AbortSignal } = {}) {
  const token = (await supabase!.auth.getSession()).data.session?.access_token;
  // A sleeping server on Render needs about a minute to wake up.
  const timer = AbortSignal.timeout(75000), signal = o.signal ? AbortSignal.any([o.signal, timer]) : timer;
  let res: Response;
  try {
    res = await fetch(`${env.api}/admin${path}`, { method, signal, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(o.body ? { 'Content-Type': 'application/json' } : {}), ...(method === 'POST' ? { 'Idempotency-Key': crypto.randomUUID() } : {}) }, body: o.body && JSON.stringify(o.body) });
  } catch (e) {
    if (timer.aborted) throw new ApiError('The server is taking too long. Please try again.', 'timeout', 408);
    throw e;
  }
  if (!res.ok) {
    const e = await res.json().catch(() => null);
    throw new ApiError(e?.error?.message ?? 'Something went wrong on the server.', e?.error?.code ?? 'server_error', res.status);
  }
  return res;
}
export const get = async <T = any>(path: string, signal?: AbortSignal): Promise<T> => (await request('GET', path, { signal })).json();
export async function send<T = any>(method: 'POST' | 'PATCH' | 'DELETE', path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const text = await (await request(method, path, { body: body ?? (method === 'DELETE' ? undefined : {}), signal })).text();
  return (text ? JSON.parse(text) : null) as T;
}
export async function download(path: string, name: string, signal?: AbortSignal) {
  const url = URL.createObjectURL(await (await request('GET', path, { signal })).blob());
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
/** Builds "?a=1&b=2" and leaves out empty values. */
export const qs = (o: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]));
  return p.size ? `?${p}` : '';
};
