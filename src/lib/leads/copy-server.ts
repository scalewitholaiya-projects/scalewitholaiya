// Hands the full copy to Ismail's browser, one piece at a time. The website answers at most about 4 MB at once.
import { Refused } from './deal.ts';
import { allLists, countList, projectName, rawPage } from './store.ts';

/** Leaves room under the 4.5 MB that Vercel allows for one answer. */
const MOST = 3_500_000, ROOM = 900_000;
const bytes = (v: unknown) => Buffer.byteLength(JSON.stringify(v));

export async function copyPart(b: Record<string, unknown>): Promise<unknown> {
  if (b.step === 'start') {
    const lists = await allLists();
    return { project: projectName(), made: new Date().toISOString(), lists: await Promise.all(lists.map(async (name) => ({ name, count: await countList(name) }))) };
  }
  if (b.step !== 'page' || typeof b.list !== 'string' || !b.list || typeof b.page !== 'string') throw new Refused('That isn’t part of a copy.');
  // Scans are large and lead cards are small, so the size of a page finds its own level.
  let size = Math.min(300, Math.max(1, Math.round(Number(b.size)) || 20));
  for (;;) {
    const got = await rawPage(b.list, b.page, size), heavy = bytes(got.records);
    if (heavy > MOST && size > 1) { size = Math.max(1, Math.floor(size / 3)); continue; }
    return { ...got, size: heavy < ROOM ? Math.min(300, size * 2) : size };
  }
}
