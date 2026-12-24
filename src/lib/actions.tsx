import { Fragment } from 'react';
import { ApiError, download, qs, send } from './api';
import { refresh } from './data';
import { money, plural } from './format';
import { ask, reasonField, runBusy, toast } from './ui-state';

const post = (path: string, extra?: (v: Record<string, string>) => object) => async (v: Record<string, string>, s: AbortSignal) => { await send('POST', path, { ...(v.reason ? { reason: v.reason } : {}), ...extra?.(v) }, s); refresh(); };

export const campaignActions = (c: { id: string; title: string; gross: number; host: string }) => ({
  hold: () => ask({ title: 'Put the payout on hold?', body: `Voting goes on, but nobody in ${c.title} is paid until you release it. The host gets a notification.`, confirm: 'Hold payout', fields: [reasonField()], run: post(`/campaigns/${c.id}/hold`), done: 'Payout is on hold' }),
  release: () => ask({ title: 'Release the payout?', body: 'Winners can be paid again as normal.', confirm: 'Release', run: post(`/campaigns/${c.id}/release`), done: 'Payout released' }),
  pause: () => ask({ title: 'Pause voting?', body: 'Nobody can vote until you or the host resumes it. The closing time stays the same.', confirm: 'Pause voting', fields: [reasonField()], run: post(`/campaigns/${c.id}/pause`), done: 'Voting is paused' }),
  resume: () => ask({ title: 'Resume voting?', confirm: 'Resume', run: post(`/campaigns/${c.id}/resume`), done: 'Voting is open again' }),
  settle: () => ask({ title: 'Pay the winners now?', body: `This pays the prizes and the host's share of ${money(c.gross)}. It cannot be undone.`, confirm: 'Pay winners', loader: 'secure', busy: 'Paying winners', run: post(`/campaigns/${c.id}/settle`), done: 'Winners have been paid' }),
  cancel: () => ask({ title: 'Cancel this campaign?', body: `${c.gross ? `${money(c.gross)} goes back to voters and nobody earns a prize.` : 'It closes for good.'} This cannot be undone.`, confirm: 'Cancel campaign', cancel: 'Keep it running', danger: true, busy: 'Cancelling campaign', fields: [reasonField(), { name: 'sure', label: 'Type CANCEL to confirm', placeholder: 'CANCEL' }], run: async (v, s) => { if (v.sure.trim().toUpperCase() !== 'CANCEL') throw new ApiError('Type CANCEL in the last field to confirm.', 'typed', 400); await post(`/campaigns/${c.id}/cancel`)(v, s); }, done: 'Campaign cancelled' }),
  feature: () => ask({ title: 'Put it in the spotlight?', body: 'It moves to the top of Home in the app.', confirm: 'Start spotlight', fields: [{ name: 'days', label: 'For how long', type: 'select', value: '3', options: [1, 3, 7, 14, 30].map((d) => ({ value: String(d), label: plural(d, 'day') })) }], run: post(`/campaigns/${c.id}/feature`, (v) => ({ days: Number(v.days) })), done: 'The campaign is in the spotlight' }),
  unfeature: () => ask({ title: 'End the spotlight?', confirm: 'End spotlight', run: post(`/campaigns/${c.id}/unfeature`), done: 'Spotlight ended' }),
});
export const editCampaign = (c: { id: string; title: string; description: string; rules: string }) => ask({
  title: 'Edit the text', body: 'For removing something offensive or wrong. The host is told that you changed it.', confirm: 'Save changes', done: 'Text saved',
  fields: [{ name: 'title', label: 'Title', value: c.title, max: 70 }, { name: 'description', label: 'Description', value: c.description, type: 'area', max: 600, optional: true }, { name: 'rules', label: 'Rules, one per line', value: c.rules, type: 'area', max: 2000, optional: true }, reasonField()],
  run: async (v, s) => { await send('PATCH', `/campaigns/${c.id}`, v, s); refresh(); },
});
export const editNote = (path: string, note: string) => ask({ title: 'Team note', body: 'Only the admin team sees this.', confirm: 'Save note', done: 'Note saved', fields: [{ name: 'note', label: 'Note', value: note, type: 'area', max: 2000, optional: true }], run: async (v, s) => { await send('PATCH', path, v, s); refresh(); } });
export const removeContestant = (k: { id: string; name: string; votes: number }, paid: boolean) => ask({ title: `Remove ${k.name}?`, body: `They leave the campaign${paid && k.votes ? ` and their ${plural(k.votes, 'vote')} are refunded` : ''}. This cannot be undone.`, confirm: 'Remove', danger: true, busy: 'Removing contestant', fields: [reasonField()], run: post(`/contestants/${k.id}/remove`), done: `${k.name} was removed` });

export const userActions = (u: { id: string; name: string; points: number }) => ({
  verify: () => ask({ title: `Verify ${u.name}?`, body: 'Their campaigns show the verified badge. Check who they are first.', confirm: 'Verify', run: post(`/users/${u.id}/verify`), done: `${u.name} is verified` }),
  unverify: () => ask({ title: 'Remove the verified badge?', confirm: 'Remove badge', danger: true, run: post(`/users/${u.id}/unverify`), done: 'Badge removed' }),
  suspend: () => ask({ title: `Pause ${u.name}'s account?`, body: 'They cannot sign in, host or withdraw until you turn it back on. Campaigns they host stay open, so check those too.', confirm: 'Pause account', danger: true, fields: [reasonField()], run: post(`/users/${u.id}/suspend`), done: 'Account paused' }),
  unsuspend: () => ask({ title: 'Turn the account back on?', confirm: 'Turn on', run: post(`/users/${u.id}/unsuspend`), done: 'The account works again' }),
  points: () => ask({ title: 'Change points', body: `${u.name} has ${plural(u.points, 'point')}. Points have no cash value.`, confirm: 'Change points', fields: [{ name: 'amount', label: 'Points to add. Use a minus to take away.', type: 'number', placeholder: '50' }, reasonField('Reason. The person sees it when you add points.')], run: post(`/users/${u.id}/points`, (v) => ({ amount: Number(v.amount) })), done: 'Points changed' }),
  message: () => ask({ title: `Message ${u.name}`, body: 'It arrives as a notification in the app.', confirm: 'Send message', busy: 'Sending', fields: [{ name: 'title', label: 'Title', max: 60 }, { name: 'body', label: 'Message', type: 'area', max: 300 }], run: post(`/users/${u.id}/message`, (v) => ({ title: v.title, body: v.body })), done: 'Message sent' }),
});
export const refundPayment = (p: { reference: string; amount: number; votes: number; contestant: string; refundState: string | null }) => p.refundState === 'failed'
  ? ask({ title: 'Try the refund again?', body: `${money(p.amount)} is sent back through Paystack once more.`, confirm: 'Try again', loader: 'secure', fields: [reasonField()], run: post(`/payments/${p.reference}/refund`), done: 'The refund will be sent within 10 minutes' })
  : ask({ title: `Refund ${money(p.amount)}?`, body: `${plural(p.votes, 'vote')} for ${p.contestant} ${p.votes === 1 ? 'is' : 'are'} taken away. This cannot be undone.`, confirm: 'Refund', danger: true, loader: 'secure', busy: 'Refunding', fields: [reasonField()], run: post(`/payments/${p.reference}/refund`), done: 'The refund will be sent within 10 minutes' });
export async function checkPayment(reference: string) {
  const r = await runBusy('Asking Paystack', (s) => send<{ status: string }>('POST', `/payments/${reference}/check`, {}, s), 'secure');
  if (r) { toast({ success: 'This payment is confirmed', pending: 'Paystack is still waiting for the customer', failed: 'The payment failed', cancelled: 'The payment was cancelled' }[r.status] ?? r.status); refresh(); }
}
export async function checkWithdrawal(id: string) {
  const r = await runBusy('Asking Paystack', (s) => send<{ status: string }>('POST', `/withdrawals/${id}/check`, {}, s), 'secure');
  if (r) { toast({ paid: 'The money has arrived', pending: 'No answer yet. Try again in a few minutes.', failed: 'It failed, and the money is back in their balance' }[r.status] ?? r.status); refresh(); }
}
export const stopWithdrawal = (w: { id: string; name: string; amount: number }) => ask({ title: 'Stop this withdrawal?', body: `${money(w.amount)} goes back to ${w.name}'s balance.`, confirm: 'Stop withdrawal', danger: true, loader: 'secure', fields: [reasonField()], run: post(`/withdrawals/${w.id}/cancel`), done: 'Withdrawal stopped' });
export const givePrize = (p: { id: string; name: string; amount: number; host: string }) => ask({ title: `Hand over ${money(p.amount)}`, body: <Fragment>Check with the host, {p.host}, that this person really is {p.name}. The money goes straight to their wallet and you cannot take it back.</Fragment>, confirm: 'Hand over prize', loader: 'secure', busy: 'Paying prize', fields: [{ name: 'email', label: 'Email the winner signs in with', type: 'email', placeholder: 'winner@gmail.com' }], run: post(`/unclaimed-prizes/${p.id}/assign`, (v) => ({ email: v.email.trim() })), done: 'The prize is in their wallet' });
export const exportCsv = (kind: string, filters: Record<string, string> = {}) => runBusy('Preparing the file', (s) => download(`/export/${kind}${qs(filters)}`, `abato-${kind}-${new Date().toISOString().slice(0, 10)}.csv`, s), 'bars');
