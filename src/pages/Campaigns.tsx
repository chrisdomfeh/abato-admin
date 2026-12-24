import { Download, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router';
import { A, Button, Empty, Load, PageHead, Pager, Pill, SearchBox, Table, Tabs, inputClass } from '@/components/ui';
import { exportCsv } from '@/lib/actions';
import { useCan, useList } from '@/lib/data';
import { count, day, money, plural } from '@/lib/format';

export const campaignState = (c: any) => (c.onHold && c.status !== 'settled' ? 'hold' : c.status);
export const campaignCols = [
  { head: 'Campaign', wide: true, cell: (c: any) => <><A to={`/campaigns/${c.id}`}>{c.title}</A><p className="text-[13px] text-muted">{c.host}{c.reports ? <b className="text-danger">, {plural(c.reports, 'open report')}</b> : null}</p></> },
  { head: 'Status', cell: (c: any) => <Pill s={campaignState(c)} /> },
  { head: 'Closes', from: 'lg' as const, cell: (c: any) => <span className="whitespace-nowrap">{day(c.endsAt)}</span> },
  { head: 'Entries', right: true, from: 'xl' as const, cell: (c: any) => count(c.entries) },
  { head: 'Votes', right: true, from: 'md' as const, cell: (c: any) => count(c.votes) },
  { head: 'Income', right: true, from: 'sm' as const, cell: (c: any) => (c.voteModel === 'free' ? 'Free' : money(c.gross)) },
];
export default function Campaigns() {
  const l = useList('/campaigns', ['status', 'sort']), go = useNavigate(), can = useCan();
  return (
    <>
      <PageHead title="Campaigns">{can('manager') ? <Button tone="soft" icon={Download} onClick={() => exportCsv('campaigns')}>Download all</Button> : null}</PageHead>
      <div className="mb-3 flex flex-wrap items-center gap-3"><SearchBox value={l.value('q')} onChange={(v) => l.set('q', v)} placeholder="Title, host, contestant or code" /><label className="shrink-0"><span className="sr-only">Sort by</span><select value={l.value('sort')} onChange={(e) => l.set('sort', e.target.value)} className={`${inputClass} rounded-full! py-2!`}><option value="">Newest first</option><option value="income">Most income</option><option value="votes">Most votes</option><option value="ending">Closing date</option></select></label></div>
      <div className="mb-4"><Tabs label="Status" value={l.value('status')} onChange={(v) => l.set('status', v)} options={[['', 'All'], ['live', 'Live'], ['scheduled', 'Scheduled'], ['ended', 'In review'], ['hold', 'On hold'], ['paused', 'Paused'], ['settled', 'Paid out'], ['cancelled', 'Cancelled'], ['draft', 'Drafts']]} /></div>
      <Load q={l.query} label="Finding campaigns">{(d) => <div className="rounded-[22px] bg-surface pt-1">{d.rows.length ? <Table label="Campaigns" rows={d.rows} id={(c) => c.id} onRow={(c) => go(`/campaigns/${c.id}`)} cols={campaignCols} /> : <Empty icon={Trophy} title="No campaigns here" body="Try another word or status." />}<Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></div>}</Load>
    </>
  );
}
