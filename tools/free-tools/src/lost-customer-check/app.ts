// The Lost Customer Check, for every business that isn't a dental practice. It has the same screens and the same sum as the Lost Patient Check.
import { start } from '../lost-patient-check/screens.ts';
import { general } from './data.v1.ts';

export const { show, now } = start(general);
