'use client';

import { useMemo, useState } from 'react';
import { Check, CircleDashed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { dateText, nairaText } from '@/lib/leads/deal';
import { SIDE_NAMES, type Pathway } from '@/content/pathways';
import { samplesFor } from '@/lib/leads/samples';
import { cn } from '@/lib/utils';
import { dayTime, type Act, type Loaded } from './shared';

const SENDING = {
  off: ['Off', 'Nothing leaves the website. Cards and scores still work.'],
  test: ['Test', 'Every email comes to you, marked “Test”. Nobody else gets one.'],
  on: ['On', 'Real people get the emails they agreed to.'],
} as const;

/** Module 5: the sales steps, and the page where clients pay. Both start off. */
function SalesSettings({ data, act }: { data: Loaded; act: Act }) {
  const { settings, ready } = data;
  const [sure, setSure] = useState(false);
  const { rate } = settings;
  return (
    <Card className="lg:col-span-2"><CardContent className="grid gap-8 pt-6 lg:grid-cols-2">
      <div>
        <h2 className="mb-1 text-lg font-semibold">Sales steps</h2>
        <p className="mb-3 text-sm text-muted-foreground">Adds the call sheet, the sales stages, the eight doubts and the sales messages to your lead cards. Nothing is sent by itself: you send every message.</p>
        <Button variant={settings.sales ? 'outline' : 'default'} onClick={() => void act('settings', { sales: !settings.sales })}>{settings.sales ? 'Turn the sales steps off' : 'Turn the sales steps on'}</Button>
        <span className="ml-3 text-sm">{settings.sales ? 'They are on.' : 'They are off.'}</span>
      </div>
      <div>
        <h2 className="mb-1 text-lg font-semibold">Payment page</h2>
        <p className="mb-3 text-sm text-muted-foreground">Clients open your link and pay the fixed amount on their invoice through Paystack: naira in Nigeria, dollars abroad.</p>
        <p className="text-sm">{ready.pay === '' ? 'Paystack isn’t connected. Add PAYSTACK_SECRET_KEY in Vercel, then redeploy.' : ready.pay === 'test' ? 'Paystack is connected with a test key, so no real money can move.' : 'Paystack is connected with your live key, so payments are real.'}</p>
        {rate && <p className="mt-2 text-sm">Last official rate used for a naira price: {nairaText(rate.value)} to $1, from {dateText(rate.date)}.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {ready.pay !== '' && (settings.pay ? <Button size="sm" variant="outline" onClick={() => void act('settings', { pay: false })}>Pause the payment page</Button> : <Button size="sm" onClick={() => (ready.pay === 'live' ? setSure(true) : void act('settings', { pay: true }))}>Turn the payment page on</Button>)}
        </div>
        {sure && !settings.pay && <div className="mt-3 rounded-lg border border-amber-500/60 p-4 text-sm"><p>Clients with a link will be able to pay real money. Have you tested it with the test key first?</p><div className="mt-3 flex gap-2"><Button size="sm" onClick={() => { setSure(false); void act('settings', { pay: true }); }}>Yes, turn it on</Button><Button size="sm" variant="outline" onClick={() => setSure(false)}>Not yet</Button></div></div>}
        <p className="mt-3 text-sm">{settings.pay && ready.pay ? 'The page is on.' : 'The page is off.'}</p>
      </div>
    </CardContent></Card>
  );
}

/** What is set for one side only: the video beside its three win-back messages. The page shows nothing about a video until there is a link here. */
function SideSettings({ data, act, side }: { data: Loaded; act: Act; side: Pathway }) {
  const key = side === 'dental' ? 'videoDental' as const : 'videoGeneral' as const, path = side === 'dental' ? '/win-back/dental' : '/win-back', saved = data.settings[key] ?? '', [typed, setTyped] = useState(saved);
  return (
    <Card className="lg:col-span-2"><CardContent className="pt-6">
      <h2 className="mb-1 text-lg font-semibold">Your win-back video for {side === 'dental' ? 'dentists' : 'every other business'}</h2>
      <p className="mb-4 max-w-3xl text-sm text-muted-foreground">{side === 'dental' ? 'Practices that don’t' : 'Owners who don’t'} fit a Growth Call get three free messages to send. Film yourself going through them, put the video on YouTube (unlisted is fine), and paste its link here. It shows on the page at once. Until then, the page says nothing about a video.</p>
      <form className="max-w-xl" onSubmit={(e) => { e.preventDefault(); void act('settings', { [key]: typed.trim() }); }}>
        <label className="text-sm font-medium">The link<Input inputMode="url" className="mt-1 font-normal" placeholder="Your YouTube link" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm"><Button size="sm" variant="outline" disabled={typed.trim() === saved}>{saved && !typed.trim() ? 'Take it off the page' : 'Save'}</Button><a href={path} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">Open the page</a><span className="text-muted-foreground">{saved ? 'A video is on the page.' : 'No video yet.'}</span></div>
      </form>
    </CardContent></Card>
  );
}

export function LeadSettings({ data, act, side }: { data: Loaded; act: Act; side: Pathway }) {
  const { settings, ready } = data;
  const [alertTo, setAlertTo] = useState(settings.alertTo);
  const [sure, setSure] = useState(false);
  const [said, setSaid] = useState('');
  const row = (ok: boolean, name: string, text: string) => <li className="flex gap-3">{ok ? <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}<span><span className="font-medium">{name}:</span> {text}</span></li>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <h2 className="text-sm font-semibold text-muted-foreground lg:col-span-2">Only for {SIDE_NAMES[side].toLowerCase()}</h2>
      <SideSettings data={data} act={act} side={side} />
      <h2 className="mt-4 text-sm font-semibold text-muted-foreground lg:col-span-2">The same for both sides</h2>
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
          <p className="mb-3 text-sm text-muted-foreground">They show after a free result. The Privacy Policy on your website explains them.</p>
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

      <SalesSettings data={data} act={act} />
    </div>
  );
}

export function LeadEmails({ act, sending, side }: { act: Act; sending: string; side: Pathway }) {
  const groups = useMemo(() => { const map = new Map<string, ReturnType<typeof samplesFor>>(); for (const s of samplesFor(side)) map.set(s.group, [...(map.get(s.group) ?? []), s]); return [...map]; }, [side]);
  const [told, setTold] = useState('');
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-muted-foreground">Every email the website can send by itself to {side === 'dental' ? 'a dental practice' : 'every other business'}, in the words they get. {sending === 'off' ? 'Turn on test mode in Settings to send any of them to yourself.' : 'You can send any of them to yourself.'}</p>
      {groups.map(([group, list]) => (
        <Card key={group}><CardContent className="pt-6"><h2 className="mb-3 text-lg font-semibold">{group}</h2>
          <div className="divide-y">{list.map((s) => (
            <details key={s.key} className="py-3"><summary className="cursor-pointer"><span className="font-medium">{s.name}</span> <span className="text-muted-foreground">{s.mail.subject}</span></summary>
              <div className="mt-3 max-w-2xl rounded-lg bg-muted/50 p-4 text-sm"><p className="mb-3">Hi Amina,</p>
                {s.mail.body.split(/\n{2,}/).map((p, i) => <p key={i} className="mb-3">{p.split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/).map((x, j) => (x.startsWith('**') ? <strong key={j}>{x.slice(2, -2)}</strong> : /^\[.+\]\(/.test(x) ? <span key={j} className="font-medium text-primary underline">{x.slice(1, x.indexOf(']('))}</span> : x))}</p>)}<p>Ismail</p></div>
              {sending !== 'off' && <Button size="sm" variant="outline" className="mt-3" onClick={async () => { const r = await act('sample', { key: s.key, side }); if (r) setTold(s.key); }}>{told === s.key ? 'Sent to you' : 'Send it to me'}</Button>}
            </details>
          ))}</div></CardContent></Card>
      ))}
    </div>
  );
}
