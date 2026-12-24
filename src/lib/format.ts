export function money(p: number, sign = false) {
  const n = Math.abs(p), cents = n % 100;
  return `${p < 0 ? '-' : sign ? '+' : ''}GH₵${Math.floor(n / 100).toLocaleString('en-GH')}${cents ? '.' + String(cents).padStart(2, '0') : ''}`;
}
export const count = (n: number) => n.toLocaleString('en-GH');
export const plural = (n: number, one: string, many = one + 's') => `${count(n)} ${n === 1 ? one : many}`;
export const when = (d: string) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
export const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export function ago(d: string) {
  const s = (Date.now() - +new Date(d)) / 1000;
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  if (s < 86400 * 7) return `${plural(Math.floor(s / 86400), 'day')} ago`;
  return day(d);
}
export const parseCedis = (s: string) => { const m = s.replace(/[,\s]/g, '').match(/^(\d+)(?:\.(\d{1,2}))?$/); return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : NaN; };

export const ROLE: Record<string, string> = { owner: 'Owner', manager: 'Manager', support: 'Support' };
/** What each line in the activity log says. */
export const ACTION: Record<string, string> = {
  'campaign.hold': 'put a payout on hold', 'campaign.release': 'released a payout', 'campaign.pause': 'paused voting', 'campaign.resume': 'resumed voting', 'campaign.cancel': 'cancelled a campaign', 'campaign.settle': 'paid the winners', 'campaign.feature': 'gave a campaign the spotlight',
  'campaign.unfeature': 'ended a spotlight', 'campaign.edit': 'edited a campaign', 'campaign.note': 'changed a campaign note', 'contestant.remove': 'removed a contestant', 'user.verify': 'verified a person', 'user.unverify': 'removed a verified badge', 'user.suspend': 'paused an account', 'user.unsuspend': 'turned an account back on',
  'user.points': 'changed points', 'user.message': 'sent a message', 'user.note': 'changed a note on a person', 'payment.refund': 'refunded a payment', 'payment.refund_again': 'retried a refund', 'withdrawal.cancel': 'stopped a withdrawal', 'prize.assign': 'handed over a prize', 'report.close': 'closed a report', 'report.reopen': 'reopened a report',
  'announcement.send': 'sent an announcement', 'settings.change': 'changed settings', 'team.set': 'gave someone a role', 'team.remove': 'removed someone from the team', 'alert.resolve': 'marked an alert as solved', export: 'downloaded a file',
};
