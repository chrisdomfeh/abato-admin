import type { LoaderKind } from '@/lib/ui-state';
import { Button } from './ui';

/** The same three animations as the phone app. */
export function Loader({ kind }: { kind: LoaderKind }) {
  if (kind === 'secure') return (
    <div className="relative grid size-21 place-items-center" aria-hidden>
      <svg width="76" height="76" className="absolute" style={{ animation: 'spin360 1.3s ease-in-out infinite' }}><circle cx="38" cy="38" r="33" fill="none" strokeWidth="6" className="stroke-line" /><circle cx="38" cy="38" r="33" fill="none" stroke="#F7B21B" strokeWidth="6" strokeLinecap="round" strokeDasharray="62 146" /></svg>
      <svg width="36" height="36" style={{ animation: 'breathe .9s ease-in-out infinite alternate' }}><path d="M8 19l7 7 14-15" className="stroke-ink" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
  if (kind === 'bars') return (
    <div className="flex size-21 items-end justify-center gap-[7px] pb-3" aria-hidden>
      {([[40, 'fill-ink', 0.12], [60, 'fill-gold', 0], [28, 'fill-muted', 0.24]] as const).map(([h, c, d]) => <svg key={h} width="18" height={h} style={{ animation: `place .62s ease-in-out ${d}s infinite alternate`, transformOrigin: 'bottom' }}><rect width="18" height={h} rx="6" className={c} /></svg>)}
    </div>
  );
  return (
    <div className="relative size-21" aria-hidden>
      <svg width="34" height="40" className="absolute left-[25px] top-2.5" style={{ animation: 'slip 1.5s linear infinite' }}><rect x="1" y="1" width="32" height="38" rx="5" fill="#fff" strokeWidth="2" className="stroke-ink" /><path d="M10 18l5 5 9-10" stroke="#0E111A" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <svg width="76" height="44" className="absolute left-1 top-10" style={{ animation: 'nudge 1.5s linear infinite' }}><rect y="4" width="76" height="40" rx="10" fill="#F7B21B" /><rect x="16" y="10" width="44" height="5" rx="2.5" fill="#0E111A" /></svg>
    </div>
  );
}
/** Translucent, so what is behind it stays faintly visible. Fills its nearest positioned parent. */
export function LoadingScreen({ kind = 'bars', label, onCancel, delay = 0, fixed }: { kind?: LoaderKind; label: string; onCancel?: () => void; delay?: number; fixed?: boolean }) {
  return (
    <div role="status" className={`${fixed ? 'fixed z-50' : 'absolute z-20'} appear inset-0 flex items-start justify-center bg-bg/70 ${fixed ? 'items-center' : 'pt-[18vh]'}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="sticky top-[30vh] flex min-w-56 flex-col items-center rounded-[28px] bg-surface/95 px-8 pb-7 pt-5 shadow-xl shadow-black/10">
        <Loader kind={kind} /><p className="mt-2 text-center text-[17px] font-extrabold">{label}</p>
        {onCancel ? <Button tone="soft" className="mt-5" onClick={onCancel}>Cancel</Button> : null}
      </div>
    </div>
  );
}
