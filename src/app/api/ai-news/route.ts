import { NextResponse } from 'next/server';
import { getAiNews } from '@/lib/ai-news';

// TechCrunch is asked at most every half hour, however many people visit.
export const dynamic = 'force-dynamic';

export const GET = async () => NextResponse.json({ story: await getAiNews() });
