import { Ban, Banknote, BadgeCheck, Hand, Pause, Pencil, Play, Sparkles, StickyNote, Unlock, UserX } from 'lucide-react';
import { useParams } from 'react-router';
import { History } from '@/components/History';
import { A, Avatar, Button, Card, Facts, IconButton, Load, PageHead, Pill, Table, Tile } from '@/components/ui';
import { campaignActions, editCampaign, editNote, removeContestant } from '@/lib/actions';
import { useApi, useCan } from '@/lib/data';
import { ago, count, money, plural, when } from '@/lib/format';

export default function Campaign() {
  const { id } = useParams(), q = useApi(`/campaigns/${id}`, { every: 30000 }), can = useCan();
  return <Load q={q} label="Opening campaign">{(c) => {
    const act = campaignActions(c), s = c.shownStatus, open = ['scheduled', 'live', 'paused', 'ended'].includes(s), paid = c.voteModel === 'paid', featured = c.featuredUntil && +new Date(c.featuredUntil) > Date.now(), openReports = c.reports.filter((r: any) => r.status === 'open').length;
    return (
      <>
        <PageHead back="/campaigns" title={c.title} note={<span className="mt-1 flex flex-wrap items-center gap-2"><Pill s={s} />{c.onHold && s !== 'settled' ? <Pill s="hold" /> : null}<span>Hosted by <A to={`/people/${c.hostId}`}>{c.host || c.hostEmail}</A></span>{c.hostVerified ? <BadgeCheck size={16} aria-label="Verified" className="text-goldink" /> : null}</span>}>
          {can('manager') && s === 'ended' ? <Button tone="gold" icon={Banknote} disabled={c.onHold} title={c.onHold ? 'Release the hold first' : undefined} onClick={act.settle}>Pay winners</Button> : null}
          {can('manager') && s === 'live' ? <Button tone="soft" icon={Pause} onClick={act.pause}>Pause</Button> : null}{can('manager') && s === 'paused' ? <Button tone="soft" icon={Play} onClick={act.resume}>Resume</Button> : null}
          {open && !c.onHold ? <Button tone="soft" icon={Hand} onClick={act.hold}>Hold payout</Button> : null}{can('manager') && c.onHold && s !== 'settled' ? <Button tone="soft" icon={Unlock} onClick={act.release}>Release payout</Button> : null}
          {can('manager') && ['live', 'scheduled'].includes(s) ? <Button tone="soft" icon={Sparkles} onClick={featured ? act.unfeature : act.feature}>{featured ? 'End spotlight' : 'Spotlight'}</Button> : null}
          {can('manager') && open ? <Button tone="danger" icon={Ban} onClick={act.cancel}>Cancel</Button> : null}
        </PageHead>
        <div className="grid items-start gap-4 xl:grid-cols-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-3 xl:grid-cols-4">
            <Tile label="Votes" value={count(c.votes)} note={`${plural(c.entries, 'entry', 'entries')}`} /><Tile label="Income" value={paid ? money(c.gross) : 'Free vote'} note={paid ? `${money(c.votePrice)} a vote` : 'One vote per person'} />
            <Tile label="Payments" value={count(c.money.payments)} note={`${plural(c.money.supporters, 'supporter')}`} to={`/payments?campaign=${c.id}`} /><Tile label="Refunded" value={money(c.money.refunded)} note={c.money.pending ? `${plural(c.money.pending, 'payment')} waiting` : 'No payments waiting'} to={`/payments?campaign=${c.id}&status=refunds`} />
          </div>
          <div className="space-y-4 xl:col-span-2">
            {c.categories.map((k: any) => <Card key={k.id} title={k.name || 'Unnamed category'} action={<span className="text-[14px] text-muted">{plural(k.votes, 'vote')}</span>} flush>
              <Table label={k.name} rows={k.contestants as any[]} id={(x) => x.id} cols={[
                { head: 'Place', cell: (x) => <span className={`num grid size-7.5 place-items-center rounded-full font-extrabold ${x.rank === 1 && x.votes ? 'bg-gold text-ongold' : 'bg-raised'}`}>{x.rank ?? '-'}</span> },
                { head: 'Contestant', wide: true, cell: (x) => <div className="flex items-center gap-3"><Avatar name={x.name} url={x.photoUrl} /><div className="min-w-0"><p className="font-bold">{x.name}</p><p className="text-[13px] text-muted">{x.code}{x.userId ? <>, <A to={`/people/${x.userId}`}>has an account</A></> : ', no account'}</p></div></div> },
                ...(k.contestants.some((x: any) => x.status !== 'approved') ? [{ head: 'State', cell: (x: any) => (x.status === 'approved' ? null : <Pill s={x.status} />) }] : []), { head: 'Votes', right: true, cell: (x) => count(x.votes) }, ...(paid ? [{ head: s === 'settled' ? 'Won' : 'On course for', right: true, from: 'sm' as const, cell: (x: any) => (x.prize ? <b>{money(x.prize)}</b> : '-') }] : []),
                ...(can('manager') && open ? [{ head: '', right: true, cell: (x: any) => (x.status === 'approved' ? <IconButton icon={UserX} label={`Remove ${x.name}`} className="text-danger" onClick={() => removeContestant(x, paid)} /> : null) }] : []),
              ]} />
            </Card>)}
            {c.reports.length ? <Card title={openReports ? `Reports, ${count(openReports)} open` : 'Reports'} action={openReports ? <A to="/reports">Go to reports</A> : null}><ul className="space-y-4">{c.reports.map((r: any) => <li key={r.id} className="flex items-start gap-3"><Pill s={r.status} /><div><p className="font-bold">{r.reason}{r.contestant ? ` (${r.contestant})` : ''}</p>{r.detail ? <p className="text-[14px] [overflow-wrap:anywhere]">{r.detail}</p> : null}<p className="text-[13px] text-muted">{ago(r.createdAt)}</p></div></li>)}</ul></Card> : null}
            <Card title="What voters read" action={can('manager') ? <Button tone="soft" icon={Pencil} onClick={() => editCampaign(c)}>Edit text</Button> : null}><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{c.description || 'No description.'}</p>{c.rules ? <><h3 className="mb-1 mt-4 font-extrabold">Rules</h3><p className="whitespace-pre-wrap text-[14px] text-muted">{c.rules}</p></> : null}</Card>
          </div>
          <div className="space-y-4">
            <Card title="Details"><Facts rows={[['Opens', when(c.startsAt)], ['Closes', when(c.endsAt)], c.settledAt && ['Paid out', when(c.settledAt)], featured && ['Spotlight until', when(c.featuredUntil)], ['Voters see', { live: 'Places and votes', ranks: 'Places only', hidden: 'Nothing until the end' }[c.visibility as string]], ['Applications', c.applicationsOpen ? 'Open' : 'Closed'], ['Created', when(c.createdAt)]]} /></Card>
            {paid ? <Card title="Split"><Facts rows={[['First place', `${c.split.first}%`], ['Second place', `${c.split.second}%`], ['Third place', `${c.split.third}%`], ['Host', `${c.split.organiser}%, ${money(c.hostShare)}`], ['Platform', `${c.status === 'draft' ? 100 - c.split.first - c.split.second - c.split.third - c.split.organiser : c.feePct}%`], ...c.extraPrizes.flatMap((p: string, i: number) => (p ? [[`Extra for ${['first', 'second', 'third'][i]}`, p] as [string, string]] : []))]} /></Card> : null}
            <Card title="Team note" action={<Button tone="plain" icon={StickyNote} onClick={() => editNote(`/campaigns/${c.id}`, c.note)}>{c.note ? 'Edit' : 'Add'}</Button>}><p className="whitespace-pre-wrap text-[14px] [overflow-wrap:anywhere]">{c.note || <span className="text-muted">Only the admin team sees notes.</span>}</p></Card>
            <Card title="Admin history"><History rows={c.history} /></Card>
          </div>
        </div>
      </>
    );
  }}</Load>;
}
