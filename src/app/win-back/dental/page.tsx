import type { Metadata } from 'next';
import { WinBackPage } from '@/components/win-back/WinBackPage';

export const metadata: Metadata = { title: 'Three Messages to Send Tonight, for Dental Practices | Scale with Olaiya', description: 'Three free messages for the patients who asked you last month and went quiet.', robots: { index: false, follow: true } };
// A video added in the admin shows at once.
export const dynamic = 'force-dynamic';

export default function Page() { return <WinBackPage pathway="dental" />; }
