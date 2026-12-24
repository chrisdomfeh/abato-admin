import { ArrowRight, CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { DayChart } from '@/components/DayChart';
import { A, Button, Card, Empty, Facts, Load, PageHead, Pill, Table, Tabs, Tile } from '@/components/ui';
import { useApi, useMe } from '@/lib/data';
import { count, money, plural } from '@/lib/format';

const change = (now: number, before: number, days: number, say = count) => {
  if (!before) return now ? `None in the ${days} days before` : `Same as the ${days} days before`;
  const p = Math.round(((now - before) / before) * 100);
  // Percentages stop meaning much once something has grown many times over.
  if (p > 300) return `Up from ${say(before)} in the ${days} days before`;
  return p === 0 ? `Same as the ${days} days before` : `${Math.abs(p)}% ${p > 0 ? 'more' : 'less'} than the ${days} days before`;
};
const TODO: [string, (n: number) => string, string][] = [
  ['alerts', (n) => `${plural(n, 'system alert')} to look at`, '/system'], ['failedRefunds', (n) => `${plural(n, 'refund')} failed`, '/payments?status=refund_failed'], ['slowWithdrawals', (n) => `${plural(n, 'withdrawal')} without an answer for over an hour`, '/withdrawals?status=pending'],
  ['reports', (n) => `${plural(n, 'report')} to read`, '/reports'], ['onHold', (n) => `${plural(n, 'payout')} on hold`, '/campaigns?status=hold'], ['inReview', (n) => `${plural(n, 'campaign')} waiting for results to be confirmed`, '/campaigns?status=ended'], ['unclaimedPrizes', (n) => `${plural(n, 'prize')} without an owner`, '/prizes'],
];
export default function Overview() {
  const [days, setDays] = useState<'7' | '30' | '90'>('30'), [metric, setMetric] = useState<'gross' | 'votes' | 'people'>('gross'), [table, setTable] = useState(false), go = useNavigate(), me = useMe((s) => s.me)!;
  const q = useApi(`/overview?days=${days}`, { every: 60000 });
  return (
    <>
      <PageHead title={me.name ? `Hello, ${me.name.split(' ')[0]}` : 'Overview'} note={`Last ${days} days, today included`}><Tabs label="Period" options={[['7', '7 days'], ['30', '30 days'], ['90', '90 days']]} value={days} onChange={setDays} /></PageHead>
      <Load q={q} label="Adding everything up">{(d) => {
        const todo = TODO.filter(([k]) => d.todo[k]), o = d.owed, owed = o.wallets + o.unclaimed + o.running + o.refunds, short = o.paystack === null ? 0 : owed - o.paystack;
        return (
          <div className="grid gap-4 xl:grid-cols-3">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-3 xl:grid-cols-4">
              <Tile label="Paid by voters" value={money(d.money.gross)} note={change(d.money.gross, d.money.gross_before, d.days, money)} to="/payments?status=success" />
              <Tile label="Our share, before fees" value={money(d.money.fee)} note={change(d.money.fee, d.money.fee_before, d.days, money)} />
              <Tile label="Votes" value={count(d.votes.now)} note={change(d.votes.now, d.votes.before, d.days)} />
              <Tile label="New people" value={count(d.people.now)} note={`${count(d.people.total)} in total`} to="/people" />
            </div>
            <Card className="xl:col-span-2" title={{ gross: 'Paid by voters each day', votes: 'Votes each day', people: 'New people each day' }[metric]} action={<div className="flex flex-wrap gap-2"><Tabs label="What to show" options={[['gross', 'Income'], ['votes', 'Votes'], ['people', 'People']]} value={metric} onChange={setMetric} /><Button tone="soft" aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'Chart' : 'Table'}</Button></div>}>
              <DayChart table={table} label={{ gross: 'Income', votes: 'Votes', people: 'New people' }[metric]} data={d.daily.map((x: any) => ({ date: x.date, value: x[metric] }))} format={metric === 'gross' ? money : count} />
            </Card>
            <Card title="Needs you" flush>
              {todo.length ? <ul className="px-2 pb-3">{todo.map(([k, text, to]) => <li key={k}><Link to={to} className="flex min-h-12 items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-raised"><span className="num grid min-w-9 place-items-center rounded-full bg-gold px-2 py-1 text-[14px] font-black text-ongold">{count(d.todo[k])}</span><span className="flex-1 font-bold leading-snug">{text(d.todo[k]).replace(/^[\d,]+ /, '').replace(/^./, (c) => c.toUpperCase())}</span><ArrowRight size={17} aria-hidden className="text-muted" /></Link></li>)}</ul> : <Empty icon={CircleCheck} title="Nothing is waiting" body="New reports, failed refunds and prizes show up here." />}
            </Card>
            <Card className="xl:col-span-2" title={`Top campaigns, last ${d.days} days`} flush>
              {d.top.length ? <Table label="Top campaigns" rows={d.top as any[]} id={(r) => r.id} onRow={(r) => go(`/campaigns/${r.id}`)} cols={[{ head: 'Campaign', wide: true, cell: (r) => <><A to={`/campaigns/${r.id}`}>{r.title}</A><p className="text-[13px] text-muted">{r.host}</p></> }, { head: 'Status', from: 'sm', cell: (r) => <Pill s={r.status} /> }, { head: 'Votes', right: true, from: 'sm', cell: (r) => count(r.votes) }, { head: 'Income', right: true, cell: (r) => <b>{money(r.gross)}</b> }]} /> : <Empty title="No paid votes yet" body="Campaigns show up here after their first paid vote." />}
            </Card>
            <Card title="Money we hold for others">
              <Facts rows={[["In people's wallets", money(o.wallets)], ['Prizes in open campaigns', money(o.running)], ['Prizes without an owner', money(o.unclaimed)], ['Refunds to send', money(o.refunds)], ['Total owed', <b className="text-[17px]">{money(owed)}</b>], ['Paystack balance', o.paystack === null ? 'Not available' : <b className="text-[17px]">{money(o.paystack)}</b>]]} />
              {o.paystack !== null && short > 0 ? <p className="mt-3 rounded-2xl bg-raised px-4 py-3 text-[14px]"><b>Your Paystack balance is {money(short)} below what you owe.</b> Money that Paystack already sent to your bank counts too. Add funds in Paystack before payouts are due.</p> : null}
              <p className="mt-3 text-[13px] text-muted">{count(d.todo.live)} live and {count(d.todo.scheduled)} scheduled {d.todo.live + d.todo.scheduled === 1 ? 'campaign' : 'campaigns'}.</p>
            </Card>
          </div>
        );
      }}</Load>
    </>
  );
}
