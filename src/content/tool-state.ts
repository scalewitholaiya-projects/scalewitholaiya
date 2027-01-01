import type { Pathway } from './pathways.ts';

// Which free tools a visitor sees, decided on Dec 31, 2026. No pictures or pages here, so the website's settings (next.config.ts), the emails and the tests can read it too.
export type ToolId = 'lost-patient-check' | 'lost-customer-check' | 'offer' | 'assessment' | 'calculator' | 'checklist' | 'prompts' | 'diagnostic' | 'website-check';

/** "public": on the free tools page. "link": opens only for people who have its address, such as owners who bought the audit. "hold": put away for now, with nothing deleted. Its address leads to the page in WHERE_NOW. */
export const TOOL_STATE: Record<ToolId, 'public' | 'link' | 'hold'> = {
  'lost-patient-check': 'public', 'lost-customer-check': 'public', 'website-check': 'public', prompts: 'public',
  assessment: 'link',
  // The two checks took the calculator's place. Put away on Jan 1, 2027.
  calculator: 'hold', offer: 'hold', checklist: 'hold', diagnostic: 'hold',
};
/** The one the whole website leads to. */
export const MAIN: ToolId = 'lost-patient-check';
/** Its twin, for owners of any other business. */
export const OTHER: ToolId = 'lost-customer-check';
/** In the order they are shown. */
export const PUBLIC = (Object.keys(TOOL_STATE) as ToolId[]).filter((t) => TOOL_STATE[t] === 'public');
export const BY_LINK = (Object.keys(TOOL_STATE) as ToolId[]).filter((t) => TOOL_STATE[t] === 'link');
export const ON_HOLD = (Object.keys(TOOL_STATE) as ToolId[]).filter((t) => TOOL_STATE[t] === 'hold');
export const isPublic = (t: string): boolean => TOOL_STATE[t as ToolId] === 'public';
export const isOnHold = (t: string): boolean => TOOL_STATE[t as ToolId] === 'hold';
/** Where a post about a tool that isn't public leads instead. */
export const INSTEAD: Partial<Record<ToolId, ToolId>> = { diagnostic: 'lost-customer-check', assessment: 'lost-customer-check', calculator: 'lost-customer-check', checklist: 'prompts', offer: 'website-check' };
/** Where the old address of a tool on hold leads: the page with two doors for the calculator, and the free tools page for the rest. */
export const WHERE_NOW = (t: ToolId): string => (t === 'calculator' ? '/start' : '/shop');
/** The tool that people can really open. */
export const openTool = (t: ToolId): ToolId => INSTEAD[t] ?? t;

/** Each side's own check, then the tools that have a version for each side. */
export const CHECK_FOR: Record<Pathway, ToolId> = { dental: MAIN, general: OTHER };
export const SIDE_TOOLS: Record<Pathway, ToolId[]> = { dental: [MAIN, 'website-check', 'prompts'], general: [OTHER, 'website-check', 'prompts'] };
/** These have one version for each side. The dental one lives at /website-check/dental, and so on. */
export const TWO_VERSIONS: ToolId[] = ['website-check', 'prompts', 'assessment'];
export const toolPage = (t: ToolId, side?: Pathway): string => `/${t}${side === 'dental' && TWO_VERSIONS.includes(t) ? '/dental' : ''}`;
/** The free tools page of each side. */
export const TOOLS_PAGE: Record<Pathway, string> = { dental: '/shop/dental', general: '/shop' };
