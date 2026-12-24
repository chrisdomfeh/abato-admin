import { Check, Flag, Hand, Megaphone, RotateCcw } from 'lucide-react';
import { A, Button, Card, Empty, Load, PageHead, Pager, Pill, SearchBox, Table, Tabs } from '@/components/ui';
import { campaignActions } from '@/lib/actions';
import { send } from '@/lib/api';
import { refresh, useCan, useList } from '@/lib/data';
import { ago, count, plural } from '@/lib/format';
import { ask } from '@/lib/ui-state';

export function Reports() {
  const l = useList('/reports', ['status']), closed = l.value('status') === 'closed';
  const close = (r: any) => ask({ title: 'Close this report?', body: 'Write what you found, so the next person knows.', confirm: 'Close report', done: 'Report closed', fields: [{ name: 'resolution', label: 'What did you decide?', type: 'area', max: 500 }], run: async (v, s) => { await send('POST', `/reports/${r.id}/close`, v, s); refresh(); } });
  const reopen = (r: any) => ask({ title: 'Open this report again?', confirm: 'Open again', done: 'Report is open', run: async (_, s) => { await send('POST', `/reports/${r.id}/reopen`, {}, s); refresh(); } });
  return (
    <>
      <PageHead title="Reports" note="Problems that people sent in from the app." />
      <div className="mb-4 flex flex-wrap items-center gap-3"><SearchBox value={l.value('q')} onChange={(v) => l.set('q', v)} placeholder="Reason, detail or campaign" /><Tabs label="State" value={closed ? 'closed' : ''} onChange={(v) => l.set('status', v)} options={[['', 'Open'], ['closed', 'Closed']]} /></div>
      <Load q={l.query} label="Opening reports">{(d) => d.rows.length ? <><ul className="grid gap-4 lg:grid-cols-2">{d.rows.map((r: any) => <li key={r.id} className="flex flex-col rounded-[22px] bg-surface p-5">
        <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><h2 className="text-[17px] font-extrabold">{r.reason}</h2><p className="text-[14px] text-muted">{r.contestant ? `${r.contestant} in ` : ''}{r.campaignId ? <A to={`/campaigns/${r.campaignId}`}>{r.campaign}</A> : 'A deleted campaign'}</p></div>{r.campaignStatus ? <Pill s={r.onHold ? 'hold' : r.campaignStatus} /> : null}</div>
        {r.detail ? <p className="mt-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{r.detail}</p> : null}{r.resolution ? <p className="mt-3 rounded-2xl bg-raised px-4 py-3 text-[14px]">{r.resolution}</p> : null}
        <p className="mt-3 text-[13px] text-muted">{ago(r.createdAt)}, from {r.reporterId ? <A to={`/people/${r.reporterId}`}>{r.reporter || 'a person'}</A> : 'a guest'}{r.same > 1 ? `. ${plural(r.same, 'report')} about this in total` : ''}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-4">{closed ? <Button tone="soft" icon={RotateCcw} onClick={() => reopen(r)}>Open again</Button> : <><Button icon={Check} onClick={() => close(r)}>Close</Button>{r.campaignId && !r.onHold && ['scheduled', 'live', 'paused', 'ended'].includes(r.campaignStatus) ? <Button tone="soft" icon={Hand} onClick={campaignActions({ id: r.campaignId, title: r.campaign, gross: 0, host: '' }).hold}>Hold payout</Button> : null}</>}</div>
      </li>)}</ul><div className="mt-4 rounded-[22px] bg-surface empty:hidden"><Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></div></> : <div className="rounded-[22px] bg-surface"><Empty icon={Flag} title={closed ? 'No closed reports' : 'No open reports'} body={closed ? undefined : 'You have handled everything.'} /></div>}</Load>
    </>
  );
}
const WHO: Record<string, string> = { everyone: 'Everyone', hosts: 'Hosts', contestants: 'Contestants', live: 'Contestants in live campaigns' };
export function Announcements() {
  const l = useList('/announcements', []), can = useCan();
  const write = (sizes: Record<string, number>) => ask({
    title: 'New announcement', body: 'It arrives as a notification in the app, and on the phones of people who allow them. You cannot take it back.', confirm: 'Send now', busy: 'Sending to everyone', done: 'Announcement sent',
    fields: [{ name: 'audience', label: 'Who gets it', type: 'select', options: Object.entries(WHO).map(([value, label]) => ({ value, label: `${label} (${count(sizes[value])})` })) }, { name: 'title', label: 'Title', max: 60 }, { name: 'body', label: 'Message', type: 'area', max: 300 }, { name: 'href', label: 'Opens this page (optional)', type: 'select', value: '', optional: true, options: [{ value: '', label: 'Nothing' }, { value: '/explore', label: 'Explore' }, { value: '/host', label: 'Host' }, { value: '/wallet', label: 'Wallet' }, { value: '/rewards', label: 'Rewards' }, { value: '/how-it-works', label: 'How it works' }] }],
    run: async (v, s) => { await send('POST', '/announcements', v, s); refresh(); },
  });
  return <Load q={l.query} label="Opening announcements">{(d) => <><PageHead title="Announcements" note="Messages to many people at once.">{can('manager') ? <Button icon={Megaphone} onClick={() => write((d as any).sizes)}>New announcement</Button> : null}</PageHead>
    <Card flush>{d.rows.length ? <Table label="Announcements" rows={d.rows} id={(a) => a.id} cols={[{ head: 'Message', wide: true, cell: (a) => <><p className="font-bold">{a.title}</p><p className="max-w-xl text-muted">{a.body}</p></> }, { head: 'Sent to', from: 'sm', cell: (a) => <>{WHO[a.audience]}<p className="text-[13px] text-muted">{plural(a.people, 'person', 'people')}</p></> }, { head: 'Sent', from: 'md', cell: (a) => <>{ago(a.createdAt)}<p className="text-[13px] text-muted">by {a.admin ?? 'a former admin'}</p></> }]} /> : <Empty icon={Megaphone} title="Nothing sent yet" body="Tell people about new features, big contests or planned downtime." />}<Pager page={l.page} size={d.size} total={d.total} onPage={(p) => l.set('page', String(p))} /></Card></>}</Load>;
}
