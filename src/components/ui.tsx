import { ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Search, X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { isAbort, messageOf } from '@/lib/api';
import { count } from '@/lib/format';
import { useUi, type Ask, type FormField } from '@/lib/ui-state';
import { LoadingScreen } from './Loader';

/* ---------- Buttons ---------- */
const TONE = { primary: 'bg-primary text-onprimary hover:opacity-90', gold: 'bg-gold text-ongold hover:brightness-105', soft: 'bg-raised text-ink hover:bg-line', plain: 'text-ink hover:bg-raised', danger: 'bg-danger/12 text-danger hover:bg-danger/20', dangerSolid: 'bg-danger text-white hover:opacity-90 dark:text-ongold' };
const shape = 'inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4.5 text-[14px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40';
export const Button = ({ tone = 'primary', icon: I, className = '', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof TONE; icon?: LucideIcon }) => <button type="button" {...p} className={`${shape} ${TONE[tone]} ${className}`}>{I ? <I size={17} aria-hidden /> : null}{children}</button>;
export const IconButton = ({ icon: I, label, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) => <button type="button" aria-label={label} title={label} {...p} className={`grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-raised disabled:opacity-40 ${className}`}><I size={19} aria-hidden /></button>;

/* ---------- Layout ---------- */
export function PageHead({ title, note, back, children }: { title: ReactNode; note?: ReactNode; back?: string; children?: ReactNode }) {
  const go = useNavigate();
  return (
    <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
      {back ? <IconButton icon={ChevronLeft} label="Go back" className="-ml-1 bg-surface" onClick={() => (window.history.state?.idx > 0 ? go(-1) : go(back))} /> : null}
      <div className="mr-auto min-w-0"><h1 className="text-[26px] font-black leading-tight text-balance">{title}</h1>{note ? <p className="mt-0.5 text-[14px] text-muted">{note}</p> : null}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </header>
  );
}
export const Card = ({ title, action, children, className = '', flush }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) => (
  <section className={`min-w-0 rounded-[22px] bg-surface ${className}`}>{title ? <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 px-5 pt-4.5"><h2 className="text-[17px] font-extrabold">{title}</h2>{action}</div> : null}<div className={flush ? 'pt-2' : 'p-5'}>{children}</div></section>
);
export const Empty = ({ icon: I = CircleCheck, title, body, children }: { icon?: LucideIcon; title: string; body?: string; children?: ReactNode }) => <div className="flex flex-col items-center px-6 py-12 text-center"><span className="mb-3.5 grid size-13 place-items-center rounded-full bg-raised"><I size={23} aria-hidden /></span><p className="text-[17px] font-extrabold">{title}</p>{body ? <p className="mt-1 max-w-sm text-muted">{body}</p> : null}{children ? <div className="mt-5">{children}</div> : null}</div>;
/** Shows the loader, an error with a retry button, or the page. */
export function Load<T>({ q, label, children }: { q: { data?: T; error: unknown; isLoading: boolean; refetch: () => unknown }; label: string; children: (d: T) => ReactNode }) {
  const go = useNavigate();
  if (q.data !== undefined) return <>{children(q.data)}</>;
  if (q.error) return <div className="rounded-[22px] bg-surface"><Empty icon={CircleAlert} title="That did not load" body={messageOf(q.error)}><Button onClick={() => q.refetch()}>Try again</Button></Empty></div>;
  return <div className="relative min-h-[60vh]"><LoadingScreen label={label} delay={120} onCancel={() => go(-1)} /></div>;
}
export const Facts = ({ rows }: { rows: ([string, ReactNode] | null | false | undefined)[] }) => <dl className="divide-y divide-line">{rows.filter((r): r is [string, ReactNode] => !!r).map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-6 py-2.5"><dt className="shrink-0 text-[14px] text-muted">{k}</dt><dd className="min-w-0 text-right text-[14px] font-bold [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>;
export const Tile = ({ label, value, note, to }: { label: string; value: ReactNode; note?: ReactNode; to?: string }) => {
  const body = <><p className="text-[14px] text-muted">{label}</p><p className="num mt-1 text-[19px] font-black sm:text-[25px] leading-tight">{value}</p>{note ? <p className="mt-1 text-[13px] text-muted">{note}</p> : null}</>;
  return to ? <Link to={to} className="block rounded-[22px] bg-surface p-4 transition sm:p-5 hover:bg-raised">{body}</Link> : <div className="rounded-[22px] bg-surface p-4 sm:p-5">{body}</div>;
};
export const A = ({ to, children, className = '' }: { to: string; children: ReactNode; className?: string }) => <Link to={to} onClick={(e) => e.stopPropagation()} className={`font-bold underline decoration-line decoration-2 underline-offset-3 hover:decoration-gold ${className}`}>{children}</Link>;

/* ---------- Small parts ---------- */
const LOOKS = [['#F7B21B', '#0E111A'], ['#1F5F4D', '#fff'], ['#B5472B', '#fff'], ['#2C3F6B', '#fff'], ['#EADFC5', '#0E111A'], ['#6B3E57', '#fff']];
export function Avatar({ name, url, size = 38 }: { name: string; url?: string | null; size?: number }) {
  const [bad, setBad] = useState(false), [bg, fg] = LOOKS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % LOOKS.length], box = { width: size, height: size, borderRadius: size * 0.34 };
  return url && !bad ? <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} style={box} className="shrink-0 object-cover" /> : <span aria-hidden className="grid shrink-0 place-items-center font-black" style={{ ...box, background: bg, color: fg, fontSize: size * 0.36 }}>{name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'}</span>;
}
const PILL: Record<string, [string, string]> = {
  draft: ['Draft', 'q'], scheduled: ['Scheduled', 'q'], live: ['Live', 'gold'], paused: ['Paused', 'bad'], ended: ['In review', 'dark'], settled: ['Paid out', 'ok'], cancelled: ['Cancelled', 'q'], hold: ['On hold', 'bad'],
  success: ['Paid', 'ok'], pending: ['Waiting', 'gold'], failed: ['Failed', 'bad'], paid: ['Sent', 'ok'], sending: ['Sent, no answer yet', 'gold'], needed: ['Refund waiting', 'gold'], sent: ['Refund sent', 'q'], done: ['Refunded', 'q'], refund_failed: ['Refund failed', 'bad'],
  approved: ['In', 'ok'], rejected: ['Turned down', 'q'], disqualified: ['Removed', 'bad'], verified: ['Verified', 'ok'], suspended: ['Paused', 'bad'], open: ['Open', 'gold'], closed: ['Closed', 'q'],
};
const PILL_TONE: Record<string, string> = { q: 'bg-raised text-ink', gold: 'bg-gold text-ongold', ok: 'bg-success/14 text-success', bad: 'bg-danger/14 text-danger', dark: 'bg-night text-white dark:bg-white dark:text-ongold' };
export const Pill = ({ s }: { s: string }) => { const [label, tone] = PILL[s] ?? [s, 'q']; return <span className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-extrabold leading-tight sm:whitespace-nowrap ${PILL_TONE[tone]}`}>{label}</span>; };
export const refundState = (p: { status: string; refundState: string | null }) => (p.refundState === 'failed' ? 'refund_failed' : p.refundState ?? p.status);

/* ---------- Tables ---------- */
export interface Col<T> { head: string; cell: (r: T) => ReactNode; right?: boolean; from?: 'sm' | 'md' | 'lg' | 'xl'; wide?: boolean }
const FROM = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', lg: 'hidden lg:table-cell', xl: 'hidden xl:table-cell' };
export function Table<T>({ cols, rows, id, onRow, label }: { cols: Col<T>[]; rows: T[]; id: (r: T) => string; onRow?: (r: T) => void; label: string }) {
  const cls = (c: Col<T>) => `${c.right ? 'text-right' : 'text-left'} ${c.from ? FROM[c.from] : ''} px-2.5 first:pl-5 last:pr-5`;
  return (
    <div className="overflow-x-auto"><table className="w-full border-collapse text-[14px]" aria-label={label}>
      <thead><tr className="border-b border-line">{cols.map((c) => <th key={c.head} scope="col" className={`${cls(c)} whitespace-nowrap py-2.5 text-[13px] font-bold text-muted`}>{c.head}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={id(r)} tabIndex={onRow ? 0 : undefined} onClick={onRow && (() => { if (!window.getSelection()?.toString()) onRow(r); })} onKeyDown={onRow && ((e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onRow(r); })} className={`border-b border-line last:border-0 ${onRow ? 'cursor-pointer transition-colors hover:bg-raised/60 focus-visible:-outline-offset-3' : ''}`}>{cols.map((c) => <td key={c.head} className={`${cls(c)} ${c.right ? 'num' : ''} ${c.wide ? 'min-w-30 sm:min-w-44' : ''} py-3 align-middle`}>{c.cell(r)}</td>)}</tr>)}</tbody>
    </table></div>
  );
}
export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  if (total <= size) return null;
  return <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[14px]"><span className="num text-muted">{count((page - 1) * size + 1)} to {count(Math.min(page * size, total))} of {count(total)}</span><span className="flex gap-1"><IconButton icon={ChevronLeft} label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} /><IconButton icon={ChevronRight} label="Next page" disabled={page * size >= total} onClick={() => onPage(page + 1)} /></span></nav>;
}

/* ---------- Inputs ---------- */
export const inputClass = 'w-full rounded-2xl border-2 border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink outline-none transition placeholder:text-muted focus:border-gold';
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [text, setText] = useState(value), sent = useRef(value);
  useEffect(() => { if (value !== sent.current) { sent.current = value; setText(value); } }, [value]);
  useEffect(() => { if (text === sent.current) return; const t = setTimeout(() => { sent.current = text; onChange(text.trim()); }, 300); return () => clearTimeout(t); }, [text]);
  return <label className="relative block min-w-0 flex-1 basis-64"><span className="sr-only">Search</span><Search size={18} aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className={`${inputClass} rounded-full! py-2! pl-11! pr-10!`} />{text ? <button type="button" aria-label="Clear search" onClick={() => setText('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted"><X size={16} /></button> : null}</label>;
}
export function Tabs<T extends string>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  return <div role="group" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-raised p-1">{options.map(([v, l]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`min-h-8.5 whitespace-nowrap rounded-full px-3.5 text-[14px] font-bold transition ${v === value ? 'bg-primary text-onprimary' : 'hover:bg-line'}`}>{l}</button>)}</div>;
}
export function Switch({ on, label, detail, onChange, disabled }: { on: boolean; label: string; detail: string; onChange: () => void; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onChange} className="flex w-full items-center gap-4 py-3 text-left disabled:opacity-50"><span className="flex-1"><span className="block font-bold">{label}</span><span className="block text-[14px] text-muted">{detail}</span></span><span className={`flex h-7.5 w-12.5 shrink-0 items-center rounded-full px-1 transition-colors ${on ? 'bg-danger' : 'bg-raised'}`}><span className={`size-5.5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} /></span></button>;
}
function Input({ f, value, set, first }: { f: FormField; value: string; set: (v: string) => void; first?: boolean }) {
  const id = useId(), p = { id, value, autoFocus: first, placeholder: f.placeholder, maxLength: f.max, className: inputClass };
  return <div className="mt-4"><label htmlFor={id} className="mb-1.5 block text-[14px] font-bold">{f.label}</label>
    {f.type === 'area' ? <textarea rows={3} {...p} onChange={(e) => set(e.target.value)} /> : f.type === 'select' ? <select id={id} value={value} autoFocus={first} className={inputClass} onChange={(e) => set(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : <input type={f.type === 'number' ? 'text' : f.type ?? 'text'} inputMode={f.type === 'number' ? 'decimal' : undefined} {...p} onChange={(e) => set(e.target.value)} />}
    {f.hint ? <p className="mt-1.5 text-[13px] text-muted">{f.hint}</p> : null}</div>;
}

/* ---------- Dialogs ---------- */
export function Modal({ onClose, label, children, wide, busy }: { onClose: () => void; label: string; children: ReactNode; wide?: boolean; busy?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} className={`w-[calc(100vw-32px)] ${wide ? 'max-w-2xl' : 'max-w-[440px]'}`}><div className="rise relative max-h-[calc(100dvh-40px)] overflow-y-auto rounded-[28px] bg-surface">{children}{busy}</div></dialog>;
}
function AskDialog({ a }: { a: Ask }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries((a.fields ?? []).map((f) => [f.name, f.value ?? f.options?.[0]?.value ?? '']))), [error, setError] = useState(''), [ctrl, setCtrl] = useState<AbortController | null>(null);
  const close = () => { if (ctrl) ctrl.abort(); else useUi.setState({ ask: null }); };
  const missing = (a.fields ?? []).some((f) => !f.optional && !v[f.name]?.trim());
  const go = async () => {
    if (missing || ctrl) return;
    const c = new AbortController(); setCtrl(c); setError('');
    try { await a.run(v, c.signal); useUi.setState({ ask: null }); if (a.done) useUi.setState({ toast: { id: Date.now(), text: a.done } }); } catch (e) { setError(isAbort(e) ? 'Request cancelled. If it had already reached the server, the change shows up after a refresh.' : messageOf(e)); setCtrl(null); }
  };
  return (
    <Modal label={a.title} onClose={close} busy={ctrl ? <LoadingScreenIn label={a.busy ?? 'Saving'} kind={a.loader ?? 'ballot'} cancel={() => ctrl.abort()} /> : null}>
      <form className="p-6" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <h2 className="text-[21px] font-black leading-tight text-balance">{a.title}</h2>{a.body ? <div className="mt-2 text-muted">{a.body}</div> : null}
        {a.fields?.map((f, i) => <Input key={f.name} f={f} first={i === 0} value={v[f.name]} set={(x) => setV((o) => ({ ...o, [f.name]: x }))} />)}
        {error ? <p role="alert" className="mt-4 rounded-2xl bg-danger/12 px-4 py-3 text-[14px] font-bold text-danger">{error}</p> : null}
        <div className="mt-6 flex flex-wrap justify-end gap-2"><Button tone="soft" autoFocus={!a.fields?.length} onClick={close}>{a.cancel ?? 'Cancel'}</Button><Button type="submit" tone={a.danger ? 'dangerSolid' : 'primary'} disabled={missing}>{a.confirm}</Button></div>
      </form>
    </Modal>
  );
}
const LoadingScreenIn = ({ label, kind, cancel }: { label: string; kind: Ask['loader']; cancel: () => void }) => <div className="absolute inset-0 z-10 [&>div]:items-center [&>div]:pt-0"><LoadingScreen kind={kind} label={label} onCancel={cancel} /></div>;

export function Overlays() {
  const { ask, toast, busy } = useUi();
  useEffect(() => { if (!toast) return; const t = setTimeout(() => useUi.setState({ toast: null }), toast.bad ? 6000 : 3200); return () => clearTimeout(t); }, [toast]);
  return (
    <>
      {busy ? <LoadingScreen fixed kind={busy.kind} label={busy.label} onCancel={busy.cancel} /> : null}
      {ask ? <AskDialog key={ask.key} a={ask} /> : null}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-60 flex justify-center">{toast ? <p key={toast.id} className="rise flex max-w-md items-center gap-3 rounded-full border border-white/10 bg-night py-3 pl-4 pr-6 text-[14px] font-bold text-white shadow-xl">{toast.bad ? <CircleAlert size={19} className="shrink-0 text-[#FF8078]" /> : <CircleCheck size={19} className="shrink-0 text-gold" />}{toast.text}</p> : null}</div>
    </>
  );
}
