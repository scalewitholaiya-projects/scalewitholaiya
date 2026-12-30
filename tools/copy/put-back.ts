// Puts the records of a full copy back into Firebase. For the day something is lost, so nobody has to write this in a hurry.
//
//   node tools/copy/put-back.ts "Scale with Olaiya full copy 2027-03-19.json"         only checks the file, and says what it holds
//   node tools/copy/put-back.ts "Scale with Olaiya full copy 2027-03-19.json" --go    puts back what is missing
//
// It needs FIREBASE_SERVICE_ACCOUNT, the same key the website has in Vercel, for the project the records go into.
// It never replaces or deletes a record that is there. To go back to an older version of one record, delete that one in Firebase first.
import { createReadStream } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readCopy, type Rec } from '../../src/lib/leads/copy.ts';
import { projectName, putBack } from '../../src/lib/leads/store.ts';

export interface Done { made: string; from: string; counts: Record<string, number>; back: Record<string, number>; kept: string[] }
/** The whole file is checked before the first record goes back, so half a copy never does. */
export async function putAllBack(open: () => AsyncIterable<string>, go: boolean): Promise<Done> {
  const { about, end } = await readCopy(open()), done: Done = { made: about.made, from: about.project, counts: end.counts, back: {}, kept: [] };
  if (!go) return done;
  let wait: Rec[] = [];
  const send = async () => { const list = wait; wait = []; await Promise.all(list.map(async (r) => { if (await putBack(r)) done.back[r.in] = (done.back[r.in] ?? 0) + 1; else done.kept.push(`${r.in}/${r.id}`); })); };
  await readCopy(open(), async (r) => { wait.push(r); if (wait.length === 10) await send(); });
  await send();
  return done;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, go] = process.argv.slice(2);
  if (!file) { console.log('Name the file of the copy.'); process.exit(1); }
  const done = await putAllBack(() => createReadStream(file, 'utf8'), go === '--go');
  console.log(`A whole copy, made ${done.made} from ${done.from}.`);
  for (const [name, n] of Object.entries(done.counts)) console.log(`  ${name}: ${n}${go === '--go' ? `, put back ${done.back[name] ?? 0}` : ''}`);
  if (go !== '--go') console.log('Nothing was put back. Add --go to do that.');
  else console.log(`Into ${projectName()}. ${done.kept.length} were there already and stayed as they are.`);
}
