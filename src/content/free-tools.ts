import { Calculator, ClipboardCheck, Clock, Globe, MessageSquareText, MessagesSquare, PenLine, Route, UserSearch, type LucideIcon } from 'lucide-react';
import type { Pathway } from './pathways.ts';
import { PUBLIC, SIDE_TOOLS, type ToolId } from './tool-state.ts';

export type { ToolId };
export type FreeTool = { id: ToolId; icon: LucideIcon; title: string; text: string; button: string; before: string; after: string };

/** Every tool we have, for the records in the admin. Which ones a visitor sees is in tool-state.ts. "before" and "after" are for the moving display. */
export const freeTools: FreeTool[] = [
  { id: 'lost-patient-check', icon: UserSearch, title: 'The 2-Minute Lost Patient Check', text: 'They asked about braces, aligners or implants, then you never heard from them again. Seven quick questions show you what that cost last month.', button: 'See What Last Month Cost', before: 'Patients ask, then disappear', after: 'What it cost, and what to send today' },
  { id: 'lost-customer-check', icon: MessagesSquare, title: 'The 2-Minute Lost Customer Check', text: 'They asked your price, then went quiet. Seven quick questions show you what that cost last month.', button: 'See What Last Month Cost', before: 'People ask the price, then go quiet', after: 'What it cost, and what to send today' },
  { id: 'offer', icon: PenLine, title: 'Offer Builder', text: 'Turn what you sell into a clear offer, with words you can send to customers today.', button: 'Build Your Offer Free', before: 'An offer that sounds like everyone else’s', after: 'An offer people understand' },
  { id: 'website-check', icon: Globe, title: 'Website Check', text: 'Type your web address and see what a new customer would notice, and what to fix first.', button: 'Check My Website Free', before: 'Visitors look, then leave', after: 'The first three things to fix' },
  { id: 'assessment', icon: ClipboardCheck, title: 'Business Check', text: 'Answer 24 simple questions to see where you may be losing customers, and what to fix first.', button: 'Check My Business Free', before: 'Losing customers and not sure where', after: 'The first thing to fix' },
  { id: 'calculator', icon: Calculator, title: 'Follow-Up Calculator', text: 'Type in a few numbers and see what better follow-up could be worth each month.', button: 'Work Out My Numbers', before: 'People ask, then get forgotten', after: 'See what follow-up is worth' },
  { id: 'checklist', icon: Clock, title: 'Time Back Checklist', text: 'Find which repeat job to hand over to a simple system first, and how much time you could get back.', button: 'Find a Job to Hand Over', before: 'The same job, again and again', after: 'One job to hand over first' },
  { id: 'prompts', icon: MessageSquareText, title: 'Ready-Made Prompts', text: 'Pick from 24 ready-made pieces of writing, add your own details, and copy.', button: 'Get the Free Prompts', before: 'Staring at a blank page', after: 'Words ready to copy' },
  { id: 'diagnostic', icon: Route, title: '30-Day Growth Plan', text: 'Bring your customers, sales and time into one clear plan: what to do first, and how to tell if it worked.', button: 'Build My 30-Day Plan', before: 'Trying to fix everything at once', after: 'One clear plan for 30 days' },
];

/** What the tools with two versions say to a dental practice. */
const DENTAL: Partial<Record<ToolId, Partial<FreeTool>>> = {
  'website-check': { text: 'Patients look you up before they call. Type your web address and see what they’d notice, and what to fix first.', before: 'Patients look, then leave' },
  prompts: { text: 'Words for your front desk, from “How much are braces?” to a missed visit. Pick one, add your own details, and copy.', before: 'The front desk, staring at a blank page' },
};
/** The ones a visitor sees, on either side. */
export const publicTools: FreeTool[] = PUBLIC.map((id) => freeTools.find((t) => t.id === id)!);
/** What one side sees: its own check, then this week's tool, then the rest. */
export const toolsFor = (side: Pathway, week?: ToolId): FreeTool[] => {
  const [check, ...others] = [...SIDE_TOOLS[side]];
  return [check, ...others.sort((a, b) => Number(b === week) - Number(a === week))].map((id) => ({ ...freeTools.find((t) => t.id === id)!, ...(side === 'dental' && DENTAL[id]) }));
};
