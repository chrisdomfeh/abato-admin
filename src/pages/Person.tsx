import { BadgeCheck, BadgeX, MessageSquare, Pause, Play, Star, StickyNote } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { History } from '@/components/History';
import { A, Avatar, Button, Card, Facts, Load, PageHead, Pill, refundState, Table, Tile } from '@/components/ui';
import { editNote, userActions } from '@/lib/actions';
import { useApi, useCan } from '@/lib/data';
import { count, day, money, plural, ROLE, when } from '@/lib/format';
import { campaignCols } from './Campaigns';

export default function Person() {
  const { id } = useParams(), q = useApi(`/users/${id}`), can = useCan(), go = useNavigate();
  return <Load q={q} label="Opening person">{(u) => {
    const act = userActions({ ...u, name: u.name || u.email });
    return (
      <>
        <PageHead back="/people" title={<span className="flex items-center gap-3"><Avatar name={u.name || u.email || '?'} url={u.avatarUrl} size={48} />{u.name || 'No name yet'}</span>} note={<span className="mt-1.5 flex flex-wrap items-center gap-2">{u.verified ? <Pill s="verified" /> : null}{u.suspendedAt ? <Pill s="suspended" /> : null}{u.role ? <b>{ROLE[u.role]} on the admin team</b> : null}{u.deletedAt ? 'This account was deleted' : u.email}</span>}>
          {u.deletedAt ? null : <><Button tone="soft" icon={MessageSquare} onClick={act.message}>Message</Button>
            {can('manager') ? <><Button tone="soft" icon={u.verified ? BadgeX : BadgeCheck} onClick={u.verified ? act.unverify : act.verify}>{u.verified ? 'Remove badge' : 'Verify'}</Button><Button tone="soft" icon={Star} onClick={act.points}>Points</Button>{u.suspendedAt ? <Button icon={Play} onClick={act.unsuspend}>Turn account on</Button> : <Button tone="danger" icon={Pause} onClick={act.suspend}>Pause account</Button>}</> : null}</>}
        </PageHead>
        <div className="grid items-start gap-4 xl:grid-cols-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-3 xl:grid-cols-4"><Tile label="Wallet balance" value={money(u.balance)} /><Tile label="Paid votes" value={count(u.votes)} /><Tile label="Campaigns hosted" value={count(u.hosted)} /><Tile label="Points" value={count(u.points)} note={`${plural(u.streak, 'day')} in a row`} /></div>
          <div className="space-y-4 xl:col-span-2">
            {u.campaigns.length ? <Card title="Hosts" flush><Table label="Campaigns" rows={u.campaigns as any[]} id={(c) => c.id} onRow={(c) => go(`/campaigns/${c.id}`)} cols={campaignCols} /></Card> : null}
            {u.entries.length ? <Card title="Competes in" flush><Table label="Entries" rows={u.entries as any[]} id={(e) => e.id} onRow={(e) => go(`/campaigns/${e.campaignId}`)} cols={[{ head: 'Campaign', wide: true, cell: (e) => <><A to={`/campaigns/${e.campaignId}`}>{e.title}</A><p className="text-[13px] text-muted">As {e.name}, {e.code}</p></> }, { head: 'State', cell: (e) => <Pill s={e.status} /> }, { head: 'Votes', right: true, cell: (e) => count(e.votes) }]} /></Card> : null}
            <Card title="Wallet" flush>{u.ledger.length ? <Table label="Wallet" rows={u.ledger as any[]} id={(l) => l.id} cols={[{ head: 'What', wide: true, cell: (l) => <><p className="font-bold">{l.title}</p><p className="text-[13px] text-muted">{l.detail}</p></> }, { head: 'Date', from: 'sm', cell: (l) => <span className="whitespace-nowrap">{day(l.createdAt)}</span> }, { head: 'State', cell: (l) => (l.kind === 'withdrawal' ? <Pill s={l.status} /> : null) }, { head: 'Amount', right: true, cell: (l) => <b className={l.amount > 0 ? 'text-success' : ''}>{money(l.amount, true)}</b> }]} /> : <p className="px-5 pb-5 text-muted">No prizes, host shares or withdrawals yet.</p>}</Card>
            {u.payments.length ? <Card title="Payments" action={<A to={`/payments?q=${encodeURIComponent(u.email)}`}>See all</A>} flush><Table label="Payments" rows={u.payments as any[]} id={(p) => p.reference} onRow={(p) => go(`/payments/${p.reference}`)} cols={[{ head: 'For', wide: true, cell: (p) => <><A to={`/payments/${p.reference}`}>{p.contestant}</A><p className="text-[13px] text-muted">{p.campaign}</p></> }, { head: 'Date', from: 'sm', cell: (p) => <span className="whitespace-nowrap">{day(p.createdAt)}</span> }, { head: 'State', cell: (p) => <Pill s={refundState(p)} /> }, { head: 'Amount', right: true, cell: (p) => <b>{money(p.amount)}</b> }]} /></Card> : null}
          </div>
          <div className="space-y-4">
            <Card title="Details"><Facts rows={[['Email', u.email || '-'], ['Phone', u.phone || '-'], ['Joined', when(u.createdAt)], ['Referral code', u.referralCode], ['Friends invited', count(u.referred)], u.suspendedAt && ['Paused', when(u.suspendedAt)]]} />{u.bio ? <p className="mt-3 text-[14px]">{u.bio}</p> : null}</Card>
            <Card title="Payout account">{u.payout ? <Facts rows={[['Where', u.payout.provider], ['Number', u.payout.number], ['Name', u.payout.name], u.payout.changedAt && ['Last changed', when(u.payout.changedAt)]]} /> : <p className="text-[14px] text-muted">Not added yet.</p>}</Card>
            <Card title="Team note" action={<Button tone="plain" icon={StickyNote} onClick={() => editNote(`/users/${u.id}`, u.note)}>{u.note ? 'Edit' : 'Add'}</Button>}><p className="whitespace-pre-wrap text-[14px] [overflow-wrap:anywhere]">{u.note || <span className="text-muted">Only the admin team sees notes.</span>}</p></Card>
            <Card title="Admin history"><History rows={u.history} /></Card>
          </div>
        </div>
      </>
    );
  }}</Load>;
}
