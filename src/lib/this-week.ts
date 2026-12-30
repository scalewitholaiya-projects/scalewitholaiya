import { unstable_cache } from 'next/cache';
import type { ToolId } from '@/content/free-tools';
import { leadsOn } from './leads/config';
import { toolOfWeek } from './leads/content-plan';
import { businessDoc } from './leads/store';

/** What he chose for the weeks the plan leaves open, read again after five minutes. The free tools page is kept ready-made,
 *  and Next.js stops refreshing such a page if it reads something fresh each time. Kept like this, it doesn't. */
const chosen = unstable_cache(async () => ((await businessDoc('content')).tools ?? {}) as Record<string, unknown>, ['weeks-tool'], { revalidate: 300 });

/** The free tool this week's videos and posts are about, by the day in Lagos. Nothing means the usual order, and so does any trouble reading his choice. */
export async function thisWeeksTool(): Promise<ToolId | undefined> {
  const planned = toolOfWeek({});
  if (planned || !leadsOn()) return planned;
  try { return toolOfWeek({ content: { tools: await chosen() } }); } catch { return undefined; }
}
