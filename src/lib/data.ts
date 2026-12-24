import { keepPreviousData, QueryClient, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { create } from 'zustand';
import { ApiError, get, qs } from './api';

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 10000, retry: (n, e) => n < 1 && !(e instanceof ApiError && e.status < 500) } } });
export const refresh = () => queryClient.invalidateQueries();

export interface Me { id: string; name: string; email: string; avatarUrl: string | null; role: 'owner' | 'manager' | 'support' }
export const useMe = create<{ me: Me | null }>(() => ({ me: null }));
const RANK = { support: 1, manager: 2, owner: 3 };
/** The server checks this too. Here it only hides buttons that would not work. */
export const useCan = () => { const role = useMe((s) => s.me?.role ?? 'support'); return (need: Me['role']) => RANK[role] >= RANK[need]; };

export const useApi = <T = any>(path: string, o: { every?: number; enabled?: boolean } = {}) =>
  useQuery<T>({ queryKey: [path], queryFn: ({ signal }) => get<T>(path, signal), refetchInterval: o.every, enabled: o.enabled, placeholderData: keepPreviousData });

export interface Page<T = any> { rows: T[]; total: number; size: number }
/** Filters live in the address bar, so a filtered list can be bookmarked and Back works. */
export function useList<T = any>(path: string, keys: string[], fixed: Record<string, string> = {}) {
  const [params, setParams] = useSearchParams();
  const value = (k: string) => params.get(k) ?? '';
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); return n; }, { replace: k === 'q' });
  const filters = Object.fromEntries(['q', ...keys].map((k) => [k, value(k)])), page = Number(value('page')) || 1;
  const query = useApi<Page<T>>(path + qs({ ...fixed, ...filters, page: page > 1 ? page : undefined }));
  return { query, value, set, page, filters };
}
