'use client';

import dynamic from 'next/dynamic';
import Scene3D from './Scene3D';
import { DiaryBook } from './SeriesArt';

// The 3D part loads after the words, so the page still opens quickly on a phone.
const DiaryScene = dynamic(() => import('./DiaryScene'), { ssr: false });

/** The open diary in 3D. */
const Diary3D = () => <Scene3D Scene={DiaryScene} flat={<DiaryBook />} />;

export default Diary3D;
