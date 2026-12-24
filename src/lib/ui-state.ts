import type { ReactNode } from 'react';
import { create } from 'zustand';
import { isAbort, messageOf } from './api';

export type LoaderKind = 'ballot' | 'secure' | 'bars';
export interface FormField { name: string; label: string; value?: string; type?: 'text' | 'email' | 'number' | 'area' | 'select'; options?: { value: string; label: string }[]; placeholder?: string; hint?: string; max?: number; optional?: boolean }
export interface Ask {
  title: string; body?: ReactNode; confirm: string; cancel?: string; danger?: boolean; fields?: FormField[]; loader?: LoaderKind; busy?: string;
  /** Runs when the person confirms. The dialog stays open when it fails, so nothing typed is lost. */
  run: (values: Record<string, string>, signal: AbortSignal) => Promise<unknown>;
  done?: string;
}
interface State { ask: (Ask & { key: number }) | null; toast: { id: number; text: string; bad?: boolean } | null; busy: { label: string; kind: LoaderKind; cancel: () => void } | null }
export const useUi = create<State>(() => ({ ask: null, toast: null, busy: null }));
let n = 0;
export const ask = (a: Ask) => useUi.setState({ ask: { ...a, key: ++n } });
export const toast = (text: string, bad = false) => useUi.setState({ toast: { id: ++n, text, bad } });
export const reasonField = (label = 'Reason'): FormField => ({ name: 'reason', label, type: 'area', max: 500, placeholder: 'Your team sees this in the activity log' });

/** For work without a dialog. Shows the translucent loading screen with a Cancel button. */
export async function runBusy<T>(label: string, task: (s: AbortSignal) => Promise<T>, kind: LoaderKind = 'ballot'): Promise<T | undefined> {
  const ctrl = new AbortController(), busy = { label, kind, cancel: () => ctrl.abort() };
  useUi.setState({ busy });
  try { return await task(ctrl.signal); } catch (e) { isAbort(e) ? toast('Request cancelled') : toast(messageOf(e), true); return undefined; } finally { if (useUi.getState().busy === busy) useUi.setState({ busy: null }); }
}

export type ThemeMode = 'system' | 'light' | 'dark';
const dark = window.matchMedia('(prefers-color-scheme: dark)');
const read = (): ThemeMode => { try { return (localStorage.getItem('abato.theme') as ThemeMode) || 'system'; } catch { return 'system'; } };
const paint = (m: ThemeMode) => document.documentElement.classList.toggle('dark', m === 'dark' || (m === 'system' && dark.matches));
export const useTheme = create<{ mode: ThemeMode; set: (m: ThemeMode) => void }>((set) => ({ mode: read(), set: (mode) => { try { localStorage.setItem('abato.theme', mode); } catch { /* private window */ } paint(mode); set({ mode }); } }));
dark.addEventListener('change', () => paint(useTheme.getState().mode));
