import { useState } from 'react';
import { day } from '@/lib/format';

/** One bar for each day. Hover, focus or tap a day to read it. "Table" shows the same numbers as text. */
export function DayChart({ data, format, label, table }: { data: { date: string; value: number }[]; format: (n: number) => string; label: string; table: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value)), mag = 10 ** Math.floor(Math.log10(Math.max(1, max / 4))), step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s * 4 >= max && Number.isInteger(s)) ?? mag * 10, top = Math.max(4, step * 4);
  const every = Math.ceil(data.length / 6), short = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  if (table) return <div className="max-h-72 overflow-y-auto" tabIndex={0}><table className="w-full text-[14px]" aria-label={label}><tbody>{[...data].reverse().map((d) => <tr key={d.date} className="border-b border-line last:border-0"><th scope="row" className="py-2 text-left font-medium">{day(d.date)}</th><td className="num py-2 text-right font-bold">{format(d.value)}</td></tr>)}</tbody></table></div>;
  const on = at === null ? null : data[at];
  return (
    <div role="img" aria-label={`${label} for each day. Choose Table to read every number.`}>
      <div className="flex h-60">
        <div className="num relative w-18 shrink-0 text-right text-[12px] text-muted">{[4, 3, 2, 1, 0].map((i) => <span key={i} className="absolute right-3 -translate-y-1/2" style={{ top: `${100 - i * 25}%` }}>{format((top / 4) * i)}</span>)}</div>
        <div className="relative flex-1" onMouseLeave={() => setAt(null)}>
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`absolute inset-x-0 border-t ${i ? 'border-line/70' : 'border-muted/60'}`} style={{ bottom: `${i * 25}%` }} />)}
          <div className="absolute inset-0 flex">{data.map((d, i) => <div key={d.date} onMouseEnter={() => setAt(i)} onClick={() => setAt(i)} className={`flex flex-1 items-end justify-center px-px ${at === i ? 'bg-raised/70' : ''}`}><div className="w-full max-w-6 rounded-t-[4px] bg-bar transition-opacity" style={{ height: `${(d.value / top) * 100}%`, minHeight: d.value ? 2 : 0, opacity: at === null || at === i ? 1 : 0.55 }} /></div>)}</div>
          {on ? <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-night px-3 py-2 text-center text-white shadow-lg" style={{ left: `clamp(56px, ${((at! + 0.5) / data.length) * 100}%, calc(100% - 56px))` }}><span className="num block text-[15px] font-extrabold">{format(on.value)}</span><span className="block text-[12px] text-nightmuted">{day(on.date)}</span></div> : null}
        </div>
      </div>
      <div className="ml-18 mt-2 flex text-[12px] text-muted">{data.map((d, i) => <span key={d.date} className="relative h-4 flex-1">{(data.length - 1 - i) % every === 0 ? <span className={`absolute whitespace-nowrap ${i === data.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}>{short(d.date)}</span> : null}</span>)}</div>
    </div>
  );
}
