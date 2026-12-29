import type { Metadata } from 'next';
import { PaperPage } from '@/components/paper/PaperPage';
import { viewPaper, type Page } from '@/lib/leads/paperwork';

/** The address holds a private key, so it is kept out of search and out of the address other sites are told. */
export const metadata: Metadata = { title: 'Your papers | Scale with Olaiya', robots: { index: false, follow: false }, referrer: 'same-origin' };
export const dynamic = 'force-dynamic';

export default async function Paper({ params }: { params: Promise<{ card: string; key: string }> }) {
  const { card, key } = await params;
  let page: Page = { view: { state: 'error' } };
  try { page = await viewPaper(card, key); } catch (error) { console.error('Papers: a page could not be shown', error instanceof Error ? error.message : 'error'); }
  return <PaperPage view={page.view} sample={page.sample} card={card} paper={key} />;
}
