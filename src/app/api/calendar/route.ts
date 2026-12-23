import { NextResponse } from 'next/server';
import { getGoogleEvents } from '@/lib/google-calendar';

// The homepage reads the public events calendar from here. Google is asked at most every five minutes.
export const dynamic = 'force-dynamic';

export async function GET() {
    return NextResponse.json(await getGoogleEvents());
}
