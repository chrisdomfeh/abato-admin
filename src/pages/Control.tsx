import { Activity as ActivityIcon, Check, CircleCheck, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { A, Avatar, Button, Card, Empty, Facts, IconButton, inputClass, Load, PageHead, Pager, SearchBox, Switch, Table, Tabs } from '@/components/ui';
import { send } from '@/lib/api';
import { refresh, useApi, useCan, useList, useMe } from '@/lib/data';
import { ACTION, ago, count, money, parseCedis, plural, ROLE, when } from '@/lib/format';
import { ask } from '@/lib/ui-state';

/* ---------- Settings and team ---------- */
const NAMES: Record<string, string> = { votePrice: 'Price per vote', platformFeePct: 'Platform share', minWithdrawal: 'Smallest withdrawal', maxVotesPerPayment: 'Most votes in one payment', disputeWindowHours: 'Review time', paymentsPaused: 'Payments paused', withdrawalsPaused: 'Withdrawals paused' };
const say = (k: string, v: any) => (k === 'votePrice' || k === 'minWithdrawal' ? money(v) : k === 'platformFeePct' ? `${v}%` : k === 'disputeWindowHours' ? plural(v, 'hour') : typeof v === 'boolean' ? (v ? 'on' : 'off') : count(v));
function SettingsForm({ c, locked }: { c: any; locked: boolean }) {
  const start = { votePrice: String(c.votePrice / 100), platformFeePct: String(c.platformFeePct), minWithdrawal: String(c.minWithdrawal / 100), maxVotesPerPayment: String(c.maxVotesPerPayment), disputeWindowHours: String(c.disputeWindowHours) }, [v, setV] = useState(start);
  const read = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'votePrice' || k === 'minWithdrawal' ? parseCedis(x) : /^\d+$/.test(x.trim()) ? Number(x) : NaN])), changed = Object.entries(read).filter(([k, x]) => x !== c[k]), broken = changed.some(([, x]) => Number.isNaN(x));
  const save = () => ask({ title: 'Save these changes?', body: <ul className="list-disc pl-5">{changed.map(([k, x]) => <li key={k}>{NAMES[k]}: {say(k, c[k])} to <b>{say(k, x)}</b></li>)}</ul>, confirm: 'Save changes', done: 'Settings saved', run: async (_, s) => { await send('PATCH', '/config', Object.fromEntries(changed), s); refresh(); } });
  const field = (k: keyof typeof start, unit: string, note: string) => <label className="block py-3"><span className="flex items-center justify-between gap-4"><span className="min-w-0 flex-1"><span className="block font-bold">{NAMES[k]}</span><span className="block text-[14px] text-muted">{note}</span></span><span className="flex items-center gap-2"><input inputMode="decimal" disabled={locked} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-invalid={Number.isNaN(read[k])} className={`${inputClass} num w-26! text-right font-bold ${Number.isNaN(read[k]) ? 'border-danger!' : ''}`} /><span className="w-11 text-[14px] text-muted">{unit}</span></span></span></label>;
  return <Card title="Prices and limits"><div className="divide-y divide-line">{field('votePrice', 'cedis', 'For campaigns published from now on. Running campaigns keep their price.')}{field('platformFeePct', '%', 'Also for new campaigns. Hosts have to fit their prize split around it.')}{field('minWithdrawal', 'cedis', 'Paystack charges you for each transfer, so do not set this too low.')}{field('maxVotesPerPayment', 'votes', 'Stops typing mistakes and very large payments.')}{field('disputeWindowHours', 'hours', 'How long results wait before winners are paid without the host confirming.')}</div>
    {locked ? null : <div className="mt-4 flex justify-end gap-2"><Button tone="soft" disabled={!changed.length} onClick={() => setV(start)}>Undo</Button><Button disabled={!changed.length || broken} onClick={save}>Save changes</Button></div>}</Card>;
}
export function Settings() {
  const q = useApi('/config'), team = useApi<any[]>('/team'), can = useCan(), me = useMe((s) => s.me)!, owner = can('owner');
  const flip = (key: string, on: boolean, what: string, effect: string) => ask({ title: on ? `Turn ${what} back on?` : `Stop all ${what}?`, body: on ? undefined : effect, confirm: on ? 'Turn on' : 'Stop now', danger: !on, done: on ? `New ${what} work again` : `New ${what} are stopped`, run: async (_, s) => { await send('PATCH', '/config', { [key]: !on }, s); refresh(); } });
  const roles = [{ value: 'support', label: 'Support: read everything, answer reports, hold payouts' }, { value: 'manager', label: 'Manager: also money, people and campaigns' }, { value: 'owner', label: 'Owner: also settings and team' }];
  const setRole = (t?: any) => ask({ title: t ? `Change ${t.name}'s role` : 'Add someone to the team', body: t ? undefined : 'They need to sign in to the app or this dashboard once before you can add them.', confirm: t ? 'Change role' : 'Add', done: t ? 'Role changed' : 'Added to the team', fields: [...(t ? [] : [{ name: 'email', label: 'Their Google email', type: 'email' as const, placeholder: 'name@gmail.com' }]), { name: 'role', label: 'Role', type: 'select' as const, value: t?.role ?? 'support', options: roles }], run: async (v, s) => { await send('POST', '/team', { email: t?.email ?? v.email.trim(), role: v.role }, s); refresh(); } });
  return (
    <>
      <PageHead title="Settings" note={owner ? undefined : 'Only an owner can change these.'} />
      <Load q={q} label="Opening settings">{(c) => <div className="grid items-start gap-4 xl:grid-cols-2">
        <div className="space-y-4"><SettingsForm key={JSON.stringify(c)} c={c} locked={!owner} />
          <Card title="Emergency switches"><div className="divide-y divide-line"><Switch disabled={!owner} on={c.paymentsPaused} label="Stop new vote payments" detail="People who already paid still get their votes." onChange={() => flip('paymentsPaused', c.paymentsPaused, 'payments', 'Nobody can pay for a vote until you turn this off again.')} /><Switch disabled={!owner} on={c.withdrawalsPaused} label="Stop withdrawals" detail="Nothing leaves until you turn this off. Balances stay safe." onChange={() => flip('withdrawalsPaused', c.withdrawalsPaused, 'withdrawals', 'Nobody can take out money, and withdrawals that are waiting stay here.')} /></div></Card></div>
        <Card title="Admin team" action={owner ? <Button icon={UserPlus} onClick={() => setRole()}>Add person</Button> : null}>
          <ul className="divide-y divide-line">{team.data?.map((t) => <li key={t.id} className="flex items-center gap-3 py-3"><Avatar name={t.name || t.email} url={t.avatarUrl} /><div className="min-w-0 flex-1"><p className="font-bold">{t.name || t.email}{t.id === me.id ? ' (you)' : ''}</p><p className="text-[13px] text-muted [overflow-wrap:anywhere]">{t.fixed ? 'Set in the server settings' : `${t.email}${t.addedBy ? `, added by ${t.addedBy}` : ''}`}</p></div>{owner && !t.fixed && t.id !== me.id ? <><Button tone="soft" onClick={() => setRole(t)}>{ROLE[t.role]}</Button><IconButton icon={Trash2} label={`Remove ${t.name}`} className="text-danger" onClick={() => ask({ title: `Remove ${t.name} from the team?`, body: 'They lose access to this dashboard at once. Their normal account keeps working.', confirm: 'Remove', danger: true, done: 'Removed from the team', run: async (_, s) => { await send('DELETE', `/team/${t.id}`, undefined, s); refresh(); } })} /></> : <span className="text-[14px] font-bold">{ROLE[t.role]}</span>}</li>)}</ul>
          <div className="mt-4 space-y-1 rounded-2xl bg-raised px-4 py-3 text-[14px]">{roles.map((r) => { const [a, b] = r.label.split(': '); return <p key={r.value}><b>{a}</b>: {b}</p>; })}</div>
        </Card>
      </div>}</Load>
    </>
  );
}

/* ---------- System ---------- */
const JOB: Record<string, string> = { moveCampaigns: 'Open and close votes', sendWithdrawals: 'Send withdrawals', announceVotes: 'Tell contestants about votes', checkOpenPayments: 'Check unfinished payments', sendRefunds: 'Send refunds', payWinners: 'Pay winners after the review time', cleanUp: 'Clean up old records', reconcile: "Compare with Paystack's list" };
const ALERT: Record<string, [string, string]> = {
  paystack_balance_low: ['Your Paystack balance is too low', 'A withdrawal is waiting for money. Add funds to your Paystack balance and it is sent by itself.'], transfer_needs_otp: ['Paystack is asking for a code', 'Turn off the OTP for transfers in your Paystack dashboard, or payouts stay stuck.'], transfer_failed: ['A withdrawal failed', "The money is back in the person's balance and they were told. Check their payout account if it happens again."],
  refund_failed: ['A refund failed', 'Open the payment, look it up in Paystack, then try again.'], payment_wrong_amount: ['A payment had the wrong amount', 'The votes were not counted and the money goes back. If this happens often, turn off "pass fees to customers" in Paystack.'], payment_unknown: ['Paystack sent a payment we do not know', 'It may come from another project that uses the same Paystack account.'],
  payment_was_missed: ['A payment was found late', 'It is counted now. If you see this often, check the webhook address in Paystack.'], dispute: ['A voter disputed a payment', 'The payout of that campaign is on hold. Answer the dispute in Paystack before the deadline.'],
};
const every = (m: number) => (m < 60 ? `Every ${m === 1 ? 'minute' : `${m} minutes`}` : m < 1440 ? 'Every hour' : 'Every day');
export function System() {
  const q = useApi('/system', { every: 30000 });
  const solve = (a: any) => ask({ title: 'Mark as solved?', body: 'If the problem comes back, a new alert is made.', confirm: 'Mark as solved', done: 'Alert solved', run: async (_, s) => { await send('POST', `/alerts/${a.id}/resolve`, {}, s); refresh(); } });
  return (
    <>
      <PageHead title="System" note="Problems that need a person, and the jobs that run by themselves." />
      <Load q={q} label="Checking the system">{(d) => <div className="grid items-start gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Alerts" flush>{d.alerts.length ? <ul className="divide-y divide-line px-5 pb-2">{d.alerts.map((a: any) => { const [title, help] = ALERT[a.event] ?? [a.event.replaceAll('_', ' '), '']; return <li key={a.id} className="flex flex-wrap items-start gap-3 py-4"><div className="min-w-60 flex-1"><p className="font-extrabold">{title}</p><p className="text-[14px]">{help}</p><p className="mt-1 text-[13px] text-muted">{ago(a.lastAt)}{a.times > 1 ? `, ${count(a.times)} times` : ''}{a.ref.startsWith('ABT-') ? <>. <A to={`/payments/${a.ref}`}>Open the payment</A></> : a.ref.startsWith('wd-') ? <>. <A to={`/withdrawals?q=${a.ref}`}>Open the withdrawal</A></> : null}{a.data?.reason ? `. Paystack said: ${a.data.reason}` : ''}</p></div><Button tone="soft" icon={Check} onClick={() => solve(a)}>Solved</Button></li>; })}</ul> : <Empty icon={CircleCheck} title="No alerts" body="Everything is running as it should." />}</Card>
        <Card title="Server"><Facts rows={[['Paystack', d.paystackMode === 'live' ? 'Live, real money' : 'Test mode, no real money'], ['Paystack balance', d.balance === null ? 'Not available' : money(d.balance)], ['Running since', when(d.startedAt)], ['Runs the timed jobs', d.jobsHere ? 'Yes' : 'No, another server does']]} /></Card>
        <Card className="xl:col-span-3" title="Timed jobs" flush>{d.jobs.length ? <Table label="Timed jobs" rows={d.jobs as any[]} id={(j) => j.name} cols={[{ head: 'Job', wide: true, cell: (j) => <><p className="font-bold">{JOB[j.name] ?? j.name}</p>{j.error ? <p className="text-[13px] text-danger [overflow-wrap:anywhere]">{j.error}</p> : null}</> }, { head: 'How often', from: 'sm', cell: (j) => every(j.minutes) }, { head: 'Last run', cell: (j) => ago(j.lastRun) }, { head: 'State', cell: (j) => { const late = Date.now() - +new Date(j.lastRun) > j.minutes * 60000 * 2 + 120000; return <span className={`font-bold ${j.error || late ? 'text-danger' : 'text-success'}`}>{j.error ? 'Failed' : late ? 'Late' : 'Fine'}</span>; } }]} /> : <Empty title="No runs yet" body="The jobs start a few seconds after the server does." />}<p className="border-t border-line px-5 py-4 text-[14px] text-muted">If every job is late, the server was probably asleep. A free Render plan sleeps after 15 minutes without visitors, and jobs do not run while it does.</p></Card>
      </div>}</Load>
    </>
  );
}

/* ---------- Activity ---------- */
const linkTo = (l: any) => ({ campaign: `/campaigns/${l.targetId}`, user: `/people/${l.targetId}`, payment: `/payments/${l.targetId}`, withdrawal: '/withdrawals', report: '/reports?status=closed', announcement: '/announcements', settings: '/settings', alert: '/system' })[l.targetType as string] ?? '/';
export function ActivityLog() {
  const l = useList('/activity', ['type']);
  const detail = (x: any) => x.action === 'settings.change' ? Object.entries(x.detail).map(([k, d]: any) => `${NAMES[k] ?? k}: ${say(k, d.from)} to ${say(k, d.to)}`).join('. ') : x.action === 'team.set' ? ROLE[x.detail.role] : x.action === 'user.points' ? `${x.detail.amount > 0 ? '+' : ''}${x.detail.amount}. ${x.reason}` : x.reason;
  return (
    <>
      <PageHead title="Activity log" note="Everything the admin team has changed. Nobody can edit this list from the dashboard." />
      <div className="mb-4 flex flex-wrap items-center gap-3"><SearchBox value={l.value('q')} onChange={(v) => l.set('q', v)} placeholder="Person, campaign or reason" /><Tabs label="About" value={l.value('type')} onChange={(v) => l.set('type', v)} options={[['', 'All'], ['campaign', 'Campaigns'], ['user', 'People'], ['payment', 'Payments'], ['withdrawal', 'Withdrawals'], ['report', 'Reports'], ['settings', 'Settings']]} /></div>
      <Load q={l.query} label="Opening the log">{(d) => <div className="rounded-[22px] bg-surface">{d.rows.length ? <ol className="divide-y divide-line px-5">{d.rows.map((x: any) => <li key={x.id} className="flex gap-3.5 py-3.5"><Avatar name={x.admin ?? '?'} url={x.avatarUrl} size={34} /><div className="min-w-0 flex-1"><p><b>{x.admin ?? 'Former admin'}</b> {ACTION[x.action] ?? x.action}{x.targetName && x.targetType !== 'settings' ? <>: <A to={linkTo(x)}>{x.targetName}</A></> : null}{x.action === 'export' ? `: ${x.targetName}` : ''}</p>{detail(x) ? <p className="text-[14px] text-muted [overflow-wrap:anywhere]">{detail(x)}</p> : null}</div><time title={when(x.createdAt)} className="shrink-0 text-[13px] text-muted">{ago(x.createdAt)}</time></li>)}</ol> : <Empty icon={ActivityIcon} title="Nothing here yet" body="Changes show up here with who made them and why." />}<Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></div>}</Load>
    </>
  );
}
