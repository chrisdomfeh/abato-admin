import { BadgeCheck, Download, Users } from 'lucide-react';
import { useNavigate } from 'react-router';
import { A, Avatar, Button, Empty, Load, PageHead, Pager, Pill, SearchBox, Table, Tabs } from '@/components/ui';
import { exportCsv } from '@/lib/actions';
import { useCan, useList } from '@/lib/data';
import { count, day, money } from '@/lib/format';

export default function People() {
  const l = useList('/users', ['show']), go = useNavigate(), can = useCan();
  return (
    <>
      <PageHead title="People">{can('manager') ? <Button tone="soft" icon={Download} onClick={() => exportCsv('users')}>Download all</Button> : null}</PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-3"><SearchBox value={l.value('q')} onChange={(v) => l.set('q', v)} placeholder="Name, email, phone or referral code" /><Tabs label="Show" value={l.value('show')} onChange={(v) => l.set('show', v)} options={[['', 'Everyone'], ['hosts', 'Hosts'], ['verified', 'Verified'], ['balance', 'With a balance'], ['suspended', 'Paused']]} /></div>
      <Load q={l.query} label="Finding people">{(d) => <div className="rounded-[22px] bg-surface pt-1">{d.rows.length ? <Table label="People" rows={d.rows} id={(u) => u.id} onRow={(u) => go(`/people/${u.id}`)} cols={[
        { head: 'Person', wide: true, cell: (u) => <div className="flex items-center gap-3"><Avatar name={u.name || u.email} url={u.avatarUrl} /><div className="min-w-0"><p className="flex items-center gap-1.5"><A to={`/people/${u.id}`}>{u.name || 'No name yet'}</A>{u.verified ? <BadgeCheck size={15} aria-label="Verified" className="text-goldink" /> : null}{u.suspendedAt ? <Pill s="suspended" /> : null}</p><p className="text-[13px] text-muted [overflow-wrap:anywhere]">{u.email}</p></div></div> },
        { head: 'Joined', from: 'lg', cell: (u) => <span className="whitespace-nowrap">{day(u.createdAt)}</span> }, { head: 'Hosted', right: true, from: 'md', cell: (u) => count(u.hosted) }, { head: 'Paid votes', right: true, from: 'lg', cell: (u) => count(u.votes) }, { head: 'Balance', right: true, from: 'sm', cell: (u) => (u.balance ? <b>{money(u.balance)}</b> : '-') },
      ]} /> : <Empty icon={Users} title="Nobody here" body="Try another word or filter." />}<Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></div>}</Load>
    </>
  );
}
