import { NextResponse, after } from 'next/server';
import { isPlace } from '@/content/business';
import { isPathway } from '@/content/pathways';
import { app } from '@/lib/firebase';
import { leadsOn, practice } from '@/lib/leads/config';
import { toolStarted } from '@/lib/leads/run';
import { saveAsWebsite } from '@/lib/leads/store';
import { addToNewsletter } from '@/lib/newsletter';

// Saves the name and email people give before they use a free tool.
const TOOLS = ['lost-patient-check', 'lost-customer-check', 'offer', 'assessment', 'calculator', 'checklist', 'prompts', 'diagnostic', 'website-check'];
/** Firebase's rules list the first six tools by name. The website's own key saves the newer ones. */
const NEWER = ['website-check', 'lost-patient-check', 'lost-customer-check'];

type Value = { stringValue: string } | { booleanValue: boolean } | { timestampValue: string };

async function save(collection: string, fields: Record<string, Value>): Promise<boolean> {
  const { projectId, apiKey } = app.options;
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) console.error(`Free tools: could not save to ${collection} (${response.status})`);
  return response.ok;
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) return NextResponse.json({ ok: false }, { status: 403 });

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (!name || name.length > 80 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !TOOLS.includes(body?.tool)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  // A preview lets the tools open, and saves nothing.
  if (practice()) return NextResponse.json({ ok: true, practice: true });

  const shared = { email: { stringValue: email }, createdAt: { timestampValue: new Date().toISOString() }, read: { booleanValue: false } };
  const tips = body.tips === true;
  try {
    const entry = { ...shared, name: { stringValue: name }, tool: { stringValue: body.tool }, tips: { booleanValue: tips } };
    const ok = NEWER.includes(body.tool) && leadsOn() ? await saveAsWebsite('toolLeads', entry) : await save('toolLeads', entry);
    // Only people who ticked the box join the newsletter list.
    if (ok && tips) {
      await save('newsletterSubscriptions', { ...shared, firstName: { stringValue: name }, lastName: { stringValue: '' }, source: { stringValue: 'free-tools' } });
      const [firstName, ...rest] = name.split(/\s+/);
      after(() => addToNewsletter({ email, firstName, lastName: rest.join(' ') }));
    }
    // Keeps their lead card up to date. Off until the lead system is connected.
    if (ok && leadsOn()) after(() => toolStarted({ name, email, tool: body.tool, tips, ...(isPathway(body.pathway) && { pathway: body.pathway }), ...(isPlace(body.place) && { place: body.place }) }).catch(() => console.error('Leads: could not update a card')));
    return NextResponse.json({ ok }, { status: ok ? 200 : 502 });
  } catch (error) {
    console.error('Free tools: could not save the details', error);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
