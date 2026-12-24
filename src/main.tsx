import './index.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { LogIn, ShieldX } from 'lucide-react';
import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { Layout } from '@/components/Layout';
import { LoadingScreen } from '@/components/Loader';
import { Button, Empty, Overlays } from '@/components/ui';
import { ApiError, configured, get, messageOf, supabase } from '@/lib/api';
import { queryClient, useMe, type Me } from '@/lib/data';
import { runBusy } from '@/lib/ui-state';
import Campaign from '@/pages/Campaign';
import Campaigns from '@/pages/Campaigns';
import { ActivityLog, Settings, System } from '@/pages/Control';
import { Announcements, Reports } from '@/pages/Desk';
import { Prizes, Withdrawals } from '@/pages/Money';
import Overview from '@/pages/Overview';
import Payments, { Payment } from '@/pages/Payments';
import People from '@/pages/People';
import Person from '@/pages/Person';

const Gate = ({ children }: { children: ReactNode }) => (
  <main className="grid min-h-dvh bg-night lg:grid-cols-2">
    <div className="relative hidden overflow-hidden lg:block" aria-hidden>
      <svg className="absolute inset-0 size-full" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">{Array.from({ length: 15 }, (_, r) => Array.from({ length: 10 }, (_, c) => ((r + c) % 2 ? <rect key={`${r}-${c}`} x={c * 40 + 4} y={r * 28 + 4} width="32" height="8" rx="3" fill={(r * c) % 5 === 0 ? '#F7B21B' : '#fff'} opacity={(r * c) % 5 === 0 ? 0.3 : 0.07} /> : <rect key={`${r}-${c}`} x={c * 40 + 14} y={r * 28} width="10" height="24" rx="3" fill="#fff" opacity="0.05" />)))}</svg>
      <img src="/icon.svg" alt="" className="absolute left-1/2 top-1/2 w-64 -translate-x-1/2 -translate-y-1/2" />
    </div>
    <div className="grid place-items-center bg-bg p-6 lg:rounded-l-[40px]"><div className="w-full max-w-sm">{children}</div></div>
  </main>
);
const google = () => runBusy('Opening Google', async () => { const { error } = await supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } } }); if (error) throw new ApiError(error.message, 'google', 400); await new Promise((r) => setTimeout(r, 8000)); }, 'secure');

function App() {
  const me = useMe((s) => s.me), [state, setState] = useState<'loading' | 'out' | { error: unknown; email?: string }>('loading'), [slow, setSlow] = useState(false);
  const start = async () => {
    setState('loading');
    const { data } = await supabase!.auth.getSession();
    if (!data.session) return setState('out');
    try { useMe.setState({ me: await get<Me>('/me') }); setState('out'); } catch (error) { setState({ error, email: data.session.user.email }); }
  };
  useEffect(() => { start(); const { data } = supabase!.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') { queryClient.clear(); useMe.setState({ me: null }); setState('out'); } }); return () => data.subscription.unsubscribe(); }, []);
  useEffect(() => { if (state !== 'loading') return setSlow(false); const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t); }, [state]);
  if (me) return (
    <Routes><Route element={<Layout />}>
      <Route index element={<Overview />} /><Route path="campaigns" element={<Campaigns />} /><Route path="campaigns/:id" element={<Campaign />} /><Route path="people" element={<People />} /><Route path="people/:id" element={<Person />} />
      <Route path="payments" element={<Payments />} /><Route path="payments/:reference" element={<Payment />} /><Route path="withdrawals" element={<Withdrawals />} /><Route path="prizes" element={<Prizes />} /><Route path="reports" element={<Reports />} /><Route path="announcements" element={<Announcements />} />
      <Route path="system" element={<System />} /><Route path="activity" element={<ActivityLog />} /><Route path="settings" element={<Settings />} /><Route path="*" element={<Empty title="Nothing is here" body="The link may be old or mistyped."><Link to="/" className="font-bold underline">Go to the overview</Link></Empty>} />
    </Route></Routes>
  );
  if (state === 'loading') return <LoadingScreen fixed kind="secure" label={slow ? 'Waking up the server. This can take a minute.' : 'Signing you in'} />;
  if (state === 'out') return <Gate><h1 className="text-[34px] font-black leading-tight">Abato admin</h1><p className="mb-7 mt-2 text-muted">Sign in with the Google account that is on the admin team.</p><Button icon={LogIn} className="min-h-13! w-full text-[16px]!" onClick={google}>Continue with Google</Button></Gate>;
  const denied = state.error instanceof ApiError && state.error.status === 403;
  return <Gate><ShieldX size={40} aria-hidden /><h1 className="mt-4 text-[26px] font-black leading-tight">{denied ? 'You cannot open this' : 'That did not work'}</h1><p className="mt-2">{messageOf(state.error)}</p>{denied ? <p className="mt-2 text-muted">You are signed in as {state.email}. Ask an owner to add you, or use another account.</p> : null}<div className="mt-6 flex flex-wrap gap-2"><Button onClick={start}>Try again</Button><Button tone="soft" onClick={() => supabase!.auth.signOut()}>Use another account</Button></div></Gate>;
}
const Setup = () => <Gate><h1 className="text-[26px] font-black leading-tight">Almost there</h1><p className="mt-2">Copy <code>.env.example</code> to <code>.env</code>, fill in the three values and restart. On Vercel, add them under Environment Variables and deploy again.</p></Gate>;
createRoot(document.getElementById('root')!).render(<StrictMode><QueryClientProvider client={queryClient}><BrowserRouter>{configured ? <App /> : <Setup />}<Overlays /></BrowserRouter></QueryClientProvider></StrictMode>);
