// The Lost Patient Check. Its screens are in screens.ts and its words are in data.v1.ts.
import { dental } from './data.v1.ts';
import { start } from './screens.ts';

/** For the private preview: puts made-up answers in and opens one screen. */
export const { show, now } = start(dental);
