'use client';

import { useMemo, useState } from 'react';
import { Check, CircleDashed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { samples } from '@/lib/leads/samples';
import { cn } from '@/lib/utils';
import { dayTime, type Act, type Loaded } from './shared';

const SENDING = {
  off: ['Off', 'Nothing leaves the website. Cards and scores still work.'],
  test: ['Test', 'Every email comes to you, marked “Test”. Nobody else gets one.'],
  on: ['On', 'Real people get the emails they agreed to.'],
} as const;

export function LeadSettings({ data, act }: { data: Loaded; act: Act }) {
  const { settings, ready } = data;
  const [alertTo, setAlertTo] = useState(settings.alertTo);
  const [sure, setSure] = useState(false);
  const [said, setSaid] = useState('');
  const row = (ok: boolean, name: string, text: string) => <li className="flex gap-3">{ok ? <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}<span><span className="font-medium">{name}:</span> {text}</span></li>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><CardContent className="pt-6">
        <h2 className="mb-1 text-lg font-semibold">Sending</h2>
        <p className="mb-4 text-sm text-muted-foreground">One switch for every email the lead system sends. The result emails from your free tools have their own.</p>
        <div className="space-y-2" role="radiogroup" aria-label="Sending">
          {(Object.keys(SENDING) as (keyof typeof SENDING)[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={settings.sending === k} onClick={() => { if (k === 'on') setSure(true); else { setSure(false); void act('settings', { sending: k }); } }}
              className={cn('block w-full rounded-lg border p-3 text-left', settings.sending === k ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
              <span className="font-medium">{SENDING[k][0]}</span><span className="block text-sm text-muted-foreground">{SENDING[k][1]}</span>
            </button>
          ))}
        </div>
        {sure && settings.sending !== 'on' && <div className="mt-3 rounded-lg border border-amber-500/60 p-4 text-sm"><p>Emails will start going to real people. Have you read them all in test mode?</p><div className="mt-3 flex gap-2"><Button size="sm" onClick={() => { setSure(false); void act('settings', { sending: 'on' }); }}>Yes, turn it on</Button><Button size="sm" variant="outline" onClick={() => setSure(false)}>Not yet</Button></div></div>}
        <p className="mt-4 text-sm text-muted-foreground">{settings.lastRun ? `Last daily check: ${dayTime(settings.lastRun)}. ${settings.lastRunNote ?? ''}` : 'The daily check has not run yet. It runs each morning between 7 and 8 AM, Lagos time.'}</p>
        <Button size="sm" variant="outline" className="mt-3" onClick={async () => { const r = await act('run'); if (r) setSaid(r.note); }}>Run today’s check now</Button>{said && <p className="mt-2 text-sm">{said}</p>}
      </CardContent></Card>

      <Card><CardContent className="space-y-6 pt-6">
        <div>
          <h2 className="mb-1 text-lg font-semibold">The seven questions</h2>
          <p className="mb-3 text-sm text-muted-foreground">They show after a free result. Turn them on after your lawyer has approved the new Privacy Policy wording and you can see it on the website.</p>
          <Button variant={settings.questions ? 'outline' : 'default'} onClick={() => void act('settings', { questions: !settings.questions })}>{settings.questions ? 'Turn the questions off' : 'Turn the questions on'}</Button>
          <span className="ml-3 text-sm">{settings.questions ? 'They are on.' : 'They are off.'}</span>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void act('settings', { alertTo }); }}>
          <label className="text-sm font-medium">Where your alerts, test emails and people’s replies go<Input type="email" className="mt-1 font-normal" value={alertTo} onChange={(e) => setAlertTo(e.target.value)} /></label>
          <Button size="sm" variant="outline" className="mt-2" disabled={alertTo === settings.alertTo}>Save</Button>
        </form>
        <div>
          <h2 className="mb-3 text-lg font-semibold">Connections</h2>
          <ul className="space-y-3 text-sm">
            {row(true, 'Lead cards', 'connected.')}
            {row(ready.email, 'Email', ready.email ? 'connected.' : 'add RESEND_API_KEY in Vercel.')}
            {row(ready.takeBack, 'Stopping a waiting reminder', ready.takeBack ? 'connected.' : 'add RESEND_CONTACTS_KEY in Vercel. Without it, a reminder for a cancelled call may still go out.')}
            {row(Boolean(settings.calendly), 'Growth Call bookings', settings.calendly ? `connected on ${dayTime(settings.calendly)}.` : ready.calendly ? 'ready to connect.' : 'add CALENDLY_TOKEN in Vercel.')}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {ready.calendly && <Button size="sm" variant="outline" onClick={() => void act('calendly')}>{settings.calendly ? 'Connect Calendly again' : 'Connect Calendly'}</Button>}
            <Button size="sm" variant="outline" onClick={async () => { const r = await act('bringOver'); if (r) setSaid(`${r.added} ${r.added === 1 ? 'card was' : 'cards were'} added.`); }}>Bring over my Free Tools list</Button>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">People you bring over get a card and never an automatic email.</p>
        </div>
      </CardContent></Card>
    </div>
  );
}

export function LeadEmails({ act, sending }: { act: Act; sending: string }) {
  const groups = useMemo(() => { const map = new Map<string, ReturnType<typeof samples>>(); for (const s of samples()) map.set(s.group, [...(map.get(s.group) ?? []), s]); return [...map]; }, []);
  const [told, setTold] = useState('');
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-muted-foreground">Every email the website can send by itself. {sending === 'off' ? 'Turn on test mode in Settings to send any of them to yourself.' : 'You can send any of them to yourself.'}</p>
      {groups.map(([group, list]) => (
        <Card key={group}><CardContent className="pt-6"><h2 className="mb-3 text-lg font-semibold">{group}</h2>
          <div className="divide-y">{list.map((s) => (
            <details key={s.key} className="py-3"><summary className="cursor-pointer"><span className="font-medium">{s.name}</span> <span className="text-muted-foreground">{s.mail.subject}</span></summary>
              <div className="mt-3 max-w-2xl rounded-lg bg-muted/50 p-4 text-sm"><p className="mb-3">Hi Amina,</p>
                {s.mail.body.split(/\n{2,}/).map((p, i) => <p key={i} className="mb-3">{p.split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/).map((x, j) => (x.startsWith('**') ? <strong key={j}>{x.slice(2, -2)}</strong> : /^\[.+\]\(/.test(x) ? <span key={j} className="font-medium text-primary underline">{x.slice(1, x.indexOf(']('))}</span> : x))}</p>)}<p>Ismail</p></div>
              {sending !== 'off' && <Button size="sm" variant="outline" className="mt-3" onClick={async () => { const r = await act('sample', { key: s.key }); if (r) setTold(s.key); }}>{told === s.key ? 'Sent to you' : 'Send it to me'}</Button>}
            </details>
          ))}</div></CardContent></Card>
      ))}
    </div>
  );
}
