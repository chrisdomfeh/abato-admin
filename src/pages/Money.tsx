import { Banknote, Download, Gift, Phone, RefreshCw, X } from 'lucide-react';
import { A, Button, Empty, Load, PageHead, Pager, Pill, SearchBox, Table, Tabs } from '@/components/ui';
import { checkWithdrawal, exportCsv, givePrize, stopWithdrawal } from '@/lib/actions';
import { useCan, useList } from '@/lib/data';
import { ago, money, when } from '@/lib/format';

export function Withdrawals() {
  const l = useList('/withdrawals', ['status']), can = useCan();
  return (
    <>
      <PageHead title="Withdrawals" note="Money leaves 2 minutes after someone asks for it. Until then you can stop it.">{can('manager') ? <Button tone="soft" icon={Download} onClick={() => exportCsv('withdrawals', l.filters)}>Download this list</Button> : null}</PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-3"><SearchBox value={l.value('q')} onChange={(v) => l.set('q', v)} placeholder="Name, email, reference or network" /><Tabs label="State" value={l.value('status')} onChange={(v) => l.set('status', v)} options={[['', 'All'], ['pending', 'Waiting'], ['paid', 'Sent'], ['failed', 'Failed'], ['cancelled', 'Cancelled']]} /></div>
      <Load q={l.query} label="Finding withdrawals">{(d) => <div className="rounded-[22px] bg-surface pt-1">{d.rows.length ? <Table label="Withdrawals" rows={d.rows} id={(w) => w.id} cols={[
        { head: 'Person', wide: true, cell: (w) => <><A to={`/people/${w.userId}`}>{w.name || w.email}</A>{w.suspendedAt ? <span className="ml-2"><Pill s="suspended" /></span> : null}<p className="text-[13px] text-muted">{w.detail}</p></> }, { head: 'Asked', from: 'md', cell: (w) => <span title={when(w.createdAt)} className="whitespace-nowrap">{ago(w.createdAt)}</span> },
        { head: 'State', cell: (w) => <Pill s={w.status === 'pending' && w.sentAt ? 'sending' : w.status} /> }, { head: 'Amount', right: true, cell: (w) => <b>{money(w.amount)}</b> },
        { head: '', right: true, cell: (w) => (w.status !== 'pending' ? null : w.sentAt ? <Button tone="soft" icon={RefreshCw} onClick={() => checkWithdrawal(w.id)}>Ask Paystack</Button> : can('manager') ? <Button tone="danger" icon={X} onClick={() => stopWithdrawal({ ...w, name: w.name || w.email })}>Stop</Button> : null) },
      ]} /> : <Empty icon={Banknote} title="No withdrawals here" body="They show up when winners and hosts take out their money." />}<Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></div>}</Load>
    </>
  );
}
export function Prizes() {
  const l = useList('/unclaimed-prizes', ['show']), can = useCan(), given = l.value('show') === 'given';
  return (
    <>
      <PageHead title="Unclaimed prizes" note="These winners were typed in by the host and have no account, so their money waits here." />
      <div className="mb-4 flex flex-wrap items-center gap-3"><SearchBox value={l.value('q')} onChange={(v) => l.set('q', v)} placeholder="Winner, code or campaign" /><Tabs label="Show" value={given ? 'given' : ''} onChange={(v) => l.set('show', v)} options={[['', 'Waiting'], ['given', 'Handed over']]} /></div>
      <Load q={l.query} label="Finding prizes">{(d) => <div className="rounded-[22px] bg-surface pt-1">{d.rows.length ? <Table label="Prizes" rows={d.rows} id={(p) => p.id} cols={[
        { head: 'Winner', wide: true, cell: (p) => <><p className="font-bold">{p.name}</p><p className="text-[13px] text-muted">{p.code}, <A to={`/campaigns/${p.campaignId}`}>{p.campaign}</A></p></> }, { head: 'Host to ask', wide: true, from: 'md', cell: (p) => <><A to={`/people/${p.hostId}`}>{p.host || p.hostEmail}</A><p className="flex items-center gap-1.5 text-[13px] text-muted">{p.hostPhone ? <><Phone size={13} aria-hidden />{p.hostPhone}</> : p.hostEmail}</p></> },
        { head: 'Waiting since', from: 'lg', cell: (p) => ago(p.createdAt) }, { head: 'Prize', right: true, cell: (p) => <b>{money(p.amount)}</b> },
        { head: given ? 'Given to' : '', right: true, cell: (p) => (given ? <A to={`/people/${p.winnerId}`}>{p.winner}</A> : can('manager') ? <Button icon={Gift} onClick={() => givePrize({ ...p, host: p.host || p.hostEmail })}>Hand over</Button> : null) },
      ]} /> : <Empty icon={Gift} title={given ? 'None handed over yet' : 'No prizes are waiting'} body={given ? undefined : 'Every winner so far has an account.'} />}<Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></div>}</Load>
    </>
  );
}
