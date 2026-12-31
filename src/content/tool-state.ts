// Which free tools a visitor sees, decided on Dec 31, 2026. No pictures or pages here, so the website's settings (next.config.ts), the emails and the tests can read it too.
export type ToolId = 'offer' | 'assessment' | 'calculator' | 'checklist' | 'prompts' | 'diagnostic' | 'website-check';

/** "public": on the free tools page. "link": opens only for people who have its address, such as owners who bought the audit. "hold": put away for now, with nothing deleted. Its address leads to the free tools page. */
export const TOOL_STATE: Record<ToolId, 'public' | 'link' | 'hold'> = {
  calculator: 'public', 'website-check': 'public', prompts: 'public',
  assessment: 'link',
  offer: 'hold', checklist: 'hold', diagnostic: 'hold',
};
/** In the order they are shown. The Follow-Up Calculator is first, because it shows what silence costs. */
export const PUBLIC = (Object.keys(TOOL_STATE) as ToolId[]).filter((t) => TOOL_STATE[t] === 'public');
export const ON_HOLD = (Object.keys(TOOL_STATE) as ToolId[]).filter((t) => TOOL_STATE[t] === 'hold');
export const isPublic = (t: string): boolean => TOOL_STATE[t as ToolId] === 'public';
export const isOnHold = (t: string): boolean => TOOL_STATE[t as ToolId] === 'hold';
/** Where a post about a tool that isn't public leads instead. */
export const INSTEAD: Partial<Record<ToolId, ToolId>> = { diagnostic: 'calculator', assessment: 'calculator', checklist: 'prompts', offer: 'website-check' };
/** The tool that people can really open. */
export const openTool = (t: ToolId): ToolId => INSTEAD[t] ?? t;
