import { leadsOn } from '@/lib/leads/config';
import { same } from '@/lib/leads/guard';
import { stopAll } from '@/lib/leads/run';
import { getLead } from '@/lib/leads/store';

export const dynamic = 'force-dynamic';

const page = (title: string, words: string, form = '', status = 200) => new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Scale with Olaiya</title></head>
<body style="margin:0;background:#FAF8F3;color:#0F1B2D;font:17px/1.6 Arial,Helvetica,sans-serif"><main style="max-width:34rem;margin:0 auto;padding:4rem 1.25rem"><h1 style="font-family:Georgia,serif;font-size:2rem;line-height:1.2;margin:0 0 1rem">${title}</h1><p>${words}</p>${form}<p style="margin-top:2rem"><a href="/" style="color:#0E7C66">Go to scalewitholaiya.com</a></p></main></body></html>`,
{ status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });

const read = (request: Request) => {
  const q = new URL(request.url).searchParams;
  const id = q.get('c') ?? '', key = q.get('k') ?? '';
  return /^[0-9a-f-]{32,36}$/.test(id) && /^[0-9a-f-]{36}$/.test(key) ? { id, key } : null;
};
const wrong = () => page('This link didn’t work', 'Reply STOP to any of our emails, or write to info@scalewitholaiya.com, and we’ll stop them for you.', '', 400);

/** Shows one button. Opening the link alone stops nothing, because some email programs open links by themselves. */
export async function GET(request: Request) {
  const link = read(request);
  if (!link || !leadsOn()) return wrong();
  return page('Stop these emails?', 'We’ll stop every email and message from Scale with Olaiya, the newsletter included. The free tools stay open to you.',
    `<form method="post"><button type="submit" style="font:inherit;font-weight:bold;color:#fff;background:#0E7C66;border:0;border-radius:99px;padding:.8rem 1.6rem;cursor:pointer">Yes, stop them</button></form>`);
}

export async function POST(request: Request) {
  const link = read(request);
  if (!link || !leadsOn()) return wrong();
  try {
    const lead = await getLead(link.id);
    if (!lead || !same(lead.stopKey, link.key)) return wrong();
    if (lead.stage !== 'stop') await stopAll(link.id, 'Stopped all emails with the link in an email');
    return page('Done. We’ve stopped them', 'You won’t get any more emails or messages from us. If you ever want to talk, you’re welcome to write first.');
  } catch (error) {
    console.error('Leads: a stop could not be saved', error instanceof Error ? error.message : 'error');
    return page('Please try again', 'Something went wrong on our side and your request was not saved. Press the button again, or write to info@scalewitholaiya.com.', '', 500);
  }
}
