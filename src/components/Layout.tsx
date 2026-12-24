import { Activity, Banknote, CreditCard, Flag, Gift, House, LogOut, Megaphone, Menu, MonitorCog, Moon, Search, Settings, Sun, SunMoon, Trophy, Users, X, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { supabase } from '@/lib/api';
import { queryClient, useApi, useMe } from '@/lib/data';
import { count, ROLE } from '@/lib/format';
import { ask, useTheme, type ThemeMode } from '@/lib/ui-state';
import { Avatar, IconButton, Modal } from './ui';

type Item = [to: string, label: string, icon: LucideIcon, badge?: string];
const NAV: Item[][] = [
  [['/', 'Overview', House], ['/campaigns', 'Campaigns', Trophy, 'inReview'], ['/people', 'People', Users]],
  [['/payments', 'Payments', CreditCard, 'failedRefunds'], ['/withdrawals', 'Withdrawals', Banknote, 'slowWithdrawals'], ['/prizes', 'Unclaimed prizes', Gift, 'unclaimedPrizes']],
  [['/reports', 'Reports', Flag, 'reports'], ['/announcements', 'Announcements', Megaphone]],
  [['/system', 'System', MonitorCog, 'alerts'], ['/activity', 'Activity log', Activity], ['/settings', 'Settings', Settings]],
];
export const signOut = () => ask({ title: 'Do you want to log out?', body: 'You can sign in again with the same Google account.', confirm: 'Log out', cancel: 'Stay signed in', danger: true, loader: 'secure', busy: 'Logging out', run: async () => { await supabase!.auth.signOut(); queryClient.clear(); useMe.setState({ me: null }); } });

function ThemePick() {
  const { mode, set } = useTheme(), next: Record<ThemeMode, [ThemeMode, LucideIcon, string]> = { system: ['light', SunMoon, 'Same as computer'], light: ['dark', Sun, 'Light'], dark: ['system', Moon, 'Dark'] }, [to, I, label] = next[mode];
  return <IconButton icon={I} label={`Theme: ${label}. Press to change.`} className="text-nightmuted hover:bg-nightline! hover:text-white" onClick={() => set(to)} />;
}
function Side({ onGo }: { onGo?: () => void }) {
  const me = useMe((s) => s.me)!, todo = useApi('/overview?days=7', { every: 60000 }).data?.todo;
  return (
    <div className="flex h-full flex-col bg-night text-white">
      <NavLink to="/" onClick={onGo} className="flex items-center gap-3 px-6 pb-5 pt-6"><img src="/icon.svg" alt="" className="size-9" /><span className="text-[22px] font-black tracking-tight">Abato</span></NavLink>
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">{NAV.map((g, i) => <ul key={i} className="mb-2 border-b border-nightline pb-2 last:border-0">{g.map(([to, label, I, badge]) => { const n = badge ? todo?.[badge] : 0; return <li key={to}><NavLink to={to} end={to === '/'} onClick={onGo} className={({ isActive }) => `my-0.5 flex min-h-11 items-center gap-3 rounded-full px-4 text-[15px] font-bold transition ${isActive ? 'bg-gold text-ongold' : 'text-nightmuted hover:bg-nightline hover:text-white'}`}><I size={19} aria-hidden /><span className="flex-1">{label}</span>{n ? <span className="num rounded-full bg-white px-2 py-0.5 text-[12px] font-extrabold text-ongold">{count(n)}<span className="sr-only"> waiting</span></span> : null}</NavLink></li>; })}</ul>)}</nav>
      <div className="flex items-center gap-3 border-t border-nightline p-4"><Avatar name={me.name || me.email} url={me.avatarUrl} /><div className="min-w-0 flex-1"><p className="truncate text-[14px] font-bold">{me.name || me.email}</p><p className="text-[13px] text-nightmuted">{ROLE[me.role]}</p></div><ThemePick /><IconButton icon={LogOut} label="Log out" className="text-nightmuted hover:bg-nightline! hover:text-white" onClick={signOut} /></div>
    </div>
  );
}
function Finder({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState(''), [q, setQ] = useState(''), [at, setAt] = useState(0), go = useNavigate();
  useEffect(() => { const t = setTimeout(() => setQ(text.trim()), 200); return () => clearTimeout(t); }, [text]);
  const r = useApi(`/search?q=${encodeURIComponent(q)}`, { enabled: q.length > 1 }).data;
  const groups: [string, string, any[]][] = q.length > 1 && r ? [['Campaigns', '/campaigns/', r.campaigns], ['People', '/people/', r.people], ['Payments', '/payments/', r.payments]] : [], flat = groups.flatMap(([, to, rows]) => rows.map((x) => to + x.id));
  useEffect(() => setAt(0), [r]);
  const open = (to: string) => { onClose(); go(to); };
  return (
    <Modal label="Search everything" onClose={onClose} wide>
      <div className="flex items-center gap-3 border-b border-line px-5"><Search size={20} aria-hidden className="text-muted" /><input autoFocus aria-label="Search everything" value={text} onChange={(e) => setText(e.target.value)} placeholder="Name, email, campaign, code or payment reference" className="min-h-16 w-full bg-transparent text-[17px] outline-none placeholder:text-muted" onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt((n) => Math.min(flat.length - 1, n + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => Math.max(0, n - 1)); } if (e.key === 'Enter' && flat[at]) open(flat[at]); }} /><IconButton icon={X} label="Close" onClick={onClose} /></div>
      <div className="min-h-40 p-3">{groups.map(([name, to, rows]) => rows.length ? <div key={name} className="mb-2"><p className="px-3 py-1.5 text-[13px] font-bold text-muted">{name}</p>{rows.map((x) => { const i = flat.indexOf(to + x.id); return <button key={x.id} type="button" onMouseMove={() => i !== at && setAt(i)} onClick={() => open(to + x.id)} className={`flex w-full items-baseline justify-between gap-4 rounded-2xl px-3 py-2.5 text-left ${i === at ? 'bg-raised' : ''}`}><span className="truncate font-bold">{x.name}</span><span className="truncate text-[14px] text-muted">{to === '/campaigns/' ? '' : x.detail}</span></button>; })}</div> : null)}{q.length > 1 && r && !flat.length ? <p className="p-6 text-center text-muted">Nothing matches "{q}".</p> : q.length < 2 ? <p className="p-6 text-center text-muted">Type at least 2 letters.</p> : null}</div>
    </Modal>
  );
}
export function Layout() {
  const [menu, setMenu] = useState(false), [find, setFind] = useState(false), path = useLocation().pathname;
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind(true); } if (e.key === 'Escape') setMenu(false); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return (
    <div className="lg:pl-66">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-ongold">Skip to the page</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-66 lg:block"><Side /></aside>
      {menu ? <div className="fixed inset-0 z-40 lg:hidden"><button type="button" aria-label="Close menu" className="appear absolute inset-0 bg-black/60" onClick={() => setMenu(false)} /><aside className="rise absolute inset-y-0 left-0 w-72"><Side onGo={() => setMenu(false)} /></aside></div> : null}
      <div className="sticky top-0 z-20 flex items-center gap-3 bg-bg/85 px-4 py-3 backdrop-blur sm:px-8">
        <IconButton icon={Menu} label="Open menu" className="bg-surface lg:hidden" onClick={() => setMenu(true)} />
        <button type="button" onClick={() => setFind(true)} className="flex min-h-10 flex-1 items-center gap-3 rounded-full bg-surface px-4 text-left text-muted transition hover:bg-raised sm:max-w-md"><Search size={18} aria-hidden /><span className="flex-1 truncate">Search everything</span><kbd className="hidden rounded-md bg-raised px-1.5 py-0.5 font-sans text-[12px] font-bold sm:block">Ctrl K</kbd></button>
      </div>
      <main id="main" className="mx-auto max-w-[1280px] px-4 pb-20 pt-4 sm:px-8"><Outlet /></main>
      {find ? <Finder onClose={() => setFind(false)} /> : null}
    </div>
  );
}
