// Made-up people for the practice page. None of them exist. Dates are counted from today, so the page always looks current.
import { putBrand } from '../brand/card.ts';
import { iso, log, refresh } from './card.ts';
import { DAY } from './score.ts';
import { TOOL_NAMES, type Lead, type Tool } from './types.ts';

export function practiceLeads(now = Date.now()): Omit<Lead, 'stopKey'>[] {
  const ago = (days: number) => iso(now - days * DAY);
  const make = (name: string, days: number, tools: Tool[], more: Partial<Lead>, notes: [Lead['history'][number]['kind'], string, number][] = []): Omit<Lead, 'stopKey'> => {
    const first = TOOL_NAMES[tools[0]] ?? more.source?.first ?? 'WhatsApp';
    const lead = {
      id: name.toLowerCase(), name, email: `${name.toLowerCase()}@example.com`, business: {}, answers: {},
      tools: Object.fromEntries(tools.map((t) => [t, { startedAt: ago(days), finishedAt: ago(days) }])), source: { first, latest: first },
      may: more.contact ? { contact: { at: ago(days), wording: '“May Ismail contact you about these answers?” Yes (made up)' } } : {},
      stage: 'new', stageAt: ago(days), readiness: {}, checks: { problem: false, number: false, decider: false, realistic: false }, sent: {}, followUps: 0,
      lastActivityAt: ago(days), createdAt: ago(days), updatedAt: ago(days), history: tools.map((t) => ({ at: ago(days), kind: 'tool', text: `Finished ${TOOL_NAMES[t]}` })), ...more,
    } as unknown as Lead;
    for (const [kind, text, d] of notes) log(lead, kind, text, ago(d));
    refresh(lead, now);
    return lead;
  };
  const call = (days: number, status: 'booked' | 'held' = 'booked') => ({ event: 'made-up', start: iso(now + days * DAY), end: iso(now + days * DAY + 1_200_000), status });
  const tips = (days: number) => ({ tips: { at: ago(days), wording: '“Also email me practical AI tips. I can stop at any time.” (made up)' } });
  // Two made-up brands: one sent, one still being answered.
  const brand = (name: string, days: number, done: boolean, answers: Record<string, string | string[]>) => {
    const lead = make(name, days, [], { source: { first: 'Build My Brand', latest: 'Build My Brand' } }) as Lead;
    putBrand(lead, { name, email: lead.email, whatsapp: false, answers, done }, true, { id: `made-up-${name}`, key: '' }, ago(days));
    return lead;
  };
  return [
    brand('Zainab', 0.2, true, {
      brand: 'Sunbird Bakes', does: 'We bake celebration cakes for families in Ibadan.', stage: 'trading', offers: 'Celebration cakes\nCupcakes for school parties\nBaking classes on Saturdays',
      customer: 'A mother planning a birthday, two weeks ahead', where: 'Ibadan, and pickup in Lagos', why: 'The cakes look like the picture, and they arrive on time', say: 'Kind, careful, delicious', feel: ['Warm', 'Playful', 'Handmade'],
      meaning: 'A sunbird visits our garden every morning', never: 'Pink cupcakes with a cherry on top', have: ['Photos of my products or work'], love: ['orange', 'yellow', 'cream'], avoid: ['black'], symbols: 'The bird, if it can stay simple',
      places: ['WhatsApp', 'Instagram', 'Packaging'], items: ['Logo', 'Brand guide', 'Social media designs', 'Packaging and labels', 'Menu or price list'], tagline: 'write', timing: '30days', date: 'Our stall opens on 6 March', handles: '@sunbirdbakes on Instagram', registered: 'started', decides: 'me',
    }),
    brand('Bola', 1.1, false, { brand: 'Clearwell', does: 'Borehole drilling for homes and estates.', stage: 'rebrand', offers: 'Drilling, pumps and water treatment', customer: 'Landlords building a new house' }),
    make('Amina', 0.1, ['assessment'], { business: { name: 'Bright Rooms Cleaning', sector: 'Cleaning' }, contact: 'talk', answeredAt: ago(0.1), pointsNotice: { at: ago(0.1), version: 'v1, 29 December 2026' }, stage: 'qualifying', phone: '+2340000000001', may: { contact: { at: ago(0.1), wording: '“May Ismail contact you about these answers?” Yes, and I’d like to talk to him (made up)' }, whatsapp: { at: ago(0.1), wording: '“Ismail may also message me on WhatsApp about this.” (made up)' } }, answers: { what: 'Office cleaning in Lekki', team: '11-50', problem: 'followup', often: 'weekly', timing: '30days', decides: 'together', help: 'build' } }),
    make('Tunde', 3, ['offer', 'calculator'], { business: { name: 'Tunde Interiors', sector: 'Furniture' }, contact: 'talk', answeredAt: ago(3), stage: 'booked', call: call(0.15), answers: { what: 'Custom furniture', team: '3-10', problem: 'closing', often: 'daily', timing: '30days', decides: 'me', help: 'build' } }, [['call', 'Booked a Growth Call', 1]]),
    make('Daniel', 6, ['calculator', 'checklist'], { business: { name: 'Oak and Pine', sector: 'Furniture' }, contact: 'email', answeredAt: ago(6), stage: 'nurturing', may: tips(6), sent: { invite: ago(5), 'series-3': ago(3) }, answers: { what: 'Furniture online', team: '3-10', problem: 'followup', often: 'sometimes', timing: 'quarter', decides: 'me', help: 'teach' } }, [['email', 'Sent: Personal invitation. “Thank you for your answers”', 5], ['email', 'Sent: 14-day series, day 3. “What a simple list can change”', 3]]),
    make('Grace', 2, ['prompts'], {}),
    make('Kemi', 9, ['assessment'], { business: { name: 'Kemi’s Kitchen', sector: 'Food' }, contact: 'talk', answeredAt: ago(9), stage: 'held', call: call(-0.8, 'held'), readiness: { enquiries: true }, checks: { problem: true, number: true, decider: true, realistic: false }, answers: { what: 'Catering for events', team: '3-10', problem: 'replies', often: 'daily', timing: '30days', decides: 'me', help: 'build' } }, [['call', 'The Growth Call took place', 0.8], ['note', 'About 40 enquiries a month. Most arrive after 8 PM.', 0.7]]),
    make('Musa', 5, ['checklist'], { business: { sector: 'Property' }, contact: 'email', answeredAt: ago(5), stage: 'qualifying', repliedAt: ago(0.4), answers: { what: 'Property management', problem: 'time', help: 'unsure' } }, [['email', 'Sent: One question. “One question about your business”', 4], ['reply', 'They wrote back: “Probably in March, after the new units open.”', 0.4]]),
    make('Ruth', 40, ['diagnostic'], { business: { sector: 'Education' }, stage: 'nurturing', may: tips(40), answers: { problem: 'enquiries', often: 'unsure', timing: 'exploring', decides: 'other', help: 'self' } }),
    make('Sam', 20, ['offer'], { stage: 'stop', may: { tips: { ...tips(20).tips, stoppedAt: ago(12) } } }, [['stop', 'Stopped all emails with the link in an email', 12]]),
  ];
}
