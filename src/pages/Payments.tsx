import { CreditCard, Download, RefreshCw, Undo2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { History } from '@/components/History';
import { A, Button, Card, Empty, Facts, Load, PageHead, Pager, Pill, refundState, SearchBox, Table, Tabs } from '@/components/ui';
import { checkPayment, exportCsv, refundPayment } from '@/lib/actions';
import { useApi, useCan, useList } from '@/lib/data';
import { ago, count, money, plural, when } from '@/lib/format';

export default function Payments() {
  const l = useList('/payments', ['status', 'campaign']), go = useNavigate(), can = useCan(), campaign = l.value('campaign');
  return (
    <>
      <PageHead title="Payments" note={campaign ? <>For one campaign only. <button type="button" className="font-bold underline underline-offset-3" onClick={() => l.set('campaign', '')}>Show all</button></> : undefined}>{can('manager') ? <Button tone="soft" icon={Download} onClick={() => exportCsv('payments', l.filters)}>Download this list</Button> : null}</PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-3"><SearchBox value={l.value('q')} onChange={(v) => l.set('q', v)} placeholder="Reference, email, phone, contestant or code" /><Tabs label="State" value={l.value('status')} onChange={(v) => l.set('status', v)} options={[['', 'All'], ['success', 'Paid'], ['pending', 'Waiting'], ['failed', 'Failed'], ['cancelled', 'Cancelled'], ['refunds', 'Refunds'], ['refund_failed', 'Failed refunds']]} /></div>
      <Load q={l.query} label="Finding payments">{(d) => <div className="rounded-[22px] bg-surface pt-1">{d.rows.length ? <Table label="Payments" rows={d.rows} id={(p) => p.reference} onRow={(p) => go(`/payments/${p.reference}`)} cols={[
        { head: 'Payment', wide: true, cell: (p) => <><A to={`/payments/${p.reference}`} className="[overflow-wrap:anywhere]">{p.email || p.reference}</A><p className="text-[13px] text-muted">{ago(p.createdAt)}{p.userId ? '' : ', guest'}</p></> },
        { head: 'For', wide: true, from: 'md', cell: (p) => <><p className="font-bold">{p.contestant}</p><p className="text-[13px] text-muted">{p.campaign}</p></> }, { head: 'State', cell: (p) => <Pill s={refundState(p)} /> }, { head: 'Votes', right: true, from: 'sm', cell: (p) => count(p.votes) }, { head: 'Amount', right: true, cell: (p) => <b>{money(p.amount)}</b> },
      ]} /> : <Empty icon={CreditCard} title="No payments here" body="Try another word or state." />}<Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></div>}</Load>
    </>
  );
}
export function Payment() {
  const { reference } = useParams(), q = useApi(`/payments/${reference}`), can = useCan();
  return <Load q={q} label="Opening payment">{(p) => {
    const s = refundState(p), refundable = (p.status === 'success' && !p.refundState && p.campaignStatus !== 'settled') || p.refundState === 'failed';
    return (
      <>
        <PageHead back="/payments" title={money(p.amount)} note={<span className="mt-1 flex flex-wrap items-center gap-2"><Pill s={s} />{plural(p.votes, 'vote')} for {p.contestant}</span>}>
          {p.status !== 'success' ? <Button tone="soft" icon={RefreshCw} onClick={() => checkPayment(p.reference)}>Ask Paystack</Button> : null}{can('manager') && refundable ? <Button tone="danger" icon={Undo2} onClick={() => refundPayment(p)}>{p.refundState === 'failed' ? 'Try refund again' : 'Refund'}</Button> : null}
        </PageHead>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card title="Payment"><Facts rows={[['Reference', p.reference], ['Paystack id', p.paystackId ?? '-'], ['Started', when(p.createdAt)], ['Confirmed', p.confirmedAt ? when(p.confirmedAt) : '-'], p.checkedAt && ['Last asked Paystack', when(p.checkedAt)], p.refundAttemptAt && ['Refund last tried', when(p.refundAttemptAt)]]} />
            {p.status === 'success' && !p.refundState && p.campaignStatus === 'settled' ? <p className="mt-3 rounded-2xl bg-raised px-4 py-3 text-[14px]">The winners were already paid with this money, so it cannot be refunded here.</p> : null}{p.refundState === 'failed' ? <p className="mt-3 rounded-2xl bg-raised px-4 py-3 text-[14px]">Paystack refused the refund. Look the payment up in the Paystack dashboard to see why, then try again.</p> : null}</Card>
          <Card title="Voter"><Facts rows={[['Account', p.userId ? <A to={`/people/${p.userId}`}>{p.account || 'Open'}</A> : 'Guest'], ['Email', p.email || '-'], ['Name', p.voterName || '-'], ['Phone', p.voterPhone || '-'], ['Hidden from the contestant', p.anonymous ? 'Yes' : 'No']]} /></Card>
          <Card title="Voted for"><Facts rows={[['Contestant', `${p.contestant}, ${p.code}`], ['Campaign', <A to={`/campaigns/${p.campaignId}`}>{p.campaign}</A>], ['Campaign status', <Pill s={p.campaignStatus} />]]} /></Card>
          <Card title="Admin history"><History rows={p.history} /></Card>
        </div>
      </>
    );
  }}</Load>;
}
